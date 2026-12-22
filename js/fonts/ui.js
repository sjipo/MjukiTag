import {fontEntries,normalizeFontCatalog,fontID,fontReferences,MAX_FONT_BYTES,MAX_TOTAL_FONT_BYTES,MAX_FONTS,customFontId} from './model.js';
import {getFont,storeFont,fontAvailable} from './store.js';
// Dependencies injected by init; no import of state, UI, renderer or cloud modules.
let api,localFaces=[];
const $=id=>document.getElementById(id);
function status(msg,err=false){$('fontStatus').textContent=msg;$('fontStatus').className='status'+(err?' err':' ok');}
function cat(){return normalizeFontCatalog(api.state().fontCatalog);}
function commit(c){if(api.readOnly())throw Error('Lagring er sperret.');const old=api.state().fontCatalog;api.state().fontCatalog=normalizeFontCatalog(c);if(!api.save()){api.state().fontCatalog=old;throw Error('Kunne ikke lagre skriftbiblioteket.');}api.refresh();renderFonts();}
function button(text,fn){const b=document.createElement('button');b.type='button';b.className='btn sec sm';b.textContent=text;b.onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message,true));return b;}
function rights(){if(!$('fontRights').checked)throw Error('Bekreft at du har tillatelse til å kopiere og synkronisere de valgte skriftfilene.');}
async function addBytes(bytes,name,category){
 if(api.readOnly())throw Error('Lagring er sperret.');
 const id=await fontID(bytes);const c=cat();
 if(!c.records[id]){c.records[id]={name:String(name||'Egen skrift').trim().slice(0,100)||'Egen skrift',category:String(category||'Egne').slice(0,80),size:bytes.length};normalizeFontCatalog(c);}
 await storeFont(id,bytes);
 // Read current state again after async work; never overwrite concurrent changes.
 if(api.readOnly())throw Error('Lagring er sperret.');
 const latest=cat();if(!latest.records[id])latest.records[id]=c.records[id];commit(latest);
 return id;
}
async function addFile(file){rights();if(file.size>MAX_FONT_BYTES)throw Error('Maks 2 MB per skriftfil.');return addBytes(new Uint8Array(await file.arrayBuffer()),file.name.replace(/\.(ttf|otf|woff2?)$/i,''),$('fontCategory').value);}
export function fillFontSelect(select,current,catalog){
 const entries=fontEntries(catalog);select.replaceChildren();
 const sorted=entries.filter(f=>f.id===current||!catalog?.hidden?.includes(f.id)).sort((a,b)=>Number(!!catalog?.favorites?.includes(b.id))-Number(!!catalog?.favorites?.includes(a.id)));
 for(const f of sorted){const opt=new Option((catalog?.favorites?.includes(f.id)?'★ ':'')+f.name+(fontAvailable(f.id)?'':' (ikke lastet)'),f.id);opt.style.fontFamily=f.family;select.add(opt);}
 if(!entries.some(f=>f.id===current)&&customFontId(current))select.add(new Option('Mangler skriftfil',current));
 select.value=current||'sans';
}
export function renderFonts(){
 if(!api)return;const c=cat(),q=$('fontSearch').value.toLowerCase(),scope=$('fontScope').value||'all',list=$('fontList');list.replaceChildren();
 for(const f of fontEntries(c).filter(f=>(scope==='all'||scope==='custom'&&customFontId(f.id)||scope==='favorite'&&c.favorites.includes(f.id)||scope==='hidden'&&c.hidden.includes(f.id))&&[f.name,f.category].join(' ').toLowerCase().includes(q))){
  const row=document.createElement('div');row.className='font-item';
  const title=document.createElement('strong');title.textContent=f.name+' · '+f.category+(fontAvailable(f.id)?'':' (ikke lastet)');
  const preview=document.createElement('div');preview.className='font-sample';preview.style.fontFamily=f.family;preview.textContent=$('fontSample').value||'Tag whatever matters. ÆØÅ 123';
  const actions=document.createElement('div');actions.className='row';
  const fav=button(c.favorites.includes(f.id)?'★ Fjern favoritt':'☆ Favoritt',()=>{const n=cat();n.favorites=n.favorites.includes(f.id)?n.favorites.filter(x=>x!==f.id):[...n.favorites,f.id];commit(n);});fav.setAttribute('aria-pressed',String(c.favorites.includes(f.id)));
  actions.append(fav,button(c.hidden.includes(f.id)?'Vis i skriftvelger':'Skjul',()=>{const n=cat();n.hidden=n.hidden.includes(f.id)?n.hidden.filter(x=>x!==f.id):[...n.hidden,f.id];commit(n);}));
  if(customFontId(f.id)){
   actions.append(button('Endre navn / mappe',()=>{const name=prompt('Visningsnavn',f.name);if(!name?.trim())return;const category=prompt('Mappe / kategori',f.category);if(category===null)return;const n=cat();n.records[f.id]={...n.records[f.id],name:name.slice(0,100),category:category.slice(0,80)};commit(n);}),button('Fjern',()=>{if(fontReferences(api.state(),f.id)||api.historyUses(f.id))throw Error('Skriften brukes i en etikett, mal eller angrehistorikk. Bytt skrift først.');if(!confirm('Fjerne '+f.name+' fra biblioteket? Tidligere sikkerhetskopier beholdes.'))return;const n=cat();delete n.records[f.id];n.favorites=n.favorites.filter(x=>x!==f.id);n.hidden=n.hidden.filter(x=>x!==f.id);commit(n);status('Fjernet fra biblioteket. Binærfilen beholdes for gjenoppretting av gamle backuper.');}));
  }
  row.append(title,preview,actions);list.append(row);
 }
}
function encode(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function decode(s,size){if(typeof s!=='string'||s.length!==4*Math.ceil(size/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Ugyldige skriftdata.');const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(b.length!==size)throw Error('Feil skriftstørrelse.');return b;}
async function exportPack(){const c=cat(),fonts=[];for(const [id,r] of Object.entries(c.records)){const b=await getFont(id);if(!b||await fontID(b)!==id)throw Error('Skriftfil mangler: '+r.name);fonts.push({id,...r,data:encode(b)});}api.download(new Blob([JSON.stringify({format:'mjukitag-fonts-v1',fonts,favorites:c.favorites,hidden:c.hidden})],{type:'application/json'}),'mjukitag_skrifter.json');}
async function importPack(file){
 rights();if(file.size>46*1024*1024)throw Error('Skriftpakken er for stor.');const p=JSON.parse(await file.text());if(p.format!=='mjukitag-fonts-v1'||!Array.isArray(p.fonts)||p.fonts.length>MAX_FONTS)throw Error('Ugyldig skriftpakke.');
 if(new Set(p.fonts.map(f=>f.id)).size!==p.fonts.length)throw Error('Duplikat-ID i skriftpakken.');
 const c=cat(),n=normalizeFontCatalog({records:{...c.records,...Object.fromEntries(p.fonts.map(f=>[f.id,f]))}});
 const validated=[];for(const f of p.fonts){const r=n.records[f.id],b=decode(f.data,r.size);if(await fontID(b)!==f.id)throw Error('Ugyldig kontrollsum.');validated.push([f,b]);}
 for(const [f,b] of validated)await storeFont(f.id,b);
 const latest=cat();for(const [f] of validated)if(!latest.records[f.id])latest.records[f.id]=n.records[f.id];
 latest.favorites=[...latest.favorites,...(Array.isArray(p.favorites)?p.favorites:[])];latest.hidden=[...latest.hidden,...(Array.isArray(p.hidden)?p.hidden:[])];commit(latest);status('Skriftpakke importert. Eksisterende navn beholdes.');
}
export function bindFonts(deps){
 api=deps;renderFonts();
 for(const id of ['fontSearch','fontScope','fontSample'])$(id).oninput=renderFonts;
 $('fontFile').onchange=async e=>{try{for(const f of Array.from(e.target.files||[]))await addFile(f);status('Skriftfil(er) lagt til.');}catch(err){status(err.message,true);}finally{e.target.value='';}};
 $('btnFontExport').onclick=()=>exportPack().catch(e=>status(e.message,true));
 $('fontPackFile').onchange=async e=>{try{if(e.target.files[0])await importPack(e.target.files[0]);}catch(err){status(err.message,true);}finally{e.target.value='';}};
 $('btnLocalFonts').onclick=async()=>{
  try{if(typeof window.queryLocalFonts!=='function')throw Error('Denne nettleseren kan ikke hente installerte skrifter. Bruk Chrome på PC eller velg skriftfil manuelt.');
   // Permission dialog is initiated directly from this click.
   const faces=await window.queryLocalFonts();localFaces=faces.slice(0,2000);const picker=$('localFontList');picker.replaceChildren();
   for(const [i,f] of localFaces.entries()){const label=document.createElement('label');label.className='local-font-option';const cb=document.createElement('input');cb.type='checkbox';cb.value=String(i);label.append(cb,document.createTextNode(String(f.fullName||f.family)));picker.append(label);}
   status('Velg skrifter du har rett til å kopiere. Klikk Legg til valgte.');
  }catch(e){status(e.message,true);}
 };
 $('btnAddLocalFonts').onclick=async()=>{try{rights();const choices=Array.from($('localFontList').querySelectorAll('input:checked'));if(!choices.length)throw Error('Velg minst én skrifttype.');for(const cb of choices){const f=localFaces[Number(cb.value)],blob=await f.blob();if(blob.size>MAX_FONT_BYTES)throw Error('Skriftfilen er for stor: '+f.fullName);await addBytes(new Uint8Array(await blob.arrayBuffer()),f.fullName||f.family,$('fontCategory').value);cb.checked=false;}status('Valgte skrifter er lagt til.');}catch(e){status(e.message,true);}};
}
