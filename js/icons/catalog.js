// Shared domain-independent metadata, package membership and review contract.
import { validIconBits, iconResolution } from './bitmap.js';
export const PACK_DEFAULTS=[
 {id:'cables',name:'Kabler og kontakter',profile:'cable',description:'Eksisterende kabeloppsett'},
 {id:'electronics',name:'Elektronikk',profile:'future',description:'Eget etikettoppsett kommer senere'},
 {id:'tools',name:'Verktøy',profile:'future',description:'Eget etikettoppsett kommer senere'},
 {id:'plants',name:'Blomster og planter',profile:'plant',description:'Planteinformasjon, etikettoppsett kommer senere'},
 {id:'personal',name:'Mine egne ikoner',profile:'future',description:'Personlige symboler'}
];
const str=(v,max=80)=>typeof v==='string'?v.trim().slice(0,max):'';
const statuses=['new','pending','approved','locked'];
export function metadata(icon,record={}){
 return {label:str(record.label)||str(icon.label)||'Ikon',category:str(record.category)||str(icon.category)||'Egne',description:str(record.description,500),
 aliases:(Array.isArray(record.aliases)?record.aliases:icon.aliases||[]).map(v=>str(v)).filter(Boolean).slice(0,10),
 status:statuses.includes(record.status)?record.status:'new'};
}
export function normalizeCatalog(raw,icons){
 raw=raw&&typeof raw==='object'?raw:{};
 const packs=PACK_DEFAULTS.map(p=>({...p,ids:[]}));
 const existing=Array.isArray(raw.packs)?raw.packs:[];
 for(const p of existing.slice(0,50)){
  if(!p||typeof p.id!=='string'||!(/^[a-z0-9_]{1,80}$/).test(p.id))continue;
  let dest=packs.find(x=>x.id===p.id);
  if(!dest){dest={id:p.id,name:str(p.name)||p.id,profile:'future',description:str(p.description,200),ids:[]};packs.push(dest);}
  dest.ids=[...new Set((Array.isArray(p.ids)?p.ids:[]).filter(k=>k!=='none'&&Object.hasOwn(icons,k)))];
 }
 if(!existing.some(p=>p?.id==='cables'))packs[0].ids=Object.keys(icons).filter(k=>k!=='none'&&!k.startsWith('plant_'));
 if(!existing.some(p=>p?.id==='personal'))packs.find(p=>p.id==='personal').ids=Object.keys(icons).filter(k=>k.startsWith('custom_'));
 if(!existing.some(p=>p?.id==='plants'))packs.find(p=>p.id==='plants').ids=Object.keys(icons).filter(k=>k.startsWith('plant_'));
 if(!existing.some(p=>p?.id==='tools'))packs.find(p=>p.id==='tools').ids=['tool'].filter(k=>Object.hasOwn(icons,k));
 if(!existing.some(p=>p?.id==='electronics'))packs.find(p=>p.id==='electronics').ids=Object.keys(icons).filter(k=>['PC internt','Kontakter'].includes(icons[k].category));
 const records={};
 for(const [id,icon] of Object.entries(icons)){
  if(id==='none')continue;
  const r=raw.records?.[id];if(!r||typeof r!=='object')continue;
  records[id]={...metadata(icon,r),history:(Array.isArray(r.history)?r.history:[]).filter(h=>h&&typeof h==='object').slice(0,5).map(h=>({...metadata(icon,h),date:str(h.date,40)}))};
 }
 return {packs,records,selected:Array.isArray(raw.selected)?[...new Set(raw.selected.filter(id=>packs.some(p=>p.id===id)))]:['cables'],reviewPrompt:str(raw.reviewPrompt,12000)};
}
export function selectedIds(catalog,icons,packIds=null){
 if(!packIds)return Object.keys(icons).filter(id=>id!=='none');
 const set=new Set(catalog.packs.filter(p=>packIds.includes(p.id)).flatMap(p=>p.ids));
 return Object.keys(icons).filter(id=>set.has(id)&&id!=='none');
}
export function reviewIds(catalog,icons,ids,scope){
 return ids.filter(id=>{const s=metadata(icons[id],catalog.records[id]).status;return scope==='all'||scope==='pending'&&s==='pending'||scope==='new'&&['new','pending'].includes(s)||scope==='selected';});
}
export function changeMetadata(catalog,icons,id,patch,status){
 if(!Object.hasOwn(icons,id)||id==='none')throw Error('Ukjent ikon-ID.');
 const prev=metadata(icons[id],catalog.records[id]), next=metadata(icons[id],{...prev,...patch,status});
 if(JSON.stringify(prev)===JSON.stringify(next))return false;
 catalog.records[id]={...next,history:[{...prev,date:new Date().toISOString()},...(catalog.records[id]?.history||[])].slice(0,5)};
 return true;
}
export function restoreMetadata(catalog,icons,id){
 const r=catalog.records[id];if(!r?.history?.length)return false;
 const [previous,...rest]=r.history;catalog.records[id]={...metadata(icons[id],previous),history:rest};return true;
}
export function parseReview(input,icons){
 if(typeof input!=='string'||input.length>1000000)throw Error('Endringsfilen er for stor.');
 const raw=JSON.parse(input.replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,''));
 if(raw?.format!=='icon-review-v1'||!Array.isArray(raw.items)||raw.items.length>300)throw Error('Forventet icon-review-v1 med items.');
 const seen=new Set();
 return raw.items.map(x=>{
  if(!x||typeof x.id!=='string'||x.id==='none'||!Object.hasOwn(icons,x.id)||seen.has(x.id))throw Error('Ukjent eller duplisert ikon-ID: '+x?.id);
  seen.add(x.id);
  if(!['keep','change','uncertain'].includes(x.action))throw Error('Ugyldig forslag for '+x.id);
  const patch={};for(const k of ['label','category','description','aliases'])if(Object.hasOwn(x.patch||{},k)){
   const v=x.patch[k];if(k==='aliases'? !Array.isArray(v)||v.some(t=>typeof t!=='string'):typeof v!=='string')throw Error('Ugyldig felt: '+k);
   if((k==='label'||k==='category')&&!v.trim())throw Error('Tomt navn/kategori.');
   patch[k]=k==='aliases'?v.map(t=>str(t)).filter(Boolean).slice(0,10):str(v,k==='description'?500:80);
  }
  return {id:x.id,action:x.action,patch,reason:str(x.reason,500)};
 });
}
export function exactDuplicate(icon,icons,exclude=''){
 if(!validIconBits(icon))return null;
 const n=iconResolution(icon),raw=atob(icon.bits);
 for(const [id,other] of Object.entries(icons)){
  if(id===exclude||!validIconBits(other))continue;
  const m=iconResolution(other),b=atob(other.bits);
  if(n===m&&raw===b)return id;
  if(n!==m){let equal=true;const size=Math.max(n,m);for(let y=0;y<size&&equal;y++)for(let x=0;x<size;x++){const aI=Math.floor(y*n/size)*n+Math.floor(x*n/size),bI=Math.floor(y*m/size)*m+Math.floor(x*m/size);if(((raw.charCodeAt(aI>>3)>>(aI%8))&1)!==((b.charCodeAt(bI>>3)>>(bI%8))&1)){equal=false;break;}}if(equal)return id;}
 }
 return null;
}
export function similarBitmap(icon,icons,exclude=''){
 if(!validIconBits(icon))return [];
 const sample=i=>{const n=iconResolution(i),b=atob(i.bits);return Array.from({length:1024},(_,k)=>{let p=Math.floor((k>>5)*n/32)*n+Math.floor((k%32)*n/32);return (b.charCodeAt(p>>3)>>(p%8))&1;});};
 const a=sample(icon);return Object.entries(icons).filter(([id,v])=>id!==exclude&&validIconBits(v)).map(([id,v])=>{const b=sample(v);let union=0,diff=0;for(let k=0;k<1024;k++){union+=a[k]|b[k];diff+=a[k]^b[k];}return {id,score:union?1-diff/union:0};}).filter(x=>x.score>=.86).sort((a,b)=>b.score-a.score).slice(0,3);
}
// Read only bibliotek.json, using central directory sizes, not extraction to disk.
// Support STORED and ordinary DEFLATE including streaming data descriptors.
// Reject encrypted, split, ZIP64, ambiguous manifests and oversized output.
const MAX_LIBRARY_JSON=4*1024*1024;
async function inflateManifest(data,expected){
 if(typeof DecompressionStream!=='function')throw Error('Nettleseren støtter ikke komprimert ZIP. Pakk ut bibliotek.json og importer den direkte.');
 let stream;
 try{stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}
 catch{throw Error('Nettleseren støtter ikke komprimert ZIP. Pakk ut bibliotek.json og importer den direkte.');}
 const reader=stream.getReader(),out=new Uint8Array(expected);let offset=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;
   if(offset+value.length>expected){await reader.cancel();throw Error('Utpakket bibliotek er større enn oppgitt.');}
   out.set(value,offset);offset+=value.length;
  }
 }finally{reader.releaseLock();}
 if(offset!==expected)throw Error('Utpakket bibliotek har feil størrelse.');
 return out;
}
export async function libraryJsonFromZip(bytes,crc32){
 if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>30*1024*1024)throw Error('Ugyldig eller for stor bibliotek-ZIP.');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-22-65535);i--){
  if(d.getUint32(i,true)===0x06054b50&&i+22+d.getUint16(i+20,true)===bytes.length){end=i;break;}
 }
 if(end<0)throw Error('ZIP-katalog mangler.');
 const count=d.getUint16(end+10,true),size=d.getUint32(end+12,true),offset=d.getUint32(end+16,true);
 if(d.getUint16(end+4,true)||d.getUint16(end+6,true)||d.getUint16(end+8,true)!==count||count===65535||count>1024||offset+size!==end)throw Error('Delt, ZIP64 eller ugyldig ZIP støttes ikke.');
 const decoder=new TextDecoder('utf-8',{fatal:true});let p=offset,match=null;
 const decodeName=data=>{try{return decoder.decode(data);}catch{return '';}};
 for(let i=0;i<count;i++){
  if(p+46>end||d.getUint32(p,true)!==0x02014b50)throw Error('Ugyldig ZIP-katalog.');
  const flags=d.getUint16(p+8,true),method=d.getUint16(p+10,true),crc=d.getUint32(p+16,true),packed=d.getUint32(p+20,true),plain=d.getUint32(p+24,true),n=d.getUint16(p+28,true),extra=d.getUint16(p+30,true),comment=d.getUint16(p+32,true),disk=d.getUint16(p+34,true),local=d.getUint32(p+42,true);
  const next=p+46+n+extra+comment;if(next>end)throw Error('Avkortet ZIP-katalog.');
  const name=decodeName(bytes.subarray(p+46,p+46+n));
  const parts=name.split('/');
  if(parts.at(-1)==='bibliotek.json'&&parts.every(part=>part&&part!=='.'&&part!=='..')&&!/[\\:\x00]/.test(name)){
   if(match)throw Error('Flere bibliotek.json-filer i ZIP. Velg én JSON-fil direkte.');
   if(disk||flags&0x2041||![0,8].includes(method)||plain>MAX_LIBRARY_JSON||packed>bytes.length||local+30>offset)throw Error('Kryptert, for stor eller ikke støttet bibliotekfil.');
   match={flags,method,crc,packed,plain,local,name};
  }
  p=next;
 }
 if(p!==end||!match)throw Error('Fant ikke én gyldig bibliotek.json i ZIP-filen.');
 const {local,flags,method,crc,packed,plain,name}=match;
 if(d.getUint32(local,true)!==0x04034b50||d.getUint16(local+6,true)!==flags||d.getUint16(local+8,true)!==method)throw Error('ZIP-filens lokale header stemmer ikke.');
 const n=d.getUint16(local+26,true),extra=d.getUint16(local+28,true),start=local+30+n+extra,finish=start+packed;
 if(start>offset||finish>offset||decodeName(bytes.subarray(local+30,local+30+n))!==name)throw Error('Ugyldig ZIP-filgrense.');
 if(!(flags&8)&&(d.getUint32(local+14,true)!==crc||d.getUint32(local+18,true)!==packed||d.getUint32(local+22,true)!==plain))throw Error('ZIP-størrelse eller CRC stemmer ikke.');
 if(method===0&&packed!==plain)throw Error('Ugyldig ukomprimert ZIP.');
 const data=method===0?bytes.subarray(start,finish):await inflateManifest(bytes.subarray(start,finish),plain);
 if(data.length!==plain||crc32(data)!==crc)throw Error('Ugyldig bibliotekinnhold (CRC eller størrelse).');
 return decoder.decode(data);
}
export function mergeLibrary(raw,icons,catalog){
 if(raw?.format!=='icon-library-v1'||!Array.isArray(raw.icons)||raw.icons.length>300||!Array.isArray(raw.packs)||raw.packs.length>55)throw Error('Ugyldig ikonbibliotek.');
 const next=JSON.parse(JSON.stringify(catalog)),custom={},mapping=new Map();let skipped=0;
 const work={...icons};
 for(const i of raw.icons){
  if(!i||typeof i.id!=='string'||!(/^[a-z0-9_]{1,90}$/).test(i.id)||i.id==='none'||mapping.has(i.id))throw Error('Ugyldig eller gjentatt ikon-ID.');
  if(Object.hasOwn(work,i.id)){
   // An existing ID is never overwritten. Conflicting bitmaps are not silently linked.
   if(i.id.startsWith('custom_')&&(!validIconBits(i)||work[i.id].bits!==i.bits||iconResolution(work[i.id])!==iconResolution(i)))throw Error('Ikon-ID-konflikt: '+i.id+'. Eksisterende ikon er ikke endret.');
   mapping.set(i.id,i.id);skipped++;continue;
  }
  if(!i.id.startsWith('custom_')||!validIconBits(i))throw Error('Ukjent standardikon eller ugyldig bilde: '+i.id);
  const duplicate=exactDuplicate(i,work);
  if(duplicate){mapping.set(i.id,duplicate);skipped++;continue;}
  const m=metadata(i,i);const v={label:m.label,category:m.category,aliases:m.aliases,bits:i.bits,resolution:iconResolution(i)};
  custom[i.id]=v;work[i.id]=v;mapping.set(i.id,i.id);next.records[i.id]={...m,history:[]};
 }
 if(Object.keys(work).filter(k=>k.startsWith('custom_')).length>150)throw Error('Maks 150 egne ikoner.');
 for(const p of raw.packs){
  if(!p||typeof p.id!=='string'||!(/^[a-z0-9_]{1,80}$/).test(p.id)||!Array.isArray(p.ids))throw Error('Ugyldig ikonpakke.');
  const ids=[...new Set(p.ids.map(id=>mapping.get(id)).filter(Boolean))];if(!ids.length)continue;
  let dest=next.packs.find(x=>x.id===p.id);
  if(!dest){if(next.packs.length>=55)throw Error('For mange pakker.');dest={id:p.id,name:str(p.name)||p.id,description:str(p.description,200),profile:'future',ids:[]};next.packs.push(dest);}
  dest.ids=[...new Set([...dest.ids,...ids])];
 }
 return {catalog:next,custom,skipped};
}
