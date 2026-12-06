// KEREL — afleveringen 2 tot 6. Dezelfde kerel, dezelfde jukebox, maar elke keer een ander thema:
// een andere grap in de close-up, vijf nieuwe dansen op het rad, andere meedansers en andere muziek.
(function (root) {
  'use strict';
  const K = root.KEREL || (typeof require !== 'undefined' ? require('./kerel.js') : null);
  const { pts, mixP, lerpPose, ease, seg, lerp, snapU, glasses } = K.lib;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;

  // ---------- helpers ----------
  // plant(): build the pose and stand it on the floor (y = 255 below the hip), optionally lifted (jumps).
  function plant(o, lift) {
    const q = pts(o), dy = 255 - Math.max(q.fL[1], q.fR[1]) - (lift || 0);
    for (const k in q) if (Array.isArray(q[k])) q[k] = [q[k][0], q[k][1] + dy];
    return q;
  }
  const DEF = { face: 0, smile: 1 };
  const P = (o, lift) => plant(Object.assign({}, DEF, o), lift);
  // keyframes: hit each pose early in its slot (a sharp, danced move)
  function kf(b, F, per, loop, sharp) {
    const n = F.length, x = b / (per || 1), k = Math.floor(x), u = x - k;
    const cur = loop ? k % n : Math.min(k, n - 1), prev = loop ? (k - 1 + n) % n : Math.max(0, Math.min(k - 1, n - 1));
    const uu = sharp ? (u < sharp ? ease.io(u / sharp) : 1) : snapU(u);
    return mixP(F[prev], F[cur], cur === prev ? 1 : uu);
  }
  const with_ = (a, b) => Object.assign({}, a, b);

  // ================= DISCO =================
  function travolta(b) {
    const up = P({ rT: [175, -390], lT: [-58, -15], lBend: 1, x: 10, torso: -6, head: -10, ll1: -6, rl1: 16, rl2: -6, finger: 1 });
    const down = P({ rT: [-95, 40], rBend: 1, lT: [-58, -15], lBend: 1, torso: 8, head: 8, x: -10, ll1: -14, rl1: 6, finger: 1 });
    return kf(b, [up, down], 1, true);
  }
  function ymca(b) {
    const legs = { ll1: -8, ll2: 10, rl1: 8, rl2: -10 };
    const Y = P(with_(legs, { ra1: 150, ra2: 0, la1: -150, la2: 0, head: -6 }));
    const M = P(with_(legs, { rT: [22, -305], lT: [-22, -305], rBend: 1, lBend: -1 }));
    const C = P(with_(legs, { ra1: -150, ra2: -80, la1: -60, la2: 100, torso: -8, head: -10 }));
    const A = P(with_(legs, { rT: [12, -380], lT: [-12, -380], rBend: 1, lBend: -1 }));
    const clap = P({ rT: [6, -160], lT: [-6, -160], rBend: -1, lBend: 1, ll1: -4, rl1: 4, head: 8 });
    return kf(b, [Y, M, C, A, Y, clap], 1, false);
  }
  function hustle(b) {
    const s = sin(b * PI), w = b * 4 * PI;
    return P({ x: 50 * s, torso: 4 * s, head: 6 * s, ll1: -6 + 12 * s, ll2: 14 * Math.max(0, -s), rl1: 6 + 12 * s, rl2: -14 * Math.max(0, s),
      rT: [40 + 26 * cos(w), -110 + 26 * sin(w)], lT: [-10 + 26 * cos(w + PI), -100 + 26 * sin(w + PI)], rBend: -1, lBend: 1 });
  }
  function cossack(b) {
    const arms = { rT: [-42, -128], lT: [42, -112], rBend: -1, lBend: 1 };
    const squat = P(with_(arms, { ll1: -60, ll2: 60, rl1: 60, rl2: -60, head: 4 }));
    const kickR = P(with_(arms, { ll1: -60, ll2: 60, rl1: 78, rl2: 0, head: -6 }));
    const kickL = P(with_(arms, { ll1: -78, ll2: 0, rl1: 60, rl2: -60, head: 6 }));
    return kf(b, [squat, kickR, squat, kickL], 0.5, true);
  }
  function freak(b) {
    const L = { torso: -10, head: -8, ra1: -40, ra2: -60, la1: -110, la2: -30, ll1: -14, ll2: 20, rl1: 10, rl2: -4, x: -24 };
    const R = { torso: 10, head: 8, ra1: 110, ra2: 30, la1: 40, la2: 60, ll1: -10, ll2: 4, rl1: 14, rl2: -20, x: 24 };
    return kf(b, [P(L), P(R)], 1, true);
  }
  function gagComb(t) {
    const up = t < 7.0 ? ease.io(seg(t, 5.0, 5.5)) : 1 - ease.io(seg(t, 7.0, 7.5));
    const cx = 10 + 30 * sin(seg(t, 5.5, 7.0) * PI * 4);
    const base = { face: 0, smile: t > 7.6 ? 1 : 0, wink: sin(PI * seg(t, 7.75, 8.15)), head: -5 * sin(PI * seg(t, 5.3, 7.2)), brow: sin(PI * seg(t, 7.6, 8.3)) };
    return mixP(pts(base), pts(with_(base, { rT: [cx, -338], rBend: 1, comb: 1 })), up);
  }
  const combEvents = [{ t: 5.0, type: 'whip' }];
  for (let i = 0; i < 8; i++) combEvents.push({ t: 5.5 + i * 0.1875, type: 'scrape' });
  combEvents.push({ t: 7.75, type: 'ting' });

  // ================= JAREN 90 =================
  function hammer(b) {
    const A = { ll1: -26, ll2: 18, rl1: 14, rl2: -2, x: -20, torso: -4, ra1: 40, ra2: 90, la1: -40, la2: -90, head: -6 };
    const B = { ll1: -14, ll2: 2, rl1: 26, rl2: -18, x: 20, torso: 4, ra1: 40, ra2: 90, la1: -40, la2: -90, head: 6 };
    return kf(b, [P(A), P(B)], 0.5, true);
  }
  function macarena(b) {
    const f = [];
    let s = { ra1: 85, ra2: 0 }; f.push(s);
    s = with_(s, { la1: -85, la2: 0 }); f.push(s);
    s = with_(s, { ra2: -14 }); f.push(s);
    s = with_(s, { la2: 14 }); f.push(s);
    s = with_(s, { rT: [-40, -165], rBend: -1 }); f.push(s);
    s = with_(s, { lT: [40, -160], lBend: 1 }); f.push(s);
    s = with_(s, { rT: [-12, -270], rBend: 1 }); f.push(s);
    s = with_(s, { lT: [12, -270], lBend: -1 }); f.push(s);
    s = with_(s, { rT: [-30, -8], rBend: -1 }); f.push(s);
    s = with_(s, { lT: [30, -8], lBend: 1 }); f.push(s);
    f.push(with_(s, { x: -24, torso: -6, ll1: -10, ll2: 12, rl1: 2, rl2: 12 }));
    f.push(with_(s, { x: 24, torso: 6, ll1: -2, ll2: -12, rl1: 10, rl2: -12 }));
    return kf(b, f.map((o) => P(o)), 0.5, false);
  }
  function jumpAround(b) {
    const u = b % 1, tuck = sin(PI * u);
    return P({ ll1: -30 * tuck - 4, ll2: 60 * tuck, rl1: 30 * tuck + 4, rl2: -60 * tuck, ra1: lerp(40, 168, tuck), ra2: lerp(100, 0, tuck),
      la1: -30, la2: -80, head: -10 * tuck }, 95 * tuck);
  }
  function runningMan(b) {
    const A = { face: 1, rl1: 82, rl2: -84, ll1: -16, ll2: 4, ra1: -28, ra2: 95, la1: 28, la2: 80, torso: 4 };
    const B = { face: 1, rl1: 6, rl2: 0, ll1: -26, ll2: 12, ra1: 20, ra2: 80, la1: -20, la2: 95, torso: 4 };
    const C = { face: 1, ll1: 82, ll2: -84, rl1: -16, rl2: 4, ra1: 28, ra2: 80, la1: -28, la2: 95, torso: 4 };
    const D = { face: 1, ll1: 6, ll2: 0, rl1: -26, rl2: 12, ra1: -20, ra2: 95, la1: 20, la2: 80, torso: 4 };
    return kf(b, [P(A), P(B), P(C), P(D)], 0.5, true);
  }
  function fistPump(b) {
    const down = P({ ra1: 50, ra2: 115, lT: [-58, -15], lBend: 1, ll1: -8, ll2: 16, rl1: 8, rl2: -16, head: 6 });
    const up = P({ rT: [125, -405], rBend: 1, lT: [-58, -15], lBend: 1, ll1: -6, rl1: 6, head: -10 });
    const both = P({ rT: [125, -405], lT: [-125, -405], rBend: 1, lBend: -1, ll1: -8, rl1: 8, head: -10 }, 40);
    return b < 4 ? kf(b, [down, up], 0.5, true) : kf(b - 4, [down, both], 0.5, true);
  }
  function gagGum(t) {
    const chew = t < 5.2 ? 0.5 + 0.5 * sin(t * 2 * PI * 2.4) : 0;
    const bubble = t < 5.2 ? 0 : t < 6.9 ? 78 * ease.in(seg(t, 5.2, 6.9)) : 0;
    const splat = t < 6.9 ? 0 : t < 7.6 ? ease.out(seg(t, 6.9, 6.98)) : 1 - ease.io(seg(t, 7.6, 8.1));
    const base = { face: 0, chew: t > 4.2 && t < 5.2 ? chew : 0, bubble, splat, brow: ease.io(seg(t, 5.8, 6.6)) * (t < 6.9 ? 1 : 0), smile: t > 8.1 ? 1 : 0 };
    const wipe = t < 8.1 ? ease.io(seg(t, 7.45, 7.6)) : 1 - ease.io(seg(t, 8.1, 8.5));
    const hx = lerp(70, -50, ease.io(seg(t, 7.6, 8.1)));
    return mixP(pts(base), pts(with_(base, { rT: [hx, -242], rBend: -1 })), wipe);
  }
  const gumEvents = [{ t: 4.2, type: 'chew' }, { t: 5.2, type: 'inflate' }, { t: 6.9, type: 'pop' }, { t: 7.6, type: 'wipe' }, { t: 8.15, type: 'ting' }];

  // ================= ROCK =================
  function duckWalk(b) {
    const hop = Math.abs(sin(2 * PI * b));
    return P({ face: 1, torso: 22, head: -10, x: 140 * sin(PI * b / 6), ll1: 42, ll2: -86, rl1: 72 + 14 * sin(4 * PI * b), rl2: -10,
      lT: [165, -150], lBend: -1, rT: [70 + 10 * sin(8 * PI * b), -95 + 14 * sin(8 * PI * b)], rBend: 1 }, 14 * hop);
  }
  function windmill(b) {
    return P({ ra1: 90 + 180 * b, ra2: 0, lT: [-135, -110], lBend: 1, ll1: -20, rl1: 20, head: -6 + 4 * sin(PI * b), torso: -3 }, b > 4.5 && b < 5.5 ? 70 * sin(PI * (b - 4.5)) : 0);
  }
  function strut(b) {
    const A = { face: 1, hs: 18, rl1: 40, rl2: -62, ll1: -6, ra1: -60, ra2: 100, la1: 50, la2: 60, torso: 6, x: 10 };
    const B = { face: 1, hs: -14, ll1: 40, ll2: -62, rl1: -6, ra1: 50, ra2: 60, la1: -60, la2: 100, torso: -2, x: -10 };
    return kf(b, [P(A), P(B)], 1, true);
  }
  function headbang(b) {
    const g = { face: 0.85, ll1: -24, rl1: 24, lT: [140, -70], lBend: -1 };
    const up = P(with_(g, { head: -12, torso: 4, rT: [40, -60], rBend: 1 }));
    const down = P(with_(g, { head: 38, torso: 16, rT: [40, -20], rBend: 1 }));
    return kf(b, [up, down], 0.5, true, 0.25);
  }
  function stomp(b) {
    const k = Math.floor(b), u = b - k;
    if (k === 2) { // clap
      const c = sin(PI * Math.min(1, u * 2));
      return P({ rT: [lerp(70, 4, c), -170], lT: [lerp(-70, -4, c), -170], rBend: -1, lBend: 1, ll1: -10, rl1: 10, head: -6 });
    }
    if (k >= 5) return P({ rT: [70, -420], rBend: 1, lT: [-58, -15], lBend: 1, ll1: -16, rl1: 16, head: -12, torso: -4, finger: 0 });
    const lift = sin(PI * Math.min(1, u * 1.6)), right = k % 3 === 0;
    const legs = right ? { rl1: 40 * lift + 10, rl2: -70 * lift, ll1: -10 } : { ll1: -40 * lift - 10, ll2: 70 * lift, rl1: 10 };
    return P(with_(legs, { ra1: 20, ra2: 70, la1: -20, la2: -70, head: 6 * lift }));
  }
  function gagRock(t) {
    const gl = t < 7.9 ? ease.io(seg(t, 5.0, 5.5)) : 1 - ease.io(seg(t, 7.9, 8.2));
    const on = t < 7.5 ? ease.io(seg(t, 5.9, 6.2)) : 1 - ease.io(seg(t, 7.5, 7.85));
    const base = { face: 0, gl, brow: ease.io(seg(t, 5.5, 5.8)) * (t < 7.6 ? 1 : 0), tongue: on, head: 10 * on, smile: 1 };
    return mixP(pts(base), pts(with_(base, { rT: [112, -300], rBend: 1, horns: 1 })), on);
  }
  const rockEvents = [{ t: 5.0, type: 'slide' }, { t: 5.9, type: 'riff' }, { t: 6.9, type: 'riff' }, { t: 7.9, type: 'click' }];

  // ================= FEEST =================
  function twist(b) {
    const d = 1 + 0.6 * Math.min(1, b / 4);
    const A = { ll1: 16 * d, ll2: -36 * d, rl1: 26 * d, rl2: -40 * d, torso: -4, ra1: -50, ra2: -40, la1: -85, la2: -30, head: 6 };
    const B = { ll1: -26 * d, ll2: 40 * d, rl1: -16 * d, rl2: 36 * d, torso: 4, ra1: 85, ra2: 30, la1: 50, la2: 40, head: -6 };
    return kf(b, [P(A), P(B)], 0.5, true);
  }
  function chicken(b) {
    const beakO = P({ rT: [70, -205], lT: [-70, -205], rBend: -1, lBend: 1, finger: 1 }), beakC = P({ rT: [62, -195], lT: [-62, -195], rBend: -1, lBend: 1 });
    const wingA = P({ rT: [40, -150], lT: [-40, -150], rBend: -1, lBend: 1, head: -4 }), wingB = P({ rT: [40, -150], lT: [-40, -150], rBend: 1, lBend: -1, head: 4 });
    const legs = { ll1: -22, ll2: 44, rl1: 22, rl2: -44 };
    const wigL = P(with_(legs, { rT: [40, -150], lT: [-40, -150], rBend: -1, lBend: 1, x: -24, torso: -5 }));
    const wigR = P(with_(legs, { rT: [40, -150], lT: [-40, -150], rBend: -1, lBend: 1, x: 24, torso: 5 }));
    const clapI = P({ rT: [4, -170], lT: [-4, -170], rBend: -1, lBend: 1, head: 6 }), clapO = P({ rT: [92, -185], lT: [-92, -185], rBend: -1, lBend: 1 });
    return kf(b, [beakO, beakC, beakO, beakC, wingA, wingB, wingA, wingB, wigL, wigR, wigL, wigR, clapI, clapO, clapI, clapO], 0.375, false);
  }
  function gangnam(b) {
    const k = Math.floor(b * 2), hop = k % 2 === 0;
    const legs = hop ? { rl1: 22, rl2: -44, ll1: -6 } : { ll1: -22, ll2: 44, rl1: 6 };
    const lift = 24 * Math.abs(sin(PI * b * 2)) * (hop ? 1 : 0.4);
    const w = 4 * PI * b;
    const arms = b < 3 ? { rT: [-16, -112 + 8 * sin(w)], lT: [16, -124 + 8 * sin(w)], rBend: -1, lBend: 1 }
      : { rT: [60 + 42 * cos(w), -405 + 16 * sin(w)], rBend: 1, lT: [16, -124], lBend: 1 };
    return P(Object.assign({ head: b < 3 ? 6 : -8, x: 10 * sin(PI * b) }, legs, arms), lift);
  }
  function ketchup(b) {
    const w1 = P({ rT: [75, -110], lT: [-25, -110], rBend: -1, lBend: 1, x: 14, torso: 3 }), w2 = P({ rT: [25, -110], lT: [-75, -110], rBend: -1, lBend: 1, x: -14, torso: -3 });
    const r1 = P({ rT: [20, -118], lT: [-20, -142], rBend: -1, lBend: 1 }), r2 = P({ rT: [20, -142], lT: [-20, -118], rBend: -1, lBend: 1 });
    const t1 = P({ rT: [118, -255], rBend: 1, lT: [-58, -15], lBend: 1, finger: 1, head: 10, torso: 4 }), t2 = P({ rT: [-40, -250], rBend: -1, lT: [-58, -15], lBend: 1, finger: 1, head: -10, torso: -4 });
    const c1 = P({ rT: [-30, -60], lT: [30, -40], rBend: -1, lBend: 1, ll1: -10, ll2: 20, rl1: 10, rl2: -20 }), c2 = P({ rT: [-30, -40], lT: [30, -60], rBend: -1, lBend: 1, ll1: -14, ll2: 28, rl1: 14, rl2: -28 });
    return kf(b, [w1, w2, w1, w2, r1, r2, r1, r2, t1, t2, c1, c2], 0.5, false);
  }
  function conga(b) {
    const cyc = Math.floor(b / 2), side = cyc % 2 ? -1 : 1, sh = 8 * sin(b * 8 * PI);
    const arms = { rT: [92, -205 + sh], lT: [-92, -205 - sh], rBend: 1, lBend: -1 };
    const sA = P(with_(arms, { rl1: 8, ll1: -12, ll2: 12, x: 8 * side })), sB = P(with_(arms, { ll1: -8, rl1: 12, rl2: -12, x: 8 * side }));
    const kick = P(with_(arms, side > 0 ? { rl1: 62, rl2: 0, ll1: -4, torso: -6 } : { ll1: -62, ll2: 0, rl1: 4, torso: 6 }));
    return kf(b % 2, [sA, sB, sA, kick], 0.5, false);
  }
  function gagBrows(t) {
    const gl = t < 7.95 ? ease.io(seg(t, 5.0, 5.45)) : 1 - ease.io(seg(t, 7.95, 8.25));
    const dance = seg(t, 5.6, 7.6), k = Math.floor(dance * 8), u = dance * 8 - k, up = sin(PI * u);
    const on = t > 5.6 && t < 7.6;
    const browL = on && k % 2 === 0 ? up : 0, browR = on && k % 2 === 1 ? up : 0;
    const wink = sin(PI * seg(t, 7.6, 7.78)) + sin(PI * seg(t, 7.8, 7.98));
    return pts({ face: 0, gl, browL, browR, wink, head: on ? 5 * sin(dance * 8 * PI) : 0, smile: 1 });
  }
  const browEvents = [{ t: 5.0, type: 'slide' }];
  for (let i = 0; i < 8; i++) browEvents.push({ t: 5.6 + i * 0.25, type: 'brow', p: i % 2 });
  browEvents.push({ t: 7.6, type: 'ting' }, { t: 7.8, type: 'ting' }, { t: 7.95, type: 'click' });

  // ================= ROBOT =================
  function robot(b) {
    const F = [
      { ra1: 90, ra2: 90, la1: -90, la2: -90, head: 0 },
      { ra1: 90, ra2: -90, la1: -90, la2: -90, head: 14 },
      { ra1: 0, ra2: 90, la1: 0, la2: -90, head: -14 },
      { ra1: 90, ra2: 0, la1: -90, la2: 0, head: 0, face: 0.6 },
      { ra1: 30, ra2: 90, la1: -30, la2: -90, head: 14, x: 24 },
      { ra1: 170, ra2: 0, la1: -10, la2: 0, head: -14, x: 24 },
    ].map((o) => P(Object.assign({ smile: 0, ll1: -6, rl1: 6 }, o)));
    return kf(b, F, 1, false, 0.12);
  }
  function thriller(b) {
    const L = P({ rT: [-62, -212], lT: [-150, -192], rBend: 1, lBend: 1, x: -22, torso: -8, head: -16, ll1: -14, rl1: 4, smile: 0 });
    const R = P({ rT: [150, -192], lT: [62, -212], rBend: -1, lBend: -1, x: 22, torso: 8, head: 16, ll1: -4, rl1: 14, smile: 0 });
    return kf(b, [L, R], 1, true, 0.4);
  }
  function armWave(b) {
    const ph = b * PI, w = (o) => sin(ph - o);
    return P({ la1: -90 + 16 * w(0), la2: 40 * w(0.7), hs: 12 * w(1.4), head: 10 * w(1.4), torso: 3 * w(1.4), ra1: 90 + 16 * w(2.1), ra2: 40 * w(2.8),
      ll1: -6, rl1: 6, ll2: 6 * Math.max(0, w(1.4)), rl2: -6 * Math.max(0, -w(1.4)), smile: 1 });
  }
  function pumpUp(b) {
    const A = P({ rT: [150, -400], rBend: 1, la1: -20, la2: -120, ll1: -6, rl1: 10, rl2: -4, head: -8 });
    const B = P({ lT: [-150, -400], lBend: -1, ra1: 20, ra2: 120, ll1: -10, ll2: 4, rl1: 6, head: 8 });
    return kf(b, [A, B], 0.5, true);
  }
  function breakdance(b) {
    if (b < 3.5) {
      const arms = (s) => ({ ra1: 70 + 20 * s, ra2: 40, la1: -70 + 20 * s, la2: -40 });
      const F = [
        P(with_(arms(1), { rl1: -18, ll1: -6 })), P(with_(arms(0), { ll1: -16, rl1: 16 })),
        P(with_(arms(-1), { ll1: 18, rl1: 6 })), P(with_(arms(0), { ll1: -16, rl1: 16 })),
      ];
      return kf(b, F, 0.5, true);
    }
    const kick = b > 4.2 ? 10 * sin((b - 4.2) * 2 * PI) : 0;
    const freeze = pts({ face: 0, torso: -75, y: 150, lT: [-215, 255], lBend: -1, ra1: 120, ra2: 40, ll1: 120 + kick, ll2: 60, rl1: 155 - kick, rl2: 30, head: 30, smile: 1 });
    const stand = P({ ll1: -16, rl1: 16, ra1: 70, ra2: 40, la1: -70, la2: -40 });
    return mixP(stand, freeze, ease.io(seg(b, 3.5, 4.2)));
  }
  function gagRobot(t) {
    const steps = [0, 12, 12, -12, -12, 0, 0], k = Math.floor(seg(t, 4.95, 6.7) * 6), u = seg(t, 4.95, 6.7) * 6 - k;
    const head = lerp(steps[k], steps[Math.min(6, k + 1)], u < 0.15 ? 0 : 1);
    const gl = t < 7.0 ? (seg(t, 6.2, 6.32) > 0 ? ease.io(seg(t, 6.2, 6.32)) : 0) : 1 - ease.io(seg(t, 7.05, 7.2));
    let glint = -1;
    if (t > 5.0 && t < 5.4) glint = seg(t, 5.0, 5.4);
    if (t > 7.4 && t < 7.8) glint = seg(t, 7.4, 7.8);
    return pts({ face: 0, head: t < 6.7 ? head : 0, gl, robo: 1, glint, smile: t > 7.4 ? 1 : 0 });
  }
  const robotEvents = [{ t: 5.0, type: 'shine' }, { t: 6.2, type: 'beep' }, { t: 7.05, type: 'click' }, { t: 7.4, type: 'shine' }];
  for (let i = 1; i < 6; i++) robotEvents.push({ t: 4.95 + (i * 1.75) / 6, type: 'servo' });

  // ---------- the episodes ----------
  K.EPISODES.push(
    {
      n: 2, id: 'disco', title: 'Disco', bpm: 122, prog: 1, intro: ['#f2b6d0', '#b9a6f0', '#f6d68f'],
      hits: [
        { artist: 'JOHN TRAVOLTA', short: 'TRAVOLTA', move: 'DISCO POINT', light: ['#ffe08a', '#ff9fd0', '#ffc07a'], dance: travolta, style: 'disco' },
        { artist: 'VILLAGE PEOPLE', short: 'VILLAGE P.', move: 'Y.M.C.A.', light: ['#9fd6ff', '#ffd27a', '#ff9e9e'], dance: ymca, style: 'dancepop' },
        { artist: 'VAN McCOY', move: 'THE HUSTLE', light: ['#f7c6ff', '#c3a6ff', '#ffe0f0'], dance: hustle, style: 'strings' },
        { artist: 'BONEY M.', move: 'KOZAKKENDANS', light: ['#ffb08a', '#ff7f7f', '#ffd9a0'], dance: cossack, style: 'cossack' },
        { artist: 'CHIC', move: 'LE FREAK', light: ['#a8f0d8', '#f7e08a', '#c6b0ff'], dance: freak, style: 'funk' },
      ],
      gag: gagComb, gagEvents: combEvents, backup: ['afro', 'beehive', 'long', 'afro', 'cap'],
    },
    {
      n: 3, id: 'jaren90', title: 'Jaren 90', bpm: 112, prog: 2, intro: ['#9fe6d8', '#f5b3d2', '#f7e48f'],
      hits: [
        { artist: 'MC HAMMER', move: 'HAMMER TIME', light: ['#ffd36e', '#ff8fb0', '#a6e0ff'], dance: hammer, style: 'hiphop' },
        { artist: 'LOS DEL RÍO', short: 'LOS DEL RÍO', move: 'MACARENA', light: ['#ffb38a', '#ffe48a', '#ff9fb0'], dance: macarena, style: 'latin' },
        { artist: 'HOUSE OF PAIN', short: 'H. OF PAIN', move: 'JUMP AROUND', light: ['#b6f08a', '#f7f08a', '#8ae0c8'], dance: jumpAround, style: 'jump' },
        { artist: 'VANILLA ICE', move: 'RUNNING MAN', light: ['#c8e6ff', '#9fc3ff', '#f0f8ff'], dance: runningMan, style: 'hiphop' },
        { artist: '2 UNLIMITED', move: 'NO LIMIT', light: ['#ff9ad0', '#9ab0ff', '#f7d08a'], dance: fistPump, style: 'eurodance' },
      ],
      gag: gagGum, gagEvents: gumEvents, backup: ['cap', 'pony', 'headband', 'bob', 'cap'],
    },
    {
      n: 4, id: 'rock', title: 'Rock', bpm: 128, prog: 3, intro: ['#f0b48a', '#c98a8a', '#e8d6a8'],
      hits: [
        { artist: 'CHUCK BERRY', short: 'C. BERRY', move: 'DUCK WALK', light: ['#ffcf7a', '#ff9a5c', '#ffe2b0'], dance: duckWalk, style: 'rnr' },
        { artist: 'THE WHO', move: 'WINDMILL', light: ['#ff8a8a', '#ffd0d0', '#8ab4ff'], dance: windmill, style: 'rock' },
        { artist: 'MICK JAGGER', short: 'JAGGER', move: 'HANENPAS', light: ['#ff9f6b', '#ffd36e', '#ff7f9f'], dance: strut, style: 'glam' },
        { artist: 'METALLICA', move: 'HEADBANG', light: ['#d0d0d0', '#a0a8c0', '#ffb0a0'], dance: headbang, style: 'metal' },
        { artist: 'QUEEN', move: 'STOMP STOMP CLAP', light: ['#ffe9a8', '#ffc0d0', '#d0c0ff'], dance: stomp, style: 'stomp' },
      ],
      gag: gagRock, gagEvents: rockEvents, backup: ['mohawk', 'long', 'headband', 'long', 'mohawk'],
    },
    {
      n: 5, id: 'feest', title: 'Feest', bpm: 126, prog: 4, intro: ['#ffd58a', '#ffa8c0', '#a8e8ff'],
      hits: [
        { artist: 'CHUBBY CHECKER', short: 'C. CHECKER', move: 'THE TWIST', light: ['#ffe07a', '#ff9f80', '#ffe8c0'], dance: twist, style: 'rnr' },
        { artist: 'DE VOGELTJESDANS', short: 'VOGELTJES', move: 'TJIP TJIP TJIP', light: ['#fff08a', '#b0f08a', '#ffd0a0'], dance: chicken, style: 'polka' },
        { artist: 'PSY', move: 'GANGNAM STYLE', light: ['#a0e0ff', '#ff9fd0', '#f0f08a'], dance: gangnam, style: 'eurodance' },
        { artist: 'LAS KETCHUP', short: 'LAS KETCHUP', move: 'ASEREJÉ', light: ['#ff8a7a', '#ffc08a', '#ffe0d0'], dance: ketchup, style: 'latin' },
        { artist: 'GLORIA ESTEFAN', short: 'G. ESTEFAN', move: 'CONGA', light: ['#ffb0e0', '#ffd07a', '#a0f0d0'], dance: conga, style: 'conga' },
      ],
      gag: gagBrows, gagEvents: browEvents, backup: ['beehive', 'cap', 'pony', 'afro', 'bob'],
    },
    {
      n: 6, id: 'robot', title: 'Robot', bpm: 116, prog: 5, intro: ['#9fd0e0', '#b8a8e8', '#d0e8c8'],
      hits: [
        { artist: 'KRAFTWERK', move: 'DE ROBOT', light: ['#a0f0ff', '#d0d0ff', '#f0fff0'], dance: robot, style: 'robot' },
        { artist: 'MICHAEL JACKSON', short: 'M. JACKSON', move: 'THRILLER', light: ['#b0f0a0', '#a0a0d0', '#e0ffd0'], dance: thriller, style: 'spooky' },
        { artist: 'ELECTRIC BOOGALOOS', short: 'BOOGALOOS', move: 'ARM WAVE', light: ['#ffc0f0', '#a0c0ff', '#ffe0a0'], dance: armWave, style: 'funk' },
        { artist: 'TECHNOTRONIC', short: 'TECHNOTRON.', move: 'PUMP UP THE JAM', light: ['#ffef8a', '#8affd0', '#ff9ad0'], dance: pumpUp, style: 'eurodance' },
        { artist: 'B-BOYS', move: 'BREAKDANCE FREEZE', light: ['#ffd08a', '#ff8ab0', '#8ad0ff'], dance: breakdance, style: 'hiphop' },
      ],
      gag: gagRobot, gagEvents: robotEvents, backup: ['bob', 'mohawk', 'cap', 'pony', 'afro'],
    },
  );
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof globalThis !== 'undefined' ? globalThis : this);
