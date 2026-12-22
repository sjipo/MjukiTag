// Kabelkort Designer v3.0 – design/margins
import { $, clamp, num } from '../config.js';
import { runtime } from '../storage/state.js';

export function normalizeMargins(m){
    m=m||{};return {mode:['auto','symmetric','individual'].includes(m.mode)?m.mode:'auto',extra:clamp(m.extra,0.3,10,.7),top:clamp(m.top,0,30,3),bottom:clamp(m.bottom,0,30,3),left:clamp(m.left,0,30,3),right:clamp(m.right,0,30,3)};
  }

export function protectedMargins(design,cad){
    const m=normalizeMargins(design.margins);
    // Both end lips cover the paper; allow clearance and extra margin.
    const base={top:num(cad.lipW,1.8)+num(cad.paperClear,.6)/2+m.extra,bottom:num(cad.lipW,1.8)+num(cad.paperClear,.6)/2+m.extra,left:num(cad.lipW,1.8)+m.extra,right:num(cad.lipW,1.8)+m.extra};
    if(m.mode==='symmetric'){const same=Math.max(...Object.values(base),m.top);return {top:same,bottom:same,left:same,right:same};}
    if(m.mode==='individual')for(const k of Object.keys(base))base[k]=Math.max(base[k],m[k]);
    return base;
  }

export function marginPixels(design,cad,printer){
    return Object.fromEntries(Object.entries(protectedMargins(design,cad)).map(([k,v])=>[k,Math.ceil(v*8/num(printer[['left','right'].includes(k)?'calScaleX':'calScaleY'],1))]));
  }

export function syncMarginInputs(){
    const m=normalizeMargins(runtime.state.design.margins);$('marginMode').value=m.mode;
    for(const k of ['extra','top','bottom','left','right'])$('margin_'+k).value=m[k];
  }
