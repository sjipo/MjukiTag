// File sharing and recent export history; no fake MIME types.
import { showStatus } from '../ui.js';
import { runtime, saveState } from '../storage/state.js';
import { $ } from '../config.js';
export function safeFilename(text){return String(text||'Kabelkort').normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1F]/g,'_').replace(/\s+/g,'_').replace(/^[. _]+|[. _]+$/g,'').slice(0,80)||'Kabelkort';}
export function designFilename(ext,suffix=''){
  const lines=runtime.state.design.lines||[],model=lines.find(l=>/^modell\s*:/i.test(l.text||'')),title=model?model.text.replace(/^modell\s*:\s*/i,''):lines.filter(l=>l.type==='text').slice(0,2).map(l=>l.text).join('_');
  return safeFilename(title)+suffix+'.'+ext;
}
const recent=new Map();
function remember(blob,name){
  recent.delete(name);recent.set(name,blob);while(recent.size>8)recent.delete(recent.keys().next().value);
  runtime.state.exportHistory=[{name,time:new Date().toLocaleString('no-NO'),size:blob.size},...(runtime.state.exportHistory||[]).filter(x=>x.name!==name)].slice(0,30);saveState();renderExportHistory();
}
export function renderExportHistory(){
  const el=$('exportHistory');if(!el)return;el.replaceChildren();
  for(const item of runtime.state.exportHistory||[]){
    const row=document.createElement('div');row.className='tpl-item';
    const name=document.createElement('strong');name.textContent=item.name;const info=document.createElement('span');info.className='sub';info.textContent=item.time+' · '+Math.round(item.size/1024)+' kB';row.append(name,info);
    if(recent.has(item.name)){const b=document.createElement('button');b.className='btn sec sm';b.textContent='Last ned igjen';b.onclick=()=>downloadBlob(recent.get(item.name),item.name);row.append(b);}
    else{const tip=document.createElement('span');tip.className='sub';tip.textContent='Se Nedlastinger. Filinnhold lagres ikke mellom økter.';row.append(tip);}
    el.append(row);
  }
  if(!el.children.length)el.textContent='Ingen eksporter ennå.';
}
export function downloadBlob(blob, filename) {
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},30000);
  if(/\.(3mf|stl|zip|png)$/i.test(filename)){remember(blob,filename);showStatus('exportStatus','Nedlasting startet: '+filename+'\nSe Nedlastinger i Chrome eller Files. Hold inne filen → Del.','ok');}
}
export async function shareOrDownload(blob, filename, mime, title) {
  const file=new File([blob],filename,{type:mime});
  try{
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({title,files:[file]});remember(blob,filename);showStatus('exportStatus','Overført til Androids delingsmeny: '+filename,'ok');return;
    }
  }catch(e){if(e.name==='AbortError')return;}
  downloadBlob(blob,filename);
  showStatus('exportStatus','Chrome tillot ikke direkte deling. Nedlasting startet: '+filename+'\nÅpne Nedlastinger → hold inne filen → Del → Signal/Gmail.','warn');
}
