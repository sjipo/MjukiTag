import { uploadFonts,fetchFonts } from '../fonts/cloud-assets.js';
import { normalizeFontCatalog } from '../fonts/model.js';
import { captureState,stateMatches } from './state-guard.js';
// Original client-side synchronization controller. No credentials persisted.
import { $, STORAGE_KEY } from '../config.js';
import { runtime, normalizeState, saveState, resetHistoryBaseline } from './state.js';
import { loadCustomRegistry } from '../icons/registry.js';
import { applyTheme, syncInputsFromState, showStatus } from '../ui.js';
import { renderIconGrid, renderLinesEditor } from '../design/editor.js';
import { renderLabelCanvas } from '../design/renderer.js';
import { renderLibrary } from '../library/templates.js';
import { refreshAI } from '../ai/controller.js';
import { renderCatalog } from '../icons/catalog-ui.js';
import { renderCustomIcons } from '../icons/custom.js';
import { downloadBlob } from '../export/share.js';
import { preserveLocal, listRecovery } from './recovery.js';
import { GOOGLE_CLIENT_ID } from './drive-config.js';
import { loadGoogle, authorize, revoke, DriveClient } from './drive-api.js';
import { canonical, makeSnapshot, validateSnapshot, validateState, syncDecision, headsOf } from './cloud-model.js';
const KEY='kabelkort_cloud_v1';
let drive=null, account=null, busy=false, rows=[], period=null, authEpoch=0;
let info={};
function status(msg,cls=''){showStatus('cloudStatus',msg,cls);}
function readInfo(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}}
function writeInfo(next){localStorage.setItem(KEY,JSON.stringify(next));info=next;}
async function digest(state){const bytes=new TextEncoder().encode(canonical(state));const buf=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');}
function activeClient(){if(!drive||!account)throw Error('Koble til Google Drive først.');if(runtime.readOnly)throw Error('Oppdater appen før du synkroniserer data fra nyere versjon.');return drive;}
function updateButtons(){
  $('btnCloudSync').disabled=!drive||busy;
  $('btnCloudDisconnect').disabled=!drive||busy;
  $('btnCloudConnect').disabled=!!drive||busy;
  $('btnCloudUseRemote').disabled=!drive||busy||!rows.length;
  $('btnCloudKeepLocal').disabled=!drive||busy;
  $('btnCloudDownload').disabled=!drive||busy||!rows.length;
  $('cloudAccount').textContent=account?'Tilkoblet: '+account.email:info.ownerEmail?'Frakoblet – lokalt bibliotek er knyttet til '+info.ownerEmail:'Ingen Google-konto tilkoblet.';
}
function showRows(results){
  rows=results;const sel=$('cloudVersions');const selected=sel.value;sel.replaceChildren();
  const heads=new Set(headsOf(results).map(r=>r.id));
  for(const row of [...results].sort((a,b)=>b.created.localeCompare(a.created))){
    const opt=document.createElement('option');opt.value=row.id;opt.textContent=(heads.has(row.id)?'Nyeste gren · ':'Historikk · ')+new Date(row.created).toLocaleString('no-NO')+' · '+row.id.slice(0,8);sel.appendChild(opt);
  }
  if(results.some(x=>x.id===selected))sel.value=selected;
  updateButtons();
}
async function locked(fn,quiet=false){
  if(busy)return;busy=true;updateButtons();
  try{await fn();}catch(e){if(!quiet||drive)status(e.message||String(e),'err');}
  finally{busy=false;updateButtons();}
}
async function currentRows(client){const result=await client.list();showRows(result);return result;}
function ensureLocalUnchanged(expected){if(!stateMatches(runtime.state,expected))throw Error('Data ble endret mens skyfilen ble lest. Prøv igjen.');}
async function fetchSnapshot(client, row){
  const snapshot=validateSnapshot(await client.get(row),row.id);
  if(canonical([...snapshot.parents].sort())!==canonical([...row.parents].sort()))throw Error('Skyversjonens historikk stemmer ikke.');
  return snapshot;
}
async function applySnapshot(snapshot,expected,client){
  if(runtime.btBusy||runtime.btConnecting)throw Error('Vent til utskrift er ferdig før du henter skyversjonen.');
  ensureLocalUnchanged(expected);
  await fetchFonts(client,normalizeFontCatalog(snapshot.state.fontCatalog));
  if(client!==drive)throw Error('Google-kontoen ble frakoblet.');
  ensureLocalUnchanged(expected);
  await preserveLocal(runtime.state,'Før gjenoppretting fra Google Drive');
  ensureLocalUnchanged(expected);
  if(runtime.readOnly)throw Error('Lokal lagring er sperret.');
  const previous=runtime.state;let next;
  try{
    next=normalizeState(snapshot.state);
    // Validate normalization did not remove template or custom icon IDs.
    const ids=next.templates.map(t=>t.id);
    if(snapshot.state.templates.some(t=>!ids.includes(t.id)))throw Error('Gjenoppretting ville miste en mal. Bruk JSON-eksport.');
    if(Object.keys(snapshot.state.customIcons||{}).some(k=>!Object.hasOwn(next.customIcons,k)))throw Error('Gjenoppretting ville miste et ikon. Bruk JSON-eksport.');
    localStorage.setItem(STORAGE_KEY,JSON.stringify(next));
  }catch(e){loadCustomRegistry(previous.customIcons);throw e;}
  runtime.state=next;runtime.undoStack=[];runtime.redoStack=[];
  resetHistoryBaseline();applyTheme();syncInputsFromState();renderIconGrid();renderLinesEditor();renderLabelCanvas();renderLibrary();renderCustomIcons();renderCatalog();refreshAI();
  if(!saveState())throw Error('Gjenoppretting kunne ikke lagres. Lokal gjenopprettingskopi er beholdt.');
}
async function push(client,parents){
  if(runtime.readOnly)throw Error('Lokal lagring er sperret.');
  const source=validateState(captureState(runtime.state));
  const hash=await digest(source);
  const snapshot=makeSnapshot(source,crypto.randomUUID(),parents);
  // Immutable files: concurrent writes create branches, never replace another file.
  await uploadFonts(client,normalizeFontCatalog(source.fontCatalog));
  if(runtime.readOnly||client!==drive)throw Error('Synkronisering ble avbrutt.');
  await client.create(snapshot);
  if(runtime.readOnly)throw Error('Skyversjonen er lagret, men en annen fane endret lokale data. Åpne appen på nytt.');
  writeInfo({...info,base:snapshot.id,hash,lastSync:snapshot.created});
  status('Lagret i din Google Drive. Eldre versjoner er beholdt.','ok');
  await currentRows(client);
}
async function pull(client,row,explicit=false){
  const expected=captureState(runtime.state);
  const snapshot=await fetchSnapshot(client,row);
  if(explicit&&!confirm('Hente denne skyversjonen? Nåværende lokale data lagres først i gjenopprettingshistorikken.'))return;
  // Do not auto-apply when a form is currently being edited.
  if(!explicit&&(runtime.btBusy||runtime.btConnecting||document.activeElement?.matches?.('input,textarea,select,[contenteditable=true]'))) {
    status('Nyere skyversjon er tilgjengelig. Avslutt redigeringen eller trykk Synkroniser nå.','warn');return;
  }
  await applySnapshot(snapshot,expected,client);
  writeInfo({...info,base:row.id,hash:explicit&&!headsOf(rows).some(r=>r.id===row.id)?null:await digest(runtime.state),lastSync:new Date().toISOString()});
  status('Skyversjon hentet. Tidligere lokale data er beholdt i gjenopprettingshistorikken.','ok');
}
async function synchronize(manual=false){
  const client=activeClient();
  const results=await currentRows(client), heads=headsOf(results);
  if(results.length&&!heads.length)throw Error('Ugyldig versjonshistorikk. Ingen data er endret.');
  const expected=captureState(runtime.state);
  const hash=await digest(runtime.state);
  ensureLocalUnchanged(expected);
  const action=syncDecision({heads,base:info.base||null,local:hash,baseline:info.hash||null});
  if(action==='empty'){
    if(info.base){status('Skyhistorikken er borte. Velg Behold lokal versjon for å starte ny historikk.','warn');return;}
    status('Ingen skyversjon. Velg Behold lokal versjon for å opprette den første sikkerhetskopien.','warn');return;
  }
  if(action==='same'){status('Alt er synkronisert med Google Drive.','ok');return;}
  if(action==='push'){await push(client,[heads[0].id]);return;}
  if(action==='pull'){await pull(client,heads[0],manual);return;}
  status(action==='choose'?'Skydata finnes allerede. Velg Bruk skyversjon eller Behold lokal versjon.':'Både lokale data og skydata er endret (eller flere skygrener finnes). Ingenting ble erstattet. Velg en versjon nedenfor.','warn');
}
function stopSession(){
  authEpoch++;if(period)clearInterval(period);period=null;
  if(drive)revoke(drive.token);
  drive=null;account=null;showRows([]);updateButtons();
}
async function connect(){
  if(runtime.readOnly)throw Error('Lokal lagring er sperret. Eksporter original backup først.');
  const id=(GOOGLE_CLIENT_ID||$('cloudClientId').value||'').trim();
  if(!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id))throw Error('Appen trenger en offentlig Google OAuth-klient-ID. Se oppsett under.');
  // Loading the script is a separate step so the sign-in popup is always triggered by a direct click.
  if(!globalThis.google?.accounts?.oauth2){await loadGoogle();status('Google er klar. Trykk Koble til Google Drive igjen.');return;}
  const epoch=++authEpoch;
  const auth=await authorize(id);
  if(epoch!==authEpoch){revoke(auth.token);return;}
  const client=new DriveClient(auth.token,auth.expires);
  try{
    const a=await client.account();
    if(info.ownerId&&(info.ownerId!==a.id||info.clientId!==id))throw Error('Dette lokale biblioteket er knyttet til en annen konto eller klient-ID. Bruk separat nettleserprofil. Ingen data er sendt.');
    if(!info.ownerId&&!confirm('Knytte dette lokale biblioteket til '+a.email+'? Skydata synkroniseres kun etter ditt valg. Bruk en egen nettleserprofil hvis dette er en delt enhet.')){revoke(auth.token);return;}
    writeInfo({...info,ownerId:a.id,ownerEmail:a.email,clientId:id});
    drive=client;account=a;updateButtons();
    period=setInterval(()=>{if(drive&&document.visibilityState==='visible'&&navigator.onLine!==false&&!runtime.btBusy&&!runtime.btConnecting)locked(()=>synchronize(false),true);},60000);
    await synchronize(false);
  }catch(e){if(!drive)revoke(auth.token);throw e;}
}
export function bindCloud(){
  info=readInfo();$('cloudClientId').value=GOOGLE_CLIENT_ID||info.clientId||'';
  if(GOOGLE_CLIENT_ID)$('cloudClientId').disabled=true;
  updateButtons();
  $('btnCloudConnect').onclick=()=>locked(connect);
  $('btnCloudDisconnect').onclick=()=>{stopSession();status('Frakoblet. Lokale data beholdes. Kontoen er ikke slettet.');};
  $('btnCloudSync').onclick=()=>locked(()=>synchronize(true));
  $('btnCloudUseRemote').onclick=()=>locked(async()=>{
    const client=activeClient(),row=rows.find(r=>r.id===$('cloudVersions').value);
    if(!row)throw Error('Velg skyversjon først.');await pull(client,row,true);
  });
  $('btnCloudKeepLocal').onclick=()=>locked(async()=>{
    const client=activeClient(),results=await currentRows(client),heads=headsOf(results);
    if(!confirm('Lagre nåværende lokale data som ny skyversjon? Alle tidligere skyversjoner beholdes.'))return;
    await push(client,heads.map(r=>r.id));
  });
  $('btnCloudDownload').onclick=()=>locked(async()=>{
    const client=activeClient(),row=rows.find(r=>r.id===$('cloudVersions').value);if(!row)throw Error('Velg skyversjon.');
    const snapshot=await fetchSnapshot(client,row);downloadBlob(new Blob([JSON.stringify(snapshot.state,null,2)],{type:'application/json'}),'kabelkort_skybackup_'+row.id.slice(0,8)+'.json');
  });
  $('btnRecoveryList').onclick=()=>locked(async()=>{
    const results=await listRecovery(),el=$('localRecoveryList');el.replaceChildren();
    for(const row of results){const b=document.createElement('button');b.className='btn sec';b.textContent=new Date(row.time).toLocaleString('no-NO')+' – '+row.reason;b.onclick=()=>downloadBlob(new Blob([JSON.stringify(row.state,null,2)],{type:'application/json'}),'kabelkort_gjenoppretting_'+row.id+'.json');el.appendChild(b);}
    if(!results.length)el.textContent='Ingen lokale gjenopprettingskopier ennå.';
  });
  window.addEventListener('online',()=>{if(drive)locked(()=>synchronize(false),true);});
}
