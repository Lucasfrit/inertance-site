/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Static teaching figures from the actual native SVG renderer, not a second solver.
 * Run after build_app.py. Playwright/Chrome are build-time tools only.
 */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
let pw;for(const name of [process.env.PLAYWRIGHT,'playwright',path.join(process.env.HOME,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')].filter(Boolean)){try{pw=require(name);break}catch{}}
if(!pw)throw Error('Set PLAYWRIGHT to the installed Playwright package');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'analogy/figures');
const server=http.createServer((req,res)=>{let file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(req.url.split('?')[0].endsWith('/'))file=path.join(file,'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.svg')?'image/svg+xml':'text/html');fs.createReadStream(file).pipe(res)});
// Two panels where state matters. Captures are frozen solved samples.
const recipes=[
 ['supply','buck','V1',['start'],['Motor + impeller'],['p: higher pressure','n: return']],
 ['resistor','buck','Rin',['start'],['Narrow passage'],['a → b: positive flow','Pressure drop Δp']],
 ['capacitor','buffer','C1',['start','capCharged'],['Uncharged','Charged: wall displaced'],['p: water enters','Dividing wall + spring','n: water leaves']],
 ['inductor','freewheel','L1',['middle'],['Paddles + inertia J'],['a → b: loop flow','Wheel speed ↔ current']],
 ['diode','buck','D1',['blocked','conducting'],['Flap shut','Forward flow opens flap'],['a → b permitted','Reverse flow blocked']],
 ['switch','buck','Q1',['gateOff','gateOn'],['Channel off','Channel on'],['Central plate + wheel','a → b is positive; on allows both ways']],
 ['switch-diode','body','Q1',['gateOff','passive'],['Gate off; flap shut','Gate off; diode conducting'],['Wheel ↔ commanded gate','Body diode permits b → a']],
 ['differential','flyback','T1',['charge','release'],['Charge: primary turns','Release: primary stops'],['Wet wheels ↔ i₁ and i₂','Bevels + shafts → side gears','Carrier rim ↔ shared energy']],
 ['coupled3','forward','T1',['middle'],['Three windings (reset variant)'],['Separate wet circuits','Meshed gears + blue state arc']],
 ['coupled4','four','T1',['middle'],['Four windings (2 + 2)'],['Four separate wet circuits','Same gear convention as three windings']],
 ['memristor','memristor','M1',['start','memoryOpen'],['Plug extended (higher M)','Plug retracted (lower M)'],['a → b retracts plug','Wet paddle → gear → rack','Plug position ↔ retained state x']],
 ['pressuremeter','instruments','PM1',['middle'],['Two sensing leads'],['a and b: pressure difference','Bracket ↔ signed voltage']],
 ['flowmeter','instruments','FM1',['middle'],['Pitot-style column'],['a → b: positive flow','Column height ↔ speed squared']],
 ['fountain','instruments','Load1',['middle'],['Jet view (resistive load)'],['Jet head ↔ pressure drop','Variable nozzle area ↔ flow']],
 ['fall','fall','Load1',['middle'],['Falling-stream view'],['Same terminals and Ohm’s law','Collector completes the return']],
 ['connectors','instruments','In1',['middle'],['Inlet connector'],['a → b: ideal connection','OUT uses the same flow-through mechanism']],
 ['outlet','instruments','Out1',['middle'],['Outlet connector'],['a → b: ideal connection','No open drain or missing return']]
];
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await pw.chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.route(/umami|posthog|formsubmit/,r=>r.abort());await page.goto(`http://127.0.0.1:${server.address().port}/app/`);await page.waitForFunction(()=>window.circuitEditor?.model);const captures=[];fs.mkdirSync(dest,{recursive:true});
for(const [name,preset,id,states,titles,labels] of recipes){const capture=await page.evaluate(({preset,id,states,titles,labels})=>{
 let doc;if(preset==='buffer')doc=CircuitDocument.preset();else if(preset==='freewheel')doc=CircuitDocument.freewheel();else if(['instruments','fall'].includes(preset)){doc=EditorHydraulics.review();if(preset==='fall')doc.components.find(c=>c.type==='load').loadView='fall';}else doc=EditorPresets.create(preset==='body'?'buck':preset==='four'?'forward':preset);
 if(preset==='four'){const end=s=>{const[component,port]=s.split('.');return{component,port}};const pairs=[['V1.p','Rin.a'],['Rin.b','T1.p1'],['T1.n1','V1.n']];for(let j=2;j<=4;j++)pairs.push([`T1.p${j}`,`R${j}.a`],[`R${j}.b`,`T1.n${j}`]);doc={schemaVersion:1,components:[{id:'V1',type:'source',value:6,waveform:'sine',frequency:50,x:0,y:0,rotation:0},{id:'Rin',type:'resistor',value:10,x:200,y:0,rotation:0},{id:'T1',type:'coupled4',value:20,turns:[1,1,1,1],coupling:1,x:400,y:0,rotation:0},...[2,3,4].map(j=>({id:'R'+j,type:'resistor',value:10,x:700,y:j*120,rotation:0}))],wires:pairs.map(([a,b],j)=>({id:'W'+j,from:end(a),to:end(b)})),settings:{duration:.08,travel:1.8,loadOn:.01,tail:.01}};}
 if(preset==='body'){const end=s=>{const[component,port]=s.split('.');return{component,port}};doc={schemaVersion:1,components:[{id:'V1',type:'source',value:6,waveform:'sine',frequency:1,x:0,y:0,rotation:0},{id:'R1',type:'resistor',value:10,x:200,y:0,rotation:0},{id:'Q1',type:'switch',value:10,bodyDiode:{value:.3},pwm:{frequency:10,duty:.1},x:400,y:0,rotation:0}],wires:[['V1.p','R1.a'],['R1.b','Q1.a'],['Q1.b','V1.n']].map(([a,b],j)=>({id:'W'+j,from:end(a),to:end(b)})),settings:{duration:1,travel:1.8,loadOn:.01,tail:.01}};}
 if(preset==='buffer')doc.settings.duration=.05;
 // Normalize orientation only; electrical port identity and circuit stay intact.
 doc.components.forEach(c=>c.rotation=0);doc.settings.model={mode:'ripple',view:'startup',losses:'configured',steps:5000};circuitEditor.load(doc);if(!circuitEditor.model)throw Error(document.querySelector('#ed-status').textContent);
 const model=circuitEditor.model,c=doc.components.find(c=>c.id===id),samples=model.samples;
 const ix=state=>{if(state==='start')return 0;if(state==='end')return samples.length-1;if(state==='capCharged')return samples.findIndex(s=>(s.state.volumes[id]||0)*640000/60*1.8>28);if(state==='middle')return Math.floor(samples.length*.65);if(state==='memoryOpen')return samples.reduce((best,s,j)=>s.memristors[id].x>samples[best].memristors[id].x?j:best,0);return samples.findIndex(s=>{const i=s.state.currents[id]||0,on=!!s.switchStates?.[id];return state==='blocked'?Math.abs(i)<1e-9:state==='conducting'?i>.01:state==='gateOn'?on:state==='gateOff'?!on&&Math.abs(s.state.currents[id+'.diode']||0)<1e-9:state==='passive'?!on&&(s.state.currents[id+'.diode']||0)>.001:state==='charge'?(s.state.currents[id+'.w1']||0)>.05:state==='release'?Math.abs(s.state.currents[id+'.w1']||0)<1e-9&&(s.state.currents[id+'.w2']||0)>.05:false});};
 return states.map((state,k)=>{const j=ix(state);if(j<0)throw Error('Missing state '+preset+' '+state);const sample=samples[j],scrub=document.querySelector('#ed-scrub');scrub.value=sample.t/model.duration*10000;scrub.step='any';scrub.dispatchEvent(new Event('input',{bubbles:true}));const node=document.querySelector(`#ed-canvas [data-component="${id}"]:not([data-component-label])`),copy=node.cloneNode(true);copy.removeAttribute('transform');copy.removeAttribute('cursor');copy.querySelectorAll('[data-hit-area]').forEach(e=>e.remove());const ports=Object.keys(CircuitDocument.types[c.type].ports).map(p=>({name:p,...CircuitDocument.port({...c,x:0,y:0,rotation:0},p)})),bounds=CircuitDocument.bounds({...c,x:0,y:0,rotation:0});const box={x:Math.min(bounds.x,...ports.map(p=>p.x-12)),y:Math.min(bounds.y,...ports.map(p=>p.y-12)),width:0,height:0};box.width=Math.max(bounds.x+bounds.w,...ports.map(p=>p.x+12))-box.x;box.height=Math.max(bounds.y+bounds.h,...ports.map(p=>p.y+12))-box.y;if(['pressuremeter','flowmeter'].includes(c.type)){box.x-=25;box.width+=50;}return {svg:copy.outerHTML,box:{x:box.x,y:box.y,w:box.width,h:box.height},ports:Object.keys(CircuitDocument.types[c.type].ports).map(p=>({name:p,...CircuitDocument.port({...c,x:0,y:0,rotation:0},p)})),state,t:sample.t,component:c,readings:{currents:sample.state.currents,memory:sample.memristors?.[id]},title:titles[k],labels};});
 },{preset,id,states,titles,labels});
 const count=capture.length,width=count*300,height=210,escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');let content='';
 for(let j=0;j<count;j++){
  const c=capture[j],b=c.box,scale=Math.min(252/Math.max(b.w,1),164/Math.max(b.h,1),2.2),x=j*300+150-(b.x+b.w/2)*scale,y=105-(b.y+b.h/2)*scale;
  const ports=(c.component.type==='memristor'?[]:c.ports).map(p=>`<text x="${p.x+((p.nx||0)<0?-10:10)}" y="${p.y-8}" font-size="${12/scale}" text-anchor="${p.nx<0?'end':'start'}">${p.name}</text>`).join('');
  const native=c.svg.replace(/\bid="([^"]+)"/g,(_,id)=>`id="panel${j}-${id}"`).replace(/url\(#([^)]*)\)/g,(_,id)=>`url(#panel${j}-${id})`);
  content+=`<g transform="translate(${x} ${y}) scale(${scale})">${native}${ports}</g>`;
 }
 content=content.replaceAll(' · ', ', ');
 // Namespaced native clip/gradient IDs prevent accidental cross-figure references.
 content=content.replace(/\bid="([^"]+)"/g,(_,id)=>`id="${name}-${id}"`).replace(/url\(#([^)]*)\)/g,(_,id)=>`url(#${name}-${id})`);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">${escape(titles.join(' / '))}</title><desc id="desc">${escape(labels.join('. '))}. Frozen states from the Inertance component renderer.</desc><metadata>Derived from Inertance native SVG; AGPL-3.0-or-later. See provenance.json.</metadata><style>text{font-family:system-ui,sans-serif;fill:#202326}.state{font-size:13px;font-weight:600;text-anchor:middle}.label{font-size:12px;text-anchor:middle}</style><rect width="100%" height="100%" rx="10" fill="white"/>${content}</svg>\n`;
 fs.writeFileSync(path.join(dest,name+'.svg'),svg);
 if(count>1)for(let j=0;j<count;j++){const single=svg.replace(`width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,`width="300" height="210" viewBox="${j*300} 0 300 210"`).replace('<rect width="100%" height="100%" rx="10" fill="white"/>',`<rect x="${j*300}" width="300" height="210" fill="white"/>`);fs.writeFileSync(path.join(dest,`${name}-${j+1}.svg`),single);}
 // Tight per-state viewBoxes use native geometry, eliminating presentation padding.
 for(let j=0;j<count;j++){
  const c=capture[j],b=c.box,pad=18,w=b.w+2*pad,h=b.h+2*pad;
  const ports=(c.component.type==='memristor'?[]:c.ports).map(p=>`<text x="${p.x+(p.nx<0?-10:10)}" y="${p.y-8}" font-size="10" text-anchor="${p.nx<0?'end':'start'}">${p.name}</text>`).join('');
  let native=c.svg.replaceAll(' · ', ', ').replace(/\bid="([^"]+)"/g,(_,id)=>`id="${name}-${j}-${id}"`).replace(/url\(#([^)]*)\)/g,(_,id)=>`url(#${name}-${j}-${id})`);
  const tight=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b.x-pad} ${b.y-pad} ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${escape(c.title)}</title><desc id="desc">${escape(labels.join('. '))}. Native solved component state.</desc><metadata>Inertance native SVG; AGPL-3.0-or-later. See provenance.json.</metadata><style>text{font-family:system-ui,sans-serif;fill:#202326}</style><rect x="${b.x-pad}" y="${b.y-pad}" width="${w}" height="${h}" fill="white"/>${native}${ports}</svg>\n`;
  fs.writeFileSync(path.join(dest,count===1?name+'.svg':`${name}-${j+1}.svg`),tight);
 }
 captures.push({file:name+'.svg',panels:count>1?Array.from({length:count},(_,j)=>`${name}-${j+1}.svg`):[],preset,captures:capture.map(({svg,box,ports,labels,...rest})=>rest)});console.log('Exported '+name);}
const files=['editor-ui.js','editor-document.js','editor-differential.js','editor-memristor.js','editor-hydraulics.js'];fs.writeFileSync(path.join(dest,'provenance.json'),JSON.stringify({license:'AGPL-3.0-or-later; existing software-art route; no additional CC grant',method:'Frozen native SVG and solved samples; essential port labels only. Build-time extraction only; no solver loaded on the reference page.',sources:files.map(file=>({file:'cwas/simulator/'+file,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'../cwas/simulator',file))).digest('hex')})),figures:captures},null,2)+'\n');
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});
