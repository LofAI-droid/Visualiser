// De Eeuwige Wandelaar — engine.
// One endless pixel world on a 1920x1080 canvas. Everything is a pure function of time t (0..30 s),
// so the same frame can be drawn in the browser player and in the offline MP4 renderer.
(function (root) {
  'use strict';
  const W = 1920, H = 1080, GY = 860, WX = 900, DUR = 30, FPS = 30;
  const V = { cloud: 14, far: 34, mid: 110, near: 340 };

  // ---------- colour ----------
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // mix(a, b, p): p is the weight of a (like CSS color-mix(in srgb, a p%, b)).
  function mix(a, b, p) {
    const A = hx(a), B = hx(b);
    return '#' + A.map((v, i) => Math.round(v * p + B[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
  }
  const g = '#86C5F2', m = '#5B9E32', s = '#2A1E14', a = '#F3E6A6';
  const C = { ground: g, main: m, second: s, accent: a };
  Object.assign(C, {
    sky: g, skylo: mix(g, a, 0.72), skyN: '#1c2036', skyloN: '#323854',
    far: mix(g, s, 0.7), farsnow: mix(a, g, 0.75),
    hill: mix(m, g, 0.5), hilltree: mix(m, g, 0.72),
    leaf: m, leafdk: mix(m, s, 0.68), leaflt: mix(m, a, 0.7),
    bark: mix(a, s, 0.3), dirt: mix(a, s, 0.38), dirtdk: mix(a, s, 0.22),
    stone: mix(g, s, 0.4), cloud: mix(a, g, 0.85), cloudsh: mix(a, g, 0.45),
    water: mix(g, s, 0.62), skin: mix(a, s, 0.8), tunic: mix(g, s, 0.55), tunicdk: mix(g, s, 0.38),
    pants: mix(a, s, 0.22), pantsdk: mix(a, s, 0.1), night: '#191630', void: '#0b0a10', ink: s, cream: a,
  });
  C.farsh = mix(C.far, s, 0.82);
  C.stonedk = mix(C.stone, s, 0.7);

  // ---------- small maths ----------
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const lerp = (x, y, p) => x + (y - x) * p;
  const ease = { in: (p) => p * p, out: (p) => 1 - (1 - p) * (1 - p), io: (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p)), back: (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2) };
  const snap = (v, q = 10) => Math.round(v / q) * q;
  function rng(seed) {
    let st = seed >>> 0;
    return function () {
      st = (st + 0x6d2b79f5) >>> 0;
      let t = st;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- pixel sprites ----------
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function pad(map) { const n = Math.max.apply(null, map.map((r) => r.length)); return map.map((r) => r.padEnd(n, '.')); }
  function paint(ctx, map, pal, ox, oy, p) {
    for (let y = 0; y < map.length; y++) {
      const row = map[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        let n = 1;
        while (row[x + n] === ch) n++;
        if (ch !== '.' && pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(ox + x * p, oy + y * p, n * p, p); }
        x += n;
      }
    }
  }
  const sprites = {};
  function spr(key, map, pal, p) {
    if (!sprites[key]) {
      map = pad(map);
      const c = canvas(map[0].length * p, map.length * p);
      paint(c.getContext('2d'), map, pal, 0, 0, p);
      sprites[key] = c;
    }
    return sprites[key];
  }

  // ---------- the walker ----------
  const BODY = ['............', '............', '............', '............', '....SSSS....', '....SSES....', '....SSSS....', '..GGTTTT....', '.GGGTTTT....', '.GGGTTTt....', '.GGGBBBB....', '..GGTTTT....', '....PPPP....'];
  const LEGS = [['...QQ..PP...', '..QQ....PP..', '..QQ....PP..', '..KKK...KKK.'], ['....PQQ.....', '....PQQ.....', '....PQ......', '....KKKK....'], ['...PP..QQ...', '..PP....QQ..', '..PP....QQ..', '..KKK...KKK.'], ['....QPP.....', '....QPP.....', '....QP......', '....KKKK....']];
  const STICK = [10, 9, 8, 9];
  const FRONT = ['............', '............', '............', '............', '...SSSSSS...', '...SESSES...', '...SSSSSS...', '....TTTT...W', '..TTTTTTTT.W', '.STTTTTTTTSW', '..TTTTTTTT.W', '...BBBBBB..W', '...TTTTTT..W', '...PP..PP..W', '...PP..PP..W', '...PP..PP..W', '..KKK..KKK.W'];
  const HAT = ['....HHH.....', '...HHHHH....', '...hhhhh....', '.HHHHHHHHH..'];
  const GHOST = ['...gggggg...', '..gggggggg..', '.gggggggggg.', '.ggEggggEgg.', '.ggEggggEgg.', '.gggggggggg.', '.gggggOOggg.', '.gggggggggg.', '.gggggggggg.', '.gggggggggg.', '.g.gg..gg.g.'];
  const PAL = {
    normal: { H: s, h: a, S: C.skin, E: s, G: C.dirt, T: C.tunic, t: C.tunicdk, B: C.bark, P: C.pants, Q: C.pantsdk, K: s, W: C.bark },
    char: { H: '#120d0a', h: '#3a302a', S: '#1a1411', E: '#f3e6a6', G: '#15100d', T: '#1d1713', t: '#130f0c', B: '#231b16', P: '#1a1410', Q: '#100c09', K: '#0c0907', W: '#2a211b' },
    ghost: { g: '#eef4f7', E: s, O: mix(s, '#eef4f7', 0.6), H: s, h: a },
  };
  function walkerMap(f, front) {
    if (front) return FRONT.slice();
    const mm = BODY.concat(LEGS[f]).map((row) => row.split(''));
    const sx = STICK[f];
    for (let y = 5; y <= 16; y++) mm[y][sx] = 'W';
    for (let x = 8; x < sx; x++) mm[8][x] = 't';
    mm[9][sx - 1] = 'S';
    return mm.map((r) => r.join(''));
  }
  // o: { frame, lift (px, multiple of 10), l (0..1 greet amount), front, pal, hat, shadow, alpha, scale }
  function drawWalker(c, x, y, o) {
    o = o || {};
    const pal = o.pal || 'normal', P = PAL[pal], sc = o.scale || 1;
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.translate(x, y);
    if (sc !== 1 || o.rot) { c.translate(60, 85); c.rotate(((o.rot || 0) * Math.PI) / 180); c.scale(sc, sc); c.translate(-60, -85); }
    if (o.shadow !== false) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(10, 168, 100, 10); }
    const f = o.frame || 0;
    c.drawImage(spr('w-' + pal + '-' + (o.front ? 'front' : f), walkerMap(f, o.front), P, 10), 0, 0);
    const lift = o.lift || 0, l = o.l || 0;
    if (lift >= 10) {
      c.fillStyle = P.T;
      const ax = o.front ? 10 : 80;
      c.fillRect(ax, 50 - lift, 10, 30 + lift + (o.front ? 10 : 0));
      c.fillStyle = P.S;
      c.fillRect(ax, 40 - lift, 10, 10);
    }
    if (o.hat !== false) {
      c.save();
      c.translate(0, -lift);
      c.translate(50, 35); c.rotate((-14 * l * Math.PI) / 180); c.translate(-50, -35);
      c.drawImage(spr('hat-' + pal, HAT, P, 10), 0, 0);
      c.restore();
    }
    c.restore();
  }
  function drawHat(c, x, y, rot, pal) {
    c.save(); c.translate(x + 50, y + 35); c.rotate(((rot || 0) * Math.PI) / 180); c.translate(-50, -35);
    c.drawImage(spr('hat-' + (pal || 'normal'), HAT, PAL[pal || 'normal'], 10), 0, 0);
    c.restore();
  }
  function drawGhost(c, x, y, lift, l, alpha) {
    c.save(); c.globalAlpha = alpha;
    c.drawImage(spr('ghost', GHOST, PAL.ghost, 10), x, y + 40);
    if (lift >= 10) { c.fillStyle = '#eef4f7'; c.fillRect(x + 100, y + 70 - lift, 10, 40 + lift); }
    c.save(); c.translate(x + 50, y + 35 - lift); c.rotate((-14 * l * Math.PI) / 180); c.translate(-50, -35);
    c.drawImage(spr('hat-normal', HAT, PAL.normal, 10), 0, 0);
    c.restore();
    c.restore();
  }
  // The hat lift: up quickly, hold, down. Returns 0..1.
  function greetCurve(u) {
    if (u <= 0 || u >= 1.45) return 0;
    return u < 0.35 ? 1 - Math.pow(1 - u / 0.35, 3) : u > 1.1 ? 1 - Math.pow((u - 1.1) / 0.35, 3) : 1;
  }

  // ---------- pixel font (5x7) ----------
  const FONT = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'], J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
    K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
    O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], 3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..#..'], ',': ['.....', '.....', '.....', '.....', '.....', '..#..', '.#...'],
    '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'], '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
    '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'], ':': ['.....', '..#..', '.....', '.....', '.....', '..#..', '.....'],
    '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'], "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  };
  const textWidth = (str, p) => str.length * 6 * p - p;
  function text(c, str, x, y, p, col, align, shadow) {
    str = String(str).toUpperCase();
    let x0 = align === 'left' ? x : align === 'right' ? x - textWidth(str, p) : x - textWidth(str, p) / 2;
    x0 = Math.round(x0);
    const pass = (dx, dy, colr) => {
      c.fillStyle = colr;
      for (let i = 0; i < str.length; i++) {
        const gl = FONT[str[i]];
        if (!gl) continue;
        for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (gl[r][k] === '#') c.fillRect(x0 + (i * 6 + k) * p + dx, y + r * p + dy, p, p);
      }
    };
    if (shadow) pass(Math.max(2, p / 2), Math.max(2, p / 2), shadow);
    pass(0, 0, col);
  }
  function bubble(c, x, y, ch) {
    const map = ['.WWWWWWW.', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', '.WWWWWWW.', '..WW.....', '..W......'];
    const o = { W: '#fbf8ee' };
    c.fillStyle = s;
    c.drawImage(spr('bubble-o', map, { W: s }, 8), x - 4, y - 4);
    c.drawImage(spr('bubble-i', map, o, 8), x, y);
    text(c, ch, x + 36, y + 10, 7, s);
  }

  // ---------- the world ----------
  let L = null, scratch = null;
  const hillY = (x) => Math.round((735 + 28 * Math.sin((x * Math.PI) / 480) + 18 * Math.sin((x * Math.PI) / 320 + 1)) / 10) * 10;
  function poly(ctx, pts, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fill();
  }
  function build() {
    if (L) return L;
    const r = rng(7), wraps = [-W, 0, W];
    const strip = () => { const cv = canvas(W, H); return [cv, cv.getContext('2d')]; };
    const [cl, clx] = strip();
    const cm = ['....CCCC....', '..CCCCCCCC..', 'CCCCCCCCCCCC', '.cccccccccc.'];
    for (let i = 0; i < 5; i++) {
      const p = 14 + Math.round(r() * 3) * 2, x = Math.round(i * 384 + r() * 180), y = Math.round((70 + r() * 300) / p) * p;
      for (const o of wraps) paint(clx, cm, { C: C.cloud, c: C.cloudsh }, x + o, y, p);
    }
    const [mt, mtx] = strip();
    for (let i = 0; i < 5; i++) {
      const cx = Math.round((i * 384 + r() * 200) / 10) * 10, st = 20, sw = 20 + Math.round(r() * 2) * 10, n = 9 + Math.round(r() * 7), base = 790, top = base - n * st;
      const full = [], sh = [], cap = [];
      let x = cx - n * sw, y = base;
      full.push([x, y]);
      for (let k = 0; k < n; k++) { y -= st; full.push([x, y]); x += sw; full.push([x, y]); }
      sh.push([x, y]);
      for (let k = 0; k < n; k++) { x += sw; full.push([x, y]); sh.push([x, y]); y += st; full.push([x, y]); sh.push([x, y]); }
      sh.push([cx, base]);
      let px = cx - 3 * sw, py = top + 3 * st;
      cap.push([px, py]);
      for (let k = 0; k < 3; k++) { py -= st; cap.push([px, py]); px += sw; cap.push([px, py]); }
      for (let k = 0; k < 3; k++) { px += sw; cap.push([px, py]); py += st; cap.push([px, py]); }
      cap.push([cx + 2 * sw, py], [cx + 2 * sw, top + 2 * st], [cx - 2 * sw, top + 2 * st], [cx - 2 * sw, top + 3 * st]);
      for (const o of wraps) {
        const sft = (pts) => pts.map(([u, v]) => [u + o, v]);
        poly(mtx, sft(full), C.far); poly(mtx, sft(sh), C.farsh); poly(mtx, sft(cap), C.farsnow);
      }
    }
    const [hl, hlx] = strip();
    const hp = [[0, 900]];
    for (let x = 0; x <= W; x += 20) hp.push([x, hillY(x)], [x + 20, hillY(x)]);
    hp.push([W + 20, 900]);
    poly(hlx, hp, C.hill);
    const tree = ['...AAA...', '..AAAAA..', '.AAABAAA.', 'AAAAAAABA', 'AABAAAAAA', 'AAAAABAAA', '.AAAAAAA.', '..AAAAA..', '....T....', '....T....', '...TTT...'];
    const tpal = { A: C.hilltree, B: mix(C.hilltree, a, 0.65), T: mix(C.bark, C.hill, 0.55) };
    for (let i = 0; i < 8; i++) {
      const x = Math.round((i * 240 + r() * 120) / 10) * 10, p = r() < 0.5 ? 9 : 11;
      for (const o of wraps) paint(hlx, tree, tpal, x + o, hillY(x + 4 * p) + 20 - 11 * p, p);
    }
    const rows = ['.L...L..', 'LLGLLGLL', 'GGGGGGGG', 'GGDGGGDG'];
    for (let y = 0; y < 19; y++) { let row = ''; for (let x = 0; x < 8; x++) { const q = r(); row += q < 0.1 ? 'd' : q < 0.13 ? 's' : 'D'; } rows.push(row); }
    const tile = spr('ground-tile', rows, { L: C.leaflt, G: C.leaf, D: C.dirt, d: C.dirtdk, s: C.stone }, 10);
    const gs = canvas(W + 160, 230), gsx = gs.getContext('2d');
    for (let x = 0; x < W + 160; x += 80) gsx.drawImage(tile, x, 0);
    const [dc, dcx] = strip();
    const fl = ['.F.', 'FYF', '.F.', '.l.'], tu = ['L.L.L', 'LLLLL'], ro = ['.SSS.', 'SSSSs'];
    const dpal = { F: a, Y: C.dirt, l: C.leafdk, L: C.leafdk, S: C.stone, s: C.stonedk };
    for (let i = 0; i < 14; i++) {
      const x = Math.round((i * 137 + r() * 90) / 10) * 10, k = r();
      for (const o of wraps) {
        if (k < 0.45) paint(dcx, fl, dpal, x + o, 820, 10);
        else if (k < 0.8) paint(dcx, tu, dpal, x + o, 840, 10);
        else paint(dcx, ro, dpal, x + o, 840, 10);
      }
    }
    // Night sky: stars, moon, fireflies.
    const rs = rng(91), stars = [];
    for (let n = 0; n < 44; n++) stars.push({ x: snap(rs() * 1900), y: snap(30 + rs() * 520), w: rs() < 0.25 ? 20 : 10 });
    const rf = rng(19), flies = [];
    for (let i = 0; i < 16; i++) flies.push({ bx: rf() * 2000, by: 640 + rf() * 190, ph: rf() * 6 });
    const moon = spr('moon', ['....MMMM....', '..MMMMMMMM..', '.MMMMMMmMMM.', '.MMmMMMMMMM.', 'MMMMMMMMMMMM', 'MMMMMMMMmmMM', 'MMMMMMMMmmMM', 'MMmmMMMMMMMM', '.MMmmMMMMMM.', '.MMMMMMMMMM.', '..MMMMMMMM..', '....MMMM....'], { M: a, m: mix(a, g, 0.72) }, 12);
    scratch = canvas(W, H);
    L = { cl, mt, hl, gs, dc, stars, flies, moon };
    return L;
  }
  function layer(c, img, x, y) { x = Math.round(x); c.drawImage(img, x, y); c.drawImage(img, x + W, y); }
  function drawLand(c, pos, camY) {
    const off = (v, mod) => -((((pos * v) / V.near) % mod) + mod) % mod;
    layer(c, L.cl, off(V.cloud, W), Math.round(camY * 0.7));
    layer(c, L.mt, off(V.far, W), Math.round(camY * 0.55));
    layer(c, L.hl, off(V.mid, W), Math.round(camY * 0.8));
    c.drawImage(L.gs, Math.round(off(V.near, 80)), 850 + Math.round(camY));
    layer(c, L.dc, off(V.near, W), Math.round(camY));
  }
  function drawSky(c, night, cols) {
    const sky = mix(C.skyN, cols ? cols[0] : C.sky, night), lo = mix(C.skyloN, cols ? cols[1] : C.skylo, night);
    const bands = [[0, 0.46, sky], [0.46, 0.58, mix(sky, lo, 0.66)], [0.58, 0.66, mix(sky, lo, 0.33)], [0.66, 1, lo]];
    for (const [y0, y1, col] of bands) { c.fillStyle = col; c.fillRect(0, Math.round(y0 * H), W, Math.ceil((y1 - y0) * H)); }
  }
  function drawStars(c, t, amt, moon) {
    if (amt <= 0) return;
    L.stars.forEach((st, i) => {
      c.globalAlpha = clamp(amt * (0.6 + 0.4 * Math.sin(t * 1.7 + i * 1.3)));
      c.fillStyle = a; c.fillRect(st.x, st.y, st.w, st.w);
    });
    c.globalAlpha = 1;
    if (moon) {
      c.save(); c.globalAlpha = amt;
      const grd = c.createRadialGradient(moon.x + 72, moon.y + 72, 10, moon.x + 72, moon.y + 72, 230);
      grd.addColorStop(0, 'rgba(243,230,166,.42)'); grd.addColorStop(1, 'rgba(243,230,166,0)');
      c.fillStyle = grd; c.fillRect(moon.x - 160, moon.y - 160, 470, 470);
      c.drawImage(L.moon, Math.round(moon.x), Math.round(moon.y));
      c.restore();
    }
  }
  function drawFlies(c, t, amt) {
    L.flies.forEach((f) => {
      const x = (((f.bx - 140 * t) % 2000) + 2000) % 2000 - 40 + 30 * Math.sin(t * 0.9 + f.ph), y = f.by + 22 * Math.sin(t * 1.3 + f.ph);
      c.globalAlpha = clamp(amt * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.4 + f.ph))));
      c.fillStyle = a; c.fillRect(snap(x), snap(y), 10, 10);
    });
    c.globalAlpha = 1;
  }

  // ---------- particles ----------
  // Deterministic burst: n bits from (x, y) at t0, flung with gravity, gone after life.
  function burst(c, t, t0, x, y, o) {
    const age = t - t0;
    if (age < 0 || age > (o.life || 0.8)) return;
    const n = o.n || 14, sp = o.spread || 300, up = o.up || 500, gr = o.g || 1400, sz = o.size || 10;
    c.fillStyle = o.color || C.stone;
    for (let i = 0; i < n; i++) {
      const hs = hash(i + (o.seed || 0) * 97), hv = hash(i * 3.3 + (o.seed || 0) * 13 + 1);
      const vx = (hs - 0.5) * 2 * sp, vy = up * (0.5 + 0.5 * hv);
      const px = x + vx * age, py = y - vy * age + 0.5 * gr * age * age;
      if (o.floor != null && py > o.floor) continue;
      c.globalAlpha = o.fade ? clamp(1 - age / (o.life || 0.8)) : 1;
      c.fillRect(snap(px, sz), snap(py, sz), sz, sz);
    }
    c.globalAlpha = 1;
  }
  // Puffs of smoke or dust that grow and fade.
  function puffs(c, t, t0, x, y, o) {
    const age = t - t0, life = o.life || 1.6;
    if (age < 0 || age > life) return;
    const n = o.n || 8;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + hash(i + (o.seed || 0)) * 0.6, d = (o.reach || 140) * ease.out(clamp(age / life)) * (0.6 + 0.4 * hash(i * 7 + 2));
      const px = x + Math.cos(ang) * d * 1.6, py = y + Math.sin(ang) * d * 0.5 - (o.rise || 60) * age;
      const sz = snap((o.size || 50) * (0.6 + age / life), 10);
      c.globalAlpha = clamp((1 - age / life) * (o.alpha || 0.85));
      c.fillStyle = o.color || '#cfc8b8';
      c.fillRect(snap(px - sz / 2), snap(py - sz / 2), sz, sz);
    }
    c.globalAlpha = 1;
  }

  // ---------- per-episode motion ----------
  // An episode's "stops" are [t0, t1] spans where the walker stands still (ramping 0.4 s either side).
  function speedAt(ep, t) {
    if (ep.speed) return ep.speed(t);
    let v = 1;
    for (const [t0, t1] of ep.stops || []) {
      if (t > t0 - 0.4 && t < t0) v *= (t0 - t) / 0.4;
      else if (t >= t0 && t <= t1) v = 0;
      else if (t > t1 && t < t1 + 0.4) v *= (t - t1) / 0.4;
    }
    return v;
  }
  const DT = 1 / 240;
  function table(ep) {
    if (ep._tab) return ep._tab;
    const n = Math.ceil(31 / DT), pos = new Float64Array(n + 1), ph = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) { const v = speedAt(ep, (i - 0.5) * DT); pos[i] = pos[i - 1] + v * V.near * DT; ph[i] = ph[i - 1] + v * DT; }
    ep._tab = { pos, ph };
    return ep._tab;
  }
  function lookup(arr, t) { const i = clamp(t / DT, 0, arr.length - 1.001), k = Math.floor(i); return lerp(arr[k], arr[k + 1], i - k); }
  function greetAt(ep, t) {
    let l = 0, h = 1;
    for (const gr of ep.greets || []) {
      const v = greetCurve(t - gr.t);
      if (v > l) { l = v; h = gr.h || 1; }
    }
    return { l, lift: Math.round(5 * l * h) * 10 };
  }
  function state(ep, t) {
    const tab = table(ep);
    const S = {
      t, ep,
      pos: lookup(tab.pos, t), phase: lookup(tab.ph, t), speed: speedAt(ep, t),
      at: (T) => lookup(tab.pos, T) + 950, // world x that sits under the walker at time T
    };
    S.sx = (wx) => Math.round(wx - S.pos);
    S.frame = S.speed > 0.05 ? Math.floor(S.phase * 8) % 4 : 1;
    S.greet = greetAt(ep, t);
    return S;
  }
  function freshOf(ep) {
    if (ep.fresh === false) return null;
    const f = Object.assign({ t0: 26.8, stop: 600, v: 460 }, typeof ep.fresh === 'function' ? ep.fresh(state(ep, 30)) : ep.fresh || {});
    f.arrive = f.t0 + (f.stop + 160) / f.v;
    return f;
  }
  function shakeAt(ep, t) {
    let dx = 0, dy = 0;
    for (const [t0, amp] of ep.shakes || []) {
      const u = t - t0;
      if (u < 0 || u > 0.7) continue;
      const k = amp * 24 * (1 - u / 0.7);
      dx += Math.sin(u * 83) * k; dy += Math.cos(u * 71) * k;
    }
    return [snap(dx, 4), snap(dy, 4)];
  }

  // ---------- one frame ----------
  function frame(c, ep, t) {
    build();
    const S = state(ep, t);
    S.night = ep.night ? ep.night(t, S) : 0;
    S.camY = ep.camY ? ep.camY(t, S) : 0;
    c.save();
    c.imageSmoothingEnabled = false;
    const [shx, shy] = shakeAt(ep, t);
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    if (shx || shy) { c.translate(W / 2 + shx, H / 2 + shy); c.scale(1.05, 1.05); c.translate(-W / 2, -H / 2); }
    drawSky(c, S.night, ep.sky);
    drawStars(c, t, S.night, ep.moon === false ? null : { x: 1650, y: 120 + 400 * (1 - S.night) });
    const tints = [];
    if (S.night > 0) tints.push([C.night, S.night * 0.62]);
    if (ep.tint) tints.push(ep.tint(t, S));
    if (tints.length) {
      const sc = scratch.getContext('2d');
      sc.imageSmoothingEnabled = false;
      sc.clearRect(0, 0, W, H);
      drawLand(sc, S.pos, S.camY);
      sc.globalCompositeOperation = 'source-atop';
      for (const [col, al] of tints) { sc.globalAlpha = al; sc.fillStyle = col; sc.fillRect(0, 0, W, H); }
      sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
      c.drawImage(scratch, 0, 0);
      if (ep.flies && S.night > 0) drawFlies(c, t, S.night);
    } else drawLand(c, S.pos, S.camY);
    if (ep.back) ep.back(c, t, S);
    if (!ep.hide || !ep.hide(t, S)) {
      const o = Object.assign({ frame: S.frame, lift: S.greet.lift, l: S.greet.l }, ep.walker ? ep.walker(t, S) : {});
      drawWalker(c, WX + (o.dx || 0), GY - 170 + (o.dy || 0), o);
    }
    if (ep.front) ep.front(c, t, S);
    // The ghost: rises, lifts its hat once, fades.
    if (ep.ghost) {
      const gh = ep.ghost, u = t - gh.t0;
      if (u >= 0 && u <= 4.4) {
        const al = clamp(u / 0.6) * (u > 3.6 ? clamp((4.4 - u) / 0.8) : 1) * 0.9;
        const gl = greetCurve(u - 1.6);
        drawGhost(c, snap(gh.x + 24 * Math.sin(u * 2.2)), snap(gh.y - 60 * u), Math.round(5 * gl) * 10, gl, al);
      }
    }
    const f = freshOf(ep);
    if (f && t >= f.t0) {
      const x = Math.min(-160 + f.v * (t - f.t0), f.stop), walking = x < f.stop;
      const gl = greetCurve(t - f.arrive - 0.3);
      drawWalker(c, snap(x), GY - 170, { frame: walking ? Math.floor(t * 8) % 4 : 1, lift: Math.round(5 * gl) * 10, l: gl });
    }
    if (ep.top) ep.top(c, t, S);
    c.restore();
    overlays(c, ep, t);
  }
  function overlays(c, ep, t) {
    if (t > 0.3 && t < 4.2) {
      const u = t - 0.3, slide = u < 0.3 ? (1 - ease.out(u / 0.3)) * -260 : t > 3.9 ? ease.in((t - 3.9) / 0.3) * -260 : 0;
      const y = 80 + Math.round(slide / 10) * 10;
      text(c, 'De eeuwige wandelaar', W / 2, y, 10, a, 'center', s);
      text(c, 'Aflevering ' + ep.n + ': ' + ep.title, W / 2, y + 110, 6, a, 'center', s);
    }
    if (t >= 25) {
      const u = t - 25, bounce = u < 0.35 ? Math.round(Math.sin((u / 0.35) * Math.PI) * -4) * 10 : 0;
      text(c, 'Einde.', W / 2, 300 + bounce, 22, a, 'center', s);
      if (t >= 27) text(c, ep.coda || 'Of toch niet?', W / 2, 500, 7, a, 'center', s);
    }
  }

  // ---------- sound plan (pure data; audio.js turns it into samples) ----------
  function soundPlan(ep) {
    const ev = (ep.sfx || []).map((e) => ({ t: e[0], type: e[1], dur: e[2], p: e[3] }));
    (ep.greets || []).forEach((gr, i) => ev.push({ t: gr.t, type: 'greet', p: gr.pitch != null ? gr.pitch : i % 3 }));
    let last = -1;
    for (let t = 0; t < DUR; t += DT) {
      const S = state(ep, t);
      if (S.speed < 0.5) { last = -1; continue; }
      const f = Math.floor(S.phase * 8) % 4;
      if (f !== last && (f === 0 || f === 2) && !(ep.hide && ep.hide(t, S))) ev.push({ t, type: 'step' });
      last = f;
    }
    if (ep.ghost) ev.push({ t: ep.ghost.t0 + 0.1, type: 'woo' }, { t: ep.ghost.t0 + 1.6, type: 'greet', p: 4 });
    ev.push({ t: 25, type: 'sad' });
    const f = freshOf(ep);
    if (f) {
      for (let t = f.t0; t < f.arrive; t += 0.25) ev.push({ t, type: 'step' });
      ev.push({ t: f.arrive + 0.3, type: 'greet', p: 0 });
    }
    return { events: ev.sort((x, y) => x.t - y.t), music: ep.music || [[0, 30]] };
  }

  const M = {
    W, H, GY, WX, DUR, FPS, V, C, mix, clamp, lerp, ease, snap, hash, rng,
    paint, spr, text, textWidth, bubble, drawWalker, drawHat, drawGhost, walkerMap, PAL, greetCurve,
    burst, puffs, frame, soundPlan, state, episodes: [],
  };
  root.MANNETJE = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
