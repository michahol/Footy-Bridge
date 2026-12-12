# Cross-reference Wikipedia debut lists (wiki/*.txt: Surname,First,DebutYear) against the built DB (fb/data.js via node)
import json, subprocess, glob, re, unicodedata, sys
db = json.loads(subprocess.check_output(['node', '-e', '''
const fs=require('fs');global.window={};eval(fs.readFileSync('/home/claude/fb/data.js','utf8'));
const E=require('/home/claude/fb/engine.js')(window.FB_DB,'',window.FB_HOF);
console.log(JSON.stringify(E.P.map(p=>[p.nf,p.nl,p.y0,p.y1,p.u?1:0,p.alt])));''']))
n = lambda s: re.sub(r'[^a-z]', '', unicodedata.normalize('NFD', s.lower()))
bysur = {}
for i, (f, l, y0, y1, u, alt) in enumerate(db): bysur.setdefault(l, []).append(i)
def match(s, f, y):
    cands = bysur.get(n(s), [])
    if not cands:
        ns = n(s)
        def d1(a, b):
            if abs(len(a) - len(b)) > 1: return False
            if len(a) == len(b): return sum(x != y for x, y in zip(a, b)) <= 1 or any(a[:k] + a[k+1] + a[k] + a[k+2:] == b for k in range(len(a) - 1))
            if len(a) > len(b): a, b = b, a
            return any(b[:k] + b[k+1:] == a for k in range(len(b)))
        cands = [i for k, v in bysur.items() if len(ns) >= 5 and d1(k, ns) for i in v]
    nf = n(f); best = None
    cands = sorted(cands, key=lambda i: db[i][4])  # real players before draft-only entries
    for i in cands:
        df, dl, y0, y1, u, alt = db[i]
        ok = df == nf or nf in alt or df.startswith(nf[:4]) and nf.startswith(df[:4]) or (len(nf) > 2 and len(df) > 2 and nf[:3] == df[:3])
        if ok and (y is None or y0 - 2 <= y <= max(y1, y0) + 1): return i, u
        if ok: best = (i, u)
    return best
missing, flip = [], []
for fn in sorted(glob.glob('wiki/*.txt')):
    for line in open(fn):
        p = [x.strip() for x in line.strip().split(',')]
        if len(p) < 3 or not p[0]: continue
        s, f, y = p[0], p[1], int(p[2])
        m = match(s, f, y)
        if not m: missing.append((s, f, y))
        elif m[1]: flip.append((s, f, y, m[0]))
print('missing', len(missing)); [print('  ', *x) for x in missing[:400]]
print('flip (in DB only as never-played)', len(flip)); [print('  ', *x[:3]) for x in flip[:200]]
SKIP = {('Cooke', 'Lucas')}  # spelling variant of Lukas Cooke, already in
rows = [(s, f, y, y) for s, f, y in missing if (s, f) not in SKIP]
for s, f, y, i in flip: rows.append((s, f, db[i][2], max(db[i][3], y)))
with open('wiki_new.txt', 'w') as o:
    o.write(' | '.join(f'{s}, {f} ({a}-{b})' for s, f, a, b in rows) + '\n')
json.dump([x[3] for x in flip], open('wiki_flip.json', 'w'))
