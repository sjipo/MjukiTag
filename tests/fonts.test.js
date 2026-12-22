import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BUILTIN_FONTS,fontID,fontType,normalizeFontCatalog,fontReferences,fontFamily} from '../js/fonts/model.js';
import {defaultState,normalizeState,normalizeDesign,runtime} from '../js/storage/state.js';
import {displayedText} from '../js/design/text-format.js';
import {measureLabel,designWidth,fontCss} from '../js/design/layout.js';
import {validateState} from '../js/storage/cloud-model.js';
test('licensed bundled files exist and custom identity is deterministic',async()=>{
 const file=new Uint8Array(readFileSync(new URL('../assets/fonts/inter.ttf',import.meta.url)));
 const id=await fontID(file);assert.equal(id,await fontID(file));assert.match(id,/^font_[a-f0-9]{64}$/);
 const changed=file.slice();changed[100]^=1;assert.notEqual(id,await fontID(changed));
 assert.throws(()=>fontType(new Uint8Array(40)));
 for(const f of BUILTIN_FONTS.filter(f=>f.file)){assert.ok(fontType(new Uint8Array(readFileSync(new URL('../'+f.file,import.meta.url))))!==undefined);assert.match(readFileSync(new URL('../'+f.file.replace('.ttf','-OFL.txt'),import.meta.url),'utf8'),/SIL OPEN FONT LICENSE/i);}
 const c=normalizeFontCatalog({records:{[id]:{name:'<img>',category:'Egne',size:file.length}},favorites:[id,id],hidden:[id]});
 assert.deepEqual(c.favorites,[id]);assert.equal(c.records[id].name,'<img>');assert.equal(fontFamily(id),'"mt_'+id+'"');
 assert.throws(()=>normalizeFontCatalog({records:{bad:{name:'Font',size:12}}}));
 assert.throws(()=>normalizeFontCatalog({records:{[id]:{name:'Font',size:3000000}}}));
});
test('schema 5 migration and schema 6 font metadata retain labels and references',()=>{
 const base=defaultState();base.schemaVersion=5;delete base.fontCatalog;
 const s=normalizeState(base);assert.equal(s.schemaVersion,6);
 assert.equal(s.design.lines[0].font,'sans');assert.equal(s.design.lines[0].marker,'none');assert.equal(s.templates.length,base.templates.length);
 const id='font_'+'a'.repeat(64);s.fontCatalog={records:{[id]:{name:'Own',size:100,category:'Egne'}},favorites:[id],hidden:[]};
 s.design.lines[0].font=id;s.design.lines[0].italic=true;s.design.lines[0].underline=true;s.design.lines[0].marker='bullet';
 const n=normalizeState(s);assert.equal(n.design.lines[0].font,id);assert.equal(n.design.lines[0].marker,'bullet');assert(n.design.lines[0].italic&&n.design.lines[0].underline);assert(fontReferences(n,id));assert.equal(validateState(n).schemaVersion,6);
 assert.throws(()=>normalizeState({...n,schemaVersion:7}));
});
test('markers and missing font overflow share one layout and export contract',()=>{
 const lines=[{text:'A',marker:'number'},{text:'B',marker:'number'},{text:'C',marker:'bullet'},{text:'D',marker:'number'},{text:'E',marker:'empty'},{text:'F',marker:'check'}];
 assert.deepEqual(lines.map((l,i)=>displayedText(l,i,lines)),['1. A','2. B','• C','1. D','□ E','✓ F']);
 globalThis.document={createElement:()=>({getContext:()=>({measureText:s=>({width:s.length*8})})})};
 runtime.state=defaultState();
 let d=normalizeDesign({...runtime.state.design,lines:[{text:'A',font:'sans',underline:true,italic:true,marker:'bullet'}]});
 let m=measureLabel(d,designWidth(d));assert.equal(m.metrics[0].text,'• A');assert.equal(m.overflow,false);assert.match(fontCss(d.lines[0]),/^italic /);
 d.lines[0].font='font_'+'b'.repeat(64);m=measureLabel(d,designWidth(d));assert(m.overflow);assert.deepEqual(m.missingFonts,[d.lines[0].font]);
});
