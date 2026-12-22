// Pure font identifiers and metadata. Never use imported names as CSS or HTML.
export const BUILTIN_FONTS = Object.freeze([
 {id:'sans',name:'System Sans (tidligere)',category:'Klassisk',family:'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'},
 {id:'serif',name:'System Serif (tidligere)',category:'Klassisk',family:'Georgia, "Times New Roman", serif'},
 {id:'mono',name:'System Mono (tidligere)',category:'Teknisk',family:'ui-monospace, SFMono-Regular, Menlo, monospace'},
 ...[['inter','Inter','Moderne'],['lora','Lora','Klassisk'],['dm-mono','DM Mono','Teknisk'],['caveat','Caveat','Håndskrift'],['nunito','Nunito','Rundet / leken'],['playfair-display','Playfair Display','Elegant'],['barlow-condensed','Barlow Condensed','Teknisk'],['bebas-neue','Bebas Neue','Retro / overskrift']].map(([id,name,category])=>({id,name,category,family:'"mt_'+id+'"',file:'assets/fonts/'+id+'.ttf'}))
]);
export const MAX_FONT_BYTES=2*1024*1024, MAX_FONTS=40, MAX_TOTAL_FONT_BYTES=32*1024*1024;
export const customFontId=id=>typeof id==='string'&&/^font_[a-f0-9]{64}$/.test(id);
export const validFontId=id=>BUILTIN_FONTS.some(f=>f.id===id)||customFontId(id);
export function fontFamily(id){return BUILTIN_FONTS.find(f=>f.id===id)?.family||(customFontId(id)?'"mt_'+id+'"':'sans-serif');}
export function normalizeFontCatalog(raw){
 const r=raw&&typeof raw==='object'?raw:{}, records={};
 for(const [id,v] of Object.entries(r.records||{})){
  if(!customFontId(id)||!v||!Number.isInteger(v.size)||v.size<12||v.size>MAX_FONT_BYTES||typeof v.name!=='string'||!v.name.trim())throw Error('Ugyldig skriftmetadata.');
  records[id]={name:v.name.trim().slice(0,100),category:String(v.category||'Egne').trim().slice(0,80)||'Egne',size:v.size};
 }
 if(Object.keys(records).length>MAX_FONTS||Object.values(records).reduce((a,v)=>a+v.size,0)>MAX_TOTAL_FONT_BYTES)throw Error('Skriftbiblioteket overstiger kapasiteten.');
 const list=x=>[...new Set(Array.isArray(x)?x.filter(id=>validFontId(id)&&(!customFontId(id)||Object.hasOwn(records,id))):[])].slice(0,100);
 return {records,favorites:list(r.favorites),hidden:list(r.hidden)};
}
export function fontEntries(catalog){return [...BUILTIN_FONTS,...Object.entries(catalog?.records||{}).map(([id,r])=>({id,...r,family:fontFamily(id)}))];}
export function fontReferences(state,id){return [state.design,state.aiOriginalSnapshot,...(state.templates||[]).map(t=>t.design)].some(d=>d?.lines?.some(l=>l.font===id));}
export function fontType(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<12||bytes.length>MAX_FONT_BYTES)throw Error('Skriftfilen har ugyldig størrelse (maks 2 MB).');
 const s=String.fromCharCode(...bytes.slice(0,4));
 if(s==='OTTO'||s==='wOF2'||s==='wOFF'||bytes[0]===0&&bytes[1]===1&&bytes[2]===0&&bytes[3]===0)return s;
 throw Error('Kun individuelle TTF-, OTF-, WOFF- og WOFF2-filer. Skriftsamlinger (TTC) støttes ikke.');
}
export async function fontID(bytes){fontType(bytes);const hash=await crypto.subtle.digest('SHA-256',bytes);return 'font_'+Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');}
