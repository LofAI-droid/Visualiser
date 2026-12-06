// KEREL — een cool mannetje in zandanimatie (sand on glass), 30 s.
// Hij wandelt binnen, kijkt de kijker aan, laat zijn zonnebril zakken en duwt hem terug,
// draait aan het rad van de jukebox en danst de bekende moves van vijf jaren-80/50-iconen.
// Na een paar seconden dansen vijf andere figuren synchroon mee.
// Alles is een pure functie van de tijd t, zodat speler en renderer exact hetzelfde beeld maken.
(function (root) {
  'use strict';
  const W = 1920, H = 1080, FPS = 30, DUR = 30;
  // The current episode: set by use(ep) before every frame / sound plan.
  let EP = null, BEAT = 60 / 118, SEC = [], HITS = [], INTRO_LIGHT = [];
  function use(ep) {
    if (EP === ep) return;
    EP = ep; BEAT = 60 / ep.bpm; HITS = ep.hits; INTRO_LIGHT = ep.intro;
    SEC = [13.0]; for (let i = 1; i <= 5; i++) SEC.push(13.0 + i * 6 * BEAT); // six beats per dance
  }
  const DARK = '#2b1a0f';
  const FOOT = 960, HIPY = FOOT - 255;
  const JUKE = { x: 1500, y: FOOT, s: 1 };

  // ---------- maths ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = { io: (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)), out: (u) => 1 - (1 - u) * (1 - u), in: (u) => u * u, smooth: (u) => u * u * (3 - 2 * u) };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const snapU = (u) => (u < 0.3 ? ease.io(u / 0.3) : 1); // a sharp 80s move: hit the pose early in the beat
  const d2r = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const dir = (a) => [Math.sin(a * d2r), Math.cos(a * d2r)]; // 0 = straight down, +90 = pointing right
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mixCol(a, b, u) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join('');
  }

  // ---------- the body ----------
  const L = { torso: 170, neck: 30, headR: 48, ua: 108, fa: 100, th: 130, sh: 125, sw: 46, hw: 24 };
  const BASE = { x: 0, y: 0, torso: 0, head: 0, hs: 0, face: 0, la1: -8, la2: 4, ra1: 8, ra2: -4, ll1: -4, ll2: 0, rl1: 4, rl2: 0, gl: 0, brow: 0, wink: 0, toe: 0, sx: 1, rT: null, lT: null, rBend: 1, lBend: -1, finger: 0, smile: 0,
    comb: 0, bubble: 0, splat: 0, tongue: 0, horns: 0, browL: 0, browR: 0, glint: -1, robo: 0, chew: 0 };
  const EXTRA = ['comb', 'bubble', 'splat', 'tongue', 'horns', 'browL', 'browR', 'glint', 'robo', 'chew'];
  function ik(S, T, l1, l2, sign) {
    const dx = T[0] - S[0], dy = T[1] - S[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.5), a = Math.atan2(dy, dx);
    const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ang = a + sign * A;
    return [add(S, [Math.cos(ang) * l1, Math.sin(ang) * l1]), add(S, [Math.cos(a) * d, Math.sin(a) * d])];
  }
  function pts(p) {
    p = Object.assign({}, BASE, p);
    const hip = [p.x, p.y], T = p.torso * d2r, up = [Math.sin(T), -Math.cos(T)], rt = [Math.cos(T), Math.sin(T)];
    const w = 1 - 0.7 * Math.abs(p.face);
    const neck = add(hip, mul(up, L.torso));
    const sL = add(neck, mul(rt, -L.sw * w)), sR = add(neck, mul(rt, L.sw * w));
    const hpL = add(hip, mul(rt, -L.hw * w)), hpR = add(hip, mul(rt, L.hw * w));
    const Hd = (p.torso + p.head) * d2r, hu = [Math.sin(Hd), -Math.cos(Hd)];
    const head = add(add(neck, mul(hu, L.neck + L.headR)), mul(rt, p.hs));
    let eL, hL, eR, hR;
    if (p.rT) [eR, hR] = ik(sR, p.rT, L.ua, L.fa, p.rBend); else { eR = add(sR, mul(dir(p.ra1), L.ua)); hR = add(eR, mul(dir(p.ra1 + p.ra2), L.fa)); }
    if (p.lT) [eL, hL] = ik(sL, p.lT, L.ua, L.fa, p.lBend); else { eL = add(sL, mul(dir(p.la1), L.ua)); hL = add(eL, mul(dir(p.la1 + p.la2), L.fa)); }
    const kL = add(hpL, mul(dir(p.ll1), L.th)), fL = add(kL, mul(dir(p.ll1 + p.ll2), L.sh));
    const kR = add(hpR, mul(dir(p.rl1), L.th)), fR = add(kR, mul(dir(p.rl1 + p.rl2), L.sh));
    const o = { hip, neck, sL, sR, hpL, hpR, head, eL, hL, eR, hR, kL, fL, kR, fR, face: p.face, gl: p.gl, brow: p.brow, wink: p.wink, toe: p.toe, sx: p.sx, tilt: p.torso + p.head, finger: p.finger, smile: p.smile };
    for (const k of EXTRA) o[k] = p[k];
    return o;
  }
  function mixP(A, B, u) {
    const o = {};
    for (const k in A) o[k] = Array.isArray(A[k]) ? [lerp(A[k][0], B[k][0], u), lerp(A[k][1], B[k][1], u)] : lerp(A[k], B[k], u);
    return o;
  }
  function mirror(p) {
    const o = Object.assign({}, p);
    for (const k of ['torso', 'head', 'hs', 'face', 'la1', 'la2', 'ra1', 'ra2', 'll1', 'll2', 'rl1', 'rl2']) if (o[k] != null) o[k] = -o[k];
    return o;
  }

  // ---------- poses ----------
  function walk(ph, dirn, amp) {
    amp = amp == null ? 1 : amp;
    const s = Math.sin(ph), c = Math.cos(ph);
    const p = { face: 1, torso: 3, ll1: 26 * s * amp, rl1: -26 * s * amp, ll2: -40 * Math.max(0, c) * amp, rl2: -40 * Math.max(0, -c) * amp, la1: -20 * s * amp, ra1: 20 * s * amp, la2: 18, ra2: 18, y: 5 * Math.abs(s) * amp };
    return dirn < 0 ? mirror(p) : p;
  }
  const front = (o) => Object.assign({ face: 0 }, o);
  const COOL = { face: 0, torso: -3, head: 6, la1: -10, la2: 2, ra1: 28, ra2: 105, ll1: -9, rl1: 9, finger: 1, smile: 1 };

  // The five dances, each six beats; b = beats into the dance.
  function elvis(b) {
    const k = Math.floor(b), u = b - k, q = Math.sin(b * Math.PI * 4);
    const up = k % 2 === 0 ? lerp(40, 158, snapU(u)) : lerp(158, 40, snapU(u));
    return pts({ face: 0.15, torso: 5 * Math.sin(b * Math.PI), head: -6, x: 12 * Math.sin(b * Math.PI * 2), ll1: -18, ll2: 12 + 14 * q, rl1: 18, rl2: -12 + 14 * q, la1: -38, la2: 118, ra1: up, ra2: -8, finger: 1, smile: 1 });
  }
  function bangles(b) {
    const k = Math.floor(b), u = snapU(b - k), A = k % 2 === 0;
    const ra2 = A ? lerp(-90, 90, u) : lerp(90, -90, u), la2 = A ? lerp(-90, 90, u) : lerp(90, -90, u);
    const hs = A ? lerp(14, -14, u) : lerp(-14, 14, u), ph = b * Math.PI, s = Math.sin(ph);
    return pts({ face: 1, ra1: 92, ra2, la1: -92, la2, hs, ll1: 12 * s, rl1: -12 * s, ll2: -16 * Math.max(0, Math.cos(ph)), rl2: -16 * Math.max(0, -Math.cos(ph)), torso: 2 });
  }
  const VOGUE = [[[66, -262], [-66, -262]], [[40, -335], [-20, -205]], [[195, -255], [-55, -305]], [[15, -308], [-175, -150]], [[115, -195], [-115, -195]], [[62, -262], [-185, -300]]];
  function vogue(b) {
    const k = Math.min(5, Math.floor(b)), u = snapU(b - k), prev = VOGUE[(k + 5) % 6], cur = VOGUE[k];
    const sway = k % 2 ? 1 : -1;
    const legs = { ll1: -10 + 6 * sway, ll2: sway > 0 ? 14 : 0, rl1: 10 + 6 * sway, rl2: sway < 0 ? -14 : 0 };
    const mk = (f, sg) => pts(Object.assign({ face: 0, rT: f[0], lT: f[1], rBend: -1, lBend: 1, head: 8 * sg, torso: 5 * sg, x: 10 * sg, smile: 1 }, legs));
    return mixP(mk(prev, -sway), mk(cur, sway), u);
  }
  const lerpPose = (A, B, u) => { const o = {}; for (const k in B) o[k] = A[k] == null ? B[k] : lerp(A[k], B[k], u); return o; };
  function prince(b) {
    const stand = { face: 0, ra1: 30, ra2: 95, la1: -30, la2: -95, ll1: -3, rl1: 3, y: 0 };
    const split = { face: 0, ra1: 160, ra2: 0, la1: -160, la2: 0, ll1: -82, rl1: 82, ll2: 0, rl2: 0, y: 212, head: -10 };
    const reach = { face: 0, ra1: 175, ra2: 0, la1: -40, la2: 120, ll1: -6, rl1: 6, head: 8, y: 0, torso: -4 };
    let p;
    if (b < 1.5) { const a = 360 * ease.io(b / 1.5); p = Object.assign({}, stand, { sx: Math.cos(a * d2r) }); }
    else if (b < 2.3) p = lerpPose(stand, split, ease.out((b - 1.5) / 0.8));
    else if (b < 4) p = Object.assign({}, split, { ra1: 160 + 10 * Math.sin(b * Math.PI * 2), la1: -160 - 10 * Math.sin(b * Math.PI * 2) });
    else if (b < 5) p = lerpPose(split, reach, ease.io(b - 4));
    else p = reach;
    if (p.sx != null && Math.abs(p.sx) < 0.1) p.sx = p.sx < 0 ? -0.1 : 0.1;
    return pts(p);
  }
  function mj(b) {
    if (b < 3) {
      const A = { ll1: -6, ll2: 0, rl1: 14, rl2: -34 }, B = { ll1: 14, ll2: -34, rl1: -6, rl2: 0 };
      const fl = Math.floor(b), u = ease.smooth(b - fl), lg = fl % 2 ? lerpPose(B, A, u) : lerpPose(A, B, u);
      return pts(Object.assign({ face: 1, x: -55 * b, torso: 3, la1: -12, la2: 45, ra1: 12, ra2: 45 }, lg));
    }
    const toe = { face: 0, x: -165, toe: 1, y: -28, torso: 6, head: -8, ra1: 172, ra2: 0, la1: -30, la2: 62, ll1: -2, rl1: 2, smile: 1 };
    if (b < 4) {
      const u = b - 3, a = 360 * ease.io(u);
      const p = lerpPose({ face: 1, x: -165, la1: -12, la2: 45, ra1: 12, ra2: 45, ll1: -3, rl1: 3, toe: 0, y: 0 }, toe, ease.in(u));
      p.sx = Math.cos(a * d2r); if (Math.abs(p.sx) < 0.1) p.sx = p.sx < 0 ? -0.1 : 0.1;
      p.face = lerp(1, 0, u);
      return pts(p);
    }
    return pts(Object.assign({}, toe, { head: -8 + 3 * Math.sin(b * 2) }));
  }

  // ---------- the timeline of the main figure ----------
  const glasses = (t) => (t < 5 ? 0 : t < 7.6 ? ease.io(seg(t, 5.0, 5.6)) : 1 - ease.io(seg(t, 7.6, 7.9)));
  function acting(t) {
    const gl = glasses(t), brow = t < 7 ? ease.io(seg(t, 5.8, 6.2)) : 1 - ease.io(seg(t, 7.0, 7.3));
    const wink = Math.sin(Math.PI * seg(t, 6.45, 6.9)), head = -4 * Math.sin(Math.PI * seg(t, 5.4, 7.8));
    const base = { face: 0, gl, brow, wink, head, smile: t > 6.2 ? 1 : 0 };
    const A = pts(base);
    const target = [8, -248 - 14 + 18 * gl];
    const B = pts(Object.assign({}, base, { rT: target, rBend: -1, finger: 1 }));
    const w = t < 7.9 ? ease.io(seg(t, 6.9, 7.45)) : 1 - ease.io(seg(t, 7.95, 8.5));
    return mixP(A, B, w);
  }
  const WHEEL = () => ({ x: JUKE.x, y: JUKE.y - 250, r: 120 });
  function main(t) {
    if (t < 3.2) return { P: pts(walk(t * 2 * Math.PI, 1)), x: lerp(-260, 760, t / 3.2) };
    if (t < 3.9) return { P: mixP(pts(walk(3.2 * 2 * Math.PI, 1)), pts(front({})), ease.io(seg(t, 3.2, 3.9))), x: 760 };
    if (t < 9.4) return { P: EP.gag(t), x: 760 };
    if (t < 10.5) {
      const u = seg(t, 9.4, 10.5), turn = ease.io(seg(t, 9.4, 9.7));
      return { P: mixP(pts(front({})), pts(walk(t * 2 * Math.PI, 1)), turn), x: lerp(760, 1215, ease.smooth(u)) };
    }
    if (t < 11.5) {
      const wh = WHEEL(), x = 1215;
      const ang = t < 10.85 ? 150 : t < 11.2 ? lerp(150, 235, ease.io(seg(t, 10.85, 11.2))) : 235;
      const rim = [wh.x + Math.cos(ang * d2r) * (wh.r - 8) - x, wh.y + Math.sin(ang * d2r) * (wh.r - 8) - HIPY];
      const A = pts({ face: 1 }), B = pts({ face: 1, rT: rim, rBend: 1, torso: 6 });
      const w = t < 11.2 ? ease.io(seg(t, 10.5, 10.85)) : 1 - ease.io(seg(t, 11.2, 11.5));
      return { P: mixP(A, B, w), x };
    }
    if (t < 12.6) {
      const turn = ease.io(seg(t, 11.5, 11.75));
      return { P: mixP(pts({ face: 1 }), pts(walk(t * 2 * Math.PI, -1)), turn), x: lerp(1215, 760, ease.smooth(seg(t, 11.5, 12.6))) };
    }
    if (t < SEC[0]) return { P: mixP(pts(walk(12.6 * 2 * Math.PI, -1)), pts(COOL), ease.io(seg(t, 12.6, 12.95))), x: 760 };
    return { P: dancePts(t), x: 760 };
  }
  function dancePts(t) {
    let k = 0;
    while (k < 4 && t >= SEC[k + 1]) k++;
    const b = Math.min((t - SEC[k]) / BEAT, k === 4 ? 99 : 6);
    const cur = HITS[k].dance(b);
    if (b < 0.35) {
      const prev = k === 0 ? pts(COOL) : HITS[k - 1].dance(6);
      return mixP(prev, cur, ease.io(b / 0.35));
    }
    return cur;
  }
  function wheelRot(t) {
    const r0 = -90 + 72 * 2 + 360; // MADONNA under the pointer at the start
    if (t < 10.85) return r0;
    if (t < 11.2) return r0 + 60 * ease.io(seg(t, 10.85, 11.2));
    const end = -90 + 360 * 5;
    if (t < SEC[0]) { const u = seg(t, 11.2, SEC[0]); return lerp(r0 + 60, end, ease.out(u)); }
    let k = 0;
    while (k < 4 && t >= SEC[k + 1]) k++;
    return end + 72 * (k - 1) + 72 * (k === 0 ? 1 : ease.out(seg(t, SEC[k], SEC[k] + 0.35)));
  }
  function camera(t) {
    const head = [760, HIPY - 248 + 12];
    const zin = ease.io(seg(t, 3.8, 4.9)), zout = ease.io(seg(t, 8.4, 9.4)), z = zin * (1 - zout);
    return { x: lerp(960, head[0], z), y: lerp(540, head[1], z), s: lerp(1, 3.3, z) };
  }
  function jukeboxAt(t) {
    const u = ease.io(seg(t, SEC[1], SEC[1] + 0.8));
    return { x: lerp(JUKE.x, 1745, u), y: lerp(JUKE.y, 330, u), s: lerp(1, 0.38, u) };
  }
  function currentHit(t) { if (t < SEC[0]) return -1; let k = 0; while (k < 4 && t >= SEC[k + 1]) k++; return k; }

  // ---------- sand ----------
  let SAND = null, SPECK = null, SC = null;
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function build() {
    if (SAND) return;
    const r = rng(42);
    SAND = cv(W, H);
    const s = SAND.getContext('2d');
    s.fillStyle = 'rgba(42,26,15,0.95)'; s.fillRect(0, 0, W, H);
    s.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H, rad = 120 + r() * 380, g = s.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(0,0,0,' + (0.12 + r() * 0.16) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      s.fillStyle = g; s.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    s.globalCompositeOperation = 'source-over';
    const cols = ['rgba(70,44,24,.55)', 'rgba(20,12,6,.6)', 'rgba(96,62,34,.4)'];
    for (let i = 0; i < 160000; i++) { s.fillStyle = cols[i % 3]; s.fillRect(r() * W, r() * H, 1 + (r() < 0.2 ? 1 : 0), 1); }
    SPECK = cv(W, H);
    const k = SPECK.getContext('2d');
    for (let i = 0; i < 26000; i++) { k.fillStyle = r() < 0.7 ? 'rgba(43,26,15,.55)' : 'rgba(43,26,15,.25)'; const z = r() < 0.15 ? 2 : 1; k.fillRect(r() * W, r() * H, z, z); }
    SC = cv(W, H);
  }

  // ---------- drawing a figure ----------
  const STYLE_MAIN = { hair: 'quiff', glasses: true };
  function limb(c, a, b, e) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.stroke(); }
  function torsoPath(c, P) {
    const up = [P.neck[0] - P.hip[0], P.neck[1] - P.hip[1]], n = Math.hypot(up[0], up[1]) || 1, u = [up[0] / n, up[1] / n];
    const pad = (p, k) => add(p, mul(u, k));
    c.beginPath();
    const a = pad(P.sL, 6), b = pad(P.sR, 6);
    c.moveTo(a[0] - 8 * Math.sign(P.sR[0] - P.sL[0] || 1), a[1]); c.lineTo(b[0] + 8 * Math.sign(P.sR[0] - P.sL[0] || 1), b[1]);
    c.lineTo(P.hpR[0], P.hpR[1] + 10); c.lineTo(P.hpL[0], P.hpL[1] + 10); c.closePath();
  }
  function figure(c, P, wx, wy, sc, style, phase) {
    c.save();
    c.translate(wx, wy); c.scale(sc * P.sx, sc);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const f = P.face, hr = L.headR;
    if (phase === 'dark') {
      c.strokeStyle = DARK; c.fillStyle = DARK;
      c.lineWidth = 44; limb(c, P.hpL, P.kL, P.fL); limb(c, P.hpR, P.kR, P.fR);
      c.lineWidth = 38; limb(c, P.sL, P.eL, P.hL); limb(c, P.sR, P.eR, P.hR);
      torsoPath(c, P); c.lineWidth = 12; c.fill(); c.stroke();
      c.lineWidth = 34; c.beginPath(); c.moveTo(P.neck[0], P.neck[1]); c.lineTo(P.head[0], P.head[1]); c.stroke();
      c.beginPath(); c.arc(P.head[0], P.head[1], hr + 6, 0, 7); c.fill();
      // hair that sits behind the head
      c.save(); c.translate(P.head[0], P.head[1]); c.rotate(P.tilt * d2r);
      if (style.hair === 'afro') { c.beginPath(); c.arc(0, -10, 74, 0, 7); c.fill(); }
      if (style.hair === 'long') { c.beginPath(); c.ellipse(-f * 8, 10, 62, 84, 0, 0, 7); c.fill(); }
      if (style.hair === 'pony') { c.beginPath(); c.ellipse(-48 - f * 10, 10, 18, 56, 0.3, 0, 7); c.fill(); }
      if (style.hair === 'bob') { c.beginPath(); c.ellipse(0, -4, 60, 60, 0, 0, 7); c.fill(); }
      if (style.hair === 'beehive') { c.beginPath(); c.ellipse(0, -62, 46, 58, 0, 0, 7); c.fill(); }
      if (style.hair === 'mohawk') { c.beginPath(); for (let i = 0; i < 5; i++) { const a = (-150 + i * 30) * d2r; c.moveTo(Math.cos(a) * 30, Math.sin(a) * 30 - 20); c.lineTo(Math.cos(a) * 96, Math.sin(a) * 96 - 20); } c.lineWidth = 16; c.stroke(); }
      if (Math.abs(f) > 0.35) { c.beginPath(); c.arc(Math.sign(f) * (hr - 2), 4, 14, 0, 7); c.fill(); }
      c.restore();
    } else if (phase === 'carve') {
      c.strokeStyle = '#000'; c.fillStyle = '#000';
      c.lineWidth = 32; limb(c, P.hpL, P.kL, P.fL); limb(c, P.hpR, P.kR, P.fR);
      c.lineWidth = 26; limb(c, P.sL, P.eL, P.hL); limb(c, P.sR, P.eR, P.hR);
      torsoPath(c, P); c.fill();
      c.lineWidth = 22; c.beginPath(); c.moveTo(P.neck[0], P.neck[1]); c.lineTo(P.head[0], P.head[1]); c.stroke();
      c.beginPath(); c.arc(P.head[0], P.head[1], hr, 0, 7); c.fill();
      c.save(); c.translate(P.head[0], P.head[1]); c.rotate(P.tilt * d2r);
      if (Math.abs(f) > 0.35) { c.beginPath(); c.arc(Math.sign(f) * (hr - 2), 4, 9, 0, 7); c.fill(); }
      c.restore();
      if (P.horns > 0.5) { // rock horns: index and pinky up
        c.lineWidth = 9;
        for (const dx of [-11, 11]) { c.beginPath(); c.moveTo(P.hR[0] + dx, P.hR[1] - 4); c.lineTo(P.hR[0] + dx * 1.3, P.hR[1] - 36); c.stroke(); }
      } else if (P.finger > 0.5) { // a pointing / snapping finger
        const d = [P.hR[0] - P.eR[0], P.hR[1] - P.eR[1]], n = Math.hypot(d[0], d[1]) || 1;
        c.lineWidth = 10; c.beginPath(); c.moveTo(P.hR[0], P.hR[1]); c.lineTo(P.hR[0] + (d[0] / n) * 26, P.hR[1] + (d[1] / n) * 26); c.stroke();
      }
    } else {
      c.strokeStyle = DARK; c.fillStyle = DARK;
      // shoes
      for (const [fp, side] of [[P.fL, -1], [P.fR, 1]]) {
        c.save(); c.translate(fp[0], fp[1]);
        if (P.toe > 0.5) { c.beginPath(); c.ellipse(0, -6, 11, 24, 0, 0, 7); c.fill(); }
        else { const sd = Math.abs(f) > 0.5 ? Math.sign(f) : side * 0.6; c.beginPath(); c.ellipse(sd * 14, 6, 28, 11, 0, 0, 7); c.fill(); }
        c.restore();
      }
      // jacket: lapels and a belt
      c.lineWidth = 5;
      const mid = mixP({ a: P.neck }, { a: P.hip }, 0.55).a;
      c.beginPath(); c.moveTo(lerp(P.neck[0], P.sL[0], 0.45), P.neck[1] + 4); c.lineTo(mid[0], mid[1]); c.lineTo(lerp(P.neck[0], P.sR[0], 0.45), P.neck[1] + 4); c.stroke();
      c.lineWidth = 7; c.beginPath(); c.moveTo(P.hpL[0], P.hpL[1] - 6); c.lineTo(P.hpR[0], P.hpR[1] - 6); c.stroke();
      if (P.comb > 0.5) { // a pocket comb
        c.save(); c.translate(P.hR[0], P.hR[1]); c.rotate(-0.2);
        c.fillRect(-34, -16, 68, 9);
        for (let x = -32; x <= 32; x += 7) c.fillRect(x, -8, 3, 13);
        c.restore();
      }
      // face
      c.save(); c.translate(P.head[0], P.head[1]); c.rotate(P.tilt * d2r);
      const prof = Math.abs(f), ex = (k) => f * 22 + k * 18 * (1 - prof);
      const eyes = prof > 0.7 ? [ex(Math.sign(f))] : [ex(-1), ex(1)];
      if (style.glasses) {
        const gy = -12 + P.gl * 18, gh = 18 - 5 * P.gl;
        if (P.gl > 0.15) eyes.forEach((x, i) => {
          const closed = i === 0 && P.wink > 0.5 && eyes.length === 2;
          c.lineWidth = 4;
          if (closed) { c.beginPath(); c.moveTo(x - 9, -10); c.quadraticCurveTo(x, -5, x + 9, -10); c.stroke(); }
          else if (P.robo > 0.5) { c.fillRect(x - 8, -16, 16, 12); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(x - 4, -13, 6, 6); c.restore(); }
          else { c.beginPath(); c.ellipse(x, -10, 8, 5, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(x + f * 2, -10, 3.2, 0, 7); c.fill(); }
        });
        c.lineWidth = 4;
        eyes.forEach((x, i) => { const br = P.brow + (eyes.length === 2 ? (i ? P.browR : P.browL) : Math.max(P.browL, P.browR)); c.beginPath(); c.moveTo(x - 10, -24 - br * 7); c.quadraticCurveTo(x, -28 - br * 10, x + 10, -24 - br * 7); c.stroke(); });
        eyes.forEach((x) => { c.beginPath(); c.roundRect ? c.roundRect(x - 15, gy - gh / 2, 30, gh, 6) : c.rect(x - 15, gy - gh / 2, 30, gh); c.fill(); });
        if (P.glint >= 0 && P.glint <= 1) {
          c.save(); c.beginPath(); eyes.forEach((x) => c.rect(x - 15, gy - gh / 2, 30, gh)); c.clip();
          c.globalCompositeOperation = 'destination-out'; c.lineWidth = 7;
          const gx = lerp(-70, 70, P.glint); c.beginPath(); c.moveTo(gx - 10, gy + 14); c.lineTo(gx + 10, gy - 14); c.stroke();
          c.restore();
        }
        c.lineWidth = 4;
        if (eyes.length === 2) { c.beginPath(); c.moveTo(eyes[0] + 14, gy - 4); c.lineTo(eyes[1] - 14, gy - 4); c.stroke(); }
        else { c.beginPath(); c.moveTo(eyes[0] - 15 * Math.sign(f), gy - 4); c.lineTo(-Math.sign(f) * 30, gy - 8); c.stroke(); }
      } else {
        eyes.forEach((x) => { c.beginPath(); c.arc(x, -8, 4.5, 0, 7); c.fill(); });
      }
      c.lineWidth = 4; const mx = f * 14;
      const carve = (fn) => { c.save(); c.globalCompositeOperation = 'destination-out'; fn(); c.restore(); };
      if (P.tongue > 0.05 || P.chew > 0.05) {
        const open = Math.max(P.tongue, P.chew);
        c.beginPath(); c.ellipse(mx, 24, 13, 4 + 7 * open, 0, 0, 7); c.fill();
        if (P.tongue > 0.05) {
          const tl = 26 * P.tongue;
          c.beginPath(); c.ellipse(mx, 30 + tl / 2, 11, tl / 2 + 5, 0, 0, 7); c.fill();
          carve(() => { c.beginPath(); c.ellipse(mx, 30 + tl / 2, 7, tl / 2 + 1, 0, 0, 7); c.fill(); });
          c.lineWidth = 2.5; c.beginPath(); c.moveTo(mx, 30); c.lineTo(mx, 30 + tl * 0.7); c.stroke();
        }
      } else {
        c.beginPath(); c.moveTo(mx - 11, 24); c.quadraticCurveTo(mx, 28 + 5 * P.smile, mx + 12, 20 - 2 * P.smile); c.stroke();
      }
      if (P.bubble > 2) { // a bubble of chewing gum
        const R = P.bubble;
        c.beginPath(); c.arc(mx, 26 + R * 0.55, R + 5, 0, 7); c.fill();
        carve(() => { c.beginPath(); c.arc(mx, 26 + R * 0.55, R, 0, 7); c.fill(); });
        c.lineWidth = 3.5; c.beginPath(); c.arc(mx - R * 0.35, 26 + R * 0.2, R * 0.4, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
      }
      if (P.splat > 0.05) { // the popped bubble, all over his face
        const k = P.splat, blob = (rr) => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2 * Math.PI, r = rr * (1 + 0.22 * Math.sin(i * 2.7) + 0.12 * Math.cos(i * 5.1)); c.lineTo(Math.cos(a) * r * 1.15, 4 + Math.sin(a) * r * 0.9); } c.closePath(); };
        blob(46 * k + 5); c.fill(); carve(() => { blob(46 * k); c.fill(); });
        c.lineWidth = 3; for (const dx of [-16, 16]) { c.beginPath(); c.arc(dx, -6, 5, 0, 7); c.stroke(); }
        c.beginPath(); c.moveTo(-8, 22); c.quadraticCurveTo(0, 16, 8, 22); c.stroke();
      }
      // hair on top
      if (style.hair === 'quiff') {
        c.beginPath(); c.ellipse(-f * 4, -36, 50, 20, 0, Math.PI, 2 * Math.PI); c.fill();
        c.beginPath(); c.ellipse(12 + f * 22, -54, 30, 16, -0.35, 0, 7); c.fill();
        if (prof < 0.6) { c.fillRect(-hr + 2, -36, 8, 26); c.fillRect(hr - 10, -36, 8, 26); }
      } else if (style.hair === 'cap') {
        c.beginPath(); c.ellipse(0, -30, 52, 26, 0, Math.PI, 2 * Math.PI); c.fill(); c.fillRect(-4 + f * 30, -36, 56 * (f >= 0 ? 1 : -1), 9);
      } else if (style.hair === 'long' || style.hair === 'bob') {
        c.beginPath(); c.ellipse(0, -32, 52, 22, 0, Math.PI, 2 * Math.PI); c.fill();
      } else if (style.hair === 'pony' || style.hair === 'beehive') {
        c.beginPath(); c.ellipse(0, -34, 50, 20, 0, Math.PI, 2 * Math.PI); c.fill();
      } else if (style.hair === 'headband') {
        c.beginPath(); c.ellipse(0, -36, 52, 22, 0, Math.PI, 2 * Math.PI); c.fill(); c.fillRect(-50, -30, 100, 9);
        c.beginPath(); c.moveTo(48, -26); c.lineTo(70, -6); c.lineTo(62, -30); c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  // ---------- the jukebox with its wheel ----------
  function jukebox(c, t, J, phase) {
    c.save(); c.translate(J.x, J.y); c.scale(J.s, J.s);
    const body = () => { c.beginPath(); c.moveTo(-190, 0); c.lineTo(-190, -460); c.arc(0, -460, 190, Math.PI, 2 * Math.PI); c.lineTo(190, 0); c.closePath(); };
    if (phase === 'dark') { c.fillStyle = DARK; c.strokeStyle = DARK; c.lineWidth = 16; body(); c.fill(); c.stroke(); c.restore(); return; }
    if (phase === 'carve') { c.fillStyle = '#000'; body(); c.fill(); c.restore(); return; }
    c.strokeStyle = DARK; c.fillStyle = DARK; c.lineCap = 'round';
    c.lineWidth = 7; c.beginPath(); c.arc(0, -460, 152, Math.PI, 2 * Math.PI); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.arc(0, -460, 118, Math.PI, 2 * Math.PI); c.stroke();
    for (const x of [-168, -150, 150, 168]) { c.beginPath(); c.moveTo(x, -450); c.lineTo(x, -70); c.stroke(); }
    // window with the current record
    c.fillRect(-132, -440, 264, 66);
    const k = currentHit(t);
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.font = 'bold 26px "DejaVu Sans", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(k < 0 ? 'KIES EEN HIT' : '♫ ' + HITS[k].artist, 0, -407);
    c.restore();
    // the wheel
    const R = 120, cy = -250, rot = wheelRot(t);
    c.lineWidth = 8; c.beginPath(); c.arc(0, cy, R, 0, 7); c.stroke();
    c.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const a = (rot - 72 * i - 36) * d2r;
      c.beginPath(); c.moveTo(0, cy); c.lineTo(Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
      const m = (rot - 72 * i) * d2r;
      c.save(); c.translate(Math.cos(m) * R * 0.6, cy + Math.sin(m) * R * 0.6); c.rotate(m + Math.PI / 2);
      const lab = HITS[i].short || HITS[i].artist;
      c.font = 'bold ' + (lab.length > 11 ? 12 : lab.length > 9 ? 13 : 16) + 'px "DejaVu Sans", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(lab, 0, 0);
      c.restore();
    }
    c.beginPath(); c.arc(0, cy, 18, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-16, cy - R - 24); c.lineTo(16, cy - R - 24); c.lineTo(0, cy - R + 6); c.closePath(); c.fill();
    // speaker grille and feet
    c.lineWidth = 5; for (let y = -100; y <= -30; y += 14) { c.beginPath(); c.moveTo(-120, y); c.lineTo(120, y); c.stroke(); }
    c.fillRect(-170, -4, 50, 14); c.fillRect(120, -4, 50, 14);
    c.restore();
  }

  // ---------- one frame ----------
  const BACKUP_X = [170, 430, 1110, 1370, 1630];
  const BSCALE = 0.62, BFOOT = 830;
  function lightAt(t) {
    let cols = INTRO_LIGHT;
    for (let k = 0; k < 5; k++) if (t >= SEC[k] - 0.25) { const u = seg(t, SEC[k] - 0.25, SEC[k] + 0.25), prev = k === 0 ? INTRO_LIGHT : HITS[k - 1].light; cols = prev.map((c0, i) => mixCol(c0, HITS[k].light[i], u)); }
    return cols;
  }
  function frame(c, t, ep) {
    use(ep || EPISODES[0]); build();
    const cam = camera(t), m = main(t), J = jukeboxAt(t), k = currentHit(t);
    const beat = t >= SEC[0] ? (t - SEC[0]) / BEAT : 0, pulse = t >= SEC[0] && t < 29 ? 1 + 0.05 * Math.cos(beat * 2 * Math.PI) : 1;
    const fade = 1 - 0.5 * seg(t, 29.2, 30);
    // the light behind the glass
    const cols = lightAt(t);
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const headScreen = [(m.x + m.P.head[0] - cam.x) * cam.s + 960, (HIPY + m.P.head[1] - cam.y) * cam.s + 540];
    const sg = c.createRadialGradient(headScreen[0], headScreen[1], 0, headScreen[0], headScreen[1], 620 * pulse);
    sg.addColorStop(0, 'rgba(255,250,235,.55)'); sg.addColorStop(1, 'rgba(255,250,235,0)');
    c.fillStyle = sg; c.fillRect(0, 0, W, H);
    // the sand layer
    const s = SC.getContext('2d');
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.filter = 'none';
    s.clearRect(0, 0, W, H); s.drawImage(SAND, 0, 0);
    s.setTransform(cam.s, 0, 0, cam.s, 960 - cam.x * cam.s, 540 - cam.y * cam.s);
    const reveal = (fn) => { // the jukebox is drawn into the sand at the start, sweeping in from its centre
      if (t >= 1.4) return fn();
      s.save(); s.beginPath(); s.arc(J.x, J.y - 300, 520 * ease.out(seg(t, 0.1, 1.4)), 0, 7); s.clip(); fn(); s.restore();
    };
    const blur = (px) => { s.filter = 'blur(' + px + 'px)'; };
    // ground line
    s.globalCompositeOperation = 'destination-out'; blur(2);
    s.strokeStyle = '#000'; s.lineWidth = 5; s.beginPath();
    for (let x = -400; x <= 2400; x += 40) s.lineTo(x, FOOT + 8 + 4 * Math.sin(x * 0.013));
    s.stroke();
    // jukebox
    reveal(() => {
      s.globalCompositeOperation = 'source-over'; blur(1.2); jukebox(s, t, J, 'dark');
      s.globalCompositeOperation = 'destination-out'; blur(1.6); jukebox(s, t, J, 'carve');
      s.globalCompositeOperation = 'source-over'; blur(0.8); jukebox(s, t, J, 'detail');
    });
    // backup dancers, swept free from the bottom up
    if (t >= SEC[1]) {
      const u = ease.out(seg(t, SEC[1], SEC[1] + 0.7));
      s.save(); s.beginPath(); s.rect(-500, BFOOT + 40 - 700 * u, 3000, 800); s.clip();
      for (const bd of EP.backup.map((hair, i) => ({ x: BACKUP_X[i], style: { hair } }))) {
        const wy = BFOOT - 255 * BSCALE;
        s.globalCompositeOperation = 'source-over'; blur(1.2); figure(s, m.P, bd.x, wy, BSCALE, bd.style, 'dark');
        s.globalCompositeOperation = 'destination-out'; blur(1.4); figure(s, m.P, bd.x, wy, BSCALE, bd.style, 'carve');
        s.globalCompositeOperation = 'source-over'; blur(0.6); figure(s, m.P, bd.x, wy, BSCALE, bd.style, 'detail');
      }
      s.restore();
    }
    // the main figure
    s.globalCompositeOperation = 'source-over'; blur(1.2); figure(s, m.P, m.x, HIPY, 1, STYLE_MAIN, 'dark');
    s.globalCompositeOperation = 'destination-out'; blur(1.5); figure(s, m.P, m.x, HIPY, 1, STYLE_MAIN, 'carve');
    s.globalCompositeOperation = 'source-over'; blur(0.6); figure(s, m.P, m.x, HIPY, 1, STYLE_MAIN, 'detail');
    // the name of the move, scratched into the sand
    s.setTransform(1, 0, 0, 1, 0, 0);
    if (k >= 0) {
      const u = seg(t, SEC[k], SEC[k] + 0.4);
      s.save(); s.beginPath(); s.rect(60, 50, 1400 * ease.out(u), 170); s.clip();
      s.globalCompositeOperation = 'destination-out'; blur(1.2); s.fillStyle = '#000'; s.textBaseline = 'top'; s.textAlign = 'left';
      s.font = 'bold 64px "DejaVu Sans", Arial, sans-serif'; s.fillText(HITS[k].artist, 80, 70);
      s.font = 'bold 36px "DejaVu Sans", Arial, sans-serif'; s.fillText(HITS[k].move, 84, 150);
      s.restore();
    }
    // the closing sweep: sand drifts back over the glass
    if (t > 29.2) {
      s.globalCompositeOperation = 'source-over'; s.filter = 'none';
      s.globalAlpha = 0.6 * seg(t, 29.2, 30); s.drawImage(SAND, 0, 0); s.globalAlpha = 1;
    }
    s.filter = 'none'; s.globalCompositeOperation = 'source-over';
    c.drawImage(SC, 0, 0);
    c.globalAlpha = 0.35; c.drawImage(SPECK, 0, 0); c.globalAlpha = 1;
    const v = c.createRadialGradient(960, 540, 380, 960, 540, 1150);
    v.addColorStop(0, 'rgba(10,5,2,0)'); v.addColorStop(1, 'rgba(10,5,2,' + (0.55 + 0.4 * (1 - fade)) + ')');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  // ---------- sound events for audio.js ----------
  function soundPlan(ep) {
    use(ep || EPISODES[0]);
    const ev = [];
    const steps = (a, b) => { for (let t = a; t < b; t += 0.5) ev.push({ t, type: 'step' }); };
    steps(0.1, 3.2); steps(9.55, 10.5); steps(11.6, 12.6);
    ev.push({ t: 3.8, type: 'whoosh' }, { t: 8.4, type: 'whoosh', p: -1 }, { t: 10.85, type: 'grab' });
    for (const e of EP.gagEvents) ev.push(Object.assign({}, e));
    let last = Math.floor(wheelRot(10.8) / 72);
    for (let t = 10.8; t < SEC[0]; t += 1 / 240) { const q = Math.floor(wheelRot(t) / 72); if (q !== last) { ev.push({ t, type: 'tick' }); last = q; } }
    for (let k = 1; k < 5; k++) ev.push({ t: SEC[k], type: 'tick' });
    ev.push({ t: 12.55, type: 'snap' }, { t: SEC[1], type: 'sweep' }, { t: 29.2, type: 'sweep' });
    return { events: ev, sections: SEC, beat: BEAT, styles: HITS.map((h) => h.style), key: EP.key || 0, prog: EP.prog || 0 };
  }

  // ---------- episode 1 ----------
  const EPISODES = [{
    n: 1, id: 'kerel', title: 'Kerel', bpm: 118, intro: ['#f0c27a', '#e39aa8', '#8fc9c4'],
    hits: [
      { artist: 'ELVIS', move: 'HIP SHAKE', light: ['#ffd36e', '#f29e4c', '#f3d3a8'], dance: elvis, style: 'rnr' },
      { artist: 'THE BANGLES', move: 'EGYPTIAN WALK', light: ['#9fe0d0', '#f3d27a', '#c9a0dc'], dance: bangles, style: 'newwave' },
      { artist: 'MADONNA', move: 'VOGUE', light: ['#f7a8c8', '#c9a0ff', '#ffd9e8'], dance: vogue, style: 'dancepop' },
      { artist: 'PRINCE', move: 'SPIN & SPLIT', light: ['#c29bff', '#8a6bff', '#f0c2ff'], dance: prince, style: 'funk' },
      { artist: 'MICHAEL JACKSON', short: 'M. JACKSON', move: 'MOONWALK', light: ['#f4f4ff', '#9fc3ff', '#ffe9a8'], dance: mj, style: 'popfunk' },
    ],
    gag: acting,
    gagEvents: [{ t: 5.0, type: 'slide' }, { t: 5.85, type: 'brow' }, { t: 6.5, type: 'ting' }, { t: 7.6, type: 'click' }],
    backup: ['long', 'afro', 'cap', 'pony', 'bob'],
  }];
  const K = { W, H, FPS, DUR, EPISODES, frame, soundPlan, main, wheelRot, use,
    lib: { pts, mixP, mirror, lerpPose, ease, seg, lerp, clamp, snapU, d2r, glasses, acting } };
  root.KEREL = K;
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof globalThis !== 'undefined' ? globalThis : this);
