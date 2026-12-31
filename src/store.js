// Everything is kept on this device, in the browser's own database: "docs" holds the records, "blobs" the photos.
{
let dbp;
const open=()=>dbp??=new Promise((ok,no)=>{
  const r=indexedDB.open('mineral-collection',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};
  r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();r.result.onclose=()=>{dbp=null};ok(r.result)};
  r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'));
}).catch(e=>{dbp=null;throw e});
// Runs f(store) in one transaction and waits until it is really written.
async function tx(name,write,f){
  const d=await open();
  return new Promise((ok,no)=>{let q;const x=d.transaction(name,write?'readwrite':'readonly');
    x.oncomplete=()=>ok(q?.result);x.onabort=x.onerror=()=>no(x.error||new Error('storage'));q=f(x.objectStore(name))});
}
const chan='BroadcastChannel'in window?new BroadcastChannel('mineral-collection'):null;
const tell=()=>chan?.postMessage(1);
window.STORE={
  async all(){let k,v;await tx('docs',0,s=>{k=s.getAllKeys();v=s.getAll()});return k.result.map((x,i)=>[x,v.result[i]])},
  async set(path,data){await tx('docs',1,s=>s.put(structuredClone(data),path));tell()},
  async del(path){await tx('docs',1,s=>s.delete(path));tell()},
  // Swaps all records in one go: either everything is replaced, or nothing.
  async replace(list){await tx('docs',1,s=>{s.clear();for(const [k,v] of list)s.put(v,k)});tell()},
  onOther(f){if(chan)chan.onmessage=f},
  blobIds:()=>tx('blobs',0,s=>s.getAllKeys()),
  blob:async id=>{const b=await tx('blobs',0,s=>s.get(id));return b?new Blob([b],{type:'image/jpeg'}):null},
  async setBlob(id,blob){const b=await blob.arrayBuffer();await tx('blobs',1,s=>s.put(b,id))},
  delBlob:id=>tx('blobs',1,s=>s.delete(id)),
};
}
