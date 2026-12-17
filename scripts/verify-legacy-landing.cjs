const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

async function main() {
  const dist = path.resolve('dist');
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
  let server;
  let browser;
  try {
    let base = process.env.LANDING_BASE_URL;
    if (!base) {
      server = http.createServer(async (req,res) => {
        const filename = path.resolve(dist, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname));
        if (filename !== dist && !filename.startsWith(dist + path.sep)) {res.writeHead(403);res.end();return;}
        const file = filename === dist ? path.join(dist,'index.html') : filename;
        try {const bytes=await fs.readFile(file);res.writeHead(200,{'content-type':types[path.extname(file)] || 'application/octet-stream'});res.end(bytes);}
        catch {res.writeHead(404);res.end();}
      });
      await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
      base = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined});
    for (const [width,height] of [[2035,1090],[1440,900],[768,1024],[390,844],[320,568],[568,320],[667,375],[844,390]]) {
      const page = await browser.newPage({viewport:{width,height}});
      let accountStarts=0;
      page.on('request',request=>{if(request.url().includes('/api/account') && request.method()==='POST'){try{const body=request.postDataJSON();if(body.step==='guest' && body.allowStart===true)accountStarts++;}catch{}}});
      await page.goto(base + (base.includes('?')?'&':'?') + 'cinema=0',{waitUntil:'domcontentloaded'});
      await page.locator('.native-studio-preview svg.schematic').waitFor();
      assert.equal(await page.locator('.native-studio-preview .schematic-component').count(),9,'Draw the actual native source-backed project');
      const savedProject=await page.evaluate(()=>localStorage.getItem('adigun-electro-cad.project.v2'));
      await page.locator('[data-native-action=start]').click();
      await page.waitForTimeout(150);
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('1470 rpm / 7.5 kW'));
      await page.locator('[data-native-action=breaker]').click();
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
      assert((await page.locator('[data-native-result=coil]').innerText()).includes('CLOSED'));
      await page.locator('[data-native-action=breaker]').click();
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('1470 rpm'));
      await page.locator('[data-native-action=stop]').click();
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
      await page.locator('[data-native-action=start]').click();
      await page.locator('[data-native-action=overload]').click();
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
      await page.locator('[data-native-action=overload]').click();
      assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
      await page.locator('[data-native-action=reset]').click();
      assert.equal(accountStarts,0,'The educational landing must not start a Studio guest trial');
      assert.equal(await page.evaluate(()=>localStorage.getItem('adigun-electro-cad.project.v2')),savedProject,'Landing practice must not overwrite native project storage');
      assert.equal(await page.locator('.motor-study').count(),0,'Do not replace native Studio with a separate generic simulator');
      assert.equal(await page.locator('#hb-company-header .hb-brand-link').count(),5);
      assert.equal(await page.locator('#hb-company-footer .hb-brand-link').count(),5);
      for (const expanded of [false,true,false]) {
        const toggle=page.locator('.hb-footer-toggle');
        if ((await toggle.getAttribute('aria-expanded')==='true')!==expanded) await toggle.click();
        await page.waitForTimeout(100);
        if (expanded) await page.locator('[data-native-action=start]').click();
        const layout=await page.evaluate(()=>{
          const box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,scroll:e.scrollHeight,client:e.clientHeight};};
          return {width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,main:box('.studio-overview>main'),preview:box('.native-studio-preview'),footer:box('#hb-company-footer')};
        });
        const label=JSON.stringify({width,height,expanded,layout});
        assert(layout.width<=width+1 && layout.height<=height+1,label);
        assert(layout.main.bottom<=layout.footer.top+1,label);
        assert(layout.preview.top>=layout.main.top-1 && layout.preview.bottom<=layout.main.bottom+1,label);
        assert(layout.main.scroll<=layout.main.client+2,label);
        const drawing=await page.locator('.native-preview-canvas').boundingBox();
        assert(drawing && drawing.height>=50,'The actual drawing must remain visible with its controls');
        for (const control of await page.locator('.native-preview-controls button').all()) {
          const visible=await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
          assert(visible,'Each native landing control must remain unobscured');
        }
        if (expanded) assert.equal(await page.locator('.hb-social-link:visible').count(),9);
      }
      await page.locator('.studio-guide-disclosure>summary').click();
      await page.locator('.studio-overview>main').evaluate(e=>e.scrollTop=e.scrollHeight);
      await page.waitForTimeout(100);
      const hit=await page.locator('.studio-guide article:last-child a').evaluate(e=>{
        e.scrollIntoView({block:'nearest',behavior:'instant'});
        const r=e.getBoundingClientRect(),footer=document.querySelector('#hb-company-footer').getBoundingClientRect();
        return {aboveFooter:r.bottom<=footer.top,clickable:e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))};
      });
      assert(hit.aboveFooter && hit.clickable,'Last help link must remain unobscured and clickable');
      await page.locator('.studio-guide-disclosure>summary').click();
      if (width===1440) {
        await page.locator('#hb-company-header .hb-studio-link').click();
        await page.locator('.projects-menu>summary').waitFor();
        const nativeHud=await page.locator('.focus-canvas-simulation button').first().evaluate(e=>{const r=e.getBoundingClientRect(),f=document.querySelector('#hb-company-footer').getBoundingClientRect();return {aboveFooter:r.bottom<=f.top,locked:e.closest('main')?.inert,clickable:e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))};});
        assert(nativeHud.aboveFooter,'Native Studio Run control must remain above the company footer');
        if (!nativeHud.locked) assert(nativeHud.clickable,'An unlocked Studio Run control must remain clickable');
        await page.locator('#hb-company-header .hb-studio-link').click();
        await page.locator('.native-studio-preview svg.schematic').waitFor();
      }
      await page.close();
      console.log(`PASS landing ${width}x${height}: native renderer/runtime, real start/stop/breaker/overload outputs, no default scrolling, footer collapse and final-content hit targets`);
    }
  } finally {await browser?.close();if(server) await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
