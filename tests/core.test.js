import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runtime,defaultState,normalizeState,normalizeDesign} from '../js/storage/state.js';
import {addBuiltinIcons,ICONS,loadCustomRegistry,resolveIcon} from '../js/icons/registry.js';
import {parseLabelText} from '../js/ai/parser.js';
import {buildPrompt} from '../js/ai/prompt.js';
import {marginPixels,protectedMargins} from '../js/design/margins.js';
import {measureLabel,designWidth,fitDesign} from '../js/design/layout.js';
import {generateHolderMesh,validateHolder} from '../js/cad/geometry.js';
import {packPlates} from '../js/cad/packing.js';
import {build3mfBlobForPlaced} from '../js/export/models.js';
import {catPacket} from '../js/printer/cat.js';
import {crc32} from '../js/export/zip.js';
addBuiltinIcons();
globalThis.document={createElement:()=>({getContext:()=>({font:'20px sans',measureText(s){return {width:s.length*parseFloat(this.font.match(/\d+px/)?.[0]||20)*.55};}})})};
test('AI parser handles markers, code fences, colons, aliases, blank lines and custom text',()=>{
 const r=parseLabelText('Forklaring\n```text\n[KABELKORT]\nIKON: c7-vinklet\nOVERSKRIFT: Kabel\n\nOPPHOLD: 0\nKONTAKT: special3 | Modell: A:123\nTEKST(22,700,mono): 5 V\nUKJENT: bevart\n[/KABELKORT]\n```',defaultState().design);
 assert.equal(r.design.icon,'iec_c7_vinklet');assert.equal(r.design.lines[1].height,0);assert.equal(r.design.lines[2].text,'Modell: A:123');assert.equal(r.design.lines[2].icon,'special3');assert.equal(r.design.lines[3].size,22);assert.equal(r.warnings.length,1);
 assert.equal(parseLabelText('Vanlig tekst\nModell: ABC',defaultState().design).design.lines[1].text,'Modell: ABC');
 assert.equal(parseLabelText('[KABELKORT]\nIKON: ikke_finnes\nNORMAL: X\n[/KABELKORT]',defaultState().design).warnings.length,1);
 assert.throws(()=>parseLabelText('',defaultState().design));
});
test('registry and custom icon backup agree with prompt',()=>{
 const bits=Buffer.alloc(512,255).toString('base64'),raw={custom_test:{label:'Mitt ikon',bits,aliases:['mitt']}};loadCustomRegistry(raw);
 assert.equal(resolveIcon('mitt'),'custom_test');
 assert(buildPrompt().includes('custom_test = Mitt ikon'));
 const migrated=normalizeState({...defaultState(),customIcons:raw,design:{...defaultState().design,icon:'custom_test'}});
 assert.equal(migrated.design.icon,'custom_test');assert.equal(migrated.customIcons.custom_test.bits,bits);
 assert(Object.keys(ICONS).length>70);
});
test('margins are conservative, symmetric and calibrated',()=>{
 const {design,cad,printer}=defaultState();
 const a=protectedMargins(design,cad);assert(a.left>=cad.lipW);
 const p=marginPixels(design,cad,{...printer,calScaleX:1.25,calScaleY:.8});
 assert(p.left/8*1.25>=a.left);assert(p.top/8*.8>=a.top);
 const m=protectedMargins({...design,margins:{mode:'symmetric',top:6}},cad);assert(Object.values(m).every(v=>v===6));
 const m2=protectedMargins({...design,margins:{mode:'individual',left:8,right:0}},cad);assert.equal(m2.left,8);assert(m2.right>=cad.lipW);
 const d=normalizeDesign({...design,widthMm:15,heightMode:'manual',manualHeightMm:6});assert(measureLabel(d,designWidth(d),cad).overflow);
 const fitted=fitDesign(normalizeDesign({...design,lines:[{text:'Mange ord i en ganske lang etikett med tekst',size:45}]}),cad);assert(!measureLabel(fitted,designWidth(fitted),cad).overflow);
});
test('legacy migration retains settings and saved CAD, zero values',()=>{
 const old=defaultState();delete old.design.margins;old.templates=[{name:'test',design:{lines:[{text:'modell: 123'}]},cad:{...old.cad,velcroW:20,velcroClear:0},prodQtyLabel:0}];
 const n=normalizeState(old);assert.equal(n.templates[0].cad.velcroW,20);assert.equal(n.templates[0].cad.velcroClear,0);assert.equal(n.templates[0].prodQtyLabel,0);assert.equal(n.design.margins.mode,'auto');
});
test('manifold mesh and mixed plate placement',async()=>{
 runtime.state=defaultState();const cad=runtime.state.cad;
 for(let count=0;count<=4;count++){const mesh=generateHolderMesh({...cad,labelX:60,loopCount:count});assert.equal(validateHolder(mesh).errors.length,0);assert.equal(mesh.nonManifoldEdges,0);assert.equal(mesh.nonManifoldVertices,0);assert(mesh.signedVolume>0);}
 assert(validateHolder(generateHolderMesh({...cad,velcroW:100})).errors.length);
 const pack=packPlates([{name:'A',cad,qty:90},{name:'B & C',cad:{...cad,labelX:60,labelY:25},qty:23}]);assert.equal(pack.errors.length,0);assert.equal(pack.plates.flat().length,113);
 for(const plate of pack.plates)for(let i=0;i<plate.length;i++){const x=plate[i];assert(x.x>=4.999&&x.y>=4.999&&x.x+x.useW<=251.001&&x.y+x.useH<=251.001);for(const y of plate.slice(0,i))assert(x.x+x.useW+5<=y.x+.001||y.x+y.useW+5<=x.x+.001||x.y+x.useH+5<=y.y+.001||y.y+y.useH+5<=x.y+.001);}
 const zip=Buffer.from(await build3mfBlobForPlaced(pack.plates[0]).arrayBuffer());assert.equal(zip.readUInt32LE(0),0x04034b50);assert(zip.includes(Buffer.from('[Content_Types].xml')));assert(zip.includes(Buffer.from('3D/3dmodel.model')));
 runtime.state.plate.bedX=runtime.state.plate.bedY=100;const caps=packPlates([{name:'C',cad:{...cad,labelX:70,labelY:70},qty:30}]);assert(caps.errors.some(e=>e.includes('25 byggeplater')));
});
test('CRC32 and Cat packet',()=>{assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);const p=catPacket(0xA1,new Uint8Array([44,1]));assert.deepEqual([...p.slice(0,8)],[0x51,0x78,0xa1,0,2,0,44,1]);assert.equal(p.at(-1),255);});
test('literal DOM IDs and precache files exist',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(new URL(f.name+'/',dir)):[new URL(f.name,dir)]);}
 for(const f of files(new URL('../js/',import.meta.url)))if(f.pathname.endsWith('.js'))for(const m of readFileSync(f,'utf8').matchAll(/\$\(['"]([^'"]+)['"]\)/g))assert(ids.includes(m[1]),f.pathname+': '+m[1]);
});
test('round and square connector IDs differ; old imports retain semantics or use explicit shape',()=>{
 const base=defaultState().design;
 assert.notEqual(ICONS.round_4_male.d,ICONS.square_4_male.d);
 assert.notEqual(ICONS.round_4_male.d,ICONS.round_4_female.d);
 const r=parseLabelText('[KABELKORT]\nKONTAKT: special4 | Ut: 4-pinners rund hannplugg\n[/KABELKORT]',base);
 assert.equal(r.design.lines[0].icon,'round_4_male');assert(buildPrompt().includes('round_4_male'));
 const old=normalizeState({...defaultState(),iconFolders:['Verksted'],iconFavorites:['round_4_male'],changeHistory:[{text:'Endret',time:'12:00'}]});
 assert(old.iconFolders.includes('Verksted'));assert.deepEqual(old.iconFavorites,['round_4_male']);assert.equal(old.changeHistory[0].text,'Endret');
});
test('3MF MIME and safe export names',async()=>{
 const {safeFilename,designFilename}=await import('../js/export/share.js');
 assert.equal(safeFilename('A/B:C'),'A_B_C');runtime.state=defaultState();
 assert.match(designFilename('3mf'),/GL0402\.3mf$/);
 const mesh=generateHolderMesh(runtime.state.cad),plate=[{meshIdx:0,name:'test',mesh,rot:0,x:10,y:10}];
 assert.equal(build3mfBlobForPlaced(plate).type,'model/3mf');
});
test('solid back fills label underside, retains external dimensions and manifold',()=>{
 const c=defaultState().cad, back=generateHolderMesh({...c,solidBack:true}),open=generateHolderMesh({...c,solidBack:false});
 assert.equal(back.geom.outerX,open.geom.outerX);assert.equal(back.geom.outerY,open.geom.outerY);assert.equal(back.geom.totalH,open.geom.totalH);
 assert(back.volumeMm3>open.volumeMm3);assert.equal(validateHolder(back).errors.length,0);
 const g=back.geom,x=g.offsetX+g.frameW+g.slotInnerX/2,y=g.offsetY+g.frameOuterY/2;
 assert(back.boxes.some(b=>b[0]<x&&x<b[1]&&b[2]<y&&y<b[3]&&b[4]===0&&b[5]===g.bottomH));
 assert(!open.boxes.some(b=>b[0]<x&&x<b[1]&&b[2]<y&&y<b[3]&&b[4]===0&&b[5]===g.bottomH));
 assert.equal(normalizeState({...defaultState(),cad:{...c,solidBack:false}}).cad.solidBack,false);
});
test('upright holder: exact insertion slit, full backing and selectable ear positions',()=>{
 const c=defaultState().cad;
 for(const placement of ['ends','sides','top','bottom'])for(let count=0;count<=4;count++){
  const m=generateHolderMesh({...c,labelY:80,labelX:80,loopPlacement:placement,loopCount:count});
  const g=m.geom;assert.equal(validateHolder(m).errors.length,0,placement+count);
  assert.equal(m.nonManifoldEdges,0);assert.equal(m.nonManifoldVertices,0);
  for(let d=0;d<3;d++){const axis=m.vertices.map(v=>v[d]);assert.equal(Math.min(...axis),0);assert(Math.abs(Math.max(...axis)-[g.outerX,g.outerY,g.totalH][d])<0.0001);}
  const edge=g.offsetX+g.bodyX,y=g.offsetY+g.frameOuterY/2;
  const has=(x,y,z)=>m.boxes.some(b=>b[0]<=x&&x<=b[1]&&b[2]<=y&&y<=b[3]&&b[4]<z&&z<b[5]);
  assert(has(edge-.1,y,g.z1/2),'entry sill');
  assert(has(edge-.1,y,(g.z2+g.z3)/2),'entry upper rim');
  for(let dy=0.1;dy<g.slotInnerY;dy+=.5)
   assert(!has(edge-.1,g.offsetY+g.frameW+dy,(g.z1+g.z2)/2),'paper slit clear');
  if(!g.onSides&&g.loopsPos)for(let dy=0;dy<g.frameOuterY;dy+=.5)
   assert(!has(edge+g.loopDepth/2,g.offsetY+dy,(g.z1+g.z2)/2),'top ears below paper path');
 }
 const base=generateHolderMesh(c).geom;assert.equal(base.loopPlacement,'ends');assert.equal(base.outerX,base.bodyX+2*base.loopDepth);assert.equal(base.outerY,base.frameOuterY);
 const single=generateHolderMesh({...c,loopCount:1,loopPlacement:'top'}).geom;assert.equal(single.loopsNeg,0);assert.equal(single.loopsPos,1);
 const migrated=normalizeState({...defaultState(),cad:{...c,loopPlacement:'sides'},templates:[{name:'old',design:defaultState().design,cad:{labelX:40,labelY:48}}]});
 assert.equal(migrated.cad.loopPlacement,'sides');assert.equal(migrated.templates[0].cad.loopPlacement,'ends');
});
