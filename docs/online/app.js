'use strict';
{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const mem={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
let made=0;const newId=p=>p+Date.now().toString(36)+(made++).toString(36).padStart(4,'0')+Math.random().toString(36).slice(2,7).padEnd(5,'0'); // the counter keeps thousands of ids made in one moment apart

/* ---------- language ---------- */
let lang=mem.get('min.lang')||((/^(nl|it)/i.exec(navigator.language)||['en'])[0].toLowerCase());
const LC={en:'en-GB',nl:'nl-BE',it:'it-IT'};
if(!TEXT[lang])lang='en';
const t=(k,v={})=>String(TEXT[lang][k]??k).replace(/\{(\w)\}/g,(_,x)=>v[x]??'');
const code=(set,k)=>set==='cls'?TEXT[lang].cls_c[k]??k:codeItem(set,k).name;
const cmp=(a,b)=>String(a).localeCompare(String(b),lang,{numeric:true,sensitivity:'base'});
const regions={};
const CN=new Map(COUNTRIES);
const country=c=>{ if(!c)return '';if(c==='MOON')return {en:'Moon',nl:'Maan',it:'Luna'}[lang]; if(lang==='en')return CN.get(c)||c;
  try{const r=regions[lang]??=new Intl.DisplayNames([lang],{type:'region',fallback:'none'});return r.of(c)||CN.get(c)||c}catch{return CN.get(c)||c} };

/* ---------- storage: the online collection of whoever is signed in, see remote.js ---------- */
const COLS=['specimens','minerals','localities','people','shops','sources','statuses','sizes'];
const rows=Object.fromEntries(COLS.map(c=>[c,new Map()])),nums=new Map(),when=new Map(); // when: moment of the last change to each specimen
let me=null, ready=false, since='', seen='';
const holder=c=>c==='numbers'?nums:rows[c];
async function put(col,id,data){
  if(!me)throw new Error('signed out');
  await REMOTE.set(col+'/'+id,data);
  holder(col).set(id,data);if(col==='specimens')when.set(id,Date.now());else if(col!=='numbers')rebuild();
}
async function drop(col,id){
  if(!me)throw new Error('signed out');
  await REMOTE.del(col+'/'+id);
  rows[col].delete(id);if(col!=='specimens')rebuild();
}
function take(list,all){
  if(all){for(const c of COLS)rows[c].clear();nums.clear();when.clear();since=''}
  for(const [k,v,at] of list){const i=k.indexOf('/'),c=k.slice(0,i),id=k.slice(i+1);holder(c)?.set(id,v);if(c==='specimens')when.set(id,Date.parse(at));if(at>since)since=at}
  rebuild();
}
// Fetches what changed elsewhere, for example on the phone. True when something did.
let syncing=null;
const sync=()=>syncing??=(async()=>{
  const st=await REMOTE.stamp();if(st===seen)return false;
  const total=()=>nums.size+COLS.reduce((a,c)=>a+rows[c].size,0);
  // One minute of overlap: something saved elsewhere at the same moment can arrive slightly late.
  if(since)take(await REMOTE.all(new Date(Date.parse(since)-60000).toISOString()));
  if(!since||total()!==parseInt(st,10))take(await REMOTE.all(),true); // something was deleted elsewhere, or this is the first time
  seen=st;copySoon();return true;
})().finally(()=>{syncing=null});
let copyT;
const copySoon=()=>{clearTimeout(copyT);copyT=setTimeout(()=>{if(me&&ready)REMOTE.keepCopy({since,seen,list:[...COLS.map(c=>[c,rows[c]]),['numbers',nums]].flatMap(([c,m])=>[...m].map(([id,v])=>[c+'/'+id,v,c==='specimens'?when.get(id):0]))})},2000)};
async function takeCopy(){
  const c=await REMOTE.copy();if(!c?.since)return;
  take(c.list,true);since=c.since;seen=c.seen;for(const [k,,at] of c.list)if(k.startsWith('specimens/'))when.set(k.slice(10),at);
}
// Highest number ever used. The "numbers" collection remembers it after a specimen is deleted or re-identified.
async function highest(key){
  await sync();let hi=0;for(const [k,x] of nums)if(real(k)===key)hi=Math.max(hi,x.last||0);
  for(const s of rows.specimens.values())if(key==='_all')hi=Math.max(hi,s.nr);else if(s.m===key)hi=Math.max(hi,s.n);
  return hi;
}
const remember=(key,last)=>put('numbers',key,{last});

/* ---------- code lists: built-in entries from text.js, plus what you add or change ---------- */
const LISTS=['minerals','localities','sources','people','shops','statuses','sizes','crystals','currencies'];
const SETCOL={src:'sources',status:'statuses',size:'sizes'},COLSET={sources:'src',statuses:'status',sizes:'size'};
const docId=k=>k==='?'?'_q':k;       // "?" can't be a document name
function codeItem(set,k){
  const d=rows[SETCOL[set]].get(docId(k)),e=TEXT.en[set+'_c'][k],n=TEXT.nl[set+'_c'][k],i=TEXT.it[set+'_c'][k]; // an entry renamed before Italian existed keeps its new name
  const x={id:k,code:d?.code??k,en:d?d.en:e,nl:d?d.nl:n,it:d?d.it??(d.en===e&&d.nl===n?i:''):i,limits:d?.limits||'',out:d?!!d.out:set==='status'&&k==='W',also:CODE_ALSO[set]?.[k]||'',builtin:e!==undefined};
  x.name=x[lang]||x.en||x.nl||x.it||k;return x;
}
const codeItems=set=>{const b=Object.keys(TEXT.en[set+'_c']),own=[...rows[SETCOL[set]].keys()].filter(k=>k!=='_q'&&!b.includes(k));
  return [...b.filter(k=>k!=='?'),...own,'?'].map(k=>codeItem(set,k))};
const codeLabel=x=>x.code==='?'?x.name:`${x.name} (${x.code})`;
const isOut=s=>codeItem('status',s.status).out;
const CUR=new Map(CURRENCIES.map(([c,en,nl])=>[c,{en,nl}]));
let curIt;const curName=c=>{const x=CUR.get(c);if(!x)return '';if(lang!=='it')return x[lang];try{curIt??=new Intl.DisplayNames(['it'],{type:'currency',fallback:'none'});return curIt.of(c)||x.en}catch{return x.en}};
function curOpts(sel){
  const first=[...new Set(['EUR','USD','GBP',...[...rows.specimens.values()].map(s=>s.cur),sel])].filter(Boolean),o=c=>`<option value="${esc(c)}"${c===sel?' selected':''}>${esc([c,curName(c)].filter(Boolean).join(' – '))}</option>`;
  return first.map(o).join('')+'<hr>'+[...CUR.keys()].filter(c=>!first.includes(c)).map(o).join('');
}

/* ---------- reference data ---------- */
const baseMin=new Map(), mainByName=new Map();
for(const [id,name,variety,strunz,formula,group] of MINERALS)if(!variety){baseMin.set(id,{id,name,strunz,formula,group});if(!mainByName.has(name))mainByName.set(name,id)}
for(const [id,name,variety,strunz,formula,group] of MINERALS)if(variety)baseMin.set(id,{id,name:variety,parent:mainByName.get(name),strunz,formula,group});
for(const [id,cs] of CRYSTAL)if(baseMin.has(id))baseMin.get(id).cs=cs;
for(const [id,tl,fr] of TYPELOC)if(baseMin.has(id))Object.assign(baseMin.get(id),{tl,fr:fr||[]});
const baseLoc=new Map(LOCALITIES.map(([id,name,cc,full])=>[id,{id,name,cc,full}]));
let MIN,LOC;
// An own entry that says the same as a built-in one (it was added before the built-in list had it) counts as the built-in one.
// twin: own id -> built-in id. The stored entry stays as it is; specimens point to the built-in id from their next change on.
let twin=new Map(),known;
const real=id=>twin.get(id)||id;
function findTwins(){
  twin=new Map();const own=(col,base)=>[...rows[col]].filter(([id])=>!base.has(id)),M=own('minerals',baseMin),L=own('localities',baseLoc);if(!M.length&&!L.length)return;
  const key=(...x)=>x.map(y=>fold(y||'').trim()).join('|');
  if(!known){known={m:new Map(),l:new Map()};for(const m of baseMin.values()){const k=key(m.name,m.parent);if(!known.m.has(k))known.m.set(k,m.id)}for(const l of baseLoc.values()){const k=key(l.name,l.full);if(!known.l.has(k))known.l.set(k,l)}}
  for(const [id,d] of L){const b=known.l.get(key(d.name,d.full));if(b&&(b.cc===d.cc||!d.cc||d.cc==='XX'))twin.set(id,b.id)}
  for(const varieties of [false,true])for(const [id,d] of M)if(!!d.parent===varieties){const b=known.m.get(key(d.name,d.parent&&real(d.parent)));if(b)twin.set(id,b)}
  if(twin.size)for(const [id,s] of rows.specimens)if(twin.has(s.m)||twin.has(s.v)||twin.has(s.loc)||s.comp?.some(c=>twin.has(c)))rows.specimens.set(id,{...s,m:real(s.m),v:real(s.v),loc:real(s.loc),comp:(s.comp||[]).map(real)});
}
function rebuild(){
  findTwins();
  MIN=new Map(baseMin);MIN.set('unknown',{id:'unknown',name:'',unknown:1,strunz:'',formula:''});
  for(const [id0,d0] of rows.minerals){const id=real(id0),b=baseMin.get(id);if(id!==id0&&rows.minerals.has(id))continue;
    const d={...d0};if(id!==id0)for(const f in d)if(d[f]===''||d[f]==null||(Array.isArray(d[f])&&!d[f].length))delete d[f];   // what the own entry leaves open comes from the built-in one
    if(d.parent)d.parent=real(d.parent);for(const f of ['tl','fr'])if(Array.isArray(d[f]))d[f]=d[f].map(real);
    MIN.set(id,{...(id!==id0?b:{group:b?.group,cs:b?.cs,tl:b?.tl,fr:b?.fr}),...d,id})}
  LOC=new Map(baseLoc);
  for(const [id,d] of rows.localities)if(!twin.has(id))LOC.set(id,{...d,id});
}
rebuild();
const mname=id=>{const m=MIN.get(id);return !m?'':m.unknown?t('unknown'):m.name};
const main=s=>MIN.get(s.m)||{}, vari=s=>s.v?MIN.get(s.v):null;
const title=s=>s.v?mname(s.v):mname(s.m)||'?';
const strunz=s=>vari(s)?.strunz||main(s).strunz||'';
const cls=x=>/^[1-9]/.test(x)?x[0]:'0';
const tag=s=>{const z=strunz(s);return z?z+'_'+s.n:'–_'+s.n};
// Crystal system in words: "mon./ps'hex." is monoclinic, pseudohexagonal; "hex./trig." is hexagonal or trigonal.
const crystal=c=>String(c||'').split('/').filter(Boolean).map((p,i)=>{const m=/^(ps')?([a-z]+)\.?(\?)?$/.exec(p.trim()),n=m&&TEXT[lang].cs_c[m[2]];
  return !n?(i?' / ':'')+p:(i?m[1]?', ':t('cs_or'):'')+(m[1]?t('cs_ps'):'')+n+(m[3]?', '+t('cs_unsure'):'')}).join('');
const crystalOf=s=>vari(s)?.cs||main(s).cs||'';
// TL when the specimen comes from a type locality of its mineral or variety, FRL for the first recorded occurrence.
const typePlaces=(s,k)=>[...new Set([...(vari(s)?.[k]||[]),...(main(s)[k]||[])])].filter(i=>LOC.has(i));
const typeFlag=s=>{const l=LOC.get(s.loc);if(!l)return '';const at=k=>typePlaces(s,k).some(i=>i===s.loc||samePlace(LOC.get(i),l));return at('tl')?'TL':at('fr')?'FRL':''};
const pname=(col,id)=>rows[col].get(id)?.name||'';
const formula=formulaHTML;

/* ---------- crystal drawings, one habit and colour per Strunz class ---------- */
const HUE={0:'#a39a9d',1:'#d9a21b',2:'#6f7c8c',3:'#8b5fbf',4:'#b5442e',5:'#e08a3c',6:'#4f9fd0',7:'#1f9e8e',8:'#d65a86',9:'#a06a1e'};
const SHAPE={ // polygon points and shade: positive = lighter, negative = darker
 1:[['30,8 12,20 24,30',.35],['30,8 24,30 44,24',.15],['12,20 24,30 14,44',.05],['24,30 44,24 40,46',-.12],['24,30 14,44 40,46',-.05],['44,24 52,38 40,46',-.28]],
 2:[['30,8 52,18 31,30 9,19',.35],['9,19 31,30 31,54 9,42',0],['31,30 52,18 52,41 31,54',-.28]],
 3:[['30,5 8,30 25,36',.35],['30,5 25,36 52,30',.1],['8,30 25,36 30,55',-.08],['25,36 52,30 30,55',-.3]],
 8:[['9,28 20,14 43,12 52,24 42,38 19,40',.32],['9,28 19,40 19,50 9,38',.02],['19,40 42,38 42,48 19,50',-.1],['42,38 52,24 52,34 42,48',-.3]],
 5:[['20,12 53,9 41,24 8,28',.35],['8,28 41,24 44,48 12,52',0],['41,24 53,9 55,33 44,48',-.28]],
 6:[['6,30 25,12 55,20 36,39',.35],['6,30 36,39 36,49 6,40',0],['36,39 55,20 55,30 36,49',-.28]],
 7:[['15,13 35,8 47,16 27,22',.35],['15,13 27,22 27,54 15,44',.05],['27,22 47,16 47,47 27,54',-.25]],
 4:[['30,3 14,20 26,25',.35],['30,3 26,25 45,20',.08],['14,20 26,25 26,56 14,49',.15],['26,25 45,20 45,49 26,56',-.26]],
 9:[['28,6 12,26 20,48 34,30',.28],['28,6 34,30 48,28',.08],['34,30 48,28 42,50 20,48',-.2],['20,48 42,50 30,55',-.34]]};
SHAPE[0]=SHAPE[1];
const gem=c=>`<svg viewBox="0 0 60 60" aria-hidden="true">${SHAPE[c].map(([p,s])=>`<polygon points="${p}" fill="${HUE[c]}" stroke="${HUE[c]}" stroke-width=".6"/><polygon points="${p}" fill="${s<0?'#1a0510':'#fff'}" opacity="${Math.abs(s)}"/>`).join('')}</svg>`;

/* ---------- small helpers ---------- */
let toastT;
const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),3200)};
const note=k=>{const e=$('#note');e.hidden=!k;e.dataset.k=k||'';e.textContent=k?t(k):''};
const opts=(list,sel)=>list.map(([v,l])=>`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(l)}</option>`).join('');
const codeOpts=(set,sel,blank)=>opts([...(blank?[['',t('choose')]]:[]),...codeItems(set).map(x=>[x.id,codeLabel(x)])],sel);
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
const field=(id,label,inner,hint,wide)=>`<div class="f${wide?' w':''}"><label for="${id}">${esc(t(label))}</label>${inner}${hint?`<p class="hint">${esc(t(hint))}</p>`:''}<p class="err" id="e-${id}" role="alert" hidden></p></div>`;
const showErr=(id,k)=>{const e=$('#e-'+id);if(e){e.textContent=k?t(k):'';e.hidden=!k}};

/* ---------- search in the reference lists ---------- */
function searchList(kind,q,limit){
  const f=fold(q.trim());let src;
  if(kind==='minerals'||kind==='mains')src=[...MIN.values()].filter(m=>kind==='minerals'||(!m.parent&&!m.unknown));
  else if(kind==='localities')src=[...LOC.values()];
  else if(COLSET[kind])src=codeItems(COLSET[kind]);
  else if(kind==='crystals')src=CRYSTALS.map(c=>({id:c,code:c,name:crystal(c)}));
  else if(kind==='currencies')src=[...CUR.keys()].map(c=>({id:c,code:c,name:curName(c)}));
  else src=[...rows[kind]].map(([id,d])=>({...d,id}));
  const hit=[];
  for(const x of src){
    const n=fold(x.unknown?t('unknown'):x.name);let r=9;
    if(!f)r=x.unknown?-1:0;
    else if(n===f)r=0;else if(n.startsWith(f))r=1;else if(n.includes(' '+f)||n.includes('-'+f))r=2;else if(n.includes(f))r=3;
    else if(kind==='localities'&&(fold(x.full).includes(f)||fold(country(x.cc)).includes(f)))r=4;
    else if(kind==='minerals'&&x.strunz&&x.strunz.toLowerCase().startsWith(f))r=4;
    if(f&&x.also&&fold(x.also)===f)r=0;
    if(f&&x.code&&fold(x.code).startsWith(f))r=Math.min(r,fold(x.code)===f?0:1);
    if(r<9)hit.push([r+(x.parent?.1:0)+(x.group?.3:0)+(f?Math.min(n.length,50)/100:0),x]);
  }
  if((!COLSET[kind]&&kind!=='crystals')||f)hit.sort((a,b)=>a[0]-b[0]||cmp(a[1].name,b[1].name));
  return {total:hit.length,items:hit.slice(0,limit).map(h=>h[1]),exact:hit.some(h=>fold(h[1].name)===f)};
}
const sub=(kind,x)=>kind==='localities'?x.full||country(x.cc):kind==='minerals'||kind==='mains'?[x.parent?t('variety',{m:mname(x.parent)}):'',x.group?t('group'):'',x.strunz].filter(Boolean).join(', '):x.code?[x.code,x.also?t('also',{c:x.also}):'',x.limits,x.out?t('out_s'):''].filter(Boolean).join(', '):'';
const subH=(kind,x)=>[esc(sub(kind,x)),x.formula?formula(x.formula):''].filter(Boolean).join(' · ');

/* ---------- search box with suggestions ---------- */
function combo(box,{id,kind,pick,create}){
  box.className='cb';
  box.innerHTML=`<input id="${id}" type="text" role="combobox" autocomplete="off" aria-expanded="false" aria-controls="${id}-l" aria-autocomplete="list"><ul id="${id}-l" role="listbox" hidden></ul>`;
  const inp=$('input',box),ul=$('ul',box);let items=[],at=-1;
  const close=()=>{ul.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');at=-1};
  const mark=()=>{$$('li',ul).forEach((l,i)=>l.setAttribute('aria-selected',i===at));const l=ul.children[at];if(l){inp.setAttribute('aria-activedescendant',l.id);l.scrollIntoView({block:'nearest'})}};
  const open=()=>{
    const q=inp.value.trim(),r=searchList(kind,q,40);items=r.items.map(x=>({x}));
    if(q&&create&&!r.exact)items.push({q});
    ul.innerHTML=items.map((o,i)=>o.x?`<li role="option" id="${id}-${i}" data-i="${i}">${esc(o.x.unknown?t('unknown'):o.x.name)}<small>${subH(kind,o.x)}</small></li>`:`<li role="option" class="new" id="${id}-${i}" data-i="${i}">${esc(t('addnew',{q}))}</li>`).join('')||`<li>${esc(t('nores'))}</li>`;
    ul.hidden=false;inp.setAttribute('aria-expanded','true');at=q&&items.length?0:-1;mark();
  };
  const choose=i=>{const o=items[i];if(!o)return;close();o.x?pick(o.x):create(o.q)};
  inp.addEventListener('input',open);inp.addEventListener('focus',open);
  inp.addEventListener('blur',()=>setTimeout(close,150));
  ul.addEventListener('pointerdown',e=>e.preventDefault());
  ul.addEventListener('click',e=>{const l=e.target.closest('li[data-i]');if(l)choose(+l.dataset.i)});
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(ul.hidden)return open();at=(at+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;mark()}
    else if(e.key==='Enter'){e.preventDefault();if(!ul.hidden)choose(at)}
    else if(e.key==='Escape'&&!ul.hidden){e.preventDefault();e.stopPropagation();close()}
  });
}

/* ---------- photos: files in the private photo store, their ids on the specimen ---------- */
// A specimen holds photos:[{i: photo, s: small copy, f: the whole photo when i is a crop of it}] and main: the id of the main photo.
const assets={
  async upload(blob){const id=newId('p');await REMOTE.setBlob(id,blob);return {id}},
  async delete(ids){await REMOTE.delBlobs(ids);for(const i of ids)if(urls.has(i)){URL.revokeObjectURL(urls.get(i));urls.delete(i)}}
};
// Photos are fetched when an <img data-b="id"> appears on the screen.
const urls=new Map();
async function show(img){
  const id=img.dataset.b;let u=urls.get(id);
  if(!u)try{const b=await REMOTE.blob(id);if(b){u=urls.get(id)||URL.createObjectURL(b);urls.set(id,u)}}catch(e){console.warn(e)}
  if(u)img.src=u;else if(img.dataset.c&&img.isConnected)img.outerHTML=gem(img.dataset.c);
}
const near=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){near.unobserve(e.target);show(e.target)}},{rootMargin:'400px'});
new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.nodeType===1)for(const i of [...(n.matches('img[data-b]')?[n]:[]),...n.querySelectorAll('img[data-b]')])urls.has(i.dataset.b)?i.src=urls.get(i.dataset.b):near.observe(i)}).observe(document.body,{childList:true,subtree:true});
const photosOf=s=>(Array.isArray(s?.photos)?s.photos:[]).filter(p=>p&&/^[\w-]+$/.test(p.i));
const mainPhoto=s=>{const p=photosOf(s);return p.find(x=>x.i===s.main)||p[0]};
const src=(p,small)=>small&&/^[\w-]+$/.test(p.s||'')?p.s:p.i;
const erase=async list=>{const ids=list.flatMap(p=>[p.i,p.s,p.f]).filter(Boolean);if(ids.length)try{await assets.delete(ids)}catch(e){console.warn(e)}};
let turn=Promise.resolve();                 // changes to photo lists run one after another
const inTurn=f=>{const r=turn.then(f);turn=r.catch(()=>{});return r};
// "s:<id>" is a saved specimen, whose photos are saved at once; "d:new" is the form for a new one, saved with the form.
// Phone and computer can be open together: read the stored specimen first and write only the fields that change.
const stored=id=>REMOTE.get('specimens/'+id);
const patch=async(id,x)=>{await REMOTE.patch('specimens/'+id,x);const s=rows.specimens.get(id);if(s){rows.specimens.set(id,{...s,...x});when.set(id,Date.now())}};
const phHolder=k=>k==='d:new'?drafts.new:rows.specimens.get(k.slice(2));
const phChange=(k,f)=>inTurn(async()=>{
  const h=k==='d:new'?drafts.new:await stored(k.slice(2));if(!h)throw new Error('gone');
  const n=f({photos:photosOf(h),main:h.main||''});if(!n.photos.some(p=>p.i===n.main))n.main=n.photos[0]?.i||'';
  if(k==='d:new')Object.assign(h,n);else await patch(k.slice(2),n);
});
const jobs=new Map();let armed='';
// rect: the part to keep, [left, top, width, height] as fractions of the photo
async function shrink(file,max,q,rect){
  const bmp=await createImageBitmap(file,{imageOrientation:'from-image'}),[rx,ry,rw,rh]=rect||[0,0,1,1],W=bmp.width*rw,H=bmp.height*rh,z=Math.min(1,max/Math.max(W,H)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(W*z));c.height=Math.max(1,Math.round(H*z));
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(bmp,bmp.width*rx,bmp.height*ry,W,H,0,0,c.width,c.height);bmp.close();
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('encode')),'image/jpeg',q));
}
const send=async blob=>{for(let i=0;;i++)try{return (await assets.upload(blob)).id}catch(e){if(i>1||e?.code)throw e;await new Promise(r=>setTimeout(r,1500))}}; // a phone on the move often loses its connection for a moment
async function addPhotos(k,files,rect){     // rect: crop of a single photo just taken
  files=files.map(f=>({f,rect}));
  let j=jobs.get(k);
  if(j?.on){j.q.push(...files);j.total+=files.length;return drawPhotos()}
  j={q:[...files],total:files.length,done:0,errs:[],on:true};jobs.set(k,j);const holder=k==='d:new'?drafts.new:null;
  while(j.q.length){
    const {f,rect}=j.q.shift();drawPhotos();let full,small,whole;const p={};
    try{full=await shrink(f,2000,.86,rect);small=await shrink(f,480,.8,rect);if(rect)whole=await shrink(f,2000,.86)}catch(e){console.warn(e);j.errs.push(t('p_type',{n:f.name}));j.done++;continue}
    try{p.i=await send(full);p.s=await send(small);if(whole)p.f=await send(whole);
      if(holder&&drafts.new!==holder)throw new Error('gone');
      await phChange(k,x=>({photos:[...x.photos,p],main:x.main}));
    }catch(e){console.error(e);if(p.i)erase([p]);if(e?.message!=='gone')j.errs.push(t('p_err',{n:f.name}))}
    j.done++;
  }
  j.on=false;drawPhotos();if(k[0]==='s')refresh();
}
// The crop screen. Gives [left, top, width, height], 'all' for the whole photo, or null for no change (fresh: for not keeping the photo).
function cropBox(blob,fresh){return new Promise(done=>{
  const d=$('#dlg'),url=URL.createObjectURL(blob);let r=[0,0,1,1],out=fresh?'all':null;d.className='view crop';
  d.innerHTML=`<h2>${esc(t('cr_h'))}</h2><p class="hint">${esc(t('cr_p'))} ${esc(t('cr_keep'))}</p><div class="cw"><div class="cs"><img alt=""><div class="cm"><i></i></div><div class="cf">${[0,1,2,3].map(n=>`<button type="button" class="c${n}" data-n="${n}" aria-label="${esc(t('cr_c',{n:n+1}))}"></button>`).join('')}</div></div></div><div class="row"><button type="button" class="b pri" id="cr-ok">${esc(t('save'))}</button><button type="button" class="b" id="cr-no">${esc(t(fresh?'cr_no':'cancel'))}</button></div>`;
  const img=$('img',d),box=$('.cf',d),hole=$('.cm i',d);
  const show=()=>{for(const e of [box,hole])e.style.cssText=`left:${r[0]*100}%;top:${r[1]*100}%;width:${r[2]*100}%;height:${r[3]*100}%`};
  const least=()=>{const b=img.getBoundingClientRect();return [Math.min(1,Math.max(.05,48/(b.width||1))),Math.min(1,Math.max(.05,48/(b.height||1)))]};
  const lim=(x,a,b)=>Math.min(b,Math.max(a,x));
  // n: corner 0 top left, 1 top right, 2 bottom left, 3 bottom right, null = the whole frame; from: frame at the start; dx, dy: fractions
  const move=(n,from,dx,dy)=>{let [x,y,w,h]=from;const [mw,mh]=least();
    if(n==null){x=lim(x+dx,0,1-w);y=lim(y+dy,0,1-h)}
    else{const R=x+w,B=y+h;if(n%2)w=lim(w+dx,mw,1-x);else{x=lim(x+dx,0,R-mw);w=R-x}if(n>1)h=lim(h+dy,mh,1-y);else{y=lim(y+dy,0,B-mh);h=B-y}}
    r=[x,y,w,h];show()};
  let drag=null;
  box.onpointerdown=e=>{if(drag)return;e.preventDefault();const n=e.target.dataset.n;drag={id:e.pointerId,n:n==null?null:+n,x:e.clientX,y:e.clientY,from:r};box.setPointerCapture(e.pointerId);if(n!=null)e.target.focus()};
  box.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const b=img.getBoundingClientRect();move(drag.n,drag.from,(e.clientX-drag.x)/b.width,(e.clientY-drag.y)/b.height)};
  box.onpointerup=box.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
  box.onkeydown=e=>{const v={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];if(v&&e.target.dataset.n){e.preventDefault();move(+e.target.dataset.n,r,...v)}};
  $('#cr-ok').onclick=()=>{out=r[2]>.995&&r[3]>.995?'all':r;d.close()};
  $('#cr-no').onclick=()=>{out=null;d.close()};
  d.oncancel=e=>{if(fresh)e.preventDefault()};
  d.onclose=()=>{d.onclose=d.oncancel=null;URL.revokeObjectURL(url);d.className='';d.innerHTML='';done(out)};
  img.onerror=()=>{out=fresh?'all':'bad';d.close()};
  show();img.src=url;if(d.open)d.close();d.showModal();
})}
// One photo taken or chosen on the phone: crop it first. Several at once are added as they are.
async function takePhotos(k,files){
  if(!PH||files.length!==1)return addPhotos(k,files);
  const r=await cropBox(files[0],true);if(r)addPhotos(k,files,r==='all'?undefined:r);
}
// Crop a photo that is already there, always starting from the whole photo.
let cropping=false;
async function cropPhoto(k,id){
  const p=photosOf(phHolder(k)).find(x=>x.i===id);if(!p||cropping)return;cropping=true;const q={};
  try{
    const blob=await REMOTE.blob(p.f||p.i).catch(e=>{console.warn(e)});if(!blob)return toast(t('cr_load'));
    const r=await cropBox(blob,false);if(r==='bad')return toast(t('cr_load'));if(!r||(r==='all'&&!p.f))return;
    toast(t('saving'));const part=r==='all'?undefined:r,small=await shrink(blob,480,.8,part);
    if(part){q.i=await send(await shrink(blob,2000,.9,part));q.s=await send(small)}else q.s=await send(small);
    const n=part?{i:q.i,s:q.s,f:p.f||p.i}:{i:p.f,s:q.s};
    await phChange(k,x=>{if(!x.photos.some(y=>y.i===p.i))throw new Error('gone');return {photos:x.photos.map(y=>y.i===p.i?n:y),main:x.main===p.i?n.i:x.main}});
    erase([{i:p.f?p.i:'',s:p.s}]);q.i=q.s='';toast(t('saved2'));
  }catch(e){console.error(e);if(q.i||q.s)erase([q]);toast(t('cr_err'))}
  finally{cropping=false;if(k[0]==='s'&&!key)refresh();else drawPhotos()}
}
function drawPhotos(){
  const box=$('#ph');if(!box)return;const k=box.dataset.k,h=phHolder(k)||{},list=photosOf(h),m=mainPhoto(h),j=jobs.get(k);
  
  const had=document.activeElement?.id;
  box.innerHTML=`<h2>${esc(t('photos'))}</h2>${list.length?`<ul class="phs">${list.map((p,n)=>`<li${p===m?' class="on"':''}><button type="button" class="pv" data-act="zoom" data-p="${esc(p.i)}" aria-label="${esc(t('p_open'))}"><img data-b="${src(p,1)}" alt="" loading="lazy"></button>${p===m?`<b>${esc(t('p_main'))}</b>`:!PH?`<button type="button" class="x" id="pm-${n}" data-act="pmain" data-p="${esc(p.i)}">${esc(t('p_make'))}</button>`:''}<button type="button" class="x" id="pc-${n}" data-act="pcrop" data-p="${esc(p.i)}">${esc(t('p_crop'))}</button>${!PH?`<button type="button" class="x bad" id="pd-${n}" data-act="pdel" data-p="${esc(p.i)}">${esc(t(armed===p.i?'p_sure':'p_del'))}</button>`:''}</li>`).join('')}</ul>`:''}
  ${PH?`<div class="cam"><button type="button" class="b pri" id="p-btn-cam" data-act="pcam">${esc(t('p_cam'))}</button><button type="button" class="b" id="p-btn" data-act="padd">${esc(t('p_pick'))}</button></div><input type="file" id="p-cam" accept="image/*" capture="environment" hidden>`:`<button type="button" class="b" id="p-btn" data-act="padd">${esc(t('p_add'))}</button>`}<input type="file" id="p-file" accept="image/*" multiple hidden><p class="hint">${esc(t('p_hint'))}${k[0]==='s'?' '+esc(t('p_live')):''}</p>
  <p class="cnt" role="status">${j?.on?esc(t('p_busy',{n:Math.min(j.done+1,j.total),t:j.total})):''}</p>${j?.errs.length?`<p class="err" role="alert">${j.errs.map(esc).join('<br>')}</p>`:''}`;
  if(had&&/^p[mdc]-|^p-btn/.test(had))focusSoon(had);
}
// A photo that no longer loads makes way for the drawing (cards) or disappears.
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.c)i.outerHTML=gem(i.dataset.c)},true);
const picture=s=>{const p=mainPhoto(s),c=cls(strunz(s));return p?`<img data-b="${src(p,1)}" data-c="${c}" alt="" loading="lazy">`:gem(c)};

/* ---------- phone view: search, view and add photos ---------- */
const isPhone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=600;
let PH=isPhone&&mem.get('min.full')!=='1',colY=0;
function foot(){
  document.documentElement.classList.toggle('phone',PH);$('#foot').hidden=!isPhone;
  if(isPhone)$('#foot').innerHTML=`${PH?`<p>${esc(t('ph_note'))}</p>`:''}<a class="x" href="#account">${esc(t('navAccount'))}</a><button type="button" class="x" data-act="full">${esc(t(PH?'ph_full':'ph_back'))}</button>`;
}

/* ---------- collection ---------- */
const F0={q:'',status:'in',cls:'',cc:'',sort:'new'};
let F={...F0};let shown=60;
function filtered(){
  const words=fold(F.q).split(/\s+/).filter(Boolean),out=[];
  for(const [id,s] of rows.specimens){
    if(F.status==='in'?isOut(s):F.status!=='all'&&s.status!==F.status)continue;
    if(F.cls&&cls(strunz(s))!==F.cls)continue;
    const l=LOC.get(s.loc);if(F.cc&&l?.cc!==F.cc)continue;
    if(words.length){const h=fold([title(s),mname(s.m),tag(s),'#'+s.nr,l?.name,l?.full,country(l?.cc),...(s.comp||[]).map(mname),s.label,s.notes,s.form,s.minid,pname('people',s.owner),pname('shops',s.place)].join(' '));if(!words.every(w=>h.includes(w)))continue}
    out.push([id,s]);
  }
  const k={new:(a,b)=>b[1].nr-a[1].nr,name:(a,b)=>cmp(title(a[1]),title(b[1]))||a[1].n-b[1].n,strunz:(a,b)=>cmp(tag(a[1]),tag(b[1])),
    place:(a,b)=>cmp(LOC.get(a[1].loc)?.name||'\uffff',LOC.get(b[1].loc)?.name||'\uffff')||b[1].nr-a[1].nr}[F.sort];
  return out.sort(k);
}
function viewCollection(){
  const sel=(id,l,o)=>`<select id="f-${id}" data-f="${id}" aria-label="${esc(t(l))}">${o}</select>`;
  $('#main').innerHTML=`<div id="top"></div><div class="row sp"><h1>${esc(t('navCollection'))}</h1>${PH?'':`<div class="row"><a class="btn" id="imp" href="#import">${esc(t('im_btn'))}</a><button type="button" class="b" data-act="csv" id="csv">${esc(t('csv'))}</button><button type="button" class="b" data-act="swap" id="swap">${esc(t('sw_btn'))}</button></div>`}</div>
  <div class="bar" id="bar"><input class="q" id="f-q" data-f="q" type="search" value="${esc(F.q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}">
  ${PH?`<details class="flt"${F.status!=='in'||F.cls||F.cc?' open':''}><summary>${esc(t('flt'))}</summary><div>`:''}${sel('status','status_l',opts([['in',t('f_in')],...codeItems('status').map(x=>[x.id,x.name]),['all',t('f_all')]],F.status))}
  ${sel('cls','class_l',opts([['',t('all_class')],...Object.entries(TEXT[lang].cls_c).sort((a,b)=>(+a[0]||10)-(+b[0]||10))],F.cls))}
  <span id="ccbox"></span>${sel('sort','sort_l',opts([['new',t('s_new')],['name',t('s_name')],['strunz',t('s_strunz')],['place',t('s_place')]],F.sort))}${PH?'</div></details>':''}</div>
  <div id="res"></div>`;
  drawResults();
}
function drawResults(){
  if(!$('#res'))return;
  const total=rows.specimens.size;
  $('#bar').hidden=!total;for(const i of ['#csv','#swap'])if($(i))$(i).hidden=!total;
  if(!ready){$('#res').innerHTML=`<p class="wait">${esc(t('loading'))}</p>`;return}
  $('#top').innerHTML=!PH&&pending()>=10?`<div class="nag"><span>${esc(t('bk_nag',{n:pending()}))}</span><a href="#account">${esc(t('bk_go'))}</a></div>`:'';
  if(!total){$('#res').innerHTML=`<div class="empty">${gem('5')}<h2>${esc(t('empty_h'))}</h2>${PH?`<p>${esc(t('ph_empty'))}</p>`:`<p>${esc(t('empty_p'))}</p><div class="row" style="justify-content:center"><a class="btn add" href="#add">${esc(t('add'))}</a><a class="btn" href="#import">${esc(t('im_btn'))}</a></div>`}</div>`;return}
  const ccs=[...new Set([...rows.specimens.values()].map(s=>LOC.get(s.loc)?.cc).filter(Boolean))].map(c=>[c,country(c)]).sort((a,b)=>cmp(a[1],b[1]));
  const html=`<select id="f-cc" data-f="cc" aria-label="${esc(t('country_l'))}">${opts([['',t('all_country')],...ccs],F.cc)}</select>`,box=$('#ccbox');
  if(box.dataset.h!==html){box.innerHTML=html;box.dataset.h=html}
  const list=filtered();
  $('#res').innerHTML=`<p class="cnt" role="status">${esc(list.length===total?(total===1?t('n1'):t('nn',{n:total})):t('of',{n:list.length,t:total}))}</p>`+
  (list.length?`<ul class="grid">${list.slice(0,shown).map(([id,s])=>{const l=LOC.get(s.loc);return `<li><a class="card" href="#s-${esc(id)}">${picture(s)}<div><div class="nm">${esc(title(s))}</div><p>${esc([...new Set([l?.name,country(l?.cc)])].filter(Boolean).join(', '))}</p><p class="no">${esc(tag(s))}${s.status!=='H'?' · '+esc(code('status',s.status)):''}</p></div></a></li>`}).join('')}</ul>${list.length>shown?`<button type="button" class="b" data-act="more">${esc(t('more'))}</button>`:''}`
  :`<div class="empty"><p>${esc(t('none'))}</p><button type="button" class="b" data-act="clear">${esc(t('clear'))}</button></div>`);
}

/* ---------- one specimen ---------- */
const minidOk=x=>/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(x||'');
function viewOne(id){
  const s=rows.specimens.get(id);
  if(!s){$('#main').innerHTML=`<a href="#collection">${esc(t('back'))}</a><p class="wait">${esc(t(ready?'notfound':'loading'))}</p>`;return}
  const l=LOC.get(s.loc),v=vari(s),m=main(s),z=strunz(s),f=(v&&v.formula)||m.formula,flag=typeFlag(s),places=k=>typePlaces(s,k).map(i=>LOC.get(i).full||LOC.get(i).name).join('\n');
  const money=s.value!=null&&s.value!==''?Number(s.value).toLocaleString(LC[lang],{minimumFractionDigits:2,maximumFractionDigits:2})+' '+s.cur:'';
  const facts=[['number',s.nr],['mineralno',s.n],['cls',m.unknown?'':t('cls_c')&&code('cls',cls(z))],['strunz',z],['formula',f?formula(f)+(v&&!v.formula?` (${esc(t('formula_of',{m:m.name}))})`:''):'',1],
    ['cs',crystal(crystalOf(s))],['form',s.form],['typeloc',[places('tl'),flag==='TL'?t('is_TL'):''].filter(Boolean).join('\n')],['firstrec',[places('fr'),flag==='FRL'?t('is_FRL'):''].filter(Boolean).join('\n')],
    ['found',s.found],['src',s.src&&s.src!=='?'?code('src',s.src):''],['owner',pname('people',s.owner)],['place',pname('shops',s.place)],['got',s.got],['value',money],
    ['size',s.size&&s.size!=='?'?[codeLabel(codeItem('size',s.size)),codeItem('size',s.size).limits].filter(Boolean).join(', '):''],['status',code('status',s.status)],['notes',s.notes],
    ['labels',['oldLabels','print'].filter(k=>s[k]).map(k=>t(k)).join('\n')],
    ['minid',minidOk(s.minid)?`${esc(s.minid)} · <a href="https://www.mindat.org/${esc(s.minid)}" target="_blank" rel="noopener">${esc(t('on_mindat'))}</a>`:'',1]];
  $('#main').innerHTML=`<a class="bk" href="#collection">${esc(t('back'))}</a><div class="det"><div><div class="stage">${mainPhoto(s)?`<button type="button" class="big" data-act="zoom" data-p="${esc(mainPhoto(s).i)}" aria-label="${esc(t('p_open'))}"><img data-b="${src(mainPhoto(s))}" data-c="${cls(z)}" alt="${esc(title(s))}"></button>`:gem(cls(z))}
  <div class="label"><div class="no"><span>${esc(tag(s))}${flag?` <abbr title="${esc(t('is_'+flag))}">${flag}</abbr>`:''}</span><span>#${esc(s.nr)}</span></div><h1>${esc(title(s))}</h1>${v?`<p>${esc(t('variety',{m:mname(s.m)}))}</p>`:''}${(v||m).formula?`<p>${formula((v||m).formula)}</p>`:''}${s.comp?.length?`<p>+ ${esc(s.comp.map(mname).join(', '))}</p>`:''}${l?`<p class="loc">${esc(l.full||l.name)}</p>`:''}${s.label?`<p>${esc(s.label)}</p>`:''}</div></div><div class="pbox" id="ph" data-k="s:${esc(id)}"></div></div>
  <div>${PH?'':`<div class="row" style="margin-bottom:12px"><a class="btn add" href="#edit-${esc(id)}">${esc(t('edit'))}</a><button type="button" class="b" data-act="again" data-id="${esc(id)}">${esc(t('again'))}</button><button type="button" class="b" data-act="lbone" data-id="${esc(id)}">${esc(t('lb_print'))}</button><button type="button" class="b bad" data-act="del" data-id="${esc(id)}">${esc(t('del'))}</button></div>`}
  <dl class="facts">${facts.filter(x=>x[1]!==''&&x[1]!=null).map(([k,x,raw])=>`<dt>${esc(t(k))}</dt><dd>${raw?x:esc(x)}</dd>`).join('')}</dl></div></div>`;
  drawPhotos();
}

/* ---------- form ---------- */
const drafts={};                      // unsaved entries, kept while you look elsewhere in the app
let key=null;                         // which draft is on screen
const blank=()=>({m:'',v:'',loc:'',status:'H',src:'',found:'',owner:'',place:'',got:'',value:'',cur:'EUR',size:'',form:'',comp:[],label:'',notes:'',minid:'',oldLabels:false,print:true,photos:[],main:'',qty:'1'});
const toDraft=s=>({...blank(),...structuredClone(s),src:s.src==='?'?'':s.src,size:s.size==='?'?'':s.size,value:s.value==null?'':String(s.value).replace('.',lang==='en'?'.':',')});
let saving=false;
function viewForm(id){
  key=id||'new';
  if(id&&!drafts[id]){const s=rows.specimens.get(id);if(!s)return viewOne(id);drafts[id]=toDraft(s)}
  const d=drafts[key]??=blank();
  const inp=(k,extra='')=>`<input id="d-${k}" data-d="${k}" value="${esc(d[k])}" autocomplete="off" ${extra}>`;
  const sel=(k,set)=>`<select id="d-${k}" data-d="${k}">${set==='cur'?curOpts(d[k]):codeOpts(set,d[k],set!=='status')}</select>`;
  const chk=k=>`<label class="chk"><input type="checkbox" id="d-${k}" data-d="${k}"${d[k]?' checked':''}>${esc(t(k))}</label>`;
  const slot=k=>`<div id="p-${k}"></div>`;
  $('#main').innerHTML=`<h1>${esc(t(id?'h_edit':'h_add'))}</h1><form id="form" novalidate>
  <fieldset><legend>${esc(t('sec1'))}</legend>${field('d-m','mineral',slot('m'),'mineral_h',1)}${field('d-comp','companions',slot('comp'),'companions_h',1)}${id?'':field('d-qty','qty',inp('qty','inputmode="numeric" maxlength="3"'),'qty_h',1)}</fieldset>
  <fieldset><legend>${esc(t('sec2'))}</legend>${field('d-loc','loc',slot('loc'),'',1)}${field('d-found','found',inp('found','inputmode="numeric" maxlength="4"'))}</fieldset>
  <fieldset><legend>${esc(t('sec3'))}</legend>${field('d-src','src',sel('src','src'))}${field('d-got','got',inp('got','inputmode="numeric" maxlength="4"'))}${field('d-owner','owner',slot('owner'),'owner_h')}${field('d-place','place',slot('place'),'place_h')}${field('d-value','value',inp('value','inputmode="decimal"'))}${field('d-cur','cur',sel('cur','cur'))}</fieldset>
  <fieldset><legend>${esc(t('sec4'))}</legend>${field('d-size','size',sel('size','size'))}${field('d-status','status',sel('status','status'))}${field('d-form','form',inp('form'),'form_h',1)}${field('d-label','label',inp('label'),'',1)}${field('d-notes','notes',`<textarea id="d-notes" data-d="notes">${esc(d.notes)}</textarea>`,'',1)}${field('d-minid','minid',inp('minid','maxlength="7" autocapitalize="characters"'),'minid_h',1)}<div class="f w">${chk('oldLabels')}${chk('print')}</div></fieldset>
  <div class="pbox" id="ph" data-k="${id?'s:'+esc(id):'d:new'}"></div>
  <p class="err" id="e-save" role="alert" hidden></p><div class="act"><button class="b pri" id="save">${esc(t('save'))}</button><button type="button" class="b" data-act="cancel">${esc(t('cancel'))}</button></div></form>`;
  ['m','comp','loc','owner','place'].forEach(k=>slotDraw(k));
  drawPhotos();
}
const focusSoon=id=>{const e=document.getElementById(id);if(e)e.focus()};
function slotDraw(k,focus){
  const d=drafts[key],box=$('#p-'+k);if(!d||!box)return;
  const picked=(name,small,i)=>`<div class="picked"><span>${esc(name)}${small?`<small>${small}</small>`:''}</span><button type="button" class="x" data-act="unpick" data-k="${k}" data-i="${i??''}">${esc(t(k==='comp'||k==='owner'||k==='place'?'remove':'change'))}</button></div>`;
  box.innerHTML='';
  const add=o=>{const c=document.createElement('div');box.append(c);combo(c,o)};
  const done=()=>{showErr('d-'+k);slotDraw(k);const n={m:'d-comp',loc:'d-found',owner:'d-place',place:'d-value',comp:'d-comp'}[k];focusSoon(n==='d-comp'&&k==='m'?'':n)};
  if(k==='m'){
    if(d.m){box.innerHTML=picked(title(d),subH('minerals',vari(d)||main(d)));return}
    const set=x=>{d.m=x.parent||x.id;d.v=x.parent?x.id:'';done()};
    add({id:'d-m',kind:'minerals',pick:set,create:q=>editEntry('minerals',null,{name:q},id=>set(MIN.get(id)))});
  }else if(k==='comp'){
    box.innerHTML=d.comp.map((c,i)=>picked(mname(c),'',i)).join('');
    const set=x=>{if(!d.comp.includes(x.id)&&!x.unknown)d.comp=[...d.comp,x.id];slotDraw('comp')};
    if(d.comp.length<5)add({id:'d-comp',kind:'minerals',pick:set,create:q=>editEntry('minerals',null,{name:q},id=>set(MIN.get(id)))});
  }else if(k==='loc'){
    const l=LOC.get(d.loc);if(l){box.innerHTML=picked(l.name,esc(l.full));return}
    const set=x=>{d.loc=x.id;done()};
    add({id:'d-loc',kind:'localities',pick:set,create:q=>editEntry('localities',null,{name:q},id=>set(LOC.get(id)))});
  }else{
    const col=k==='owner'?'people':'shops';if(d[k]&&rows[col].has(d[k])){box.innerHTML=picked(pname(col,d[k]));return}
    const set=id=>{d[k]=id;done()};
    add({id:'d-'+k,kind:col,pick:x=>set(x.id),create:async q=>{const id=newId('u');try{await put(col,id,{name:q.trim()});set(id)}catch{toast(t('e_save'))}}});
  }
  if(focus)focusSoon('d-'+k);
}
const yearOk=y=>!y||(/^\d{4}$/.test(y)&&+y>=1500&&+y<=new Date().getFullYear());
async function saveForm(){
  if(saving)return;
  const k0=key,d=drafts[key],bad=[];
  const val=String(d.value).trim().replace(/\s/g,'').replace(',','.');
  d.found=String(d.found).trim();d.got=String(d.got).trim();d.minid=String(d.minid).trim().toUpperCase().replace(/^([A-Z0-9]{3})[ -]?([A-Z0-9]{3})$/,'$1-$2');
  const chk=(id,k,ok)=>{showErr(id,ok?'':k);if(!ok)bad.push(id)};
  chk('d-m','e_min',!!d.m);chk('d-found','e_year',yearOk(d.found));chk('d-got','e_year',yearOk(d.got));
  chk('d-value','e_value',!val||/^\d+(\.\d+)?$/.test(val));chk('d-minid','e_minid',!d.minid||minidOk(d.minid));
  const qty=k0==='new'?+String(d.qty??1).trim():1;if(k0==='new')chk('d-qty','e_qty',Number.isInteger(qty)&&qty>=1&&qty<=100);
  if(bad.length)return focusSoon(bad[0]);
  if(k0==='new'&&jobs.get('d:new')?.on)return showErr('save','p_wait');
  const b=$('#save');let part=0;saving=true;b.disabled=true;b.textContent=t('saving');showErr('save');
  try{
    if(!ready)throw new Error('not loaded');
    const isNew=k0==='new',old=isNew?null:rows.specimens.get(k0),id=isNew?newId('s'):k0;
    const s={m:d.m,v:d.v,loc:d.loc,status:d.status,src:d.src||'?',found:d.found,owner:d.owner,place:d.place,got:d.got,value:val===''?null:+val,cur:d.cur,size:d.size||'?',form:d.form.trim(),comp:[...d.comp],label:d.label.trim(),notes:d.notes.trim(),minid:d.minid,oldLabels:!!d.oldLabels,print:!!d.print};
    if(!old){ // one record for each piece, with consecutive numbers that are set aside first
      const nr=await highest('_all'),n=await highest(s.m),made=[];await remember('_all',nr+qty);await remember(s.m,n+qty);
      for(let i=0;i<qty;i++){
        if(qty>1&&$('#save'))$('#save').textContent=t('saving_n',{n:i+1,t:qty});
        const one={...s,comp:[...s.comp],nr:nr+i+1,n:n+i+1,photos:i?[]:photosOf(d),main:i?'':d.main||'',minid:i?'':s.minid},nid=i?newId('s'):id;
        await put('specimens',nid,one);made.push([nid,one]);part=i+1;
      }
      jobs.delete('d:new');delete drafts.new;saving=false;LB.sel=null;
      if(qty===1){toast(t('saved',{n:tag(made[0][1])}));return go('s-'+id)}
      toast(t('saved_n',{n:qty,a:tag(made[0][1]),b:tag(made[qty-1][1])}));F={...F0};shown=60;return go('collection');
    }
    s.nr=old.nr;s.n=old.n;
    if(old.m!==s.m){
      await remember(old.m,await highest(old.m));
      s.n=await highest(s.m)+1;await remember(s.m,s.n);
    }
    await inTurn(async()=>{const h=await stored(id);s.photos=photosOf(h);s.main=h?.main||'';await put('specimens',id,s)});
    delete drafts[k0];saving=false;toast(t('saved',{n:tag(s)}));go('s-'+id);
  }catch(e){console.error(e);saving=false;
    if(part){d.qty=String(qty-part);d.photos=[];d.main='';d.minid='';if(key==='new'){viewForm();$('#e-save').textContent=t('e_part',{n:part,r:qty-part});$('#e-save').hidden=false;$('#e-save').scrollIntoView({block:'center'})}return}
    if($('#save')){$('#save').disabled=false;$('#save').textContent=t('save');showErr('save','e_save')}}
}

/* ---------- labels ---------- */
// type: A small, B large; sel: chosen specimens (null = all that are still to print); shift: printer correction per type.
const LB={type:mem.get('min.label')==='B'?'B':'A',mode:'flag',q:'',sel:null,start:1,done:[],shift:{A:[0,0],B:[0,0]},size:{A:100,B:100}};
const lbSize=v=>Math.min(200,Math.max(50,Math.round(parseFloat(String(v).replace(',','.')))||100));
try{const z=JSON.parse(mem.get('min.size')||'{}');for(const k of ['A','B'])if(z[k])LB.size[k]=lbSize(z[k])}catch{}
try{Object.assign(LB.shift,JSON.parse(mem.get('min.shift')||'{}'));
  for(const k of ['A','B']){const s=LB.shift[k],L=LABELS[k];if(s[2]&&s[3]==null)s[3]=Math.round(s[2]/10*(L.ny-1)*L.dy)/10;s[2]=0} // the stretch was in % at first
}catch{}
let measure=null;
function labelText(s){
  const v=vari(s),m=main(s),l=LOC.get(s.loc),known=l&&!(l.cc==='XX'||fold(l.name)==='unknown');
  return {name:title(s),tag:tag(s),flag:typeFlag(s),short:known?l.name+', '+l.cc:'',formula:(v||m).formula?formula((v||m).formula):'',full:known?l.full||l.name:'',text:s.label};
}
const byNr=(a,b)=>a[1].nr-b[1].nr;
function lbList(){const f=fold(LB.q);return [...rows.specimens].filter(([,s])=>(LB.mode==='all'||(s.print&&!isOut(s)))&&(!f||fold([title(s),mname(s.m),tag(s),'#'+s.nr,LOC.get(s.loc)?.full].join(' ')).includes(f))).sort(byNr)}
const lbChosen=()=>[...rows.specimens].filter(([id])=>LB.sel?.has(id)).sort(byNr);
function viewLabels(){
  if(ready&&!LB.sel)LB.sel=new Set([...rows.specimens].filter(([,s])=>s.print&&!isOut(s)).map(x=>x[0]));
  const L=LABELS[LB.type],card=k=>{const x=LABELS[k];return `<label><div class="pv" id="lb-pv-${k}"></div><span class="d"><input type="radio" name="lb-type" id="lb-t-${k}" value="${k}"${LB.type===k?' checked':''}><span><b>${esc(t('lb_'+k))}</b><small>${esc(`${x.maker} ${x.code}, ${x.w.toLocaleString(lang)} × ${x.h.toLocaleString(lang)} mm`)}<br>${esc(t('lb_per',{n:x.nx*x.ny}))}</small>${k==='B'?`<small>${esc(t('lb_ink'))}</small>`:''}</span></span></label>`};
  $('#main').innerHTML=`<div class="lab"><h1>${esc(t('navLabels'))}</h1><h2>${esc(t('lb_type'))}</h2><div class="lt">${card('A')}${card('B')}</div>
  <h2>${esc(t('lb_which'))}</h2><div class="bar"><select id="lb-mode" aria-label="${esc(t('lb_which'))}">${opts([['flag',t('lb_flag')],['all',t('lb_all')]],LB.mode)}</select><input id="lb-q" type="search" value="${esc(LB.q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}"></div>
  <div class="row"><button type="button" class="x" data-act="lball">${esc(t('lb_sel'))}</button><button type="button" class="x" data-act="lbnone">${esc(t('lb_none'))}</button><span class="cnt" id="lb-n" role="status"></span></div><div id="lb-list"></div>
  <h2>${esc(t('lb_size'))}</h2><div class="lbz"><input id="lb-size" type="number" inputmode="numeric" step="5" min="50" max="200" value="${LB.size[LB.type]}" aria-label="${esc(t('lb_size'))}" aria-describedby="lb-size-h"><p class="hint" id="lb-size-h">${esc(t('lb_size_h'))}</p><p id="lb-fit" role="status" hidden></p></div>
  <h2>${esc(t('lb_start'))}</h2><div class="sh"><div id="lb-sheet"></div><div>${field('lb-start','lb_start_l',`<input id="lb-start" inputmode="numeric" value="${LB.start}">`,'lb_start_h')}
  <p id="lb-sum" role="status"></p><button type="button" class="b pri" id="lb-pdf" data-act="lbpdf" disabled>${esc(t('lb_pdf'))}</button><p class="hint">${esc(t('lb_how'))}</p><p class="err" id="e-lb" role="alert" hidden></p><div id="lb-done" hidden></div>
  <details${LB.shift[LB.type].some(Boolean)?' open':''}><summary>${esc(t('lb_shift'))}</summary><div class="two">${field('lb-dx','lb_dx',`<input id="lb-dx" type="number" step="0.1" min="-10" max="10" value="${+LB.shift[LB.type][0]||0}">`)}${field('lb-dy','lb_dy',`<input id="lb-dy" type="number" step="0.1" min="-10" max="10" value="${+LB.shift[LB.type][1]||0}">`)}</div><p class="hint">${esc(t('lb_shift_h'))}</p>${field('lb-st','lb_st',`<input id="lb-st" type="number" step="0.1" min="-12" max="12" value="${+LB.shift[LB.type][3]||0}">`,'lb_st_h')}</details></div></div></div>`;
  lbDrawList();lbDraw();
  if(!measure)labelTools().then(m=>{measure=m;lbDraw()}).catch(e=>{console.error(e);showErr('lb','lb_fail')});
}
function lbDrawList(){
  const box=$('#lb-list');if(!box)return;const list=lbList();
  box.innerHTML=!ready?`<p class="wait">${esc(t('loading'))}</p>`:list.length?`<ul class="pick">${list.slice(0,300).map(([id,s])=>`<li><label class="chk"><input type="checkbox" data-lb="${esc(id)}"${LB.sel?.has(id)?' checked':''}><span>${esc(title(s))}<small>${esc([tag(s),LOC.get(s.loc)?.name].filter(Boolean).join(', '))}</small></span></label></li>`).join('')}</ul>`:`<p class="wait">${esc(t('lb_empty'))}</p>`;
}
function lbDraw(){
  if(!$('#lb-sheet'))return;
  const L=LABELS[LB.type],per=L.nx*L.ny,ch=lbChosen(),n=ch.length,a=LB.start-1,sheets=Math.ceil((a+n)/per);
  $('#lb-n').textContent=t('lb_count',{n});
  $('#lb-sum').textContent=!n?t('lb_count',{n}):n===1?t('lb_one1'):sheets===1?t('lb_sheet1',{n}):t('lb_sheets',{n,m:sheets});
  $('#lb-pdf').disabled=!n||!measure;$('#lb-pdf').textContent=measure?t('lb_pdf'):t('lb_busy');
  $('#lb-sheet').innerHTML=`<svg viewBox="0 0 210 297" role="img" aria-label="${esc(t('lb_start'))}">${Array.from({length:per},(_,i)=>`<rect data-i="${i+1}" x="${(L.x0+(i%L.nx)*L.dx).toFixed(2)}" y="${(L.y0+Math.floor(i/L.nx)*L.dy).toFixed(2)}" width="${L.w}" height="${L.h}" rx="${L.r}" fill="${i<a?'#cfc4c8':i<a+n?'#f7d417':'#fff'}" stroke="#6f5660" stroke-width=".3"/>`).join('')}</svg>`;
  const z=LB.size[LB.type]/100,less=measure?ch.filter(x=>layoutLabel(LB.type,labelText(x[1]),measure,z).z<z-.001).length:0;
  $('#lb-fit').hidden=!less;$('#lb-fit').textContent=less===1?t('lb_fit1'):less?t('lb_fit',{n:less}):'';
  const s=(ch[0]||[...rows.specimens].sort(byNr)[0])?.[1];
  for(const k of ['A','B']){const x=LABELS[k],box=$('#lb-pv-'+k);
    box.innerHTML=measure&&s?`<svg class="${k}" viewBox="0 0 ${x.w} ${x.h}" aria-hidden="true"><rect width="${x.w}" height="${x.h}" rx="${x.r}" fill="#fff"/>${layoutLabel(k,labelText(s),measure,LB.size[k]/100).map(r=>`<text x="${r.x.toFixed(3)}" y="${r.y.toFixed(3)}" font-size="${(r.pt*25.4/72).toFixed(3)}" font-family="'Carlito label',Calibri,sans-serif" font-weight="${r.b?700:400}" fill="${r.red?'#d00000':'#111'}">${esc(r.t)}</text>`).join('')}</svg>`:''}
}
async function lbSave(){
  const ch=lbChosen();if(!ch.length||!measure)return;showErr('lb','');
  const [sx,sy,,st]=LB.shift[LB.type],d=new Date(),p=x=>String(x).padStart(2,'0'),filename=`${{en:'labels',nl:'etiketten',it:'etichette'}[lang]}-${LABELS[LB.type].code}-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.pdf`;
  try{
    const data=labelPDF(LB.type,ch.map(x=>labelText(x[1])),LB.start,+sx||0,+sy||0,measure,LB.size[LB.type]/100,+st||0);
    if(!await deliver(data,filename))return;
    LB.done=ch.filter(x=>x[1].print).map(x=>x[0]);const box=$('#lb-done');
    if(box&&LB.done.length){box.hidden=false;box.innerHTML=`<p>${esc(t('lb_done'))}</p><button type="button" class="b" data-act="lbmark">${esc(t('lb_mark'))}</button>`}
  }catch(e){if(e?.code!=='declined'){console.error(e);showErr('lb','lb_nodl')}}
}

/* ---------- reference lists ---------- */
let LQ='';
const FIXED={currencies:'iso',crystals:'cs_fixed'};   // lists without add and edit
function viewLists(kind){
  $('#main').innerHTML=`<h1>${esc(t('navLists'))}</h1><div class="tabs">${LISTS.map(k=>`<a href="#lists-${k}"${k===kind?' aria-current="page"':''}>${esc(t('l_'+k))}</a>`).join('')}</div>
  ${FIXED[kind]?`<p class="cnt">${esc(t(FIXED[kind]))}</p>`:''}<div class="bar${FIXED[kind]?' one':' two'}"><input id="lq" type="search" value="${esc(LQ)}" placeholder="${esc(t('l_search'))}" aria-label="${esc(t('l_search'))}">${FIXED[kind]?'':`<button type="button" class="b pri" data-act="entry" data-k="${kind}">${esc(t('l_add'))}</button>`}</div><div id="lres" data-k="${kind}"></div>`;
  drawList();
}
function drawList(){
  const box=$('#lres');if(!box)return;const kind=box.dataset.k,max=kind==='minerals'||kind==='localities'?60:300,r=searchList(kind,LQ,max);
  const items=r.items.filter(x=>!x.unknown);
  box.innerHTML=(r.total>max?`<p class="cnt">${esc(t('l_showing',{n:max,t:r.total}))}</p>`:'')+(items.length?`<ul class="ls">${items.map(x=>`<li><div>${esc(x.name)}<small>${subH(kind,x)}${kind==='minerals'?[['cs',crystal(x.cs)],...['tl','fr'].map(k=>[k==='tl'?'typeloc':'firstrec',(x[k]||[]).map(i=>LOC.get(i)?.full||LOC.get(i)?.name).filter(Boolean).join('; ')])].filter(y=>y[1]).map(y=>`<br>${esc(t(y[0])+': '+y[1])}`).join(''):''}</small></div>${FIXED[kind]?'':`<button type="button" class="x" data-act="entry" data-k="${kind}" data-id="${esc(x.id)}">${esc(t('edit'))}</button>`}</li>`).join('')}</ul>`:`<p class="wait">${esc(t(LQ?'nores':'l_none'))}</p>`);
}
const users=(kind,id)=>[...rows.specimens.values()].filter(s=>COLSET[kind]?s[COLSET[kind]]===id:kind==='minerals'?s.m===id||s.v===id||s.comp?.includes(id):kind==='localities'?s.loc===id:kind==='people'?s.owner===id:s.place===id).length;
const MINDAT='https://www.mindat.org/advlocsearch.php';
function editEntry(kind,id,preset,done){
  if(COLSET[kind])return editCode(kind,id);
  const dlg=$('#dlg'),x={...(id?(kind==='minerals'?MIN.get(id):kind==='localities'?LOC.get(id):rows[kind].get(id)):{}),...preset};
  const n=id?users(kind,id):0,own=id&&!baseMin.has(id)&&!baseLoc.has(id),kids=id&&kind==='minerals'&&[...MIN.values()].some(m=>m.parent===id);
  let parent=x.parent||'';dlg.className='';
  const inp=(k,v)=>`<input id="x-${k}" value="${esc(v)}" autocomplete="off">`;
  dlg.innerHTML=`<form id="xf" novalidate><h2>${esc(t(id?'edit_h':'new_h'))}</h2>${n?`<p class="hint">${esc(t('used',{n}))}</p>`:''}
  ${kind==='localities'?`<div class="src"><a class="btn" id="x-find" target="_blank" rel="noopener" href="${MINDAT}">${esc(t('m_find'))}</a><p class="hint">${esc(t('m_find_h'))}</p>
  ${field('x-paste','m_paste',`<div class="two"><input id="x-paste" autocomplete="off"><button type="button" class="b" id="x-fill">${esc(t('m_fill'))}</button></div>`,'m_paste_h')}<p class="hint" id="x-msg" role="status"></p></div>`:''}
  ${field('x-name',kind==='localities'?'shortname':'name',inp('name',x.name))}
  ${kind==='minerals'?`${id?'':`<label class="chk"><input type="checkbox" id="x-isvar">${esc(t('isvar'))}</label>`}<div id="x-pw"${parent?'':' hidden'}>${field('x-parent','parent','<div id="x-pbox"></div>')}</div>${field('x-strunz','strunz',inp('strunz',x.strunz))}${field('x-formula','formula',inp('formula',x.formula)+'<p class="pre" id="x-fp" aria-live="polite"></p>')}${field('x-cs','cs',`<select id="x-cs">${opts([['',t('choose')],...[...new Set([...CRYSTALS,x.cs].filter(Boolean))].map(k=>[k,crystal(k)])],x.cs||'')}</select>`)}${field('x-tl','typeloc','<div id="x-tlb"></div>','typeloc_h')}${field('x-fr','firstrec','<div id="x-frb"></div>','firstrec_h')}`:''}
  ${kind==='localities'?field('x-cc','country',`<select id="x-cc">${opts([['',t('choose')],...COUNTRIES.map(c=>[c[0],country(c[0])]).sort((a,b)=>cmp(a[1],b[1]))],x.cc||'')}</select>`)+field('x-full','fulldesc',`<textarea id="x-full">${esc(x.full)}</textarea>`,'fulldesc_h'):''}
  <p class="err" id="e-xsave" role="alert" hidden></p>
  <div class="row"><button class="b pri">${esc(t('save'))}</button><button type="button" class="b" data-act="close">${esc(t('cancel'))}</button>${own?`<button type="button" class="b bad" id="x-del"${n||kids?' disabled':''}>${esc(t('del'))}</button>`:''}</div>${own&&(n||kids)?`<p class="hint">${esc(t('inuse'))}</p>`:''}</form>`;
  const drawParent=()=>{const b=$('#x-pbox');if(!b)return;
    if(parent){b.className='';b.innerHTML=`<div class="picked"><span>${esc(mname(parent))}</span><button type="button" class="x">${esc(t('change'))}</button></div>`;$('.x',b).onclick=()=>{parent='';drawParent();focusSoon('x-parent')}}
    else combo(b,{id:'x-parent',kind:'mains',pick:m=>{parent=m.id;if(!$('#x-strunz').value)$('#x-strunz').value=m.strunz||'';drawParent()}})};
  drawParent();
  const at={tl:[...(x.tl||[])],fr:[...(x.fr||[])]};
  const drawAt=(k,max,focus)=>{const b=$('#x-'+k+'b');if(!b)return;b.innerHTML=at[k].map((i,n)=>`<div class="picked"><span>${esc(LOC.get(i)?.name||'?')}<small>${esc(LOC.get(i)?.full||'')}</small></span><button type="button" class="x" data-n="${n}">${esc(t('remove'))}</button></div>`).join('');
    $$('.x',b).forEach(e=>e.onclick=()=>{at[k].splice(+e.dataset.n,1);drawAt(k,max,1)});
    if(at[k].length<max){const c=document.createElement('div');b.append(c);combo(c,{id:'x-'+k,kind:'localities',pick:l=>{if(!at[k].includes(l.id))at[k].push(l.id);drawAt(k,max);$('#xf .pri').focus()}})}
    if(focus)($('#x-'+k)||$('.x',b))?.focus()};
  drawAt('tl',3);drawAt('fr',1);if(kind==='minerals')dlg.classList.add('tall');
  const fi=$('#x-formula');if(fi){fi.oninput=()=>{$('#x-fp').innerHTML=formula(fi.value)};fi.oninput()}
  // Locality: look it up on mindat.org, paste its full name, and take the three fields from it.
  const pa=$('#x-paste');let used='';if(pa)dlg.classList.add('tall');
  const fill=()=>{const r=parseLocality(pa.value);used=pa.value;if(!r)return;
    $('#x-name').value=r.name;$('#x-full').value=r.full;$('#x-cc').value=r.cc;link();
    ['x-name','x-full','x-cc'].forEach(f=>showErr(f,''));$('#x-msg').textContent=t(r.cc?'m_done':'m_nocc');(r.cc?$('#xf .pri'):$('#x-cc')).focus()};
  const link=()=>{const q=$('#x-name').value.trim();$('#x-find').href=q?'https://www.mindat.org/lsearch.php?loc='+encodeURIComponent(q):MINDAT};
  if(pa){link();$('#x-name').oninput=link;$('#x-fill').onclick=fill;pa.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fill()}}}
  const iv=$('#x-isvar');if(iv)iv.onchange=()=>{$('#x-pw').hidden=!iv.checked;if(!iv.checked){parent='';drawParent()}};
  const del=$('#x-del');if(del)del.onclick=async()=>{try{await drop(kind,id);dlg.close();drawList()}catch{showErr('xsave','e_save')}};
  let busy=false;
  $('#xf').onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(busy)return;
    if(pa&&pa.value.trim()&&pa.value!==used)return fill(); // pasted but not taken apart yet: show the result first
    const g=k=>$('#x-'+k)?.value.trim()??'',name=g('name');let ok=true;const need=(f,k,c)=>{showErr(f,c?'':k);if(!c)ok=false};
    const same=[...(kind==='minerals'?MIN:kind==='localities'?LOC:rows[kind])].some(([i,o])=>i!==id&&!o.unknown&&fold(o.name)===fold(name)&&(kind!=='localities'||fold(o.full||'')===fold(g('full'))));
    need('x-name',name?'e_dup':'e_name',name&&(!same||(id&&name===x.name)));
    let doc={name};
    if(kind==='minerals'){const isv=!!x.parent||iv?.checked;need('x-parent','e_parent',!isv||parent);need('x-strunz','e_strunz',!g('strunz')||g('strunz')===(x.strunz||'')||/^[1-9]\/[A-Z]\.\d\d-\d+$/.test(g('strunz')));doc={name,strunz:g('strunz'),formula:g('formula'),cs:g('cs'),tl:at.tl,fr:at.fr,...(isv?{parent}:{})}}
    if(kind==='localities'){need('x-cc','e_country',g('cc'));doc={name,cc:g('cc'),full:g('full')||name+', '+(CN.get(g('cc'))||'')}}
    if(!ok)return;busy=true;
    const nid=id||newId('u');
    try{await put(kind,nid,doc);dlg.close();done?done(nid):(toast(t('saved2')),drawList())}catch(er){console.error(er);busy=false;showErr('xsave','e_save')}
  };
  dlg.showModal();$('#x-name').focus();
}

// An entry of the source, specimen status or size class list. Specimens keep pointing at it when its code or name changes.
function editCode(kind,id){
  $('#dlg').className='';
  const dlg=$('#dlg'),set=COLSET[kind],x=id?codeItem(set,id):{code:'',en:'',nl:'',it:'',limits:'',out:false},n=id?users(kind,id):0,q=id==='?';
  const inp=(k,extra='')=>`<input id="x-${k}" value="${esc(x[k])}" autocomplete="off" ${extra}>`;
  dlg.innerHTML=`<form id="xf" novalidate><h2>${esc(t('l_'+kind))}</h2>${n?`<p class="hint">${esc(t('used',{n}))}</p>`:''}
  ${field('x-code','code',inp('code',`maxlength="4" autocapitalize="characters"${q?' disabled':''}`),q?'':'code_h')}${field('x-en','name_en',inp('en'))}${field('x-nl','name_nl',inp('nl'))}${field('x-it','name_it',inp('it'),'name2_h')}
  ${kind==='sizes'&&!q?field('x-limits','limits',inp('limits'),'limits_h'):''}${kind==='statuses'&&!q?`<label class="chk f"><input type="checkbox" id="x-out"${x.out?' checked':''}>${esc(t('out'))}</label>`:''}
  <p class="err" id="e-xsave" role="alert" hidden></p>
  <div class="row"><button class="b pri">${esc(t('save'))}</button><button type="button" class="b" data-act="close">${esc(t('cancel'))}</button>${id&&!x.builtin?`<button type="button" class="b bad" id="x-del"${n?' disabled':''}>${esc(t('del'))}</button>`:''}</div>${id&&!x.builtin&&n?`<p class="hint">${esc(t('inuse'))}</p>`:''}</form>`;
  const del=$('#x-del');if(del)del.onclick=async()=>{try{await drop(kind,id);dlg.close();drawList()}catch{showErr('xsave','e_save')}};
  let busy=false;
  $('#xf').onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(busy)return;
    const g=k=>$('#x-'+k)?.value.trim()??'',c=q?'?':g('code').toUpperCase(),en=g('en'),nl=g('nl'),it=g('it'),any=en||nl||it;
    const okCode=q||/^[A-Z0-9]{1,4}$/.test(c),dup=codeItems(set).some(o=>o.id!==id&&o.code.toUpperCase()===c);
    showErr('x-code',!okCode?'e_code':dup?'e_codedup':'');showErr('x-en',any?'':'e_name');
    if(!okCode||dup||!any)return;busy=true;
    try{await put(kind,id?docId(id):newId('u'),{code:c,en,nl,it,limits:g('limits'),out:!!$('#x-out')?.checked});dlg.close();toast(t('saved2'));drawList()}catch(er){console.error(er);busy=false;showErr('xsave','e_save')}
  };
  dlg.showModal();$(q?'#x-en':'#x-code').focus();
}

/* ---------- "Ruilers": PDF list of the specimens for exchange (status R) ---------- */
async function swapList(){
  const list=[...rows.specimens.values()].filter(s=>s.status==='R').sort((a,b)=>cmp(title(a),title(b))||cmp(LOC.get(a.loc)?.full||'\uffff',LOC.get(b.loc)?.full||'\uffff')||a.nr-b.nr);
  if(!list.length)return toast(t('sw_none',{s:code('status','R')}));
  const d=new Date(),p=x=>String(x).padStart(2,'0');let data;toast(t('sw_busy'));
  try{
    measure??=await labelTools();
    data=listPDF({title:'Ruilers',sub:`${list.length===1?t('n1'):t('nn',{n:list.length})}, ${d.toLocaleDateString(LC[lang],{day:'numeric',month:'long',year:'numeric'})}`,page:(n,m)=>t('sw_page',{n,t:m}),
      head:['mineral','companions','loc','size'].map(k=>t(k==='mineral'?'sw_min':k==='companions'?'sw_comp':k)),
      rows:list.map(s=>{const l=LOC.get(s.loc),z=s.size&&s.size!=='?'?codeItem('size',s.size):null;
        return [title(s),(s.comp||[]).map(mname).filter(Boolean).join(', '),l&&l.cc!=='XX'&&fold(l.name)!=='unknown'?l.full||l.name:'',z?[z.name,z.limits].filter(Boolean).join(', '):'']})});
  }catch(e){console.error(e);return toast(t('sw_fail'))}
  $('#toast').classList.remove('on');if(await deliver(data,`Ruilers-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.pdf`))toast(t('saved2'));
}

/* ---------- Excel download, with the workbook's own column names ---------- */
async function csv(){
  const H=['specimen_counter','mineral_main','mineral_variety','mineral_number','strunz_nr','strunzcode','Locality_code','locality_description','country_code','source','year_found','source_owner','source_location','aquisition_year','old_labels','specimen_value','currency_code','size_class','crystal_class','crystal_form','TL','status_code','companion1','companion2','companion3','companion4','companion5','description_label','description_other','MinID','print'];
  const q=x=>{x=String(x??'');return /[;"\n\r]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x};
  const L=[...rows.specimens.values()].sort((a,b)=>a.nr-b.nr).map(s=>{const l=LOC.get(s.loc);
    return [s.nr,main(s).unknown?'unknown':main(s).name,vari(s)?.name,s.n,tag(s),strunz(s),l?.name,l?.full,l?.cc,codeItem('src',s.src).code,s.found,pname('people',s.owner),pname('shops',s.place),s.got,+!!s.oldLabels,s.value==null?'':String(s.value).replace('.',','),s.value==null?'':s.cur,codeItem('size',s.size).code,crystalOf(s),s.form,typeFlag(s),codeItem('status',s.status).code,...[0,1,2,3,4].map(i=>MIN.get(s.comp?.[i])?.name),s.label,s.notes,s.minid,+!!s.print].map(q).join(';')});
  const data='\ufeff'+[H.join(';'),...L].join('\r\n'),filename='mineral-collection.csv';
  await deliver(new Blob([data],{type:'text/csv'}),filename);
}

/* ---------- signing in ---------- */
const wrong=e=>e?.code==='invalid_credentials';
function viewLogin(){
  document.documentElement.classList.add('out');
  $('#main').innerHTML=`<div class="login">${gem('7')}<h1>${esc(t('title'))}</h1>${REMOTE.ready?`<form id="lf" novalidate>${field('l-mail','l_mail','<input id="l-mail" type="email" autocomplete="username" autocapitalize="none" spellcheck="false">','',1)}${field('l-pw','l_pw','<input id="l-pw" type="password" autocomplete="current-password">','',1)}<p class="err" id="e-login" role="alert" hidden></p><button class="b pri" id="l-go">${esc(t('l_go'))}</button><p class="hint">${esc(t('l_help'))}</p></form>`:`<p>${esc(t('l_notset'))}</p>`}</div>`;
}
async function login(){
  const b=$('#l-go'),mail=$('#l-mail').value.trim(),pw=$('#l-pw').value;if(b.disabled)return;
  if(!mail||!pw)return showErr('login','l_both');
  b.disabled=true;b.textContent=t('l_busy');showErr('login','');
  try{const u=await REMOTE.signIn(mail,pw);if(was&&was!==u.id)return location.reload();await begin(u)}
  catch(e){console.warn(e);if($('#l-go')){b.disabled=false;b.textContent=t('l_go');showErr('login',wrong(e)?'l_wrong':'l_err')}}
}

/* ---------- account: backup, password, signing out ---------- */
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;if(location.hash==='#account'&&me)viewAccount()});
// Hands a file over: the share sheet on phones and tablets, a normal download elsewhere. False when the person closes the share sheet.
async function deliver(blob,filename){
  const f=new File([blob],filename,{type:blob.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))
    try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false;console.warn(e)}
  const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);return true;
}
const day=()=>{const d=new Date(),p=x=>String(x).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const mb=n=>(n/1e6).toLocaleString(lang,{maximumFractionDigits:1});
let bk=null;                          // {state, blob, n, p, at}
// The date of the last backup is kept on each computer, because that is where the file is.
const lastBackup=()=>+mem.get('min.bk.'+me?.id)||0,markBackup=at=>mem.set('min.bk.'+me.id,at);
const pending=()=>{const l=lastBackup();let n=0;for(const id of rows.specimens.keys())if((when.get(id)||0)>l)n++;return n};
function viewAccount(){
  const last=lastBackup(),sec=(h,x)=>`<section><h2>${esc(t(h))}</h2>${x}</section>`;
  $('#main').innerHTML=`<div class="more"><h1>${esc(t('navAccount'))}</h1>
  <section><p>${esc(t('a_who',{m:me.email}))}</p><div class="row"><button type="button" class="b" data-act="signout">${esc(t('a_out'))}</button></div></section>
  ${sec('bk_h',`<p>${esc(t('bk_p'))}</p><p>${esc(last?t('bk_last',{d:new Date(last).toLocaleDateString(LC[lang],{day:'numeric',month:'long',year:'numeric'})}):t('bk_never'))}${last?' '+esc(t('bk_since',{n:pending()})):''}</p><div id="bk"></div>`)}
  ${PH?'':sec('rs_h',`<p>${esc(t('rs_p'))}</p><div class="row"><button type="button" class="b" data-act="rspick" id="rs-btn">${esc(t('rs_btn'))}</button></div><input type="file" id="rs-file" hidden><p class="err" id="e-rs" role="alert" hidden></p>`)}
  ${installed()?'':sec('in_h',installer?`<div class="row"><button type="button" class="b" data-act="install">${esc(t('in_btn'))}</button></div>`:`<p>${esc(t(IOS?'in_ios':'in_other'))}</p>`)}
  ${sec('a_pw',`<form id="pf" novalidate>${field('a-old','a_old','<input id="a-old" type="password" autocomplete="current-password">','',1)}${field('a-new','a_new','<input id="a-new" type="password" autocomplete="new-password">','a_new_h',1)}<p class="err" id="e-pw" role="alert" hidden></p><button class="b" id="a-pwgo">${esc(t('a_pw'))}</button></form>`)}
  ${sec('a_data',`<p>${esc(t('a_data_p'))}</p>${PH?'':`<div class="row"><button type="button" class="b bad" data-act="wipe"${rows.specimens.size?'':' disabled'}>${esc(t('a_wipe'))}</button></div>`}`)}</div>`;
  drawBackup();
}
async function newPassword(){
  const b=$('#a-pwgo'),old=$('#a-old').value,nw=$('#a-new').value;if(b.disabled)return;
  showErr('a-new','');showErr('a-old','');showErr('pw','');if(!old)return showErr('a-old','l_both2');if(nw.length<8)return showErr('a-new','a_new_h');
  b.disabled=true;
  try{await REMOTE.password(me.email,old,nw);$('#pf')?.reset();toast(t('a_pwok'))}
  catch(e){console.warn(e);wrong(e)?showErr('a-old','a_oldbad'):showErr('pw',/weak|same_password/.test(e?.code)?'a_weak':'e_net')}
  b.disabled=false;
}
function drawBackup(){
  const box=$('#bk');if(!box)return;
  box.innerHTML=bk?.state==='ready'?`<p role="status">${esc(t('bk_ready',{n:bk.n,p:bk.p,s:mb(bk.blob.size)}))}</p><div class="row"><button type="button" class="b pri" data-act="bksave">${esc(t('bk_save'))}</button></div>`
  :`<div class="row"><button type="button" class="b pri" data-act="bkmake"${bk?.state==='busy'||!rows.specimens.size?' disabled':''}>${esc(t(bk?.state==='busy'?'bk_busy':'bk_make'))}</button></div>${bk?.state==='fail'?`<p class="err" role="alert">${esc(t('bk_fail'))}</p>`:bk?.state==='done'?`<p role="status">${esc(t('bk_done'))}</p>`:''}`;
}
async function makeBackup(){
  bk={state:'busy'};drawBackup();const at=Date.now();
  try{
    const z=new ZipWriter(),docs=(await sync(),[...COLS.map(c=>[c,rows[c]]),['numbers',nums]].flatMap(([c,m])=>[...m].map(([id,v])=>[c+'/'+id,v]))),ids=new Set();let p=0;
    for(const [k,v] of docs)if(k.startsWith('specimens/'))for(const x of photosOf(v)){p++;ids.add(x.i);if(x.s)ids.add(x.s);if(x.f)ids.add(x.f)}
    await z.add('collection.json',new Blob([JSON.stringify({app:'mineral-collection',format:1,made:new Date().toISOString(),docs:Object.fromEntries(docs)})]));
    for(const id of ids){const b=await REMOTE.blob(id);if(b)await z.add('photos/'+id+'.jpg',b)}
    bk={state:'ready',blob:z.done(),n:docs.filter(d=>d[0].startsWith('specimens/')).length,p,at};
  }catch(e){console.error(e);bk={state:'fail'}}
  drawBackup();
}
// Reads a backup and throws when anything in it is not as expected.
async function readBackup(file){
  const zip=await readZip(file),name=[...zip.keys()].find(n=>/(^|\/)collection\.json$/.test(n)&&!n.startsWith('__MACOSX'));if(!name)throw new Error('no collection');
  const j=JSON.parse(await (await zip.get(name)()).text());if(j.app!=='mineral-collection'||j.format!==1||!j.docs)throw new Error('other file');
  const docs=[],bad=()=>{throw new Error('bad record')},base=name.slice(0,-15);
  for(const [k,v] of Object.entries(j.docs)){
    const m=/^([a-z]+)\/([\w-]+)$/.exec(k);if(!m||!(m[1]==='numbers'||COLS.includes(m[1]))||!v||typeof v!=='object'||Array.isArray(v))bad();
    if(m[1]==='numbers'&&!Number.isInteger(v.last))bad();
    if(m[1]==='specimens'){
      if(!Number.isInteger(v.nr)||!Number.isInteger(v.n)||typeof v.m!=='string'||!v.m)bad();
      for(const [f,x] of Object.entries(v))if(!['nr','n','value','comp','photos'].includes(f)&&typeof x==='object')bad();
      if(v.value!=null&&typeof v.value!=='number')bad();
      v.comp=(Array.isArray(v.comp)?v.comp:[]).map(String);v.photos=photosOf(v);
    }
    docs.push([k,v]);
  }
  return {docs,zip,base,n:docs.filter(d=>d[0].startsWith('specimens/')).length,p:docs.reduce((a,[k,v])=>a+(k.startsWith('specimens/')?v.photos.length:0),0)};
}
let rs=null;
async function pickBackup(file){
  showErr('rs','');
  try{rs=await readBackup(file)}catch(e){console.warn(e);return showErr('rs','rs_bad')}
  const d=$('#dlg'),n=rows.specimens.size;d.className='';
  d.innerHTML=`<h2>${esc(t('rs_q'))}</h2><p>${esc(t('rs_new',{n:rs.n,p:rs.p}))}</p>${n?`<p><b>${esc(t('rs_old',{n}))}</b></p>`:''}<p class="err" id="e-xsave" role="alert" hidden></p><div class="row"><button type="button" class="b pri" data-act="rsyes">${esc(t('rs_yes'))}</button><button type="button" class="b" data-act="close">${esc(t('cancel'))}</button></div>`;d.showModal();
}
async function restore(){
  const map=new Map(),added=[];let miss=0;
  try{
    // Photos first, under new ids, so nothing on the device is touched until the records are swapped.
    for(const [k,v] of rs.docs)if(k.startsWith('specimens/')&&v.photos.length){const keep=[];
      for(const p of v.photos){const q={};
        for(const f of ['i','s','f'])if(p[f]){const get=rs.zip.get(rs.base+'photos/'+p[f]+'.jpg');if(get){const id=newId('p');await REMOTE.setBlob(id,await get());added.push(id);q[f]=id}}
        if(q.i){if(v.main===p.i)v.main=q.i;keep.push(q)}else miss++}
      v.photos=keep;if(!keep.some(p=>p.i===v.main))v.main=keep[0]?.i||''}
    await REMOTE.replace(rs.docs);
  }catch(e){if(added.length)REMOTE.delBlobs(added).catch(()=>{});throw e}
  const n=rs.n;rs=null;bk=null;for(const k in drafts)delete drafts[k];jobs.clear();LB.sel=null;F={...F0};
  since=seen='';await sync();markBackup(Date.now());
  const old=(await REMOTE.blobIds().catch(()=>[])).filter(id=>!added.includes(id));if(old.length)assets.delete(old).catch(()=>{});
  $('#dlg').close();toast(t('rs_done',{n})+(miss?'. '+t('rs_miss',{n:miss}):''));go('collection');
}

/* ---------- loading from Excel: the work is done in import.js ---------- */
// Saves [collection, id, record] items in groups and takes each group off the list once it is stored, so that a stopped load can go on.
let bulk=false;
async function saveMany(list,step){
  if(!me||!ready)throw new Error('signed out');
  bulk=true;
  try{while(list.length){const part=list.slice(0,200);await REMOTE.setMany(part.map(([c,id,x])=>[c+'/'+id,x]));
    for(const [c,id,x] of part){holder(c).set(id,x);if(c==='specimens')when.set(id,Date.now())}list.splice(0,part.length);step()}}
  finally{bulk=false;rebuild()}
}
const usedNumbers=async()=>{await sync();const m=new Map();for(const [k,x] of nums)m.set(real(k),Math.max(m.get(real(k))||0,x.last));return m};
const importer=importPage({t,esc,$,newId,numbers:usedNumbers,save:saveMany,can:()=>ready&&!!me,finished:()=>{LB.sel=null;F={...F0}},
  data:()=>({rows,MIN,LOC,baseMin,baseLoc,CN,CUR,codeItems,lang,fold,newId}),
  describe:(s,add)=>{const m=i=>add.minerals.find(x=>x.id===i)?.doc||MIN.get(i)||{},l=add.localities.find(x=>x.id===s.loc)?.doc||LOC.get(s.loc),z=(s.v&&m(s.v).strunz)||m(s.m).strunz;
    return [s.m==='unknown'?t('unknown'):m(s.v||s.m).name,(z||'–')+'_'+s.n+' (#'+s.nr+')',l?.name].filter(Boolean).join(', ')}});

/* ---------- routing and events ---------- */
function chrome(){
  document.documentElement.lang=lang;
  $$('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
  $$('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===lang));
  const h=location.hash.slice(1);
  $$('nav a').forEach(a=>{const on=a.hash!=='#collection'?h.startsWith(a.hash.slice(1)):!h.startsWith('l')&&h!=='account'&&h!=='add'&&h!=='import'&&!h.startsWith('edit-');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  if($('#note').dataset.k)note($('#note').dataset.k);
}
let lastHash=null;
function route(){
  if(upd&&!busy())return location.reload();
  const h=location.hash.slice(1);chrome();$('#foot').hidden=true;key=null;if(!me){if(began)viewLogin();return}
  document.documentElement.classList.remove('out');foot();const isCol=x=>!/^(s-|add$|edit-|labels$|import$|lists|account$)/.test(x||'');
  if(PH&&!isCol(h)&&!h.startsWith('s-')&&h!=='account')return go(h.startsWith('edit-')?'s-'+h.slice(5):'collection');
  if(PH&&lastHash!==null&&isCol(lastHash)&&!isCol(h))colY=scrollY;
  if(h==='add')viewForm();
  else if(h.startsWith('edit-'))viewForm(h.slice(5));
  else if(h.startsWith('s-'))viewOne(h.slice(2));
  else if(h==='labels')viewLabels();
  else if(h==='account')viewAccount();
  else if(h==='import')importer.view();
  else if(h.startsWith('lists')){const k=h.slice(6);viewLists(LISTS.includes(k)?k:'minerals')}
  else viewCollection();
  if(lastHash!==null&&lastHash!==h)scrollTo(0,PH&&isCol(h)?colY:0);
  lastHash=h;
}
// Data changed (also from another device): refresh what is shown, but never a form that is being filled in.
function refresh(){if(!me)return;const h=location.hash.slice(1);if(key&&(h==='add'||drafts[key]))return drawPhotos();if(h.startsWith('s-')||h.startsWith('edit-'))route();else if(h.startsWith('lists'))drawList();else if(h==='import')importer.draw();else if(h==='labels'){if(LB.sel){lbDrawList();lbDraw()}else viewLabels()}else drawResults()}

addEventListener('hashchange',()=>{if($('#dlg').open)$('#dlg').close();LQ='';route()});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.id;if(f==='form')saveForm();else if(f==='lf')login();else if(f==='pf')newPassword()});
// show the value that is really used, once the field is left
document.addEventListener('change',e=>{if(e.target.id==='lb-size')e.target.value=LB.size[LB.type];else if(e.target.id==='lb-st')e.target.value=+LB.shift[LB.type][3]||0;else if(e.target.id==='lb-start')e.target.value=LB.start});
document.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.d&&key){drafts[key][el.dataset.d]=el.type==='checkbox'?el.checked:el.value;showErr(el.id)}
  else if(el.id==='p-file'||el.id==='p-cam'){const fs=[...el.files],k=$('#ph').dataset.k;el.value='';if(fs.length)takePhotos(k,fs)}
  else if(el.id==='rs-file'){const f=el.files[0];el.value='';if(f)pickBackup(f)}
  else if(el.dataset.f){F[el.dataset.f]=el.value;shown=60;drawResults()}
  else if(el.dataset.lb){el.checked?LB.sel.add(el.dataset.lb):LB.sel.delete(el.dataset.lb);lbDraw()}
  else if(el.name==='lb-type'){LB.type=el.value;LB.start=1;mem.set('min.label',LB.type);const y=scrollY;viewLabels();scrollTo(0,y);focusSoon('lb-t-'+LB.type)}
  else if(el.id==='lb-mode'){LB.mode=el.value;if(LB.mode==='flag')LB.sel=new Set(lbList().map(x=>x[0]));lbDrawList();lbDraw()}
  else if(el.id==='lb-q'){LB.q=el.value;lbDrawList()}
  else if(el.id==='lb-start'){const L=LABELS[LB.type];LB.start=Math.min(L.nx*L.ny,Math.max(1,parseInt(el.value,10)||1));lbDraw()}
  else if(el.id==='lb-size'){LB.size[LB.type]=lbSize(el.value);mem.set('min.size',JSON.stringify(LB.size));lbDraw()}
  else if(el.id==='lb-st'){LB.shift[LB.type][3]=Math.min(12,Math.max(-12,parseFloat(el.value)||0));mem.set('min.shift',JSON.stringify(LB.shift))}
  else if(el.id==='lb-dx'||el.id==='lb-dy'){const v=Math.min(10,Math.max(-10,parseFloat(el.value)||0));LB.shift[LB.type][el.id==='lb-dx'?0:1]=v;mem.set('min.shift',JSON.stringify(LB.shift))}
  else if(el.id==='lq'){LQ=el.value;drawList()}
});
document.addEventListener('click',async e=>{const cell=e.target.closest('#lb-sheet rect');if(cell){LB.start=+cell.dataset.i;$('#lb-start').value=LB.start;return lbDraw()}
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='lang'){lang=b.dataset.v;mem.set('min.lang',lang);const y=scrollY;route();scrollTo(0,y)}
  else if(a==='more'){shown+=60;drawResults()}
  else if(a==='clear'){F={...F0,status:'all',sort:F.sort};viewCollection()}
  else if(a==='csv')csv();
  else if(a==='swap'){if(!b.disabled){b.disabled=true;swapList().finally(()=>{b.disabled=false})}}
  else if(a==='update')location.reload();
  else if(a==='install'){const i=installer;installer=null;await i?.prompt();route()}
  else if(a==='signout'){b.disabled=true;leaving=true;clearTimeout(copyT);await REMOTE.signOut();location.hash='';location.reload()}
  else if(a==='bkmake')makeBackup();
  else if(a==='bksave'){const k=bk;if(await deliver(k.blob,`minerals-backup-${day()}.zip`)){markBackup(k.at);bk={state:'done'};if(location.hash==='#account')viewAccount()}}
  else if(a==='rspick')$('#rs-file').click();
  else if(a==='rsyes'){b.disabled=true;b.textContent=t('rs_busy');try{await restore()}catch(er){console.error(er);b.disabled=false;b.textContent=t('rs_yes');showErr('xsave','rs_err')}}
  else if(a==='wipe'){const d=$('#dlg');d.className='';d.innerHTML=`<h2>${esc(t('a_wipe_h'))}</h2><p>${esc(t('a_wipe_p',{n:rows.specimens.size}))}</p><p class="err" id="e-xsave" role="alert" hidden></p><div class="row"><button type="button" class="b bad" data-act="wipeyes">${esc(t('a_wipe'))}</button><button type="button" class="b" data-act="close">${esc(t('cancel'))}</button></div>`;d.showModal()}
  else if(a==='wipeyes'){b.disabled=true;try{await REMOTE.replace([]);take([],true);seen='';for(const k in drafts)delete drafts[k];LB.sel=null;const ids=await REMOTE.blobIds();if(ids.length)await assets.delete(ids);$('#dlg').close();toast(t('a_wiped'));go('collection')}catch(er){console.error(er);b.disabled=false;showErr('xsave','e_net')}}
  else if(a==='cancel'){const k=key;if(k==='new'){erase(photosOf(drafts.new));jobs.delete('d:new')}delete drafts[k];go(k==='new'?'collection':'s-'+k)}
  else if(a==='unpick'){const d=drafts[key],k=b.dataset.k;if(k==='comp')d.comp=d.comp.filter((_,i)=>i!==+b.dataset.i);else if(k==='m')d.m=d.v='';else d[k]='';slotDraw(k,true)}
  else if(a==='again'){const s=rows.specimens.get(id);erase(photosOf(drafts.new));jobs.delete('d:new');drafts.new={...toDraft(s),minid:'',print:true,photos:[],main:''};delete drafts.new.nr;delete drafts.new.n;go('add')}
  else if(a==='entry')editEntry(b.dataset.k,id||null);
  else if(a==='lbone'){LB.sel=new Set([id]);LB.mode='all';LB.q=tag(rows.specimens.get(id));LB.start=1;go('labels')}
  else if(a==='lball'){lbList().forEach(x=>LB.sel.add(x[0]));lbDrawList();lbDraw()}
  else if(a==='lbnone'){LB.sel=new Set();lbDrawList();lbDraw()}
  else if(a==='lbpdf')lbSave();
  else if(a==='lbmark'){b.disabled=true;try{for(const i of LB.done)await inTurn(async()=>{if(rows.specimens.has(i))await patch(i,{print:false})});LB.done=[];$('#lb-done').hidden=true;if(LB.mode==='flag')LB.sel=new Set(lbList().map(x=>x[0]));lbDrawList();lbDraw();toast(t('saved2'))}catch(er){console.error(er);b.disabled=false;toast(t('e_save'))}}
  else if(a==='pcam')$('#p-cam').click();
  else if(a==='full'){PH=!PH;mem.set('min.full',PH?'':'1');scrollTo(0,0);route()}
  else if(a==='padd')$('#p-file').click();
  else if(a==='pmain')try{await phChange($('#ph').dataset.k,x=>({...x,main:b.dataset.p}));key?drawPhotos():refresh()}catch{toast(t('e_save'))}
  else if(a==='pdel'){const p=b.dataset.p;if(armed!==p){armed=p;return drawPhotos()}
    armed='';let out;try{await phChange($('#ph').dataset.k,x=>{out=x.photos.filter(o=>o.i===p);return {photos:x.photos.filter(o=>o.i!==p),main:x.main}});erase(out);key?drawPhotos():refresh()}catch{toast(t('e_save'))}}
  else if(a==='pcrop')cropPhoto($('#ph').dataset.k,b.dataset.p);
  else if(a==='zoom'){const d=$('#dlg');d.className='view';d.innerHTML=`<img data-b="${src({i:b.dataset.p})}" alt=""><div class="row"><button type="button" class="b" data-act="close">${esc(t('close'))}</button></div>`;d.showModal()}
  else if(a==='close')$('#dlg').close();
  else if(a==='del'){const d=$('#dlg');d.className='';d.innerHTML=`<h2>${esc(t('del_h'))}</h2><p>${esc(t('del_p'))}</p><p class="err" id="e-xsave" role="alert" hidden></p><div class="row"><button type="button" class="b bad" data-act="delyes" data-id="${esc(id)}">${esc(t('del'))}</button><button type="button" class="b" data-act="close">${esc(t('cancel'))}</button></div>`;d.showModal()}
  else if(a==='delyes'){b.disabled=true;const s=rows.specimens.get(id);
    try{await remember('_all',await highest('_all'));await remember(s.m,await highest(s.m));await drop('specimens',id);erase(photosOf(s));delete drafts[id];$('#dlg').close();go('collection')}
    catch(er){console.error(er);b.disabled=false;showErr('xsave','e_save')}}
});

/* ---------- start ---------- */
let began=false,was='',leaving=false;  // was: whose collection is in memory
async function begin(u){
  me=u;was=u.id;began=true;route();await takeCopy();const timer=setTimeout(()=>note('slow'),8000);
  for(;;)try{await sync();break}catch(e){console.warn(e);if(me!==u)return clearTimeout(timer);await new Promise(r=>setTimeout(r,4000))}
  clearTimeout(timer);note('');ready=true;route();
}
async function look(){if(!me||!ready||document.hidden)return;try{if(await sync())refresh();if($('#note').dataset.k==='slow')note('')}catch(e){console.warn(e);note('slow')}}
setInterval(look,30000);
document.addEventListener('visibilitychange',()=>{look();newer()});
addEventListener('online',look);

// A new version of the app reaches everybody by itself: the page reloads when nothing is being filled in or uploaded.
let upd=false;
const busy=()=>cropping||Object.keys(drafts).length>0||bulk||location.hash==='#import'||saving||[...jobs.values()].some(j=>j.on)||bk?.state==='busy'||$('#dlg').open||!!$('#lf')&&!!$('#l-pw').value;
async function newer(){
  if(document.hidden||upd)return;
  const [at,old]=(mem.get('min.tried')||'').split(' '),tried=Date.now()-at<5e5?old:'';
  try{const v=(await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json()).version;
    if(v===document.documentElement.dataset.v||tried===v)return; // the web address can lag a few minutes behind
    mem.set('min.tried',Date.now()+' '+v);upd=true;busy()?$('#update').hidden=false:location.reload()}catch{}
}
setInterval(newer,600000);

(async()=>{
  chrome();if(!REMOTE.ready){began=true;return route()}
  REMOTE.onSignOut(()=>{if(leaving||!me)return;me=null;clearTimeout(copyT);route()});
  for(;;)try{const u=await REMOTE.user();if(u)return begin(u);began=true;note('');return route()}catch(e){console.warn(e);note('slow');await new Promise(r=>setTimeout(r,4000))}
})();
newer();
}
