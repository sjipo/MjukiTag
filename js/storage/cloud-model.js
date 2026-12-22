// Original project code. Pure snapshot and conflict rules, independent of Google APIs.
export const CLOUD_FORMAT = 1;
export const MAX_SCHEMA = 6;
export const MAX_BYTES = 4 * 1024 * 1024;
export function canonical(value) {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if(value && typeof value==='object') return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value) ?? 'null';
}
export function validateState(raw) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw) || !Array.isArray(raw.templates)
    || !raw.design || !raw.cad || !raw.printer || !raw.plate) throw Error('Ufullstendige data. Ingen data er erstattet.');
  if(!Number.isInteger(raw.schemaVersion)||raw.schemaVersion<1||raw.schemaVersion>MAX_SCHEMA)
    throw Error('Ukjent dataversjon. Oppdater appen før du synkroniserer.');
  if(new TextEncoder().encode(JSON.stringify(raw)).length>MAX_BYTES)throw Error('Data overstiger 4 MB. Eksporter JSON-backup.');
  return raw;
}
export function makeSnapshot(state,id,parents,time=new Date().toISOString()){
  validateState(state);
  return {format:'kabelkort-drive',version:CLOUD_FORMAT,id,parents:[...new Set(parents)],created:time,state:JSON.parse(JSON.stringify(state))};
}
export function validateSnapshot(s, expectedId) {
  if(!s||s.format!=='kabelkort-drive'||s.version!==CLOUD_FORMAT||s.id!==expectedId||!Array.isArray(s.parents)||s.parents.some(p=>typeof p!=='string'))
    throw Error('Ugyldig eller ukjent skyversjon. Ingen data er erstattet.');
  validateState(s.state);return s;
}
export function headsOf(rows) {
  const superseded=new Set();
  for(const row of rows)for(const parent of row.parents)superseded.add(parent);
  return rows.filter(r=>!superseded.has(r.id)).sort((a,b)=>b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
}
// A blank baseline is never treated as consent to overwrite a populated account.
export function syncDecision({heads,base,local,baseline}) {
  const clean=baseline!==null&&local===baseline;
  if(!heads.length)return 'empty';
  if(heads.length>1)return 'conflict';
  const remote=heads[0];
  if(!base)return 'choose';
  if(remote.id===base)return clean?'same':'push';
  return clean?'pull':'conflict';
}
