// Kabelkort Designer v3.0 – app
import { addBuiltinIcons } from './icons/registry.js';
import { loadState, resetHistoryBaseline, runtime } from './storage/state.js';
import { applyTheme, bindEvents, syncInputsFromState } from './ui.js';
import { renderIconGrid, renderLinesEditor } from './design/editor.js';
import { renderLabelCanvas } from './design/renderer.js';
import { $, STORAGE_KEY } from './config.js';
import { bindCloud } from './storage/cloud-sync.js';

try {
    addBuiltinIcons(); await loadState(); applyTheme(); syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); bindEvents(); bindCloud(); resetHistoryBaseline(); $('bootStatus').style.display='none';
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
