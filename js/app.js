// Kabelkort Designer v3.0 – app
import { addBuiltinIcons } from './icons/registry.js';
import { loadState, resetHistoryBaseline, runtime } from './storage/state.js';
import { applyTheme, bindEvents, syncInputsFromState } from './ui.js';
import { renderIconGrid, renderLinesEditor } from './design/editor.js';
import { renderLabelCanvas } from './design/renderer.js';
import { $, STORAGE_KEY } from './config.js';
import { hydrateFonts } from './fonts/store.js';
import { bindFonts,renderFonts } from './fonts/ui.js';
import { bindQuickEditor } from './design/quick-editor.js';
import { downloadBlob } from './export/share.js';
import { saveState,pushUndo } from './storage/state.js';
import { bindCloud } from './storage/cloud-sync.js';

try {
    addBuiltinIcons(); await loadState();
    const optional=(name,fn)=>{try{fn();}catch(e){console.warn(name,e);const el=$('globalErr');el.style.display='block';el.textContent=name+' kunne ikke startes: '+e.message;}};
    applyTheme(); syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); bindEvents();
    const refresh=()=>{syncInputsFromState();renderIconGrid();renderLinesEditor();};
    const deps={state:()=>runtime.state,readOnly:()=>runtime.readOnly,save:saveState,undo:pushUndo,refresh};
    optional('Direkteredigering',()=>bindQuickEditor(deps));
    optional('Skriftbibliotek',()=>bindFonts({...deps,refresh:()=>{refresh();renderLabelCanvas();},download:downloadBlob,historyUses:id=>[...runtime.undoStack,...runtime.redoStack].some(s=>s.includes(JSON.stringify(id)))}));
    optional('Google Drive',bindCloud);
    renderLabelCanvas();resetHistoryBaseline();
    // Font loading is not a prerequisite for starting the local app. Missing fonts explicitly block raster export.
    void hydrateFonts(runtime.state.fontCatalog).then(()=>{renderLinesEditor();renderLabelCanvas();renderFonts();}).catch(e=>console.warn('Skriftlager:',e)); $('bootStatus').style.display='none';
  } catch (err) {
    $('bootStatus').style.display='none'; const ge = $('globalErr'); ge.style.display = 'block'; ge.textContent = 'Initialiseringsfeil: ' + err.message;
  }

if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===STORAGE_KEY||e.key==='kabelkort_cloud_v1'){
    runtime.readOnly=true;
    const el=$('globalErr');el.style.display='block';el.textContent='Data er endret i en annen appfane. Eksporter eventuelle ulagrede endringer og åpne appen på nytt. Lagring og synkronisering er sperret.';
  }
});
if ('serviceWorker' in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./service-worker.js').catch(e=>console.warn('Offline-cache:',e));
