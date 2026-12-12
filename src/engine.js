/* Footy Bridge — puzzle engine (data, links, lenient Krillion-style matching, scoring). Browser + node. */
(function (root) {
  'use strict';
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

  function pretty(s) {
    if (/^O[A-Z][a-z]/.test(s)) return "O'" + s.slice(1);
    if (/^Oh[A-Z]/.test(s)) return "Ó h" + s.slice(2);
    if (/^D[A-Z][a-z]/.test(s)) return "D'" + s.slice(1);
    if (s === 'DellOlio') return "Dell'Olio";
    return s;
  }
  // Spelling variants of the same name (not nicknames like Tom/Thomas: those are different names).
  const GROUPS = [
    'jarrod jarryd jared jarred jarrad jarod jarrold jaryd jarad jarrad', 'zac zach zack zak', 'nic nick nik', 'matt mat', 'matthew mathew mattew matthieu matthiue',
    'steven stephen stevan stefan stephan', 'sean shaun shawn shaune', 'lachie lachy lochie lachey lochy', 'brodie brody brodi', 'kieren kieran kieron kyran keiran',
    'geoff jeff', 'jon john', 'phillip philip phil', 'jye jy jhye', 'tye ty', 'eddie eddy eddi', 'bobby bobbie', 'robbie robby', 'tommy tommie',
    'callum calum kallum', 'mitchell mitchel', 'isaac issac isac izak izaac iszac', 'jayden jaden jaiden jaydon jadon jaidyn', 'brayden braden braydon braiden braeden', 'kade cade',
    'kane cain kaine kayne kain', 'marc mark', 'hayden haydn haydon haiden haydyn', 'ollie olly olli', 'zane zayne zaine', 'corey cory kory', 'darcy darcey', 'rhys reece reese rees rhyce',
    'aiden aidan aydan ayden aidyn', 'connor conor', 'dayne dane', 'jordan jordon', 'shane shayne', 'troy troye', 'sam sammy', 'tom tommy', 'les leslie',
    'alastair alistair allister alister', 'jeremy jeremey jeromey', 'jaxon jackson jaxson', 'brendan brendon', 'damian damien', 'adrian adrien',
    'rohan rowan', 'allan alan allen', 'neville nevill', 'lyall lyle', 'karl carl', 'travis travers',
    'glenn glen', 'daryl darryl darrel darel daryn', 'brett bret', 'will wil', 'thomas tomas', 'nicholas nicolas', 'jacob jakob', 'caleb kaleb calib',
    'lachlan lochlan lauchlan', 'oscar oskar osca', 'lucas lukas', 'jimmy jimmie jimmi', 'tim timm', 'rob robb', 'brad bradd', 'adam addam', 'jed jedd',
    'danny dannie', 'billy billie', 'toby tobie tobe', 'jason jayson', 'mike myke', 'jordie jordy', 'jamie jaymie jaime', 'neil neale', 'fraser frazer',
    'riley ryley reilly', 'tyler tylar', 'ryan rhyan', 'damon damen', 'darren darrin darron', 'gerard gerrard', 'dermot dermott', 'finbar finnbar',
    'koby coby kobe', 'casey kasey', 'brandon brandan', 'lindsay lindsey', 'isaiah isiah', 'dwayne duane dwaine', 'warwick warrick', 'bailey bayley',
    'harvey harvie', 'quinton quenton quinten', 'jonathan jonathon johnathan', 'robert robbert', 'shae shay', 'mackenzie mckenzie'
  ];
  const GMAP = new Map(); GROUPS.forEach((g, i) => g.split(' ').forEach(n => { if (!GMAP.has(n)) GMAP.set(n, '#' + i); }));
  // loose phonetic-ish key: doubled letters, -ie/-y endings, ph/ck
  const loose = s => s.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/(.)\1+/g, '$1').replace(/(ie|ey|ee|y)$/, 'i');
  const key = s => { const n = norm(s); return GMAP.get(n) || loose(n); };

  // Nicknames / short forms (one hop each way): typing any of these for a player's listed first name is accepted
  // (shown as "Matched 'Cam' → Cameron Bruce"). Formal:short,short...
  const NICK = ('abraham:abe|adam:ads|adrian:ade|alan:al|albert:al,bert,bertie|alexander:alex,al,xander,lex,sandy|alex:al|alfred:alf,alfie,fred|alistair:ali,al|allan:al|allen:al|' +
    'andrew:andy,drew,andie|angus:gus|anthony:tony,ant,anto|antony:tony,ant|archibald:archie,arch|archer:archie|arthur:art,artie|augustine:gus|augustus:gus|' +
    'barry:baz|bartholomew:bart|benjamin:ben,benny,benji,benjy|bernard:bernie,bern|bradley:brad|brendan:bren|brendon:bren|bryan:bry|brian:bry|' +
    'callum:cal|calvin:cal|cameron:cam,cammy|campbell:cam|charles:charlie,chas,chuck,chaz|christian:chris|christopher:chris,kit,topher|kristopher:kris,chris|' +
    'clifford:cliff|clinton:clint|colin:col|cornelius:con,neil|cyril:cy|damian:damo|damien:damo|daniel:dan,danny,dano|darren:daz|david:dave,davey,davo,davy|' +
    'dean:deano|dennis:den,denny|denis:den|desmond:des|dominic:dom|dominick:dom|donald:don,donny|douglas:doug,dougie|duncan:dunc|' +
    'edward:ed,eddie,ted,teddy,ned|edwin:ed|edmund:ed,ned|elliot:eli|elliott:eli|ernest:ernie|ezekiel:zeke|francis:frank,fran,frankie|frederick:fred,freddie,freddy|' +
    'gabriel:gabe|garry:gaz|gary:gaz|geoffrey:geoff,jeff|jeffrey:jeff,geoff|gerald:gerry,ged|gerard:gerry,ged|gilbert:gil|gordon:gordie,gordo|graham:gra|graeme:gra|' +
    'gregory:greg|harold:harry,hal|harrison:harry,haz|henry:harry,hal,hank|herbert:herb,bert|howard:howie|hugh:hughie|hugo:hughie|isaac:ike,izzy|' +
    'jacob:jake,jack|jackson:jack,jacko,jax|jaxon:jax|james:jim,jimmy,jamie,jimmie,jimbo|jarrod:jaz|jason:jase,jay|jayden:jay|jeremy:jez,jerry|jesse:jess|' +
    'john:johnny,jack,jock|johnathan:jon,jono|jonathan:jon,jono,johnno|jonathon:jon,jono,johnno|jordan:jordy|joseph:joe,joey|joshua:josh|kenneth:ken,kenny|' +
    'kevin:kev|kristian:kris|lachlan:lachie,lochie,lachy,lachey,lockie|laurence:laurie,larry,lawrie|lawrence:laurie,larry,lawrie|leonard:len,lenny,leo|' +
    'leslie:les|lewis:lew|louis:lou|lucas:luke|luke:lukey|malcolm:mal|marcus:marc,mark|mark:marky|martin:marty|matthew:matt,matty|mathew:matt,matty|' +
    'maurice:mo|maxwell:max|maximilian:max|michael:mick,mike,mickey,micky,mikey|mitchell:mitch|nathan:nath,nate|nathaniel:nat,nate|nicholas:nick,nic,nicky|' +
    'norman:norm|oliver:ollie,olly|oscar:ossie|patrick:pat,paddy|percival:percy|peter:pete|phillip:phil|philip:phil|raymond:ray|reginald:reg|' +
    'richard:rick,ricky,rich,richie,dick|robert:rob,robbie,bob,bobby,bert|roderick:rod|rodney:rod|ronald:ron,ronnie|russell:russ|samuel:sam,sammy|' +
    'sebastian:seb|shannon:shan|simon:si|stanley:stan|stephen:steve,stevie,stevo|steven:steve,stevie,stevo|stewart:stu|stuart:stu|terence:terry|terrence:terry|' +
    'theodore:theo,ted|thomas:tom,tommy|timothy:tim,timmy|tobias:toby|travis:trav|trevor:trev|tyrone:ty|tyson:ty|vincent:vince|walter:wally,walt|' +
    'wesley:wes|william:will,bill,billy,willie,liam,willy|xavier:xav|zachary:zac,zach,zak,zack|zachariah:zac,zach|' +
    'ashley:ash|ashton:ash|victor:vic|sydney:syd,sid|sidney:sid,syd|mervyn:merv|clement:clem|vincent:vin|constantine:con|domenic:dom|domenico:dom|' +
    'herbert:herbie|albert:alby|horace:horrie|percy:perce|percival:perce|ernest:ern|cecil:cec|maurice:maurie|vivian:viv|valentine:val|elijah:eli|' +
    'finlay:finn|finnegan:finn|jonathan:jonty|alexander:alec|christopher:christy|george:geordie|jedidiah:jed|jedediah:jed|tyler:ty|tyrell:ty|' +
    'mackenzie:mac,mack|caleb:cal|harvey:harv|dougal:doug|rupert:rupe|brenton:bren|declan:dec|dexter:dex|fergus:fergie,gus|gavin:gav|julian:jules|' +
    'nigel:nige|quinton:quinn|raphael:raph|sullivan:sully|wilfred:wilf,fred|benedict:ben|jerome:jerry|stanislaus:stan|jacob:jakey|thomas:thommo|' +
    'matthew:mattie|bradley:bradd|samuel:sammo|nathan:natho|daniel:danno|michael:micko|anthony:tone').split('|');
  const NMAP = new Map(); const addN = (a, b) => { if (a === b) return; if (!NMAP.has(a)) NMAP.set(a, new Set()); NMAP.get(a).add(b); };
  NICK.forEach(e => { const [f, ns] = e.split(':'); const list = ns.split(','); list.forEach(n => { addN(f, n); addN(n, f); });
    list.forEach(n => list.forEach(m => addN(n, m))); });
  // spelling variants of a formal share each other's short forms (steven/stephen -> steve; mathew/matthew -> matt)
  const nickAlts = f => { const out = new Set(NMAP.get(f) || []);
    const k = GMAP.get(f); if (k) for (const [n, kk] of GMAP) if (kk === k && n !== f) { out.add(n); for (const y of (NMAP.get(n) || [])) out.add(y); }
    out.delete(f); return Array.from(out); };

  // Name equivalence for LINKING pillars (Jack Steven -> Steve Johnson, Jeremy Cameron -> Cam Rayner, Matt -> Matthew).
  // Formal <-> short form one hop each way, plus spelling variants. Short forms only link to each other when they are
  // the same stem (steve/stevie/stevo), so Jack/Jake or Bill/Liam (two different short forms) never join up.
  const LINK_SKIP = new Set(['cornelius', 'augustine', 'augustus']); // Neil/Con/Gus are names in their own right here
  const LMAP = new Map(); const addL = (a, b) => { if (a === b) return; if (!LMAP.has(a)) LMAP.set(a, new Set()); LMAP.get(a).add(b); if (!LMAP.has(b)) LMAP.set(b, new Set()); LMAP.get(b).add(a); };
  NICK.forEach(e => { const [f, ns] = e.split(':'); if (LINK_SKIP.has(f)) return; const list = ns.split(',').filter(n => !LINK_SKIP.has(n));
    list.forEach(n => addL(f, n)); list.forEach(n => list.forEach(m => { if (n !== m && n.slice(0, 3) === m.slice(0, 3)) addL(n, m); })); });
  const variants = n => { const k = GMAP.get(n); const out = [n]; if (k) for (const [m, kk] of GMAP) if (kk === k && m !== n) out.push(m); return out; };
  const linkCache = new Map();
  const linkKeys = tok => { const n = norm(tok); if (linkCache.has(n)) return linkCache.get(n);
    const S = new Set(variants(n)); for (const v of [...S]) for (const x of (LMAP.get(v) || [])) S.add(x);
    for (const v of [...S]) for (const x of variants(v)) S.add(x);
    const keys = [...new Set([...S].map(key))]; linkCache.set(n, keys); return keys; };

  function dl(a, b, max) { // Damerau-Levenshtein (OSA) with early exit
    const la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    let p2 = null, p = Array.from({ length: lb + 1 }, (_, j) => j);
    for (let i = 1; i <= la; i++) { const c = [i]; let best = i;
      for (let j = 1; j <= lb; j++) { const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < best) best = v; }
      if (best > max) return max + 1; p2 = p; p = c; }
    return p[lb];
  }
  const allow = n => n <= 3 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3;

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  function Engine(dbStr, famStr, hofArr) {
    const P = []; const HOF = hofArr || [];
    dbStr.split('|').forEach(row => { const i = row.indexOf(':'); const l = row.slice(0, i);
      row.slice(i + 1).split(',').forEach(tok => { if (!tok) return; const a = tok.split('~'); const f = a[0]; const flag = a[3] || '';
        P.push({ f, l: pretty(l), nf: norm(f), nl: norm(l), kf: key(f), kl: key(l), alt: nickAlts(norm(f)), fam: flag.includes('*'),
          u: flag.includes('u'), hof: flag.includes('L') ? 2 : flag.includes('H') ? 1 : 0, y0: +a[1] || 0, y1: +a[2] || 0, card: a[4] != null ? +a[4] : -1, n: +a[5] || 1 }); }); });
    const byKey = new Map(); P.forEach((p, i) => byKey.set(p.nf + '|' + p.nl, i));
    (famStr || '').split('|').forEach(n => { const sp = n.indexOf(' '); if (sp < 0) return; const k = norm(n.slice(0, sp)) + '|' + norm(n.slice(sp + 1)); if (byKey.has(k)) P[byKey.get(k)].fam = true; });
    const byFirst = new Map(), byLast = new Map(), byFK = new Map(), byLK = new Map();
    const push = (m, k, i) => { if (!m.has(k)) m.set(k, []); m.get(k).push(i); };
    P.forEach((p, i) => { push(byFirst, p.nf, i); push(byLast, p.nl, i); push(byFK, p.kf, i); push(byLK, p.kl, i); });

    // Players who can follow a token as its first name (R) or precede it as its surname (L), allowing spelling variants.
    // Nickname-aware both ways: the surname Steven is followed by Steve/Stevie/Stephen..., the first name Steve is led by the surname Steven.
    const union = (m, tok) => { const ks = linkKeys(tok); if (ks.length === 1) return m.get(ks[0]) || [];
      const out = new Set(); ks.forEach(k => (m.get(k) || []).forEach(j => out.add(j))); return [...out]; };
    const followers = tok => union(byFK, tok);
    const leaders = tok => union(byLK, tok);
    // When a link only works through a nickname/short form, return [pillar name, answer's name] (e.g. ['Steven', 'Steve']).
    const viaNick = (z, j) => { const g = P[z.g], p = P[j]; const a = z.type === 'R' ? g.l : g.f, b = z.type === 'R' ? p.f : p.l;
      return key(a) === key(b) ? null : [a, b]; };

    const puzzles = [];
    P.forEach((p, i) => {
      if (p.u) return; // listed-but-never-played players are answers only, never clues
      const rr = followers(p.l).filter(j => j !== i); if (rr.length) puzzles.push(mk('R', i, rr));
      const ll = leaders(p.f).filter(j => j !== i); if (ll.length) puzzles.push(mk('L', i, ll));
    });
    function mk(type, g, ans) {
      const famAns = ans.filter(j => P[j].fam).length, gf = P[g].fam; let tier;
      if (gf && famAns >= 2) tier = 1; else if (gf && famAns >= 1) tier = 2;
      else if ((gf && ans.length >= 3) || (!gf && famAns >= 1)) tier = 3; else if (gf || ans.length >= 2) tier = 4; else tier = 5;
      return { type, g, ans, famAns, tier, link: type === 'R' ? P[g].kl : P[g].kf };
    }
    const tiers = [[], [], [], [], [], []]; puzzles.forEach((z, i) => tiers[z.tier].push(i));
    function pick(tier, rng, used) {
      for (const t of [tier, tier - 1, tier + 1, tier - 2, tier + 2, 1, 2, 3, 4, 5]) {
        if (t < 1 || t > 5) continue;
        const pool = tiers[t].filter(i => !used.has(puzzles[i].g) && !used.has('L:' + puzzles[i].link)); if (!pool.length) continue;
        const links = [...new Set(pool.map(i => puzzles[i].link))]; const link = links[Math.floor(rng() * links.length)];
        const sub = pool.filter(i => puzzles[i].link === link); const z = puzzles[sub[Math.floor(rng() * sub.length)]];
        used.add(z.g); used.add('L:' + z.link); return z;
      }
      used.clear(); return pick(tier, rng, used);
    }

    // Lenient match of typed text against candidate players. role 'last': the answer is their surname; 'first': their first name.
    // Accepts: exact, spelling variants, typos (scaled by length), the full name, the whole chain, a unique long-enough prefix.
    function best(text, cands, role, ctx) {
      const t = norm(text); if (!t || !cands.length) return null;
      const kt = key(t); let bestHit = null;
      const consider = (j, form, kind) => {
        if (!form) return; let d;
        if (t === form) d = kind === 'nick' ? 0.6 : 0; else if (kind === 'key' && kt === form) d = 0.5; else if (kind === 'nick') return; else { const a = allow(form.length); d = dl(t, form, a); if (d > a) return; }
        if (!bestHit || d < bestHit.d || (d === bestHit.d && P[j].fam && !P[bestHit.j].fam)) bestHit = { j, d };
      };
      for (const j of cands) { const p = P[j]; const ans = role === 'last' ? p.nl : p.nf;
        consider(j, ans, 'plain'); consider(j, role === 'last' ? p.kl : p.kf, 'key'); consider(j, p.nf + p.nl, 'plain');
        if (ctx) consider(j, role === 'last' ? ctx + p.nl : p.nf + ctx, 'plain');
        for (const al of p.alt) { consider(j, al + p.nl, 'nick'); if (role === 'first') { consider(j, al, 'nick'); if (ctx) consider(j, al + ctx, 'nick'); } } }
      if (!bestHit && t.length >= 5) { // unique prefix, Krillion-style vagueness
        const hits = cands.filter(j => (role === 'last' ? P[j].nl : P[j].nf).startsWith(t));
        const forms = new Set(hits.map(j => role === 'last' ? P[j].nl : P[j].nf)); if (forms.size === 1) bestHit = { j: hits.find(j => P[j].fam) ?? hits[0], d: 1 };
      }
      if (!bestHit) return null;
      const p = P[bestHit.j]; const ans = role === 'last' ? p.nl : p.nf;
      return { j: bestHit.j, exact: t === ans || t === p.nf + p.nl || (ctx && (t === ctx + p.nl || t === p.nf + ctx)) };
    }
    function check(z, text) { const g = P[z.g];
      return z.type === 'R' ? best(text, z.ans, 'last', g.nf + g.nl) : best(text, z.ans, 'first', g.nf + g.nl); }
    // Bonus extension at either end of the chain (array of display tokens).
    function extend(chain, used, text) {
      const last = chain[chain.length - 1], first = chain[0];
      const r = best(text, followers(last).filter(j => !used.has(j)), 'last', norm(last));
      const l = best(text, leaders(first).filter(j => !used.has(j)), 'first', norm(first));
      const pickR = r && (!l || (r.exact && !l.exact) || (r.exact === l.exact));
      const h = pickR ? r : l; if (!h) return null; const p = P[h.j];
      return pickR ? { side: 'R', player: h.j, token: p.l, exact: h.exact } : { side: 'L', player: h.j, token: p.f, exact: h.exact };
    }
    const extendOptions = (chain, used) => followers(chain[chain.length - 1]).filter(j => !used.has(j)).concat(leaders(chain[0]).filter(j => !used.has(j)));
    const canExtend = (chain, used) => extendOptions(chain, used).length > 0;

    const RARITY = [
      { id: 'common', name: 'Common', mult: 1, color: '#c9d3e3' }, { id: 'uncommon', name: 'Uncommon', mult: 1.5, color: '#4ade80' },
      { id: 'rare', name: 'Rare', mult: 2, color: '#38bdf8' }, { id: 'epic', name: 'Epic', mult: 3, color: '#c084fc' },
      { id: 'ultra', name: 'Ultra Rare', mult: 4, color: '#f472b6' }, { id: 'hof', name: 'Hall of Fame', mult: 5, color: '#e5e7eb' },
      { id: 'legend', name: 'LEGEND', mult: 6, color: '#fbbf24' }];
    function rarity(j, role, famAns) { const p = P[j];
      if (p.hof === 2) return RARITY[6]; if (p.hof === 1) return RARITY[5];
      if (p.fam) return RARITY[famAns >= 3 ? 0 : 1];
      const freq = role === 'last' ? (byLast.get(p.nl) || []).length : (byFirst.get(p.nf) || []).length;
      return freq >= 10 ? RARITY[2] : freq >= 3 ? RARITY[3] : RARITY[4]; }
    const card = j => { const p = P[j]; return p && p.card >= 0 ? HOF[p.card] : null; };
    function search(q, limit) { const t = norm(q); if (t.length < 2) return []; const out = [];
      for (let i = 0; i < P.length && out.length < (limit || 60); i++) { const p = P[i]; if (p.nl.startsWith(t) || p.nf.startsWith(t) || (p.nf + p.nl).startsWith(t)) out.push(i); }
      if (out.length < 5 && t.length >= 4) for (let i = 0; i < P.length && out.length < 20; i++) { const p = P[i]; if (!out.includes(i) && dl(t, p.nl, allow(p.nl.length)) <= allow(p.nl.length)) out.push(i); }
      return out; }

    return { P, HOF, card, puzzles, tiers, pick, check, extend, extendOptions, canExtend, rarity, RARITY, search, norm, key, followers, leaders,
      byFirst, byLast, nickAlts, linkKeys, viaNick, count: P.length, famousCount: P.filter(p => p.fam).length, name: i => P[i].f + ' ' + P[i].l, rng: mulberry32, hashStr };
  }
  root.FBEngine = Engine;
  if (typeof module !== 'undefined') module.exports = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
