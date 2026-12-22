// Kabelkort Designer v3.0 – storage/state
import { OLD_KEYS, STORAGE_KEY, clamp } from '../config.js';
import { showStatus } from '../ui.js';
import { ICONS, exportCustomRegistry, loadCustomRegistry, resolveIcon } from '../icons/registry.js';
import { preserveLocal } from './recovery.js';
import { normalizeCatalog } from '../icons/catalog.js';
import { normalizeFontCatalog, validFontId } from '../fonts/model.js';
import { normalizeMargins } from '../design/margins.js';

export function defaultState() {
    return {
      theme: 'light', schemaVersion: 6, fontCatalog: {records:{},favorites:[],hidden:[]}, iconCatalog: null, customIcons: {}, iconFolders:["Egne"], iconFavorites:[], changeHistory:[], exportHistory:[], aiPrompt: '', aiOriginalSnapshot: null,
      design: {
        widthMm: 48.0, margins: {mode:'auto', extra:0.7, top:3, bottom:3, left:3, right:3},
        icon: 'router', iconPos: 'top', iconSize: 56, iconGap: 8, lineGap: 6, padX: 14, padY: 14,
        borderStyle: 'none', borderWidth: 2, borderPad: 6, heightMode: 'auto', manualHeightMm: 30.5, showCutLines: true, previewBwRaster: false,
        lines: [
          { type: 'text', text: 'STRØMFORSYNING', size: 28, weight: '800', font: 'sans', align: 'center' },
          { type: 'divider', thickness: 2, widthPct: 80, style: 'solid', space: 6 },
          { type: 'text', text: 'GOOGLE CHROMECAST', size: 22, weight: '700', font: 'sans', align: 'center' },
          { type: 'text', text: '5 V · 1 A · 5 W · DC', size: 20, weight: '600', font: 'mono', align: 'center' },
          { type: 'spacer', height: 6 },
          { type: 'text', text: 'Modell: GL0402', size: 17, weight: '400', font: 'sans', align: 'center' }
        ]
      },
      cad: {
        autoSize: true, solidBack: true, labelX: 30.5, labelY: 48.0, bottomH: 0.8, slotH: 0.4, topH: 0.6,
        frameW: 2.5, lipW: 1.8, paperClear: 0.6, velcroW: 9.0, velcroClear: 1.5,
        loopCount: 2, loopPlacement: "ends", loopWall: 2.0, loopDepth: 4.0, density: 1.24
      },
      plate: { mode: 'single', qty: 4, gap: 5, margin: 5, brim: 0, bedX: 256, bedY: 256, nozzle: 0.4, selectedPlateIdx: 0 },
      printer: { widthPx: 384, energy: 35000, chunkSize: 20, delayMs: 18, lsbFirst: true, threshold: 140, copies: 1, feedBefore: 10, feedBetween: 40, feedAfter: 60, calScaleX: 1.0, calScaleY: 1.0 },
      templates: [
        {
          id: 'tpl_chromecast', name: 'Chromecast', category: 'Strøm', created: Date.now() - 4000,
          prodQtyLabel: 2, prodQtyHolder: 2, prodPrint: true, prod3mf: true,
          design: {
            widthMm: 48.0, icon: 'cast', iconPos: 'top', iconSize: 52, iconGap: 8, lineGap: 6, padX: 14, padY: 14,
            borderStyle: 'solid', borderWidth: 2, borderPad: 6, heightMode: 'auto', manualHeightMm: 30.5, showCutLines: true, previewBwRaster: true,
            lines: [
              { type: 'text', text: 'CHROMECAST', size: 28, weight: '800', font: 'sans', align: 'center' },
              { type: 'text', text: '5 V · 1 A · 5 W · DC', size: 20, weight: '600', font: 'mono', align: 'center' }
            ]
          },
          cad: null
        },
        {
          id: 'tpl_rpi', name: 'Raspberry Pi', category: 'Datamaskin', created: Date.now() - 3000,
          prodQtyLabel: 2, prodQtyHolder: 2, prodPrint: true, prod3mf: true,
          design: {
            widthMm: 48.0, icon: 'rpi', iconPos: 'top', iconSize: 52, iconGap: 8, lineGap: 6, padX: 14, padY: 14,
            borderStyle: 'none', borderWidth: 2, borderPad: 6, heightMode: 'auto', manualHeightMm: 30.5, showCutLines: true, previewBwRaster: true,
            lines: [
              { type: 'text', text: 'RASPBERRY PI', size: 26, weight: '800', font: 'sans', align: 'center' },
              { type: 'text', text: '5 V · 3 A · USB-C', size: 20, weight: '600', font: 'mono', align: 'center' }
            ]
          },
          cad: null
        }
      ]
    };
  }

let lastDesign = null;
export function resetHistoryBaseline(){lastDesign=JSON.stringify({design:runtime.state.design,cad:runtime.state.cad});refreshHistory();}
export function describeChange(before,after){
    if(!before||!after)return 'Design oppdatert';
    const a=before.design,b=after.design;
    if(a.icon!==b.icon){const label=k=>ICONS[k]?.label||k;return 'Hovedikon: '+label(a.icon)+' → '+label(b.icon);}
    if(JSON.stringify(a.lines)!==JSON.stringify(b.lines)){
      if(a.lines.length!==b.lines.length)return b.lines.length>a.lines.length?'Linje lagt til':'Linje fjernet';
      const i=a.lines.findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(b.lines[i]));
      if(i>=0){const old=a.lines[i], cur=b.lines[i]; if(old.icon!==cur.icon)return 'Linje '+(i+1)+': ikon '+(ICONS[old.icon]?.label||'Ingen')+' → '+(ICONS[cur.icon]?.label||'Ingen');if(old.text!==cur.text)return 'Linje '+(i+1)+': '+String(old.text||'').slice(0,45)+' → '+String(cur.text||'').slice(0,45);return 'Linje '+(i+1)+': formatering endret';}
    }
    if(JSON.stringify(a.margins)!==JSON.stringify(b.margins))return 'Sikkerhetsmarginer endret';
    const keys={iconSize:'Ikonstørrelse',iconPos:'Ikonplassering',widthMm:'Etikettbredde',heightMode:'Lengdemodus',manualHeightMm:'Etikettlengde',lineGap:'Linjeavstand',padX:'Sidemarg',padY:'Topp-/bunnmarg',borderStyle:'Ramme',previewBwRaster:'Visningsmodus',showCutLines:'Margvisning'};
    for(const k of Object.keys(a))if(JSON.stringify(a[k])!==JSON.stringify(b[k]))return (keys[k]||k)+': endret';
    return 'Holderinnstillinger endret';
}
export function refreshHistory(){
    const h=document.getElementById('historyStatus'),list=document.getElementById('historyList');
    if(h)h.textContent=runtime.state.changeHistory?.[0]?.text||'Ingen endringer ennå.';
    if(list)list.textContent=(runtime.state.changeHistory||[]).map(x=>x.time+' – '+x.text).join('\n')||'Ingen registrerte endringer.';
    const u=document.getElementById('btnUndo'),r=document.getElementById('btnRedo');if(u)u.disabled=!runtime.undoStack.length;if(r)r.disabled=!runtime.redoStack.length;
}
export function saveState() {
    if(runtime.readOnly){showStatus("globalErr","Lagring er sperret av databeskyttelse. Eksporter original backup og åpne appen på nytt.","err");return false;}
    const next=JSON.stringify({design:runtime.state.design,cad:runtime.state.cad});
    if(lastDesign&&next!==lastDesign){
      const msg=describeChange(JSON.parse(lastDesign),JSON.parse(next));
      const entry={text:msg,time:new Date().toLocaleTimeString('no-NO',{hour:'2-digit',minute:'2-digit'})};
      runtime.state.changeHistory=[entry,...(runtime.state.changeHistory||[])].slice(0,30);
    }
    lastDesign=next;refreshHistory();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(runtime.state)); return true; } catch (e) { showStatus('globalErr','Kunne ikke lagre lokalt. Eksporter JSON-backup: '+e.message,'err'); return false; }
  }

export async function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(OLD_KEYS[0]) || localStorage.getItem(OLD_KEYS[1]) || localStorage.getItem(OLD_KEYS[2]);
      if(raw) {
        runtime.originalRaw=raw;
        const parsed=JSON.parse(raw);
        if(Number(parsed.schemaVersion)>6){runtime.readOnly=true;runtime.originalRaw=raw;throw Error('Data er fra en nyere appversjon. Lokal lagring er sperret.');}
        if(Number(parsed.schemaVersion||1)<6&&!localStorage.getItem('mjukitag_pre_v340_backup')){
          try{await preserveLocal(parsed,'Før oppgradering til v3.4.0');localStorage.setItem('mjukitag_pre_v340_backup','1');}
          catch(e){runtime.readOnly=true;runtime.originalRaw=raw;showStatus('globalErr','Kunne ikke sikre den gamle versjonen. Eksporter original JSON-backup før du fortsetter. '+e.message,'err');}
        }
        runtime.state=normalizeState(parsed);if(!runtime.readOnly)runtime.originalRaw=null;return;
      }
      const old=localStorage.getItem(OLD_KEYS[3]) || localStorage.getItem('kabelkort_templates');
      if(old){runtime.originalRaw=old;const parsed=JSON.parse(old);try{await preserveLocal(parsed,'Før oppgradering fra V1');runtime.originalRaw=null;}catch(e){runtime.readOnly=true;showStatus('globalErr','Kunne ikke sikre gammel V1-backup. Eksporter original først.','err');}runtime.state=normalizeState({...defaultState(),templates:parsed});}else runtime.state=normalizeState(runtime.state);
    } catch(e) { runtime.readOnly=true;runtime.state=defaultState(); showStatus('globalErr','Kunne ikke lese lagrede data. Original lagring er ikke slettet. '+e.message,'err'); }
  }

export function normalizeDesign(d) {
    d=d && typeof d==='object'?d:{}; const base = defaultState().design, x = {...base,...d};
    x.icon = resolveIcon(x.icon) || 'none';
    x.margins=normalizeMargins(x.margins);

    x.widthMm = clamp(d.widthMm ?? d.labelWidthMm,15,100,48);
    x.lines = (Array.isArray(x.lines) ? x.lines : base.lines).filter(l => l && typeof l==='object').slice(0,100).map(l => ({
      type: ['spacer','divider'].includes(l.type) ? l.type : 'text',
      text: String(l.text ?? '').slice(0,500), icon:resolveIcon(l.icon)||'none', iconSize:clamp(l.iconSize,20,80,28), size:clamp(l.size,8,64,20),
      weight:['400','600','700','800'].includes(String(l.weight))?String(l.weight):'600',
      font:validFontId(l.font)?l.font:'sans', italic:!!l.italic, underline:!!l.underline, marker:['bullet','number','check','empty'].includes(l.marker)?l.marker:'none', align:['left','center','right'].includes(l.align)?l.align:'center',
      height:clamp(l.height,0,80,8), thickness:clamp(l.thickness,1,10,2),widthPct:clamp(l.widthPct,10,100,80),space:clamp(l.space,0,40,4),style:l.style==='dashed'?'dashed':'solid'
    }));
    for(const [k,lo,hi] of [['iconSize',16,160],['iconGap',0,60],['lineGap',0,40],['padX',0,60],['padY',0,60],['borderWidth',1,10],['borderPad',0,30],['manualHeightMm',6,150]]) x[k]=clamp(x[k],lo,hi,base[k]);
    for(const [k,opts] of [['iconPos',['top','bottom','left','right']],['borderStyle',['none','solid','dashed','double']],['heightMode',['auto','manual']]]) if(!opts.includes(x[k])) x[k]=base[k];
    return x;
  }

export function normalizeState(raw) {
    if(Number(raw?.schemaVersion)>6)throw Error('Denne sikkerhetskopien krever en nyere appversjon.');
    raw=raw&&typeof raw==='object'?raw:{}; const d = defaultState(); loadCustomRegistry(raw.customIcons); const x = {schemaVersion:6, fontCatalog:normalizeFontCatalog(raw.fontCatalog), customIcons:exportCustomRegistry(), aiPrompt:String(raw.aiPrompt||'').slice(0,20000), aiOriginalSnapshot:raw.aiOriginalSnapshot?normalizeDesign(raw.aiOriginalSnapshot):null, theme:raw.theme==='dark'?'dark':'light',design:normalizeDesign(raw.design||{}),cad:{...d.cad,...raw.cad},plate:{...d.plate,...raw.plate},printer:{...d.printer,...raw.printer},templates:[]};
    x.iconCatalog=normalizeCatalog(raw.iconCatalog,ICONS);
    x.iconFolders=[...new Set(['Egne',...(Array.isArray(raw.iconFolders)?raw.iconFolders:[]).filter(v=>typeof v==='string').map(v=>v.slice(0,80)),...Object.values(x.customIcons).map(v=>v.category)])].slice(0,200);
    x.iconFavorites=[...new Set((Array.isArray(raw.iconFavorites)?raw.iconFavorites:[]).filter(k=>typeof k==='string'&&Object.hasOwn(ICONS,k)))].slice(0,250);
    x.changeHistory=(Array.isArray(raw.changeHistory)?raw.changeHistory:[]).filter(v=>v&&typeof v.text==='string').slice(0,30).map(v=>({text:v.text.slice(0,200),time:String(v.time||'').slice(0,30)}));
    x.exportHistory=(Array.isArray(raw.exportHistory)?raw.exportHistory:[]).filter(v=>v&&typeof v.name==='string').slice(0,30).map(v=>({name:v.name.slice(0,180),time:String(v.time||'').slice(0,60),size:Number(v.size)||0}));
    const ranges={cad:{labelX:[1,512],labelY:[1,512],bottomH:[0.4,5],slotH:[0.2,2],topH:[0.2,3],frameW:[1.2,10],lipW:[0.8,6],paperClear:[0,3],velcroW:[1,100],velcroClear:[0,10],loopCount:[0,4],loopWall:[1.2,6],loopDepth:[2,15],density:[0.8,2.5]},plate:{qty:[1,200],gap:[0,30],margin:[0,30],brim:[0,15],bedX:[100,500],bedY:[100,500],nozzle:[0.2,1],selectedPlateIdx:[0,199]},printer:{widthPx:[192,576],energy:[1000,65535],chunkSize:[20,180],delayMs:[5,100],threshold:[50,230],copies:[1,20],feedBefore:[0,200],feedBetween:[0,200],feedAfter:[0,200],calScaleX:[0.5,2],calScaleY:[0.5,2]}};
    for(const [group, fields] of Object.entries(ranges)) for(const [k,[lo,hi]] of Object.entries(fields)) x[group][k]=clamp(x[group][k],lo,hi,d[group][k]);
    if(!['single','multi_same','mixed'].includes(x.plate.mode)) x.plate.mode='single';
    x.cad.solidBack=x.cad.solidBack!==false;
    const loopPlacement=v=>["ends","sides","top","bottom"].includes(v)?v:"ends";
    x.cad.loopPlacement=loopPlacement(x.cad.loopPlacement);
    x.printer.widthPx=Math.round(x.printer.widthPx/8)*8;
    const list=Array.isArray(raw.templates)?raw.templates:d.templates;
    x.templates=list.filter(t=>t&&typeof t.name==='string').map((t,i)=>({...t,id:String(t.id||'import_'+i),name:t.name.slice(0,150),category:String(t.category||'').slice(0,150),notes:String(t.notes||'').slice(0,2000),design:normalizeDesign(t.design||t),cad:t.cad?Object.fromEntries(Object.entries(d.cad).map(([k,v])=>[k,k==='autoSize'?!!t.cad[k]:k==='solidBack'?t.cad[k]!==false:k==='loopPlacement'?loopPlacement(t.cad[k]):clamp(t.cad[k],...ranges.cad[k],v)])):null,prodQtyLabel:Math.round(clamp(t.prodQtyLabel,0,50,1)),prodQtyHolder:Math.round(clamp(t.prodQtyHolder,0,50,1))}));
    return x;
  }

export function pushUndo() {
    const snap = JSON.stringify({ design: runtime.state.design, cad: runtime.state.cad });
    if (runtime.undoStack.length && runtime.undoStack[runtime.undoStack.length - 1] === snap) return;
    runtime.undoStack.push(snap);
    if (runtime.undoStack.length > 50) runtime.undoStack.shift();
    runtime.redoStack = [];
  }

export const runtime = {state:defaultState(), undoStack:[],redoStack:[],cadViewMode:"2d",cam:{yaw:-.65,pitch:.55,zoom:1},isDragging3D:false,lastDragX:0,lastDragY:0,lastPinchDist:null,btDevice:null,btServer:null,btWriteChar:null,btBusy:false,btAbort:false,btConnecting:false};
