// Exact checkpoint for plain persisted data. Strings (including bitmap base64)
// are immutable and retained by reference, rather than encoded and parsed again.
// A save counter alone cannot detect direct mutations or failed saves.
export function captureState(value){
  if(value===null||typeof value!=='object')return value;
  if(Array.isArray(value))return value.map(captureState);
  return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,captureState(v)]));
}
export function stateMatches(current,snapshot){
  if(Object.is(current,snapshot))return true;
  if(!current||!snapshot||typeof current!=='object'||typeof snapshot!=='object'||Array.isArray(current)!==Array.isArray(snapshot))return false;
  if(Array.isArray(current)&&current.length!==snapshot.length)return false;
  const a=Object.keys(current),b=Object.keys(snapshot);
  return a.length===b.length&&a.every(key=>Object.hasOwn(snapshot,key)&&stateMatches(current[key],snapshot[key]));
}
