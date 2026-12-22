// Kabelkort Designer v3.0 – design/layout
import { DEFAULT_PX_PER_MM, clamp, num, safeClone } from '../config.js';
import { runtime } from '../storage/state.js';
import { fontFamily } from '../fonts/model.js';
import { fontAvailable } from '../fonts/store.js';
import { displayedText,markerPrefix } from './text-format.js';
import { marginPixels } from './margins.js';

export function fitDesign(design,cad,autoLength=true){
    // Fit without deleting text. Prefer wrapping; reduce isolated words down to 17px; if still too wide,
    // wrap at whitespace, or leave overflow visible and block export.
    const d=safeClone(design);if(autoLength)d.heightMode='auto';
    for(let attempt=0;attempt<60;attempt++){
      const m=measureLabel(d,designWidth(d),cad);
      if(m.missingFonts.length)return design;
      if(!m.overflow)break;
      let changed=false;
      d.lines.forEach((ln,i)=>{const z=m.metrics[i];if(ln.type==='text'&&z.tw+z.iw+z.gap>m.availW&&ln.size>17&&(()=>{const ctx=document.createElement('canvas').getContext('2d');ctx.font=fontCss(ln);return String(ln.text).split(/\s+/).some(w=>ctx.measureText(w).width>m.availW-z.iw-z.gap-4);})()){ln.size=Math.max(17,ln.size-1);changed=true;}});
      if(!changed)break;
    }
    const m=measureLabel(d,designWidth(d),cad);
    const ctx=document.createElement('canvas').getContext('2d');
    d.lines=d.lines.flatMap((ln,i)=>{
      if(ln.type!=='text'||m.metrics[i].tw+m.metrics[i].iw+m.metrics[i].gap<=m.availW)return [ln];
      ctx.font=fontCss(ln);const words=ln.text.split(/\s+/);const parts=[];let line='';
      const lim=m.availW-m.metrics[i].iw-m.metrics[i].gap-4;
      for(const w of words){if(line&&ctx.measureText((parts.length?'':markerPrefix(ln,i,d.lines))+line+' '+w).width>lim){parts.push(line);line=w;}else line+=(line?' ':'')+w;}
      if(line)parts.push(line);
      return parts.length?parts.map((p,j)=>({...ln,text:p,icon:j?'none':ln.icon,marker:j?'none':ln.marker})):[ln];
    });
    // Never silently drop wrapped lines: refuse fit if normalization would truncate.
    return d.lines.length<=100?d:design;
  }

export function designWidth(d) { return Math.round(clamp(d.widthMm,15,100,48)*DEFAULT_PX_PER_MM); }

export function fontCss(line) {
    return `${line.italic?'italic ':''}${line.weight || '600'} ${num(line.size, 20)}px ${fontFamily(line.font)}`;
  }

export function measureLabel(design, widthPx, cad=runtime.state.cad) {
    const tmp=document.createElement('canvas').getContext('2d');
    const safe=marginPixels(design,cad,runtime.state.printer);
    const bw=num(design.borderWidth,2);
    const bExtra=design.borderStyle!=='none' ? (design.borderStyle==='double'?2*bw+2:bw)+num(design.borderPad,0):0;
    // Extra pixel protects anti-aliasing and glyph overhang.
    const px=num(design.padX,0)+bExtra+2, py=num(design.padY,0)+bExtra+2;
    const l=safe.left+px,r=safe.right+px,t=safe.top+py,b=safe.bottom+py;
    const innerW=widthPx-l-r;
    const iconSize=design.icon!=='none'?num(design.iconSize,48):0;
    const iconGap=iconSize?num(design.iconGap,8):0;
    const horizIcon=iconSize>0&&['left','right'].includes(design.iconPos);
    const rawW=innerW-(horizIcon?iconSize+iconGap:0),availW=Math.max(1,rawW);
    let textH=0,overflow=rawW<1||iconSize>innerW;const missingFonts=[];
    const metrics=(design.lines||[]).map((ln,i)=>{
      if(ln.type==='spacer')return {h:num(ln.height,8)};
      if(ln.type==='divider')return {h:num(ln.space,4)*2+num(ln.thickness,2)};
      if(!fontAvailable(ln.font)){missingFonts.push(ln.font);overflow=true;}
      tmp.font=fontCss(ln); const text=displayedText(ln,i,design.lines);const mt=tmp.measureText(text);
      const iw=ln.icon&&ln.icon!=='none'?num(ln.iconSize,28):0;
      const gap=iw?6:0; const tw=Math.ceil(Math.max(mt.width,(mt.actualBoundingBoxLeft||0)+(mt.actualBoundingBoxRight||0)))+4;
      const h=Math.ceil(Math.max(num(ln.size,20)*1.35,iw,(mt.actualBoundingBoxAscent||0)+(mt.actualBoundingBoxDescent||0)+4));
      if(tw+iw+gap>availW)overflow=true;
      return {h,iw,gap,tw,text};
    });
    textH=metrics.reduce((a,v)=>a+v.h,0)+Math.max(0,metrics.length-1)*num(design.lineGap,0);
    const contentH=horizIcon?Math.max(textH,iconSize):textH+iconSize+iconGap;
    const autoH=Math.ceil(t+b+contentH);
    const requested=design.heightMode==='manual'?Math.max(48,Math.round(num(design.manualHeightMm,30.5)*DEFAULT_PX_PER_MM)):Math.max(48,autoH);
    const heightPx=Math.min(4096,requested);
    overflow=overflow||heightPx<autoH||requested>4096;
    return {widthPx,heightPx,widthMm:widthPx/8*num(runtime.state.printer.calScaleX,1),heightMm:heightPx/8*num(runtime.state.printer.calScaleY,1),l,r,t,b,innerW,safe,iconSize,iconGap,horizIcon,availW,textH,contentH,metrics,overflow,bExtra,missingFonts};
  }
