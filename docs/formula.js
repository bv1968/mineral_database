// Turns a plainly typed formula, such as Fe23+(PO4)2(OH)2.8H2O, into one with subscripts, charges and hydrate dots.
window.formulaHTML=raw=>{
  const esc=x=>x.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const water='(?=\\s*(?:H2O|\\([^()]*H2O))', amount='\\d+(?:[.,]\\d+)?(?:-\\d+(?:\\.\\d+)?)?';
  const s=String(raw||'').replace(/\s*[•·]\s*/g,'·').replace(/\s+\.\s+(?=[\dn])/g,'·').replace(/\+ (?=\d)/g,'+')
    .replace(/([A-Za-z)\]}☐□◻])\.(?=[\dA-Za-z(])/g,'$1·')                                  // (OH).2H2O, x.nH2O
    .replace(new RegExp('(?<![\\d.])0\\.(\\d+)\\.(?='+amount+water+')','g'),'0.$1·')      // (AsO4)0.3.7H2O
    .replace(new RegExp('(?<![\\d.·])([1-9]\\d*)\\.(?='+amount+water+')','g'),'$1·')      // (OH)2.8H2O, O20.7.4H2O
    .replace(/O3\.(\d)(?=SiO2)/g,'O3·$1').replace(/(\d)\.(?=[A-Za-z(])/g,'$1·');                                                // (OH)4.nH2O
  const EL=/^(?:H[efgos]|Li|B[aeir]|C[adelorsu]|N[abdei]|Ne|M[gno]|A[glrsu]|S[bceimnr]|Cl|K[r]|T[abehilm]|V|Fe|G[ade]|Zn|Zr|Y[b]|Z[nr]|R[behu]|P[dbrtmo]|I[nr]|Xe|La|Lu|E[ru]|Dy|U|Os|[A-Z])/;
  const T='(?:\\d+(?:\\.\\d+)?(?:[xyn](?![a-z]))?|[xyn](?![a-z]))';
  const SUB=new RegExp('^'+T+'(?:[+-]'+T+')*(?:/\\d+)?(?:\\([\\dxyn+-]+\\))?');
  const CH=/^((?:\d+(?:\.\d+)?-)?\d*?[xyn]?)([1-9])\+(?!\d*[xyn])/;
  let i=0,out='',m;
  while(i<s.length){
    const r=s.slice(i);let atom='';
    if(m=/^[)\]}☐□◻]/.exec(r))atom=m[0];else if(m=EL.exec(r))atom=m[0];
    if(!atom){out+=esc(r[0]);i++;continue}
    out+=esc(atom);i+=atom.length;
    let t=s.slice(i),sub='',sup='';
    if(m=CH.exec(t)){sub=m[1];sup=m[2]+'+';if(m[2]>6&&!sub){sub=m[2];sup='+'}i+=m[0].length;t=s.slice(i)}
    else if(m=/^(\d*)\+(?=[A-Z(\[)\],;]|$)/.exec(t)){sub=m[1];sup='+';i+=m[0].length;t=s.slice(i)}
    if(!sub&&(m=SUB.exec(t))){sub=m[0];i+=m[0].length}
    if(sup)out+='<sup>'+sup+'</sup>';if(sub)out+='<sub>'+sub.replace(/-/g,'–')+'</sub>';
  }
  return out;
};
