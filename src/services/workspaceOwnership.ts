// Device namespaces isolate the application UI, not OS/browser-profile access.
type DeviceStorage = Pick<Storage, "getItem" | "setItem">;
export type GuestTransferConsent = Readonly<{ nonce: string; draft: string; generation: number }>;
export class WorkspaceOwnership {
  private currentOwner: string | null = null;
  private epoch = 0;
  private guestNonce: string;
  private memory = new Map<string, string>();
  private consent: GuestTransferConsent | null = null;
  private offer: { owner: string; generation: number; draft: string } | null = null;
  constructor(private storage: DeviceStorage, private newId: () => string = () => crypto.randomUUID()) { this.guestNonce = newId(); }
  get owner() { return this.currentOwner; }
  get generation() { return this.epoch; }
  key(kind: string) { return `adigunelectrocad.workspace.${kind}.${this.currentOwner ? "user:" + encodeURIComponent(this.currentOwner) : "guest:" + this.guestNonce}.v1`; }
  capture() { const epoch = this.epoch; return () => epoch === this.epoch; }
  private read(key: string) { try { return this.memory.get(key) ?? this.storage.getItem(key); } catch { return this.memory.get(key) ?? null; } }
  private write(key: string, value: string) { this.memory.set(key, value); try { this.storage.setItem(key, value); return this.storage.getItem(key)===value; } catch { return false; } }
  private catalog(kind:string){try{const value=JSON.parse(this.read(this.key(kind+"-index"))??"[]");return Array.isArray(value)?value.filter((item):item is {id:string;name:string;updatedAt:number}=>!!item&&typeof item.id==="string"&&typeof item.name==="string"&&Number.isFinite(item.updatedAt)):[];}catch{return[];}}
  private storeDocument(kind:string,serialized:string){
    let value:{id?:unknown;name?:unknown};try{value=JSON.parse(serialized);}catch{return this.write(this.key(kind),serialized);}
    if(typeof value.id!=="string"||!value.id||typeof value.name!=="string")return this.write(this.key(kind),serialized);
    const stored=this.write(this.key(kind)+"."+encodeURIComponent(value.id),serialized);
    if(!stored){this.memory.set(this.key(kind),serialized);return false;}
    const entries=this.catalog(kind).filter(item=>item.id!==value.id);entries.unshift({id:value.id,name:value.name,updatedAt:Date.now()});
    const indexed=this.write(this.key(kind+"-index"),JSON.stringify(entries));
    const latest=this.write(this.key(kind),serialized);
    return indexed&&latest;
  }
  checkpoint(draft: string) { return this.storeDocument("draft",draft); }
  readDraft(id?:string) { return this.read(id?this.key("draft")+"."+encodeURIComponent(id):this.key("draft")); }
  drafts(){return this.catalog("draft");}
  beginGuestTransfer(draft: string) { this.cancelTransfer(); return this.consent = this.currentOwner === null ? Object.freeze({ nonce: this.guestNonce, draft, generation: this.epoch }) : null; }
  cancelTransfer() { this.consent = null; this.offer = null; }
  transition(owner: string | null, draft: string, consent: GuestTransferConsent | null = null, force = false) {
    if (!force && owner === this.currentOwner) return false;
    this.checkpoint(draft);
    const permitted = this.currentOwner === null && owner && consent && consent === this.consent && consent.nonce === this.guestNonce && consent.generation === this.epoch;
    this.offer = permitted ? { owner, draft: consent.draft, generation: this.epoch + 1 } : null;
    this.consent = null;
    if (owner === null && this.currentOwner !== null) this.guestNonce = this.newId();
    this.currentOwner = owner; this.epoch++;
    return true;
  }
  confirmGuestTransfer() {
    const offer = this.offer;
    if (!offer || offer.owner !== this.currentOwner || offer.generation !== this.epoch) return null;
    this.offer = null;
    return this.write(this.key("confirmed-guest"), offer.draft) ? offer.draft : null;
  }
}
