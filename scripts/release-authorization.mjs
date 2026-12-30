// Preserve historical approvals and add a separate exact-source public PWA path.
import {readFileSync} from 'node:fs';
import {inspectReviewedFrontend} from './owner-reviewed-frontend-release.mjs';
import {inspectAccountRelease} from './electrocad-account-release.mjs';
import {inspectPublicPwaRelease} from './public-pwa-release.mjs';
const gate=JSON.parse(readFileSync('development/release-gate.json'));
const cinematic=inspectReviewedFrontend(JSON.parse(readFileSync('development/owner-reviewed-frontend-release.json')),gate);
let account={ownerReviewedAccountReleaseAllowed:false};
try{account=inspectAccountRelease(JSON.parse(readFileSync('development/owner-reviewed-account-release.json')),gate);}catch{}
let publicPwa={publicPwaReleaseAllowed:false};
try{publicPwa=inspectPublicPwaRelease(JSON.parse(readFileSync('development/public-pwa-release.json')),gate);}catch{}
console.log(JSON.stringify({cinematic,account,publicPwa},null,2));
if(!cinematic.ownerReviewedFrontendReleaseAllowed&&!account.ownerReviewedAccountReleaseAllowed&&!publicPwa.publicPwaReleaseAllowed)process.exitCode=1;
