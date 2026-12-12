/* Footy Bridge — app: screens, modes, scoring, shop, achievements, online, haptics. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fmt = n => Math.round(n).toLocaleString('en-AU');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);

  const E = window.FBEngine(window.FB_DB, '', window.FB_HOF);
  const { World, THEMES, SKINS, POSTS, ENVS, ENV_ORDER, H, TOP, S } = window.FBScene; const M = window.FBGL.M;
  const LIVES = 3;

  // ---------- clubs (colours only) ----------
  const CLUBS = [
    ['adelaide', 'Adelaide', 'hoops', ['#002b5c', '#e21937', '#ffd200']], ['brisbane', 'Brisbane', 'yoke', ['#7a0033', '#0055a3', '#fdbe57']],
    ['carlton', 'Carlton', 'plain', ['#0e1e2d', '#ffffff']], ['collingwood', 'Collingwood', 'stripes', ['#111111', '#ffffff']],
    ['essendon', 'Essendon', 'sash', ['#111111', '#cc2031']], ['fremantle', 'Fremantle', 'chevron', ['#2a0d54', '#ffffff']],
    ['geelong', 'Geelong', 'hoops', ['#1c3c63', '#ffffff']], ['goldcoast', 'Gold Coast', 'split', ['#d93e39', '#f6bd00']],
    ['gws', 'GWS', 'split', ['#f47920', '#4a4f55']], ['hawthorn', 'Hawthorn', 'stripes', ['#4d2004', '#fbbf15']],
    ['melbourne', 'Melbourne', 'yoke', ['#0f1131', '#cc2031']], ['north', 'North Melbourne', 'stripes', ['#013b9f', '#ffffff']],
    ['port', 'Port Adelaide', 'chevron', ['#111111', '#01b5b6', '#ffffff']], ['richmond', 'Richmond', 'sash', ['#111111', '#ffd200']],
    ['stkilda', 'St Kilda', 'panels', ['#ed0f05', '#ffffff', '#111111']], ['sydney', 'Sydney', 'yoke', ['#ed171f', '#ffffff']],
    ['westcoast', 'West Coast', 'hoops', ['#003087', '#f2a900']], ['bulldogs', 'Western Bulldogs', 'hoops', ['#014896', '#ffffff', '#ce1126']],
    ['bigv', 'Big V (State)', 'vee', ['#0b1f4d', '#ffffff']], ['fitzroy', 'Fitzroy (Retro)', 'yoke', ['#7a1f2b', '#1d3e8a', '#f6c344']]
  ];
  function guernseySVG(id, size) {
    const c = CLUBS.find(x => x[0] === id); const s = size || 56;
    if (!c) return `<svg width="${s}" height="${s}" viewBox="0 0 60 64"><path d="M18 4h24l14 10-6 10-6-4v40H16V20l-6 4-6-10z" fill="#3a4560" stroke="#fff3" stroke-width="2"/></svg>`;
    const [a, b, d] = c[3]; const pat = c[2]; let fill = '';
    if (pat === 'hoops') fill = [0, 1, 2, 3, 4, 5].map(i => `<rect x="0" y="${14 + i * 9}" width="60" height="4.5" fill="${i % 2 && d ? d : b}"/>`).join('');
    else if (pat === 'stripes') fill = [0, 1, 2, 3, 4, 5].map(i => `<rect x="${6 + i * 9}" y="0" width="4.5" height="64" fill="${b}"/>`).join('');
    else if (pat === 'sash') fill = `<path d="M8 4 L22 4 L54 64 L40 64Z" fill="${b}"/>`;
    else if (pat === 'yoke') fill = `<path d="M0 0H60V22L30 32 0 22Z" fill="${b}"/>` + (d ? `<rect x="0" y="40" width="60" height="4" fill="${d}"/>` : '');
    else if (pat === 'chevron') fill = `<path d="M0 18 L30 34 L60 18 V26 L30 42 L0 26Z" fill="${b}"/>` + (d ? `<rect x="0" y="50" width="60" height="3" fill="${d}"/>` : '');
    else if (pat === 'split') fill = `<rect x="30" y="0" width="30" height="64" fill="${b}"/>`;
    else if (pat === 'panels') fill = `<rect x="0" y="0" width="20" height="64" fill="${b}"/><rect x="40" y="0" width="20" height="64" fill="${d}"/>`;
    else if (pat === 'vee') fill = `<path d="M18 4 L30 30 L42 4 H36 L30 18 L24 4Z" fill="${b}"/>`;
    else fill = `<path d="M22 4 Q30 12 38 4" stroke="${b}" stroke-width="3" fill="none"/>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 60 64"><defs><clipPath id="g${id}${s}"><path d="M18 4h24l14 10-6 10-6-4v40H16V20l-6 4-6-10z"/></clipPath></defs>
      <g clip-path="url(#g${id}${s})"><rect width="60" height="64" fill="${a}"/>${fill}</g><path d="M18 4h24l14 10-6 10-6-4v40H16V20l-6 4-6-10z" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/></svg>`;
  }
  const SHOP = {
    guernseys: CLUBS.map((c, i) => ({ id: c[0], name: c[1], price: i >= 18 ? 4000 : 1500 })),
    skins: [['westgate', 0], ['concrete', 0], ['sandstone', 2000], ['steel', 2500], ['red', 3000], ['neon', 6000], ['gold', 8000]].map(([id, price]) => ({ id, name: SKINS[id].name, price })),
    themes: [['auto', 0], ['day', 0], ['storm', 1500], ['sunset', 2000], ['night', 3000], ['neon', 5000], ['gf', -1]].map(([id, price]) => ({ id, name: id === 'auto' ? 'Match the City (Melbourne nights)' : THEMES[id].name, price })),
    posts: [['standard', 0, 'Standard'], ['cinematic', 1500, 'Cinematic'], ['noir', 1500, 'Noir'], ['retro', 2000, 'Retro TV'], ['pixel', 2500, 'Pixel'], ['neon', 3000, 'Neon Dream']].map(([id, price, name]) => ({ id, name, price }))
  };
  const ACH = [
    ['first', '🌉', 'Opening Bounce', 'Complete your first bridge'], ['speed', '⚡', 'Lightning Hands', 'Answer within 3 seconds'],
    ['legend', '💎', 'Deep Cut', 'Find an Ultra Rare answer'], ['hof', '🎖️', 'Hall of Famer', 'Answer with a Hall of Fame player'], ['legendcard', '🃏', 'Living Legend', 'Answer with an official Legend'], ['hof10', '🗂️', 'Card Collector', 'Pull 10 legend cards'], ['link', '➕', 'Second Helping', 'Find a bonus answer'],
    ['chain3', '🧹', 'Clean Sweep', 'Find every possible answer in a round (3+)'], ['perfect', '🏅', 'Perfect Quarter', 'Clear a Classic level without losing a life'],
    ['gf', '🏆', 'Daily Champion', 'Solve the hardest Daily 5 puzzle'], ['streak3', '🔥', 'Three-peat', 'Play the Daily 5 three days running'],
    ['streak7', '👑', 'Dynasty', '7-day Daily 5 streak'], ['endless10', '🏃', 'Marathon', 'Reach round 10 in Endless'],
    ['endless25', '🦾', 'Ironman', 'Reach round 25 in Endless'], ['cars500', '🚗', 'Peak Hour', '500 cars across your bridges'],
    ['cars5000', '🚦', 'Gridlock', '5,000 cars across your bridges'], ['bridges50', '🏗️', 'Engineer', 'Build 50 bridges'],
    ['bridges250', '🏛️', 'Master Builder', 'Build 250 bridges'], ['shop', '🛍️', 'Retail Therapy', 'Buy something in the shop'],
    ['collector', '👕', 'Collector', 'Own 6 guernseys'], ['rich', '💰', 'Salary Cap', 'Bank 10,000 points'],
    ['night', '🌙', 'Friday Night Lights', 'Play a round under lights'], ['tutor', '🎓', 'Rookie Camp', 'Finish the tutorial'],
    ['duel', '🤝', 'Derby Day', 'Win a 2-player battle'], ['scholar', '📚', 'Stats Nerd', 'Search the player database']
  ];

  // ---------- storage ----------
  const KEY = 'footybridge.v1';
  const DEF = () => ({ nick: 'Player', points: 0, earned: 0, owned: { guernseys: [], skins: ['westgate', 'concrete'], themes: ['auto', 'day'], posts: ['standard'] },
    eq: { guernsey: null, skin: 'westgate', theme: 'auto', post: 'standard' }, set: { sound: true, music: true, haptics: true, quality: 'auto', kbfit: 'auto', city: 'melbourne' },
    st: { rounds: 0, solved: 0, cars: 0, bridges: 0, legend: 0, links: 0, games: 0, bestEndless: 0, bestClassic: 0, bestDaily: 0 },
    daily: { date: null, score: 0, streak: 0, last: null, done: false, grid: '' }, ach: {}, boards: { classic: [], endless: [], daily: [] }, tut: false });
  let SAVE; try { SAVE = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { SAVE = DEF(); }
  ['owned', 'eq', 'set', 'st', 'daily', 'boards'].forEach(k => SAVE[k] = Object.assign(DEF()[k], SAVE[k] || {}));
  // v2 look: Melbourne at night with the West Gate bridge is the default (one-time switch for older saves)
  if (!SAVE.v2look) { SAVE.v2look = true; if (!SAVE.owned.skins.includes('westgate')) SAVE.owned.skins.unshift('westgate'); if (SAVE.eq.skin === 'concrete') SAVE.eq.skin = 'westgate'; if (SAVE.eq.theme === 'day') SAVE.eq.theme = 'auto'; SAVE.set.city = SAVE.set.city || 'melbourne'; }
  if (!SAVE.owned.themes.includes('auto')) { SAVE.owned.themes.unshift('auto'); if (SAVE.eq.theme === 'day') SAVE.eq.theme = 'auto'; }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { } cloudSaveSoon(); }

  // ---------- audio ----------
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type, vol, slide, delay) { if (!SAVE.set.sound) return; const a = ac(); if (!a) return; const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, vol, f) { if (!SAVE.set.sound) return; const a = ac(); if (!a) return; const n = a.sampleRate * d, b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f || 800;
    const g = a.createGain(); g.gain.value = vol || 0.2; s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(); }
  const SFX = {
    tap: () => tone(660, 0.05, 'triangle', 0.06),
    ok: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.06)); },
    bad: () => tone(160, 0.22, 'sawtooth', 0.08, 90),
    tick: () => tone(1200, 0.03, 'square', 0.03),
    build: () => { for (let i = 0; i < 6; i++) tone(110 + i * 12, 0.07, 'square', 0.05, 70, i * 0.11); },
    car: () => noise(0.35, 0.05, 500),
    coin: () => { tone(988, 0.07, 'square', 0.05); tone(1319, 0.12, 'square', 0.05, 0, 0.07); },
    link: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, 'sine', 0.1, 0, i * 0.05)); },
    crowd: () => { noise(2.2, 0.25, 600); noise(1.8, 0.15, 1500); },
    siren: () => { tone(700, 1.4, 'sawtooth', 0.07, 400); },
    miss: () => { tone(300, 0.25, 'sine', 0.1, 150); tone(200, 0.4, 'sine', 0.1, 100, 0.2); }
  };

  // ---------- haptics ----------
  const hapLabel = () => document.getElementById('hapt'); let hapSafe = null;
  function buzz(kind) {
    if (!SAVE.set.haptics) return;
    const pat = { tap: 8, ok: [14, 45, 22], bad: [30, 40, 30], big: [20, 30, 20, 30, 60], tick: 5 }[kind] || 8;
    try { if (navigator.vibrate) { navigator.vibrate(pat); return; } } catch (e) { }
    // iOS 17.4+: toggling a native switch gives a system haptic.
    // The switch trick briefly moves focus to the switch. While typing, only do it inside a tap/keypress, and put focus
    // straight back in the same moment, so iOS keeps the keyboard up (it won't reopen it later from a timer).
    const l = hapLabel(); if (!l) return; const act = document.activeElement; const typing = act && act.id === 'inp';
    const inGesture = navigator.userActivation ? navigator.userActivation.isActive : false;
    // hapSafe: learned on the first in-gesture try whether this browser's switch steals focus at all; if it doesn't, the
    // car-by-car haptics can run while typing too.
    if (typing) { if (!inGesture && hapSafe !== true) return; l.click(); const stole = document.activeElement !== act;
      if (inGesture) { hapSafe = !stole; if (stole) act.focus({ preventScroll: true }); } return; }
    const n = Array.isArray(pat) ? Math.ceil(pat.length / 2) : 1;
    for (let i = 0; i < n; i++) setTimeout(() => l.click(), i * 70);
  }
  function press() { SFX.tap(); buzz('tap'); }
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button,.tile,.item,.tog'); if (b && !b.dataset.quiet) press(); musicOn(); }, { passive: true });
  // ---------- soundtrack ----------
  const MUS = window.FBMusic; MUS.loadSaved();
  function musicOn() { if (!SAVE.set.music || !MUS) return; const a = ac(); if (a && !MUS.on) MUS.start(a); }
  function musicLevel(x) { if (MUS) MUS.setLevel(x); }

  // ---------- viewport (keyboard-safe one-screen layout) ----------
  // Layout is HUD → clue + answer box → 3D stage, so the answer box sits near the top and the on-screen keyboard
  // can only ever cover the bottom of the 3D view. The camera then frames the bridge inside the part still visible.
  const app = $('#app'); let baseH = innerHeight, kbVis = 1, kbSeen = false; // kbSeen: this device reports its keyboard, so never guess
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  function inputFocused() { const a = document.activeElement; return !!a && (a.id === 'inp' || a.classList.contains('txtin')); }
  // Is the on-screen keyboard actually up for the answer box? (Where the browser reports its keyboard we know; elsewhere, focus is our best guess.)
  function kbUp() { const a = document.activeElement; if (!a || a.id !== 'inp') return false; if (!isTouch) return true;
    const vv = window.visualViewport; return !kbSeen || !vv || (baseH - vv.height) > 80; }
  function fitViewport() {
    const vv = window.visualViewport; const w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
    if (!inputFocused()) baseH = Math.max(innerHeight, vv ? vv.height : 0);
    app.style.width = w + 'px'; app.style.height = h + 'px';
    app.style.transform = vv && (vv.offsetTop || vv.offsetLeft) ? `translate(${vv.offsetLeft}px,${vv.offsetTop}px)` : '';
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    resize(); measureVisible();
  }
  // Fraction of the 3D stage (from its top) that the player can actually see.
  function measureVisible() {
    const r = stage.getBoundingClientRect(); if (r.height < 2) return;
    const vv = window.visualViewport; const realKb = vv ? Math.max(0, baseH - vv.height) : 0;
    let bottom = r.bottom;
    if (realKb > 80) { kbSeen = true; bottom = Math.min(bottom, (vv ? vv.height : innerHeight)); }
    else if (isTouch && !kbSeen && inputFocused() && SAVE.set.kbfit !== 'off') {
      // Embedded web views (like the Claude app) often don't report the keyboard; estimate it.
      const land = innerWidth > innerHeight; const est = { auto: land ? 0.62 : 0.5, small: land ? 0.5 : 0.4, large: land ? 0.7 : 0.58 }[SAVE.set.kbfit || 'auto'] || 0.5;
      bottom = Math.min(bottom, innerHeight * (1 - est));
    }
    kbVis = clamp((bottom - r.top) / r.height, 0.4, 1);
    document.body.classList.toggle('kbd-open', kbVis < 0.98);
    app.style.setProperty('--vf', kbVis.toFixed(3));
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', fitViewport); visualViewport.addEventListener('scroll', fitViewport); }
  addEventListener('resize', fitViewport); addEventListener('orientationchange', () => setTimeout(fitViewport, 250));
  addEventListener('scroll', () => { if (window.scrollY) window.scrollTo(0, 0); }, { passive: true });
  document.addEventListener('focusin', () => { fitViewport(); setTimeout(fitViewport, 120); setTimeout(fitViewport, 420); });
  document.addEventListener('focusout', () => setTimeout(fitViewport, 60));

  // ---------- renderer ----------
  const canvas = $('#gl'); const stage = $('#stage'); let R, W;
  try { R = new window.FBGL.Renderer(canvas); W = new World(R); }
  catch (err) { const f = $('#fatal'); f.style.display = 'grid'; f.innerHTML = '<div><h2>3D needs WebGL 2</h2><p>' + esc(err.message.split('\n')[0]) + '</p><p>Try the latest Safari or Chrome.</p></div>'; console.error(err); return; }
  const me = W.bridges[0]; let opp = null; // opponent bridge (split screen)
  const isMobile = /iphone|ipad|android|mobile/i.test(navigator.userAgent);
  function quality() { const q = SAVE.set.quality === 'auto' ? (isMobile ? 'med' : 'high') : SAVE.set.quality; return q; }
  function resize() {
    if (!R) return;
    const q = quality(); const dpr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'med' ? 1.5 : 1);
    const r = stage.getBoundingClientRect(); const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const sz = q === 'high' ? 2048 : 1024; if (R.shadowSize !== sz) R.makeShadow(sz);
  }
  const lin = h => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(x => Math.pow(x, 2.2)); };
  function envFor(g) {
    if (!g || SAVE.set.city !== 'tour') return 'melbourne';
    const O = ENV_ORDER; const m = g.mode; const rd = Math.max(1, g.round);
    if (m === 'tutorial' || m === 'demo') return 'melbourne';
    if (m === 'daily') return O[(E.hashStr(today()) + rd) % O.length];
    if (m === 'endless') return O[Math.floor((rd - 1) / 5) % O.length];
    if (m === 'classic') return O[(g.level - 1) % O.length];
    return O[(((g.opts.seed || 0) >>> 0) + Math.floor((rd - 1) / 2)) % O.length];
  }
  function applyLook() {
    W.setSkin(SAVE.eq.skin); const envId = envFor(G); if (W.envId !== envId) W.setEnv(envId);
    const th = G && G.forceTheme ? G.forceTheme : SAVE.eq.theme; W.theme = th === 'auto' || !THEMES[th] ? ((ENVS[envId] || {}).theme || 'day') : th;
    W.mix = mix(envId);
  }
  // Car colours: every club on the road, your guernsey more often; tractors always in Geelong hoops.
  function mix(envId) {
    const clubs = CLUBS.slice(0, 18).map(c => [lin(c[3][0]), lin(c[3][1])]);
    const fav = CLUBS.find(x => x[0] === SAVE.eq.guernsey); if (fav) clubs.push([lin(fav[3][0]), lin(fav[3][1])]);
    const cars = ['#c81d25', '#f2f2f2', '#1d3f8f', '#f2b705', '#16181d', '#3f8fc9', '#7a7f87', '#2f7d4f', '#e8e2d0', '#8a1c2b'].map(lin);
    return { env: envId, clubs, cars, geelong: [lin('#1c3c63'), lin('#ffffff')], fav: !!fav };
  }

  // ---------- camera direction ----------
  // shot: 'bridge' (default framing), 'intro' (sweeping fly-in), 'chase' (burnout-style follow of the lead scoring car)
  const cams = [{ eye: [0, 60, 220], target: [0, 8, 0], fov: 0.74 }, { eye: [0, 60, 220], target: [0, 8, 0], fov: 0.74 }];
  const DIR = { shot: 'bridge', t: 0, dur: 0, car: null, side: 1, shake: 0, slow: 1, combo: 0 };
  function cut(shot, dur, opts) { Object.assign(DIR, { shot, t: 0, hold: 0, dur: dur || 0 }, opts || {}); document.body.classList.toggle('cine', shot === 'chase'); }
  function nearLead() { const [Lx, Rx] = me.edges(); let best = null, bv = -1e9;
    for (const c of me.cars) { if (!c.scoring || c.scored) continue; const prog = (c.dir > 0 ? c.x - Lx : Rx - c.x) + (c.dir > 0 ? 25 : 0); if (prog > bv) { bv = prog; best = c; } } return best; }
  let flash = 0, orbit = 0, last = performance.now(), T = 0;
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const rdt = Math.min(0.05, (now - last) / 1000); last = now;
    DIR.t += rdt;
    if (DIR.shot === 'chase' && DIR.car) { const [Lx, Rx] = me.edges(); const on = DIR.car.x > Lx - 6 && DIR.car.x < Rx + 6; DIR.hold = (DIR.hold || 0) + rdt; if (!on && DIR.hold < 2.6 && DIR.t < 0.5) DIR.t = 0; }
    if (DIR.dur && DIR.t >= DIR.dur && DIR.shot !== 'bridge') cut('bridge');
    if (DIR.shot === 'chase' && (!DIR.car || DIR.car.scored)) { const nx = nearLead(); if (nx && DIR.t < DIR.dur - 0.4) DIR.car = nx; }
    const slow = DIR.shot === 'chase' && DIR.t > 0.05 ? lerp(0.5, 1, clamp((DIR.t - 1.0) / 1.2, 0, 1)) : 1; const dt = rdt * slow;
    T += dt; orbit += rdt;
    if (G) G.tick(rdt);
    W.mix = W.mix || mix(W.envId);
    me.update(dt, W.mix); if (opp) opp.update(dt, W.mix);
    const r = stage.getBoundingClientRect(); const split = !!opp;
    const views = []; const vlist = split ? [[opp, 0.5, 1 - 0.40, 0.40, 1], [me, 0, 0, 0.60, 0]] : [[me, 0, 0, 1, 0]];
    const env = W.env(); const lab = []; DIR.shake = Math.max(0, DIR.shake - rdt * 3);
    for (const [b, x, y, h, ci] of vlist) {
      const aspect = (r.width) / (r.height * h);
      // visible fraction of this view (keyboard covers the bottom; in split view only the bottom view is affected)
      const vf = split ? (ci === 0 ? clamp((kbVis - 0) / 0.6, 0.3, 1) : 1) : kbVis;
      let want;
      if (!G) want = W.camera(b, aspect, { orbit: 0.55 + 0.22 * Math.sin(orbit * 0.08), vf: 1, zoom: 1.08 });
      else if (DIR.shot === 'chase' && b === me && DIR.car && !split) {
        const ch = W.chase(DIR.car, aspect, DIR.side, b); const base = W.camera(b, aspect, { vf });
        const k = ease(clamp(DIR.t / 0.45, 0, 1)) * (1 - ease(clamp((DIR.t - DIR.dur + 0.5) / 0.5, 0, 1)));
        want = { eye: base.eye.map((v, i) => lerp(v, ch.eye[i], k)), target: base.target.map((v, i) => lerp(v, ch.target[i], k)), fov: lerp(base.fov, ch.fov, k), shift: base.shift, snap: true };
      } else if (DIR.shot === 'intro' && b === me) {
        const u = ease(clamp(DIR.t / DIR.dur, 0, 1));
        want = W.camera(b, aspect, { vf, yawAdd: (1 - u) * 0.95 * DIR.side, pitchAdd: (1 - u) * 0.18, zoom: 1 + (1 - u) * 0.9 }); want.snap = true;
      } else want = W.camera(b, aspect, { vf, zoom: G && G.phase === 'bonus' ? 1.02 : 1 });
      const c = cams[ci]; const k = want.snap ? 1 - Math.pow(0.0005, rdt) : 1 - Math.pow(0.03, rdt);
      for (let i = 0; i < 3; i++) { c.eye[i] += (want.eye[i] - c.eye[i]) * k; c.target[i] += (want.target[i] - c.target[i]) * k; }
      c.fov += ((want.fov || 0.74) - c.fov) * k;
      const sh = DIR.shake * 0.35; const eye = c.eye.map((v, i) => v + (i < 2 ? Math.sin(T * (37 + i * 11)) * sh : 0));
      const proj = M.persp(c.fov, aspect, 0.5, 4000, want.shift || 0); const vp = M.mul(proj, M.lookAt(eye, c.target, [0, 1, 0]));
      views.push({ x: 0, y, w: 1, h, vp, cam: eye, items: W.itemsFor(b, b === me), glows: W.glowsFor(b),
        piers: b.pillars.map(p => [p.x, 0, 2.7 * Math.min(1, p.rise * 1.2), 4.8 * Math.min(1, p.rise * 1.2)]),
        banks: (() => { const [L, Rr] = b.edges(); return [[L - 45, -24, 45, 46], [Rr + 45, -24, 45, 46]]; })() });
      lab.push({ b, vp, y, h, opp: b !== me && !!(G && G.mode === 'online') });
    }
    const sun = env.sunDir; const lc = [me.ox, 6, 0]; const leye = [lc[0] + sun[0] * 200, lc[1] + sun[1] * 200, lc[2] + sun[2] * 200];
    const lightVP = M.mul(M.ortho(-110, 110, -110, 110, 10, 520), M.lookAt(leye, lc, [0, 1, 0]));
    const q = quality(); flash = Math.max(0, flash - rdt * 2);
    try { R.render(env, views, { time: T, lightVP, shadows: q !== 'low' && !split, clouds: q !== 'low', post: POSTS[SAVE.eq.post] || 0, flash }); } catch (e) { console.error(e); }
    drawLabels(lab, r);
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  // HTML labels projected from 3D
  const labelsEl = $('#labels'); const pool = []; let used = 0;
  function lbl(cls, text, x, y) { let e = pool[used]; if (!e) { e = el('div', 'lbl'); labelsEl.appendChild(e); pool.push(e); } used++;
    if (e._c !== cls) { e.className = 'lbl ' + cls; e._c = cls; } if (e._t !== text) { e.textContent = text; e._t = text; }
    e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.display = ''; }
  function project(vp, p, view, r) { const q = M.xform(vp, p); if (q[3] <= 0) return null; return [(q[0] * 0.5 + 0.5) * r.width, (1 - ((q[1] * 0.5 + 0.5) * view.h + view.y)) * r.height]; }
  function drawLabels(list, r) {
    used = 0; const chase = DIR.shot === 'chase';
    for (const v of list) {
      const b = v.b; const small = v.opp ? ' opp' : '';
      if (!chase) b.pillars.forEach((p, i) => { if (p.rise < 0.6) return; const s = project(v.vp, [p.x, H * 0.55, 3.3], v, r); if (!s) return;
        if (p.hidden) lbl('q' + (p.hint ? ' hint' : '') + small, p.hint || '?', s[0], s[1]);
        else lbl((p.miss ? 'miss' : p.flash > 0.01 ? 'new' : '') + (p.legend ? ' leg' : '') + small, p.text, s[0], s[1]); });
      if (!v.opp && !chase) b.spans.forEach((sp, j) => { if (sp.prog < 1 || !sp.label || !b.pillars[j + 1]) return; const mx = (b.pillars[j].x + b.pillars[j + 1].x) / 2;
        const s = project(v.vp, [mx, TOP + 2.6, 0], v, r); if (s) lbl('span', sp.label, s[0], s[1]); });
      if (!v.opp && G && G.carVal) for (const c of b.cars) { if (!c.scoring || c.scored) continue; const z = c.dir > 0 ? 1.75 : -1.75;
        const s = project(v.vp, [c.x, TOP + 4.6, z], v, r); if (s && s[1] > 0 && s[1] < r.height * kbVis) lbl('car' + (chase ? ' big' : ''), '+' + fmt(G.carVal), s[0], s[1]); }
    }
    for (let i = used; i < pool.length; i++) if (pool[i].style.display !== 'none') pool[i].style.display = 'none';
    G && G.pops && G.pops.forEach(pp => { const v = list.find(x => x.b === pp.b) || list[0]; const s = project(v.vp, pp.p, v, r); if (s) { pp.e.style.left = s[0] + 'px'; pp.e.style.top = s[1] + 'px'; } });
  }

  // ---------- UI helpers ----------
  const scr = $('#screen');
  function show(html, cls) { scr.classList.remove('hide'); scr.innerHTML = `<div class="scr ${cls || ''}">${html}</div>`; return scr.firstChild; }
  function hideScreen() { scr.classList.add('hide'); scr.innerHTML = ''; }
  function on(sel, fn, root) { (root || scr).querySelectorAll(sel).forEach(b => b.addEventListener('click', fn)); }
  function toast(html, ms) { const t = el('div', 'tst'); t.innerHTML = html; $('#toast').appendChild(t); while ($('#toast').children.length > 3) $('#toast').firstChild.remove();
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 320); }, ms || 1800); }
  function banner(text, color, ms, sub) { const b = $('#banner'); b.innerHTML = ''; const d = el('div', '', text); d.style.color = color || '#fff'; b.appendChild(d);
    if (sub) b.appendChild(el('small', '', sub)); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), ms || 1100); }
  function points() { return `<span class="pill"><span class="c">●</span>${fmt(SAVE.points)}</span>`; }
  function unlock(id) { if (SAVE.ach[id] || (G && G.mode === 'demo')) return; SAVE.ach[id] = Date.now(); const a = ACH.find(x => x[0] === id); if (a) toast(`<div>${a[1]} Achievement</div><b>${esc(a[2])}</b>`, 2600); buzz('big'); SFX.coin(); persist(); }
  function checkAch() { const s = SAVE.st; if (s.bridges >= 1) unlock('first'); if (s.cars >= 500) unlock('cars500'); if (s.cars >= 5000) unlock('cars5000');
    if (s.bridges >= 50) unlock('bridges50'); if (s.bridges >= 250) unlock('bridges250'); if (SAVE.points >= 10000) unlock('rich');
    if (SAVE.owned.guernseys.length >= 6) unlock('collector'); if ((s.legendCards || 0) >= 10) unlock('hof10'); }

  // ---------- LEGEND trading card ----------
  const CLUBCOL = { adelaide: 'adelaide', brisbane: 'brisbane', 'brisbane bears': 'brisbane', carlton: 'carlton', collingwood: 'collingwood', essendon: 'essendon', fremantle: 'fremantle',
    geelong: 'geelong', 'geelong (vfa)': 'geelong', 'gold coast': 'goldcoast', hawthorn: 'hawthorn', melbourne: 'melbourne', 'north melbourne': 'north', 'port adelaide': 'port',
    richmond: 'richmond', 'st kilda': 'stkilda', sydney: 'sydney', 'south melbourne': 'sydney', 'west coast': 'westcoast', 'western bulldogs': 'bulldogs', footscray: 'bulldogs', fitzroy: 'fitzroy', gws: 'gws' };
  function clubOf(card) { for (const c of card.c.split(/,\s*/)) { const id = CLUBCOL[c.toLowerCase().trim()]; if (id) return CLUBS.find(x => x[0] === id); } return null; }
  function portrait(card) { // stylised generic footballer in club colours (not a real likeness)
    const club = clubOf(card); const [a, b] = club ? club[3] : ['#34405e', '#c9d3e3']; const num = (E.hashStr(card.n) % 44) + 1;
    return `<svg viewBox="0 0 120 120" class="por"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b07a12"/></linearGradient>
      <clipPath id="pc"><path d="M22 120 C22 92 36 80 60 80 C84 80 98 92 98 120Z"/></clipPath></defs>
      <rect width="120" height="120" fill="url(#pg)" opacity=".25"/><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/>
      <g clip-path="url(#pc)"><rect x="0" y="78" width="120" height="42" fill="${a}"/>${club && club[2] === 'hoops' ? `<rect x="0" y="94" width="120" height="7" fill="${b}"/><rect x="0" y="108" width="120" height="7" fill="${b}"/>` : club && club[2] === 'stripes' ? `<rect x="40" y="78" width="9" height="42" fill="${b}"/><rect x="71" y="78" width="9" height="42" fill="${b}"/>` : `<path d="M44 80 L60 96 L76 80Z" fill="${b}"/>`}</g>
      <text x="60" y="116" text-anchor="middle" font-size="13" font-weight="900" fill="${b}" font-family="sans-serif">${num}</text>
      <rect x="53" y="66" width="14" height="16" rx="5" fill="#d9a77c"/><ellipse cx="60" cy="50" rx="17" ry="20" fill="#e2b48a"/>
      <path d="M42 52 C38 24 82 24 78 52 C76 42 70 36 60 36 C50 36 44 42 42 52Z" fill="#3a2a1c"/><ellipse cx="42.5" cy="52" rx="3" ry="5" fill="#d9a77c"/><ellipse cx="77.5" cy="52" rx="3" ry="5" fill="#d9a77c"/></svg>`;
  }
  function legendCard(card, j) {
    const isL = card.t === 'L' || card.t === 'B'; const ys = card.y ? card.y.split('-') : null; const yrs = ys && ys[1] ? `${ys[0]}–${ys[1]}` : (card.y || '');
    const seasons = ys && ys[1] ? (+ys[1] - +ys[0] + 1) : 0; const nm = card.n.replace(' (jnr)', ' jnr');
    const title = card.t === 'B' ? 'GEELONG LEGEND' : isL ? 'LEGEND' : 'HALL OF FAME';
    const note = card.t === 'B' ? 'Played for Geelong in the VFA before the VFL began (match records incomplete; games are an estimate). The Brownlow Medal is named after him.'
      : 'Australian Football Hall of Fame record' + (/,/.test(card.c) && /Perth|Fremantle|Adelaide \(|Sturt|Norwood|Glenelg|Subiaco|Claremont|Woodville|Port Adelaide|West Adelaide|North Adelaide|South Adelaide|Hobart|New Norfolk|Glenorchy|Latrobe|Devonport|Williamstown|Oakleigh|Port Melbourne|City South|Central Districts|East Perth|West Perth|South Fremantle|East Fremantle/.test(card.c) ? ' — totals include state-league games.' : '.');
    const also = card.also ? `<div class="also">Also a Hall of Famer: <b>${esc(card.also.n.replace(' (jnr)', ' jnr'))}</b> · ${esc(card.also.c)} · ${esc(card.also.y || '')}${card.also.g ? ' · ' + card.also.g + ' games' : ''}${card.also.k ? ', ' + card.also.k + ' goals' : ''}</div>` : '';
    const o = $('#legend'); o.innerHTML = `<div class="lcard ${isL ? 'gold' : 'silver'}"><div class="shine"></div>
      <div class="lt">${title}</div>${portrait(card)}<div class="ln">${esc(nm)}</div><div class="lc">${esc(card.c)}</div>
      <div class="ls"><div><b>${card.g || '—'}</b><span>Games</span></div><div><b>${card.k || '—'}</b><span>Goals</span></div><div><b>${seasons || '—'}</b><span>Seasons</span></div></div>
      <div class="ly">${esc(yrs)}</div>${also}<div class="lnote">${esc(note)} Artwork is a stylised figure, not a portrait.</div></div>`;
    o.classList.add('on'); clearTimeout(o._t); o._t = setTimeout(() => o.classList.remove('on'), 5200);
    SFX.crowd(); buzz('big'); flash = 0.6; [0, 250, 520].forEach((d, i) => setTimeout(() => { const b = G ? G.active() : me; const x = b.pillars.length ? b.pillars[(i * 2) % b.pillars.length].x : 0; b.burst(x, TOP + 16 + i * 3, (i - 1) * 4, isL ? [1, 0.8, 0.25] : [0.85, 0.9, 1]); }, d));
  }
  $('#legend').addEventListener('pointerdown', () => { $('#legend').classList.remove('on'); });

  // ---------- game controller ----------
  let G = null;
  const MODES = { classic: 'Classic', daily: 'Daily 5', endless: 'Endless', tutorial: 'Tutorial', demo: 'Demo', local: '2P Pass & Play', online: 'Online Battle' };
  const MAX_CARS = 13, MIN_CARS = 3, CAR_EVERY = 2.5; // one car fewer every 2.5 s, never fewer than 3 — the clock counts up, you can't time out
  const carsAt = t => clamp(MAX_CARS - Math.floor(t / CAR_EVERY), MIN_CARS, MAX_CARS);
  function tierFor(st) {
    if (st.mode === 'daily') return [1, 2, 3, 4, 5][st.round - 1] || 5; // five random puzzles, easiest to hardest
    if (st.mode === 'endless') return clamp(1 + Math.floor((st.round - 1) / 5), 1, 5);
    if (st.mode === 'local' || st.mode === 'online') return [1, 2, 2, 3, 3][(st.round - 1) % 5];
    const lv = st.level; const base = [1, 1, 2, 2, 3][Math.min(lv - 1, 4)]; return clamp(base + (st.round % 5 === 0 ? 1 : 0) + Math.floor((lv - 1) / 5), 1, 5);
  }
  function Game(mode, opts) {
    opts = opts || {};
    this.mode = mode; this.round = 0; this.level = 1; this.lives = LIVES; this.score = 0; this.roundScore = 0; this.used = new Set();
    this.rng = E.rng(opts.seed != null ? opts.seed : (Math.random() * 1e9) | 0); this.log = []; this.pops = []; this.levelLost = false;
    this.maxRounds = mode === 'daily' ? 5 : (mode === 'local' || mode === 'online') ? 5 : (mode === 'tutorial' || mode === 'demo') ? 3 : Infinity;
    this.p2 = mode === 'local' ? { score: 0 } : null; this.turn = 0; this.opts = opts; this.forceTheme = null; this.elapsed = 0;
  }
  Game.prototype.start = function () {
    musicLevel(0.8);
    document.body.classList.add('game'); hideScreen(); fitViewport();
    me.ambient = true; me.onScore = c => this.carScored(c, me);
    $('#hudMode').textContent = MODES[this.mode] + (this.mode === 'daily' ? ' · ' + today() : '');
    this.updHud(); this.next();
  };
  Game.prototype.updHud = function () {
    $('#score').textContent = fmt(this.score);
    const lbl = this.mode === 'classic' ? `L${this.level} · R${((this.round - 1) % 5) + 1}/5` : this.maxRounds < Infinity ? `R${this.round}/${this.maxRounds}` : `Round ${this.round}`;
    $('#hudRoundT').textContent = this.round ? lbl : '';
    $('#hearts').textContent = (this.mode === 'classic' || this.mode === 'endless') ? '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, LIVES - this.lives)) : '';
  };
  Game.prototype.next = function () {
    if (this.round >= this.maxRounds && !(this.p2 && this.turn === 0)) return this.finish();
    if (this.p2) { if (this.turn === 0 && this.round > 0) { this.turn = 1; } else { this.turn = 0; this.round++; } }
    else this.round++;
    this.forceTheme = null;
    for (const b of [me, opp]) if (b) for (const c of b.cars) if (c.scoring && !c.scored) { c.scored = true; c.scoring = false; this.carScored(c, b); }
    const prevEnv = W.envId;
    applyLook(); if (W.theme === 'night' || W.theme === 'melb') unlock('night');
    if (W.envId !== prevEnv || this.round === 1) { const en = ENVS[W.envId]; setTimeout(() => banner(en.name, '#fff', 1700, en.sub), 120); }
    let z;
    if (this.mode === 'tutorial' || this.mode === 'demo') z = TUT[this.round - 1].z();
    else if (this.p2 && this.turn === 1) z = this.z;
    else { this.tier = tierFor(this); z = E.pick(this.tier, this.rng, this.used); }
    this.z = z; const g = E.P[z.g];
    this.chain = [g.nf, g.nl]; this.usedP = new Set([z.g]);
    const toks = z.type === 'R' ? [{ text: g.f }, { text: g.l }, { text: '?', hidden: true }] : [{ text: '?', hidden: true }, { text: g.f }, { text: g.l }];
    const B = this.active(); const built = z.type === 'R' ? [true, false] : [false, true];
    B.setup(toks, built); B.spans[z.type === 'R' ? 0 : 1].label = E.name(z.g); if (g.hof) B.pillars.forEach(p => { if (!p.hidden) p.legend = true; });
    if (this.p2 && this.turn === 1) { me.setup(toks, built); me.spans[z.type === 'R' ? 0 : 1].label = E.name(z.g); me.pillars.forEach(p => p.rise = 1); }
    this.hidden = z.type === 'R' ? 2 : 0;
    this.phase = 'answer'; this.bTimer = null; this.kbOpened = false; this.elapsed = 0; this.roundScore = 0; this.links = 0; this.hinted = false; this.carVal = 0; this.found = new Set();
    const inp = $('#inp'); inp.value = ''; inp.className = ''; inp.placeholder = z.type === 'R' ? `${g.l} ____ ?` : `____ ${g.f} ?`;
    $('#clueL').innerHTML = z.type === 'R' ? `Finish it: <b>${esc(g.f)} ${esc(g.l)}</b> <b style="color:var(--gold)">___</b>` : `Lead in: <b style="color:var(--gold)">___</b> <b>${esc(g.f)} ${esc(g.l)}</b>`;
    this.tierTxt = this.p2 ? `P${this.turn + 1} turn` : (this.tier ? ['', 'Easy', 'Medium', 'Tricky', 'Hard', 'Elite'][this.tier] : ''); this.drawCount();
    $('#btnGo').textContent = 'GO'; $('#btnSkip').textContent = 'Skip'; $('#btnHint').disabled = false;
    if (this.p2) { if (this.turn === 0 && opp) { opp.setup(toks, built); } $('#youTag').textContent = this.turn === 0 ? 'P1 bottom ▼ · P2 top ▲' : 'P2 playing ▲'; }
    this.updHud(); SFX.build(); this.drawClock(); $('#found').innerHTML = '';
    cut('intro', this.round === 1 || W.envId !== prevEnv ? 1.7 : 1.05, { side: this.round % 2 ? 1 : -1 });
    if (this.mode !== 'demo') { try { inp.focus({ preventScroll: true }); } catch (e) {} }
    if (this.mode === 'tutorial' || this.mode === 'demo') tutStep(this);
    if (this.p2) { banner(`PLAYER ${this.turn + 1}`, this.turn ? '#38bdf8' : '#ffd75a', 1000); }
    if (this.opts.online) online.pushState();
  };
  Game.prototype.active = function () { return this.p2 && this.turn === 1 && opp ? opp : me; };
  Game.prototype.tick = function (dt) {
    if (this.paused) return;
    for (const p of this.pops) p.t -= dt; this.pops = this.pops.filter(p => { if (p.t <= 0) { p.e.remove(); return false; } return true; });
    if (this.phase === 'answer') {
      if (!this.kbOpened && DIR.shot !== 'intro' && this.mode !== 'demo' && !this.tutHold) { this.kbOpened = true; if (window.__kbEnsure) window.__kbEnsure(); }
      if (!(this.mode === 'demo' || this.tutHold) && DIR.shot !== 'intro') { const before = carsAt(this.elapsed); this.elapsed += dt; if (carsAt(this.elapsed) < before) { SFX.tick(); } }
      this.drawClock();
    } else if (this.phase === 'bonus') {
      if (this.autoEnd != null) { this.autoEnd -= dt; if (this.autoEnd <= 0) { this.autoEnd = null; this.endBonus(); } }
      if (this.bTimer != null && !this.tutHold) { const pre = Math.ceil(this.bTimer); this.bTimer -= dt; this.drawBonusClock(); if (Math.ceil(this.bTimer) < pre && this.bTimer > 0 && this.bTimer <= 3) SFX.tick(); if (this.bTimer <= 0) { this.bTimer = null; toast('<div>⏱️ Time\'s up!</div>', 1200); this.endBonus(); } }
    } else if (this.phase === 'cars') {
      this.wait -= dt; const b = this.active(); const pending = b.cars.some(c => c.scoring && !c.scored);
      if (this.wait <= 0 || (!pending && this.wait < 2.2)) { this.phase = 'gap'; this.wait = 0.7; this.roundCard(); }
    } else if (this.phase === 'gap') { this.wait -= dt; if (this.wait <= 0) { this.phase = 'idle'; this.next(); } }
  };
  // Bonus phase: a 10 s countdown that resets to full after every correct bonus answer.
  const BONUS_SECS = 10;
  Game.prototype.startBonusClock = function () { if (this.mode === 'tutorial' || this.mode === 'demo') { this.bTimer = null; return; } this.bTimer = BONUS_SECS; this.drawBonusClock(); if (window.__kbEnsure) window.__kbEnsure(); };
  Game.prototype.drawBonusClock = function () {
    const t = Math.max(0, this.bTimer || 0); const f = t / BONUS_SECS; const c = $('#tring');
    c.style.strokeDashoffset = (119.4 * (1 - f)).toFixed(1); c.style.stroke = f > 0.5 ? '#3ee88f' : f > 0.25 ? '#ffc72c' : '#ff5a4a';
    $('#tnum').textContent = Math.ceil(t); $('#tsec').textContent = 'bonus';
  };
  Game.prototype.drawClock = function () {
    const n = carsAt(this.elapsed); const c = $('#tring'); const f = (n - MIN_CARS) / (MAX_CARS - MIN_CARS);
    c.style.strokeDashoffset = (119.4 * (1 - f)).toFixed(1); c.style.stroke = f > 0.6 ? '#3ee88f' : f > 0.25 ? '#ffc72c' : '#ff8a3a';
    $('#tnum').textContent = n; $('#tsec').textContent = this.elapsed.toFixed(1) + 's';
  };
  Game.prototype.submit = function (text) {
    const inp = $('#inp'); const t = text.trim();
    if (this.phase === 'answer') { if (!t) return; const hit = E.check(this.z, t); if (hit) return this.solve(hit.j, hit.exact, t); this.wrong(inp); }
    else if (this.phase === 'bonus') { if (!t) return this.endBonus();
      const full = E.check(this.z, t);
      if (full && !this.found.has(full.j)) return this.alt(full.j, full.exact, t);
      if (full) { const rest = { ...this.z, ans: this.z.ans.filter(j => !this.found.has(j)) }; const h = rest.ans.length ? E.check(rest, t) : null;
        if (h && h.exact) return this.alt(h.j, true, t);
        inp.value = ''; SFX.bad(); buzz('bad'); return toast(`Already got <b>${esc(E.name(full.j))}</b> — try another`, 1300); }
      this.wrong(inp); }
    else if (this.phase === 'cars' && !t) this.wait = 0;
  };
  Game.prototype.wrong = function (inp) { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); SFX.bad(); buzz('bad');
    const v = inp.value.trim(); if (v) toast(`<b>${esc(v)}</b> doesn't link here`, 1100); };
  Game.prototype.solve = function (j, exact, typed) {
    const z = this.z, b = this.active(); const p = E.P[j]; const took = this.elapsed;
    const rar = E.rarity(j, z.type === 'R' ? 'last' : 'first', z.famAns);
    const txt = z.type === 'R' ? p.l : p.f;
    b.reveal(this.hidden, txt); b.pillars[this.hidden].hint = null; if (p.hof) b.pillars[this.hidden].legend = true;
    b.build(z.type === 'R' ? 1 : 0, E.name(j), 0.1);
    this.usedP.add(j); this.found.add(j);
    const cars = carsAt(took); const speedBonus = took < 3 ? 2 : took < 6 ? 1 : 0;
    this.mult = rar.mult * (this.hinted ? 0.5 : 1);
    this.carVal = Math.round(10 * this.mult * (1 + (this.level - 1) * 0.1));
    const n = cars + speedBonus;
    setTimeout(() => { if (G !== this) return; b.release(n, W.mix); if (b === me && !this.p2) cut('chase', 3.6, { car: nearLead() }); }, 700);
    this.add(100, b, [b.pillars[this.hidden].x, H + 4, 0]);
    const inp = $('#inp'); inp.value = ''; inp.className = 'good';
    const vn = E.viaNick(z, j); const fuzzy = (!exact ? `<div class="res">Matched “${esc(typed)}” → <b>${esc(E.name(j))}</b></div>` : '') + (vn ? `<div class="res">${esc(vn[0])} = ${esc(vn[1])}</div>` : '');
    toast(`<div class="rar" style="background:${rar.color}">${rar.name} ×${rar.mult}</div><div>${esc(E.name(z.g))} → <b>${esc(E.name(j))}</b></div>${fuzzy}<div class="res">🚗 ${n} cars × ${fmt(this.carVal)} · ${took.toFixed(1)}s${speedBonus ? ' · speed bonus +' + speedBonus : ''}</div>`, 2600);
    SFX.ok(); buzz('ok'); flash = 0.25;
    if (took <= 3 && this.mode !== 'tutorial') unlock('speed');
    if (rar.id === 'ultra') unlock('legend');
    const card = E.card(j); if (card && this.mode !== 'tutorial') { setTimeout(() => G === this && legendCard(card, j), 900); if (this.mode !== 'demo') { SAVE.st.legend++; SAVE.st.legendCards = (SAVE.st.legendCards || 0) + 1; } unlock(p.hof === 2 ? 'legendcard' : 'hof'); }
    if (this.mode !== 'demo') { SAVE.st.solved++; SAVE.st.rounds++; SAVE.st.bridges++; }
    this.log.push({ r: this.round, ok: true, rar: rar.id, name: E.name(j), given: E.name(z.g), p: this.turn, t: took });
    this.phase = 'bonus'; this.autoEnd = null; this.bTimer = null;
    const N = z.ans.length; this.drawCount();
    if (N <= 1) { this.autoEnd = 4.2; $('#clueL').innerHTML = `<b>${esc(E.name(j))}</b> ✓ — the only possible answer!`; }
    else { $('#clueL').innerHTML = `<b style="color:var(--grn)">BONUS</b> ${N - 1} more possible ${z.type === 'R' ? esc(E.P[z.g].l) + ' ___' : '___ ' + esc(E.P[z.g].f)} answer${N > 2 ? 's' : ''} · 10s each`; this.revealSlot(j); this.startBonusClock(); }
    $('#btnGo').textContent = 'GO'; $('#btnSkip').textContent = 'Next ▶'; $('#btnHint').disabled = true;
    if (this.mode === 'tutorial' || this.mode === 'demo') tutAfter(this);
    checkAch(); this.updHud(); if (this.opts.online) online.pushState();
  };
  // Bonus: other players who also complete the same bridge (Zac Bailey → Smith, Banfield, Williams...).
  Game.prototype.alt = function (j, exact, typed) {
    const z = this.z, b = this.active(); const p = E.P[j]; this.found.add(j); this.usedP.add(j);
    const txt = z.type === 'R' ? p.l : p.f; b.reveal(this.hidden, txt); b.pillars[this.hidden].legend = !!p.hof;
    b.spans[z.type === 'R' ? 1 : 0].label = E.name(j);
    this.links++; SAVE.st.links++; unlock('link');
    const rar = E.rarity(j, z.type === 'R' ? 'last' : 'first', z.famAns);
    const pts = Math.round(50 * rar.mult); this.add(pts, b, [b.pillars[this.hidden].x, H + 4, 0]);
    setTimeout(() => G === this && b.release(3, W.mix), 600); DIR.shake = 0.6;
    const inp = $('#inp'); inp.value = ''; const N = z.ans.length, F = this.found.size;
    toast(`<div class="rar" style="background:${rar.color}">Bonus answer · ${rar.name} ×${rar.mult}</div><div>+<b>${esc(E.name(j))}</b> · ${F}/${N} found · 3 more cars</div>${!exact ? `<div class="res">Matched “${esc(typed)}”</div>` : ''}${(vn => vn ? `<div class="res">${esc(vn[0])} = ${esc(vn[1])}</div>` : '')(E.viaNick(z, j))}`, 1900);
    SFX.link(); buzz('ok'); const lg = this.log[this.log.length - 1]; lg.alts = (lg.alts || 0) + 1;
    const card = E.card(j); if (card && this.mode !== 'tutorial') { setTimeout(() => G === this && legendCard(card, j), 700); if (this.mode !== 'demo') SAVE.st.legendCards = (SAVE.st.legendCards || 0) + 1; unlock(p.hof === 2 ? 'legendcard' : 'hof'); }
    this.drawCount(true); this.revealSlot();
    if (F >= N) { const bonus = 100 * N; this.add(bonus, b, [b.pillars[1].x, H + 8, 0], 'huge'); banner('CLEAN SWEEP', '#3ee88f', 1500, `all ${N} answers · +${fmt(bonus)}`);
      if (N >= 3) unlock('chain3'); this.autoEnd = 2.4; this.bTimer = null; $('#clueL').innerHTML = `<b style="color:var(--grn)">All ${N} answers found!</b>`; }
    else { $('#clueL').innerHTML = `<b style="color:var(--grn)">BONUS</b> ${N - F} more to find · clock reset to ${BONUS_SECS}s`; this.startBonusClock(); }
    if (this.mode === 'tutorial' || this.mode === 'demo') tutAfterLink(this);
    if (this.opts.online) online.pushState();
  };
  // Visible answer counter in the clue bar: "🎯 0/12" while answering, "2/12 found" in the bonus.
  Game.prototype.drawCount = function (pulse) {
    const N = this.z ? this.z.ans.length : 0; const F = this.found ? this.found.size : 0;
    $('#clueR').innerHTML = `<b class="cnt${pulse ? ' pulse' : ''}">🎯 ${F ? F + '/' : ''}${N} answer${N === 1 ? '' : 's'}</b> ${esc(this.tierTxt || '')}`;
  };
  // Small chips under the hidden pillar's name: the answers you've found so far.
  Game.prototype.revealSlot = function () {
    const names = [...this.found].map(j => this.z.type === 'R' ? E.P[j].l : E.P[j].f);
    $('#found').innerHTML = names.length > 1 ? names.map(n => `<i>${esc(n)}</i>`).join('') : ''; };
  Game.prototype.endBonus = function () { if (this.phase !== 'bonus') return; this.phase = 'cars'; this.autoEnd = null; this.bTimer = null; this.wait = (this.mode === 'tutorial' || this.mode === 'demo') ? 3 : 4.5;
    const z = this.z, N = z.ans.length, F = this.found.size; const miss = z.ans.filter(j => !this.found.has(j)).sort((a, c) => E.P[c].fam - E.P[a].fam);
    if (miss.length && this.mode !== 'tutorial' && this.mode !== 'demo') toast(`<div>You found <b>${F} of ${N}</b> possible answers</div><div class="res">${miss.length} still out there</div>`, 2600);
    $('#btnSkip').textContent = 'Next ▶'; $('#clueL').innerHTML = `Found <b>${F}/${N}</b> · ${esc(E.name(z.g))} → ${esc([...this.found].map(j => z.type === 'R' ? E.P[j].l : E.P[j].f).join(', '))}`; };
  Game.prototype.chainText = function () { const b = this.active(); return b.pillars.map(p => p.text).join(' · '); };
  Game.prototype.add = function (n, b, p, cls) { if (this.p2 && this.turn === 1) this.p2.score += n; else this.score += n; this.roundScore += n; if (this.mode !== 'demo') { SAVE.points += n; SAVE.earned += n; } this.updHud();
    if (this.p2) $('#oppL').textContent = `P2 ${fmt(this.p2.score)}`, $('#youTag').textContent = `P1 ${fmt(this.score)}`;
    const sb = $('#scoreBox'); sb.classList.remove('bump'); void sb.offsetWidth; sb.classList.add('bump');
    if (p) { const e = el('div', 'pop' + (cls ? ' ' + cls : ''), '+' + fmt(n)); labelsEl.appendChild(e); this.pops.push({ e, p, b, t: 1.2 }); } };
  Game.prototype.carScored = function (c, b) { if (!G || G !== this) return; DIR.combo++; this.add(this.carVal || 10, b, [c.dir > 0 ? b.edges()[1] : b.edges()[0], TOP + 3, c.dir > 0 ? 1.7 : -1.7], DIR.shot === 'chase' ? 'huge' : '');
    if (this.mode !== 'demo') SAVE.st.cars++; SFX.car(); SFX.coin(); buzz('tick'); DIR.shake = Math.min(1, DIR.shake + 0.35); flash = Math.max(flash, 0.12);
    if (SAVE.st.cars % 25 === 0) checkAch(); };
  Game.prototype.fail = function (skipped) {
    const z = this.z, b = this.active(); this.phase = 'cars'; this.wait = 3;
    const best = z.ans.slice().sort((a, c) => (E.P[c].fam - E.P[a].fam))[0]; const p = E.P[best];
    b.reveal(this.hidden, z.type === 'R' ? p.l : p.f); b.pillars[this.hidden].miss = true; b.pillars[this.hidden].hint = null;
    toast(`<div>Skipped — <b>${z.ans.length}</b> possible answer${z.ans.length > 1 ? 's' : ''}, e.g. <b>${esc(E.name(best))}</b></div>`, 2600);
    SFX.miss(); buzz('bad'); SAVE.st.rounds++;
    this.log.push({ r: this.round, ok: false, name: E.name(best), given: E.name(z.g), p: this.turn });
    if (this.mode === 'classic' || this.mode === 'endless') { this.lives--; this.levelLost = true; this.updHud(); if (this.lives <= 0) { this.wait = 2.4; this.over = true; } }
    $('#btnSkip').textContent = 'Next ▶'; $('#btnHint').disabled = true; $('#inp').value = '';
    if (this.opts.online) online.pushState();
  };
  Game.prototype.roundCard = function () {
    if (this.over) { this.phase = 'done'; return this.finish(); }
    if (this.mode === 'classic' && this.round % 5 === 0) { this.phase = 'done'; return this.levelDone(); }
    persist();
  };
  Game.prototype.skipOrNext = function () {
    if (this.phase === 'answer') { if (this.mode === 'tutorial' || this.mode === 'demo') return; this.fail(true); }
    else if (this.phase === 'bonus') this.endBonus();
    else if (this.phase === 'cars') { this.wait = 0; }
  };
  Game.prototype.hint = function () {
    if (this.phase !== 'answer' || this.hinted) return; this.hinted = true;
    const z = this.z; const best = z.ans.slice().sort((a, c) => (E.P[c].fam - E.P[a].fam))[0]; const t = z.type === 'R' ? E.P[best].l : E.P[best].f;
    this.active().pillars[this.hidden].hint = t[0] + t.slice(1).replace(/[A-Za-z]/g, '_');
    toast(`Hint shown on the pillar · this round scores ×0.5`, 1500);
  };
  Game.prototype.levelDone = function () {
    const perfect = !this.levelLost; if (perfect) unlock('perfect'); const bonus = 250 * this.level + (perfect ? 500 : 0);
    this.add(bonus); persist(); const nextEnv = ENVS[SAVE.set.city === 'tour' ? ENV_ORDER[this.level % ENV_ORDER.length] : 'melbourne'];
    show(`<div class="spacer"></div><div class="sub">Level ${this.level} cleared</div><div class="big">${fmt(this.score)}</div>
      <div class="stats"><div><b>+${fmt(bonus)}</b><span>Level bonus</span></div><div><b>${'♥'.repeat(this.lives)}</b><span>Lives</span></div><div><b>${perfect ? 'YES' : 'no'}</b><span>Perfect</span></div></div>
      ${this.rarest()}<div class="spacer"></div><button class="btn" id="nx">Level ${this.level + 1} · ${esc(nextEnv.name)} ▶</button><div style="height:8px"></div><button class="btn alt" id="qt">Bank & quit</button>`, 'dim');
    on('#nx', () => { this.level++; this.levelLost = false; hideScreen(); this.phase = 'idle'; this.next(); $('#inp').focus({ preventScroll: true }); });
    on('#qt', () => this.finish());
  };
  Game.prototype.rarest = function () { const order = ['legend', 'hof', 'ultra', 'epic', 'rare', 'uncommon', 'common']; const ok = this.log.filter(l => l.ok);
    if (!ok.length) return ''; ok.sort((a, b) => order.indexOf(a.rar) - order.indexOf(b.rar)); const r = E.RARITY.find(x => x.id === ok[0].rar);
    return `<div class="card" style="text-align:center"><div class="sub" style="margin-bottom:4px">Best find</div><b style="color:${r.color}">${r.name}</b> — ${esc(ok[0].name)}</div>`; };
  Game.prototype.finish = function () {
    this.phase = 'done'; const mode = this.mode; SAVE.st.games++;
    if (mode === 'tutorial') { SAVE.tut = true; unlock('tutor'); }
    let extra = '';
    if (mode === 'daily') { const d = SAVE.daily; const t = today();
      const grid = this.log.map(l => l.ok ? ({ common: '🟩', uncommon: '🟢', rare: '🟦', epic: '🟪', ultra: '🟥', hof: '⬜', legend: '🟨' }[l.rar] || '🟩') + (l.alts ? '+' + l.alts : '') : '⬛').join(' ');
      if (d.date !== t) { d.streak = d.last && dayDiff(d.last, t) === 1 ? d.streak + 1 : 1; d.last = t; d.date = t; d.score = this.score; d.done = true; d.grid = grid; }
      if (d.streak >= 3) unlock('streak3'); if (d.streak >= 7) unlock('streak7');
      if (this.log[4] && this.log[4].ok) { unlock('gf'); if (!SAVE.owned.themes.includes('gf')) SAVE.owned.themes.push('gf'); me.burst(0, TOP + 18, 0, [1, 0.8, 0.2]); me.burst(-12, TOP + 22, -4, [0.3, 0.7, 1]); me.burst(12, TOP + 20, 4, [1, 0.3, 0.4]); SFX.crowd(); }
      extra = `<div class="card" style="text-align:center"><div class="sub">Daily 5 · Streak ${d.streak}🔥</div><div style="font-size:24px;margin-top:6px">${grid}</div></div>`; }
    if (mode === 'endless') { if (this.round >= 10) unlock('endless10'); if (this.round >= 25) unlock('endless25'); SAVE.st.bestEndless = Math.max(SAVE.st.bestEndless, this.score); }
    if (mode === 'classic') SAVE.st.bestClassic = Math.max(SAVE.st.bestClassic, this.score);
    if (mode === 'daily') SAVE.st.bestDaily = Math.max(SAVE.st.bestDaily, this.score);
    if (['classic', 'endless', 'daily'].includes(mode)) { const bd = SAVE.boards[mode]; bd.push({ s: this.score, d: today(), n: SAVE.nick, r: this.round }); bd.sort((a, b) => b.s - a.s); SAVE.boards[mode] = bd.slice(0, 10); cloud.submit(mode, this.score); }
    checkAch(); persist();
    if (mode === 'local') return this.duelEnd(this.score, this.p2.score, 'Player 1', 'Player 2');
    if (mode === 'online') return online.finish(this);
    const solved = this.log.filter(l => l.ok).length; const links = this.log.reduce((a, l) => a + (l.alts || 0), 0);
    const title = mode === 'tutorial' ? 'Tutorial complete' : mode === 'demo' ? 'Demo finished' : this.lives <= 0 ? 'Full time' : 'Final siren';
    show(`<div class="spacer"></div><div class="sub">${esc(MODES[mode])} · ${title}</div><div class="big">${fmt(this.score)}</div>
      <div class="stats"><div><b>${solved}/${this.log.length}</b><span>Bridges</span></div><div><b>${links}</b><span>Bonus answers</span></div><div><b>${mode === 'classic' ? 'L' + this.level : this.round}</b><span>${mode === 'classic' ? 'Level' : 'Rounds'}</span></div></div>
      ${extra}${this.rarest()}<div class="spacer"></div>
      ${mode === 'daily' ? '<button class="btn alt" id="share">Copy result</button><div style="height:8px"></div>' : ''}
      ${mode === 'tutorial' || mode === 'demo' || mode === 'daily' ? '<button class="btn" id="again">Play Classic ▶</button>' : '<button class="btn" id="again">Play again</button>'}
      <div style="height:8px"></div><button class="btn alt" id="home">Home</button>`, 'dim');
    on('#again', () => { const m = (mode === 'tutorial' || mode === 'demo' || mode === 'daily') ? 'classic' : mode; startGame(m); });
    on('#home', home);
    on('#share', () => { const txt = `Footy Bridge Daily 5 · ${today()}\n${SAVE.daily.grid}\n${fmt(this.score)} pts · streak ${SAVE.daily.streak}`; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied to clipboard'), () => toast(esc(txt).replace(/\n/g, '<br>'), 4000)); });
  };
  Game.prototype.duelEnd = function (a, b, na, nb) {
    const win = a === b ? 'Draw!' : (a > b ? na : nb) + ' wins'; if (a !== b) unlock('duel');
    show(`<div class="spacer"></div><div class="sub">Battle result</div><div class="big" style="font-size:40px">${esc(win)}</div>
      <div class="stats" style="grid-template-columns:1fr 1fr"><div><b>${fmt(a)}</b><span>${esc(na)}</span></div><div><b>${fmt(b)}</b><span>${esc(nb)}</span></div></div>
      <div class="spacer"></div><button class="btn" id="again">Rematch</button><div style="height:8px"></div><button class="btn alt" id="home">Home</button>`, 'dim');
    on('#again', () => this.mode === 'online' ? online.lobby() : startGame('local')); on('#home', home);
  };

  // ---------- tutorial / demo ----------
  const findZ = (type, f, l) => E.puzzles.find(z => z.type === type && E.P[z.g].f === f && E.P[z.g].l === l);
  const TUT = [
    { z: () => findZ('R', 'Ricky', 'Dyson'), ans: 'Heppell', say: 'Two pillars hold a real player: <b>Ricky Dyson</b>. Finish the bridge with a player whose <b>first name is Dyson</b>.', after: '<b>Dyson Heppell</b> builds the road and the cars roll! The clock counts up — answer faster for more cars. <b>Dyson Sharp</b> also works, and rarer answers score more (Epic ×3).' },
    { z: () => findZ('L', 'Jack', 'Riewoldt'), ans: 'Kieren', say: 'Now the missing pillar is on the <b>left</b>: find a player whose <b>surname is Jack</b> to lead into <b>Jack Riewoldt</b>.', after: '<b>Kieren Jack</b> — chain complete: Kieren · Jack · Riewoldt.' },
    { z: () => findZ('R', 'Zac', 'Bailey'), ans: 'Scott', bonus: 'Smith', say: 'Finish <b>Zac Bailey ___</b> (hint: a player called Bailey ___ ). The 🎯 number shows how many answers exist.', after: 'Solved with <b>Bailey Scott</b>! Now the <b>bonus</b>: name <b>other</b> players who also fit — <b>Bailey Smith</b>, <b>Bailey Banfield</b>… Each one scores and sends 3 more cars.', afterLink: '<b>Bailey Smith</b> — another answer! Find them all for a Clean Sweep bonus. You are ready!' }
  ];
  let capt = null;
  function caption(html, title) { if (!capt) { capt = el('div', 'capt'); stage.appendChild(capt); } capt.innerHTML = `<small>${esc(title || 'How to play')}</small>${html}`; capt.style.display = ''; }
  function hideCaption() { if (capt) capt.style.display = 'none'; }
  function typeInto(text, cb, delay) { const inp = $('#inp'); inp.value = ''; let i = 0; const go = () => { if (!G || G.mode !== 'demo') return; if (i < text.length) { inp.value += text[i++]; SFX.tick(); setTimeout(go, 130); } else setTimeout(cb, 450); }; setTimeout(go, delay || 1400); }
  function tutStep(g) { const s = TUT[g.round - 1]; caption(s.say, `Step ${g.round} of 3`); g.tutHold = g.mode === 'tutorial';
    if (g.mode === 'tutorial') $('#inp').placeholder = 'Type: ' + s.ans; if (g.mode === 'demo') typeInto(s.ans, () => g.submit(s.ans), 2600); }
  function tutAfter(g) { const s = TUT[g.round - 1]; caption(s.after, `Step ${g.round} of 3`);
    if (s.bonus) { g.autoEnd = null; if (g.mode === 'tutorial') $('#inp').placeholder = 'Bonus: ' + s.bonus; if (g.mode === 'demo') typeInto(s.bonus, () => g.submit(s.bonus), 3600); }
    else g.autoEnd = 4.5; }
  function tutAfterLink(g) { const s = TUT[g.round - 1]; if (s.afterLink) caption(s.afterLink, 'Nice!'); g.autoEnd = 4; }

  // ---------- screens ----------
  function startGame(mode, opts) {
    hideCaption(); if (G) G.dead = true; me.cars.forEach(c => c.scoring = false);
    if (mode !== 'local' && mode !== 'online') { opp = null; document.body.classList.remove('split'); }
    G = new Game(mode, opts); applyLook(); G.start();
    setTimeout(() => { if (mode !== 'demo') $('#inp').focus({ preventScroll: true }); }, 60);
  }
  function endGameView() { musicLevel(0.45); if (G) G.dead = true; G = null; hideCaption(); cut('bridge'); $('#legend').classList.remove('on'); document.body.classList.remove('game', 'split'); opp = null; applyLook();
    const toks = [{ text: 'Footy' }, { text: 'Bridge' }, { text: 'AFL' }]; me.setup(toks, [true, true]); me.pillars.forEach(p => p.hidden = false); me.ambient = true; me.spans.forEach(s => s.label = ''); $('#inp').blur(); fitViewport(); }
  function home() {
    endGameView(); const d = SAVE.daily; const doneToday = d.date === today();
    const s = show(`<div class="top"><span class="pill">${guernseySVG(SAVE.eq.guernsey, 22)} ${esc(SAVE.nick)}</span><div class="spacer"></div>${points()}</div>
      <div class="logo"><h1>Footy<br>Bridge</h1><p>The AFL name-chain game</p>
      <div class="pack"><span class="on">AFL · ${fmt(E.count)} players</span><span>All Sports · soon</span><span>Celebrities · soon</span></div></div>
      <div class="spacer"></div>
      <button class="btn" id="play">▶ Play Classic <small>5 rounds a level</small></button>
      <div style="height:8px"></div>
      <div class="grid">
        <button class="tile" id="daily"><span class="ic">📅</span><b>Daily 5</b><span>${doneToday ? 'Done · ' + fmt(d.score) + ' · ' + d.streak + '🔥' : '5 puzzles · easy → hard'}</span></button>
        <button class="tile" id="endless"><span class="ic">♾️</span><b>Endless</b><span>Best ${fmt(SAVE.st.bestEndless)}</span></button>
        <button class="tile" id="battle"><span class="ic">⚔️</span><b>2-Player Battle</b><span>Room code · split screen</span></button>
        <button class="tile" id="how"><span class="ic">🎓</span><b>How to Play</b><span>Tutorial & demo</span></button>
      </div><div style="height:8px"></div>
      <div class="row">
        <button class="iconbtn" style="flex:1;width:auto" id="shop">🛍️</button><button class="iconbtn" style="flex:1;width:auto" id="ach">🏆</button>
        <button class="iconbtn" style="flex:1;width:auto" id="lb">📊</button><button class="iconbtn" style="flex:1;width:auto" id="dbs">🔎</button>
        <button class="iconbtn" style="flex:1;width:auto" id="prof">👤</button><button class="iconbtn" style="flex:1;width:auto" id="set">⚙️</button>
      </div>`);
    on('#play', () => SAVE.tut ? startGame('classic') : howTo(true));
    on('#daily', () => doneToday ? dailyDone() : startGame('daily', { seed: E.hashStr('fb-daily-' + today()) }));
    on('#endless', () => startGame('endless')); on('#battle', battle); on('#how', () => howTo(false));
    on('#shop', () => shop('guernseys')); on('#ach', achievements); on('#lb', () => boards('classic')); on('#dbs', dbSearch); on('#prof', profile); on('#set', settings);
  }
  function back(fn) { on('[data-back]', fn || home); }
  const topbar = (title) => `<div class="top"><button class="iconbtn" data-back>←</button><h2>${esc(title)}</h2>${points()}</div>`;
  function dailyDone() { const d = SAVE.daily; const ms = new Date(new Date().setHours(24, 0, 0, 0)) - Date.now();
    show(`${topbar('Daily 5')}<div class="spacer"></div><div class="sub">Today's score</div><div class="big">${fmt(d.score)}</div><div class="card" style="text-align:center;font-size:24px">${d.grid || ''}</div>
      <div class="sub" style="margin-top:12px">Streak ${d.streak}🔥 · next in ${Math.floor(ms / 36e5)}h ${Math.floor(ms / 6e4) % 60}m</div><div class="spacer"></div>
      <button class="btn alt" id="lb">Daily leaderboard</button>`, 'dim'); back(); on('#lb', () => boards('daily')); }
  function howTo(thenPlay) {
    show(`${topbar('How to Play')}<div class="list">
      <div class="card"><h3>🌉 Build the bridge</h3><p>Two pillars hold a real AFL/VFL player, e.g. <b>Ricky · Dyson</b>. Fill the third pillar so the next road is also a real player: <b>Dyson Heppell</b>. Sometimes the gap is on the left: <b>___ · Jack · Riewoldt</b> → <b>Kieren</b>.</p></div>
      <div class="card"><h3>⏱️ No time-outs — speed = cars</h3><p>The clock counts up and you can't run out of time. 13 cars are waiting; one gives up every 2.5 seconds (never fewer than 3), and answers under 3 seconds earn bonus cars. Each car scores 10 × rarity: Common ×1, Uncommon ×1.5, Rare ×2, Epic ×3, Ultra Rare ×4, <b>Hall of Fame ×5</b>, <b>LEGEND ×6</b>. +100 for every bridge.</p></div>
      <div class="card"><h3>🃏 Legends</h3><p>Answer with an Australian Football Hall of Fame member and their trading card pops up — Legends like <b>Leigh Matthews</b>, <b>Dick Reynolds</b> or <b>Roy Cazaly</b> score the most of all.</p></div>
      <div class="card"><h3>🎯 Bonus answers</h3><p>The 🎯 counter shows how many players fit the gap. Solve it, then you get a <b>10 second countdown</b> to name another — every correct bonus answer resets it to 10 so you get another shot. Keep naming the others: <b>Zac Bailey</b> → Scott, then <b>Smith</b>, <b>Banfield</b>, <b>Williams</b>… Each extra answer scores 50 × rarity and sends 3 more cars; find them all for a <b>Clean Sweep</b> bonus. Hit Next (or GO on an empty box) when you're done.</p></div>
      <div class="card"><h3>🧠 Close enough counts</h3><p>Like Krillion, it knows every possible answer. Misspellings (“Hepell”), spelling variants (“Kieran”), the full name (“Eddie Betts”) or the whole chain (“Robert Eddy Betts”) all count.</p></div>
      <div class="card"><h3>🏉 Modes</h3><p><b>Classic</b>: levels of 5 rounds over the Yarra at night (switch on Tour in Settings for a new city each level), 3 lives (skipping costs one). <b>Daily 5</b>: five random puzzles that get harder each round, the same for everyone today. <b>Endless</b>: survive as long as you can. <b>Battle</b>: 2 players, split screen.</p></div>
      <div class="card"><h3>✅ The database</h3><p>${fmt(E.count)} players: every VFL/AFL player who played from 1970 on, plus pre-1970 Hall of Famers and Legends, from AFL Tables and the Australian Football Hall of Fame. Charles Brownlow is in too.</p></div>
      </div><div style="height:10px"></div><div class="row"><button class="btn alt" id="demo">▶ Watch demo</button><button class="btn" id="tut">Try tutorial</button></div>
      ${thenPlay ? '<div style="height:8px"></div><button class="btn alt" id="skip">Skip to Classic</button>' : ''}`, 'dim');
    back(); on('#demo', () => startGame('demo')); on('#tut', () => startGame('tutorial')); on('#skip', () => { SAVE.tut = true; persist(); startGame('classic'); });
  }
  function shop(tab) {
    const tabs = { guernseys: 'Guernseys', skins: 'Bridges', themes: 'Skies', posts: 'Shaders' };
    const key = { guernseys: 'guernsey', skins: 'skin', themes: 'theme', posts: 'post' }[tab];
    const items = SHOP[tab].map(it => { const own = it.price === 0 || SAVE.owned[tab].includes(it.id); const eq = SAVE.eq[key] === it.id;
      let sw = '';
      if (tab === 'guernseys') sw = guernseySVG(it.id, 54);
      else if (tab === 'skins') { const k = SKINS[it.id]; sw = `<div style="width:100%;height:100%;background:linear-gradient(180deg,${k.rail} 0 14%,#222 14% 30%,${k.deckSide} 30% 42%,transparent 42%),linear-gradient(90deg,transparent 40%,${k.pillar} 40% 60%,transparent 60%),linear-gradient(180deg,#6aa9d8,#1f5c7a)"></div>`; }
      else if (tab === 'themes' && it.id === 'auto') sw = `<div style="width:100%;height:100%;display:grid;place-items:center;font-size:26px;background:linear-gradient(135deg,#2f6fd6,#ff9a52 50%,#3b4450)">🏙️</div>`;
      else if (tab === 'themes') { const t = THEMES[it.id]; sw = `<div style="width:100%;height:100%;background:linear-gradient(180deg,${t.skyTop},${t.skyHor} 62%,${t.shallow} 62%,${t.deep})"></div>`; }
      else sw = `<div style="width:100%;height:100%;display:grid;place-items:center;font-size:26px;background:#1b2238">${({ standard: '🎥', cinematic: '🎬', noir: '🕵️', retro: '📺', pixel: '👾', neon: '🌈' })[it.id]}</div>`;
      return `<button class="item ${eq ? 'eq' : ''}" data-id="${it.id}"><div class="sw">${sw}</div><b>${esc(it.name)}</b><small class="${own ? 'own' : ''}">${eq ? 'EQUIPPED' : own ? 'OWNED' : it.price < 0 ? '🏆 Win a GF' : '● ' + fmt(it.price)}</small></button>`; }).join('');
    show(`${topbar('Shop')}<div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>
      <div class="list"><div class="shopgrid">${items}</div>
      <div class="res" style="text-align:center;margin-top:6px">${tab === 'guernseys' ? 'Your guernsey colours the cars on your bridge and your profile.' : tab === 'posts' ? 'Shaders change the whole look of the 3D view.' : 'Tap to preview behind this menu.'}</div></div>`, 'dim');
    back(); on('[data-tab]', e => shop(e.currentTarget.dataset.tab));
    on('.item', e => { const id = e.currentTarget.dataset.id; const it = SHOP[tab].find(x => x.id === id); const own = it.price === 0 || SAVE.owned[tab].includes(id);
      if (own) { SAVE.eq[key] = (tab === 'guernseys' && SAVE.eq[key] === id) ? null : id; persist(); applyLook(); return shop(tab); }
      if (it.price < 0) return toast('Unlock by solving the hardest Daily 5 puzzle');
      if (SAVE.points < it.price) { buzz('bad'); return toast(`Need ${fmt(it.price - SAVE.points)} more points`); }
      SAVE.points -= it.price; SAVE.owned[tab].push(id); SAVE.eq[key] = id; unlock('shop'); checkAch(); persist(); applyLook(); SFX.coin(); buzz('ok'); toast(`Unlocked <b>${esc(it.name)}</b>`); shop(tab); });
  }
  function achievements() {
    const n = ACH.filter(a => SAVE.ach[a[0]]).length;
    show(`${topbar('Achievements')}<div class="sub" style="margin-bottom:10px">${n} / ${ACH.length} unlocked</div><div class="list">${ACH.map(a => `<div class="card ach ${SAVE.ach[a[0]] ? '' : 'lock'}"><div class="i">${a[1]}</div><div><b>${esc(a[2])}</b><span>${esc(a[3])}</span></div></div>`).join('')}</div>`, 'dim'); back();
  }
  function boards(tab) {
    const names = { classic: 'Classic', endless: 'Endless', daily: 'Daily 5' };
    show(`${topbar('Leaderboards')}<div class="tabs">${Object.entries(names).map(([k, v]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>
      <div class="list" id="lbl"><div class="sub" style="text-align:left;margin:4px 2px">On this device</div>${(SAVE.boards[tab] || []).map((r, i) => `<div class="card lb"><span class="n">${i + 1}</span><span class="nm">${esc(r.n)} <span class="res">${esc(r.d)}</span></span><span class="sc">${fmt(r.s)}</span></div>`).join('') || '<div class="card res">No scores yet — go play!</div>'}
      <div class="sub" style="text-align:left;margin:10px 2px 0">Global</div><div id="glob" class="card res">${cloud.ready ? 'Loading…' : 'Global leaderboards and accounts work in the Claude app version, signed in with your Claude account.'}</div></div>`, 'dim');
    back(); on('[data-tab]', e => boards(e.currentTarget.dataset.tab));
    if (cloud.ready) cloud.top(tab).then(rows => { const g = $('#glob'); if (!g) return; if (!rows || !rows.length) { g.textContent = 'No global scores yet — be the first.'; return; }
      g.className = ''; g.innerHTML = ''; rows.forEach((r, i) => { const c = el('div', 'card lb' + (r.me ? ' me' : '')); c.appendChild(el('span', 'n', String(i + 1))); c.appendChild(el('span', 'nm', r.name)); c.appendChild(el('span', 'sc', fmt(r.score))); g.appendChild(c); }); })
      .catch(() => { const g = $('#glob'); if (g) g.textContent = 'Could not load global scores right now.'; });
  }
  function dbSearch() {
    show(`${topbar('Player Database')}<div class="res" style="margin-bottom:8px">${fmt(E.count)} players: all VFL/AFL players from 1970 on (AFL Tables) + ${fmt(new Set(E.P.filter(p => p.hof && p.y1 < 1970).map(p => p.card)).size)} pre-1970 Hall of Famers. 🃏 = Hall of Fame, ⭐ = Legend. Tap a card player to see it.</div>
      <input class="txtin" id="q" placeholder="Search a name…" autocomplete="off" autocorrect="off" spellcheck="false"><div style="height:8px"></div><div class="list" id="hits"></div>`, 'dim');
    back(); const q = $('#q'), hits = $('#hits'); let t;
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { unlock('scholar'); hits.innerHTML = ''; const r = E.search(q.value, 80);
      if (!r.length && q.value.length > 1) hits.appendChild(el('div', 'card res', 'No players found.'));
      r.forEach(i => { const p = E.P[i]; const d = el('div', 'card dbhit'); d.appendChild(el('b', '', (p.hof === 2 ? '⭐ ' : p.hof ? '🃏 ' : '') + E.name(i)));
        const links = (E.byFirst.get(p.nl) || []).length + (E.byLast.get(p.nf) || []).length;
        d.appendChild(el('span', '', (p.y0 ? (p.y0 === p.y1 ? p.y0 : p.y0 + '–' + p.y1) : '') + (p.n > 1 ? ' · ' + p.n + ' players' : '') + (links ? ' · ' + links + ' links' : '')));
        if (E.card(i)) d.addEventListener('click', () => { $('#q').blur(); legendCard(E.card(i), i); }); hits.appendChild(d); }); }, 160); });
    setTimeout(() => q.focus(), 100);
  }
  function profile() {
    const s = SAVE.st; const n = ACH.filter(a => SAVE.ach[a[0]]).length;
    show(`${topbar('Profile')}<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${guernseySVG(SAVE.eq.guernsey, 72)}<div style="flex:1"><input class="txtin" id="nick" maxlength="16" value="${esc(SAVE.nick)}"><div class="res" style="margin-top:6px">${cloud.ready ? 'Signed in with your Claude account · progress syncs' : 'Local profile on this device'}</div></div></div>
      <div class="stats"><div><b>${fmt(SAVE.earned)}</b><span>Career pts</span></div><div><b>${fmt(s.bridges)}</b><span>Bridges</span></div><div><b>${fmt(s.cars)}</b><span>Cars</span></div>
      <div><b>${fmt(s.links)}</b><span>Bonus answers</span></div><div><b>${fmt(s.legendCards || 0)}</b><span>Legend cards</span></div><div><b>${n}/${ACH.length}</b><span>Trophies</span></div>
      <div><b>${fmt(s.bestClassic)}</b><span>Best Classic</span></div><div><b>${fmt(s.bestEndless)}</b><span>Best Endless</span></div><div><b>${SAVE.daily.streak || 0}🔥</b><span>Daily streak</span></div></div>
      <div class="spacer"></div><button class="btn alt" id="gs">Change guernsey</button>`, 'dim');
    back(() => { SAVE.nick = ($('#nick').value || 'Player').trim().slice(0, 16) || 'Player'; persist(); home(); });
    on('#gs', () => { SAVE.nick = ($('#nick').value || 'Player').trim().slice(0, 16) || 'Player'; persist(); shop('guernseys'); });
  }
  function settings() {
    const st = SAVE.set; const tg = (k, label, sub) => `<div class="card set"><div><b>${label}</b><span>${sub}</span></div><button class="tog ${st[k] ? 'on' : ''}" data-k="${k}"></button></div>`;
    show(`${topbar('Settings')}<div class="list">${tg('music', 'Music', 'Soft lounge background music')}${tg('sound', 'Sound', 'Game sounds and crowd')}${tg('haptics', 'Haptics', 'Vibration on taps and answers')}
      <div class="card set"><div><b>Graphics</b><span>Lower if your phone gets warm</span></div><div class="seg">${['auto', 'low', 'med', 'high'].map(q => `<button data-q="${q}" class="${st.quality === q ? 'on' : ''}">${q}</button>`).join('')}</div></div>
      <div class="card set"><div><b>Your own track</b><span>${MUS.custom ? 'Playing: ' + esc(MUS.customName || 'your track') : 'Play a song file from your device instead of the built-in soundtrack. It stays on this device.'}</span></div>
        <div class="row" style="flex:0 0 auto">${MUS.custom ? '<button class="abtn ghost" id="trackClear">Remove</button>' : ''}<label class="abtn ghost" style="display:grid;place-items:center">Choose…<input type="file" id="trackFile" accept="audio/*" style="display:none"></label></div></div>
      <div class="card set"><div><b>City</b><span>Stay in Melbourne at night, or tour a new city each level</span></div><div class="seg">${[['melbourne', 'Melbourne'], ['tour', 'Tour']].map(([q, n]) => `<button data-city="${q}" class="${(st.city || 'melbourne') === q ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="card set"><div><b>Keyboard fit</b><span>How much room to leave for your keyboard when it can't be measured</span></div><div class="seg">${['auto', 'small', 'large', 'off'].map(q => `<button data-kb="${q}" class="${(st.kbfit || 'auto') === q ? 'on' : ''}">${q}</button>`).join('')}</div></div>
      <div class="card"><h3>Data</h3><p>${fmt(E.count)} players (VFL/AFL 1970–2026 from the AFL Tables player index, cross-checked against Wikipedia debut lists and club player lists, plus listed players who never played from the 1981–2026 drafts, plus ${fmt(new Set(E.P.filter(p => p.hof && p.y1 < 1970).map(p => p.card)).size)} pre-1970 Hall of Famers), embedded so the game works offline. ${fmt(E.puzzles.length)} bridge puzzles with ${fmt(E.puzzles.reduce((a, z) => a + z.ans.length, 0))} accepted answers.</p></div>
      <div class="card set"><div><b>Reset progress</b><span>Clears points, unlocks and stats</span></div><button class="abtn ghost" id="reset">Reset</button></div></div>`, 'dim');
    back(); on('.tog', e => { const k = e.currentTarget.dataset.k; st[k] = !st[k]; persist(); if (k === 'music') { if (st.music) musicOn(); else MUS.stop(); } settings(); });
    const fi = $('#trackFile'); if (fi) fi.addEventListener('change', async () => { const f = fi.files && fi.files[0]; if (!f) return; await MUS.setCustom(f); st.music = true; persist(); musicOn(); toast(`Now playing <b>${esc(f.name)}</b>`); settings(); });
    on('#trackClear', async () => { await MUS.clearCustom(); musicOn(); toast('Back to the lounge music'); settings(); });
    on('[data-q]', e => { st.quality = e.currentTarget.dataset.q; persist(); resize(); settings(); });
    on('[data-city]', e => { st.city = e.currentTarget.dataset.city; persist(); applyLook(); settings(); });
    on('[data-kb]', e => { st.kbfit = e.currentTarget.dataset.kb; persist(); settings(); });
    on('#reset', () => { if (!confirmTwice()) return; SAVE = DEF(); persist(); applyLook(); home(); });
  }
  let resetArm = 0; function confirmTwice() { if (Date.now() - resetArm < 3000) return true; resetArm = Date.now(); toast('Tap Reset again to confirm'); return false; }

  // ---------- 2-player ----------
  function battle() {
    show(`${topbar('2-Player Battle')}<div class="spacer"></div>
      <div class="card"><h3>📱 Pass & Play (this phone)</h3><p>Split screen: Player 1 on the bottom bridge, Player 2 on top. Same 5 puzzles, take turns.</p><div style="height:10px"></div><button class="btn" id="local">Start Pass & Play</button></div>
      <div style="height:10px"></div>
      <div class="card"><h3>🌐 Online with a room code</h3><p>${online.ok ? 'Create a 4-letter code and send it to a mate. You both race the same 5 bridges live, with their bridge shown above yours.' : 'Online rooms run in the Claude app version of Footy Bridge (it needs the live room service). Use Pass & Play here.'}</p><div style="height:10px"></div>
      <div class="row"><button class="btn ${online.ok ? '' : 'alt'}" id="host" ${online.ok ? '' : 'disabled'}>Create room</button><button class="btn alt" id="join" ${online.ok ? '' : 'disabled'}>Join</button></div></div>
      <div class="spacer"></div>`, 'dim');
    back(); on('#local', () => { opp = new window.FBScene.Bridge(2000); document.body.classList.add('split'); startGame('local', {}); opp.ambient = true; opp.onScore = c => G && G.carScored(c, opp); $('#oppL').textContent = 'P2 0'; $('#oppR').textContent = ''; $('#youTag').textContent = 'P1 0'; });
    on('#host', () => online.host()); on('#join', () => online.joinUI());
  }
  // Online (Claude app room capability). Presence carries absolute state; nothing persists.
  const online = {
    ok: false, room: null, sub: null, code: null, peers: {}, host: null, me: Math.random().toString(36).slice(2, 10),
    async init() { try { if (!window.claude || !window.claude.use) return; const r = await window.claude.use('room'); if (r) { this.room = r; this.ok = true; } } catch (e) { } },
    async open(code, isHost) {
      try { if (this.sub && this.sub.leave) this.sub.leave(); } catch (e) { }
      this.code = code; this.isHost = isHost; this.peers = {}; this.started = false;
      this.sub = this.room.join ? await this.room.join('fb-' + code) : this.room;
      this.sub.onPeers(list => { const arr = Array.isArray(list) ? list : Object.values(list || {}); this.peers = {};
        arr.forEach(p => { const st = p && (p.state || p.presence || p.data || p); if (!st || st.app !== 'fb' || st.id === this.me || st.code !== this.code) return; this.peers[st.id] = st; }); this.onPeers(); });
      this.pushState();
    },
    state() { const g = G && G.mode === 'online' ? G : null; return { app: 'fb', id: this.me, nick: SAVE.nick, code: this.code, host: this.isHost, seed: this.seed, startAt: this.startAt,
      round: g ? g.round : 0, score: g ? g.score : 0, phase: g ? g.phase : 'lobby', done: g ? g.phase === 'done' : false,
      toks: g ? me.pillars.map(p => p.hidden ? '?' : p.text) : [], built: g ? me.spans.map(s => s.target >= 1) : [], guern: SAVE.eq.guernsey }; },
    pushState() { if (!this.sub) return; try { this.sub.presence(this.state()); } catch (e) { } },
    other() { return Object.values(this.peers)[0] || null; },
    host() { const A = 'BCDFGHJKLMNPQRSTVWXZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; this.seed = (Math.random() * 1e9) | 0; this.startAt = 0; this.open(c, true); this.lobby(); },
    joinUI() { show(`${topbar('Join a room')}<div class="spacer"></div><input class="txtin" id="code" maxlength="4" placeholder="CODE" style="text-align:center;letter-spacing:.3em;text-transform:uppercase" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false"><div style="height:10px"></div><button class="btn" id="go">Join</button><div class="spacer"></div>`, 'dim');
      back(battle); setTimeout(() => $('#code').focus(), 80);
      on('#go', () => { const c = ($('#code').value || '').toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) return toast('Codes are 4 letters'); this.seed = null; this.startAt = 0; this.open(c, false); this.lobby(); }); },
    lobby() { if (G && G.mode === 'online') endGameView();
      show(`${topbar('Battle room')}<div class="spacer"></div><div class="sub">Room code</div><div class="code">${esc(this.code)}</div>
        <div class="res" style="text-align:center">Send this code to your opponent. They open Footy Bridge in the Claude app → 2-Player Battle → Join.<br><claude-share></claude-share></div>
        <div style="height:16px"></div><div class="card wait" id="ow">Waiting for an opponent…</div><div class="spacer"></div>
        ${this.isHost ? '<button class="btn" id="start" disabled>Start battle</button>' : '<div class="sub">The host starts the battle</div>'}`, 'dim');
      back(() => { try { this.sub && this.sub.leave && this.sub.leave(); } catch (e) { } this.sub = null; battle(); });
      on('#start', () => { this.startAt = Date.now() + 3500; this.pushState(); this.countdown(); }); this.onPeers(); },
    onPeers() { const o = this.other(); const w = $('#ow'); if (w) { w.textContent = o ? `${o.nick || 'Opponent'} is here ✔` : 'Waiting for an opponent…'; const s = $('#start'); if (s) s.disabled = !o; }
      if (o && !this.isHost && o.host && o.seed && o.startAt && !this.started) { this.seed = o.seed; this.startAt = o.startAt; this.countdown(); }
      if (G && G.mode === 'online' && opp && o) { // mirror their bridge on top
        if (o.toks && o.toks.length && (opp._sig !== o.toks.join('|') + o.built.join())) { const sig = o.toks.join('|') + o.built.join(); const prev = opp.pillars.length;
          opp.setup(o.toks.map(t => ({ text: t, hidden: t === '?' })), o.built); if (prev) opp.pillars.forEach(p => p.rise = 1); opp._sig = sig; }
        $('#oppL').textContent = `${o.nick || 'Opponent'} ${fmt(o.score || 0)}`; $('#oppR').textContent = o.done ? 'Finished' : `R${o.round || 0}`;
        if (G.phase === 'done' && o.done) this.finish(G); }
    },
    countdown() { if (this.started) return; this.started = true; const s = show(`<div class="spacer"></div><div class="big" id="cd">3</div><div class="spacer"></div>`, 'dim');
      const tick = () => { const left = Math.ceil((this.startAt - Date.now()) / 1000); const c = $('#cd'); if (left <= 0) { opp = new window.FBScene.Bridge(2000); opp.ambient = true; document.body.classList.add('split'); startGame('online', { seed: this.seed, online: true }); return; }
        if (c) c.textContent = left; buzz('tick'); setTimeout(tick, 250); }; tick(); },
    finish(g) { const o = this.other(); this.pushState();
      if (!o || !o.done) { show(`<div class="spacer"></div><div class="sub">Your score</div><div class="big">${fmt(g.score)}</div><div class="card wait">Waiting for ${esc(o ? o.nick || 'opponent' : 'opponent')} to finish…</div><div class="spacer"></div><button class="btn alt" id="home">Leave</button>`, 'dim'); on('#home', home); return; }
      g.duelEnd(g.score, o.score || 0, SAVE.nick, o.nick || 'Opponent'); }
  };
  // Cloud: Claude account identity, global leaderboards, synced progress.
  const cloud = {
    ready: false, db: null, uid: null, user: null, t: null,
    async init() { try { if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!db || !user) return; this.db = db; this.user = user; this.uid = await user.id(); if (!this.uid) return; this.ready = true;
        const snap = await db.doc('data/users/' + this.uid + '/save').get(); if (snap && snap.exists) { const d = snap.data(); if (d && d.json) { const s = JSON.parse(d.json); if ((s.earned || 0) > (SAVE.earned || 0)) { SAVE = Object.assign(DEF(), s); try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { } applyLook(); if (!G) home(); } } }
      } catch (e) { console.warn('cloud off', e); } },
    save() { if (!this.ready) return; try { this.db.doc('data/users/' + this.uid + '/save').set({ json: JSON.stringify(SAVE), at: Date.now() }); } catch (e) { } },
    async submit(mode, score) { if (!this.ready) return; try { const ref = this.db.doc('scores/' + this.uid); const snap = await ref.get(); const cur = snap && snap.exists ? Object.assign({}, snap.data()) : {};
        if (mode === 'daily') { if (cur.dailyDate !== today() || score > (cur.daily || 0)) { cur.daily = score; cur.dailyDate = today(); } } else cur[mode] = Math.max(cur[mode] || 0, score);
        cur.nick = SAVE.nick; cur.uid = this.uid; cur.at = Date.now(); await ref.set(cur); } catch (e) { } },
    async top(mode) { const snap = await this.db.collection('scores').get(); const rows = [];
      (snap.docs || []).forEach(d => { const x = d.data(); if (!x) return; if (mode === 'daily' && x.dailyDate !== today()) return; const sc = mode === 'daily' ? x.daily : x[mode]; if (sc) rows.push({ uid: x.uid, score: sc, nick: x.nick }); });
      rows.sort((a, b) => b.score - a.score); const top = rows.slice(0, 25);
      let profs = {}; try { profs = await this.user.profiles(top.map(r => r.uid)); } catch (e) { }
      return top.map(r => ({ name: ((profs && profs[r.uid] && profs[r.uid].name) || r.nick || 'Player'), score: r.score, me: r.uid === this.uid })); }
  };
  function cloudSaveSoon() { clearTimeout(cloud.t); cloud.t = setTimeout(() => cloud.save(), 2500); }

  // ---------- input wiring ----------
  $('#answer').addEventListener('submit', e => { e.preventDefault(); const inp = $('#inp'); if (G && !G.dead && G.mode !== 'demo') G.submit(inp.value); inp.focus({ preventScroll: true }); });
  $('#btnSkip').addEventListener('click', () => { if (G) G.skipOrNext(); $('#inp').focus({ preventScroll: true }); });
  $('#btnHint').addEventListener('click', () => { if (G) G.hint(); $('#inp').focus({ preventScroll: true }); });
  $('#btnMenu').addEventListener('click', () => { if (!G) return; G.paused = true; $('#inp').blur();
    show(`<div class="spacer"></div><div class="sub">Paused</div><div class="big">${fmt(G.score)}</div><div class="spacer"></div><button class="btn" id="res">Resume</button><div style="height:8px"></div><button class="btn alt" id="hw">How to play</button><div style="height:8px"></div><button class="btn red" id="quit">Quit to menu</button>`, 'dim');
    on('#res', () => { hideScreen(); G.paused = false; $('#inp').focus({ preventScroll: true }); });
    on('#hw', () => { G.paused = true; howTo(false); }); on('#quit', () => { if (G && ['classic', 'endless'].includes(G.mode) && G.score) { G.finish(); } else home(); }); });
  // ---------- keep the keyboard up during play ----------
  // iOS only opens the keyboard when focus() runs inside a tap or keypress, never from a timer, and once it's open
  // it stays open as long as focus never leaves a text box. So: (1) every tap that starts or continues play focuses the
  // answer box right then (PLAY opens it, so it's already up when the clock starts); (2) game buttons and the 3D view
  // never take focus; (3) Enter is handled on the box itself instead of submitting the form.
  const inp0 = $('#inp');
  const playing = () => G && !G.dead && G.mode !== 'demo' && !G.paused && document.body.classList.contains('game') && scr.classList.contains('hide');
  // Inside a tap: focus the box, or if it's focused but iOS left the keyboard down (focus() from a timer), bounce focus so it opens.
  function kbKeep() { if (!playing()) return; try {
      if (document.activeElement !== inp0) inp0.focus({ preventScroll: true });
      else if (!kbUp()) { inp0.blur(); inp0.focus({ preventScroll: true }); }
    } catch (e) { } kbNudge(false); }
  // Every time a clock starts (new round, every bonus answer): make sure the keyboard is up. Without a tap a browser may refuse
  // (e.g. after the player closed it with Done), so then the answer box pulses "Tap to type" until any tap reopens it.
  function kbNudge(on) { const c = $('#controls'); if (c) c.classList.toggle('tapme', !!on); }
  function kbEnsure() { if (!playing()) return; if (document.activeElement !== inp0) { try { inp0.focus({ preventScroll: true }); } catch (e) { } }
    setTimeout(() => { if (playing()) kbNudge(!kbUp()); }, 450); }
  window.__kbEnsure = kbEnsure;
  inp0.addEventListener('focus', () => setTimeout(() => { if (kbUp()) kbNudge(false); }, 300));
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (kbUp()) kbNudge(false); });
  // If something takes focus off the box mid-round (not a menu/screen), put it straight back.
  inp0.addEventListener('blur', () => { setTimeout(() => { if (playing() && !inputFocused() && document.activeElement === document.body) kbEnsure(); }, 0); });
  app.addEventListener('click', e => { if (e.target.closest('input,textarea,select,[contenteditable]') && e.target !== inp0) return; kbKeep(); });
  app.addEventListener('touchend', e => { if (!playing() || e.target === inp0 || e.target.closest('#screen')) return; kbKeep(); }, { passive: true });
  ['#controls', '#stage'].forEach(sel => $(sel).addEventListener('pointerdown', e => { if (e.target !== inp0 && playing()) e.preventDefault(); }));
  inp0.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault();
    if (G && !G.dead && G.mode !== 'demo') G.submit(inp0.value); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

  // ---------- boot ----------
  applyLook(); endGameView(); home(); fitViewport(); requestAnimationFrame(frame);
  setTimeout(() => { online.init(); cloud.init(); }, 0);
  window.__FB = { E, G: () => G, startGame, home, SAVE: () => SAVE, me: () => me, legendCard, DIR, kb: () => kbVis, W: () => W };
})();
