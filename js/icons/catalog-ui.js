import { captureState,stateMatches } from '../storage/state-guard.js';
import { $,safeClone } from '../config.js';
import { runtime,saveState } from '../storage/state.js';
import { ICONS,exportCustomRegistry,loadCustomRegistry } from './registry.js';
import { normalizeCatalog, metadata, selectedIds, reviewIds, parseReview, changeMetadata, restoreMetadata,libraryJsonFromZip,mergeLibrary } from './catalog.js';
import { drawIconSync } from '../design/renderer.js';
import { renderIconGrid,renderLinesEditor } from '../design/editor.js';
import { createZip,crc32 } from '../export/zip.js';
import { downloadBlob,shareOrDownload,safeFilename } from '../export/share.js';
import { showStatus } from '../ui.js';
import { preserveLocal } from '../storage/recovery.js';
import { buildPrompt } from '../ai/prompt.js';
import { REVIEW_PROMPT,PLANT_PROMPT } from '../ai/profiles.js';
import { refreshAI } from '../ai/controller.js';
import { renderCustomIcons } from './custom.js';
let review=[], manualId='', prepared=null, preparedState=null, exportSeq=0, catalogOwner=null;
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const button=(text,fn)=>{const b=el('button',text);b.type='button';b.className='btn sec sm';b.onclick=fn;return b;};
export function catalog(){return runtime.state.iconCatalog||(runtime.state.iconCatalog=normalizeCatalog(null,ICONS));}
export const getMeta=id=>metadata(ICONS[id]||{label:id},catalog().records[id]);
function status(msg,type='ok'){showStatus('catalogStatus',msg,type);}
function refresh(){prepared=null;renderCustomIcons();renderCatalog();renderIconGrid();renderLinesEditor();refreshAI();}
function transact(fn){
 if(runtime.readOnly)throw Error('Lokal lagring er sperret.');
 const before=safeClone(catalog());fn(catalog());
 if(!saveState()){runtime.state.iconCatalog=before;throw Error('Ikke lagret.');}
 refresh();
}
function iconCanvas(id,size=72){const c=el('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);drawIconSync(ctx,id,4,4,size-8);return c;}
function options(select,items,value){select.replaceChildren();for(const [id,name] of items)select.add(new Option(name,id));select.value=items.some(x=>x[0]===value)?value:items[0]?.[0]||'';}
export function renderCatalog(){
 if(!$('catalogPacks'))return;
 if(catalogOwner!==runtime.state){catalogOwner=runtime.state;selectedForReview.clear();review=[];manualId='';prepared=null;exportSeq++;renderReview();$('catalogManual').open=false;}
 for(const id of selectedForReview)if(!Object.hasOwn(ICONS,id))selectedForReview.delete(id);
 const c=catalog(),select=$('catalogPackSelect'),prev=select.value;
 options(select,[['all','Hele biblioteket'],...c.packs.map(p=>[p.id,p.name])],prev||'all');
 const list=$('catalogPacks');list.replaceChildren();
 for(const p of c.packs){
  const row=el('label');row.className='check-lbl';const check=el('input');check.type='checkbox';check.checked=c.selected.includes(p.id);check.onchange=()=>{try{transact(d=>{d.selected=check.checked?[...new Set([...d.selected,p.id])]:d.selected.filter(x=>x!==p.id);});}catch(e){status(e.message,'err');}};
  row.append(check,el('span',p.name+' · '+p.ids.filter(id=>Object.hasOwn(ICONS,id)).length+' ikoner'));list.append(row);
 }
 const packId=select.value,ids=selectedIds(c,ICONS,packId==='all'?null:[packId]);
 options($('customIconPack'),c.packs.map(p=>[p.id,p.name]),$('customIconPack').value||'cables');
 const p=c.packs.find(x=>x.id===packId);$('catalogRenamePack').disabled=!p?.id.startsWith('pack_');$('catalogDeletePack').disabled=!p?.id.startsWith('pack_');$('catalogPackInfo').textContent=p?.description||'Velg én pakke for å redigere medlemskap. Avkryssede pakker brukes i kabelprompten.';
 const grid=$('catalogIcons');grid.replaceChildren();
 const q=$('catalogSearch').value.toLowerCase(),visible=(packId==='all'?ids:Object.keys(ICONS).filter(id=>id!=='none')).filter(id=>{const m=getMeta(id);return [id,m.label,m.category,m.description,...m.aliases].join(' ').toLowerCase().includes(q);});
 for(const id of visible){
  const m=getMeta(id),row=el('div');row.className='catalog-icon-row';const pic=iconCanvas(id,48);const info=el('div');info.append(el('strong',m.label),el('small',id+' · '+({new:'Ikke gjennomgått',pending:'Avventer',approved:'Godkjent',locked:'Låst'}[m.status])));row.append(pic,info);
  if(p){const check=el('input');check.type='checkbox';check.checked=p.ids.includes(id);check.setAttribute('aria-label','Medlem av '+p.name+': '+m.label);check.onchange=()=>{try{transact(d=>{const target=d.packs.find(x=>x.id===packId);target.ids=check.checked?[...new Set([...target.ids,id])]:target.ids.filter(x=>x!==id);});}catch(e){status(e.message,'err');}};row.append(check);}
  const pick=el('input');pick.type='checkbox';pick.checked=selectedForReview.has(id);pick.setAttribute('aria-label','Velg til AI-gjennomgang: '+m.label);pick.onchange=()=>{if(pick.checked)selectedForReview.add(id);else selectedForReview.delete(id);prepared=null;exportSeq++;};row.append(pick,button('Rediger',()=>openManual(id)));grid.append(row);
 }
 $('catalogCount').textContent=ids.length+' ikoner i valgt bibliotek. '+visible.length+' vist. Første avkrysning (i en pakke) velger medlemskap. Siste avkrysning velger ikon til AI-gjennomgang.';
 $('catalogReviewPrompt').value=c.reviewPrompt||REVIEW_PROMPT;
}
const selectedForReview=new Set();
export function invalidateIconReview(id){
 selectedForReview.delete(id);prepared=null;exportSeq++;
 if(review.some(r=>r.id===id)){review=[];renderReview();status('Ikonbildet er endret eller slettet. Importer AI-forslag på nytt.','warn');}
 if(manualId===id){manualId='';$('catalogManual').open=false;}
}
function openManual(id){if(!Object.hasOwn(ICONS,id))throw Error('Ikonet finnes ikke lenger.');manualId=id;const m=getMeta(id);$('catalogManual').open=true;$('catalogManualName').textContent=id;$('catalogManualImage').replaceChildren(iconCanvas(id));$('catalogLabel').value=m.label;$('catalogCategory').value=m.category;$('catalogDescription').value=m.description;$('catalogAliases').value=m.aliases.join(', ');$('catalogDecision').value=m.status;$('catalogHistory').textContent=(catalog().records[id]?.history||[]).map(h=>h.date+' · '+h.label+' · '+h.category).join('\n')||'Ingen tidligere endringer.';$('catalogUndo').disabled=!(catalog().records[id]?.history?.length);$('catalogManual').scrollIntoView?.({block:'start'});}
const formPatch=()=>({label:$('catalogLabel').value.trim(),category:$('catalogCategory').value.trim(),description:$('catalogDescription').value.trim(),aliases:$('catalogAliases').value.split(',').map(s=>s.trim()).filter(Boolean)});
function renderReview(){
 const list=$('catalogReviewList');list.replaceChildren();
 for(const r of review){
  const old=getMeta(r.id),row=el('div');row.className='catalog-review';row.append(iconCanvas(r.id),el('strong',old.label+' · '+r.id),el('p',r.reason||'Ingen begrunnelse.'));
  const select=el('select');options(select,[['skip','Hopp over – avventer'],['ignore','Ikke endre / ikke vurdere'],['accept','Godta forslag'],['keep','Behold originalen'],['edit','Rediger selv']],old.status==='locked'?'ignore':r.action==='keep'?'keep':r.action==='uncertain'?'skip':'accept');
  const fields={};for(const [key,label] of [['label','Navn'],['category','Kategori'],['description','Beskrivelse'],['aliases','Søkeord']]){
   const l=el('label',label+' (før: '+(Array.isArray(old[key])?old[key].join(', '):old[key]||'–')+')');const input=el(key==='description'?'textarea':'input');input.value=Array.isArray(r.patch[key]??old[key])?(r.patch[key]??old[key]).join(', '):r.patch[key]??old[key];l.append(input);row.append(l);fields[key]=input;
  }
  const chosen=el('input');chosen.type='checkbox';chosen.checked=false;const checkLabel=el('label','Ta med dette valget');checkLabel.className='check-lbl';checkLabel.append(chosen);row.append(checkLabel);r.checked=chosen;
  const toggle=()=>{for(const f of Object.values(fields))f.disabled=select.value!=='edit';};select.onchange=toggle;toggle();row.append(select);list.append(row);r.choice=select;r.fields=fields;r.baseline=JSON.stringify(old);r.icon=ICONS[r.id];
 }
 $('catalogReviewCount').textContent=review.length+' forslag. Endringer er ikke lagret før du velger Lagre godkjente valg.';
 $('catalogApply').disabled=!review.length;
}
async function applyReview(){
 if(runtime.readOnly)throw Error('Lagring sperret.');
 const before=captureState(runtime.state),reviewBatch=review;
 const choices=review.map(r=>({r,decision:r.checked.checked?r.choice.value:'ignore',patch:Object.fromEntries(Object.entries(r.fields).map(([k,v])=>[k,k==='aliases'?v.value.split(',').map(s=>s.trim()).filter(Boolean):v.value.trim()]))}));
 if(!choices.some(x=>x.decision!=='ignore'))throw Error('Kryss av minst ett valg som skal lagres.');
 if(choices.some(({r})=>!ICONS[r.id]||r.icon!==ICONS[r.id]||JSON.stringify(getMeta(r.id))!==r.baseline))throw Error('Ikonene er endret siden forslagene ble åpnet. Importer på nytt.');
 if(choices.some(x=>x.decision==='edit'&&(!x.patch.label||!x.patch.category)))throw Error('Navn og kategori kan ikke være tomme.');
 await preserveLocal(runtime.state,'Før AI-gjennomgang av ikonbibliotek');
 if(runtime.readOnly||review!==reviewBatch||!stateMatches(runtime.state,before)||choices.some(({r})=>r.icon!==ICONS[r.id]))throw Error('Data endret under sikkerhetskopi. Prøv igjen.');
 let count=0;transact(c=>{for(const {r,decision,patch} of choices){
  if(decision==='ignore')continue;
  if(getMeta(r.id).status==='locked'&&decision!=='ignore')continue;
  const change=decision==='accept'?r.patch:decision==='edit'?patch:{};
  if(changeMetadata(c,ICONS,r.id,change,decision==='skip'?'pending':'approved'))count++;
 }});
 review=[];renderReview();status(count+' ikonoppføringer oppdatert. Ingen nye ikoner opprettet.');
}
async function makeArchive(){
 const c=safeClone(catalog()),baseline=captureState(runtime.state),pack=$('catalogExportScope').value,ids=selectedIds(c,ICONS,pack==='selected'?c.selected:pack==='current'&&$('catalogPackSelect').value!=='all'?[$('catalogPackSelect').value]:null);
 const scope=$('catalogReviewScope').value, candidates=scope==='selected'?ids.filter(id=>selectedForReview.has(id)):ids;
 const target=reviewIds(c,ICONS,candidates,scope).filter(id=>getMeta(id).status!=='locked');
 const data={format:'icon-library-v1',created:new Date().toISOString(),packs:c.packs.map(p=>({...p,ids:p.ids.filter(id=>ids.includes(id))})),reviewIds:target,icons:ids.map(id=>({id,...getMeta(id),image:'ikoner/'+id+'.png',source:id.startsWith('custom_')?'custom':'standard',...(ICONS[id].bits?{bits:ICONS[id].bits,resolution:ICONS[id].resolution}:{}),history:c.records[id]?.history||[]}))};
 const files=[{name:'bibliotek.json',data:JSON.stringify(data,null,2)},{name:'AI-OPPRYDDING.txt',data:c.reviewPrompt||REVIEW_PROMPT},{name:'KABELASSISTENT.txt',data:buildPrompt()},{name:'PLANTEASSISTENT.txt',data:PLANT_PROMPT},{name:'LES-MEG.txt',data:'Ikonbilder i ikoner/; bildeark viser ID-er. bibliotek.json inneholder metadata og reviewIds. Velg kabelprompt separat i appen. Kabelpromptens innebygde liste følger aktive pakker; ved avvik skal bibliotek.json være autoritativt for eksporterte ID-er. Kun del med AI på eget initiativ.'}];
 async function bytes(canvas){return new Uint8Array(await (await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('Bildeeksport feilet')),'image/png'))).arrayBuffer());}
 for(const id of ids)files.push({name:'ikoner/'+id+'.png',data:await bytes(iconCanvas(id,256))});
 for(let start=0;start<ids.length;start+=48){
  const page=ids.slice(start,start+48),w=200,h=104,cols=4,canvas=el('canvas');canvas.width=w*cols;canvas.height=h*Math.ceil(page.length/cols);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.textAlign='center';
  page.forEach((id,i)=>{const x=i%cols*w,y=Math.floor(i/cols)*h;drawIconSync(ctx,id,x+75,y+5,50);ctx.fillStyle='#111';ctx.font='bold 12px sans-serif';ctx.fillText(getMeta(id).label,x+100,y+69,190);ctx.font='10px monospace';ctx.fillText(id,x+100,y+86,192);});
  files.push({name:'oversikt_'+(start/48+1)+'.png',data:await bytes(canvas)});
 }
 if(!stateMatches(runtime.state,baseline))throw Error('Biblioteket ble endret under eksport. Prøv igjen.');
 return createZip(files);
}
export function bindCatalog(){
 $('catalogPackSelect').onchange=()=>{prepared=null;exportSeq++;renderCatalog();};$('catalogSearch').oninput=renderCatalog;
 $('catalogCreate').onclick=()=>{try{const name=$('catalogNewName').value.trim();if(!name)throw Error('Skriv pakkenavn.');if(catalog().packs.length>=50)throw Error('Maks 50 pakker.');transact(c=>{c.packs.push({id:'pack_'+crypto.randomUUID().replaceAll('-',''),name:name.slice(0,80),description:'Eget etikettoppsett ikke definert',profile:'future',ids:[]});});$('catalogNewName').value='';}catch(e){status(e.message,'err');}};
 $('catalogRenamePack').onclick=()=>{try{const id=$('catalogPackSelect').value,p=catalog().packs.find(x=>x.id===id);if(!p?.id.startsWith('pack_'))return;const name=prompt('Nytt pakkenavn',p.name);if(name?.trim())transact(c=>{c.packs.find(x=>x.id===id).name=name.trim().slice(0,80);});}catch(e){status(e.message,'err');}};
 $('catalogDeletePack').onclick=()=>{try{const id=$('catalogPackSelect').value,p=catalog().packs.find(x=>x.id===id);if(!p?.id.startsWith('pack_'))return;if(confirm('Fjern pakken '+p.name+'? Ikonene blir beholdt i biblioteket.'))transact(c=>{c.packs=c.packs.filter(x=>x.id!==id);c.selected=c.selected.filter(x=>x!==id);});}catch(e){status(e.message,'err');}};
 $('catalogSaveManual').onclick=()=>{try{const patch=formPatch();if(!Object.hasOwn(ICONS,manualId))throw Error('Velg ikonet på nytt.');if(!patch.label||!patch.category)throw Error('Navn og kategori kreves.');transact(c=>changeMetadata(c,ICONS,manualId,patch,$('catalogDecision').value));openManual(manualId);status('Ikoninformasjon lagret.');}catch(e){status(e.message,'err');}};
 $('catalogUndo').onclick=()=>{try{transact(c=>restoreMetadata(c,ICONS,manualId));openManual(manualId);}catch(e){status(e.message,'err');}};
 $('catalogSavePrompt').onclick=()=>{try{transact(c=>{c.reviewPrompt=$('catalogReviewPrompt').value.slice(0,12000);});status('Oppryddingsprompt lagret.');}catch(e){status(e.message,'err');}};
 $('catalogResetPrompt').onclick=()=>{try{transact(c=>{c.reviewPrompt='';});}catch(e){status(e.message,'err');}};
 const copy=async(text)=>{try{await navigator.clipboard.writeText(text);status('Prompt kopiert.');}catch{showStatus('catalogStatus','Kopier teksten manuelt fra promptfeltet.','warn');}};
 $('catalogCopyPrompt').onclick=()=>copy(catalog().reviewPrompt||REVIEW_PROMPT);
 $('catalogCopyPlant').onclick=()=>copy(PLANT_PROMPT);$('catalogPlantPrompt').value=PLANT_PROMPT;
 const download=async()=>{try{const seq=++exportSeq;status('Bygger bibliotekfil …');const blob=await makeArchive();if(seq!==exportSeq)return;prepared=blob;downloadBlob(blob,'Kabelkort_Ikonbibliotek.zip');preparedState=captureState(runtime.state);status('Nedlasting startet. Se Nedlastinger. Ved ZIP-problemer i AI: pakk ut og legg ved bibliotek.json og bildearkene.');}catch(e){status(e.message,'err');}};
 $('catalogDownload').onclick=download;$('aiDownloadLibrary').onclick=download;
 $('catalogShare').onclick=async()=>{if(!prepared||!stateMatches(runtime.state,preparedState)){status('Trykk Last ned / klargjør bibliotek først, deretter Del.','warn');return;}await shareOrDownload(prepared,'Kabelkort_Ikonbibliotek.zip','application/zip','Ikonbibliotek');status('Se delingsmenyen eller Nedlastinger.');};
 for(const id of ['catalogExportScope','catalogReviewScope'])$(id).onchange=()=>{prepared=null;exportSeq++;};
 function readReview(text){review=[];renderReview();try{review=parseReview(text,ICONS);renderReview();status('Forslag åpnet. Ingen endringer lagret.');}catch(e){status(e.message,'err');}}
 $('catalogImportLibrary').onchange=async e=>{try{
  const f=e.target.files[0];if(!f)return;if(runtime.readOnly)throw Error('Lagring sperret.');if(f.size>30*1024*1024)throw Error('Bibliotek for stort.');
  const raw=JSON.parse(/\.zip$/i.test(f.name)?await libraryJsonFromZip(new Uint8Array(await f.arrayBuffer()),crc32):await f.text());
  const plan=mergeLibrary(raw,ICONS,catalog()),count=Object.keys(plan.custom).length;
  if(!confirm('Importer '+count+' nye ikoner og pakke-medlemskap? '+plan.skipped+' eksisterende/identiske ikoner beholdes uendret.'))return;
  const before=captureState(runtime.state);await preserveLocal(runtime.state,'Før bibliotekimport');if(runtime.readOnly||!stateMatches(runtime.state,before))throw Error('Data endret under backup.');
  const old=exportCustomRegistry(),oldCat=catalog();loadCustomRegistry({...old,...plan.custom});runtime.state.customIcons=exportCustomRegistry();runtime.state.iconCatalog=plan.catalog;
  if(!saveState()){loadCustomRegistry(old);runtime.state.customIcons=exportCustomRegistry();runtime.state.iconCatalog=oldCat;throw Error('Lagring feilet.');}
  renderCustomIcons();refresh();status(count+' nye ikoner importert. Eksisterende bilder og navn beholdt.');
 }catch(err){status(err.message,'err');}finally{e.target.value='';}};
 $('catalogReviewFile').onchange=async e=>{try{const f=e.target.files[0];if(f){if(f.size>1000000)throw Error('Filen er for stor.');readReview(await f.text());}}catch(err){status(err.message,'err');}finally{e.target.value='';}};
 $('catalogImportText').onclick=()=>readReview($('catalogReviewText').value);
 $('catalogApply').onclick=()=>applyReview().catch(e=>status(e.message,'err'));
 window.addEventListener('kabelkort:edit-icon',e=>openManual(e.detail));renderCatalog();
}
