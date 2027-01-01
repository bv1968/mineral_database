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
    for(const l of ['en','nl','it'])try{const d=new Intl.DisplayNames([l],{type:'region',fallback:'none'});for(const [c] of COUNTRIES)try{add(d.of(c),c)}catch{}}catch{}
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

// Decides whether two localities {name,cc,full} are the same place, written differently.
{
const flat=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/[’'`´".]/g,'');
const KIND=new Set('mine mines mina mijn mijnen quarry quarries quary groeve groeves steengroeve steengroeven kalksteengroeve grube gruben gruva gruvan steinbruch carriere cava cantera miniera claim claims pegmatite pegmatiet coalmine steenkoolmijn steenkolenmijn kolenmijn schacht shaft the de la le les el los las di du des of and van der die das'.split(' '));
const FAR=new Set('usa us uk gb england scotland wales germany deutschland duitsland france frankrijk belgium belgie italy italie spain spanje greece griekenland morocco marokko switzerland zwitserland austria oostenrijk canada australia australie russia rusland czech republic czechia slovakia sweden norway portugal poland romania bulgaria hungary mexico chile bolivia peru brazil brazilie argentina china japan india pakistan namibia congo drc dem rep south africa zuid ireland turkey iran finland denmark greenland tanzania zambia zimbabwe madagascar mozambique province prov district dist region reg county co state department dept departement municipality mun area mts mountains mt north east west central area prefecture pref field complex city near'.split(' '));
const SAY={henegouwen:'hainaut',luik:'liege',namen:'namur',antwerpen:'antwerp',luxemburg:'luxembourg',toscana:'tuscany',toscane:'tuscany',toskana:'tuscany',sicilie:'sicily',sicilia:'sicily',sardinie:'sardinia',sardegna:'sardinia',bohemen:'bohemia',oeral:'urals',steiermark:'styria',karinthie:'carinthia',shaba:'katanga',sachsen:'saxony',saksen:'saxony',bretagne:'brittany',bourgogne:'burgundy',piemont:'piedmont',piemonte:'piedmont',attiki:'attica',attika:'attica',kazachstan:'kazakhstan',madagaskar:'madagascar',tunesia:'tunisia',tunesie:'tunisia',schwarzwald:'blackforest',genova:'genoa',saint:'st',sint:'st',dist:'district',distr:'district',prov:'province',provincie:'province',californie:'california',bolivie:'bolivia',siberie:'siberia',spanje:'spain',eilanden:'islands',canarische:'canary',zuid:'south',noord:'north'};
const cut=x=>flat(x).replace(/black forest|zwarte woud/g,'blackforest').split(/[^a-z0-9\u0400-\u04ff#]+/).filter(Boolean).map(w=>SAY[w]||w);
const cache=new Map();
const parts=l=>{const k=l.name+'|'+l.cc+'|'+l.full;let p=cache.get(k);if(!p){const n=cut(l.name),core=n.filter(w=>!KIND.has(w)),all=cut(l.full);p={n:n.join(' '),all:all.join(' '),core:(core.length?core:n).sort().join(' '),rest:new Set(all.filter(w=>w.length>2&&!FAR.has(w)&&!KIND.has(w)&&!n.includes(w)))};cache.set(k,p)}return p};
window.samePlace=(a,b)=>{
  if(a.cc!==b.cc&&a.cc&&b.cc&&a.cc!=='XX'&&b.cc!=='XX')return false;
  const p=parts(a),q=parts(b);if(p.all&&p.all===q.all)return true;if(p.n!==q.n&&p.core!==q.core)return false;
  if(!p.rest.size||!q.rest.size)return p.n===q.n;       // one says no more than name and country
  for(const w of p.rest)if(q.rest.has(w))return true;
  return p.n===q.n&&a.cc!=='US';                       // the USA has many mines with the same name
};
}
