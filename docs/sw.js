// Keeps the app itself on the device, so it opens without internet. VERSION and FILES are filled in by build.py.
const VERSION='2ebe083e68ab',FILES=["app.css", "app.js", "currency.js", "data.js", "figtree-latin-ext-wght-normal.woff2", "figtree-latin-wght-normal.woff2", "formula.js", "gabarito-latin-700-normal.woff2", "gabarito-latin-ext-700-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "./", "jspdf.js", "labelfonts.js", "labels.js", "locality.js", "manifest.webmanifest", "mobile.css", "store.js", "text-mobile.js", "text.js", "zip.js"];
const PRE='minerals-',NAME=PRE+VERSION;
addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PRE)&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('message',e=>{if(e.data==='update')skipWaiting()});
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith(new URL('online/',location.href).pathname))return; // online/ is a separate app
  e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
