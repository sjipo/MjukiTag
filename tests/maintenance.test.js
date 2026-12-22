import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {libraryJsonFromZip} from '../js/icons/catalog.js';
import {crc32,createZip} from '../js/export/zip.js';
import {captureState,stateMatches} from '../js/storage/state-guard.js';
import {defaultState} from '../js/storage/state.js';
import {visibleBounds,pixelLuminance,packMonochrome} from '../js/icons/bitmap.js';

// Build independent ZIP fixtures, including sizes from central directory
// and a streaming data descriptor (not produced by the app's ZIP writer).
function zipped(text,{name='bibliotek.json',descriptor=false,declared=null,badCRC=false,method=8,encrypted=false}={}){
 const raw=Buffer.from(text),payload=method===8?deflateRawSync(raw):raw,filename=Buffer.from(name),crc=crc32(raw),plain=declared??raw.length,flags=0x800|(descriptor?8:0)|(encrypted?1:0);
 const local=Buffer.alloc(30),central=Buffer.alloc(46),dd=descriptor?Buffer.alloc(16):Buffer.alloc(0),end=Buffer.alloc(22);
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(flags,6);local.writeUInt16LE(method,8);local.writeUInt16LE(filename.length,26);
 if(descriptor){dd.writeUInt32LE(0x08074b50);dd.writeUInt32LE(crc,4);dd.writeUInt32LE(payload.length,8);dd.writeUInt32LE(plain,12);}
 else{local.writeUInt32LE(badCRC?crc^1:crc,14);local.writeUInt32LE(payload.length,18);local.writeUInt32LE(plain,22);}
 central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(flags,8);central.writeUInt16LE(method,10);central.writeUInt32LE(badCRC?crc^1:crc,16);central.writeUInt32LE(payload.length,20);central.writeUInt32LE(plain,24);central.writeUInt16LE(filename.length,28);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length+filename.length,12);end.writeUInt32LE(local.length+filename.length+payload.length+dd.length,16);
 return Buffer.concat([local,filename,payload,dd,central,filename,end]);
}
test('ordinary DEFLATE ZIP, data descriptor and folder-wrapped manifest',async()=>{
 const text=JSON.stringify({format:'icon-library-v1',icons:[],packs:[],note:'Blomster æøå'.repeat(400)});
 for(const opts of [{},{descriptor:true},{name:'My library/bibliotek.json',descriptor:true},{method:0,descriptor:true}]){
  assert.equal(await libraryJsonFromZip(zipped(text,opts),crc32),text);
 }
});
test('reject corrupted, encrypted, ambiguous, overlong and deceptive ZIP files',async()=>{
 const txt='x'.repeat(20000);
 for(const opts of [{badCRC:true},{encrypted:true},{declared:4*1024*1024+1},{declared:20},{name:'../bibliotek.json'},{name:'folder\\bibliotek.json'}])await assert.rejects(libraryJsonFromZip(zipped(txt,opts),crc32));
 const ambiguous=createZip([{name:'bibliotek.json',data:'{}'},{name:'folder/bibliotek.json',data:'{}'}],true);
 await assert.rejects(libraryJsonFromZip(ambiguous,crc32),/Flere/);
 const broken=zipped(txt).subarray(0,40);await assert.rejects(libraryJsonFromZip(broken,crc32));
});
test('checkpoint catches unsaved mutations, nested metadata, changes in bit strings and replacement state',()=>{
 const state=defaultState();state.customIcons={custom_a:{bits:'original'}};const before=captureState(state);
 assert(stateMatches(state,before));state.customIcons.custom_a.bits='edited';assert(!stateMatches(state,before));
 state.customIcons.custom_a.bits='original';state.templates[0].name='edited';assert(!stateMatches(state,before));
 assert(stateMatches(captureState(before),before));delete state.customIcons.custom_a;assert(!stateMatches(state,before));
 assert(!stateMatches({x:[1,,3]},{x:[1,undefined,3]}));assert(!stateMatches({x:1},{y:1}));
});
test('large library checkpoint stays exact without serializing the 150 bitmap strings',()=>{
 const state=defaultState(),template=state.templates[0];state.customIcons={};
 for(let i=0;i<150;i++)state.customIcons['custom_'+i]={bits:Buffer.alloc(8192,i).toString('base64'),resolution:256,label:'Ikon '+i};
 state.templates=Array.from({length:300},(_,i)=>({...captureState(template),id:'tpl_'+i}));
 const before=captureState(state);assert(stateMatches(state,before));
 state.templates[299].design.lines[0].text='Endret';assert(!stateMatches(state,before));
 state.templates[299].design.lines[0].text=before.templates[299].design.lines[0].text;assert(stateMatches(state,before));
 state.customIcons.custom_149.bits='x';assert(!stateMatches(state,before));
});
test('black or white transparent motifs crop equally; transparent pixels never print black',()=>{
 const n=16,black=new Uint8ClampedArray(n*n*4),white=new Uint8ClampedArray(n*n*4);
 for(let y=5;y<11;y++)for(let x=6;x<10;x++){const p=(y*n+x)*4;black[p+3]=255;white.set([255,255,255,255],p);}
 assert.deepEqual(visibleBounds(black,n,n),{x:6,y:5,w:4,h:6});
 assert.deepEqual(visibleBounds(white,n,n,true),{x:6,y:5,w:4,h:6});
 assert.equal(packMonochrome(black,n,160),packMonochrome(white,n,160,true));
 assert.equal(atob(packMonochrome(white,n,160,true)).charCodeAt(0),0);
 assert.equal(pixelLuminance(white,0,true),255);assert.throws(()=>packMonochrome(new Uint8ClampedArray(64*64*4),64,160,true));
 const alpha=new Uint8ClampedArray([255,255,255,64]);assert(pixelLuminance(alpha,0,true)>180);
});
