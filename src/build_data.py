"""Build data.js for Footy Bridge.
1970+ players from the AFL Tables A-Z index (db70/), plus pre-1970 players only if they are Australian Football
Hall of Fame members / Legends (db70/hof.txt) and appear in AFL Tables (all-era names in db/), plus Charles Brownlow.
"""
import re, glob, json, collections, sys
D70 = '/home/claude/db70/'
ROWS = []  # (surname, first, y0, y1)
CUR_UNP = False; UNP = set(); REAL = set()

def add(s, f, y0, y1):
    s = s.strip(); f = f.strip()
    if not s or not f: return
    f = re.sub(r'\d+$', '', f)
    ROWS.append((s, f, int(y0), int(y1)))
    if not CUR_UNP: REAL.add((re.sub(r'[^a-z]', '', f.lower()), re.sub(r'[^a-z]', '', s.lower())))
    if CUR_UNP: UNP.add((re.sub(r'[^a-z]', '', f.lower()), re.sub(r'[^a-z]', '', s.lower())))

for fn in sorted(glob.glob(D70 + '*.txt')):
    base = fn.split('/')[-1]
    if base == 'hof.txt': continue
    txt = open(fn).read()
    CUR_UNP = base in ('raw_draft.txt', 'raw_extras.txt')
    if base.startswith('raw_'):
        for ent in re.split(r'\s*\|\s*|\n', txt):
            m = re.match(r"\s*([^,]+),\s*(.+?)\s*\((\d{4})(?:\s*[-–]\s*(\d{4}))?\)", ent)
            if m: add(m.group(1), m.group(2), m.group(3), m.group(4) or m.group(3))
    else:
        for line in txt.splitlines():
            if ':' not in line: continue
            s, rest = line.split(':', 1)
            for part in rest.split(';'):
                m = re.match(r"\s*(.+?)\s+(\d{4})(?:-(\d{4}))?\s*$", part)
                if m: add(s, m.group(1), m.group(2), m.group(3) or m.group(2))

def norm(s): return re.sub(r"[^a-z]", "", s.lower())

# all-era names (for pre-1970 eligibility check)
allera = set()
for fn in glob.glob('/home/claude/db/*.txt'):
    for line in open(fn):
        if ':' not in line: continue
        s, fs = line.split(':', 1)
        for f in fs.split(','):
            if f.strip(): allera.add((norm(f), norm(s)))

players = collections.OrderedDict()  # key (nf,nl) -> dict
dropped_pre70 = 0
for s, f, y0, y1 in ROWS:
    if y1 < 1970: dropped_pre70 += 1; continue
    k = (norm(f), norm(s))
    p = players.get(k)
    if p: p['y0'] = min(p['y0'], y0); p['y1'] = max(p['y1'], y1); p['n'] += 1 if (y0, y1) not in p['spans'] else 0; p['spans'].add((y0, y1))
    else: players[k] = dict(f=f, l=s, y0=y0, y1=y1, n=1, spans={(y0, y1)}, hof=0, card=-1)
n70 = len(players)

# Hall of Fame / Legends
NICK_OK = {'polly', 'carji', 'chicken', 'jocka', 'pops', 'chas', 'charlie'}
FORCE = {'Wells Eike'}
cards = []; hof_in = []; hof_out = []; pre70_added = []
for line in open(D70 + 'hof.txt'):
    line = line.strip()
    if not line or line.startswith('#'): continue
    name, aliases, clubs, years, games, goals, tag = line.split('|')
    jr = name.endswith(' jnr') or name.endswith(' snr')
    base = name[:-4] if jr else name
    lvl = 2 if tag in ('L', 'B') else 1
    card = dict(n=name.replace(' jnr', ' (jnr)'), c=clubs, y=years, g=games, k=goals, t=tag)
    alist = [a for a in aliases.split(';') if ' ' in a]
    names = [base] + alist
    placed = False; placed_keys = []
    for nm in names:
        fpart, lpart = nm.split(' ', 1)
        key = (norm(fpart), norm(lpart))
        nick = nm != base and norm(fpart) in NICK_OK
        if key in players and not players[key].get('pre'):
            p = players[key]
            if p['card'] >= 0 and cards[p['card']]['n'] != card['n']:
                prev = cards[p['card']]
                if lvl > p['hof']: card['also'] = prev; cards.append(card); p['card'] = len(cards) - 1
                else: prev.setdefault('also', card)
            elif p['card'] < 0: cards.append(card); p['card'] = len(cards) - 1
            p['hof'] = max(p['hof'], lvl); placed = True; placed_keys.append(nm)
        elif key in players: placed = True
        elif key in allera or tag == 'B' or name in FORCE or (nick and placed):
            ys = re.findall(r'\d{4}', years) or ['1900']
            if card not in cards: cards.append(card)
            players[key] = dict(f=fpart, l=lpart, y0=int(ys[0]), y1=int(ys[-1]), n=1, spans=set(), hof=lvl, card=cards.index(card), pre=True)
            pre70_added.append(nm); placed = True
    (hof_in if placed else hof_out).append(name)

# famous list (for difficulty) re-filtered to this DB; HOF members count as famous
fam = [x.strip() for x in open('/home/claude/db/famous.list').read().split(',') if x.strip()]
famset = set()
for n in fam:
    a = n.split(' ', 1)
    if len(a) == 2 and (norm(a[0]), norm(a[1])) in players: famset.add((norm(a[0]), norm(a[1])))
for k, p in players.items():
    if p['hof']: famset.add(k)

bysur = collections.OrderedDict()
for k, p in sorted(players.items(), key=lambda kv: (kv[1]['l'].lower(), kv[1]['f'].lower())):
    flag = ('L' if p['hof'] == 2 else 'H' if p['hof'] == 1 else '') + ('*' if k in famset else '') + ('u' if (k in UNP and k not in REAL) else '')
    tok = '%s~%d~%d~%s~%d~%d' % (p['f'], p['y0'], p['y1'], flag, p['card'], p['n'])
    bysur.setdefault(p['l'], []).append(tok)
db = '|'.join(s + ':' + ','.join(v) for s, v in bysur.items())
open('/home/claude/fb/data.js', 'w').write('window.FB_DB=' + json.dumps(db) + ';\nwindow.FB_HOF=' + json.dumps(cards, separators=(',', ':')) + ';\n')

rep = dict(rows=len(ROWS), dropped_pre70_rows=dropped_pre70, players_1970plus=n70, pre70_legends_added=len(pre70_added),
           total=len(players), hof_cards=len(cards), hof_placed=len(hof_in), hof_not_in_afltables=hof_out,
           legends=sum(1 for p in players.values() if p['hof'] == 2), hof=sum(1 for p in players.values() if p['hof'] == 1),
           famous=len(famset), surnames=len(bysur), bytes=len(db))
json.dump(rep, open('/home/claude/fb/data_report.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in rep.items() if k != 'hof_not_in_afltables'}, indent=1)); print('not in AFL Tables:', hof_out)
print('pre-1970 added:', pre70_added)
