// Additive product-local account authorization. Drafts never authorize publication.
import {readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspectReleaseGate} from './product-release-gate.mjs';
export const accountRecordPath='development/owner-reviewed-account-release.json';
export const accountScope='ElectroCAD account/workspace/save increment only; pending hosted privacy, profile/avatar and real-provider acceptance remain unverified.';
export const accountDecision='Current owner explicitly authorizes the ElectroCAD account rollout/publication. Root independently reviewed and approved this exact product source; the historical cinematic receipt is not reused.';
const git=(root,args,options={})=>execFileSync('git',args,{cwd:root,...options});
export function accountSourcePaths(root=process.cwd(),commit){const files=git(root,commit?['ls-tree','-rz','--name-only',commit]:['ls-files','-z'],{encoding:'utf8'}).split('\0');return files.filter(p=>p&&p!==accountRecordPath).sort();}
export function accountSourceDigest(files,root=process.cwd(),commit){const hash=createHash('sha256');for(const path of files){if(typeof path!=='string'||isAbsolute(path)||path.split(/[\\/]/).includes('..'))throw Error('Nonlocal source');let bytes;if(commit){bytes=git(root,['show',`${commit}:${path}`],{maxBuffer:32*1024*1024});}else{const file=realpathSync(resolve(root,path)),rel=relative(realpathSync(root),file);if(isAbsolute(rel)||rel.startsWith('..')||!statSync(file).isFile())throw Error('Nonlocal source');bytes=readFileSync(file);}hash.update(path+'\0');hash.update(bytes);}return hash.digest('hex');}
export function inspectAccountRelease(record,gate,{root=process.cwd()}={}){
 const canonical=inspectReleaseGate(gate,{root}),pending=[...canonical.pending].sort();let allowed=false;
 try{
  const files=accountSourcePaths(root),reviewed=record.reviewedSourceCommit;
  if(!/^[a-f0-9]{40}$/.test(reviewed??''))throw Error('Reviewed source missing');
  git(root,['merge-base','--is-ancestor',reviewed,'HEAD'],{stdio:'ignore'});
  const reviewedFiles=accountSourcePaths(root,reviewed);
  if(!Array.isArray(record.files)||!files.length||new Set(record.files).size!==record.files.length||JSON.stringify(record.files)!==JSON.stringify(files)||JSON.stringify(files)!==JSON.stringify(reviewedFiles))throw Error('Source inventory differs');
  if(!Array.isArray(record.acceptedPendingGates)||new Set(record.acceptedPendingGates).size!==record.acceptedPendingGates.length||JSON.stringify([...record.acceptedPendingGates].sort())!==JSON.stringify(pending))throw Error('Pending gates differ');
  allowed=canonical.errors.length===0&&record.schemaVersion===1&&record.product==='AdigunElectroCAD'&&gate.product==='AdigunElectroCAD'&&record.authorization==='electrocad-account-rollout-2026-12-20'&&record.scope===accountScope&&record.approval?.status==='approved'&&record.approval?.reviewer==='/root'&&record.approval?.decision===accountDecision&&record.sourceDigest===accountSourceDigest(files,root)&&record.sourceDigest===accountSourceDigest(reviewedFiles,root,reviewed);
 }catch{allowed=false;}
 return {ownerReviewedAccountReleaseAllowed:allowed,canonicalReleaseGatePassed:canonical.releaseAllowed,pendingEvidenceStillUnverified:pending,scope:accountScope};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const gate=JSON.parse(readFileSync('development/release-gate.json'));
  if(process.argv.includes('--propose')){const files=accountSourcePaths();writeFileSync(accountRecordPath,JSON.stringify({schemaVersion:1,product:'AdigunElectroCAD',authorization:'electrocad-account-rollout-2026-12-20',scope:accountScope,approval:{status:'pending-root-review',reviewer:null,decision:null},reviewedSourceCommit:git(process.cwd(),['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceDigest:accountSourceDigest(files),files,acceptedPendingGates:[...inspectReleaseGate(gate).pending].sort()},null,2)+'\n');console.log('Inactive ElectroCAD account proposal written. Root must bind and approve the final exact committed source.');}
  else{const result=inspectAccountRelease(JSON.parse(readFileSync(accountRecordPath)),gate);console.log(JSON.stringify(result,null,2));if(!result.ownerReviewedAccountReleaseAllowed)process.exitCode=1;}
 }catch(error){console.error('Account authorization unavailable: '+error.message);process.exitCode=1;}
}
