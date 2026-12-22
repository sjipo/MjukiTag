// Independently stored immutable font files. No data URLs or executable markup.
import {fontID,customFontId,fontFamily,BUILTIN_FONTS} from './model.js';
const loaded=new Map(), pending=new Map(), DB='mjukitag-fonts-v1';
function db(){return new Promise((ok,fail)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);r.onblocked=()=>fail(Error('Skriftlager er blokkert. Lukk andre appfaner.'));});}
async function transaction(mode,fn){const d=await db();try{return await new Promise((ok,fail)=>{const t=d.transaction('files',mode);let r=fn(t.objectStore('files'));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>fail(t.error||r.error||Error('Skriftlager feilet.'));});}finally{d.close();}}
export const getFont=async id=>{if(!customFontId(id))throw Error('Ugyldig skrift-ID.');return transaction('readonly',s=>s.get(id));};
export async function loadFont(id,source){
 if(loaded.has(id))return loaded.get(id);
 if(pending.has(id))return pending.get(id);
 const p=(async()=>{const face=new FontFace(fontFamily(id).replaceAll('"',''),source);await face.load();document.fonts.add(face);loaded.set(id,face);return face;})();
 pending.set(id,p);try{return await p;}finally{pending.delete(id);}
}
export function fontAvailable(id){return (!customFontId(id)&&!BUILTIN_FONTS.find(f=>f.id===id)?.file)||loaded.has(id);}
export async function storeFont(id,bytes){
 if(await fontID(bytes)!==id)throw Error('Skriftfilens kontrollsum stemmer ikke.');
 await loadFont(id,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 await transaction('readwrite',s=>s.put(bytes,id));
}
export async function ensureFont(id,record){
 const bytes=await getFont(id);
 if(!bytes||bytes.length!==record.size||await fontID(bytes)!==id)throw Error('Skriftfil mangler eller er skadet: '+record.name);
 await loadFont(id,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
}
export async function hydrateFonts(catalog){
 if(typeof FontFace==='undefined'||!document.fonts)return [];
 const jobs=[...BUILTIN_FONTS.filter(f=>f.file).map(f=>loadFont(f.id,'url("'+new URL('../../'+f.file,import.meta.url).href+'")')),
 ...Object.entries(catalog?.records||{}).map(([id,v])=>ensureFont(id,v))];
 return (await Promise.allSettled(jobs)).filter(r=>r.status==='rejected');
}
