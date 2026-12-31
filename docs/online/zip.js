// A small ZIP writer and reader (files stored as they are), so a backup can be opened on any computer.
{
const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return ~c>>>0};
const MAX=0xfffffff0;
const head=(sig,size,put)=>{const b=new Uint8Array(size),v=new DataView(b.buffer);v.setUint32(0,sig,true);put((o,x)=>v.setUint16(o,x,true),(o,x)=>v.setUint32(o,x,true));return b};
class ZipWriter{
  parts=[];dir=[];at=0;n=0;
  async add(name,blob){
    const u=new Uint8Array(await blob.arrayBuffer()),nm=new TextEncoder().encode(name),c=crc(u),at=this.at;
    if(at+u.length>MAX||this.n>=65000)throw new Error('too big');
    this.parts.push(head(0x04034b50,30,(s,l)=>{s(4,20);s(6,0x800);s(12,33);l(14,c);l(18,u.length);l(22,u.length);s(26,nm.length)}),nm,blob);
    this.dir.push(head(0x02014b50,46,(s,l)=>{s(4,20);s(6,20);s(8,0x800);s(14,33);l(16,c);l(20,u.length);l(24,u.length);s(28,nm.length);l(42,at)}),nm);
    this.at+=30+nm.length+u.length;this.n++;
  }
  done(){const size=this.dir.reduce((a,x)=>a+x.length,0);
    return new Blob([...this.parts,...this.dir,head(0x06054b50,22,(s,l)=>{s(8,this.n);s(10,this.n);l(12,size);l(16,this.at)})],{type:'application/zip'})}
}
// Gives Map(name -> function that reads the file as a checked Blob). Also reads files that were packed again by a computer.
async function readZip(file){
  const tail=new DataView(await file.slice(Math.max(0,file.size-65557)).arrayBuffer());let e=tail.byteLength-22;
  while(e>=0&&tail.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('no zip');
  const n=tail.getUint16(e+10,true),size=tail.getUint32(e+12,true),at=tail.getUint32(e+16,true);
  const buf=await file.slice(at,at+size).arrayBuffer(),v=new DataView(buf),out=new Map();
  for(let i=0,p=0;i<n;i++){
    if(v.getUint32(p,true)!==0x02014b50)throw new Error('bad zip');
    const how=v.getUint16(p+10,true),c=v.getUint32(p+16,true),len=v.getUint32(p+20,true),ln=v.getUint16(p+28,true),lx=v.getUint16(p+30,true),lc=v.getUint16(p+32,true),o=v.getUint32(p+42,true);
    out.set(new TextDecoder().decode(new Uint8Array(buf,p+46,ln)),async()=>{
      const h=new DataView(await file.slice(o,o+30).arrayBuffer()),s=o+30+h.getUint16(26,true)+h.getUint16(28,true);let b=file.slice(s,s+len);
      if(how===8)b=await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();else if(how)throw new Error('bad zip');
      if(crc(new Uint8Array(await b.arrayBuffer()))!==c)throw new Error('damaged');
      return b;
    });
    p+=46+ln+lx+lc;
  }
  return out;
}
window.ZipWriter=ZipWriter;window.readZip=readZip;
}
