# Makes the folder that goes on the website: python3 build.py <source folder> <output folder>
import sys,os,json,hashlib,shutil
src,out=sys.argv[1:3]
files=sorted(f for f in os.listdir(src) if f not in('sw.js','README.md') and os.path.isfile(os.path.join(src,f)))
os.makedirs(out,exist_ok=True)
sw=open(os.path.join(src,'sw.js')).read();h=hashlib.sha256(sw.encode())
for f in files:
    h.update(f.encode()+open(os.path.join(src,f),'rb').read());shutil.copyfile(os.path.join(src,f),os.path.join(out,f))
lst=['./' if f=='index.html' else f for f in files if not f.endswith('.txt')]
open(os.path.join(out,'sw.js'),'w').write(sw.replace('@@V',h.hexdigest()[:12]).replace('@@F',json.dumps(lst)))
print(len(files)+1,'files, version',h.hexdigest()[:12])
