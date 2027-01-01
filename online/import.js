// Loads a collection from an Excel workbook with the same tabs and column names as the original mineral workbook.
// readWorkbook: file -> rows per tab. planImport: rows + what the app holds -> what would be added, without saving anything.
// importPage: the screen. Only this file knows about Excel; app.js gives it the lists and saves the result.
{
const T={en:{im_btn:'Load from Excel',im_h:'Load a collection from Excel',im_p:'For a workbook with the same tabs and column names as the mineral database: a “specimen” tab with one row per piece, and the lists for minerals, localities, source, owner and so on. Your Excel file is not changed.',
im_first:'There are already specimens in the app. They stay as they are, but {a}make a backup{b} first, because loading can’t be undone with one click.',im_pick:'Choose an Excel file',im_busy:'Reading the file…',im_other:'Choose another file',
im_bad:'This file can’t be read. Open it in Excel, save it as “Excel Workbook (.xlsx)” without a password, and choose that file.',im_nocol:'No specimens tab found. One tab needs a column called mineral_main, with one specimen per row below it.',im_none:'The columns are right, but there are no specimens in this file.',
im_found:'{n} specimens in {f}',im_new:'{n} new specimens',im_new1:'1 new specimen',im_same:'{n} already in the app, left as they are',im_clash:'Number already used by another piece: {n}',
im_skip:'Leave them out',im_skip_p:'Right if you load a newer version of a file you loaded before.',im_ren:'Load them with a new number',im_ren_p:'Right if this is someone else’s or a second collection. The number from Excel goes into the notes.',
im_lists:'New in your lists',im_unused:'Also add list entries that no specimen uses ({n})',im_check:'Please check',im_rows:'row {r}',im_rowsn:'rows {r}',im_more:'and {n} more',im_ex:'The first new specimens',
im_load:'Load {n} specimens',im_load1:'Load 1 specimen',im_loadl:'Load the lists',im_nothing:'There is nothing new to load.',im_saving:'Loading {n} of {t}. Keep this page open.',im_done:'Done. Specimens loaded: {n}.',im_left:'Left out because of their number: {n}.',im_err:'Stopped after {n} of {t}. Check your connection and press “Continue”.',im_full:'Stopped after {n} of {t}: the storage is full.',im_go:'Continue',im_see:'View the collection',
w_nomin:'No mineral filled in, so not loaded',w_year:'Not a year; the text went into the notes',w_value:'Value or currency not recognised; it went into the notes',w_cur:'Value without currency; euro is assumed',w_minid:'MinID not recognised; it went into the notes',w_code:'Unknown code; it went into the notes',w_cc:'Country of the locality not recognised; set to “Unknown”',im_gone:'Leave out the specimens that left the collection ({n}). Their numbers are not used again.',w_loc:'Locality described differently in the app; the app’s own description is used',w_nr:'No usable number; the next free number is given',w_comp:'More than five other minerals; the rest went into the notes',w_col:'Columns the app doesn’t have, not loaded: {c}'},
nl:{im_btn:'Laden uit Excel',im_h:'Verzameling laden uit Excel',im_p:'Voor een werkmap met dezelfde tabbladen en kolomnamen als de mineralendatabase: een tabblad “specimen” met één rij per stuk, en de lijsten voor mineralen, vindplaatsen, bron, eigenaar enzovoort. Je Excel-bestand verandert niet.',
im_first:'Er staan al stukken in de app. Die blijven zoals ze zijn, maar {a}maak eerst een reservekopie{b}, want laden kun je niet met één klik ongedaan maken.',im_pick:'Kies een Excel-bestand',im_busy:'Bestand lezen…',im_other:'Kies een ander bestand',
im_bad:'Dit bestand kan niet worden gelezen. Open het in Excel, bewaar het als “Excel-werkmap (.xlsx)” zonder wachtwoord en kies dat bestand.',im_nocol:'Geen tabblad met stukken gevonden. Eén tabblad moet een kolom mineral_main hebben, met daaronder één stuk per rij.',im_none:'De kolommen kloppen, maar er staan geen stukken in dit bestand.',
im_found:'{n} stukken in {f}',im_new:'{n} nieuwe stukken',im_new1:'1 nieuw stuk',im_same:'{n} staan al in de app en blijven zoals ze zijn',im_clash:'Nummer al in gebruik door een ander stuk: {n}',
im_skip:'Weglaten',im_skip_p:'Goed als je een nieuwere versie laadt van een bestand dat je al eerder laadde.',im_ren:'Laden met een nieuw nummer',im_ren_p:'Goed als dit de verzameling van iemand anders of een tweede verzameling is. Het nummer uit Excel komt in de notities.',
im_lists:'Nieuw in je lijsten',im_unused:'Voeg ook lijstgegevens toe die geen enkel stuk gebruikt ({n})',im_check:'Kijk dit even na',im_rows:'rij {r}',im_rowsn:'rijen {r}',im_more:'en nog {n}',im_ex:'De eerste nieuwe stukken',
im_load:'{n} stukken laden',im_load1:'1 stuk laden',im_loadl:'Lijsten laden',im_nothing:'Er is niets nieuws om te laden.',im_saving:'{n} van {t} laden. Laat deze pagina open.',im_done:'Klaar. Geladen stukken: {n}.',im_left:'Weggelaten vanwege hun nummer: {n}.',im_err:'Gestopt na {n} van {t}. Controleer je verbinding en klik op “Verdergaan”.',im_full:'Gestopt na {n} van {t}: de opslag is vol.',im_go:'Verdergaan',im_see:'Bekijk de verzameling',
w_nomin:'Geen mineraal ingevuld, dus niet geladen',w_year:'Geen jaartal; de tekst staat in de notities',w_value:'Waarde of munt niet herkend; staat in de notities',w_cur:'Waarde zonder munt; euro aangenomen',w_minid:'MinID niet herkend; staat in de notities',w_code:'Onbekende code; staat in de notities',w_cc:'Land van de vindplaats niet herkend; op “Unknown” gezet',im_gone:'Stukken die weg zijn uit de verzameling niet laden ({n}). Hun nummers worden niet opnieuw gebruikt.',w_loc:'Vindplaats staat in de app met een andere omschrijving; die van de app wordt gebruikt',w_nr:'Geen bruikbaar nummer; het volgende vrije nummer wordt gegeven',w_comp:'Meer dan vijf andere mineralen; de rest staat in de notities',w_col:'Kolommen die de app niet heeft, niet geladen: {c}'},
it:{im_btn:'Carica da Excel',im_h:'Carica una collezione da Excel',im_p:'Per una cartella di lavoro con gli stessi fogli e nomi di colonna del database dei minerali: un foglio “specimen” con una riga per pezzo e gli elenchi di minerali, località, provenienza, persone e così via. Il tuo file Excel non viene modificato.',
im_first:'Nell’app ci sono già dei campioni. Restano come sono, ma {a}fai prima un backup{b}, perché il caricamento non si può annullare con un clic.',im_pick:'Scegli un file Excel',im_busy:'Lettura del file…',im_other:'Scegli un altro file',
im_bad:'Questo file non si può leggere. Aprilo in Excel, salvalo come “Cartella di lavoro di Excel (.xlsx)” senza password e scegli quel file.',im_nocol:'Nessun foglio con campioni trovato. Un foglio deve avere una colonna chiamata mineral_main, con un campione per riga sotto.',im_none:'Le colonne sono giuste, ma in questo file non ci sono campioni.',
im_found:'{n} campioni in {f}',im_new:'{n} campioni nuovi',im_new1:'1 campione nuovo',im_same:'{n} già nell’app, lasciati come sono',im_clash:'Numero già usato da un altro pezzo: {n}',
im_skip:'Non caricarli',im_skip_p:'Giusto se carichi una versione più recente di un file già caricato.',im_ren:'Caricali con un nuovo numero',im_ren_p:'Giusto se è la collezione di un’altra persona o una seconda collezione. Il numero di Excel va nelle note.',
im_lists:'Novità nei tuoi elenchi',im_unused:'Aggiungi anche le voci degli elenchi che nessun campione usa ({n})',im_check:'Da controllare',im_rows:'riga {r}',im_rowsn:'righe {r}',im_more:'e altre {n}',im_ex:'I primi campioni nuovi',
im_load:'Carica {n} campioni',im_load1:'Carica 1 campione',im_loadl:'Carica gli elenchi',im_nothing:'Non c’è nulla di nuovo da caricare.',im_saving:'Caricamento {n} di {t}. Tieni aperta questa pagina.',im_done:'Fatto. Campioni caricati: {n}.',im_left:'Non caricati a causa del numero: {n}.',im_err:'Interrotto dopo {n} di {t}. Controlla la connessione e premi “Continua”.',im_full:'Interrotto dopo {n} di {t}: lo spazio di archiviazione è esaurito.',im_go:'Continua',im_see:'Vedi la collezione',
w_nomin:'Nessun minerale indicato, quindi non caricato',w_year:'Non è un anno; il testo è nelle note',w_value:'Valore o valuta non riconosciuti; sono nelle note',w_cur:'Valore senza valuta; si presume euro',w_minid:'MinID non riconosciuto; è nelle note',w_code:'Codice sconosciuto; è nelle note',w_cc:'Paese della località non riconosciuto; impostato su “Unknown”',im_gone:'Non caricare i campioni che hanno lasciato la collezione ({n}). I loro numeri non vengono riutilizzati.',w_loc:'Località descritta diversamente nell’app; si usa la descrizione dell’app',w_nr:'Nessun numero utilizzabile; viene dato il prossimo numero libero',w_comp:'Più di cinque altri minerali; il resto è nelle note',w_col:'Colonne che l’app non ha, non caricate: {c}'}};
for(const l in T)Object.assign(TEXT[l],T[l]);

/* ---------- reading .xlsx ---------- */
const xml=s=>s.replace(/&(?:#x([\da-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi,(_,h,d,n)=>n?{lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[n.toLowerCase()]:String.fromCodePoint(h?parseInt(h,16):+d)).replace(/_x000D_/g,'');
const texts=s=>[...s.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g,'').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?t>/g)].map(m=>xml(m[1])).join('');
const attr=(s,n)=>{const m=new RegExp('(?:^|\\s)'+n+'="([^"]*)"').exec(s);return m?xml(m[1]):''};
const colNo=r=>{let n=0;for(const c of r){if(c<'A'||c>'Z')break;n=n*26+c.charCodeAt(0)-64}return n-1};
async function readWorkbook(file,wanted){
  const zip=await readZip(file),get=async n=>{const f=zip.get(n);return f?await (await f()).text():''};
  const book=await get('xl/workbook.xml'),rel=await get('xl/_rels/workbook.xml.rels');if(!book||!rel)throw new Error('no workbook');
  const target={};for(const m of rel.matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g))target[attr(m[1],'Id')]=attr(m[1],'Target');
  const strings=[...(await get('xl/sharedStrings.xml')).matchAll(/<(?:\w+:)?si\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)].map(m=>texts(m[1]||''));
  const list=[...book.matchAll(/<(?:\w+:)?sheet\s([^>]*)>/g)].map(m=>({name:attr(m[1],'name'),path:target[attr(m[1],'\\w+:id')]||''}));
  const out=new Map();
  const load=async s=>{
    const x=await get(s.path.startsWith('/')?s.path.slice(1):'xl/'+s.path.replace(/^\.\//,'')),rows=[];let rn=0;
    for(const r of x.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)){
      rn=+attr(r[1],'r')||rn+1;if(!r[2])continue;const row=[];let cn=-1;
      for(const c of r[2].matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)){
        const ref=attr(c[1],'r');cn=ref?colNo(ref):cn+1;if(!c[2]||cn>200)continue;
        const ty=attr(c[1],'t'),v=/<(?:\w+:)?v(?:\s[^>]*)?>([^<]*)</.exec(c[2])?.[1];let y;
        if(ty==='inlineStr')y=texts(c[2]);else if(v==null||ty==='e')continue;
        else if(ty==='s')y=strings[+v];else if(ty==='str'||ty==='d')y=xml(v);else if(ty==='b')y=+v;else y=+(+v).toPrecision(14);
        if(y===''||y==null||(typeof y==='string'&&/^#(N\/A|REF!|VALUE!|NAME\?|DIV\/0!|NUM!|NULL!)$/.test(y)))continue;
        row[cn]=y;
      }
      if(row.length)rows.push([rn,row]);
    }
    return rows;
  };
  for(const s of list)if(wanted.includes(s.name.trim().toLowerCase()))out.set(s.name.trim().toLowerCase(),await load(s));
  if(!table(out.get('specimen'),'mineral_main')){ // the specimen tab has another name: take the first tab with the right column
    out.delete('specimen');
    for(const s of list)if(!wanted.includes(s.name.trim().toLowerCase())){const r=await load(s);if(table(r,'mineral_main')&&table(r,'mineral_main').cols.some(c=>['mineral_number','specimen_counter','locality_code'].includes(c))){out.set('specimen',r);break}}
  }
  return out;
}
const SAME={acquisition_year:'aquisition_year',min_id:'minid',specimen_number:'specimen_counter',specimen_nr:'specimen_counter',mineral_counter:'specimen_counter',status:'status_code',old_label:'old_labels',locality_detailed:'locality_description'};
const head=x=>{const h=String(x??'').trim().toLowerCase().replace(/[\s-]+/g,'_');return SAME[h]||h};
// Finds the heading row and turns the rows below it into {column: value}. Of two columns with one name, the first filled one counts.
function table(rows,need){
  for(let i=0;i<Math.min(10,rows?.length||0);i++){
    const H=Array.from(rows[i][1],head);if(!H.includes(need))continue;
    return {cols:H.filter(Boolean),rows:rows.slice(i+1).map(([r,c])=>{const o={_r:r};c.forEach((v,k)=>{const h=H[k];if(h&&(o[h]==null||o[h]===''))o[h]=v});return o})};
  }
  return null;
}

/* ---------- from rows to records ---------- */
const TABS=['specimen','locality','mineral','source_owner','source_location','size_class','specimen_status','source'];
const KNOWN=['specimen_counter','mineral_main_p','mineral_variety_p','companions','strunz_nr','locality_description','country_code','strunzcode','specimen_counter_old','status_code','mineral_main','mineral_variety','mineral_number_calculation','mineral_number','locality_code','source','year_found','source_owner','source_location','aquisition_year','old_labels','specimen_value','currency_code','size_class','companion1','companion2','companion3','companion4','companion5','description_label','description_other','minid','print','print_old_label',
  'crystal_form','formula','formula_p','tl','tl_print','frl_print','mineral_number_counts','minid_link','mineral_all'];
const txt=x=>x==null?'':String(x).replace(/\r\n?/g,'\n').replace(/[\u00a0\t ]+/g,' ').trim();
const name=x=>x===0?'':txt(x).replace(/\s+/g,' ');
const yes=x=>x===1||/^(1|x|ja|yes|y|j|true|waar)$/i.test(txt(x));
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){a=a*33^s.charCodeAt(i);b=b*31^s.charCodeAt(i);a|=0;b|=0}return (a>>>0).toString(36)+(b>>>0).toString(36)};
function planImport(book,X,opt){
  const k=x=>X.fold(name(x)),P={add:{minerals:[],localities:[],people:[],shops:[],sources:[],statuses:[],sizes:[]},specimens:[],clash:[],same:0,gone:0,total:0,warn:new Map(),unused:0,numbers:new Map()};
  const S=table(book.get('specimen'),'mineral_main');if(!S)return null;
  const warn=(w,r)=>{if(!P.warn.has(w))P.warn.set(w,[]);const l=P.warn.get(w);if(!l.includes(r))l.push(r)};
  let using=true;                                  // false while going through the list tabs themselves
  const create=(col,p,doc)=>{const id=X.newId(p);P.add[col].push({id,doc,used:using});return id};

  /* minerals: by name; a variety by its own name under its mineral */
  const mains=new Map(),vars=new Map(),anyM=new Map(),put1=(m,a,b)=>{if(a&&!m.has(a))m.set(a,b)};
  for(const src of [X.MIN,X.baseMin])for(const [id,m] of src){if(m.unknown)continue;if(m.parent)put1(vars,m.parent+'|'+k(m.name),id);else put1(mains,k(m.name),id)}
  for(const [id,m] of X.MIN)if(!m.unknown&&m.parent)put1(anyM,k(m.name),id);
  const ML=table(book.get('mineral'),'mineral_main')?.rows||[],mInfo=new Map();
  for(const r of ML)put1(mInfo,k(r.mineral_main)+'|'+k(r.mineral_variety),r);
  const extra=i=>{const at=l=>[...new Set(l.filter(x=>name(i[x])).map(x=>locality({locality_code:i[x],locality_description:i[x.replace(/^(typelocality)/,'$1_detailed').replace(/(occurrence)$/,'$1_detailed')]})).filter(Boolean))],
    tl=at(['typelocality_1','typelocality_2','typelocality_3']),fr=at(['first_recorded_occurrence']);return {...(tl.length?{tl}:{}),...(fr.length?{fr}:{})}};
  const strunzOk=x=>/^[1-9]\//.test(name(x))?name(x):'';
  const mineral=(n,row)=>{const f=k(n);if(!f)return '';if(['unknown','onbekend','?','unidentified','niet gedetermineerd'].includes(f))return 'unknown';
    let id=mains.get(f);if(!id){const i=mInfo.get(f+'|')||{};id=create('minerals','u',{name:name(n),strunz:strunzOk(i.strunzcode)||strunzOk(row?.strunzcode),formula:txt(i.formula),...(yes(i.group)?{group:1}:{}),...extra(i)});mains.set(f,id)}return id};
  const variety=(m,mn,n)=>{const f=k(n);if(!f||m==='unknown')return '';let id=vars.get(m+'|'+f);
    if(!id){const i=mInfo.get(k(mn)+'|'+f)||{};id=create('minerals','u',{name:name(n),strunz:strunzOk(i.strunzcode),formula:txt(i.formula),parent:m});vars.set(m+'|'+f,id);put1(anyM,f,id)}return id};

  /* localities: the same short name can exist more than once, so the full description counts too */
  const locFull=new Map(),locName=new Map();
  for(const src of [X.LOC,X.baseLoc])for(const [id,l] of src){put1(locFull,k(l.name)+'|'+k(l.full),id);const f=k(l.name);if(!locName.has(f))locName.set(f,[]);if(!locName.get(f).includes(id))locName.get(f).push(id)}
  const LL=table(book.get('locality'),'locality_code')?.rows||[],lInfo=new Map();for(const r of LL)put1(lInfo,k(r.locality_code),r);
  const alias=new Map(LOCALIAS.map(([n,c,id])=>[c+'|'+k(n),id])),there=[...X.LOC.values()];
  const made=new Map();                            // country of what this file adds
  const locality=r=>{
    const n=name(r.locality_code)||name(r.locality_description).split(',')[0].trim(),f=k(n);if(!f)return '';const i=lInfo.get(f)||{};
    const full=name(r.locality_description)||name(i.locality_description),cc0=(name(r.country_code)||name(i.country_code)).toUpperCase();
    let id=locFull.get(f+'|'+k(full));if(id)return id;
    const near=locName.get(f)||[];
    if(!full&&near.length)return near.find(x=>(X.LOC.get(x)?.cc||made.get(x))===cc0)||near[0];
    let cc=X.CN.has(cc0)&&cc0!=='XX'?cc0:parseLocality(full)?.cc||'';if(!cc){cc='XX';if(cc0!=='XX')warn('w_cc',r._r)}
    // the same place, described in other words, is not added again
    const old=X.LOC.has(alias.get(cc+'|'+f))?alias.get(cc+'|'+f):(there.find(l=>k(l.name)===f&&samePlace(l,{name:n,cc,full}))||there.find(l=>samePlace(l,{name:n,cc,full})))?.id;
    if(old){if(r._r&&r.mineral_main)warn('w_loc',r._r);locFull.set(f+'|'+k(full),old);return old}
    const doc={name:n,cc,full:full||n+(cc==='XX'?'':', '+X.CN.get(cc))};
    id=locFull.get(f+'|'+k(doc.full));if(id)return id;
    id=create('localities','u',doc);made.set(id,cc);locFull.set(f+'|'+k(full),id);locFull.set(f+'|'+k(doc.full),id);locName.set(f,[...near,id]);return id};

  /* people, shops and the short code lists */
  const plain=col=>{const m=new Map();for(const [id,d] of X.rows[col])put1(m,k(d.name),id);return n=>{const f=k(n);if(!f)return '';if(!m.has(f))m.set(f,create(col,'u',{name:name(n)}));return m.get(f)}};
  const person=plain('people'),shop=plain('shops');
  const coded=(col,set,tab,c,d)=>{
    const m=new Map(),byName=new Map(),info=new Map();for(const x of X.codeItems(set)){put1(m,x.code.toUpperCase(),x.id);for(const n of [x.en,x.nl])put1(byName,k(n),x.id)}
    const rows=table(book.get(tab),c)?.rows||[];for(const r of rows)put1(info,name(r[c]).toUpperCase(),name(r[d]));
    const find=(v,r)=>{const u=name(v).toUpperCase();if(!u)return '?';if(m.has(u))return m.get(u);const o=Object.entries(CODE_ALSO[set]||{}).find(e=>e[1]===u)?.[0];if(o&&m.has(o))return m.get(o);if(byName.has(k(v)))return byName.get(k(v));
      if(!/^[A-Z0-9]{1,4}$/.test(u)||(!info.has(u)&&r))return null;
      const id=create(col,'u',{code:u,en:X.lang==='en'?info.get(u)||u:'',nl:X.lang==='nl'?info.get(u)||u:'',it:X.lang==='it'?info.get(u)||u:'',limits:'',out:false});m.set(u,id);return id};
    return {find,all:()=>rows.forEach(r=>name(r[c])&&find(r[c]))}};
  const src=coded('sources','src','source','source_code','source_description'),stat=coded('statuses','status','specimen_status','status_code','status_description'),size=coded('sizes','size','size_class','size_class_code','size_class_description');

  /* numbers already in use */
  const byNr=new Map(),byN=new Map(),xl=new Set(),hi=new Map(X.numbers),up=(a,b)=>{if(b>(hi.get(a)||0))hi.set(a,b)};
  for(const s of X.rows.specimens.values()){byNr.set(s.nr,s);byN.set(s.m+'|'+s.n,s);if(s.xl)xl.add(s.xl);up('_all',s.nr);up(s.m,s.n)}
  const whole=x=>{const n=typeof x==='number'?x:/^\d+$/.test(txt(x))?+txt(x):0;return Number.isInteger(n)&&n>0&&n<1e7?n:0};
  const now=new Date().getFullYear(),later=[],left=new Set(X.codeItems('status').filter(x=>x.out).map(x=>x.id)),goneM=new Set();
  for(const r of S.rows){
    if(!name(r.mineral_main)){if(['mineral_variety','locality_code','source_owner','source_location','description_label','description_other','companion1','year_found','specimen_value'].some(c=>name(r[c])))warn('w_nomin',r._r);continue}
    P.total++;
    if(left.has(stat.find(r.status_code))){P.gone++;if(opt.gone){const m=mineral(r.mineral_main,r),nr=whole(r.specimen_counter),n=whole(r.mineral_number);if(nr)up('_all',nr);if(n){up(m,n);goneM.add(m)}continue}} // its numbers stay used
    const more=[],keep=(c,v)=>more.push(c+': '+txt(v));
    const year=c=>{const v=r[c];if(v==null||v===0||txt(v)==='')return '';let y=/^\d{4}$/.test(txt(v))?+v:0;
      if(!y){ // a full date: keep the year in its field and the date in the notes
        if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Date.UTC(1899,11,30)+Math.floor(v)*864e5);y=d.getUTCFullYear();keep(c,d.toISOString().slice(0,10))}
        else{const all=txt(v).match(/(?<!\d)(1[5-9]|20)\d\d(?!\d)/g)||[];y=all.length===1?+all[0]:0;keep(c,v);if(!y)warn('w_year',r._r)}
      }else if(y<1500||y>now){keep(c,v);warn('w_year',r._r);y=0}
      return y?String(y):''};
    const code=(l,c)=>{const id=l.find(r[c],r);if(id===null){keep(c,r[c]);warn('w_code',r._r);return '?'}return id};
    const m=mineral(r.mineral_main,r),v=variety(m,r.mineral_main,r.mineral_variety);
    let value=null,cur='EUR';
    if(r.specimen_value!=null&&txt(r.specimen_value)!==''){
      let t=txt(r.specimen_value).replace(/[\s€]/g,'');if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t))t=t.replace(/,/g,'');
      const c0=name(r.currency_code).toUpperCase(),c=c0==='DHS'?'AED':c0;
      if(typeof r.specimen_value==='number'?r.specimen_value<0:!/^\d+(\.\d+)?$/.test(t)||false)keep('specimen_value',r.specimen_value+' '+c0),warn('w_value',r._r);
      else if(c&&!X.CUR.has(c))keep('specimen_value',r.specimen_value+' '+c0),warn('w_value',r._r);
      else if(+t>0||c){value=typeof r.specimen_value==='number'?r.specimen_value:+t;if(c)cur=c;else warn('w_cur',r._r)}
    }
    let minid=name(r.minid).toUpperCase().replace(/^([A-Z0-9]{3})[ -]?([A-Z0-9]{3})$/,'$1-$2');if(minid&&!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(minid)){keep('MinID',r.minid);warn('w_minid',r._r);minid=''}
    const comp=[];for(let i=1;i<=9;i++){const c=r['companion'+i];if(!k(c))continue;const id=mains.get(k(c))||anyM.get(k(c))||mineral(c);if(id==='unknown'||comp.includes(id))continue;if(comp.length<5)comp.push(id);else keep('companion'+i,c),warn('w_comp',r._r)}
    const s={m,v,loc:locality(r),status:code(stat,'status_code'),src:code(src,'source'),found:year('year_found'),owner:person(r.source_owner),place:shop(r.source_location),got:year('aquisition_year'),value,cur,size:code(size,'size_class'),comp,
      label:r.description_label===0?'':txt(r.description_label),notes:r.description_other===0?'':txt(r.description_other),minid,form:r.crystal_form===0?'':txt(r.crystal_form),oldLabels:yes(r.old_labels)||+txt(r.old_labels)>0,print:yes(r.print),photos:[],main:''};
    if(more.length)s.notes=[s.notes,...more].filter(Boolean).join('\n');
    const nr=whole(r.specimen_counter),n=whole(r.mineral_number),key=hash(JSON.stringify([nr,k(r.mineral_main),k(r.mineral_variety),n,k(r.locality_code),k(r.locality_description),s.notes,s.label,k(r.source_owner),k(r.source_location),s.found,s.got,r.specimen_value??'']));
    const a=byNr.get(nr),b=byN.get(m+'|'+n);
    if((a&&a===b&&!a._new)||xl.has(key)){P.same++;continue}
    if((nr&&a)||(n&&b)){P.clash.push(r._r);if(opt.clash==='new'){s.notes=[s.notes,`Excel: ${[nr&&'#'+nr,[strunzOk(r.strunzcode),n].filter(Boolean).join('_')].filter(Boolean).join(', ')}`].filter(Boolean).join('\n');s.xl=key;later.push([s,0,0])}continue}
    if(!nr||!n){warn('w_nr',r._r);s.xl=key}
    const e={...s,_new:1};if(nr){byNr.set(nr,e);up('_all',nr);s.nr=nr}if(n){byN.set(m+'|'+n,e);up(m,n);s.n=n}
    if(nr&&n)P.specimens.push(s);else later.push([s,nr,n]);
  }
  // new numbers come after the highest one ever used, in the app and in this file
  for(const [s,nr,n] of later){if(!nr){s.nr=(hi.get('_all')||0)+1;up('_all',s.nr)}if(!n){s.n=(hi.get(s.m)||0)+1;up(s.m,s.n)}P.specimens.push(s)}
  // records of rows that are left out don't count as use of a new list entry
  const used=new Set(P.specimens.flatMap(s=>[s.m,s.v,s.loc,s.owner,s.place,s.src,s.status,s.size,...s.comp]));
  using=false;
  for(const r of ML)if(name(r.mineral_main)){const m=mineral(r.mineral_main,r);if(name(r.mineral_variety))variety(m,r.mineral_main,r.mineral_variety)}
  const w=P.warn;P.warn=new Map();for(const r of LL)if(name(r.locality_code))locality(r);P.warn=w;
  for(const [tab,f] of [['source_owner',person],['source_location',shop]])for(const r of table(book.get(tab),tab)?.rows||[])f(r[tab]);
  src.all();stat.all();size.all();
  for(const x of P.add.minerals)if(used.has(x.id)&&x.doc.parent)used.add(x.doc.parent);
  for(const c in P.add){for(const x of P.add[c]){x.used=used.has(x.id);if(!x.used)P.unused++}if(!opt.unused)P.add[c]=P.add[c].filter(x=>x.used)}
  const own=new Set(P.specimens.map(s=>s.m));for(const [a,b] of hi)if((a==='_all'?P.specimens.length:own.has(a)||(goneM.has(a)&&(X.MIN.has(a)||P.add.minerals.some(x=>x.id===a))))&&b>(X.numbers.get(a)||0))P.numbers.set(a,b);
  const odd=S.cols.filter((c,i)=>!KNOWN.includes(c)&&S.cols.indexOf(c)===i&&!/^companion\d$/.test(c)&&S.rows.some(r=>name(r.mineral_main)&&name(r[c])));
  P.odd=odd;return P;
}

/* ---------- screen ---------- */
window.importPage=A=>{
  const {t,esc,$}=A;let st={};
  const opt=()=>({clash:st.clash||'skip',unused:st.unused!==false,gone:st.gone!==false});
  const plan=async()=>{st.plan=planImport(st.book,{...A.data(),numbers:st.numbers},opt())};
  const button=(id,label,cls='')=>`<button type="button" class="b ${cls}" id="${id}" data-im="${id}">${esc(label)}</button>`;
  function draw(){
    const box=$('#im');if(!box)return;const P=st.plan,file='<input type="file" id="im-file" accept=".xlsx,.xlsm" hidden>';
    if(st.busy){box.innerHTML=`<p role="status"><b>${esc(st.busy)}</b></p>`;return}
    if(st.left){box.innerHTML=`<p class="err" role="alert">${esc(st.err)}</p><div class="row">${button('im-go',t('im_go'),'pri')}</div>`;return}
    const first=A.data().rows.specimens.size?`<p>${esc(t('im_first')).replace('{a}','<a href="#account">').replace('{b}','</a>')}</p>`:'';
    if(!P){box.innerHTML=`${st.done?'':first}${st.done?`<p role="status"><b>${esc(st.done)}</b></p><div class="row"><a class="btn add" href="#collection">${esc(t('im_see'))}</a>${button('im-pick',t('im_other'))}</div>`:`<div class="row"><button type="button" class="b pri" id="im-pick" data-im="im-pick"${A.can()?'':' disabled'}>${esc(t('im_pick'))}</button></div>`}${file}${st.err?`<p class="err" role="alert">${esc(st.err)}</p>`:''}`;return}
    const n=P.specimens.length,lists=Object.entries(P.add).filter(([,l])=>l.length),nl=lists.reduce((a,[,l])=>a+l.length,0);
    const radio=(v,h,p)=>`<label class="opt"><input type="radio" name="im-clash" id="im-c-${v}" value="${v}"${opt().clash===v?' checked':''}><span><b>${esc(t(h))}</b><small>${esc(t(p))}</small></span></label>`;
    const some=(l,max,f=x=>x)=>l.slice(0,max).map(f).join(', ')+(l.length>max?' '+t('im_more',{n:l.length-max}):'');
    const warns=[...P.warn].map(([w,r])=>`<li>${esc(t(w))} (${esc(t(r.length>1?'im_rowsn':'im_rows',{r:some(r,12)}))})</li>`).concat(P.odd.length?[`<li>${esc(t('w_col',{c:P.odd.join(', ')}))}</li>`]:[]);
    box.innerHTML=`${n||nl?first:''}<h2>${esc(t('im_found',{n:P.total,f:st.file}))}</h2><ul class="im"><li><b>${esc(n===1?t('im_new1'):t('im_new',{n}))}</b></li>${P.same?`<li>${esc(t('im_same',{n:P.same}))}</li>`:''}${P.clash.length?`<li>${esc(t('im_clash',{n:P.clash.length}))} (${esc(t(P.clash.length>1?'im_rowsn':'im_rows',{r:some(P.clash,12)}))})</li>`:''}</ul>
    ${P.gone?`<label class="chk"><input type="checkbox" id="im-gone"${opt().gone?' checked':''}>${esc(t('im_gone',{n:P.gone}))}</label>`:''}
    ${P.clash.length?radio('skip','im_skip','im_skip_p')+radio('new','im_ren','im_ren_p'):''}
    ${warns.length?`<h2>${esc(t('im_check'))}</h2><ul class="im">${warns.join('')}</ul>`:''}
    ${nl||P.unused?`<h2>${esc(t('im_lists'))}</h2>${nl?`<ul class="im">${lists.map(([c,l])=>`<li><b>${esc(t('l_'+c))} (${l.length})</b>: ${esc(some(l,8,x=>x.doc.name||x.doc.code))}</li>`).join('')}</ul>`:''}${P.unused?`<label class="chk"><input type="checkbox" id="im-unused"${opt().unused?' checked':''}>${esc(t('im_unused',{n:P.unused}))}</label>`:''}`:''}
    ${n?`<h2>${esc(t('im_ex'))}</h2><ul class="im">${P.specimens.slice(0,5).map(s=>`<li>${esc(A.describe(s,P.add))}</li>`).join('')}</ul>`:''}
    ${n||nl?'':`<p><b>${esc(t('im_nothing'))}</b></p>`}<div class="row" style="margin-top:20px">${n||nl?button('im-load',n===1?t('im_load1'):n?t('im_load',{n}):t('im_loadl'),'pri'):''}${button('im-pick',t('im_other'))}${button('im-no',t('cancel'))}</div>${file}`;
  }
  async function pick(f){
    st={busy:t('im_busy'),file:f.name};draw();await new Promise(r=>setTimeout(r,60));
    let book;try{book=await readWorkbook(f,TABS)}catch(e){console.warn(e);st={err:t('im_bad')};return draw()}
    if(!book.has('specimen')){st={err:t('im_nocol')};return draw()}
    try{st.book=book;st.numbers=await A.numbers();await plan();st.busy='';if(!st.plan.total)st={err:t('im_none')}}catch(e){console.error(e);st={err:t('bk_fail')}}
    draw();
  }
  async function load(){
    if(st.busy)return;
    if(!st.left){
      st.busy=t('im_busy');draw();
      try{st.numbers=await A.numbers();await plan()}catch(e){console.error(e);st={err:t('e_save')};return draw()} // once more, with what the app holds right now
      const P=st.plan;st.total=0;st.n=P.specimens.length;
      const rec=[...[...P.numbers].map(([k,last])=>['numbers',k,{last}])];
      const lists=Object.entries(P.add).flatMap(([c,l])=>l.map(x=>[c,x.id,x.doc])).sort((a,b)=>!!a[2].parent-!!b[2].parent);
      st.left=[rec,lists,P.specimens.map(s=>['specimens',A.newId('s'),s])];st.total=st.left.reduce((a,l)=>a+l.length,0);st.out=opt().clash==='skip'?P.clash.length:0;
    }
    const show=()=>{st.busy=t('im_saving',{n:st.total-st.left.reduce((a,l)=>a+l.length,0),t:st.total});const b=$('#im [role=status] b');if(b)b.textContent=st.busy;else draw()};show();
    try{for(const l of st.left)await A.save(l,show);st={done:t('im_done',{n:st.n})+(st.out?' '+t('im_left',{n:st.out}):'')};A.finished()}
    catch(e){console.error(e);const n=st.total-st.left.reduce((a,l)=>a+l.length,0);st.busy='';st.err=t(e?.code==='quota_exceeded'||e?.name==='QuotaExceededError'?'im_full':'im_err',{n,t:st.total})}
    draw();
  }
  document.addEventListener('click',e=>{const a=e.target.closest('[data-im]')?.dataset.im;if(a==='im-pick')$('#im-file').click();else if(a==='im-no'){st={};draw()}else if(a==='im-load'||a==='im-go')load()});
  document.addEventListener('input',async e=>{const el=e.target;
    if(el.id==='im-file'){const f=el.files[0];el.value='';if(f)pick(f)}
    else if(el.name==='im-clash'||el.id==='im-unused'||el.id==='im-gone'){if(el.id==='im-unused')st.unused=el.checked;else if(el.id==='im-gone')st.gone=el.checked;else st.clash=el.value;const id=el.id;await plan();draw();$('#'+id)?.focus()}});
  addEventListener('beforeunload',e=>{if(st.busy&&st.total)e.preventDefault()});
  return {draw,view(){
    if(!st.busy&&!st.left&&!st.plan)st={};
    $('#main').innerHTML=`<div class="bkp"><a href="#collection">${esc(t('back'))}</a><h1>${esc(t('im_h'))}</h1><p>${esc(t('im_p'))}</p><div id="im"></div></div>`;draw()}};
};
window.readWorkbook=readWorkbook;window.planImport=planImport;
}
