/* Footy Bridge — 3D world: bridge, cities, scenery, themed vehicles, camera direction. */
(function (root) {
  'use strict';
  const { M, Geo } = root.FBGL;
  const S = 16, H = 13, DECK_T = 1.1, DECK_W = 7.4, TOP = H + DECK_T / 2, SEGS = 6;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const lin = c => c.map(x => Math.pow(x, 2.2));
  const L = h => lin(hex(h));

  const THEMES = {
    day: { name: 'Blue Sky', skyTop: '#2f6fd6', skyHor: '#b9d7f2', ground: '#4b5a3a', sunDir: [0.45, 0.62, 0.38], sunCol: [2.6, 2.45, 2.2], sunGlow: 1, fog: '#a9c6e0', fogDen: 0.0008, deep: '#0b3a52', shallow: '#1f7d8a', cloud: 0.48, night: 0 },
    sunset: { name: 'Golden Hour', skyTop: '#3c3f8f', skyHor: '#ff9a52', ground: '#3a2a26', sunDir: [0.75, 0.12, -0.3], sunCol: [3.6, 1.9, 0.9], sunGlow: 2.2, fog: '#e7956a', fogDen: 0.0011, deep: '#1d2340', shallow: '#7a4a5a', cloud: 0.5, night: 0.15 },
    night: { name: 'Friday Night Lights', skyTop: '#030714', skyHor: '#1b2a4a', ground: '#0a0d14', sunDir: [-0.3, 0.55, -0.5], sunCol: [0.35, 0.45, 0.75], sunGlow: 0.3, fog: '#101a2e', fogDen: 0.0014, deep: '#020814', shallow: '#0b2238', cloud: 0.6, night: 1 },
    storm: { name: 'Wet Weather', skyTop: '#3b4450', skyHor: '#8b96a1', ground: '#2c3328', sunDir: [0.2, 0.7, 0.3], sunCol: [1.2, 1.25, 1.35], sunGlow: 0.2, fog: '#8d98a3', fogDen: 0.0022, deep: '#18262d', shallow: '#3a4f55', cloud: 0.3, night: 0.25 },
    neon: { name: 'Synthwave', skyTop: '#12002e', skyHor: '#ff2bd6', ground: '#120024', sunDir: [0.0, 0.16, -1.0], sunCol: [3.2, 1.0, 2.6], sunGlow: 2.6, fog: '#4a0f6b', fogDen: 0.0013, deep: '#0d0124', shallow: '#3c0a6a', cloud: 0.62, night: 0.85 },
    gf: { name: 'Grand Final Twilight', skyTop: '#1b2c6b', skyHor: '#f6b36b', ground: '#241f2a', sunDir: [-0.8, 0.08, -0.4], sunCol: [3.4, 2.1, 1.2], sunGlow: 2, fog: '#c58a74', fogDen: 0.0011, deep: '#14183a', shallow: '#46406a', cloud: 0.55, night: 0.55 }
  };
  const SKINS = {
    concrete: { name: 'Concrete Classic', pillar: '#b9b3a8', deckSide: '#a7a29a', rail: '#d8dde3', lamp: '#55606b', metal: 0.2 },
    steel: { name: 'Blue Steel', pillar: '#6d7d8f', deckSide: '#4d5d70', rail: '#9fb3c8', lamp: '#334455', metal: 0.7 },
    sandstone: { name: 'Sandstone', pillar: '#c9a47a', deckSide: '#b08a62', rail: '#4a3626', lamp: '#2b2b2b', metal: 0.05 },
    gold: { name: 'Premiership Gold', pillar: '#d9a521', deckSide: '#b8861a', rail: '#ffe08a', lamp: '#6b5313', metal: 0.85 },
    neon: { name: 'Neon Night', pillar: '#26263a', deckSide: '#1b1b2a', rail: '#22e7ff', lamp: '#ff2bd6', metal: 0.4, glow: [0.1, 0.9, 1.0] },
    red: { name: 'Sherrin Red', pillar: '#a3242a', deckSide: '#7c1a1f', rail: '#f4f1ea', lamp: '#2a2a2a', metal: 0.3 }
  };
  const POSTS = { standard: 0, cinematic: 1, retro: 2, noir: 3, neon: 4, pixel: 5 };

  // Cities / environments. theme = the sky used when the player's sky is set to "By city".
  const ENVS = {
    melbourne: { name: 'Melbourne', sub: 'Yarra River', theme: 'day', grass: ['#2c5a1c', '#4b7a2a'], rock: ['#4a4038', '#7a6c5c'], water: ['#163d48', '#41706a'], trees: 'mix',
      hills: '#3a5530', city: { n: 46, hmin: 30, hmax: 150, x0: -260, x1: 280, z: -320 }, marks: ['stadium', 'wheel'], cars: { tractor: 4 } },
    sydney: { name: 'Sydney', sub: 'The Harbour', theme: 'day', grass: ['#2f5e22', '#58862f'], rock: ['#8a6a43', '#c4a06a'], water: ['#063a63', '#1f86b5'], trees: 'gum',
      hills: '#3d5c33', city: { n: 54, hmin: 35, hmax: 170, x0: -160, x1: 320, z: -340 }, marks: ['arch'], cars: { tractor: 2 } },
    brisbane: { name: 'Brisbane', sub: 'River City', theme: 'sunset', grass: ['#3b6b22', '#6a8f2e'], rock: ['#6b4a30', '#9a7350'], water: ['#3a3d22', '#6b6a3a'], trees: 'palm',
      hills: '#47603a', city: { n: 36, hmin: 25, hmax: 120, x0: -200, x1: 240, z: -300 }, marks: ['wheel'], cars: { tractor: 3 } },
    perth: { name: 'Perth', sub: 'Swan River', theme: 'day', grass: ['#5c6e2a', '#8a8f3c'], rock: ['#9a7a52', '#c9a878'], water: ['#0a4f7a', '#2a9cc9'], trees: 'gum',
      hills: '#5a6a3a', city: { n: 26, hmin: 25, hmax: 130, x0: -120, x1: 160, z: -360 }, marks: ['stadium'], cars: { tractor: 2 } },
    goldcoast: { name: 'Gold Coast', sub: 'Broadwater', theme: 'day', grass: ['#c9b07a', '#e6d3a0'], rock: ['#b89868', '#dcc495'], water: ['#0b6a78', '#2fc3c6'], trees: 'palm',
      hills: '#4a6a3a', city: { n: 40, hmin: 60, hmax: 230, x0: -300, x1: 300, z: -300, thin: true }, marks: [], cars: { tractor: 1 } },
    outback: { name: 'Kimberley', sub: 'Gorge Country', theme: 'sunset', grass: ['#8a3a14', '#b8642a'], rock: ['#7a2a10', '#b04a1e'], water: ['#0f3a2e', '#2f6a4a'], trees: 'gum',
      hills: '#9a3e18', mesa: true, city: null, marks: [], cars: { tractor: 6 } },
    hobart: { name: 'Hobart', sub: 'The Derwent', theme: 'storm', grass: ['#2a4a22', '#46683a'], rock: ['#3e3c3a', '#6a6660'], water: ['#0d2c3e', '#2a5466'], trees: 'pine',
      hills: '#2f4a2c', city: { n: 22, hmin: 15, hmax: 60, x0: -120, x1: 160, z: -260 }, marks: ['mountain'], cars: { tractor: 4 } },
    geelong: { name: 'Geelong', sub: 'Corio Bay', theme: 'day', grass: ['#2e5c20', '#557f30'], rock: ['#5a5046', '#8a7c6a'], water: ['#0a3f5c', '#2a7f9e'], trees: 'pine',
      hills: '#3a5a30', city: { n: 20, hmin: 18, hmax: 70, x0: -140, x1: 160, z: -280 }, marks: ['stadium', 'wheel'], cars: { tractor: 18 } }
  };
  const ENV_ORDER = ['melbourne', 'sydney', 'geelong', 'brisbane', 'perth', 'outback', 'goldcoast', 'hobart'];

  // ---------- bridge meshes (per skin) ----------
  function buildBridge(R, skin) {
    const sk = SKINS[skin] || SKINS.concrete; const rail = hex(sk.rail), lampC = hex(sk.lamp);
    const SL = S / SEGS; const out = {};
    const seg = (withLamp) => { const g = new Geo();
      g.box(0, H, 0, SL + 0.02, DECK_T, DECK_W, [0.5, 0.5, 0.5], true);
      g.box(0, H - 0.75, 0, SL + 0.02, 0.5, DECK_W - 1.2, [0.35, 0.35, 0.36], 0);
      for (const z of [-DECK_W / 2 + 0.15, DECK_W / 2 - 0.15]) {
        g.box(0, TOP + 0.95, z, SL + 0.02, 0.12, 0.12, rail, 0); g.box(0, TOP + 0.5, z, SL + 0.02, 0.07, 0.07, rail, 0);
        g.box(0, TOP + 0.15, z, SL + 0.02, 0.3, 0.3, [0.6, 0.6, 0.62], 0);
        for (let i = 0; i < 2; i++) g.box(-SL / 2 + 0.3 + i * SL / 2, TOP + 0.5, z, 0.08, 1.0, 0.08, rail, 0);
        if (withLamp) { const s = z > 0 ? 1 : -1;
          g.cyl(0, TOP + 2.7, z, 0.1, 0.07, 5.4, 6, lampC, 0); g.box(0, TOP + 5.35, z - s * 0.7, 0.14, 0.14, 1.5, lampC, 0);
          g.box(0, TOP + 5.2, z - s * 1.35, 0.5, 0.18, 0.35, [1, 0.95, 0.8], 0); } }
      return R.mesh(g); };
    out.seg = seg(false); out.segLamp = seg(true);
    const g = new Geo();
    g.box(0, -3, 0, 5.2, 7.6, 9.4, [1, 1, 1], true); g.box(0, 0.8 + (H - 2.4) / 2, 0, 3.0, H - 2.4, 6.0, [1, 1, 1], true, 0.35);
    g.box(0, H - 1.0, 0, 3.6, 1.2, 8.6, [1, 1, 1], true); g.box(0, H - 1.65, 0, 3.2, 0.2, 8.0, [0.4, 0.4, 0.4], 0);
    out.pillar = R.mesh(g);
    return out;
  }
  // ---------- trees ----------
  function tree(g, kind, x, y, z, rnd) {
    if (kind === 'mix') kind = rnd() < 0.5 ? 'pine' : 'gum';
    if (kind === 'pine') { const h = 3 + rnd() * 4; g.cyl(x, y + 0.8, z, 0.25, 0.2, 1.6, 6, [0.22, 0.15, 0.09], true);
      g.cyl(x, y + 1.6 + h / 2, z, 1.4 + rnd(), 0.05, h, 7, [0.05 + rnd() * 0.04, 0.15 + rnd() * 0.08, 0.05], true); }
    else if (kind === 'gum') { const h = 3 + rnd() * 3; g.cyl(x, y + h / 2, z, 0.28, 0.16, h, 6, [0.78, 0.74, 0.66], true);
      const c = [0.18 + rnd() * 0.08, 0.26 + rnd() * 0.08, 0.14];
      g.cyl(x, y + h + 0.4, z, 1.0, 2.0, 1.1, 7, c, true); g.cyl(x + 0.6, y + h + 1.3, z - 0.3, 1.7, 0.6, 1.0, 7, c, true); }
    else { const h = 5 + rnd() * 4; g.cyl(x, y + h / 2, z, 0.22, 0.16, h, 6, [0.45, 0.35, 0.22], true);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.box(x + Math.cos(a) * 1.2, y + h - 0.15, z + Math.sin(a) * 1.2, Math.abs(Math.cos(a)) * 1.8 + 0.4, 0.12, Math.abs(Math.sin(a)) * 1.8 + 0.4, [0.12, 0.38, 0.12], true); } }
  }
  // banks per city: left extends to -x, right to +x; near side is left as open water so the camera sees the bridge
  function buildBanks(R, envId, skin) {
    const env = ENVS[envId]; const sk = SKINS[skin] || SKINS.concrete; const rail = hex(sk.rail);
    const bank = (dir) => { const g = new Geo(); const len = 90; const zc = -24, zd = 92;
      g.box(dir * -len / 2, (TOP - 7) / 2, zc, len, TOP + 7, zd, [0.3, 0.3, 0.3], 0);
      g.box(dir * -1.4, (TOP - 7) / 2, 0, 2.8, TOP + 7.2, 10, [0.55, 0.53, 0.5], true);
      let seed = (dir > 0 ? 7 : 19) + envId.length * 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const n = env.mesa ? 12 : 30;
      for (let i = 0; i < n; i++) { const x = dir * -(8 + rnd() * 75); const z = rnd() < 0.75 ? -(8 + rnd() * 58) : (7 + rnd() * 12); tree(g, env.trees, x, TOP, z, rnd); }
      if (env.city) for (let i = 0; i < 5; i++) { const x = dir * -(16 + i * 15); const h = 7 + (i % 3) * 2; g.box(x, TOP + h / 2, -12 - (i % 2) * 7, 6 + (i % 3) * 2, h, 6, [0.72, 0.68, 0.62], true); }
      const r = new Geo(); r.box(dir * -len / 2, TOP - 0.3, 0, len, 0.62, DECK_W, [0.5, 0.5, 0.5], true);
      const rr = new Geo(); for (const z of [-DECK_W / 2 - 0.3, DECK_W / 2 + 0.3]) rr.box(dir * -len / 2, TOP + 0.45, z, len, 0.9, 0.18, rail, 0);
      return { bank: R.mesh(g), road: R.mesh(r), rail: R.mesh(rr) }; };
    return { L: bank(1), R: bank(-1) };
  }
  // distant scenery per city: hills/mesas, skyline, landmarks; plus glow points (stadium lights etc.)
  function buildScenery(R, envId) {
    const env = ENVS[envId]; let seed = 11 + envId.length * 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const g = new Geo(), glows = []; const hc = hex(env.hills);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rnd() * 0.2; const d = 700 + rnd() * 500; const r = 120 + rnd() * 220;
      if (env.mesa) g.cyl(Math.cos(a) * d, 30, Math.sin(a) * d - 200, r * 0.7, r * 0.55, 60 + rnd() * 60, 9, hc, true);
      else g.cyl(Math.cos(a) * d, r * 0.18 - 8, Math.sin(a) * d - 200, r, 8, r * 0.36 + 30, 9, hc, true); }
    if (env.mesa) for (let i = 0; i < 8; i++) { const x = -260 + i * 70 + rnd() * 30, z = -220 - rnd() * 120, r = 18 + rnd() * 26; g.cyl(x, 16, z, r, r * 0.8, 40 + rnd() * 40, 8, hex('#a44a1c'), true); }
    const marks = new Geo();
    for (const m of env.marks) {
      if (m === 'stadium') { const cx = 150, cz = -230; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2;
          marks.box(cx + Math.cos(a) * 44, 8, cz + Math.sin(a) * 32, 13, 16 + (i % 2), 13, [0.82, 0.82, 0.86], true); }
        marks.box(cx, 0.6, cz, 70, 1.2, 50, [0.25, 0.55, 0.2], 0);
        for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; const x = cx + Math.cos(a) * 56, z = cz + Math.sin(a) * 42;
          marks.cyl(x, 26, z, 1.2, 0.8, 52, 6, [0.6, 0.6, 0.62], 0); marks.box(x, 53, z, 9, 4, 2, [0.95, 0.95, 0.9], 0); glows.push([x, 53, z + 1.5, 1, 0.97, 0.85, 22]); } }
      if (m === 'wheel') { const cx = -210, cy = 48, cz = -250, r = 36; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2;
          marks.box(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz, 6.4, 6.4, 1.2, [0.92, 0.92, 0.95], 0);
          if (i % 3 === 0) { marks.box(cx + Math.cos(a) * r, cy + Math.sin(a) * r - 3, cz, 3.2, 3.2, 3.2, [0.95, 0.95, 0.98], 0); glows.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + 2, 0.4, 0.7, 1, 6]); } }
        marks.box(cx, cy / 2, cz, 2.4, cy, 2.4, [0.8, 0.8, 0.84], 0); marks.box(cx, 2, cz, 30, 4, 10, [0.7, 0.7, 0.72], 0); }
      if (m === 'arch') { const cx = -60, cz = -300, span = 260, hgt = 70; for (let i = 0; i <= 40; i++) { const t = i / 40, a = Math.PI * t; const x = cx - span / 2 + span * t, y = Math.sin(a) * hgt;
          marks.box(x, y + 4, cz, span / 40 + 1, 4.5, 10, [0.42, 0.45, 0.5], 0); if (i % 4 === 0) marks.box(x, Math.max(16, y) / 2 + 2, cz, 1.6, Math.max(16, y) - 2, 9, [0.45, 0.48, 0.52], 0); }
        marks.box(cx, 17, cz, span + 40, 2.4, 14, [0.45, 0.47, 0.5], 0);
        for (const s of [-1, 1]) marks.box(cx + s * (span / 2 + 8), 16, cz, 14, 32, 18, [0.8, 0.74, 0.62], 0); }
      if (m === 'mountain') { g.cyl(-120, 90, -620, 420, 40, 200, 11, hex('#2f3f2c'), true); g.cyl(-120, 200, -620, 60, 8, 30, 11, [0.92, 0.94, 0.96], true); }
    }
    const city = new Geo(); const c = env.city;
    if (c) for (let i = 0; i < c.n; i++) { const t = i / c.n; const x = lerp(c.x0, c.x1, t) + rnd() * 6, z = c.z - rnd() * 90; const w = c.thin ? 7 + rnd() * 6 : 8 + rnd() * 12;
      const h = c.hmin + Math.pow(rnd(), 1.8) * (c.hmax - c.hmin); city.box(x, h / 2 - 2, z, w, h, c.thin ? 7 + rnd() * 6 : 8 + rnd() * 12, [1, 1, 1], true);
      if (h > 90 && rnd() < 0.5) glows.push([x, h + 1, z, 1, 0.15, 0.1, 4]); }
    return { hills: R.mesh(g), marks: R.mesh(marks), city: R.mesh(city), glows, hasCity: !!c };
  }

  // ---------- vehicles (paint: 1 body, 2 scarf stripes, 3 club colour, 4 hoops) ----------
  const VEH = { sedan: { len: 4.2, v: [15, 21], w: 40 }, ute: { len: 4.8, v: [15, 20], w: 10 }, van: { len: 5.0, v: [13, 18], w: 8 }, bus: { len: 9.5, v: [11, 14], w: 6 },
    drinks: { len: 2.7, v: [9, 12], w: 9 }, medicab: { len: 3.4, v: [12, 15], w: 6 }, tractor: { len: 4.0, v: [7, 9], w: 4 }, footy: { len: 4.2, v: [15, 20], w: 8 } };
  function buildVehicles(R) {
    const out = {}; const wheel = (g, x, z, r, w) => g.cyl(x, r, z, r, r, w || 0.32, 10, [0.04, 0.04, 0.04], 0, 'z');
    const lights = (g, len, y) => { for (const z of [-0.6, 0.6]) { g.box(len / 2 + 0.01, y, z, 0.06, 0.18, 0.36, [1, 1, 0.85], 0); g.box(-len / 2 - 0.01, y + 0.05, z, 0.06, 0.16, 0.34, [0.7, 0.02, 0.02], 0); } };
    const plates = (g, len) => { g.box(len / 2 + 0.03, 0.55, 0, 0.04, 0.22, 0.56, [1, 1, 1], 3); g.box(-len / 2 - 0.03, 0.62, 0, 0.04, 0.22, 0.56, [1, 1, 1], 3); };
    let g = new Geo(); // sedan with scarves out the back window
    g.box(0, 0.8, 0, 4.2, 0.7, 1.8, [1, 1, 1], 1); g.box(-0.25, 1.45, 0, 2.3, 0.6, 1.62, [0.05, 0.07, 0.1], 0, 0.35);
    for (const x of [-1.25, 1.25]) for (const z of [-0.85, 0.85]) wheel(g, x, z, 0.42);
    lights(g, 4.2, 0.85); plates(g, 4.2);
    for (const z of [-0.45, 0.45]) g.box(-1.45, 1.02, z, 0.06, 0.95, 0.3, [1, 1, 1], 2);
    out.sedan = R.mesh(g);
    g = new Geo(); // footy car: sedan with a giant Sherrin on the roof
    g.box(0, 0.8, 0, 4.2, 0.7, 1.8, [1, 1, 1], 1); g.box(-0.25, 1.45, 0, 2.3, 0.6, 1.62, [0.05, 0.07, 0.1], 0, 0.35);
    for (const x of [-1.25, 1.25]) for (const z of [-0.85, 0.85]) wheel(g, x, z, 0.42);
    lights(g, 4.2, 0.85); plates(g, 4.2);
    const ball = [0.62, 0.1, 0.06]; g.cyl(-0.95, 2.35, 0, 0.12, 0.62, 1.1, 12, ball, 0, 'x'); g.cyl(0.45, 2.35, 0, 0.62, 0.12, 1.1, 12, ball, 0, 'x');
    g.box(-0.25, 2.98, 0, 0.9, 0.04, 0.08, [1, 1, 1], 0); for (let i = 0; i < 4; i++) g.box(-0.55 + i * 0.2, 2.98, 0, 0.04, 0.05, 0.22, [1, 1, 1], 0);
    g.box(-0.25, 1.82, 0, 0.5, 0.22, 0.5, [0.2, 0.2, 0.2], 0);
    out.footy = R.mesh(g);
    g = new Geo(); // ute with club flags
    g.box(1.0, 0.8, 0, 2.8, 0.7, 1.8, [1, 1, 1], 1); g.box(1.0, 1.45, 0, 1.4, 0.6, 1.62, [0.05, 0.07, 0.1], 0, 0.25);
    g.box(-1.3, 0.62, 0, 2.2, 0.35, 1.8, [0.2, 0.2, 0.22], 0); g.box(-1.3, 0.95, -0.85, 2.2, 0.3, 0.08, [1, 1, 1], 1); g.box(-1.3, 0.95, 0.85, 2.2, 0.3, 0.08, [1, 1, 1], 1);
    for (const x of [-1.5, 1.4]) for (const z of [-0.85, 0.85]) wheel(g, x, z, 0.45);
    lights(g, 4.8, 0.85); plates(g, 4.8);
    for (const z of [-0.7, 0.7]) { g.box(-2.2, 2.1, z, 0.05, 2.4, 0.05, [0.85, 0.85, 0.85], 0); g.box(-2.75, 2.95, z, 1.05, 0.7, 0.04, [1, 1, 1], 4); }
    out.ute = R.mesh(g);
    g = new Geo(); // van
    g.box(0, 1.1, 0, 5.0, 1.3, 1.9, [1, 1, 1], 1); g.box(1.3, 2.05, 0, 2.4, 0.6, 1.78, [1, 1, 1], 1, 0.1); g.box(2.4, 1.35, 0, 0.1, 0.55, 1.6, [0.05, 0.07, 0.1], 0);
    for (const x of [-1.6, 1.6]) for (const z of [-0.9, 0.9]) wheel(g, x, z, 0.45);
    lights(g, 5.0, 0.95); plates(g, 5.0); g.box(0, 1.4, 0.96, 3.2, 0.5, 0.02, [1, 1, 1], 3); g.box(0, 1.4, -0.96, 3.2, 0.5, 0.02, [1, 1, 1], 3);
    out.van = R.mesh(g);
    g = new Geo(); // team bus in hoops
    g.box(0, 1.9, 0, 9.5, 2.9, 2.4, [1, 1, 1], 4); g.box(0.3, 2.55, 0, 8.4, 0.75, 2.42, [0.05, 0.07, 0.1], 0); g.box(4.76, 2.2, 0, 0.04, 1.4, 2.1, [0.05, 0.07, 0.1], 0);
    for (const x of [-3.2, 3.2]) for (const z of [-1.1, 1.1]) wheel(g, x, z, 0.55, 0.4);
    lights(g, 9.5, 1.0); out.bus = R.mesh(g);
    g = new Geo(); // drinks cart (golf buggy with esky and bottles)
    g.box(0.4, 0.55, 0, 1.8, 0.5, 1.4, [1, 1, 1], 1); g.box(0.6, 0.95, 0, 0.8, 0.4, 1.3, [0.12, 0.12, 0.14], 0);
    for (const x of [-0.3, 1.2]) for (const z of [-0.6, 0.6]) g.box(x, 1.55, z, 0.06, 1.3, 0.06, [0.85, 0.85, 0.85], 0);
    g.box(0.45, 2.25, 0, 1.9, 0.08, 1.5, [1, 1, 1], 3);
    g.box(-0.85, 0.75, 0, 0.9, 0.7, 1.2, [1, 1, 1], 3); g.box(-0.85, 1.12, 0, 0.94, 0.06, 1.24, [1, 1, 1], 0);
    const bc = [[0.1, 0.6, 0.15], [0.9, 0.5, 0.05], [0.1, 0.35, 0.9], [0.9, 0.85, 0.1]];
    for (let i = 0; i < 4; i++) g.cyl(-1.05 + (i % 2) * 0.4, 1.35, -0.3 + (i >> 1) * 0.6, 0.1, 0.08, 0.45, 6, bc[i], 0);
    for (const x of [-0.9, 0.9]) for (const z of [-0.65, 0.65]) wheel(g, x, z, 0.3, 0.22);
    out.drinks = R.mesh(g);
    g = new Geo(); // medi-cab with stretcher (for injured players)
    g.box(0.6, 0.6, 0, 2.0, 0.55, 1.5, [0.96, 0.96, 0.96], 0); g.box(0.9, 1.25, 0, 0.9, 0.8, 1.4, [0.96, 0.96, 0.96], 0); g.box(1.36, 1.3, 0, 0.04, 0.5, 1.2, [0.05, 0.07, 0.1], 0);
    for (const z of [-0.76, 0.76]) { g.box(0.6, 0.7, z, 0.6, 0.16, 0.02, [0.85, 0.05, 0.05], 0); g.box(0.6, 0.7, z, 0.16, 0.6, 0.02, [0.85, 0.05, 0.05], 0); }
    g.box(-0.9, 0.62, 0, 1.6, 0.35, 1.3, [0.3, 0.3, 0.32], 0); g.box(-0.95, 0.9, 0, 1.9, 0.12, 0.7, [1, 1, 1], 0); g.box(-0.95, 1.0, 0, 1.7, 0.1, 0.62, [1, 0.45, 0.05], 0);
    g.box(0.9, 1.72, 0, 0.3, 0.14, 1.0, [0.2, 0.2, 0.9], 0);
    for (const x of [-1.0, 1.1]) for (const z of [-0.7, 0.7]) wheel(g, x, z, 0.33, 0.24);
    out.medicab = R.mesh(g);
    g = new Geo(); // tractor in navy-and-white hoops, with cat ears on the cab roof
    g.box(0.9, 1.25, 0, 1.9, 1.0, 1.0, [1, 1, 1], 4); g.box(-0.5, 1.6, 0, 1.4, 1.5, 1.4, [0.05, 0.07, 0.1], 0, 0.05); g.box(-0.5, 2.42, 0, 1.6, 0.15, 1.6, [1, 1, 1], 1);
    for (const z of [-0.45, 0.45]) g.box(-0.5, 2.68, z, 0.45, 0.38, 0.28, [1, 1, 1], 1, 0.18);
    g.cyl(1.5, 2.2, 0.35, 0.07, 0.07, 1.2, 6, [0.15, 0.15, 0.15], 0);
    for (const z of [-0.9, 0.9]) { g.cyl(-0.7, 0.95, z, 0.95, 0.95, 0.55, 12, [0.04, 0.04, 0.04], 0, 'z'); g.cyl(1.4, 0.5, z * 0.8, 0.5, 0.5, 0.3, 10, [0.04, 0.04, 0.04], 0, 'z');
      g.cyl(-0.7, 0.95, z * 1.01, 0.5, 0.5, 0.56, 10, [0.95, 0.75, 0.1], 0, 'z'); }
    lights(g, 3.9, 1.3); out.tractor = R.mesh(g);
    return out;
  }

  // ---------- bridge state ----------
  function Bridge(ox) { this.ox = ox || 0; this.pillars = []; this.spans = []; this.cars = []; this.spawnT = [0, 0]; this.t = 0; this.onScore = null; this.ambient = true; this.fireworks = []; this.mix = null; }
  Bridge.prototype.setup = function (tokens, built) {
    const n = tokens.length; const x0 = this.ox - (n - 1) * S / 2;
    this.pillars = tokens.map((tk, i) => ({ x: x0 + i * S, text: tk.text, hidden: !!tk.hidden, rise: 0, riseDelay: 0.25 + i * 0.18, flash: 0 }));
    this.spans = []; for (let i = 0; i < n - 1; i++) this.spans.push({ prog: built[i] ? 1 : 0, target: built[i] ? 1 : 0, label: built[i] ? (tokens[i].text + ' ' + tokens[i + 1].text) : '', speed: 1.4, delay: 0 });
  };
  Bridge.prototype.edges = function () { const p = this.pillars; if (!p.length) return [this.ox - S, this.ox + S]; return [p[0].x - S, p[p.length - 1].x + S]; };
  Bridge.prototype.reveal = function (i, text) { const p = this.pillars[i]; if (!p) return; p.text = text; p.hidden = false; p.flash = 1; };
  Bridge.prototype.build = function (j, label, delay) { const s = this.spans[j]; if (!s) return; s.target = 1; s.label = label; s.delay = delay || 0; };
  Bridge.prototype.add = function (side, text, label) {
    if (side === 'R') { const last = this.pillars[this.pillars.length - 1]; this.pillars.push({ x: last.x + S, text, hidden: false, rise: 0, riseDelay: 0, flash: 1 }); this.spans.push({ prog: 0, target: 1, label, speed: 1.6, delay: 0.35 }); }
    else { const first = this.pillars[0]; this.pillars.unshift({ x: first.x - S, text, hidden: false, rise: 0, riseDelay: 0, flash: 1 }); this.spans.unshift({ prog: 0, target: 1, label, speed: 1.6, delay: 0.35 }); }
  };
  Bridge.prototype.complete = function () { return this.spans.every(s => s.prog >= 1); };
  Bridge.prototype.gap = function () { for (let j = 0; j < this.spans.length; j++) if (this.spans[j].prog < 1) return [this.pillars[j].x, this.pillars[j + 1].x]; return null; };
  Bridge.prototype.pickKind = function (envId) {
    const w = Object.assign({}, ...Object.keys(VEH).map(k => ({ [k]: VEH[k].w })), (ENVS[envId] || {}).cars || {});
    let tot = 0; for (const k in w) tot += w[k]; let r = Math.random() * tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'sedan';
  };
  Bridge.prototype.spawnCar = function (dir, mix, x, scoring) {
    const [Lx, Rx] = this.edges(); const kind = this.pickKind(mix.env); const V = VEH[kind];
    const club = kind === 'tractor' ? mix.geelong : mix.clubs[Math.random() < 0.35 && mix.fav ? mix.clubs.length - 1 : Math.floor(Math.random() * mix.clubs.length)];
    let col = mix.cars[Math.floor(Math.random() * mix.cars.length)], col2 = club[1];
    if (kind === 'bus' || kind === 'tractor' || kind === 'drinks' || kind === 'van' || kind === 'ute') { col = club[0]; }
    this.cars.push({ x: x != null ? x : (dir > 0 ? Lx - 85 : Rx + 85), dir, v: scoring ? 14 : 9, vmax: V.v[0] + Math.random() * (V.v[1] - V.v[0]), col, col2, kind, len: V.len, scoring: !!scoring, wob: Math.random() * 6 });
  };
  Bridge.prototype.release = function (n, mix) {
    let k = 0; const g = this.gap(); const [Lx, Rx] = this.edges();
    const queued = this.cars.filter(c => !c.scoring && (c.dir > 0 ? c.x < (g ? g[0] : Rx) : c.x > (g ? g[1] : Lx))).sort((a, b) => (b.dir > 0 ? b.x : -b.x) - (a.dir > 0 ? a.x : -a.x));
    for (const c of queued) { if (k >= n) break; c.scoring = true; k++; }
    for (let i = 0; k < n; i++, k++) { const dir = i % 2 ? -1 : 1; const back = Math.floor(i / 2) * 8; this.spawnCar(dir, mix, dir > 0 ? Lx - 14 - back : Rx + 14 + back, true); }
  };
  Bridge.prototype.lead = function () { // most advanced scoring car still on its way
    let best = null, bv = -1e9; const [Lx, Rx] = this.edges();
    for (const c of this.cars) { if (!c.scoring || c.scored) continue; const prog = c.dir > 0 ? c.x - Lx : Rx - c.x; if (prog > bv) { bv = prog; best = c; } }
    return best; };
  Bridge.prototype.update = function (dt, mix) {
    this.t += dt;
    for (const p of this.pillars) { if (p.riseDelay > 0) p.riseDelay -= dt; else p.rise = Math.min(1, p.rise + dt * 1.6); p.flash = Math.max(0, p.flash - dt * 1.2); }
    for (const s of this.spans) if (s.prog < s.target) { if (s.delay > 0) s.delay -= dt; else s.prog = Math.min(s.target, s.prog + dt * s.speed); }
    const [Lx, Rx] = this.edges(); const g = this.gap();
    if (this.ambient && mix) for (const k of [0, 1]) { this.spawnT[k] -= dt; if (this.spawnT[k] <= 0) { this.spawnT[k] = 1.6 + Math.random() * 2.8;
      const dir = k ? -1 : 1; const sx = dir > 0 ? Lx - 85 : Rx + 85; const near = this.cars.some(c => c.dir === dir && Math.abs(c.x - sx) < 12);
      if (!near && this.cars.filter(c => c.dir === dir).length < 8) this.spawnCar(dir, mix); } }
    for (const dir of [1, -1]) {
      const lane = this.cars.filter(c => c.dir === dir).sort((a, b) => dir > 0 ? b.x - a.x : a.x - b.x); let lead = null;
      for (const c of lane) { let stop = Infinity;
        if (g) { if (dir > 0 && c.x < g[0]) stop = g[0] - 1.2 - c.len / 2 - c.x; if (dir < 0 && c.x > g[1]) stop = c.x - (g[1] + 1.2 + c.len / 2); }
        if (lead) stop = Math.min(stop, Math.abs(lead.x - c.x) - (lead.len + c.len) / 2 - 1.6);
        const boost = c.scoring && !c.scored ? 1.25 : 1;
        const want = stop === Infinity ? c.vmax * boost : clamp(stop * 1.6, 0, c.vmax * boost);
        c.v += clamp(want - c.v, -30 * dt, (c.scoring ? 16 : 9) * dt); if (stop < 0.05) c.v = Math.min(c.v, 0);
        c.x += dir * Math.max(0, c.v) * dt; lead = c; }
    }
    this.cars = this.cars.filter(c => { const out = c.dir > 0 ? c.x > Rx + 95 : c.x < Lx - 95;
      if (c.scoring && !c.scored && (c.dir > 0 ? c.x > Rx + 2 : c.x < Lx - 2)) { c.scored = true; if (this.onScore) this.onScore(c, this); }
      return !out; });
    for (const f of this.fireworks) { f.vy -= 9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.life -= dt; }
    this.fireworks = this.fireworks.filter(f => f.life > 0);
  };
  Bridge.prototype.burst = function (x, y, z, col, n) { for (let i = 0; i < (n || 70); i++) { const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), s = 9 + Math.random() * 9;
    this.fireworks.push({ x, y, z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 1.2 + Math.random() * 0.9, col }); } };

  // ---------- world ----------
  function World(R) {
    this.R = R; this.veh = buildVehicles(R); this.bridges = [new Bridge(0)]; this.theme = 'day'; this.envId = 'melbourne';
    this.cache = {}; this.skin = null; this.setSkin('concrete'); this.setEnv('melbourne');
    this.mix = { env: 'melbourne', clubs: [[L('#1c3c63'), L('#ffffff')]], cars: [L('#c81d25')], geelong: [L('#1c3c63'), L('#ffffff')], fav: false };
  }
  World.prototype.setSkin = function (s) { if (this.skin === s) return; this.skin = s; this.bm = buildBridge(this.R, s); this.banks = null; };
  World.prototype.setEnv = function (e) { if (!ENVS[e]) e = 'melbourne'; this.envId = e; const k = 'sc:' + e; if (!this.cache[k]) this.cache[k] = buildScenery(this.R, e); this.scen = this.cache[k]; this.banks = null; if (this.mix) this.mix.env = e; };
  World.prototype.bankMeshes = function () { const k = 'bk:' + this.envId + ':' + this.skin; if (!this.cache[k]) this.cache[k] = buildBanks(this.R, this.envId, this.skin); return this.cache[k]; };
  World.prototype.env = function () {
    const th = THEMES[this.theme] || THEMES.day; const en = ENVS[this.envId]; const d = th.sunDir; const l = Math.hypot(d[0], d[1], d[2]);
    const keep = Math.max(th.night, this.theme === 'neon' ? 1 : 0); const wd = L(en.water[0]), ws = L(en.water[1]);
    const mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    const dim = 1 - th.night * 0.75;
    return { skyTop: L(th.skyTop), skyHor: L(th.skyHor), ground: L(th.ground), sunDir: [d[0] / l, d[1] / l, d[2] / l], sunCol: th.sunCol, sunGlow: th.sunGlow,
      fog: L(th.fog), fogDen: th.fogDen, deep: mixc(wd, L(th.deep), keep * 0.8), shallow: mixc(ws, L(th.shallow), keep * 0.8), cloud: th.cloud, night: th.night,
      grass0: L(en.grass[0]).map(x => x * dim), grass1: L(en.grass[1]).map(x => x * dim), rock0: L(en.rock[0]).map(x => x * dim), rock1: L(en.rock[1]).map(x => x * dim) };
  };
  World.prototype.itemsFor = function (b, scenery) {
    const m = this.bm, v = this.veh, sk = SKINS[this.skin], items = []; const bk = this.bankMeshes();
    const pil = L(sk.pillar), side = L(sk.deckSide); const neonE = sk.glow ? sk.glow.map(x => x * 0.6) : null;
    const [Lx, Rx] = b.edges();
    for (const [mm, x] of [[bk.L, Lx], [bk.R, Rx]]) { const md = M.trs(x, 0, 0, 0);
      items.push({ mesh: mm.bank, model: md, pat: 3, rough: 0.9 }); items.push({ mesh: mm.road, model: md, pat: 2, base: side, rough: 0.8 });
      items.push({ mesh: mm.rail, model: md, pat: 4, metal: 0.6, rough: 0.4 }); }
    const segL = S / SEGS;
    const addSpan = (xa, prog) => { for (let k = 0; k < SEGS; k++) { const sp = clamp(prog * SEGS - k, 0, 1); if (sp <= 0) continue;
      const drop = (1 - ease(sp)) * 9; items.push({ mesh: k % 3 === 1 ? m.segLamp : m.seg, model: M.trs(xa + segL * (k + 0.5), drop, 0, 0), pat: 2, base: side, rough: 0.7, emis: neonE || [0, 0, 0], metal: sk.metal * 0.3 }); } };
    if (b.pillars.length) { addSpan(Lx, 1); addSpan(b.pillars[b.pillars.length - 1].x, 1); }
    b.spans.forEach((s, j) => addSpan(b.pillars[j].x, s.prog));
    b.pillars.forEach(p => { const y = -(1 - ease(p.rise)) * (H + 8); items.push({ mesh: m.pillar, model: M.trs(p.x, y, 0, 0), pat: 1, base: pil.map(c => c * (1 + p.flash * 0.8)), rough: sk.metal > 0.5 ? 0.35 : 0.85, metal: sk.metal, emis: neonE ? neonE.map(c => c * 0.25) : [0, 0, 0] }); });
    for (const c of b.cars) { const z = c.dir > 0 ? 1.75 : -1.75; const bounce = c.scoring && !c.scored ? Math.abs(Math.sin(b.t * 9 + c.wob)) * 0.08 : 0;
      items.push({ mesh: v[c.kind] || v.sedan, model: M.trs(c.x, TOP + 0.02 + bounce, z, c.dir > 0 ? 0 : Math.PI), base: c.col, base2: c.col2, rough: 0.3, metal: 0.3, pat: 0,
        emis: c.scoring && !c.scored ? [0.25, 0.18, 0.02] : [0, 0, 0] }); }
    if (scenery) { const sc = this.scen, md = M.trs(b.ox, 0, 0, 0);
      items.push({ mesh: sc.hills, model: md, pat: 3, rough: 1, cast: false }); items.push({ mesh: sc.marks, model: md, pat: 4, rough: 0.5, cast: false });
      if (sc.hasCity) items.push({ mesh: sc.city, model: md, pat: 6, base: L('#8a96a6'), rough: 0.5, cast: false }); }
    return items;
  };
  World.prototype.glowsFor = function (b) {
    const night = (THEMES[this.theme] || THEMES.day).night; const sk = SKINS[this.skin]; const arr = [];
    const push = (x, y, z, r, g, bl, a, s) => arr.push(x, y, z, r, g, bl, a, s);
    if (night > 0.1 || sk.glow) {
      const lc = sk.glow ? sk.glow : [1.0, 0.82, 0.5]; const a = Math.max(night, sk.glow ? 0.8 : 0); const [Lx] = b.edges(); const segL = S / SEGS; const lamps = [];
      const addL = xa => { lamps.push(xa + segL * 1.5); lamps.push(xa + segL * 4.5); };
      if (b.pillars.length) { addL(Lx); addL(b.pillars[b.pillars.length - 1].x); b.spans.forEach((s, j) => { if (s.prog >= 1) addL(b.pillars[j].x); }); }
      for (const x of lamps) for (const z of [-DECK_W / 2 + 1.5, DECK_W / 2 - 1.5]) push(x, TOP + 5.1, z, lc[0], lc[1], lc[2], a * 0.9, 7);
      for (const c of b.cars) { const fx = c.x + c.dir * c.len / 2, bx = c.x - c.dir * c.len / 2, z = c.dir > 0 ? 1.75 : -1.75;
        push(fx, TOP + 0.9, z - 0.6, 1, 0.95, 0.8, night * 0.9, 3.2); push(fx, TOP + 0.9, z + 0.6, 1, 0.95, 0.8, night * 0.9, 3.2);
        push(bx, TOP + 0.95, z - 0.6, 1, 0.1, 0.05, night * 0.8, 2); push(bx, TOP + 0.95, z + 0.6, 1, 0.1, 0.05, night * 0.8, 2); }
      for (const gl of this.scen.glows) push(gl[0] + b.ox, gl[1], gl[2], gl[3], gl[4], gl[5], night, gl[6]);
    }
    for (const c of b.cars) { const z = c.dir > 0 ? 1.75 : -1.75;
      if (c.kind === 'medicab') { const on = Math.sin(b.t * 14 + c.wob) > 0; push(c.x + c.dir * 0.9, TOP + 1.85, z, on ? 0.2 : 1, 0.15, on ? 1 : 0.15, 0.9, 3); }
      if (c.scoring && !c.scored) { push(c.x, TOP + 3.4 + 0.3 * Math.sin(b.t * 6 + c.wob), z, 1, 0.78, 0.15, 0.9, 6.5); push(c.x - c.dir * c.len * 0.6, TOP + 0.5, z, 1, 0.55, 0.1, 0.5, 4.5); } }
    for (const f of b.fireworks) arr.push(f.x, f.y, f.z, f.col[0], f.col[1], f.col[2], Math.min(1, f.life) * 1.4, 2.8);
    b.pillars.forEach(p => { if (p.hidden) arr.push(p.x, H * 0.55, 3.4, 1, 0.75, 0.2, 0.45 + 0.35 * Math.sin(b.t * 4), 26); });
    return new Float32Array(arr);
  };
  // Tight framing on the pillars. vf = fraction of the view that is actually visible (top part when the keyboard is up).
  World.prototype.camera = function (b, aspect, o) {
    o = o || {}; const vf = clamp(o.vf || 1, 0.25, 1); const shift = 1 - vf;
    const p = b.pillars; const x0 = p.length ? p[0].x - S * 0.62 : b.ox - S * 1.6, x1 = p.length ? p[p.length - 1].x + S * 0.62 : b.ox + S * 1.6; const cx = (x0 + x1) / 2;
    const ea = aspect / vf; // aspect of the visible window
    const yaw = (o.orbit != null ? o.orbit : lerp(0.78, 0.3, clamp((ea - 0.5) / 1.1, 0, 1))) + (o.yawAdd || 0);
    const pitch = lerp(0.44, 0.3, clamp(ea - 0.5, 0, 1)) + (o.pitchAdd || 0);
    const target = [cx, H * 0.6, 0]; const fov = 0.74;
    const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const proj = M.persp(fov, aspect, 0.5, 4000, shift);
    const pts = []; for (const x of [x0, x1]) for (const y of [-0.5, TOP + 4.2]) for (const z of [-3.8, 3.8]) pts.push([x, y, z]);
    const xm = ea > 1.2 ? 0.86 : 0.95, ylo = 1 - 2 * vf + 0.07, yhi = 0.93;
    let lo = 10, hi = 700;
    for (let it = 0; it < 24; it++) { const d = (lo + hi) / 2; const eye = [target[0] + dir[0] * d, target[1] + dir[1] * d, target[2] + dir[2] * d];
      const vp = M.mul(proj, M.lookAt(eye, target, [0, 1, 0])); let ok = true;
      for (const q0 of pts) { const q = M.xform(vp, q0); if (q[3] <= 0 || Math.abs(q[0]) > xm || q[1] > yhi || q[1] < ylo) { ok = false; break; } }
      if (ok) hi = d; else lo = d; }
    const d = hi * (o.zoom || 1); return { eye: [target[0] + dir[0] * d, target[1] + dir[1] * d, target[2] + dir[2] * d], target, fov, shift, d };
  };
  // Low chase shot on a car (burnout-cam).
  // Low tracking shot from the open-water side that follows a scoring car across the deck (burnout-cam style).
  World.prototype.chase = function (c, aspect, side, b) {
    const [Lx, Rx] = b ? b.edges() : [c.x - 50, c.x + 50]; const tx = clamp(c.x, Lx + S * 0.35, Rx - S * 0.35);
    const port = aspect < 1; const zz = port ? 22 : 15; const lead = port ? 6 : 9;
    return { eye: [tx - c.dir * lead, TOP + (port ? 6 : 4.6), zz], target: [tx + c.dir * 3, TOP + 1.1, c.dir > 0 ? 1.2 : -0.6], fov: port ? 1.0 : 0.82 };
  };
  root.FBScene = { World, Bridge, THEMES, SKINS, POSTS, ENVS, ENV_ORDER, VEH, S, H, TOP, DECK_W, M };
})(window);
