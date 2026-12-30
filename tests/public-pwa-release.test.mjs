import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {requiredGates,inspectReleaseGate} from '../scripts/product-release-gate.mjs';
import {inspectPublicPwaRelease,sourceDigest,sourcePaths} from '../scripts/public-pwa-release.mjs';

test('user-authorized public PWA scope is exact-source and leaves canonical gates pending',()=>{
  const root=mkdtempSync(join(tmpdir(),'electrocad-public-pwa-'));
  try {
    execFileSync('git',['init','-q'],{cwd:root});
    writeFileSync(join(root,'candidate.txt'),'reviewed source');
    execFileSync('git',['add','candidate.txt'],{cwd:root});
    const gate={schemaVersion:1,product:'AdigunElectroCAD',gates:requiredGates.map(id=>({id,status:'pending',verification:'manual',note:'Not certified.'}))};
    const files=sourcePaths(root);
    const record={product:'AdigunElectroCAD',authorization:'user-authorized-electrocad-public-pwa-seo-install-20261230-v1',files,sourceDigest:sourceDigest(files,root),acceptedPendingGates:[...requiredGates]};
    const result=inspectPublicPwaRelease(record,gate,{root});
    assert.equal(result.publicPwaReleaseAllowed,true);
    assert.equal(result.canonicalReleaseGatePassed,false);
    assert.equal(result.pendingEvidenceStillUnverified.length,13);
    assert.match(result.authorizationScope,/does not claim product owner review/);
    assert.equal(inspectReleaseGate(gate,{root,release:true}).releaseAllowed,false);
    assert.equal(inspectPublicPwaRelease({...record,product:'AdigunSPs'},gate,{root}).publicPwaReleaseAllowed,false);
    assert.equal(inspectPublicPwaRelease({...record,authorization:'owner-review'},gate,{root}).publicPwaReleaseAllowed,false);
    assert.equal(inspectPublicPwaRelease({...record,acceptedPendingGates:[]},gate,{root}).publicPwaReleaseAllowed,false);
    assert.equal(inspectPublicPwaRelease({...record,files:['../escape']},gate,{root}).publicPwaReleaseAllowed,false);
    writeFileSync(join(root,'candidate.txt'),'changed source');
    assert.equal(inspectPublicPwaRelease(record,gate,{root}).publicPwaReleaseAllowed,false);
    writeFileSync(join(root,'candidate.txt'),'reviewed source');
    writeFileSync(join(root,'extra.txt'),'new source');
    execFileSync('git',['add','extra.txt'],{cwd:root});
    assert.equal(inspectPublicPwaRelease(record,gate,{root}).publicPwaReleaseAllowed,false);
    mkdirSync(join(root,'unused'));
  } finally {rmSync(root,{recursive:true,force:true});}
});
