import { captureState } from './state-guard.js';
// A local, independent recovery log: keep original state before any replacement.
const DB='kabelkort_recovery_v1';
function openDB(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB)return reject(Error('Gjenopprettingslager er ikke tilgjengelig.'));
    const req=indexedDB.open(DB,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('snapshots',{keyPath:'id',autoIncrement:true});
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Gjenopprettingslager blokkert av en annen fane.'));
  });
}
export async function preserveLocal(state,reason) {
  const snapshot=captureState(state);
  const db=await openDB();
  try{await new Promise((resolve,reject)=>{
    const tx=db.transaction('snapshots','readwrite'), store=tx.objectStore('snapshots');
    store.add({state:snapshot,reason,time:new Date().toISOString()});
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Backup avbrutt'));
  });}finally{db.close();}
}
export async function listRecovery(){
  const db=await openDB();
  try{return await new Promise((resolve,reject)=>{
    const r=db.transaction('snapshots','readonly').objectStore('snapshots').getAll();
    r.onsuccess=()=>resolve(r.result.reverse());r.onerror=()=>reject(r.error);
  });}finally{db.close();}
}
