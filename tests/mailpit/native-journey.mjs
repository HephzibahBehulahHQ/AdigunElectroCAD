import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {origins} from './local-boundary.mjs';

// No account/REST response fixtures, screenshots, traces, mail bodies or credentials in logs.
export async function nativeJourney({key,setStage}){
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--no-proxy-server']});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 const forbidden=[],pageErrors=[];
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(!['http:','https:'].includes(url.protocol)||[origins.app,origins.supabase].includes(url.origin))return route.continue();forbidden.push(url.origin);return route.abort();});
 const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',()=>pageErrors.push('native-page-error'));
 const suffix=randomBytes(8).toString('hex'),password=randomBytes(24).toString('base64url'),replacement=randomBytes(24).toString('base64url');
 const accounts={A:`electrocad-a-${suffix}@example.test`,B:`electrocad-b-${suffix}@example.test`};
 async function mails(){const r=await fetch(origins.mailpit+'/api/v1/messages?limit=100',{redirect:'error',signal:AbortSignal.timeout(8000)});assert.ok(r.ok,'Disposable mailbox list unavailable');const body=await r.json();return body.messages||body.Messages||[];}
 const mailId=message=>message.ID||message.Id||message.id;
 async function freshCode(email,existing){for(let attempt=0;attempt<60;attempt++){const found=(await mails()).find(m=>!existing.has(mailId(m))&&(m.To||[]).some(to=>(to.Address||to.address)===email));if(found){const r=await fetch(origins.mailpit+'/api/v1/message/'+encodeURIComponent(mailId(found)),{redirect:'error',signal:AbortSignal.timeout(8000)});assert.ok(r.ok,'Disposable mailbox message unavailable');const body=await r.json(),html=body.HTML||body.Html||'',text=body.Text||body.text||'';const code=/<strong>\s*([0-9]{6,10})\s*<\/strong>/i.exec(html)?.[1]||/([0-9]{6,10})/.exec(text)?.[1];assert.ok(code,'Disposable email contained no verification code');return code;}await delay(500);}throw Error('Disposable email delivery deadline exceeded');}
 async function panel(){const d=page.locator('dialog.auth-panel');if(!await d.isVisible())await page.locator('.account-button').click();await d.waitFor();return d;}
 async function challenge(mode,email,secret){
  const prefix=mode+'-'+(email===accounts.A?'a':'b');setStage(prefix+'-request');
  const d=await panel();
  if(mode==='register')await d.getByRole('button',{name:'Create account',exact:true}).click();
  if(mode==='reset-password')await d.getByRole('button',{name:'Forgot password?',exact:true}).click();
  await d.locator('input[type=email]').fill(email);await d.locator('input[type=password]').fill(secret);
  await delay(1100);const existing=new Set((await mails()).map(mailId));
  await d.getByRole('button',{name:mode==='register'?'Create account':mode==='reset-password'?'Send reset code':'Sign in',exact:true}).click();
  await d.locator('input[autocomplete=one-time-code]').waitFor();
  setStage(prefix+'-challenge-cookie');
  assert.ok((await context.cookies()).some(c=>c.name==='__Host-adigunelectrocad-account'&&c.domain==='127.0.0.1'&&c.path==='/'&&c.secure&&c.httpOnly),'Secure product challenge cookie was not retained');
  setStage(prefix+'-mailpit-token');const code=await freshCode(email,existing);
  // evaluate avoids Playwright failure logs echoing a verification code argument.
  await d.locator('input[autocomplete=one-time-code]').evaluate((input,value)=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));},code);
  setStage(prefix+'-verify-result');await d.getByRole('button',{name:'Verify code',exact:true}).click();
  if(mode==='register'){await d.getByRole('status').filter({hasText:'Account verified.'}).waitFor();assert.equal(await page.locator('.account-button').getAttribute('data-login-status'),'guest');}
  else if(mode==='reset-password'){await d.getByRole('status').filter({hasText:'Password reset.'}).waitFor();assert.equal(await page.locator('.account-button').getAttribute('data-login-status'),'guest');}
  else{await page.locator('.account-button[data-login-status=signed-in]').waitFor();await d.getByRole('button',{name:'Close',exact:true}).click();}
 }
 async function token(){const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('adigunelectrocad.auth.v1')||'null')?.access_token);assert.ok(typeof result==='string','Verified native session missing');return result;}
 async function rest(accessToken,query,method='GET',body){const r=await fetch(origins.supabase+'/rest/v1/projects'+query,{method,headers:{apikey:key,Authorization:'Bearer '+accessToken,'Content-Type':'application/json','Accept-Profile':'adigunelectrocad','Content-Profile':'adigunelectrocad',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});return{status:r.status,body:await r.json().catch(()=>null)};}
 async function save(name,destination){await page.keyboard.press('Control+s');const d=page.locator('.electro-manual-save');await d.getByLabel('Project name',{exact:true}).fill(name);await d.getByLabel('Where do you want to save?',{exact:true}).selectOption(destination);await d.getByRole('button',{name:'Save to selected destination',exact:true}).click();await d.getByRole('status').filter({hasText:destination==='cloud'?'Saved to your cloud account.':'Saved in this browser.'}).waitFor();await d.getByRole('button',{name:'Close',exact:true}).click();}
 async function signout(){const d=await panel();await d.getByRole('button',{name:'Sign out',exact:true}).click();await d.getByRole('status').filter({hasText:'Signed out.'}).waitFor();assert.equal(await page.locator('.account-button').getAttribute('data-login-status'),'guest');}
 async function privateList(){const d=await panel();await d.getByRole('button',{name:'My browser projects',exact:true}).click();const list=page.locator('.electro-manual-save');await list.waitFor();return list;}
 try{
  setStage('native-guest');await page.goto(origins.app+'/#studio',{waitUntil:'domcontentloaded'});await page.locator('.account-button[data-login-status=guest]').waitFor();await page.waitForFunction(()=>!document.querySelector('.electro-auth-lock'));
  setStage('register-a');await challenge('register',accounts.A,password);
  setStage('separate-sign-in-a');await challenge('sign-in',accounts.A,password);const tokenA=await token();
  const aName='Private A '+suffix,bName='Private B '+suffix;
  setStage('native-import-a');const fixture=JSON.parse(await readFile(new URL('../../public/examples/finder-3851-changeover-panel.json',import.meta.url)));fixture.id=randomUUID();fixture.name=aName;await page.locator('.menu-file-control input[type=file]').first().setInputFiles({name:'disposable-native.adigunelectrocad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});await page.locator('.project-status strong').filter({hasText:aName}).waitFor();const circuitSheet=fixture.sheets.find(sheet=>sheet.document.components.length>0);assert.ok(circuitSheet,'Native fixture has no circuit sheet');await page.locator('.sheet-picker summary').click();await page.locator('.sheet-picker').getByRole('button',{name:(fixture.sheets.indexOf(circuitSheet)+1)+'. '+circuitSheet.name,exact:true}).click();await page.locator('.drawing-area .schematic-component').first().waitFor();setStage('native-browser-save-a');await save(aName,'browser');setStage('native-cloud-save-a');await save(aName,'cloud');
  const aRead=await rest(tokenA,'?select=id,user_id,name,document&name=eq.'+encodeURIComponent(aName));assert.equal(aRead.status,200);assert.equal(aRead.body?.length,1);const aRow=aRead.body[0];assert.ok(aRow.document.id===fixture.id&&aRow.document.sheets.length===fixture.sheets.length,'Native cloud content changed');
  setStage('restored-session');const mailCount=(await mails()).length;await page.reload({waitUntil:'domcontentloaded'});await page.locator('.account-button[data-login-status=signed-in]').waitFor();assert.equal((await mails()).length,mailCount,'Session restoration sent another email');const aList=await privateList();assert.equal(await aList.locator('li').count(),1);await aList.getByRole('button',{name:aName,exact:false}).click();await page.locator('.project-status strong').filter({hasText:aName}).waitFor();
  setStage('logout-a');await signout();const revoked=await rest(tokenA,'?select=id&id=eq.'+aRow.id);assert.ok(revoked.status===401||revoked.status===403||revoked.status===200&&revoked.body?.length===0,'Logged-out product session retained private authority');assert.ok(!(await page.locator('.project-status').textContent()).includes(aName));
  setStage('register-b');await challenge('register',accounts.B,password);setStage('separate-sign-in-b');await challenge('sign-in',accounts.B,password);const tokenB=await token();assert.ok(!(await page.locator('.project-status').textContent()).includes(aName));assert.equal(await page.locator('.schematic-component').count(),0,'New identity retained another owner canvas');const bList=await privateList();assert.equal(await bList.locator('li').count(),0);await bList.getByRole('button',{name:'Close',exact:true}).click();
  setStage('native-save-b');await save(bName,'browser');await save(bName,'cloud');
  setStage('direct-owner-isolation');const deniedRead=await rest(tokenB,'?select=id&id=eq.'+aRow.id);assert.equal(deniedRead.status,200);assert.equal(deniedRead.body?.length,0);for(const method of ['PATCH','DELETE']){const denied=await rest(tokenB,'?id=eq.'+aRow.id,method,method==='PATCH'?{name:'Cross-owner attempt'}:undefined);assert.equal(denied.status,200);assert.equal(denied.body?.length,0);}const deniedCreate=await rest(tokenB,'','POST',{user_id:aRow.user_id,name:'Cross-owner attempt',document:aRow.document});assert.ok(deniedCreate.status===401||deniedCreate.status===403,'Caller-supplied owner bypassed server authority');
  setStage('return-to-a');await signout();await challenge('sign-in',accounts.A,password);const returned=await rest(await token(),'?select=id,name,document&id=eq.'+aRow.id);assert.equal(returned.status,200);assert.equal(returned.body?.length,1);assert.ok(returned.body[0].name===aName&&returned.body[0].document.id===fixture.id,'Other identity modified the preserved native project');const returnedList=await privateList();assert.equal(await returnedList.locator('li').count(),1);await returnedList.getByRole('button',{name:aName,exact:false}).click();await page.locator('.project-status strong').filter({hasText:aName}).waitFor();
  setStage('password-recovery');await signout();await challenge('reset-password',accounts.A,replacement);
  setStage('old-password-denied');const d=await panel();await d.locator('input[type=email]').fill(accounts.A);await d.locator('input[type=password]').fill(password);const before=(await mails()).length;await d.getByRole('button',{name:'Sign in',exact:true}).click();await d.getByRole('status').filter({hasText:'did not match'}).waitFor();assert.equal((await mails()).length,before,'Wrong product password triggered email');
  setStage('fresh-sign-in-after-recovery');await challenge('sign-in',accounts.A,replacement);const recoveryRead=await rest(await token(),'?select=id&id=eq.'+aRow.id);assert.equal(recoveryRead.status,200);assert.equal(recoveryRead.body?.length,1);await signout();
  assert.equal(pageErrors.length,0,'Native browser emitted errors');assert.equal(forbidden.length,0,'Native product attempted a non-disposable connection');
  return{nativeBrowser:true,registration:true,separateFreshCodeSignIn:true,sessionRestoreWithoutMail:true,recovery:true,logoutRevokesProductAuthority:true,browserOwnerIsolation:true,privateCloudOwnerCrud:true,directOwnerMismatchDenied:true,returnToOwnerPreserved:true,mailMessages:(await mails()).length,pageErrors:0,nonLoopbackRequests:0};
 }finally{await context.close();await browser.close();}
}
