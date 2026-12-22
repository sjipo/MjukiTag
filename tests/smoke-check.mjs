import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {createCanvas,Path2D}=require('@napi-rs/canvas');
globalThis.Path2D=Path2D;
class E {
 constructor(tag='DIV'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.value='';this.min='';this.max='';this.classList={toggle(){},contains(){return true}};this.checked=false;this.handlers={};this.options=[];this.files=[];}
 set innerHTML(h){this._html=h;this.children=[];}get innerHTML(){return this._html||'';}
 append(...a){this.children.push(...a);}appendChild(a){this.append(a);return a;}replaceChildren(...a){this.children=a;}add(a){this.options.push(a);this.append(a);}
 addEventListener(n,f){this.handlers[n]=f;} setAttribute(){} focus(){} select(){}
 querySelectorAll(q){if(q==='input,select')return [...this.innerHTML.matchAll(/<(input|select)\b/g)].map(m=>new E(m[1]));if(q==='button[data-act]')return ['up','dn','dup','del'].map(a=>Object.assign(new E('button'),{dataset:{act:a}}));if(q==='input')return [...this.innerHTML.matchAll(/<input\b/g)].map(()=>new E('input'));return [];}
 querySelector(){return new E('button');}
 getContext(){if(!this.c){this.c=createCanvas(this._w||384,this._h||240);const ctx=this.c.getContext('2d'),draw=ctx.drawImage.bind(ctx);ctx.drawImage=(image,...args)=>draw(image instanceof E?image.c:image,...args);}return this.c.getContext('2d');}
 set width(v){this._w=v;this.c=null;}get width(){return this._w||384;}set height(v){this._h=v;this.c=null;}get height(){return this._h||240;}
 click(){return this.onclick?.();}
}
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),els=new Map();
for(const m of html.matchAll(/<(\w+)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new E(m[1]);e.value=m[2]==='tplSort'?'name':'';els.set(m[2],e);}
const tabs=[...html.matchAll(/data-tab="([^"]+)"/g)].map(m=>Object.assign(new E('button'),{dataset:{tab:m[1]}}));
const panels=[...els.entries()].filter(([k])=>k.startsWith('panel-')).map(([k,e])=>Object.assign(e,{id:k}));
globalThis.document={documentElement:new E(),getElementById:id=>els.get(id)||null,createElement:tag=>new E(tag),querySelectorAll:q=>q==='.tab'?tabs:q==='.panel'?panels:[]};
globalThis.Option=class extends E{constructor(text,value){super('option');this.textContent=text;this.value=value;}};
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.window=new E();globalThis.location={protocol:'file:'};globalThis.confirm=()=>true;
await import('../js/app.js');
assert(!els.get('globalErr').textContent,els.get('globalErr').textContent);
assert(els.get('labelCanvas').width>0);
for(const t of tabs){t.onclick();assert(!els.get('globalErr').textContent);}
els.get('aiInput').value='[KABELKORT]\nIKON: iec_c7_vinklet\nOVERSKRIFT: C7\nNORMAL: Vinklet\n[/KABELKORT]';
els.get('btnImportAI').onclick();
assert(els.get('aiStatus').textContent.includes('importert'),els.get('aiStatus').textContent);
els.get('btnAIEdit').onclick();els.get('btnGo3D').onclick();
els.get('btnSaveTplQuick').onclick();els.get('tplName').value='Vinklet C7';els.get('btnSaveTpl').onclick();
const {runtime}=await import('../js/storage/state.js');assert(runtime.state.templates.some(t=>t.name==='Vinklet C7'));
console.log('Simulated DOM boot, 8 tabs, AI import, CAD preview, save template passed.');
// Review choices are session-only and cleared on deletion, image replacement,
// and restore/reset (even if the restored library contains the same ID).
const {renderCatalog,invalidateIconReview}=await import('../js/icons/catalog-ui.js');
const {renderCustomIcons}=await import('../js/icons/custom.js');
const {ICONS,exportCustomRegistry}=await import('../js/icons/registry.js');
const customId='custom_review_test';
ICONS[customId]={label:'Test review',category:'Egne',bits:Buffer.alloc(512,123).toString('base64'),resolution:64};
runtime.state.customIcons=exportCustomRegistry();
const row=()=>els.get('catalogIcons').children.find(r=>r.children[1]?.children[1]?.textContent.startsWith(customId+' ·'));
const pick=()=>row().children.at(-2);
renderCatalog();pick().checked=true;pick().onchange();
renderCatalog();assert(pick().checked);
invalidateIconReview(customId);renderCatalog();assert(!pick().checked);
pick().checked=true;pick().onchange();runtime.state=structuredClone(runtime.state);renderCatalog();assert(!pick().checked);
pick().checked=true;pick().onchange();renderCustomIcons();
const customRow=els.get('customIconList').children.find(r=>r.children[1]?.title===customId);
customRow.children.at(-1).click();assert(!ICONS[customId]);assert(!row());
ICONS[customId]={label:'New image',category:'Egne',bits:Buffer.alloc(512,71).toString('base64'),resolution:64};runtime.state.customIcons=exportCustomRegistry();renderCatalog();assert(!pick().checked);
console.log('Review selection cleared on replacement, restored state and actual delete action.');

const {renderLabelCanvas}=await import('../js/design/renderer.js');
const {switchTab}=await import('../js/ui.js');
switchTab('design');renderLabelCanvas();
const before=runtime.state.design.lines[0].text;
const hit=els.get('labelTargets').children[0];assert(hit);hit.click();
assert.equal(els.get('quickEditor').hidden,false);
const field=els.get('quickEditFields').children[0].children[0];
field.onfocus();field.value='Direkte endring';field.oninput();
assert.equal(runtime.state.design.lines[0].text,'Direkte endring');
els.get('btnCloseQuickEdit').click();assert.equal(els.get('quickEditor').hidden,true);
els.get('btnUndo').click();assert.equal(runtime.state.design.lines[0].text,before);
els.get('btnAddBullet').click();assert.equal(runtime.state.design.lines.at(-1).marker,'bullet');
switchTab('fonts');assert(els.get('fontList').children.length>=11);
console.log('Preview selection, direct editing, undo, bullet and font catalog UI passed (simulated DOM).');
