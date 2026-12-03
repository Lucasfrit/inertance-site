// Production smoke check. Never disables TLS verification.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT || path.join(process.env.HOME,
  '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async () => {
  const origin = process.env.SITE_ORIGIN || 'https://inertance.org';
  const canonical = process.env.CANONICAL_ORIGIN || origin;
  const hostname = new URL(origin).hostname;
  const args = process.env.PAGES_IP ? [
    `--host-resolver-rules=MAP ${hostname} ${process.env.PAGES_IP},MAP www.${hostname} ${process.env.PAGES_IP}`
  ] : [];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    // Production checks must never generate analytics or obscure controls with
    // the optional consent panel. The privacy preference keeps collection off.
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' }));
    const errors = [];
    const scriptHosts = new Set();
    page.on('request', r => { if (r.resourceType() === 'script') scriptHosts.add(new URL(r.url()).origin); });
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text() + " " + m.location().url); });
    const home = await page.goto(origin + '/');
    assert.equal(home.status(), 200);
    assert.equal(new URL(page.url()).origin, origin, 'landing page stays on the requested domain');
    if (process.env.HOME_OPENS_APP !== '0') {
      await page.waitForURL(origin + '/app/**');
    } else {
      await page.getByRole('link', { name: 'Open circuit simulator' }).click();
    }
    assert.equal(new URL(page.url()).pathname, '/app/');
    assert.equal(new URL(page.url()).origin, origin, 'simulator stays on the requested domain');
    const idle = () => page.waitForFunction(() => window.circuitEditor &&
      !circuitEditor.arranging && circuitEditor.model, {}, { timeout: 90000 });
    await idle();
    const stamp = await page.locator('meta[name=inertance-simulator]').getAttribute('content');
    assert(!stamp.includes('uncommitted'), stamp);
    if (process.env.SOURCE_REV) assert(stamp.startsWith(`cwas ${process.env.SOURCE_REV} ·`), stamp);
    assert.equal(await page.inputValue('#ed-converter'), 'buck');
    assert.equal(await page.evaluate(() => circuitEditor.model.metadata.mode), 'ripple');
    assert.equal(await page.inputValue('[data-host=speed]'), '75', 'fresh playback defaults to 1x');
    await page.evaluate(() => circuitEditor.setModel({mode:'ideal'}));
    assert.equal(await page.evaluate(() => circuitEditor.schematic.key), 'buck', 'simulation settings keep the example identity');
    assert.equal(await page.evaluate(() => circuitEditor.schematic.dirty), false);
    await page.evaluate(() => circuitEditor.setModel({mode:'ripple',view:'settled'}));
    await page.click('#ed-play');
    await page.waitForFunction(() => circuitEditor.time > 0);
    await page.click('#ed-play');
    assert(await page.evaluate(() => Number.isFinite(circuitEditor.sample.state.currents.V1)));
    const out = process.env.LIVE_OUT || path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
    await page.screenshot({ path: path.join(out, 'live-desktop.png') });
    await page.click('[data-host=theme]');
    await page.screenshot({ path: path.join(out, 'live-desktop-theme.png') });
    await page.evaluate(() => { location.hash = 'fullboost'; });
    await page.waitForFunction(() => document.querySelector('#ed-converter').value === 'fullboost');
    await idle();
    assert(await page.evaluate(() => circuitEditor.document.components.some(c => c.type === 'coupled3')));
    assert.equal(await page.locator('#ed-converter optgroup[label=Memristor] option').count(), 3);
    for (const key of ['memristor', 'memristorHold', 'memristorStates']) {
      await page.selectOption('#ed-converter', key); await idle();
      assert(await page.evaluate(() => Number.isFinite(circuitEditor.sample.memristors.M1.resistance)));
      assert.equal(await page.evaluate(() => circuitEditor.routes.filter(r => r.failed).length), 0);
    }
    await page.selectOption('#ed-converter', 'fullboost'); await idle();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.click('[data-dock=simulation]');
    assert(await page.locator('#ed-model-ripple').isVisible());
    await page.screenshot({ path: path.join(out, 'live-phone.png'), fullPage: true });
    await page.selectOption('#ed-converter', 'flyback'); await idle();
    await page.evaluate(() => circuitEditor.select('T1'));
    assert.equal(await page.locator('#ed-canvas [data-differential]').count(), 1);
    assert.equal(await page.locator('[data-differential-close]').count(), 1);
    const phase = async value => page.evaluate(value => { const n=document.querySelector('#ed-scrub'); n.value=value; n.dispatchEvent(new Event('input')); return {...document.querySelector('#ed-canvas [data-differential]').dataset}; },value);
    const deliveryA=await phase(9650),deliveryB=await phase(9660);
    assert(Math.abs(+deliveryB.primary-+deliveryA.primary)<1e-9);
    assert(Math.abs(+deliveryB.carrier-+deliveryA.carrier)>1e-3);
    assert(Math.abs(+deliveryB.secondary-+deliveryA.secondary-2*(+deliveryB.carrier-+deliveryA.carrier))<1e-8);
    const demo = await page.goto(origin + '/lab/');
    assert.equal(demo.status(), 200);
    await page.waitForFunction(() => typeof d3 !== 'undefined');
    await page.waitForFunction(() => document.querySelector('#cl-type') && document.querySelector('#cl-type').value === 'buck');
    const info = await page.goto(origin + '/about/');
    assert.equal(info.status(), 200);
    assert.match(await page.textContent('main'), /Lucas Wybrandt/);
    assert.equal(await page.getByRole('link',{name:'Printables',exact:true}).getAttribute('href'),'https://www.printables.com');
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), canonical + '/about/');
    await page.screenshot({ path: path.join(out, 'live-about-phone.png'), fullPage: true });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual([...scriptHosts], [origin], 'all runtime JavaScript comes from our own site');
    const source = await page.goto(origin + '/source/'); assert.equal(source.status(), 200);
    assert.match(await page.textContent('main'), /Simulations run in your browser/);
    assert.match(await page.textContent('main'), /AGPL-3.0-or-later/);
    for (const name of ['inertance-2026-10-07-source', 'inertance-2026-10-12-source', 'inertance-2026-10-28-source', 'inertance-2026-11-15-source', 'inertance-2026-11-15-source-r2', 'inertance-2026-12-01-source','inertance-2026-12-02-source','inertance-2026-12-02-source-r2','inertance-2026-12-03-source']) {
      const verified = await page.evaluate(async name => {
        const zip = await fetch(`/source/${name}.zip`), sum = await fetch(`/source/${name}.sha256`);
        if (!zip.ok || !sum.ok) return false;
        const bytes = await zip.arrayBuffer(), expected = (await sum.text()).trim().split(/\s/)[0];
        const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
        return actual === expected;
      }, name); assert(verified, name + ' unauthenticated source hash');
    }
    for (const path of ['/LICENSE', '/SOFTWARE-NOTICE.md', '/CONTENT-LICENSE.md', '/CONTRIBUTING.md', '/THIRD-PARTY-NOTICES.md', '/assets/vendor/d3.BUNDLE-NOTICES.txt', '/changelog/']) {
      assert.equal(await page.evaluate(async path => (await fetch(path)).status, path), 200, path);
    }
    const reference = await page.goto(origin + '/analogy/'); assert.equal(reference.status(), 200);
    assert.equal(await page.getByRole('heading', {name:'How it works',exact:true}).count(), 1);
    assert.equal(await page.locator('.law-pair .katex-mathml math').count(), 32);
    await page.locator('main img').evaluateAll(imgs => imgs.forEach(i => i.loading='eager'));
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
    assert.equal(await page.locator('main img').count(), 23);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({path:path.join(out,'live-analogy-phone.png'),fullPage:true});
    const sitemap = await page.goto(origin + '/sitemap.xml');
    assert.equal(sitemap.status(), 200);
    assert((await sitemap.text()).includes(canonical + '/about/'));
    assert.deepEqual(errors, []);
    console.log('Production: site entry, committed source stamp, 1x playback, clean simulation edits, three memory examples, release source downloads/hashes, analogy figures/math, licences/changelog, fullboost hash, themes, phone, lab, about, sitemap, local runtime scripts and zero browser errors passed. ' + stamp);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
