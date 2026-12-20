const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
async function main(){
 let server,browser;const evidence={checkedAt:new Date().toISOString(),scope:'Actual native product experiment, cinematic landing controls and unchanged original Studio entry; no real-account/backend or cross-user certification',viewports:[],languages:[]};
 try{
  let base=process.env.LANDING_BASE_URL;
  if(!base){const dist=path.resolve('dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.ttf':'font/ttf','.txt':'text/plain'};server=http.createServer(async(req,res)=>{const filename=path.resolve(dist,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(filename!==dist&&!filename.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}try{const file=filename===dist?path.join(dist,'index.html'):filename;const bytes=await fs.readFile(file);res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(bytes);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}/`;}
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||(require('node:fs').existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
  for(const [width,height] of [[1440,900],[320,568],[568,320]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:width===568?'reduce':'no-preference'});const page=await context.newPage();const errors=[];const outside=[];let accountStarts=0;
   await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==new URL(base).origin){outside.push(url.origin);return route.abort();}return route.continue();});
   page.on('pageerror',e=>errors.push(e.message));page.on('request',req=>{if(req.url().includes('/api/account')&&req.method()==='POST')accountStarts++;});
   await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('.ec-title').waitFor();await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('.ec-header nav a').count(),5);assert.equal(await page.locator('.ec-footer a').count(),9);
   const hrefs=await page.locator('.ec-header nav a').evaluateAll(as=>as.map(a=>[a.href,a.target,a.rel]));for(const [i,slug]of ['elektroniker','trading','ai','evangelist','politics'].entries()){assert.equal(hrefs[i][0],`https://hephzibahbehulah.com/brands/${slug}`);assert.equal(hrefs[i][1],'_blank');assert(hrefs[i][2].includes('noopener'));}
   for(const selector of ['.ec-header a','.ec-dock button','.ec-title a','.ec-footer a'])for(const el of await page.locator(selector).all()){assert(await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),`${selector} must be visible and pointer-reachable ${width}x${height}`);}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),'No page scrolling');
   await page.screenshot({path:`/tmp/electrocad-sps-${width}-${height}.png`});
   const before=await page.evaluate(()=>localStorage.getItem('adigun-electro-cad.project.v2'));
   if(height>400){
    for(const lang of ['en','de','yo','pcm']){
     await page.locator('[data-panel=settings]').click();await page.locator('.ec-settings select').first().selectOption(lang);await page.locator('.ec-close').click();
     assert.equal(await page.locator('html').getAttribute('lang'),lang);
     await page.locator('[data-panel=learn]').click();await page.locator('.native-studio-preview svg.schematic').waitFor();assert.equal(await page.locator('.native-studio-preview .schematic-component').count(),9);
     for(const control of await page.locator('.native-preview-controls button').all())assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'Native controls fit alongside actual canvas');
     await page.locator('[data-native-action=start]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('1470 rpm / 7.5 kW'));
     await page.locator('[data-native-action=breaker]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));assert((await page.locator('[data-native-result=coil]').innerText()).includes('CLOSED'));
     await page.locator('[data-native-action=breaker]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('1470 rpm'));
     await page.locator('[data-native-action=overload]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
     await page.locator('[data-native-action=overload]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));
     await page.locator('[data-native-action=start]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('1470 rpm'));
     await page.locator('[data-native-action=stop]').click();assert((await page.locator('[data-native-result=motor]').innerText()).includes('STANDBY'));await page.locator('[data-native-action=reset]').click();
     if(lang==='en')await page.screenshot({path:`/tmp/electrocad-native-${width}-${height}.png`});await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);assert.equal(await page.locator('[data-panel=learn]').evaluate(e=>e===document.activeElement),true);
     await page.locator('[data-panel=search]').click();const field=page.locator('input[type=search]');await field.fill('zzzz-missing');assert.equal(await page.locator('.ec-search-results button').count(),0);await field.fill('');assert.equal(await page.locator('.ec-search-results button').count(),3);await page.locator('.ec-search-results button').first().click();await page.locator('svg.schematic').waitFor();await page.keyboard.press('Escape');
     evidence.languages.push({viewport:`${width}x${height}`,lang,nativeMotorSequence:true,search:true,closeAndFocus:true});
    }
    await page.locator('[data-panel=settings]').click();await page.locator('.ec-settings select').first().selectOption('en');await page.locator('.ec-settings select').nth(1).selectOption('native');await page.locator('.ec-close').click();assert((await page.locator('.ec-background source').first().getAttribute('src')).includes('electrocad-native-studio'));await page.locator('[data-panel=settings]').click();await page.locator('.ec-settings select').nth(1).selectOption('city');await page.locator('.ec-close').click();
    await page.locator('[data-action=motion]').click();assert.equal(await page.locator('.ec-background').evaluate(v=>v.paused),true);await page.locator('[data-action=motion]').click();await page.waitForFunction(()=>!document.querySelector('.ec-background').paused);
    await page.locator('[data-panel=film]').click();await page.locator('dialog video').waitFor();assert((await page.locator('dialog video source').first().getAttribute('src')).includes('electrocad-native-studio'));await page.keyboard.press('Escape');
    await page.locator('[data-panel=info]').click();assert(await page.getByText('SIL OFL 1.1',{exact:true}).isVisible());await page.keyboard.press('Escape');
   }else assert.equal(await page.locator('.ec-background').evaluate(v=>v.paused),true,'Reduced motion pauses background');
   assert.equal(accountStarts,0,'Landing does not start account access');assert.equal(await page.evaluate(()=>localStorage.getItem('adigun-electro-cad.project.v2')),before,'Practice does not overwrite project');assert.deepEqual(outside,[],'Landing loads no external runtime dependencies');
   await page.locator('#ec-top-entry').click();await page.locator('.projects-menu>summary').waitFor();assert.equal(new URL(page.url()).hash,'#studio');assert(!await page.locator('.ec-title').isVisible());const lockedAccount=page.locator('dialog.electro-auth-lock[open]');if(await lockedAccount.count())await lockedAccount.locator('[data-account-home]').click();else await page.locator('#hb-company-header .hb-studio-link').click();await page.locator('.ec-title').waitFor();assert.equal(errors.length,0,errors.join('\n'));
   evidence.viewports.push({width,height,layout:true,topEntryAndReturn:true,errors,outsideRuntimeRequests:outside});await context.close();console.log(`PASS ${width}x${height}`);
  }
  const evidenceFile=process.env.LANDING_EVIDENCE_FILE||'development/cinematic-native-evidence.json';
  await fs.mkdir(path.dirname(evidenceFile),{recursive:true});await fs.writeFile(evidenceFile,JSON.stringify(evidence,null,2)+'\n');
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
