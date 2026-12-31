// Takes a full locality name apart, as copied from mindat.org: "Peak Hill, Sidmouth, East Devon, Devon, England, UK",
// with or without [name](link) around the parts. Gives the short name, the country code ('' if not recognised) and the full text.
{
const fold=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'.]/g,'').replace(/^the /,'').trim();
const ALSO={GB:['UK','Great Britain','England','Scotland','Wales','Northern Ireland'],US:['USA','United States'],RU:['Russia'],CD:['DR Congo','Democratic Republic of Congo','Democratic Republic of the Congo','Zaire'],CG:['Congo','Republic of the Congo','Republic of Congo'],
 CZ:['Czechia'],MK:['Macedonia','Republic of Macedonia','North Macedonia'],SZ:['Eswatini'],TR:['Türkiye'],MM:['Burma'],CV:['Cape Verde'],CI:['Ivory Coast'],TL:['East Timor'],KR:['South Korea'],KP:['North Korea'],SY:['Syria'],VN:['Vietnam'],LA:['Laos'],
 VE:['Venezuela'],BO:['Bolivia'],TZ:['Tanzania'],MD:['Moldova'],IR:['Iran'],BN:['Brunei'],PS:['Palestine'],FM:['Micronesia'],VA:['Vatican City'],FK:['Falkland Islands'],NL:['Holland']};
let names;
function countryCode(text){
  if(!names){names=new Map();const add=(n,c)=>{const f=fold(n);if(f&&!names.has(f))names.set(f,c)};
    for(const [c,n] of COUNTRIES)add(n,c);
    for(const l of ['en','nl'])try{const d=new Intl.DisplayNames([l],{type:'region',fallback:'none'});for(const [c] of COUNTRIES)try{add(d.of(c),c)}catch{}}catch{}
    for(const c in ALSO)ALSO[c].forEach(n=>add(n,c))}
  const f=fold(text);return names.get(f)||(f.endsWith('i')?names.get(f.slice(0,-1)):'')||''; // Mindat's small info "i" can stick to the last word
}
window.parseLocality=raw=>{
  const s=String(raw||'').replace(/!?\[([^\[\]]*)\]\([^()\s]*\)/g,'$1').replace(/[\u00a0\s]+/g,' ').replace(/ⓘ/g,'').trim();
  const parts=[];let depth=0,cur='';
  for(const c of s){if(c==='('||c==='[')depth++;if(c===')'||c===']')depth=Math.max(0,depth-1);if(c===','&&!depth){parts.push(cur);cur=''}else cur+=c}
  parts.push(cur);
  const p=parts.map(x=>x.trim()).filter(Boolean);if(!p.length)return null;
  const last=p[p.length-1],cc=countryCode(last);
  if(cc&&last.endsWith('i')&&fold(last)!=='fiji'&&countryCode(last.slice(0,-1))===cc)p[p.length-1]=last.slice(0,-1);
  return {name:p[0],cc,full:p.join(', ')};
};
}
