// A durable local denial/last-interactive-owner fence. It never grants server membership.
type AuthStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export const accountRestorationKey='adigunelectrocad.auth-owner.v1';
export const accountCredentialKey='adigunelectrocad.auth.v1';
export class AccountRestoration {
  private blocked=false;
  constructor(private storage:AuthStorage,private nonce:()=>string=()=>crypto.randomUUID()){}
  permit(){try{return this.storage.getItem(accountRestorationKey)}catch{return null}}
  owner(record=this.permit()){return record&&record!=='0'&&record.includes('|')?record.slice(0,record.indexOf('|')):null;}
  private commit(record:string){try{this.storage.setItem(accountRestorationKey,record);return this.permit()===record}catch{return false}}
  authorizeInteractive(userId:string){const record=userId+'|'+this.nonce();if(!this.commit(record))return false;this.blocked=false;return true;}
  resumeVerified(userId:string,expected:string|null){
    if(!expected||expected!==this.permit()||this.owner(expected)!==userId)return false;
    // A same-size write verifies that a future durable denial remains possible.
    if(!this.commit(expected))return false;this.blocked=false;return true;
  }
  canRestore(userId:string){return !this.blocked&&this.owner()===userId&&this.commit(this.permit()!);}
  deny(){const previous=this.permit();this.blocked=true;return{previous,durable:this.commit('0')};}
  block(){this.blocked=true;}
  clearCredential(){try{this.storage.removeItem(accountCredentialKey)}catch{/* A broken store also fails the restoration probe. */}}
}
