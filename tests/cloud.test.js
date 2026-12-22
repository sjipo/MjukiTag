import test from 'node:test';
import assert from 'node:assert/strict';
import {canonical,makeSnapshot,validateSnapshot,validateState,headsOf,syncDecision} from '../js/storage/cloud-model.js';
import {defaultState} from '../js/storage/state.js';
import {DriveClient} from '../js/storage/drive-api.js';
const row=(id,parents=[],created='2026-12-18T00:00:00Z')=>({id,parents,created});
test('snapshot preserves templates, icon IDs, CAD and printer calibration exactly',()=>{
 const state=defaultState();state.customIcons={custom_a:{bits:'x',label:'Kabel'}};state.printer.calScaleX=1.03;state.templates[0].design.icon='custom_a';
 const s=makeSnapshot(state,'rev-1',[]);
 assert.deepEqual(validateSnapshot(JSON.parse(JSON.stringify(s)),'rev-1').state,state);
 state.templates[0].name='changed';assert.equal(s.state.templates[0].name,'Chromecast');
 assert.throws(()=>validateSnapshot(s,'other'));assert.throws(()=>validateState({...state,schemaVersion:7}));assert.throws(()=>validateState({templates:[]}));
 assert.equal(canonical({z:1,a:2}),canonical({a:2,z:1}));
});
test('first use, clean pulls, dirty pushes and offline conflicts',()=>{
 const decide=(heads,base,local,baseline)=>syncDecision({heads,base,local,baseline});
 assert.equal(decide([],null,'changed',null),'empty');
 assert.equal(decide([row('a')],null,'local',null),'choose');
 assert.equal(decide([row('a')],'a','same','same'),'same');
 assert.equal(decide([row('a')],'a','new','old'),'push');
 assert.equal(decide([row('b',['a'])],'a','old','old'),'pull');
 assert.equal(decide([row('b',['a'])],'a','new','old'),'conflict');
 assert.equal(decide([row('b',['a']),row('c',['a'])],'b','same','same'),'conflict');
});
test('simultaneous append creates branches; explicit resolution keeps old history',()=>{
 const a=row('a'),b=row('b',['a']),c=row('c',['a']);
 assert.deepEqual(new Set(headsOf([a,b,c]).map(r=>r.id)),new Set(['b','c']));
 const d=row('d',['b','c']);assert.deepEqual(headsOf([a,b,c,d]).map(x=>x.id),['d']);
 assert.equal([a,b,c,d].length,4);
});
test('Drive client lists only private app data, paginates, creates immutable snapshot with no secret',async()=>{
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,opts)=>{
  calls.push({url,opts});
  if(url.includes('uploadType'))return new Response(JSON.stringify({id:'file-new'}));
  const p=new URL(url).searchParams;
  assert.equal(p.get('spaces'),'appDataFolder');
  const f=id=>({id:'file-'+id,name:'kabelkort-snapshot-'+id+'.json',appProperties:{rev:id,created:'2026-12-18',...(id==='b'?{p0:'a'}:{})}});
  return new Response(JSON.stringify(p.has('pageToken')?{files:[f('b')]}:{files:[f('a')],nextPageToken:'next'}));
 };
 try{
  const c=new DriveClient('mock-token',Date.now()+100000);
  const result=await c.list();assert.deepEqual(headsOf(result).map(r=>r.id),['b']);
  await c.create(makeSnapshot(defaultState(),'c',['b']));
  const upload=calls.at(-1);assert.equal(upload.opts.method,'POST');assert(upload.opts.body.includes('"parents":["appDataFolder"]'));assert(!upload.opts.body.includes('mock-token'));assert.equal(upload.opts.headers.Authorization,'Bearer mock-token');
  await assert.rejects(new DriveClient('expired',0).list(),/utløpt/);
 }finally{globalThis.fetch=original;}
});
