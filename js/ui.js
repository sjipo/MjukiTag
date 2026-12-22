import {renderFonts} from './fonts/ui.js';
import {hydrateFonts} from './fonts/store.js';
import { captureState,stateMatches } from './storage/state-guard.js';
// Kabelkort Designer v3.0 – ui
import { $, clamp, num, safeClone } from './config.js';
import { defaultState, normalizeState, pushUndo, runtime, saveState, resetHistoryBaseline } from './storage/state.js';
import { renderLabelCanvas } from './design/renderer.js';
import { renderCadAll } from './cad/preview.js';
import { renderLibrary } from './library/templates.js';
import { bindNewFeatures, refreshAI } from './ai/controller.js';
import { renderCatalog } from './icons/catalog-ui.js';
import { renderCustomIcons } from './icons/custom.js';
import { syncMarginInputs } from './design/margins.js';
import { renderIconGrid, renderLinesEditor, setLinesOpen, toggleFavorite } from './design/editor.js';
import { downloadBlob, shareOrDownload, designFilename, renderExportHistory } from './export/share.js';
import { btConnect, logBt, printCanvas, printerWidth, setBtStatus } from './printer/bluetooth.js';
import { packPlates } from './cad/packing.js';
import { build3mfBlobForPlaced, buildAllPlatesZip, buildStlBlob, checkedPack } from './export/models.js';
import { preserveLocal } from './storage/recovery.js';
import { loadCustomRegistry } from './icons/registry.js';

export function showStatus(elId, msg, cls = '') {
    const el = $(elId);
    if (!el) return;
    el.style.display = 'block';
    el.className = 'status' + (cls ? ' ' + cls : '');
    el.textContent = msg;
  }

export function switchTab(name) {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    try {
    if (name === 'fonts') renderFonts();
    if (name === 'cad') { renderExportHistory(); if (runtime.state.cad.autoSize) renderLabelCanvas(); renderCadAll(); }
    if (name === 'library') renderLibrary();
    if (name === 'design') {renderIconGrid();renderLabelCanvas();}
    if (name === 'ai') refreshAI();
    if (name === 'icons') {renderCustomIcons();renderCatalog();}
    }catch(e){showStatus('globalErr','Kunne ikke åpne fanen: '+e.message,'err');}
  }

export function applyTheme() {
    document.documentElement.setAttribute('data-theme', runtime.state.theme);
    $('btnTheme').textContent = runtime.state.theme === 'dark' ? '☀️' : '🌙';
  }

export function syncInputsFromState() {
    const d = runtime.state.design, c = runtime.state.cad, p = runtime.state.plate, pr = runtime.state.printer;
    syncMarginInputs();
    $('designWidthMm').value = num(d.widthMm, 48); $('iconPos').value = d.iconPos; $('iconSize').value = d.iconSize; $('iconGap').value = d.iconGap;
    $('lineGap').value = d.lineGap; $('padX').value = d.padX; $('padY').value = d.padY;
    $('borderStyle').value = d.borderStyle; $('borderWidth').value = d.borderWidth; $('borderPad').value = d.borderPad;
    $('heightMode').value = d.heightMode; $('manualHeightMm').value = d.manualHeightMm;
    $('showCutLines').checked = !!d.showCutLines;
    $('previewBwRaster').checked = !!d.previewBwRaster;
    $('cadAutoSize').checked = !!c.autoSize; $('cadSolidBack').checked=c.solidBack!==false; $('cadLabelX').value = c.labelX; $('cadLabelY').value = c.labelY;
    $('cadBottomH').value = c.bottomH; $('cadSlotH').value = c.slotH; $('cadTopH').value = c.topH; $('cadFrameW').value = c.frameW; $('cadLipW').value = c.lipW; $('cadPaperClear').value = c.paperClear;
    $('cadVelcroW').value = c.velcroW; $('cadVelcroClear').value = c.velcroClear; $('cadLoopCount').value = c.loopCount; $('cadLoopPlacement').value=c.loopPlacement; $('cadLoopWall').value = c.loopWall; $('cadLoopDepth').value = c.loopDepth; $('cadDensity').value = c.density;
    $('plateMode').value = p.mode; $('plateQty').value = p.qty; $('plateGap').value = p.gap; $('plateMargin').value = p.margin; $('plateBrim').value = p.brim;
    $('setBedX').value = p.bedX; $('setBedY').value = p.bedY; $('setNozzle').value = p.nozzle;
    $('printCopies').value = pr.copies; $('btEnergy').value = pr.energy; $('btChunkSize').value = num(pr.chunkSize, 20); $('btDelay').value = pr.delayMs;
    $('printDarkness').value=[12000,35000,48000].includes(pr.energy)?String(pr.energy):'custom';$('btWidthPx').value = pr.widthPx; $('btLsbFirst').value = pr.lsbFirst ? '1' : '0'; $('btThreshold').value = pr.threshold;
    $('feedBefore').value = pr.feedBefore; $('feedBetween').value = pr.feedBetween; $('feedAfter').value = pr.feedAfter;
    $('calInfo').textContent = `Aktiv kalibrering: X-faktor ${num(pr.calScaleX, 1).toFixed(4)} | Y-faktor ${num(pr.calScaleY, 1).toFixed(4)}`;
  }

export function bindEvents() {
    bindNewFeatures();
    $('btnDesignView').onclick=()=>{if(runtime.state.design.previewBwRaster){pushUndo();runtime.state.design.previewBwRaster=false;syncInputsFromState();renderLabelCanvas();saveState();}};
    $('btnRasterView').onclick=()=>{if(!runtime.state.design.previewBwRaster){pushUndo();runtime.state.design.previewBwRaster=true;syncInputsFromState();renderLabelCanvas();saveState();}};
    $('btnHistory').onclick=()=>{$('historyDetails').open=!$('historyDetails').open;};
    $('btnOpenLines').onclick=()=>setLinesOpen(true);$('btnCloseLines').onclick=()=>setLinesOpen(false);
    $('btnBackPreview').onclick=()=>$('labelCanvas').scrollIntoView?.({block:'center',behavior:'smooth'});
    $('iconScope').onchange=renderIconGrid;$('btnFavoriteSelected').onclick=()=>toggleFavorite(runtime.state.design.icon);
    $('printDarkness').onchange=()=>{if($('printDarkness').value==='custom')return;runtime.state.printer.energy=Number($('printDarkness').value);$('btEnergy').value=runtime.state.printer.energy;saveState();};

    document.querySelectorAll('.tab').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
    $('btnTheme').onclick = () => { runtime.state.theme = runtime.state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveState(); if ($('panel-cad').classList.contains('active')) renderCadAll(); };
    $('btnUndo').onclick = () => { if (!runtime.undoStack.length) return; runtime.redoStack.push(JSON.stringify({ design: runtime.state.design, cad: runtime.state.cad })); const s = JSON.parse(runtime.undoStack.pop()); runtime.state.design = s.design; runtime.state.cad = s.cad; syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); saveState(); };
    $('btnRedo').onclick = () => { if (!runtime.redoStack.length) return; runtime.undoStack.push(JSON.stringify({ design: runtime.state.design, cad: runtime.state.cad })); const s = JSON.parse(runtime.redoStack.pop()); runtime.state.design = s.design; runtime.state.cad = s.cad; syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); saveState(); };

    const bindD = (id, key, isNum = true, isChk = false) => { $(id).addEventListener(isChk || $(id).tagName === 'SELECT' ? 'change' : 'input', () => { pushUndo(); runtime.state.design[key] = isChk ? $(id).checked : isNum ? clamp($(id).value,num($(id).min,-100000),num($(id).max,100000),num($(id).value,0)) : $(id).value; renderLabelCanvas(); saveState(); }); };
    bindD('designWidthMm', 'widthMm'); bindD('iconPos', 'iconPos', false); bindD('iconSize', 'iconSize'); bindD('iconGap', 'iconGap'); bindD('lineGap', 'lineGap'); bindD('padX', 'padX'); bindD('padY', 'padY');
    bindD('borderStyle', 'borderStyle', false); bindD('borderWidth', 'borderWidth'); bindD('borderPad', 'borderPad'); bindD('heightMode', 'heightMode', false); bindD('manualHeightMm', 'manualHeightMm');
    bindD('showCutLines', 'showCutLines', false, true);
    bindD('previewBwRaster', 'previewBwRaster', false, true);

    $('btnAddText').onclick = () => { pushUndo(); runtime.state.design.lines.push({ type: 'text', text: 'Ny tekst', size: 20, weight: '600', font: 'sans', align: 'center' }); renderLinesEditor(); renderLabelCanvas(); saveState(); };
    $('btnAddBullet').onclick = () => {pushUndo();runtime.state.design.lines.push({type:'text',text:'Nytt punkt',size:20,weight:'400',font:'sans',align:'left',marker:'bullet'});renderLinesEditor();renderLabelCanvas();saveState();};
    $('btnAddSpacer').onclick = () => { pushUndo(); runtime.state.design.lines.push({ type: 'spacer', height: 10 }); renderLinesEditor(); renderLabelCanvas(); saveState(); };
    $('btnAddDivider').onclick = () => { pushUndo(); runtime.state.design.lines.push({ type: 'divider', thickness: 2, widthPct: 80, style: 'solid', space: 6 }); renderLinesEditor(); renderLabelCanvas(); saveState(); };
    $('btnDownloadPng').onclick = () => { const c = document.createElement('canvas'); const m=renderLabelCanvas(c, runtime.state.design, false); if(m.overflow)return showStatus('quickStatus','Tilpass innholdet før eksport.','err'); c.toBlob(b => downloadBlob(b, designFilename('png')), 'image/png'); };
    $('btnQuickPrint').onclick = async () => { const c = document.createElement('canvas'); const m=renderLabelCanvas(c, runtime.state.design, false); if(m.overflow){showStatus('quickStatus','Innholdet får ikke plass i etiketten. Juster designet.','err');return;} await printCanvas(c, Math.round(clamp(runtime.state.printer.copies,1,20,1))); };
    $('btnGo3D').onclick = () => switchTab('cad');
    $('btnSaveTplQuick').onclick = () => { switchTab('library'); $('tplName').focus(); };

    const bindC = (id, key, isNum = true, isChk = false) => { $(id).addEventListener(isChk ? 'change' : 'input', () => { pushUndo(); runtime.state.cad[key] = isChk ? $(id).checked : isNum ? clamp($(id).value,num($(id).min,-100000),num($(id).max,100000),num($(id).value,0)) : $(id).value; if(key==='labelX'||key==='labelY'){runtime.state.cad.autoSize=false;$('cadAutoSize').checked=false;} renderLabelCanvas(); saveState(); renderCadAll(); }); };
    bindC('cadAutoSize', 'autoSize', false, true);bindC('cadSolidBack','solidBack',false,true); bindC('cadLabelX', 'labelX'); bindC('cadLabelY', 'labelY');
    bindC('cadBottomH', 'bottomH'); bindC('cadSlotH', 'slotH'); bindC('cadTopH', 'topH'); bindC('cadFrameW', 'frameW'); bindC('cadLipW', 'lipW'); bindC('cadPaperClear', 'paperClear');
    bindC('cadVelcroW', 'velcroW'); bindC('cadVelcroClear', 'velcroClear'); bindC('cadLoopCount', 'loopCount'); bindC('cadLoopPlacement','loopPlacement',false); bindC('cadLoopWall', 'loopWall'); bindC('cadLoopDepth', 'loopDepth'); bindC('cadDensity', 'density');

    const bindP = (id, key, isNum = true) => { $(id).addEventListener($(id).tagName === 'SELECT' ? 'change' : 'input', () => { runtime.state.plate[key] = isNum ? clamp($(id).value,num($(id).min,-100000),num($(id).max,100000),num($(id).value,0)) : $(id).value; saveState(); renderCadAll(); }); };
    bindP('plateMode', 'mode', false); bindP('plateQty', 'qty'); bindP('plateGap', 'gap'); bindP('plateMargin', 'margin'); bindP('plateBrim', 'brim'); bindP('plateSelect', 'selectedPlateIdx'); bindP('setBedX', 'bedX'); bindP('setBedY', 'bedY'); bindP('setNozzle', 'nozzle');

    $('btnView2D').onclick = () => { runtime.cadViewMode = '2d'; renderCadAll(); };
    $('btnView3D').onclick = () => { runtime.cadViewMode = '3d'; renderCadAll(); };
    $('btnViewPlate').onclick = () => { runtime.cadViewMode = 'plate'; renderCadAll(); };
    $('btnZoomIn').onclick = () => { runtime.cam.zoom = Math.min(3.0, runtime.cam.zoom * 1.18); runtime.cadViewMode = '3d'; renderCadAll(); };
    $('btnZoomOut').onclick = () => { runtime.cam.zoom = Math.max(0.4, runtime.cam.zoom / 1.18); runtime.cadViewMode = '3d'; renderCadAll(); };
    $('btnReset3DCam').onclick = () => { runtime.cam = { yaw: -0.65, pitch: 0.55, zoom: 1.0 }; renderCadAll(); };
    $('btnFillPlate').onclick = () => {
      runtime.state.plate.mode = 'multi_same'; $('plateMode').value = 'multi_same';
      const item={name:'Kabelkort',cad:safeClone(runtime.state.cad),qty:200};
      const packed=packPlates([item]), maxFit=packed.plates[0]?.length||0;
      runtime.state.plate.qty=Math.max(1,maxFit); $('plateQty').value=runtime.state.plate.qty; runtime.cadViewMode='plate'; saveState(); renderCadAll();
      if(!maxFit) showStatus('exportStatus','Ingen gyldig modell får plass på byggeplaten.','err');
    };

    const cc = $('cadCanvas');
    cc.addEventListener('pointerdown', e => { if (runtime.cadViewMode !== '3d') return; runtime.isDragging3D = true; runtime.lastDragX = e.clientX; runtime.lastDragY = e.clientY; });
    window.addEventListener('pointermove', e => { if (!runtime.isDragging3D || runtime.cadViewMode !== '3d') return; runtime.cam.yaw += (e.clientX - runtime.lastDragX) * 0.01; runtime.cam.pitch = Math.max(-1.2, Math.min(1.4, runtime.cam.pitch + (e.clientY - runtime.lastDragY) * 0.01)); runtime.lastDragX = e.clientX; runtime.lastDragY = e.clientY; renderCadAll(); });
    window.addEventListener('pointerup', () => { runtime.isDragging3D = false; });
    cc.addEventListener('touchmove', e => {
      if (runtime.cadViewMode === '3d' && e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (runtime.lastPinchDist) { runtime.cam.zoom = Math.max(0.4, Math.min(3.0, runtime.cam.zoom * (dist / runtime.lastPinchDist))); renderCadAll(); }
        runtime.lastPinchDist = dist;
      }
    }, { passive: false });
    cc.addEventListener('touchend', () => { runtime.lastPinchDist = null; });
    cc.addEventListener('wheel', e => { if (runtime.cadViewMode !== '3d') return; e.preventDefault(); runtime.cam.zoom = Math.max(0.4, Math.min(3.0, runtime.cam.zoom * (e.deltaY > 0 ? 0.9 : 1.1))); renderCadAll(); }, { passive: false });

    $('btnDownload3mf').onclick = () => { const { plates } = checkedPack(); downloadBlob(build3mfBlobForPlaced(plates[runtime.state.plate.selectedPlateIdx] || []), designFilename('3mf','_plate'+(runtime.state.plate.selectedPlateIdx+1))); };
    $('btnShare3mf').onclick = () => { const { plates } = checkedPack(); shareOrDownload(build3mfBlobForPlaced(plates[runtime.state.plate.selectedPlateIdx] || []), designFilename('3mf','_plate'+(runtime.state.plate.selectedPlateIdx+1)), 'model/3mf', 'Kabelkort 3MF'); };
    $('btnShareZip').onclick = () => shareOrDownload(buildAllPlatesZip(), designFilename('zip','_alle_plater'), 'application/zip', 'Kabelkort alle plater (ZIP)');
    $('btnDownloadZip').onclick = () => downloadBlob(buildAllPlatesZip(), designFilename('zip','_alle_plater'));
    $('btnDownloadStl').onclick = () => downloadBlob(buildStlBlob(), designFilename('stl'));
    for(const id of ['btnDownload3mf','btnShare3mf','btnShareZip','btnDownloadZip','btnDownloadStl']) {
      const fn=$(id).onclick; $(id).onclick=()=>{try{const p=fn(); if(p?.catch) p.catch(e=>showStatus('exportStatus',e.message,'err'));}catch(e){showStatus('exportStatus',e.message,'err');}};
    }

    const bindPr = (id, key, isBool = false) => { $(id).addEventListener($(id).tagName === 'SELECT' ? 'change' : 'input', () => { runtime.state.printer[key] = isBool ? ($(id).value === '1') : clamp($(id).value,num($(id).min,0),num($(id).max,65535),num($(id).value,0)); if(key==='energy')$('printDarkness').value=[12000,35000,48000].includes(runtime.state.printer.energy)?String(runtime.state.printer.energy):'custom'; saveState(); if (key === 'threshold' || key==='widthPx') renderLabelCanvas(); }); };
    bindPr('printCopies', 'copies'); bindPr('btEnergy', 'energy'); bindPr('btChunkSize', 'chunkSize'); bindPr('btDelay', 'delayMs'); bindPr('btWidthPx', 'widthPx'); bindPr('btLsbFirst', 'lsbFirst', true); bindPr('btThreshold', 'threshold');
    bindPr('feedBefore', 'feedBefore'); bindPr('feedBetween', 'feedBetween'); bindPr('feedAfter', 'feedAfter');
    $('btnBtConnect').onclick = () => btConnect();
    $('btnBtConnectAll').onclick = () => btConnect(true);
    $('btnBtDisconnect').onclick = () => { if (runtime.btDevice && runtime.btDevice.gatt.connected) runtime.btDevice.gatt.disconnect(); };
    $('btnBtStop').onclick = () => { runtime.btAbort = true; logBt('Stoppknapp trykket.'); };
    $('btnPrintFromTab').onclick = () => $('btnQuickPrint').click();
    $('btnTestPattern').onclick = () => {
      const c = document.createElement('canvas'); c.width = printerWidth(); c.height = 100;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#000'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('CLK017 TEST OK', 20, 40); ctx.fillRect(20, 60, c.width - 40, 12);
      printCanvas(c, 1);
    };
    $('btnPrintCal').onclick = () => {
      const c = document.createElement('canvas'); c.width = printerWidth(); c.height = 256;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeRect((c.width - 156) / 2, 10, 156, 236);
      ctx.fillStyle = '#000'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('20 x 30 mm', c.width / 2, 125);
      printCanvas(c, 1);
    };
    $('btnApplyCal').onclick = () => { runtime.state.printer.calScaleX = Number(clamp(num($('calMeasuredX').value,20)/20,.5,2,1).toFixed(4)); runtime.state.printer.calScaleY = Number(clamp(num($('calMeasuredY').value,30)/30,.5,2,1).toFixed(4)); syncInputsFromState(); saveState(); renderLabelCanvas(); };
    $('btnResetCal').onclick = () => { runtime.state.printer.calScaleX = 1; runtime.state.printer.calScaleY = 1; $('calMeasuredX').value = 20; $('calMeasuredY').value = 30; syncInputsFromState(); saveState(); renderLabelCanvas(); };
    $('btnClearLog').onclick = () => { $('btLog').textContent = 'Klar.'; };

    $('btnSaveTpl').onclick = () => {
      const name = ($('tplName').value || '').trim(); if (!name) return alert('Skriv inn et malnavn.');
      renderLabelCanvas(); runtime.state.templates.push({ id: 'tpl_' + Date.now(), name, notes:$('tplNotes').value.slice(0,2000), category: ($('tplCat').value || 'Generell').trim(), created: Date.now(), prodQtyLabel: 2, prodQtyHolder: 2, prodPrint: true, prod3mf: true, design: safeClone(runtime.state.design), cad: safeClone(runtime.state.cad) });
      $('tplName').value = ''; $('tplNotes').value=''; saveState(); renderLibrary();
    };
    $('tplSearch').oninput = () => renderLibrary(); $('tplSort').onchange = () => renderLibrary();
    $('btnProd3mf').onclick = () => { runtime.state.plate.mode = 'mixed'; $('plateMode').value = 'mixed'; runtime.cadViewMode = 'plate'; saveState(); switchTab('cad'); };
    $('btnProdPrint').onclick = async () => {
      const items = runtime.state.templates.filter(t => t.prodPrint && num(t.prodQtyLabel, 0) > 0);
      if (!items.length) return alert('Ingen maler valgt for utskrift.');
      if(runtime.btBusy) return; runtime.btAbort=false;
      for (const it of items) {
        if (runtime.btAbort) break;
        const c = document.createElement('canvas');
        const m=renderLabelCanvas(c, it.design, false,it.cad||runtime.state.cad); if(m.overflow){setBtStatus('Innholdet får ikke plass: '+it.name,'err');break;}
        const ok = await printCanvas(c, num(it.prodQtyLabel, 1));
        if (!ok) break;
      }
    };

    $('btnExportJson').onclick = () => downloadBlob(new Blob([runtime.originalRaw||JSON.stringify(runtime.state, null, 2)], { type: 'application/json' }), 'kabelkort_backup_v4.json');
    $('btnImportJson').onclick = () => $('importFileInput').click();
    $('importFileInput').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try {
        if(file.size>10*1024*1024)throw Error("Backup over 10 MB støttes ikke.");
        if(runtime.readOnly)throw Error('Lokal lagring er sperret. Eksporter original backup og åpne riktig appversjon.');
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== 'object') throw new Error('Ugyldig JSON-fil.');
        if(!Array.isArray(parsed) && !Array.isArray(parsed.templates)) throw new Error('Filen mangler malbibliotek.');
        if(!confirm('Gjenopprette sikkerhetskopien? Nåværende innstillinger og maler erstattes.')) {e.target.value='';return;}
        const previous=captureState(runtime.state);await preserveLocal(runtime.state,'Før JSON-import');
        if(runtime.readOnly||!stateMatches(runtime.state,previous))throw Error('Data ble endret under backup. Prøv igjen.');
        runtime.state=normalizeState(Array.isArray(parsed)?{...defaultState(),templates:parsed}:parsed);
        runtime.undoStack=[];runtime.redoStack=[];resetHistoryBaseline();
        applyTheme(); syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); renderLibrary(); renderCatalog(); if(!saveState())throw Error('Gjenoppretting kunne ikke lagres. Original backup er beholdt.');
        void hydrateFonts(runtime.state.fontCatalog).then(()=>{renderLinesEditor();renderLabelCanvas();renderFonts();}).catch(e=>console.warn('Skriftlager:',e));
        showStatus('settingsStatus', 'Etikett- og ikonbackup gjenopprettet. Importer eventuell egen skriftpakke i Skrifter.', 'ok');
      } catch (err) { loadCustomRegistry(runtime.state.customIcons); showStatus('settingsStatus', 'Import feilet: ' + err.message, 'err'); }
      e.target.value = '';
    };
    $('btnFactoryReset').onclick = async () => {
      if(runtime.readOnly)return showStatus('settingsStatus','Lagring er sperret. Eksporter original backup.','err');
      if (confirm('Tilbakestille alle innstillinger og maler til standard?')) {
        try{const previous=captureState(runtime.state);await preserveLocal(runtime.state,'Før tilbakestilling');if(runtime.readOnly||!stateMatches(runtime.state,previous))throw Error('Data ble endret under backup. Prøv igjen.');}catch(e){return showStatus('settingsStatus','Kunne ikke sikre lokale data: '+e.message,'err');}
        loadCustomRegistry({}); runtime.state = defaultState(); runtime.undoStack=[]; runtime.redoStack=[]; resetHistoryBaseline(); saveState();
        applyTheme(); syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); renderLibrary(); renderCatalog();
        showStatus('settingsStatus', 'Tilbakestilt til standardverdier.', 'ok');
      }
    };
  }
