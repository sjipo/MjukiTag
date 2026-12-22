// Kabelkort Designer v3.0 – library/templates
import { $, num, safeClone } from '../config.js';
import { pushUndo, runtime, saveState } from '../storage/state.js';
import { ICONS } from '../icons/registry.js';
import { designWidth, measureLabel } from '../design/layout.js';
import { escapeXml } from '../export/zip.js';
import { showStatus, switchTab, syncInputsFromState } from '../ui.js';
import { renderIconGrid, renderLinesEditor } from '../design/editor.js';
import { renderLabelCanvas } from '../design/renderer.js';
import { printCanvas, printerWidth } from '../printer/bluetooth.js';
import { packPlates } from '../cad/packing.js';
import { downloadBlob, safeFilename } from '../export/share.js';
import { build3mfBlobForPlaced } from '../export/models.js';

export function renderLibrary() {
    const q = ($('tplSearch').value || '').toLowerCase(), sort = $('tplSort').value;
    let list = runtime.state.templates.filter(t => [t.name,t.category,t.notes,...t.design.lines.map(l=>l.text),ICONS[t.design.icon]?.label].join(' ').toLowerCase().includes(q));
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'cat') list.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
    else list.sort((a, b) => (b.created || 0) - (a.created || 0));
    const el = $('tplList'); el.innerHTML = '';
    list.forEach(t => {
      const m = measureLabel(t.design, designWidth(t.design),t.cad||runtime.state.cad), d = document.createElement('div'); d.className = 'tpl-item';
      d.innerHTML = `<div class="row" style="justify-content:space-between;"><b>${escapeXml(t.name)} <span class="badge">${escapeXml(t.category || 'Generell')}</span></b><span class="sub">${m.widthMm.toFixed(1)} × ${m.heightMm.toFixed(1)} mm</span></div><div class="row"><button class="btn sm" data-a="load">Åpne</button><button class="btn sec sm" data-a="print">Skriv ut</button><button class="btn sec sm" data-a="3mf">3MF</button><button class="btn sec sm" data-a="update">Oppdater fra design</button><button class="btn sec sm" data-a="dup">Dupliser</button><button class="btn red sm" data-a="del">Slett</button></div>`;
      d.querySelector('[data-a="load"]').onclick = () => {
        pushUndo(); runtime.state.design = safeClone(t.design); if (t.cad) runtime.state.cad = safeClone(t.cad);
        $('tplName').value=t.name;$('tplCat').value=t.category||'';$('tplNotes').value=t.notes||'';syncInputsFromState(); renderIconGrid(); renderLinesEditor(); renderLabelCanvas(); saveState(); switchTab('design');
      };
      d.querySelector('[data-a="print"]').onclick=async()=>{const c=document.createElement('canvas');const m=renderLabelCanvas(c,t.design,false,t.cad||runtime.state.cad);if(m.overflow||c.width>printerWidth())return showStatus('libraryStatus','Etiketten får ikke plass. Åpne og tilpass designet.','err');showStatus('libraryStatus','Sender etikett til skriver …');const ok=await printCanvas(c,Math.max(1,t.prodQtyLabel||1));showStatus('libraryStatus',ok?'Data sendt.':'Utskrift avbrutt eller feilet. Se Skriver. ',ok?'ok':'err');};
      d.querySelector('[data-a="3mf"]').onclick=()=>{try{const c=t.cad?safeClone(t.cad):safeClone(runtime.state.cad);if(!t.cad){c.labelX=m.heightMm;c.labelY=m.widthMm;}const p=packPlates([{name:t.name,cad:c,qty:1}]);if(p.errors.length||!p.plates.length)throw Error(p.errors.join(' / ')||'Holderen får ikke plass.');downloadBlob(build3mfBlobForPlaced(p.plates[0]),safeFilename(t.name)+'.3mf');}catch(e){showStatus('libraryStatus',e.message,'err');}};
      d.querySelector('[data-a="update"]').onclick=()=>{if(!confirm('Erstatte design og holder i '+t.name+' med gjeldende design?'))return;renderLabelCanvas();t.design=safeClone(runtime.state.design);t.cad=safeClone(runtime.state.cad);t.updated=Date.now();saveState();renderLibrary();};
      if(t.cad&&(Math.abs(m.heightMm-t.cad.labelX)>.5||Math.abs(m.widthMm-t.cad.labelY)>.5)){const note=document.createElement('div');note.className='status warn';note.textContent='Lagret holder og nåværende etikettmål avviker. Åpne malen og kontroller passform før utskrift.';d.append(note);}if(t.notes){const note=document.createElement('div');note.className='sub';note.textContent=t.notes;d.append(note);}
      d.querySelector('[data-a="dup"]').onclick = () => { runtime.state.templates.push({ ...safeClone(t), id: 'tpl_' + Date.now(), name: t.name + ' (kopi)', created: Date.now() }); saveState(); renderLibrary(); };
      d.querySelector('[data-a="del"]').onclick = () => { if (confirm(`Slette malen "${t.name}"?`)) { runtime.state.templates = runtime.state.templates.filter(x => x.id !== t.id); saveState(); renderLibrary(); } };
      el.appendChild(d);
    });
    const tb = $('prodTableBody'); tb.innerHTML = '';
    runtime.state.templates.forEach(t => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeXml(t.name)}</td><td><input type="number" min="0" max="50" value="${num(t.prodQtyLabel, 1)}" style="width:52px;padding:4px;"></td><td><input type="number" min="0" max="50" value="${num(t.prodQtyHolder, 1)}" style="width:52px;padding:4px;"></td><td><input type="checkbox" ${t.prodPrint ? 'checked' : ''}></td><td><input type="checkbox" ${t.prod3mf ? 'checked' : ''}></td>`;
      const [ql, qh, cp, ch] = tr.querySelectorAll('input');
      ql.oninput = () => { t.prodQtyLabel = num(ql.value, 0); saveState(); renderProdTotals(); };
      qh.oninput = () => { t.prodQtyHolder = num(qh.value, 0); saveState(); renderProdTotals(); };
      cp.onchange = () => { t.prodPrint = cp.checked; saveState(); renderProdTotals(); };
      ch.onchange = () => { t.prod3mf = ch.checked; saveState(); renderProdTotals(); };
      tb.appendChild(tr);
    });
    renderProdTotals();
  }

export function renderProdTotals() {
    let totL = 0, totH = 0;
    runtime.state.templates.forEach(t => { if (t.prodPrint) totL += num(t.prodQtyLabel, 0); if (t.prod3mf) totH += num(t.prodQtyHolder, 0); });
    $('prodTotals').textContent = `Totalt valgt: ${totL} etiketter | ${totH} 3D-holdere`;
  }
