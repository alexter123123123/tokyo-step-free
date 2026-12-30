# samefiles.py <dist> <site>: every file, asked like a browser and like curl, must have the right bytes
import subprocess,sys,os,hashlib
from concurrent.futures import ThreadPoolExecutor
d,site=sys.argv[1:3]; F=[os.path.relpath(os.path.join(r,f),d) for r,_,x in os.walk(d) for f in x]
F=[f for f in F if not f.startswith('_') and not f.endswith('.html') and '/tiles/' not in '/'+f and not f.startswith('glyphs/')]
def one(a):
    f,enc=a; c=['curl','-s','--max-time','20']+(['--compressed','-H','Accept-Encoding: gzip, deflate, br, zstd','-H','Origin: '+site,'-H','User-Agent: Mozilla/5.0 Chrome/140'] if enc else [])+[f'{site}/{f}']
    if enc: c[c.index('--compressed')]='--compressed'
    b=subprocess.run(c,capture_output=True).stdout
    ok=hashlib.md5(b).digest()==hashlib.md5(open(os.path.join(d,f),'rb').read()).digest()
    return None if ok else (f,'browser' if enc else 'curl',len(b),b[:30])
with ThreadPoolExecutor(16) as p: R=[x for x in p.map(one,[(f,e) for f in F for e in (0,1)]) if x]
print(len(F),'files,',len(R),'wrong'); [print(r) for r in R[:30]]; sys.exit(bool(R))
