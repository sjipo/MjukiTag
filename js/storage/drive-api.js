// Original REST client for the Google Drive v3 appDataFolder.
// Google GIS is loaded only after the user opts into cloud sync.
const APP_SCOPE='https://www.googleapis.com/auth/drive.appdata';
const SCOPES=APP_SCOPE+' openid https://www.googleapis.com/auth/userinfo.email';
const ROOT='https://www.googleapis.com/drive/v3';
const UPLOAD='https://www.googleapis.com/upload/drive/v3';
const GIS='https://accounts.google.com/gsi/client';
const PREFIX='kabelkort-snapshot-';
const MAX_ROWS=2000;
let scriptPromise;
export function loadGoogle(){
  if(globalThis.google?.accounts?.oauth2)return Promise.resolve();
  if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=GIS;s.async=true;
    s.onload=()=>globalThis.google?.accounts?.oauth2?resolve():reject(Error('Google-innlogging kunne ikke startes.'));
    s.onerror=()=>{s.remove();reject(Error('Google-innlogging kunne ikke lastes. Kontroller nett og nettleser.'));};
    document.head.appendChild(s);
  }).catch(e=>{scriptPromise=null;throw e;});
  return scriptPromise;
}
export function authorize(clientId){
  return new Promise((resolve,reject)=>{
    const api=globalThis.google.accounts.oauth2;
    const client=api.initTokenClient({client_id:clientId,scope:SCOPES,include_granted_scopes:false,
      callback:r=>{
        if(r.error)return reject(Error('Google-innlogging: '+r.error));
        if(!api.hasGrantedAllScopes(r,APP_SCOPE))return reject(Error('Tillat tilgang til appens Drive-mappe og kontoinformasjon.'));
        resolve({token:r.access_token,expires:Date.now()+Number(r.expires_in||3600)*1000});
      },
      error_callback:r=>reject(Error('Google-innlogging ble avbrutt: '+(r.type||'ukjent feil')))
    });
    client.requestAccessToken({prompt:'select_account'});
  });
}
export function revoke(token){try{globalThis.google?.accounts?.oauth2?.revoke(token,()=>{});}catch{}}
export class DriveClient{
  constructor(token,expires){this.token=token;this.expires=expires;}
  async request(url,options={}){
    if(Date.now()>this.expires-5000)throw Error('Google-tilgangen har utløpt. Koble til igjen.');
    const res=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+this.token},cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!res.ok)throw Error('Google Drive: HTTP '+res.status+(res.status===401?' – koble til igjen.':' – lokale data er beholdt.'));
    return res;
  }
  async account(){
    const r=await this.request('https://openidconnect.googleapis.com/v1/userinfo');
    const a=await r.json();if(!a.sub||!a.email)throw Error('Kunne ikke identifisere Google-konto.');return {id:a.sub,email:a.email};
  }
  async list(){
    const out=[];let pageToken;
    do{
      const query=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name contains '"+PREFIX+"'",fields:'nextPageToken,files(id,name,createdTime,appProperties,size)',pageSize:'1000'});
      if(pageToken)query.set('pageToken',pageToken);
      const r=await (await this.request(ROOT+'/files?'+query)).json();
      for(const f of r.files||[]){
        const p=f.appProperties||{};
        if(f.name!==PREFIX+p.rev+'.json'||!p.rev||!p.created)throw Error('Ukjent skyfil i Kabelkort-mappen. Synkronisering stoppet.');
        const parents=Object.keys(p).filter(k=>/^p\d+$/.test(k)).map(k=>p[k]);
        out.push({id:p.rev,created:p.created,parents,fileId:f.id,size:Number(f.size||0)});
      }
      pageToken=r.nextPageToken;
      if(out.length>MAX_ROWS||out.length===MAX_ROWS&&pageToken)throw Error('Skyhistorikken har nådd 2000 versjoner. Behold lokal backup; automatisk opprydding kommer senere.');
    }while(pageToken);
    if(new Set(out.map(x=>x.id)).size!==out.length)throw Error('Duplikatversjoner i skyen. Ingen data er endret.');
    return out;
  }
  async get(row){
    if(row.size>5*1024*1024)throw Error('Skyfilen er for stor.');
    return (await this.request(ROOT+'/files/'+encodeURIComponent(row.fileId)+'?alt=media')).json();
  }
  async create(snapshot){
    if(snapshot.parents.length>20)throw Error('For mange samtidige konflikter. Eksporter lokal backup.');
    const meta={name:PREFIX+snapshot.id+'.json',parents:['appDataFolder'],mimeType:'application/json',appProperties:{rev:snapshot.id,created:snapshot.created}};
    snapshot.parents.forEach((v,i)=>meta.appProperties['p'+i]=v);
    const boundary='kb_'+crypto.randomUUID();
    const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(snapshot)+'\r\n--'+boundary+'--\r\n';
    return (await this.request(UPLOAD+'/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
  }
}
