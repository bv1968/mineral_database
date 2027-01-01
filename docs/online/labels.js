// Label sheets and label layout. All sizes in mm, type sizes in points.
// L4730REV: 10 x 27 labels, pitch 20.3 x 10 (same as Label Planet LP270/18). HERMA 8831: 6 x 11, edges 16.1 and 8.8, gap 5.08 (HERMA's own sheet).
window.LABELS={
  A:{code:'L4730REV',maker:'Avery',w:17.8,h:10,nx:10,ny:27,x0:4.75,y0:13.5,dx:20.3,dy:10,r:1.6,px:1,py:.6},
  B:{code:'8831',maker:'HERMA',w:25.4,h:25.4,nx:6,ny:11,x0:16.1,y0:8.8,dx:30.48,dy:25.4,r:2,px:3.3,py:1.6}
};
{
const PT=25.4/72;
const clean=x=>String(x||'').replace(/[☐◻]/g,'□').replace(/ə/g,'e').replace(/\s+/g,' ').trim(); // ə is not in the font
const words=x=>clean(x).split(' ').filter(Boolean).map(w=>[{t:w,k:0}]);
// Formula HTML to pieces that may break after a closing bracket, a comma or a hydrate dot; k: 1 subscript, 2 superscript.
function pieces(html){
  const box=document.createElement('div');box.innerHTML=html;const out=[];let cur=[];const cut=()=>{if(cur.length)out.push(cur);cur=[]};
  box.childNodes.forEach(n=>{const k=n.nodeName==='SUB'?1:n.nodeName==='SUP'?2:0,s=clean(n.textContent)||n.textContent;
    if(k){cur.push({t:s,k});return}
    for(const p of s.split(/(?<=[·,])|(?=[(\[{·])/))if(p){if(/^[(\[{·]/.test(p))cut();cur.push({t:p,k:0});if(/[·,]$/.test(p)&&p.length>1)cut()}});
  cut();return out;
}
// d: {name,tag,flag,short,formula,full,text}; flag TL (type locality) follows the number on A and stands in red in the top right corner of B; text only when filled in
const line=(type,d)=>words([d.tag,type==='B'&&d.flag==='TL'?'':d.flag].filter(Boolean).join(' '));
const blocks=(type,d)=>(type==='A'
  ?[{c:words(d.name),pt:5,b:1},{c:line(type,d),pt:5},{c:words(d.short),pt:4}]
  :[{c:words(d.name),pt:6,b:1},{c:line(type,d),pt:5},{c:pieces(d.formula),pt:5,tight:1},{c:words(d.full),pt:5},{c:words(d.text),pt:5}]).filter(b=>b.c.length);
const SC=.68;
// Breaks and centres the text; makes all of it smaller, step by step, until it fits. measure(text,pt,bold) gives mm.
// size: text size, 1 = standard. Larger text may use more of the label's width. out.z is the size that fitted.
window.layoutLabel=(type,d,measure,size=1)=>{
  if(type!=='B'||d.flag!=='TL')return layout(type,d,measure,size,0);
  const L=LABELS[type],pt=7*Math.min(1.4,Math.max(.8,size)),w=measure('TL',pt,1),x=L.w-L.py-w,y=L.py+pt*PT*.72,low=y+.3;
  const hits=o=>o.some(r=>r.y-r.pt*PT*.75<low&&r.x+measure(r.t,r.pt,r.b)>x-.5);
  let o=layout(type,d,measure,size,0);if(hits(o))o=layout(type,d,measure,size,low-L.py); // text in the way: keep the top strip free
  const z=o.z;o.push({t:'TL',x,y,pt,b:true,red:true});o.z=z;return o;
};
const layout=(type,d,measure,size,top)=>{
  const L=LABELS[type],px=Math.max(Math.min(L.px,1.6),L.px-Math.max(0,size-1)*6),W=L.w-2*px,H=L.h-2*L.py-top,bl=blocks(type,d);let lines,total,z=size;
  for(;;z-=.05){
    lines=[];total=0;let tooWide=false;
    for(const b of bl){
      const pt=b.pt*z,wd=c=>c.reduce((s,r)=>s+measure(r.t,r.k?pt*SC:pt,b.b),0),gap=b.tight?0:measure(' ',pt,b.b);let cur=null;
      for(const c of b.c){const w=wd(c);if(w>W)tooWide=true;
        if(cur&&cur.w+gap+w<=W){if(gap)cur.runs.push({t:' ',k:0});cur.runs.push(...c);cur.w+=gap+w}
        else{cur={runs:[...c],w,pt,b:b.b};lines.push(cur)}}
    }
    total=lines.reduce((s,l)=>s+l.pt*PT*1.22,0);
    if((total<=H&&!tooWide)||z-.05<Math.min(.5,size))break;
  }
  while(total>H&&lines.length>1)total-=lines.pop().pt*PT*1.22; // hopelessly long text: leave out the end
  let y=(L.h+top-total)/2;const out=[];
  for(const l of lines){
    const f=Math.min(1,W/l.w),pt=l.pt*f,lh=l.pt*PT*1.22;let x=(L.w-l.w*f)/2;const base=y+lh*.77;y+=lh;
    for(const r of l.runs){const p=r.k?pt*SC:pt;if(r.t!==' ')out.push({t:r.t,x,y:base+(r.k===1?pt*PT*.14:r.k===2?-pt*PT*.3:0),pt:p,b:!!l.b});x+=measure(r.t,p,l.b)}
  }
  out.z=z;return out;
};
let ready;
const script=(src,sri)=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;if(sri){s.integrity=sri;s.crossOrigin='anonymous'}s.onload=ok;s.onerror=()=>no(new Error(src));document.head.append(s)});
// The PDF library and the fonts are only fetched when labels are needed.
window.labelTools=()=>ready??=Promise.all([script('jspdf.js?v=f131dd04c037'),script('labelfonts.js?v=f131dd04c037')]).then(async()=>{
  for(const [n,w] of [['regular','400'],['bold','700']])try{const f=new FontFace('Carlito label',`url(data:font/ttf;base64,${LABEL_FONTS[n]})`,{weight:w});document.fonts.add(await f.load())}catch(e){console.warn(e)}
  const doc=newDoc();return (t,pt,b)=>{doc.setFont('Carlito',b?'bold':'normal');doc.setFontSize(pt);return doc.getTextWidth(t)};
}).catch(e=>{ready=null;throw e});
function newDoc(){
  const doc=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  doc.addFileToVFS('CR.ttf',LABEL_FONTS.regular);doc.addFont('CR.ttf','Carlito','normal');doc.addFileToVFS('CB.ttf',LABEL_FONTS.bold);doc.addFont('CB.ttf','Carlito','bold');
  return doc;
}
// items: label texts in order; start: first free label (1 = top left); sx, sy: correction for the printer in mm; stretch: mm that the bottom row moves down, the rows between in proportion.
window.labelPDF=(type,items,start,sx,sy,measure,size=1,stretch=0)=>{
  const L=LABELS[type],per=L.nx*L.ny,doc=newDoc();doc.viewerPreferences({PrintScaling:'None'});
  items.forEach((d,n)=>{
    const i=n+start-1,c=i%per;if(n&&!c)doc.addPage();
    const X=L.x0+(c%L.nx)*L.dx+sx,Y=L.y0+Math.floor(c/L.nx)*(L.dy+stretch/(L.ny-1))+sy;
    for(const r of layoutLabel(type,d,measure,size)){doc.setFont('Carlito',r.b?'bold':'normal');doc.setFontSize(r.pt);doc.setTextColor(...(r.red?[208,0,0]:[0,0,0]));doc.text(r.t,X+r.x,Y+r.y)}
  });
  return doc.output('blob');
};
// A plain table on A4 portrait. x: {title, sub, head: column names, rows: texts per column, page(n, total)}; call labelTools first.
window.listPDF=x=>{
  const doc=newDoc(),M=12,W=[13,40,41,60,24],G=2,BOTTOM=282,LH=3.9,font=(b,pt)=>{doc.setFont('Carlito',b?'bold':'normal');doc.setFontSize(pt)};
  const X=W.map((_,i)=>M+W.slice(0,i).reduce((a,b)=>a+b+G,0)),cut=(s,i)=>clean(s)?doc.splitTextToSize(clean(s),W[i]):[];
  doc.setProperties({title:x.title});let y;
  const head=()=>{font(1,9);const h=x.head.map(cut);h.forEach((l,i)=>doc.text(l,X[i],y,{lineHeightFactor:LH/(9*PT)}));y+=LH*(Math.max(...h.map(l=>l.length))-1)+1.8;doc.setDrawColor(0);doc.setLineWidth(.4);doc.line(M,y,210-M,y);y+=4.4};
  font(1,20);doc.text(x.title,M,20);font(0,9.5);doc.text(x.sub,210-M,20,{align:'right'});y=29;head();
  for(const r of x.rows){
    const c=r.map((s,i)=>{font(i===1,9);return cut(s,i)}),h=LH*Math.max(1,...c.map(l=>l.length));
    if(y+h-LH>BOTTOM){doc.addPage();y=16;head()}
    c.forEach((l,i)=>{if(l.length){font(i===1,9);doc.text(l,X[i],y,{lineHeightFactor:LH/(9*PT)})}});
    y+=h-LH+1.6;doc.setDrawColor(200);doc.setLineWidth(.15);doc.line(M,y,210-M,y);y+=4.2;
  }
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);font(0,8);doc.text(x.page(i,n),210-M,290,{align:'right'})}
  return doc.output('blob');
};
}
