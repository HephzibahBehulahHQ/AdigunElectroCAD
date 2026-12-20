import test from 'node:test';import assert from 'node:assert/strict';
import {origins,exactOrigin,parseLocalStatus,hostedRunnerOnly} from './local-boundary.mjs';
const status=(api=origins.supabase,key='sb_publishable_disposable_fixture_only')=>`API_URL="${api}"\nPUBLISHABLE_KEY="${key}"\nDB_URL="postgresql://postgres:fixture-only@127.0.0.1:54322/postgres"\nSECRET_KEY="ignored_server_fixture"`;
test('disposable provider boundaries reject HQ, redirect paths and server browser keys',()=>{
 assert.equal(exactOrigin(origins.supabase,origins.supabase),origins.supabase);
 for(const value of ['https://fqcbfnktdvqojyezxeis.supabase.co','http://127.0.0.1:54321/redirect','http://127.0.0.1:54321@elsewhere.test','http://localhost:54321'])assert.throws(()=>parseLocalStatus(status(value)));
 assert.equal(parseLocalStatus(status()).apiUrl,origins.supabase);
 assert.throws(()=>parseLocalStatus(status(origins.supabase,'sb_secret_do_not_use')));
 assert.throws(()=>parseLocalStatus(status().replace('54322','6543')));
 assert.throws(()=>hostedRunnerOnly({GITHUB_ACTIONS:'true',ELECTROCAD_DISPOSABLE_RUNNER:'self-hosted'}));
 hostedRunnerOnly({GITHUB_ACTIONS:'true',ELECTROCAD_DISPOSABLE_RUNNER:'github-hosted'});
});
