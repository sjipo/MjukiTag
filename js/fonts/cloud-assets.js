// Fonts are immutable, verified by SHA-256, never embedded in every state snapshot.
import { getFont,storeFont,ensureFont } from './store.js';
import { fontID,customFontId,MAX_FONT_BYTES } from './model.js';
const ROOT='https://www.googleapis.com/drive/v3/files',UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
async function find(client,id){
 if(!customFontId(id))throw Error('Ugyldig skrift-ID.');
 const q=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name = 'mjukitag-"+id+"'",fields:'files(id,size),nextPageToken',pageSize:'100'});
 const res=await (await client.request(ROOT+'?'+q)).json();
 if(res.nextPageToken)throw Error('For mange duplikatfiler i skylagringen.');
 // Concurrent devices may both have uploaded the same content hash. Verify bytes before reuse.
 return res.files?.[0];
}
async function read(client,row,id,size){
 if(Number(row.size)!==size||size>MAX_FONT_BYTES)throw Error('Skriftfilens størrelse stemmer ikke.');
 const response=await client.request(ROOT+'/'+encodeURIComponent(row.id)+'?alt=media');
 // Bounded streaming instead of trusting Drive metadata alone.
 const reader=response.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>size)throw Error('Skriftfilen er større enn forventet.');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 const bytes=new Uint8Array(n);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 if(n!==size||await fontID(bytes)!==id)throw Error('Skriftfilens kontrollsum stemmer ikke.');
 return bytes;
}
export async function uploadFonts(client,catalog){
 for(const [id,record] of Object.entries(catalog?.records||{})){
  const bytes=await getFont(id);if(!bytes||bytes.length!==record.size||await fontID(bytes)!==id)throw Error('Lokal skriftfil mangler. Synkronisering stoppet: '+record.name);
  const row=await find(client,id);
  if(row){await read(client,row,id,record.size);continue;}
  const boundary='mt_'+crypto.randomUUID();
  const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:'mjukitag-'+id,parents:['appDataFolder'],mimeType:'application/octet-stream'})+'\r\n--'+boundary+'\r\nContent-Type: application/octet-stream\r\n\r\n',bytes,'\r\n--'+boundary+'--\r\n']);
  await client.request(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
 }
}
export async function fetchFonts(client,catalog){
 for(const [id,record] of Object.entries(catalog?.records||{})){
  try{await ensureFont(id,record);continue;}catch{}
  const row=await find(client,id);if(!row)throw Error('Skriftfil mangler i skylagringen: '+record.name);
  await storeFont(id,await read(client,row,id,record.size));
 }
}
