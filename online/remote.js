// The online collection: records and photos in Supabase, reachable only for the collector who is signed in.
{
const C=window.CONFIG,sb=C.url&&C.key?supabase.createClient(C.url,C.key,{auth:{storageKey:'minerals-online',detectSessionInUrl:false}}):null;
const ok=r=>{if(r.error)throw Object.assign(new Error(r.error.message),{code:r.error.code||r.error.statusCode||r.error.status});return r.data};
const parts=path=>{const i=path.indexOf('/');return {col:path.slice(0,i),id:path.slice(i+1)}};
let uid='';
const file=id=>`${uid}/${id}.jpg`,shelf=()=>'minerals-photos-'+uid;
// Photos never change once they are stored, so a copy on the device saves downloading them again.
const keep=async f=>{try{return 'caches'in window?await f(await caches.open(shelf())):null}catch(e){console.warn(e);return null}};
// A copy of the records on the device, so that opening the app only fetches what changed. It goes away on signing out.
const store=(write,f)=>new Promise((yes,no)=>{const r=indexedDB.open('minerals-online',1);r.onupgradeneeded=()=>r.result.createObjectStore('copy');r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const d=r.result,x=d.transaction('copy',write?'readwrite':'readonly'),q=f(x.objectStore('copy'));x.oncomplete=()=>{d.close();yes(q.result)};x.onabort=x.onerror=()=>{d.close();no(x.error)}}});
const slot=id=>new URL('photo/'+id,location.href.split('#')[0]).href;
window.REMOTE={
  ready:!!sb,
  async user(){const {data}=await sb.auth.getSession(),u=data.session?.user;uid=u?.id||'';return u||null},
  async signIn(email,password){const u=ok(await sb.auth.signInWithPassword({email,password})).user;uid=u.id;return u},
  async signOut(){try{await caches.delete(shelf())}catch{}try{await store(true,s=>s.clear())}catch{}await sb.auth.signOut({scope:'local'})},
  onSignOut(f){sb.auth.onAuthStateChange(e=>{if(e==='SIGNED_OUT')setTimeout(f)})},
  // The old password is checked first, so someone who finds the app open can't take over the login.
  async password(email,old,next){ok(await sb.auth.signInWithPassword({email,password:old}));ok(await sb.auth.updateUser({password:next}))},
  async copy(){try{const c=await store(false,s=>s.get(uid));return c?.format===1?c:null}catch(e){console.warn(e);return null}},
  async keepCopy(c){try{await store(true,s=>s.put({format:1,...c},uid))}catch(e){console.warn(e)}},
  stamp:async()=>ok(await sb.rpc('collection_stamp')),
  async all(since){ // the server gives at most 1000 records at a time
    const out=[];let n;
    do{let q=sb.from('records').select('col,id,data,changed_at').order('col').order('id');if(since)q=q.gt('changed_at',since);
      const r=ok(await q.range(out.length,out.length+999));n=r.length;for(const x of r)out.push([x.col+'/'+x.id,x.data,x.changed_at])}while(n);
    return out;
  },
  async get(path){const p=parts(path);return ok(await sb.from('records').select('data').eq('col',p.col).eq('id',p.id).maybeSingle())?.data||null},
  async set(path,data){ok(await sb.from('records').upsert({user_id:uid,...parts(path),data}))},
  async setMany(list){ok(await sb.from('records').upsert(list.map(([k,data])=>({user_id:uid,...parts(k),data}))))},
  async patch(path,data){const p=parts(path);if(!ok(await sb.rpc('patch_record',{p_col:p.col,p_id:p.id,p_data:data})))throw new Error('gone')},
  async del(path){const p=parts(path);ok(await sb.from('records').delete().eq('col',p.col).eq('id',p.id))},
  async replace(list){ok(await sb.rpc('replace_records',{p_rows:list.map(([k,data])=>({...parts(k),data}))}))},
  async blob(id){
    const had=await keep(c=>c.match(slot(id)));if(had)return had.blob();
    const r=await sb.storage.from('photos').download(file(id));
    if(r.error){if([400,404].includes(+(r.error.status||r.error.originalError?.status)))return null;throw r.error}
    await keep(c=>c.put(slot(id),new Response(r.data,{headers:{'Content-Type':'image/jpeg'}})));return r.data;
  },
  async setBlob(id,blob){ok(await sb.storage.from('photos').upload(file(id),new Blob([blob],{type:'image/jpeg'}),{contentType:'image/jpeg'}))},
  async delBlobs(ids){for(let i=0;i<ids.length;i+=100)ok(await sb.storage.from('photos').remove(ids.slice(i,i+100).map(file)));await keep(c=>Promise.all(ids.map(i=>c.delete(slot(i)))))},
  async blobIds(){const out=[];let r;do{r=ok(await sb.storage.from('photos').list(uid,{limit:1000,offset:out.length}));out.push(...r)}while(r.length===1000);return out.map(x=>x.name.replace(/\.jpg$/,''))},
};
}
