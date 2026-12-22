// Stable, compact 1-bit icon representation. Old 64px icons remain readable.
export const ICON_RESOLUTION=256;
export function iconResolution(icon){
  return icon?.resolution===256?256:64;
}
export function validIconBits(icon) {
  if(!icon||typeof icon.bits!=='string'||![undefined,64,256].includes(icon.resolution))return false;
  const bytes=iconResolution(icon)**2/8;
  if(icon.bits.length!==4*Math.ceil(bytes/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(icon.bits))return false;
  try{return atob(icon.bits).length===bytes;}catch{return false;}
}
export function pixelLuminance(rgba,p,invert=false){
  const l=rgba[p]*.299+rgba[p+1]*.587+rgba[p+2]*.114,a=rgba[p+3]/255;
  return 255*(1-a)+a*(invert?255-l:l);
}
export function visibleBounds(rgba,width,height,invert=false){
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4;if(pixelLuminance(rgba,p,invert)<245){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
  return right<left?null:{x:left,y:top,w:right-left+1,h:bottom-top+1};
}
export function packMonochrome(rgba,resolution,threshold,invert=false,bounds=null){
  const bytes=new Uint8Array(resolution*resolution/8);
  for(let i=0;i<resolution*resolution;i++){
    const x=i%resolution,y=Math.floor(i/resolution);
    if(bounds&&(x<bounds.x||y<bounds.y||x>=bounds.x+bounds.w||y>=bounds.y+bounds.h))continue;
    const p=i*4,l=pixelLuminance(rgba,p,invert);
    if(l<threshold)bytes[i>>3]|=1<<(i%8);
  }
  if(!bytes.some(Boolean))throw Error('Ikonet er helt hvitt etter svart-hvitt konvertering.');
  return btoa(String.fromCharCode(...bytes));
}
const cache=new WeakMap();
export function bitmapCanvas(icon){
  const found=cache.get(icon);
  if(found&&found.bits===icon.bits&&found.resolution===iconResolution(icon))return found.canvas;
  if(!validIconBits(icon))throw Error('Ugyldig ikonbitmap.');
  const n=iconResolution(icon),canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(n,n),raw=atob(icon.bits);
  for(let i=0;i<n*n;i++)if(raw.charCodeAt(i>>3)&(1<<(i%8)))data.data[i*4+3]=255;
  ctx.putImageData(data,0,0);
  cache.set(icon,{bits:icon.bits,resolution:n,canvas});return canvas;
}
export function paintBitmap(ctx,icon,x,y,size){
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(bitmapCanvas(icon),x,y,size,size);ctx.restore();
}
