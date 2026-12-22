import {fillFontSelect} from '../fonts/ui.js';
// Kabelkort Designer v3.0 – design/editor
import { getMeta } from '../icons/catalog-ui.js';
import { $, clamp, num, safeClone } from '../config.js';
import { ICONS, fillIconSelect } from '../icons/registry.js';
import { pushUndo, runtime, saveState } from '../storage/state.js';
import { drawIconSync, renderLabelCanvas } from './renderer.js';

export function renderIconGrid() {
    const grid=$('iconGrid');grid.replaceChildren();
    const q=$('iconSearch').value.toLowerCase(), scope=$('iconScope').value||'all'; const fav=runtime.state.iconFavorites||[];
    Object.entries(ICONS).filter(([key,val])=>(scope==='all'||scope==='standard'&&!key.startsWith('custom_')||scope==='custom'&&key.startsWith('custom_')||scope==='favorite'&&fav.includes(key))&&(key==='none'||!q||(()=>{const m=getMeta(key);return [key,m.label,m.category,m.description,...m.aliases].join(' ').toLowerCase().includes(q);})())).forEach(([key,val])=>{
      const btn=document.createElement('button');btn.type='button';btn.className='icon-item'+(runtime.state.design.icon===key?' active':'');btn.setAttribute('aria-pressed',String(runtime.state.design.icon===key));
      const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,32,32);drawIconSync(ctx,key,2,2,28);
      const name=document.createElement('span');name.textContent=(fav.includes(key)?'★ ':'')+getMeta(key).label;btn.append(c,name);
      btn.onclick=()=>{if(runtime.state.design.icon===key)return;pushUndo();runtime.state.design.icon=key;renderIconGrid();renderLabelCanvas();saveState();};grid.append(btn);
    });$('iconSelectedName').textContent=getMeta(runtime.state.design.icon).label;$('btnFavoriteSelected').textContent=fav.includes(runtime.state.design.icon)?'★ Fjern favoritt':'☆ Legg til favoritt';$('btnFavoriteSelected').setAttribute('aria-pressed',String(fav.includes(runtime.state.design.icon)));$('btnFavoriteSelected').setAttribute('aria-label',fav.includes(runtime.state.design.icon)?'Fjern fra favoritter':'Legg til i favoritter');
  }

export function renderLinesEditor() {
    const list = $('linesList'); list.innerHTML = '';
    (runtime.state.design.lines || []).forEach((ln, idx) => {
      const outer = document.createElement('details');outer.className='line-item';primaryOpen(outer,idx);const summary=document.createElement('summary');const preview=document.createElement('span');preview.className='line-preview';const div = document.createElement('div');
      const title = ln.type === 'spacer' ? 'Opphold' : ln.type === 'divider' ? 'Skillelinje' : `Tekstlinje ${idx + 1}`;
      summary.textContent=title.toUpperCase();preview.textContent=ln.type==='text'?ln.text:ln.type==='divider'?'Skillelinje':(ln.height||0)+' px';summary.append(preview);outer.append(summary,div);
      outer.ontoggle=()=>{if(outer.open&&!bulk){openIdx=idx;for(const item of list.children)if(item!==outer)item.open=false;}else if(!outer.open&&openIdx===idx)openIdx=-1;};
      div.innerHTML = `<div class="line-hdr"><span>${title}</span><div class="row" style="gap:4px;"><button type="button" class="btn sec sm" data-act="up" aria-label="Flytt opp ${idx+1}">↑</button><button type="button" class="btn sec sm" data-act="dn" aria-label="Flytt ned ${idx+1}">↓</button><button type="button" class="btn sec sm" data-act="dup" aria-label="Dupliser linje ${idx+1}">⧉</button><button type="button" class="btn red sm" data-act="del" aria-label="Slett linje ${idx+1}">✕</button></div></div>`;
      div.querySelectorAll('button[data-act]').forEach(b => {
        b.onclick = () => {
          const act = b.dataset.act; if(act==='del'&&!confirm('Slette '+title.toLowerCase()+'?'))return; if(act==='up'&&idx===0||act==='dn'&&idx===runtime.state.design.lines.length-1)return; pushUndo();
          if (act === 'up' && idx > 0) [runtime.state.design.lines[idx - 1], runtime.state.design.lines[idx]] = [runtime.state.design.lines[idx], runtime.state.design.lines[idx - 1]];
          else if (act === 'dn' && idx < runtime.state.design.lines.length - 1) [runtime.state.design.lines[idx + 1], runtime.state.design.lines[idx]] = [runtime.state.design.lines[idx], runtime.state.design.lines[idx + 1]];
          else if (act === 'dup') runtime.state.design.lines.splice(idx + 1, 0, safeClone(ln));
          else if (act === 'del') runtime.state.design.lines.splice(idx, 1);
          renderLinesEditor(); renderLabelCanvas(); saveState();
        };
      });
      if (ln.type === 'spacer') {
        const inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.max = 80; inp.value = num(ln.height, 8);
        inp.onfocus = () => pushUndo();
        inp.oninput = () => { ln.height = clamp(inp.value,0,80,0); renderLabelCanvas(); saveState(); };
        const lbl = document.createElement('label'); lbl.textContent = 'Høyde (px)'; lbl.appendChild(inp); div.appendChild(lbl);
      } else if (ln.type === 'divider') {
        const g = document.createElement('div'); g.className = 'grid3';
        g.innerHTML = `<label>Tykkelse (px)<input type="number" min="1" max="10" value="${num(ln.thickness, 2)}"></label><label>Lengde (%)<input type="number" min="10" max="100" value="${num(ln.widthPct, 80)}"></label><label>Stil<select><option value="solid" ${ln.style==='solid'?'selected':''}>Hel</option><option value="dashed" ${ln.style==='dashed'?'selected':''}>Stiplet</option></select></label>`;
        const [thI, wpI, stS] = g.querySelectorAll('input,select');
        for(const el of [thI,wpI,stS])el.onfocus=pushUndo;
        thI.oninput = () => { ln.thickness = clamp(thI.value,1,10,1); renderLabelCanvas(); saveState(); };
        wpI.oninput = () => { ln.widthPct = clamp(wpI.value,10,100,80); renderLabelCanvas(); saveState(); };
        stS.onchange = () => { ln.style = stS.value; renderLabelCanvas(); saveState(); };
        div.appendChild(g);
      } else {
        const txt = document.createElement('input'); txt.type = 'text'; txt.maxLength=500; txt.value = ln.text || ''; txt.placeholder = 'Skriv tekst...';
        txt.onfocus = () => pushUndo();
        txt.oninput = () => { ln.text = txt.value; preview.textContent=ln.text; renderLabelCanvas(); saveState(); };
        div.appendChild(txt);
        const preset=document.createElement('select');preset.add(new Option('Velg tekststil …',''));for(const [v,l] of [['28|800','Hovedoverskrift'],['24|700','Undertittel'],['30|800','Stor fet'],['22|700','Fet'],['20|600','Normal tydelig'],['17|600','Liten tydelig']])preset.add(new Option(l,v));
        preset.onchange=()=>{if(!preset.value)return;pushUndo();const [sz,w]=preset.value.split('|');ln.size=Number(sz);ln.weight=w;renderLinesEditor();renderLabelCanvas();saveState();};
        const pl=document.createElement('label');pl.textContent='Tekststil';pl.append(preset);div.append(pl);
        const uppercase=document.createElement('button');uppercase.className='btn sec sm';uppercase.textContent='STORE BOKSTAVER';uppercase.onclick=()=>{pushUndo();ln.text=ln.text.toLocaleUpperCase('no');renderLinesEditor();renderLabelCanvas();saveState();};div.append(uppercase);
        const g = document.createElement('div'); g.className = 'grid3';
        g.innerHTML = `<label>Str. (px)<input type="number" min="8" max="64" value="${num(ln.size, 20)}"></label><label>Font<select><option value="sans" ${ln.font==='sans'?'selected':''}>Sans</option><option value="serif" ${ln.font==='serif'?'selected':''}>Serif</option><option value="mono" ${ln.font==='mono'?'selected':''}>Mono</option></select></label><label>Just./Vekt<select><option value="left|400" ${ln.align==='left'&&ln.weight==='400'?'selected':''}>Venstre normal</option><option value="left|700" ${ln.align==='left'&&ln.weight==='700'?'selected':''}>Venstre fet</option><option value="center|400" ${ln.align==='center'&&ln.weight==='400'?'selected':''}>Midt normal</option><option value="center|600" ${ln.align==='center'&&ln.weight==='600'?'selected':''}>Midt semi</option><option value="center|700" ${ln.align==='center'&&ln.weight==='700'?'selected':''}>Midt fet</option><option value="center|800" ${ln.align==='center'&&ln.weight==='800'?'selected':''}>Midt x-fet</option><option value="right|700" ${ln.align==='right'&&ln.weight==='700'?'selected':''}>Høyre fet</option></select></label>`;
        const [szI, fnS, awS] = g.querySelectorAll('input,select');
        fillFontSelect(fnS,ln.font,runtime.state.fontCatalog);
        awS.replaceChildren(); for(const [a,label] of [['left','Venstre'],['center','Midt'],['right','Høyre']])for(const [w,weight] of [['400','normal'],['600','semi'],['700','fet'],['800','x-fet']])awS.add(new Option(label+' '+weight,a+'|'+w));awS.value=(ln.align||'center')+'|'+(ln.weight||'600');
        for(const el of [szI,fnS,awS])el.onfocus=pushUndo;
        szI.oninput = () => { ln.size = clamp(szI.value,8,64,20); renderLabelCanvas(); saveState(); };
        fnS.onchange = () => { ln.font = fnS.value; renderLabelCanvas(); saveState(); };
        awS.onchange = () => { const [a, w] = awS.value.split('|'); ln.align = a; ln.weight = w; renderLabelCanvas(); saveState(); };
        div.appendChild(g);
        const controls=document.createElement('div');controls.className='grid3';
        const select=document.createElement('select');fillIconSelect(select,ln.icon||'none');for(const o of select.options)o.textContent=getMeta(o.value).label;select.onfocus=pushUndo;select.onchange=()=>{ln.icon=select.value;renderLabelCanvas();saveState();};
        const is=document.createElement('input');is.type='number';is.min=20;is.max=80;is.value=num(ln.iconSize,28);is.onfocus=pushUndo;is.oninput=()=>{ln.iconSize=clamp(is.value,20,80,28);renderLabelCanvas();saveState();};
        const align=document.createElement('select');for(const [v,l] of [['left','Venstre'],['center','Midt'],['right','Høyre']])align.add(new Option(l,v));align.value=ln.align||'center';align.onfocus=pushUndo;align.onchange=()=>{ln.align=align.value;renderLabelCanvas();saveState();};
        for(const [label,el] of [['Linjeikon',select],['Ikon (px)',is],['Justering',align]]){const l=document.createElement('label');l.textContent=label;l.append(el);controls.append(l);}
        div.append(controls);
        const format=document.createElement('div');format.className='grid3';
        const marker=document.createElement('select');for(const [v,l] of [['none','Ingen'],['bullet','• Punkt'],['number','1. Nummer'],['check','✓ Avkrysset'],['empty','□ Åpen']])marker.add(new Option(l,v));marker.value=ln.marker||'none';marker.onfocus=pushUndo;marker.onchange=()=>{ln.marker=marker.value;renderLabelCanvas();saveState();};
        const ml=document.createElement('label');ml.textContent='Liste / punkt';ml.append(marker);format.append(ml);
        for(const [key,label] of [['italic','Kursiv'],['underline','Understreket']]){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=!!ln[key];i.onchange=()=>{pushUndo();ln[key]=i.checked;renderLabelCanvas();saveState();};l.textContent=label;l.append(i);format.append(l);}div.append(format);
      }
      list.appendChild(outer);
    });
  }

let openIdx=-1,bulk=false;
function primaryOpen(outer,idx){outer.open=openIdx===idx||bulk;}
export function setLinesOpen(all){bulk=all;openIdx=-1;for(const el of $('linesList').children)el.open=all;}
export function toggleFavorite(key){if(key==='none'||!ICONS[key])return;const arr=runtime.state.iconFavorites||[];runtime.state.iconFavorites=arr.includes(key)?arr.filter(k=>k!==key):[...arr,key];saveState();renderIconGrid();}
