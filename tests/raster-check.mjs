import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require=createRequire(import.meta.url);
const {createCanvas,Path2D}=require('@napi-rs/canvas');
globalThis.Path2D=Path2D;
const sentinel={};
globalThis.document={createElement:()=>createCanvas(1,1),getElementById:()=>sentinel};
const {runtime,defaultState,normalizeDesign}=await import('../js/storage/state.js');
const {addBuiltinIcons,ICONS}=await import('../js/icons/registry.js');
const {parseLabelText}=await import('../js/ai/parser.js');
const {fitDesign,measureLabel,designWidth}=await import('../js/design/layout.js');
const {renderLabelCanvas}=await import('../js/design/renderer.js');
const {packPlates}=await import('../js/cad/packing.js');
const {build3mfBlobForPlaced}=await import('../js/export/models.js');
addBuiltinIcons();
for(const [k,v] of Object.entries(ICONS))if(v.d){try{new Path2D(v.d)}catch(e){throw Error(k+': '+e.message)}}
const base=defaultState();
const result=parseLabelText('[KABELKORT]\nIKON: hev_senk_bord\nOVERSKRIFT: STRØMFORSYNING\nUNDERTITTEL: IKEA HEV-/SENKEBORD\nSKILLELINJE\nSTOR_FET: 29 V · 2 A · 58 W\nKONTAKT: special3 | 3-polet spesialkontakt\nNORMAL: Drift: 1 min på / 9 min av\nLITEN: Modell: ROL ERGO ASW0579-29020002W\n[/KABELKORT]',base.design);
for(const mode of ['auto','symmetric','individual'])for(const pos of ['top','bottom','left','right'])for(const borderStyle of ['none','solid','double','dashed']){
 runtime.state=defaultState();runtime.state.printer.calScaleX=1.13;runtime.state.printer.calScaleY=.91;
 const d=fitDesign(normalizeDesign({...result.design,iconPos:pos,borderStyle,margins:{mode,extra:.7,top:3,left:4,right:5,bottom:6}}),base.cad);
 const c=createCanvas(1,1),m=renderLabelCanvas(c,d,false,base.cad);
 assert(!m.overflow,JSON.stringify({mode,pos,borderStyle}));
 const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 let black=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
 const v=pixels[(y*c.width+x)*4];assert(v===0||v===255);
 if(v===0){black++;assert(x>=m.safe.left&&x<c.width-m.safe.right&&y>=m.safe.top&&y<c.height-m.safe.bottom,JSON.stringify({mode,pos,borderStyle,x,y}));}
 }
 assert(black>200);
 
}
runtime.state=defaultState();
const pack=packPlates([{name:'A & B',cad:base.cad,qty:7}]);assert((await build3mfBlobForPlaced(pack.plates[0]).arrayBuffer()).byteLength>100);
console.log('48 actual raster combinations passed; '+Object.keys(ICONS).length+' icons (including none); 3MF generated.');
// High-resolution custom icon, rendered to normal print size without pixel rectangle inflation.
const {packMonochrome,paintBitmap}=await import('../js/icons/bitmap.js');
const source=createCanvas(256,256),sx=source.getContext('2d');sx.fillStyle='#fff';sx.fillRect(0,0,256,256);sx.strokeStyle='#000';sx.lineWidth=20;sx.beginPath();sx.arc(128,128,76,0,Math.PI*2);sx.stroke();
const bits=packMonochrome(sx.getImageData(0,0,256,256).data,256,160);
const icon={bits,resolution:256};const small=createCanvas(56,56),sc=small.getContext('2d');sc.fillStyle='#fff';sc.fillRect(0,0,56,56);paintBitmap(sc,icon,0,0,56);
const data=sc.getImageData(0,0,56,56).data;assert.equal(data[(28*56+28)*4],255);assert(data.some((v,i)=>i%4===0&&v>0&&v<255));
const black=Array.from(data).filter((v,i)=>i%4===0&&v<140).length;assert(black>370&&black<530,'ring area unexpectedly inflated: '+black);
console.log('256px icon smooth resampling to 56px print size passed.');
// Exercise actual PNG decode / crop / invert import path with native canvas in
// the Node test harness. Object URL adapter is only for the test, not runtime.
const {Image}=require('@napi-rs/canvas'),{rasterizeIcon}=await import('../js/icons/custom.js');
const nativeCreate=URL.createObjectURL,nativeRevoke=URL.revokeObjectURL,oldImage=globalThis.Image,blobs=new Map();
try{
 URL.createObjectURL=blob=>{const id='test-'+blobs.size;blobs.set(id,blob);return id;};
 URL.revokeObjectURL=id=>blobs.delete(id);
 globalThis.Image=class extends Image{
  set src(id){this.testURL=id;}
  async decode(){super.src=Buffer.from(await blobs.get(this.testURL).arrayBuffer());await super.decode();}
 };
 const inputs=[];
 for(const white of [false,true]){
  const png=createCanvas(120,90),ctx=png.getContext('2d');ctx.fillStyle=white?'#fff':'#000';ctx.fillRect(24,22,16,36);ctx.fillRect(24,42,42,16);
  const file=new File([png.toBuffer('image/png')],white?'white.png':'black.png',{type:'image/png'});
  const result=await rasterizeIcon(file,{invert:white,crop:true});inputs.push(result.bits);
  const noCrop=await rasterizeIcon(file,{invert:white,crop:false});
  const raw=atob(noCrop.bits);assert.equal(raw.charCodeAt(0),0);
 }
 assert.equal(inputs[0],inputs[1]);const count=Array.from(atob(inputs[0])).reduce((n,c)=>n+c.charCodeAt(0).toString(2).replace(/0/g,'').length,0);
 assert(count>1000&&count<50000);console.log('Actual PNG imports: white inverted and black transparent motifs yield identical cropped bitmap; no-crop corners blank.');
}finally{URL.createObjectURL=nativeCreate;URL.revokeObjectURL=nativeRevoke;globalThis.Image=oldImage;}
