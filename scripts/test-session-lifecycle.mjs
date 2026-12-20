// Run with PGLITE_MODULE pointing to the installed PGlite ESM entry, or use a local installation.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const sql = await readFile(new URL('../supabase/migrations/20261220125633_adigunelectrocad_session_lifecycle.sql', import.meta.url), 'utf8');
const uuid = n => '00000000-0000-4000-8000-00000000000' + n;
const [a,b,a1,a2,b1] = [1,2,3,4,5].map(uuid);
const exp = Math.floor(Date.now()/1000)+1800;
const scalar = async (q,args=[]) => (await db.query('select '+q+' as value',args)).rows[0].value;
const claims = fields => scalar("set_config('request.jwt.claims', $1, false)",[JSON.stringify({sub:a,session_id:a1,exp,...fields})]);
const info = () => scalar('public.adigunelectrocad_session_info()');
const revoke = () => scalar('public.adigunelectrocad_revoke_product_session()');
const valid = () => scalar('adigunelectrocad_private.has_verified_session()');
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.jwt.claims')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
    create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
    create schema adigunelectrocad_private;
    grant usage on schema adigunelectrocad_private to authenticated;
    create table adigunelectrocad_private.verified_sessions(session_id uuid primary key,user_id uuid,expires_at timestamptz);
    create function adigunelectrocad_private.has_verified_session() returns boolean language sql stable security definer as $$select false$$;
    revoke all on function adigunelectrocad_private.has_verified_session() from public;
    grant execute on function adigunelectrocad_private.has_verified_session() to authenticated;
  `);
  for (const id of [a,b]) await db.query('insert into auth.users values($1,now())',[id]);
  for (const [id,uid] of [[a1,a],[a2,a],[b1,b]]) {
    await db.query('insert into auth.sessions values($1,$2,null)',[id,uid]);
    await db.query("insert into adigunelectrocad_private.verified_sessions values($1,$2,now()+interval '1 hour')",[id,uid]);
  }
  await db.exec(sql);
  await claims({});
  await db.exec('set role anon');
  for(const fn of [info,revoke]) await assert.rejects(fn,/permission denied/);
  await db.exec('set role authenticated');
  const first = await info();
  assert.equal(first.userId,a);
  assert.equal(first.sessionEpoch,a1);
  assert.equal(first.expiresAt,exp*1000);
  assert.ok(first.serverNow < first.expiresAt);
  assert.equal(await valid(),true);
  for (const fields of [{exp:0},{exp:undefined},{exp:'wrong'},{exp:String(exp)},{session_id:b1},{is_anonymous:true},{sub:b}]) {
    await claims(fields);
    assert.equal(await info(),null);
    assert.equal(await valid(),false);
  }
  assert.equal(await revoke(),false);
  await claims({});
  for (const [change,restore] of [
    ["update auth.sessions set not_after=now()", 'update auth.sessions set not_after=null'],
    ['update auth.users set email_confirmed_at=null','update auth.users set email_confirmed_at=now()'],
    ['update adigunelectrocad_private.verified_sessions set expires_at=now()', "update adigunelectrocad_private.verified_sessions set expires_at=now()+interval '1 hour'"]
  ]) {
    await db.exec('reset role;'+change+';set role authenticated');
    assert.equal(await info(),null);
    await db.exec('reset role;'+restore+';set role authenticated');
  }
  assert.equal(await revoke(),true);
  assert.equal(await revoke(),false);
  assert.equal(await valid(),false);
  await claims({session_id:a2});
  assert.equal((await info()).userId,a);
  await claims({sub:b,session_id:b1});
  assert.equal((await info()).userId,b);
  console.log('PASS ElectroCAD identity, deadlines, anonymous denial and isolated revocation');
} finally { await db.close(); }
