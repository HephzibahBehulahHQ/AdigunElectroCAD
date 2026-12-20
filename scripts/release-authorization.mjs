// Preserve the historical cinematic approval and add a separate fail-closed account path.
import {readFileSync} from 'node:fs';
import {inspectReviewedFrontend} from './owner-reviewed-frontend-release.mjs';
import {inspectAccountRelease} from './electrocad-account-release.mjs';
const gate=JSON.parse(readFileSync('development/release-gate.json'));
const cinematic=inspectReviewedFrontend(JSON.parse(readFileSync('development/owner-reviewed-frontend-release.json')),gate);
let account={ownerReviewedAccountReleaseAllowed:false};
try{account=inspectAccountRelease(JSON.parse(readFileSync('development/owner-reviewed-account-release.json')),gate);}catch{}
console.log(JSON.stringify({cinematic,account},null,2));
if(!cinematic.ownerReviewedFrontendReleaseAllowed&&!account.ownerReviewedAccountReleaseAllowed)process.exitCode=1;
