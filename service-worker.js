const PREFIX='kabelkort-'+new URL(self.registration.scope).pathname+'-';
const CACHE=PREFIX+'v3.4.0';
const FILES=[
  "./",
  "./index.html",
  "./css/app.css",
  "./manifest.json",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./js/ai/controller.js",
  "./js/ai/profiles.js",
  "./js/icons/catalog.js",
  "./js/icons/catalog-ui.js",
  "./js/ai/parser.js",
  "./js/ai/prompt.js",
  "./js/app.js",
  "./js/cad/geometry.js",
  "./js/cad/packing.js",
  "./js/cad/preview.js",
  "./js/config.js",
  "./js/design/editor.js",
  "./js/design/layout.js",
  "./js/design/margins.js",
  "./js/design/renderer.js",
  "./js/export/models.js",
  "./js/export/share.js",
  "./js/export/zip.js",
  "./js/icons/custom.js",
  "./js/icons/bitmap.js",
  "./js/icons/registry.js",
  "./js/library/templates.js",
  "./js/printer/bluetooth.js",
  "./js/printer/cat.js",
  "./js/storage/state.js",
  "./js/storage/state-guard.js",
  "./js/storage/cloud-model.js",
  "./js/storage/cloud-sync.js",
  "./js/storage/recovery.js",
  "./js/storage/drive-api.js",
  "./js/storage/drive-config.js",
  "./js/ui.js",
  "./PRIVACY.md",
  "./SECURITY.md",
  "./assets/fonts/barlow-condensed.ttf",
  "./assets/fonts/bebas-neue.ttf",
  "./assets/fonts/caveat.ttf",
  "./assets/fonts/dm-mono.ttf",
  "./assets/fonts/inter.ttf",
  "./assets/fonts/lora.ttf",
  "./assets/fonts/nunito.ttf",
  "./assets/fonts/playfair-display.ttf",
  "./js/design/quick-editor.js",
  "./js/design/text-format.js",
  "./js/fonts/cloud-assets.js",
  "./js/fonts/model.js",
  "./js/fonts/store.js",
  "./js/fonts/ui.js"
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(p=>new Request(p,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  const url=new URL(e.request.url);
  const scope=new URL(self.registration.scope);
  if(!url.pathname.startsWith(scope.pathname))return;
  if(e.request.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html')){e.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(e.request)));return;}
  if(FILES.some(p=>new URL(p,scope).href===url.origin+url.pathname))e.respondWith(caches.open(CACHE).then(c=>c.match(url.origin+url.pathname)).then(r=>r||fetch(e.request)));
});
