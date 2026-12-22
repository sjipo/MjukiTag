import { captureState,stateMatches } from '../storage/state-guard.js';
// Kabelkort Designer v3.0 – ai/controller
import { $, safeClone } from '../config.js';
import { pushUndo, runtime, saveState } from '../storage/state.js';
import { AI_BASE_PROMPT, buildPrompt, buildIconList } from './prompt.js';
import { renderLabelCanvas,applyBwThreshold } from '../design/renderer.js';
import { renderIconGrid, renderLinesEditor } from '../design/editor.js';
import { normalizeMargins, syncMarginInputs } from '../design/margins.js';
import { fitDesign } from '../design/layout.js';
import { showStatus, switchTab, syncInputsFromState } from '../ui.js';
import { parseLabelText } from './parser.js';
import { ICONS, exportCustomRegistry, loadCustomRegistry } from '../icons/registry.js';
import { rasterizeIcon, renderCustomIcons } from '../icons/custom.js';
import { preserveLocal } from '../storage/recovery.js';
import { paintBitmap,validIconBits } from '../icons/bitmap.js';
import { bindCatalog,catalog,renderCatalog,getMeta,invalidateIconReview } from '../icons/catalog-ui.js';
import { exactDuplicate,similarBitmap } from '../icons/catalog.js';
import { downloadBlob } from '../export/share.js';

export function refreshAI(){
    $('aiPromptEdit').value=runtime.state.aiPrompt||AI_BASE_PROMPT;
    $('aiPromptFull').value=buildPrompt();
    $('aiIconCount').textContent=Object.keys(ICONS).length+' tilgjengelige ID-er, inkludert '+Object.keys(exportCustomRegistry()).length+' egne ikoner.';
    renderLabelCanvas($('aiCanvas'),runtime.state.design,true);
  }

export function bindNewFeatures(){
    bindCatalog();
    $('iconSearch').oninput=renderIconGrid;
    for(const key of ['mode','extra','top','bottom','left','right']){
      const el=$(key==='mode'?'marginMode':'margin_'+key);el.onchange=()=>{pushUndo();runtime.state.design.margins=normalizeMargins({...runtime.state.design.margins,[key]:key==='mode'?el.value:Number(el.value)});syncMarginInputs();renderLabelCanvas();saveState();};
    }
    $('btnFitLabel').onclick=()=>{pushUndo();runtime.state.design=fitDesign(runtime.state.design,runtime.state.cad);syncInputsFromState();renderLinesEditor();renderLabelCanvas();saveState();};
    $('btnShowPrompt').onclick=()=>{$('promptDetails').open=true;refreshAI();};
    $('btnCopyPrompt').onclick=async()=>{const prompt=buildPrompt();try{await navigator.clipboard.writeText(prompt);showStatus('aiStatus','Prompt kopiert.','ok');}catch{ $('promptDetails').open=true;$('aiPromptFull').value=prompt;$('aiPromptFull').select();showStatus('aiStatus','Velg Kopier i tekstfeltet.','warn');}};
    $('btnCopyIconList').onclick=async()=>{const list=buildIconList();try{await navigator.clipboard.writeText(list);showStatus('aiStatus','Oppdatert ikonliste kopiert. Lim den inn i den pågående AI-samtalen.','ok');}catch{$('promptDetails').open=true;$('aiPromptFull').value=list;$('aiPromptFull').select();showStatus('aiStatus','Velg Kopier i tekstfeltet.','warn');}};
    $('btnIconSheet').onclick=()=>{
      const entries=Object.entries(exportCustomRegistry());
      if(!entries.length)return showStatus('aiStatus','Ingen egne ikoner å vise.','warn');
      const cols=4,w=200,h=118,c=document.createElement('canvas');c.width=cols*w;c.height=Math.ceil(entries.length/cols)*h;
      const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';
      entries.forEach(([key,icon],i)=>{const x=(i%cols)*w,y=Math.floor(i/cols)*h;
        ctx.strokeStyle='#ddd';ctx.strokeRect(x+.5,y+.5,w-1,h-1);paintBitmap(ctx,icon,x+(w-56)/2,y+5,56);
        ctx.fillStyle='#111';ctx.font='bold 12px sans-serif';ctx.fillText(icon.label.slice(0,28),x+w/2,y+76,w-8);
        ctx.font='10px monospace';const chunks=key.match(/.{1,30}/g)||[];chunks.slice(0,3).forEach((t,j)=>ctx.fillText(t,x+w/2,y+88+j*10,w-8));
      });
      c.toBlob(b=>{if(b)downloadBlob(b,'kabelkort_mine_ikoner.png');else showStatus('aiStatus','Kunne ikke lage ikonoversikten.','err');},'image/png');
    };
    $('btnSavePrompt').onclick=()=>{runtime.state.aiPrompt=$('aiPromptEdit').value.slice(0,20000);saveState();refreshAI();showStatus('aiStatus','Prompt lagret.','ok');};
    $('btnResetPrompt').onclick=()=>{runtime.state.aiPrompt='';saveState();refreshAI();};
    $('btnPasteAI').onclick=async()=>{try{$('aiInput').value=await navigator.clipboard.readText();}catch{ $('aiInput').focus();showStatus('aiStatus','Hold inne i tekstfeltet og velg Lim inn.','warn');}};
    $('btnImportAI').onclick=()=>{try{const r=parseLabelText($('aiInput').value,runtime.state.design);pushUndo();runtime.state.design=fitDesign(r.design,runtime.state.cad,false);runtime.state.aiOriginalSnapshot=safeClone(runtime.state.design);syncInputsFromState();renderIconGrid();renderLinesEditor();renderLabelCanvas();refreshAI();saveState();showStatus('aiStatus',r.warnings.length?r.warnings.join('\n'):'Etikett importert. Kontroller forhåndsvisningen.',r.warnings.length?'warn':'ok');}catch(e){showStatus('aiStatus',e.message,'err');}};
    $('btnRestoreAI').onclick=()=>{if(!runtime.state.aiOriginalSnapshot)return showStatus('aiStatus','Ingen importert etikett å gjenopprette.','warn');pushUndo();runtime.state.design=safeClone(runtime.state.aiOriginalSnapshot);syncInputsFromState();renderIconGrid();renderLinesEditor();renderLabelCanvas();refreshAI();saveState();};
    $('btnAIEdit').onclick=()=>switchTab('design');
    $('btnAIPrint').onclick=()=>{switchTab('design');$('btnQuickPrint').click();};
    $('btnAI3D').onclick=()=>switchTab('cad');
    $('btnAISave').onclick=()=>{$('btnSaveTplQuick').click();};
    let selectedFile=null,previewBits=null,previewToken=0,replacing=null;
    const clearPreview=()=>{for(const id of ['iconOriginalPreview','iconImportPreview','iconPrintPreview']){const c=$(id);c.getContext('2d').clearRect(0,0,c.width,c.height);}};
    const resetImport=()=>{
      previewToken++;selectedFile=null;previewBits=null;replacing=null;$('btnCustomIcon').disabled=true;$('btnCancelReplace').hidden=true;$('btnCustomIcon').textContent='Lagre ikon';$('iconImportHeading').textContent='Legg til eget ikon';
      for(const id of ['iconFile','iconGallery','iconCamera','customIconName','customIconAliases'])$(id).value='';
      $('iconFileName').textContent='Ingen fil valgt';$('customIconName').setAttribute('aria-invalid','false');clearPreview();
    };
    $('btnCancelReplace').onclick=resetImport;
    window.addEventListener('kabelkort:replace-icon',e=>{
      const key=e.detail,ic=ICONS[key];if(!key?.startsWith('custom_')||!ic)return;
      resetImport();replacing=key;$('customIconName').value=getMeta(key).label;$('customIconCategory').value=getMeta(key).category;$('customIconAliases').value=getMeta(key).aliases.join(', ');
      $('iconImportHeading').textContent='Bytt bilde – '+ic.label;$('btnCustomIcon').textContent='Lagre nytt bilde';$('btnCancelReplace').hidden=false;
      $('iconImportHeading').scrollIntoView?.({block:'center',behavior:'smooth'});
      showStatus('iconStatus','Velg originalbildet. ID-en beholdes, slik at eksisterende maler fortsatt finner ikonet.');
    });
    const preview=async(file,rename=false)=>{
      if(!file)return;
      selectedFile=file;previewBits=null;const token=++previewToken;$('btnCustomIcon').disabled=true;
      $('iconFileName').textContent=file.name||'Bilde fra utklippstavle';
      if(rename&&!replacing){$('customIconName').value=(file.name||'Nytt ikon').replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').slice(0,80);$('customIconName').setAttribute('aria-invalid','false');}
      try{
        const data=await rasterizeIcon(file,{threshold:Number($('iconContrast').value)||160,invert:$('iconInvert').checked,crop:$('iconCrop').checked});
        if(token!==previewToken)return;previewBits={bits:data.bits,resolution:data.resolution};
        const original=$('iconOriginalPreview'),oc=original.getContext('2d');oc.clearRect(0,0,original.width,original.height);oc.drawImage(data.sourceCanvas,0,0,original.width,original.height);
        const c=$('iconImportPreview'),ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);paintBitmap(ctx,previewBits,0,0,c.width);
        const p=$('iconPrintPreview'),size=Math.max(16,Math.min(160,Math.round(runtime.state.design.iconSize||56)));p.width=p.height=size;
        const pc=p.getContext('2d');pc.fillStyle='#fff';pc.fillRect(0,0,size,size);paintBitmap(pc,previewBits,0,0,size);applyBwThreshold(pc,size,size,Number(runtime.state.printer.threshold)||140);
        $('iconPrintSize').textContent=size+' × '+size+' px (valgt hovedikonstørrelse)';
        $('btnCustomIcon').disabled=false;showStatus('iconStatus','Kontroller original, 256 px ikon og utskriftsraster før lagring.','ok');
      }catch(e){if(token===previewToken){clearPreview();showStatus('iconStatus',e.message,'err');}}
    };
    for(const id of ['iconFile','iconGallery','iconCamera'])$(id).onchange=e=>preview(e.target.files[0],true);
    $('btnIconGallery').onclick=()=>$('iconGallery').click();$('btnIconCamera').onclick=()=>$('iconCamera').click();
    $('btnIconPaste').onclick=async()=>{try{const items=await navigator.clipboard.read();for(const item of items){const type=item.types.find(t=>t==='image/png'||t==='image/jpeg'||t==='image/webp');if(type){const blob=await item.getType(type);return preview(new File([blob],'Kopiert ikon.'+type.split('/')[1],{type}),true);}}throw Error('Ingen støttet bildefil på utklippstavlen.');}catch(e){showStatus('iconStatus','Kunne ikke lime inn bilde. Velg fil i stedet. '+e.message,'warn');}};
    for(const id of ['iconContrast','iconInvert','iconCrop'])$(id).onchange=()=>preview(selectedFile);
    $('standardSearch').oninput=renderCustomIcons;$('customFolderFilter').onchange=renderCustomIcons;
    $('btnAddIconFolder').onclick=()=>{const name=$('newIconFolder').value.trim().slice(0,80);if(!name)return showStatus('iconStatus','Skriv mappenavn.','warn');runtime.state.iconFolders=[...new Set([...(runtime.state.iconFolders||[]),name])];$('newIconFolder').value='';saveState();renderCustomIcons();$('customFolderFilter').value=name;$('customIconCategory').value=name;renderCustomIcons();};
    $('btnDeleteIconFolder').onclick=()=>{const name=$('customFolderFilter').value;if(!name||name==='Egne')return showStatus('iconStatus','Velg en egendefinert mappe.','warn');if(Object.keys(exportCustomRegistry()).some(k=>getMeta(k).category===name))return showStatus('iconStatus','Mappen er ikke tom. Flytt eller slett ikonene først.','warn');if(confirm('Slette mappen '+name+'?')){runtime.state.iconFolders=runtime.state.iconFolders.filter(f=>f!==name);$('customFolderFilter').value='';saveState();renderCustomIcons();}};
    $('btnCustomIcon').onclick=async()=>{try{
      if(runtime.readOnly)throw Error('Lokal lagring er sperret.');
      const name=$('customIconName').value.trim();
      if(!previewBits)throw Error('Velg et bilde og vent på forhåndsvisningen.');
      if(!name){$('customIconName').setAttribute('aria-invalid','true');$('customIconName').focus();throw Error('Skriv et ikonnavn.');}
      if(!replacing&&Object.keys(exportCustomRegistry()).length>=150)throw Error('Maks 150 egne ikoner.');
      if(replacing&&!ICONS[replacing])throw Error('Ikonet finnes ikke lenger.');
      const key=replacing||'custom_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
      const wasReplacement=!!replacing,previous=ICONS[key];
      const duplicate=exactDuplicate(previewBits,ICONS,key);if(duplicate)throw Error('Identisk ikon finnes allerede: '+ICONS[duplicate].label+' ('+duplicate+'). Bruk eksisterende ikon.');
      const similar=similarBitmap(previewBits,ICONS,key);if(similar.length&&!confirm('Lignende ikon finnes: '+similar.map(x=>ICONS[x.id].label).join(', ')+'. Lagre likevel?'))return;
      const oldCatalog=safeClone(catalog());
      if(wasReplacement){
        if(!confirm('Erstatte ikonbildet? Alle maler med denne ID-en får det nye bildet.'))return;
        const before=captureState(runtime.state),token=previewToken;await preserveLocal(runtime.state,'Før bytte av ikonbilde');
        if(runtime.readOnly||!stateMatches(runtime.state,before)||token!==previewToken)throw Error('Data eller ikonvalg ble endret under backup. Prøv igjen.');
      }
      ICONS[key]={label:name.slice(0,80),category:($('customIconCategory').value.trim()||'Egne').slice(0,80),...previewBits,aliases:$('customIconAliases').value.split(',').map(x=>x.trim().slice(0,80)).filter(Boolean).slice(0,10)};
      runtime.state.customIcons=exportCustomRegistry();if(!wasReplacement)for(const p of catalog().packs.filter(p=>p.id==='personal'||p.id===$('customIconPack').value))p.ids=[...new Set([...p.ids,key])];runtime.state.iconFolders=[...new Set([...(runtime.state.iconFolders||[]),ICONS[key].category])];
      if(!saveState()){runtime.state.iconCatalog=oldCatalog;if(previous)ICONS[key]=previous;else delete ICONS[key];runtime.state.customIcons=exportCustomRegistry();throw Error('Ikke lagret. Lokal lagring er full eller sperret.');}
      if(wasReplacement)invalidateIconReview(key);renderCustomIcons();renderIconGrid();renderLinesEditor();renderLabelCanvas();refreshAI();renderCatalog();resetImport();
      showStatus('iconStatus',wasReplacement?'Ikonbildet er erstattet. ID og maltilknytninger er beholdt.':'Ikonet er lagret i 256 px og tilgjengelig i AI-prompten.','ok');
    }catch(e){showStatus('iconStatus',e.message,'err');}};
    $('btnExportIcons').onclick=()=>downloadBlob(new Blob([JSON.stringify({customIcons:exportCustomRegistry(),iconFolders:runtime.state.iconFolders,iconFavorites:runtime.state.iconFavorites},null,2)],{type:'application/json'}),'kabelkort_ikoner.json');
    $('iconPackFile').onchange=async e=>{try{
      const file=e.target.files[0];if(!file)return;if(file.size>3*1024*1024)throw Error('Ikonpakke for stor.');
      const raw=JSON.parse(await file.text());if(!raw.customIcons||typeof raw.customIcons!=='object')throw Error('Ugyldig ikonpakke.');
      const old=exportCustomRegistry(),merged={...old};
      for(const [k,v] of Object.entries(raw.customIcons))if(!Object.hasOwn(merged,k)&&!exactDuplicate(v,merged))merged[k]=v;
      if(Object.keys(merged).length>150)throw Error('Ikonpakken gir mer enn 150 egne ikoner.');
      if(Object.entries(merged).some(([k,v])=>!/^custom_[a-z0-9_]{1,80}$/.test(k)||!validIconBits(v)))throw Error('Ikonpakken inneholder ugyldige ikoner. Ingen ikoner ble endret.');
      loadCustomRegistry(merged);runtime.state.customIcons=exportCustomRegistry();for(const p of catalog().packs.filter(p=>p.id==='personal'||p.id==='cables'))p.ids=[...new Set([...p.ids,...Object.keys(merged).filter(k=>!Object.hasOwn(old,k))])];runtime.state.iconFolders=[...new Set([...(runtime.state.iconFolders||[]),...(Array.isArray(raw.iconFolders)?raw.iconFolders.filter(x=>typeof x==="string").map(x=>x.slice(0,80)):[])])].slice(0,200);runtime.state.iconFavorites=[...new Set([...(runtime.state.iconFavorites||[]),...(Array.isArray(raw.iconFavorites)?raw.iconFavorites.filter(k=>Object.hasOwn(ICONS,k)):[])])];saveState();renderCustomIcons();renderIconGrid();renderLinesEditor();renderCatalog();showStatus('iconStatus','Ikonpakke importert. Eksisterende ID-er beholdt.','ok');
    }catch(err){showStatus('iconStatus',err.message,'err');}finally{e.target.value='';}};
  }
