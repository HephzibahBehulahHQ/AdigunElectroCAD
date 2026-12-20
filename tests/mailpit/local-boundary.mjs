export const origins=Object.freeze({app:'http://127.0.0.1:3108',supabase:'http://127.0.0.1:54321',mailpit:'http://127.0.0.1:54324'});
export function exactOrigin(value,expected){if(typeof value!=='string'||(value!==expected&&value!==expected+'/'))throw Error('Exact disposable loopback origin required');return new URL(value).origin;}
export function parseLocalStatus(text){
 const env={};for(const line of text.split('\n')){const match=/^([A-Z_]+)="([^"\r\n]*)"$/.exec(line);if(match)env[match[1]]=match[2];}
 exactOrigin(env.API_URL,origins.supabase);
 const key=env.PUBLISHABLE_KEY||env.ANON_KEY;
 if(typeof key!=='string')throw Error('Disposable publishable key missing');
 if(!key.startsWith('sb_publishable_')){let claims;try{claims=JSON.parse(Buffer.from(key.split('.')[1]||'','base64url').toString('utf8'));}catch{}if(claims?.role!=='anon')throw Error('A server key cannot configure the native browser');}
 let db;try{db=new URL(env.DB_URL);}catch{throw Error('Disposable database connection missing');}
 if(!['postgres:','postgresql:'].includes(db.protocol)||db.hostname!=='127.0.0.1'||db.port!=='54322'||db.pathname!=='/postgres'||db.search||db.hash)throw Error('Exact disposable database required');
 return{apiUrl:origins.supabase,key,db};
}
export function hostedRunnerOnly(env){if(env.GITHUB_ACTIONS!=='true'||env.ELECTROCAD_DISPOSABLE_RUNNER!=='github-hosted')throw Error('Disposable GitHub-hosted runner required');}
