import "./ManualProjectSave.css";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import type {ElectricalProject} from '../types/electrical';
import type {Locale} from '../app/localization';
import {manualSaveCopy,writeNativeProject,type PickerWindow} from '../services/nativeSave';
export type SaveDestination='browser'|'cloud'|'file';
export type SaveAcknowledgement={durable:boolean};
type SaveAction=(candidate:ElectricalProject,isCurrent:()=>boolean)=>Promise<SaveAcknowledgement>;
export function ManualProjectSave({project,locale,owner,guest,preferred='',isCurrent,saveBrowser,saveCloud,onComplete,onClose}:{project:ElectricalProject;locale:Locale;owner:string;guest:boolean;preferred?:SaveDestination|'';isCurrent:()=>boolean;saveBrowser:SaveAction;saveCloud:SaveAction;onComplete:(project:ElectricalProject,destination:SaveDestination,durable:boolean)=>void;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),alive=useRef(true),text=manualSaveCopy[locale];
 const [name,setName]=useState(project.name),[destination,setDestination]=useState<SaveDestination|''>(preferred),[copy,setCopy]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const picker=window.isSecureContext&&typeof(window as PickerWindow).showSaveFilePicker==='function';
 useEffect(()=>{alive.current=true;dialog.current?.showModal();return()=>{alive.current=false;dialog.current?.close();};},[]);
 const valid=()=>alive.current&&isCurrent();
 async function submit(event:FormEvent){event.preventDefault();if(busy||!valid())return;const title=name.trim();if(!title||!destination||guest&&destination!=='file'){setMessage(text[19]);return;}
  const candidate=structuredClone(project);candidate.name=title;if(title!==project.name)candidate.revision++;if(copy){candidate.id=crypto.randomUUID();candidate.revision=1;}
  setBusy(true);setMessage(text[12]);
  try{const acknowledgement=await(destination==='file'?writeNativeProject(candidate,valid):destination==='browser'?saveBrowser(candidate,valid):saveCloud(candidate,valid));if(!valid())return;if(typeof acknowledgement.durable!=='boolean')throw Error('Unconfirmed save.');onComplete(candidate,destination,acknowledgement.durable);setMessage(text[destination==='browser'?13:destination==='cloud'?14:acknowledgement.durable?15:16]);}
  catch(error){if(valid())setMessage(text[error instanceof Error&&error.name==='AbortError'?17:18]);}finally{if(valid())setBusy(false);}
 }
 return <dialog ref={dialog} className="electro-manual-save" aria-labelledby="manual-save-title" onClose={onClose} onCancel={()=>onClose()}>
  <form onSubmit={event=>void submit(event)}><header><h2 id="manual-save-title">{text[0]}</h2><button type="button" onClick={onClose}>{text[1]}</button></header>
  <p>{text[11]} {owner}</p><label>{text[2]}<input autoFocus value={name} onChange={event=>setName(event.target.value)} required maxLength={120}/></label>
  <label htmlFor="manual-save-destination">{text[3]}</label><select id="manual-save-destination" value={destination} onChange={event=>setDestination(event.target.value as SaveDestination|'')}><option value="">{text[4]}</option><option value="browser" disabled={guest}>{text[5]}</option><option value="cloud" disabled={guest}>{text[6]}</option><option value="file">{text[picker?7:8]}</option></select>
  <p>{destination==='file'?text[picker?20:21]:destination==='browser'?text[5]:destination==='cloud'?text[6]:text[19]}</p>
  <label><input type="checkbox" checked={copy} onChange={event=>setCopy(event.target.checked)}/>{text[9]}</label><button type="submit" disabled={busy}>{text[10]}</button><p role="status">{message}</p></form>
 </dialog>;
}
