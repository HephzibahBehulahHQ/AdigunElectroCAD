// Exact-source authorization for this user's public SEO/PWA increment only.
// It does not confer product owner review or pass canonical acceptance gates.
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspectReleaseGate} from './product-release-gate.mjs';

const recordPath='development/public-pwa-release.json';
const authorization='user-authorized-electrocad-public-pwa-seo-install-20261230-v1';

export function sourcePaths(root=process.cwd()) {
  return execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'})
    .split('\0').filter(path=>path&&path!==recordPath).sort();
}

export function sourceDigest(paths,root=process.cwd()) {
  const index=new Map(execFileSync('git',['ls-files','--stage','-z'],{cwd:root})
    .toString().split('\0').filter(Boolean).map(row=>{
      const tab=row.indexOf('\t');
      const [mode,oid,stage]=row.slice(0,tab).split(' ');
      if(stage!=='0')throw Error('Unmerged source');
      return [row.slice(tab+1),{mode,oid}];
    }));
  const materialized=[];
  for(const path of paths) {
    if(typeof path!=='string'||isAbsolute(path)||path.split(/[\\/]/).includes('..'))throw Error('Nonlocal path');
    const entry=index.get(path);
    if(!entry||!['100644','100755'].includes(entry.mode))throw Error('Untracked/nonregular source');
    const target=realpathSync(resolve(root,path));
    const rel=relative(realpathSync(root),target);
    if(isAbsolute(rel)||rel.startsWith('..')||!statSync(target).isFile())throw Error('Nonlocal file');
    materialized.push(path);
  }
  for(let offset=0;offset<materialized.length;) {
    const batch=[];let size=0;
    while(offset<materialized.length&&size+materialized[offset].length<12000) {
      const path=materialized[offset++];batch.push(':(literal)'+path);size+=path.length+16;
    }
    try {execFileSync('git',['diff','--quiet','--',...batch],{cwd:root});}
    catch(error) {if(error.status===1)throw Error('Source differs from indexed blob');throw error;}
  }
  const hash=createHash('sha256');
  for(const path of paths) {
    const entry=index.get(path);
    hash.update(path+'\0'+entry.mode+'\0'+entry.oid+'\0');
  }
  return hash.digest('hex');
}

export function inspectPublicPwaRelease(record,gate,{root=process.cwd()}={}) {
  const canonical=inspectReleaseGate(gate,{root});
  const pending=[...canonical.pending].sort();
  let allowed=false;
  try {
    const actual=sourcePaths(root);
    allowed=canonical.errors.length===0&&
      record.product==='AdigunElectroCAD'&&gate.product==='AdigunElectroCAD'&&
      record.authorization===authorization&&
      Array.isArray(record.files)&&record.files.length>0&&
      new Set(record.files).size===record.files.length&&
      JSON.stringify(record.files)===JSON.stringify(actual)&&
      record.sourceDigest===sourceDigest(record.files,root)&&
      Array.isArray(record.acceptedPendingGates)&&
      new Set(record.acceptedPendingGates).size===record.acceptedPendingGates.length&&
      JSON.stringify([...record.acceptedPendingGates].sort())===JSON.stringify(pending);
  } catch {allowed=false;}
  return {
    publicPwaReleaseAllowed:allowed,
    canonicalReleaseGatePassed:canonical.releaseAllowed,
    pendingEvidenceStillUnverified:pending,
    authorizationScope:'User-authorized public homepage SEO/PWA metadata, manifest, icons, sitemap and robots reference only. This record does not claim product owner review. Native, backend, account, privacy and all thirteen canonical product acceptance gates remain pending.'
  };
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result=inspectPublicPwaRelease(
      JSON.parse(readFileSync(recordPath,'utf8')),
      JSON.parse(readFileSync('development/release-gate.json','utf8'))
    );
    console.log(JSON.stringify(result,null,2));
    if(!result.publicPwaReleaseAllowed)process.exitCode=1;
  } catch(error) {
    console.error('Public PWA release record unavailable: '+error.message);
    process.exitCode=1;
  }
}
