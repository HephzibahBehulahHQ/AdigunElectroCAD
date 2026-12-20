import {useEffect,useRef} from 'react';
export function OwnedProjects({title,closeLabel,entries,onOpen,onClose}:{title:string;closeLabel:string;entries:{id:string;name:string;updatedAt:number}[];onOpen:(id:string)=>void;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close();},[]);
 return <dialog ref={dialog} className="electro-manual-save" aria-labelledby="owned-projects-title" onClose={onClose} onCancel={onClose}><header><h2 id="owned-projects-title">{title}</h2><button type="button" aria-label={closeLabel} onClick={onClose}>×</button></header><ul>{entries.map(entry=><li key={entry.id}><button type="button" onClick={()=>onOpen(entry.id)}>{entry.name}<small> · {new Date(entry.updatedAt).toLocaleString()}</small></button></li>)}</ul>{!entries.length&&<p>—</p>}</dialog>;
}
