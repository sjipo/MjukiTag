import test from 'node:test';
import assert from 'node:assert/strict';
import {packMonochrome,validIconBits,iconResolution,ICON_RESOLUTION} from '../js/icons/bitmap.js';
import {addBuiltinIcons,loadCustomRegistry,ICONS,exportCustomRegistry} from '../js/icons/registry.js';
import {defaultState,normalizeState,runtime} from '../js/storage/state.js';
import {buildPrompt,buildIconList} from '../js/ai/prompt.js';
import {parseLabelText} from '../js/ai/parser.js';
import {makeSnapshot,validateSnapshot} from '../js/storage/cloud-model.js';
addBuiltinIcons();
test('256px icon packs sixteen times as many pixels in 8192 bytes, with blank margins',()=>{
 const n=ICON_RESOLUTION,pix=new Uint8ClampedArray(n*n*4).fill(255);
 for(let y=80;y<175;y++)for(let x=80;x<175;x++){const p=(y*n+x)*4;pix[p]=pix[p+1]=pix[p+2]=0;}
 const bits=packMonochrome(pix,n,160);assert.equal(atob(bits).length,8192);assert(validIconBits({bits,resolution:n}));assert(!validIconBits({bits,resolution:64}));assert(!validIconBits({bits,resolution:128}));
 const inverse=packMonochrome(pix,n,160,true,{x:40,y:40,w:176,h:176});assert.equal(atob(inverse).charCodeAt(0),0);
});
test('legacy icon remains available; high resolution and ID survive migration/AI/cloud',()=>{
 const old={label:'Gammel',bits:Buffer.alloc(512,255).toString('base64')};
 const fresh={label:'Vinklet kabel',category:'Kontakter',aliases:['C7 vinkel','8-tall'],resolution:256,bits:Buffer.alloc(8192,127).toString('base64')};
 let state=defaultState();state.schemaVersion=3;state.customIcons={custom_old:old,custom_fresh:fresh};state.templates[0].design.icon='custom_fresh';
 state=normalizeState(state);runtime.state=state;
 assert.equal(state.schemaVersion,6);assert.equal(iconResolution(ICONS.custom_old),64);assert.equal(ICONS.custom_fresh.resolution,256);
 assert.equal(state.templates[0].design.icon,'custom_fresh');assert.equal(exportCustomRegistry().custom_fresh.bits,fresh.bits);
 const list=buildIconList();assert(list.includes('custom_fresh = Vinklet kabel'));assert(list.includes('Kontakter'));assert(list.includes('C7 vinkel'));assert(buildPrompt().includes(list));
 const parsed=parseLabelText('[KABELKORT]\nIKON: custom_fresh\nOVERSKRIFT: C7\n[/KABELKORT]',state.design);assert.equal(parsed.design.icon,'custom_fresh');
 const snap=makeSnapshot(state,'test-revision',[]);assert.equal(validateSnapshot(snap,'test-revision').state.customIcons.custom_fresh.bits,fresh.bits);
 assert.throws(()=>normalizeState({...state,schemaVersion:7}));
 loadCustomRegistry({custom_old:old});assert(!buildIconList().includes('custom_fresh'));
});
