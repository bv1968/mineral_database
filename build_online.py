# Makes the online version: python3 build_online.py [output folder] [config file]
# online/ holds its own files; the lists, fonts and icons are shared with the on-device version in src/.
import sys,os,re,json,hashlib,shutil
out=sys.argv[1] if len(sys.argv)>1 else 'docs/online'
here=os.path.dirname(os.path.abspath(__file__));own=os.path.join(here,'online');src=os.path.join(here,'src')
shared=[f for f in os.listdir(src) if f.startswith(('figtree','gabarito','icon-','jspdf'))]+['data.js','currency.js','formula.js','locality.js','labelfonts.js','zip.js']
files={f:open(os.path.join(src,f),'rb').read() for f in shared}
files.update({f:open(os.path.join(own,f),'rb').read() for f in os.listdir(own)})
if len(sys.argv)>2:files['config.js']=open(sys.argv[2],'rb').read()
version=hashlib.sha256(b''.join(f.encode()+files[f] for f in sorted(files))).hexdigest()[:12]
url=re.search(r"url:'([^']*)'",files['config.js'].decode()).group(1)
page=files['index.html'].decode().replace('@@V',version).replace('@@API',url)
# The version in each address makes every device fetch the new files after a change.
files['index.html']=re.sub(r'(src|href)="([\w-]+\.(?:js|css))"',rf'\1="\2?v={version}"',page).encode()
files['labels.js']=re.sub(rb"script\('([\w.]+)'\)",rb"script('\1?v="+version.encode()+rb"')",files['labels.js'])
files['version.json']=json.dumps({'version':version}).encode()
shutil.rmtree(out,ignore_errors=True);os.makedirs(out)
for f,b in files.items():open(os.path.join(out,f),'wb').write(b)
print(len(files),'files, version',version)
