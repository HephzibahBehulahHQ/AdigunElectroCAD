import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {requiredGates} from '../scripts/product-release-gate.mjs';
import {accountScope,accountDecision,accountSourcePaths,accountSourceDigest,inspectAccountRelease} from '../scripts/electrocad-account-release.mjs';
test('synthetic account receipt binds its own reviewed source, root decision and unchanged pending gates',()=>{
 const root=mkdtempSync(join(tmpdir(),'electrocad-account-policy-'));
 const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
 try{
  git(['init','-q']);git(['config','user.name','Policy test']);git(['config','user.email','fixture@example.test']);
  writeFileSync(join(root,'candidate.txt'),'reviewed account source');writeFileSync(join(root,'large-reviewed.bin'),Buffer.alloc(2*1024*1024,65));git(['add','.']);git(['commit','-qm','controlled fixture']);
  const gate={schemaVersion:1,product:'AdigunElectroCAD',gates:requiredGates.map(id=>({id,status:'pending',verification:'manual',note:'Not certified.'}))};
  const files=accountSourcePaths(root),record={schemaVersion:1,product:'AdigunElectroCAD',authorization:'electrocad-account-rollout-2026-12-20',scope:accountScope,approval:{status:'approved',reviewer:'/root',decision:accountDecision},reviewedSourceCommit:git(['rev-parse','HEAD']),files,sourceDigest:accountSourceDigest(files,root),acceptedPendingGates:[...requiredGates]};
  const allowed=(r=record,g=gate)=>inspectAccountRelease(r,g,{root}).ownerReviewedAccountReleaseAllowed;
  assert.equal(allowed(),true,'Synthetic fixture includes a >1 MiB reviewed blob; no real release approval is written');
  assert.equal(inspectAccountRelease(record,gate,{root}).canonicalReleaseGatePassed,false);
  for(const changed of [{approval:{status:'pending-root-review',reviewer:null,decision:null}},{product:'AdigunSPs'},{authorization:'another-product'},{scope:'all privacy certified'},{approval:{...record.approval,reviewer:'agent'}},{approval:{...record.approval,decision:'not the root decision'}},{reviewedSourceCommit:'0'.repeat(40)},{sourceDigest:'0'.repeat(64)},{files:[]},{files:['../escape']},{acceptedPendingGates:[]}])assert.equal(allowed({...record,...changed}),false,JSON.stringify(changed));
  assert.equal(allowed(record,{...gate,product:'AdigunSPs'}),false);
  writeFileSync(join(root,'candidate.txt'),'unreviewed account source');
  assert.equal(allowed(),false);
  // Recomputing a digest cannot pretend the earlier commit reviewed changed bytes.
  assert.equal(allowed({...record,sourceDigest:accountSourceDigest(files,root)}),false);
  writeFileSync(join(root,'candidate.txt'),'reviewed account source');writeFileSync(join(root,'extra.txt'),'unreviewed addition');git(['add','extra.txt']);
  assert.equal(allowed(),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
