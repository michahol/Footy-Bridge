import re,glob,unicodedata,sys,collections
def norm(s): return re.sub(r"[^a-z]","",unicodedata.normalize('NFKD',s.lower()))
have=collections.defaultdict(list)  # surname -> [(first,y0,y1)]
def addh(s,f,y0,y1): have[norm(s)].append((norm(f),int(y0),int(y1)))
for f in "A B C C2 D EF G HI JKL MN".split():
    for line in open(f+'.txt',encoding='utf8'):
        if ':' not in line: continue
        sur,rest=line.strip().split(':',1)
        for part in rest.split(';'):
            m=re.match(r"(.+?) (\d{4})-(\d{4})$",part.strip())
            if m: addh(sur,m.group(1),m.group(2),m.group(3))
for f in glob.glob('raw_*.txt'):
    if 'draft' in f: continue
    for line in open(f,encoding='utf8'):
        for part in line.split('|'):
            m=re.match(r"\s*(.+?),\s*(.+?)\s*\((\d{4})(?:-(\d{4}))?\)",part)
            if m: addh(m.group(1),m.group(2),m.group(3),m.group(4) or m.group(3))
def same(a,b):
    if a==b: return True
    if len(a)>=3 and len(b)>=3 and (a.startswith(b) or b.startswith(a)): return True
    if a[:3]==b[:3] and len(a)>=3: return True
    if a[:1]==b[:1] and (len(a)<=2 or len(b)<=2): return True
    return False
new={}
tot=0
for fn in sorted(glob.glob('draft/d*.txt')):
    for line in open(fn,encoding='utf8'):
        line=line.strip()
        if not line: continue
        p=line.split(',')
        if len(p)<3: continue
        s,f,y=p[0],p[1],int(p[2]); tot+=1
        ns,nf=norm(s),norm(f)
        if not ns or not nf: continue
        ok=False
        for (hf,y0,y1) in have.get(ns,[]):
            if same(nf,hf) and (y0>=y-1 and y0<=y+14 or y1>=y): ok=True;break
        if ok: continue
        k=(ns,nf)
        if k not in new or y<new[k][2]: new[k]=(s.strip(),f.strip(),y)
print('rows',tot,'new',len(new))
with open('raw_draft.txt','w',encoding='utf8') as o:
    o.write(' | '.join('%s, %s (%d-%d)'%(s,f,y+1 if y>=1986 else y,y+1) for (s,f,y) in sorted(new.values())))
if len(sys.argv)>1: print(sorted(new.values())[:80])
