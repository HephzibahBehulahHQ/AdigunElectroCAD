import {mkdtemp,readFile,writeFile,mkdir,copyFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {createServer} from 'node:http';
import worker from '../../cloudflare/account.mjs';
import {origins,parseLocalStatus,hostedRunnerOnly} from './local-boundary.mjs';
import {nativeJourney} from './native-journey.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const migrations=Object.freeze(['202611020001_adigunelectrocad_cloud_projects.sql','202611220001_adigunelectrocad_product_accounts.sql','202611220002_adigunelectrocad_require_verified_session.sql','20261220000500_adigunelectrocad_minimal_table_privileges.sql','20261220125633_adigunelectrocad_session_lifecycle.sql']);
const excluded='realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.ttf':'font/ttf','.txt':'text/plain'};
function childEnv(){const env={...process.env};for(const key of Object.keys(env))if(key.startsWith('SUPABASE_')||key.startsWith('PG')||key==='DATABASE_URL')delete env[key];return env;}
function command(bin,args,{env=childEnv(),input,timeout=600000}={}){const result=spawnSync(bin,args,{cwd:root,env,input,encoding:'utf8',timeout,maxBuffer:16*1024*1024,stdio:['pipe','pipe','pipe']});if(result.error||result.status!==0)throw Error('Disposable command failed');return result.stdout;}
function supabase(temp,args){const cli=process.env.ELECTROCAD_SUPABASE_CLI,runnerTemp=process.env.RUNNER_TEMP;if(!cli||!runnerTemp||!resolve(cli).startsWith(resolve(runnerTemp)+sep))throw Error('Pinned disposable CLI path required');return command(cli,['--workdir',temp,...args]);}
async function application(config,proof){
 const accountEnv={SUPABASE_URL:config.apiUrl,SUPABASE_PUBLISHABLE_KEY:config.key,ACCOUNT_SECRET:randomBytes(36).toString('hex'),ACCOUNT_RPC_PROOF:proof,ACCOUNT_LIMITER:{limit:async()=>({success:true})}};
 // Only the Cloudflare limiter binding is controlled; real GoTrue/REST/SMTP remain untouched.
 const server=createServer(async(req,res)=>{try{
  const url=new URL(req.url,origins.app);
  if(url.origin!==origins.app){res.writeHead(400);res.end();return;}
  if(url.pathname==='/api/account'){
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32768)throw Error('Account request too large');chunks.push(chunk);}
   const headers=new Headers();for(const [name,value] of Object.entries(req.headers))if(typeof value==='string')headers.set(name,value);headers.set('CF-Connecting-IP','127.0.0.1');
   const response=await worker.fetch(new Request(url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)}),accountEnv);
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  if(url.pathname==='/runtime-config.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end('window.ADIGUN_ELECTRO_CAD_RUNTIME_CONFIG=Object.freeze('+JSON.stringify({supabaseUrl:config.apiUrl,supabaseAnonKey:config.key,supabaseSchema:'adigunelectrocad',authRedirectUrl:origins.app})+');');return;}
  const dist=join(root,'dist'),file=url.pathname==='/'?join(dist,'index.html'):resolve(dist,'.'+decodeURIComponent(url.pathname));if(file!==dist&&!file.startsWith(dist+sep)){res.writeHead(403);res.end();return;}
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(503,{'Content-Type':'application/json'});res.end('{"error":"disposable-service-unavailable"}');}});
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(3108,'127.0.0.1',ok)});return server;
}
export async function run(){
 hostedRunnerOnly(process.env);
 let stage='prepare-disposable-stack',temp,server,network,projectId,started=false,passed=false,failure,journey,cleanup=false;
 const resultFile=process.env.ELECTROCAD_PROVIDER_RESULT||join(tmpdir(),'electrocad-disposable-provider-result.json');
 const proof=randomBytes(36).toString('hex');
 try{
  temp=await mkdtemp(join(tmpdir(),'electrocad-supabase-mailpit-'));await mkdir(join(temp,'supabase','migrations'),{recursive:true});
  const config=JSON.parse(await readFile(join(root,'tests/mailpit/config.json'),'utf8'));config.project_id='electrocad-mailpit-'+randomBytes(6).toString('hex');projectId=config.project_id;await writeFile(join(temp,'supabase','config.json'),JSON.stringify(config,null,2));await copyFile(join(root,'tests/mailpit/otp.html'),join(temp,'supabase','otp.html'));await chmod(join(temp,'supabase','otp.html'),0o644);
  await copyFile(join(root,'tests/mailpit/disposable-prerequisites.sql'),join(temp,'supabase/migrations/20260101000000_disposable_electrocad_prerequisites.sql'));
  for(const name of migrations)await copyFile(join(root,'supabase/migrations',name),join(temp,'supabase/migrations',name));
  stage='create-loopback-network';network=command('docker',['network','create','--opt','com.docker.network.bridge.host_binding_ipv4=127.0.0.1',projectId]).trim();
  stage='start-disposable-supabase';started=true;supabase(temp,['start','--network-id',network,'--exclude',excluded]);
  stage='verify-mounted-otp-templates';const expectedTemplate=await readFile(join(temp,'supabase/otp.html'),'utf8');for(const template of ['confirmation','magic_link','recovery'])if(command('docker',['exec',`supabase_kong_${projectId}`,'cat',`/home/kong/templates/email/${template}.html`])!==expectedTemplate)throw Error('Disposable token template not mounted');
  stage='restart-disposable-auth-after-kong';command('docker',['restart',`supabase_auth_${projectId}`]);let healthy=false;for(let attempt=0;attempt<30;attempt++){if(command('docker',['inspect','--format','{{.State.Health.Status}}',`supabase_auth_${projectId}`]).trim()==='healthy'){healthy=true;break;}await delay(1000);}if(!healthy)throw Error('Disposable Auth not healthy');
  stage='validate-disposable-status';const local=parseLocalStatus(supabase(temp,['status','-o','env']));
  stage='seed-disposable-worker-proof';const proofHash=createHash('sha256').update(proof).digest('hex');const dbEnv={...childEnv(),PGHOST:'127.0.0.1',PGPORT:'54322',PGUSER:decodeURIComponent(local.db.username),PGPASSWORD:decodeURIComponent(local.db.password),PGDATABASE:'postgres'};
  command('psql',['--no-psqlrc','--quiet','--set','ON_ERROR_STOP=1'],{env:dbEnv,input:`insert into adigunelectrocad_private.account_worker_key(singleton,proof_hash) values(true,decode('${proofHash}','hex')); notify pgrst,'reload schema';`});
  stage='start-loopback-native-product';server=await application(local,proof);
  journey=await nativeJourney({key:local.key,setStage:value=>{stage=value;}});passed=true;
 }catch(error){const safe=new Map([['Secure product challenge cookie was not retained','CHALLENGE_COOKIE'],['Disposable email contained no verification code','MAIL_TEMPLATE_TOKEN'],['Disposable mailbox list unavailable','MAILPIT_LIST'],['Disposable mailbox message unavailable','MAILPIT_MESSAGE']]);failure={stage,errorType:error?.name==='AssertionError'?'assertion':'isolated-provider-failure',reason:safe.get(error?.message)};}
 finally{
  if(server)await new Promise(ok=>server.close(ok));
  if(started&&temp){try{supabase(temp,['stop','--no-backup']);cleanup=true;}catch{passed=false;failure={stage:'stop-disposable-stack',errorType:'cleanup-failure'};}}
  if(network){try{if(command('docker',['network','ls','--filter','id='+network,'--format','{{.ID}}']).trim())command('docker',['network','rm',network]);}catch{passed=false;cleanup=false;failure={stage:'remove-disposable-loopback-network',errorType:'cleanup-failure'};}}
  if(temp)await rm(temp,{recursive:true,force:true});
 }
 const evidence={passed,engine:'Disposable Supabase Auth/PostgreSQL and Mailpit SMTP',product:'AdigunElectroCAD',...journey,cleanup,productionAcceptance:false,hostedHqQueries:0,hostedHqWrites:0,cloudflareLimiter:'controlled test binding; production abuse controls unchanged',unsupportedAcceptance:['Production SMTP','Hosted HQ accounts','OS file-picker destination','Profile/avatar service'],migrationAllowlist:migrations,failure};
 await writeFile(resultFile,JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify({passed,engine:evidence.engine,product:evidence.product,cleanup,failure}));
 if(!passed)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)run().catch(()=>{console.error('Disposable provider prerequisite failed before any acceptance result.');process.exitCode=1;});
