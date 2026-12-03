const fs=require('node:fs'),path=require('node:path');
const out=path.join(__dirname,'out','build-hover');
fs.mkdirSync(out,{recursive:true});
const {chromium}=require(process.env.PLAYWRIGHT||process.env.HOME+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const width of [1440,390]){const p=await b.newPage({viewport:{width,height:900},colorScheme:"dark",hasTouch:width===390});await p.goto('file://'+path.resolve(__dirname,'../app/index.html'));await p.waitForFunction(()=>window.circuitEditor);
const canvas=p.locator('#ed-canvas'), first=p.locator('[aria-label="Connect V1 p"]');await canvas.hover({position:{x:10,y:15}});assert.equal(await first.evaluate(e=>getComputedStyle(e).opacity),'0');
if(width===1440)for(const view of ['hydraulic','electrical']){
 await p.locator('button[data-circuit-view='+view+']').click();
 const handles=canvas.locator('[data-terminal-owner="L1"] [data-terminal-handle]');
 for(const target of ['[data-component="L1"][tabindex]','[data-component-label="L1"]']){
  await canvas.locator(target).hover();
  assert.equal(await handles.first().evaluate(e=>getComputedStyle(e).opacity),'1');
  assert.equal(await first.evaluate(e=>getComputedStyle(e).opacity),'0');
  await handles.first().hover();
  assert.equal(await handles.first().evaluate(e=>getComputedStyle(e).opacity),'1');
 }
 await canvas.hover({position:{x:10,y:15}});assert.equal(await handles.first().evaluate(e=>getComputedStyle(e).opacity),'0');
}
await p.locator(width===390?'[data-dock=build]':'[data-host=builder-toggle]').click();
const sizes={};
for(const view of ['hydraulic','electrical']){
 await p.locator('button[data-circuit-view='+view+']').click();sizes[view]=await p.locator('.parts [data-part]').evaluateAll((buttons,cls)=>buttons.map(b=>{const el=b.querySelector(cls),r=el.getBoundingClientRect();return [r.width,r.height]}),view==='electrical'?'.electric-icon':'.water-symbol');
 assert(sizes[view].length>=16);assert(sizes[view].every(([w,h])=>w===32&&h===28));
 const inductor=p.locator('.parts [data-part=inductor]');
 await inductor.hover();
 assert(await inductor.evaluate(button=>button.matches(':hover')));
 const rings=canvas.locator('[data-terminal-handle]');
 assert(await rings.count()>2);
 assert(await rings.evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).opacity==='1')));
 if(width===1440&&view==='hydraulic')await p.screenshot({path:path.join(out,'inductor-palette-hover.png')});
 await p.locator('#ed-fit').evaluate(e=>e.click());
 const point=await p.evaluate(()=>{const s=document.querySelector('#ed-canvas'),r=s.getBoundingClientRect();for(let y=r.top+4;y<r.bottom;y+=4)for(let x=r.left+4;x<r.right;x+=8){if(s.contains(document.elementFromPoint(x,y)))return{x,y}}});assert(point);await p.mouse.move(point.x,point.y);assert.equal(await first.evaluate(e=>getComputedStyle(e).opacity),'1');
 const h=await canvas.locator('[data-terminal-handle]').evaluateAll(handles=>handles.map(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)===e}}).find(h=>h.hit));assert(h);
 await p.mouse.move(h.x,h.y);await p.mouse.click(h.x,h.y);assert.equal(await p.locator('#ed-pipe').getAttribute('aria-pressed'),'true');await p.keyboard.press('Escape');
 if(width===1440){await p.locator('[data-component-label="L1"]').hover();assert.equal(await first.evaluate(e=>getComputedStyle(e).opacity),'1');await canvas.screenshot({path:path.join(out,'handles-'+view+'.png')});}
}
await p.locator('[data-part=resistor]').click();
const label=canvas.locator('[data-component-label="L1"]');
await label.hover();
const hint=canvas.locator('[data-placement-hints][data-terminal-owner="L1"] circle').first();
assert.equal(await hint.evaluate(e=>getComputedStyle(e).opacity),'1');
assert.equal(await p.evaluate(()=>document.querySelector('#ed-add').getAttribute('aria-pressed')),'true');
const before=await p.evaluate(()=>circuitEditor.document.components.length);
await canvas.click({position:{x:40,y:70}});
assert.equal(await p.evaluate(()=>circuitEditor.document.components.length),before+1);
assert.deepEqual(sizes.hydraulic,sizes.electrical);console.log(width+'px: initial hidden, Build hover, actionable ring and all palette dimensions passed');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
