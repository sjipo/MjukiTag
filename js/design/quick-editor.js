// Preview interaction is optional; canvas rendering and export do not depend on it.
import {onLabelPreview,renderLabelCanvas} from './renderer.js';
import {fillFontSelect} from '../fonts/ui.js';
import {fillIconSelect} from '../icons/registry.js';
import {$,clamp} from '../config.js';
let api,selection=null,last=null;
function close(){selection=null;$('quickEditor').hidden=true;paintTargets();}
function paintTargets(){
 if(!last)return;
 const {m,design}=last,layer=$('labelTargets');layer.replaceChildren();
 for(const hit of m.hits){
  if(hit.h<=0||hit.w<=0)continue;
  const b=document.createElement('button');b.type='button';b.className='label-target';
  const ln=design.lines[hit.index],name=hit.kind==='icon'?'Hovedikon':ln?.type==='text'?'Tekst: '+ln.text:ln?.type==='divider'?'Skillelinje':'Opphold';
  b.setAttribute('aria-label','Rediger '+name);b.title='Rediger '+name;
  const x=Math.max(0,hit.x),y=Math.max(0,hit.y),w=Math.min(hit.w,m.widthPx-x),h=Math.min(hit.h,m.heightPx-y);
  if(w<=0||h<=0)continue;
  Object.assign(b.style,{left:100*x/m.widthPx+'%',top:100*y/m.heightPx+'%',width:100*w/m.widthPx+'%',height:100*h/m.heightPx+'%'});
  const active=selection?.kind===hit.kind&&selection.index===hit.index;
  b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));
  b.onclick=()=>open(hit,design);layer.append(b);
 }
}
function open(hit,d){
 if(api.readOnly())return;
 const ln=d.lines[hit.index];selection={kind:hit.kind,index:hit.index,design:d,ref:ln};
 $('quickEditor').hidden=false;
 $('quickEditTitle').textContent=hit.kind==='icon'?'HOVEDIKON':ln.type==='text'?'TEKSTLINJE '+(hit.index+1):ln.type==='divider'?'SKILLELINJE':'OPPHOLD';
 const fields=$('quickEditFields');fields.replaceChildren();
 const edit=(key,value)=>{if(api.readOnly()||api.state().design!==d||hit.kind==='line'&&d.lines[hit.index]!==ln)return;(hit.kind==='icon'?d:ln)[key]=value;renderLabelCanvas();api.save();};
 function field(label,key,kind,options){
  const l=document.createElement('label');l.textContent=label;const obj=hit.kind==='icon'?d:ln;
  const el=document.createElement(kind==='select'||kind==='font'||kind==='icon'?'select':'input');
  if(kind==='select'){for(const [v,n] of options)el.add(new Option(n,v));}
  else if(kind==='font')fillFontSelect(el,obj[key],api.state().fontCatalog);
  else if(kind==='icon')fillIconSelect(el,obj[key]||'none');
  else{el.type=kind;if(kind==='number'){el.min=options[0];el.max=options[1];}if(kind==='text')el.maxLength=500;}
  if(kind==='checkbox')el.checked=!!obj[key];else el.value=obj[key]??(kind==='icon'||key==='marker'?'none':key==='iconSize'?28:'');
  el.onfocus=api.undo;el.onblur=api.refresh;
  if(kind==='text'||kind==='number')el.oninput=()=>edit(key,kind==='number'?clamp(el.value,options[0],options[1],obj[key]||options[0]):el.value);
  else el.onchange=()=>{edit(key,kind==='checkbox'?el.checked:el.value);api.refresh();if(key==='icon'&&hit.kind==='icon'&&el.value==='none')close();};
  l.append(el);fields.append(l);return el;
 }
 if(hit.kind==='icon'){
  field('Ikon','icon','icon');field('Plassering','iconPos','select',[['top','Over'],['bottom','Under'],['left','Venstre'],['right','Høyre']]);field('Størrelse (px)','iconSize','number',[16,160]);field('Avstand (px)','iconGap','number',[0,60]);
 }else if(ln.type==='divider'){
  field('Tykkelse (px)','thickness','number',[1,10]);field('Lengde (%)','widthPct','number',[10,100]);field('Stil','style','select',[['solid','Hel'],['dashed','Stiplet']]);field('Avstand (px)','space','number',[0,40]);
 }else if(ln.type==='spacer'){field('Høyde (px)','height','number',[0,80]);}
 else{
  const input=field('Tekst','text','text');field('Skrift','font','font');field('Størrelse (px)','size','number',[8,64]);field('Vekt','weight','select',[['400','Normal'],['600','Halvfet'],['700','Fet'],['800','Ekstra fet']]);field('Justering','align','select',[['left','Venstre'],['center','Midt'],['right','Høyre']]);field('Liste','marker','select',[['none','Ingen'],['bullet','• Punkt'],['number','1. Nummer'],['check','✓ Avkrysset'],['empty','□ Åpen']]);field('Kursiv','italic','checkbox');field('Understreket','underline','checkbox');field('Linjeikon','icon','icon');field('Ikonstørrelse (px)','iconSize','number',[20,80]);input.focus();
 }
 paintTargets();$('quickEditor').scrollIntoView?.({block:'nearest'});
}
export function bindQuickEditor(deps){
 api=deps;$('btnCloseQuickEdit').onclick=()=>{close();api.refresh();};
 onLabelPreview((m,design)=>{
  last={m,design};
  if(selection&&(selection.design!==design||selection.kind==='line'&&design.lines[selection.index]!==selection.ref)){selection=null;$('quickEditor').hidden=true;}
  paintTargets();
 });
}
