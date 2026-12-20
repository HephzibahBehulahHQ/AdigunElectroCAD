import type {ElectricalProject} from '../types/electrical';
import {encodeProject,parseProjectJson} from './projectSerialization';
type StoredProject={id:string;name:string;updatedAt:number;document:ReturnType<typeof encodeProject>};
// A captured verified UUID and generation select one database for the entire operation.
export function ownedProjectStore(owner:string,isCurrent:()=>boolean){
 if(!owner)throw Error('Verified owner required.');
 const databaseName='adigunelectrocad.projects.user:'+encodeURIComponent(owner)+'.v1';
 async function transaction<T>(mode:IDBTransactionMode,operate:(store:IDBObjectStore,done:(value:T)=>void)=>void){
  if(!isCurrent())throw Error('Account changed.');
  const database=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open(databaseName,1);request.onupgradeneeded=()=>{request.result.createObjectStore('projects',{keyPath:'id'});};request.onerror=()=>reject(request.error);request.onsuccess=()=>{if(!isCurrent()){request.result.close();reject(Error('Account changed.'));}else resolve(request.result);};});
  try{return await new Promise<T>((resolve,reject)=>{if(!isCurrent()){reject(Error('Account changed.'));return;}const tx=database.transaction('projects',mode);let value:T;tx.oncomplete=()=>isCurrent()?resolve(value):reject(Error('Account changed.'));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Device transaction aborted.'));try{operate(tx.objectStore('projects'),result=>{value=result;});}catch(error){tx.abort();reject(error);}});}finally{database.close();}
 }
 return{
  async save(project:ElectricalProject){const record:StoredProject={id:project.id,name:project.name,updatedAt:Date.now(),document:encodeProject(project)};await transaction<void>('readwrite',(store,done)=>{store.put(record);done(undefined);});return{durable:true};},
  async all(){return transaction<StoredProject[]>('readonly',(store,done)=>{const request=store.getAll();request.onsuccess=()=>done(request.result);});},
  async get(id:string){const record=await transaction<StoredProject|undefined>('readonly',(store,done)=>{const request=store.get(id);request.onsuccess=()=>done(request.result);});return record?parseProjectJson(JSON.stringify(record.document)):null;},
 };
}
