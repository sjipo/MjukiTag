// Kabelkort Designer v3.0 – design/renderer
import { paintBitmap } from '../icons/bitmap.js';
import { ICONS } from '../icons/registry.js';
import { $, num } from '../config.js';
import { runtime } from '../storage/state.js';
import { designWidth, fontCss, measureLabel } from './layout.js';
import { printerWidth } from '../printer/bluetooth.js';
import { computeHolderGeom } from '../cad/geometry.js';

export function drawIconSync(ctx, iconKey, x, y, size) {
    const ic=ICONS[iconKey];
    if(!ic || iconKey==='none') return;
    ctx.save();
    if(ic.bits) {
      paintBitmap(ctx,ic,x,y,size);
    } else if(ic.d) {
      ctx.translate(x,y); ctx.scale(size/24,size/24); ctx.strokeStyle='#000';
      ctx.lineWidth=2.1; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.stroke(new Path2D(ic.d));
    }
    ctx.restore();
  }

export function applyBwThreshold(ctx, w, h, thr) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      const v = l < thr ? 0 : 255;
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

let previewListener=null;
export function onLabelPreview(fn){previewListener=fn;}
export function renderLabelCanvas(canvas=$('labelCanvas'), design=runtime.state.design, showGuides=true, cad=runtime.state.cad) {
    const m=measureLabel(design,designWidth(design),cad);
    const scale=showGuides&&!design.previewBwRaster?2:1;canvas.width=m.widthPx*scale;canvas.height=m.heightPx*scale;canvas.classList?.toggle("smooth",scale>1);
    const ctx=canvas.getContext('2d');if(scale!==1)ctx.scale(scale,scale);ctx.fillStyle='#fff';ctx.fillRect(0,0,m.widthPx,m.heightPx);
    const a=m.safe;
    ctx.save();ctx.beginPath();ctx.rect(a.left,a.top,Math.max(0,m.widthPx-a.left-a.right),Math.max(0,m.heightPx-a.top-a.bottom));ctx.clip();
    if(design.borderStyle!=='none'){
      const bw=num(design.borderWidth,2);
      const frame=(off)=>{const w=m.widthPx-a.left-a.right-2*off,h=m.heightPx-a.top-a.bottom-2*off;if(w>0&&h>0)ctx.strokeRect(a.left+off,a.top+off,w,h);};
      ctx.save();ctx.strokeStyle='#000';ctx.lineWidth=bw;if(design.borderStyle==='dashed')ctx.setLineDash([8,6]);
      frame(bw/2+1);if(design.borderStyle==='double')frame(bw/2+bw+3);ctx.restore();
    }
    const cy=m.t+Math.max(0,(m.heightPx-m.t-m.b-m.contentH)/2);
    let sx=m.l, ix=m.l+(m.innerW-m.iconSize)/2,iy=cy,ty=cy;
    if(m.horizIcon){
      iy=cy+(m.contentH-m.iconSize)/2;ty=cy+(m.contentH-m.textH)/2;
      if(design.iconPos==='left'){ix=m.l;sx+=m.iconSize+m.iconGap;}else ix=m.widthPx-m.r-m.iconSize;
    }else if(m.iconSize){if(design.iconPos==='bottom')iy=cy+m.textH+m.iconGap;else ty+=m.iconSize+m.iconGap;}
    const hits=[];let y=ty;ctx.fillStyle='#000';ctx.textBaseline='middle';ctx.textAlign='center';
    (design.lines||[]).forEach((ln,i)=>{
      const z=m.metrics[i];
      hits.push({kind:'line',index:i,x:sx,y,w:m.availW,h:z.h});
      if(ln.type==='divider'){
        const th=num(ln.thickness,2),w=m.availW*num(ln.widthPct,80)/100;
        ctx.save();ctx.lineWidth=th;ctx.strokeStyle='#000';if(ln.style==='dashed')ctx.setLineDash([6,4]);
        ctx.beginPath();ctx.moveTo(sx+(m.availW-w)/2,y+z.h/2);ctx.lineTo(sx+(m.availW+w)/2,y+z.h/2);ctx.stroke();ctx.restore();
      }else if(ln.type!=='spacer'){
        const total=z.tw+z.iw+z.gap;
        const x=ln.align==='left'?sx:ln.align==='right'?sx+m.availW-total:sx+(m.availW-total)/2;
        if(z.iw)drawIconSync(ctx,ln.icon,x,y+(z.h-z.iw)/2,z.iw);
        ctx.font=fontCss(ln);ctx.fillStyle='#000';const center=x+z.iw+z.gap+z.tw/2;ctx.fillText(z.text,center,y+z.h/2);
        if(ln.underline){const w=ctx.measureText(z.text).width;ctx.fillRect(center-w/2,Math.min(y+z.h-2,y+z.h/2+ln.size*.44),w,Math.max(1,Math.round(ln.size/16)));}
      }
      y+=z.h+num(design.lineGap,0);
    });
    if(m.iconSize){drawIconSync(ctx,design.icon,ix,iy,m.iconSize);hits.push({kind:'icon',x:ix,y:iy,w:m.iconSize,h:m.iconSize});}
    ctx.restore();
    if(!showGuides||design.previewBwRaster)applyBwThreshold(ctx,m.widthPx,m.heightPx,num(runtime.state.printer.threshold,140));
    if(showGuides&&design.showCutLines){
      ctx.save();ctx.fillStyle='rgba(120,130,145,.23)';ctx.fillRect(0,0,m.widthPx,a.top);ctx.fillRect(0,m.heightPx-a.bottom,m.widthPx,a.bottom);ctx.fillRect(0,a.top,a.left,Math.max(0,m.heightPx-a.top-a.bottom));ctx.fillRect(m.widthPx-a.right,a.top,a.right,Math.max(0,m.heightPx-a.top-a.bottom));ctx.strokeStyle='#64748b';ctx.setLineDash([4,4]);ctx.strokeRect(a.left+.5,a.top+.5,Math.max(0,m.widthPx-a.left-a.right-1),Math.max(0,m.heightPx-a.top-a.bottom-1));ctx.restore();
    }
    if(canvas===$('labelCanvas')){
      $('lblDimsBadge').textContent=m.widthMm.toFixed(1)+' × '+m.heightMm.toFixed(1)+' mm';
      const warning=$('lblWarn'); warning.style.display=m.overflow||m.widthPx>printerWidth()?'block':'none';
      warning.textContent=m.missingFonts.length?'Skriftfil mangler eller er ikke ferdig lastet. Gjenopprett den i Skrifter før eksport.':m.widthPx>printerWidth()?'Etiketten er bredere enn skrivehodet.':'Innholdet får ikke plass innenfor sikkerhetsmarginene. Bruk Tilpass innhold eller endre mål.';
      $('marginInfo').textContent='Beskyttet (mm): '+['top','bottom','left','right'].map(k=>(a[k]/8*num(runtime.state.printer[['left','right'].includes(k)?'calScaleX':'calScaleY'],1)).toFixed(1)).join(' / ')+' (topp / bunn / venstre / høyre)';
      if(runtime.state.cad.autoSize&&!m.missingFonts.length){runtime.state.cad.labelX=Number(m.heightMm.toFixed(2));runtime.state.cad.labelY=Number(m.widthMm.toFixed(2));$('cadLabelX').value=runtime.state.cad.labelX;$('cadLabelY').value=runtime.state.cad.labelY;}
      const g=computeHolderGeom(runtime.state.cad);$('lblMeta').textContent='Holder: '+g.outerX.toFixed(1)+' × '+g.outerY.toFixed(1)+' × '+g.totalH.toFixed(1)+' mm | Borrelås: '+g.loopOpenW.toFixed(1)+' mm';
    }
    m.hits=hits;if(canvas===$('labelCanvas'))try{previewListener?.(m,design);}catch(e){console.warn('Direkteredigering:',e);}
    return m;
  }
