// De Eeuwige Wandelaar — afleveringen 11 tot 15.
(function (M) {
  'use strict';
  const { C, mix, clamp, lerp, ease, snap, hash, spr, text, bubble, drawWalker, drawHat, burst, puffs, WX, GY, W } = M;
  const eps = M.episodes;
  const HEADY = GY - 170;
  const BFLY = [['Y.Y', '.B.', 'Y.Y'], ['.Y.', 'YBY', '.Y.']];
  const arc = (u, y0, y1, h) => lerp(y0, y1, u) - h * 4 * u * (1 - u);
  const onScreen = (x, w) => x > -(w || 300) && x < 2100;

  // ===================================================================== 11. DE DOMINOSTEEN
  const SNAIL = ['...SSS....', '..SsssS...', '.SsSSSsS..', '.SsSsSsS.E', '.SSsssSS.B', 'BBBBBBBBBB'];
  const DOM_W = 60, DOM_H = 240;
  // A domino standing on the ground with its left foot at x, fallen over to the right by `ang` degrees.
  function domino(c, x, ang, pips) {
    c.save(); c.translate(snap(x) + DOM_W, GY); c.rotate((ang * Math.PI) / 180);
    c.fillStyle = C.second; c.fillRect(-DOM_W - 6, -DOM_H - 6, DOM_W + 12, DOM_H + 6);
    c.fillStyle = '#f4efe2'; c.fillRect(-DOM_W, -DOM_H, DOM_W, DOM_H);
    c.fillStyle = '#d8d0bd'; c.fillRect(-10, -DOM_H, 10, DOM_H);
    c.fillStyle = C.second; c.fillRect(-DOM_W + 6, -DOM_H / 2 - 4, DOM_W - 12, 8);
    const P = [[[0.5, 0.5]], [[0.28, 0.25], [0.72, 0.75]], [[0.28, 0.2], [0.5, 0.5], [0.72, 0.8]]];
    [pips % 3, (pips + 1) % 3].forEach((k, half) => P[k].forEach(([u, v]) => c.fillRect(-DOM_W + snap(u * DOM_W - 6, 2), -DOM_H + half * DOM_H / 2 + snap(v * (DOM_H / 2) - 6, 2), 12, 12)));
    c.restore();
  }
  const FWD = 9, BACK = 5;
  const fwdT = (i) => 7.55 + 0.12 * i, backT = (j) => 17.3 - 0.11 * j;
  const fallAng = (t, t0, last) => (t < t0 ? 0 : (last ? 90 : 68) * ease.in(clamp((t - t0) / 0.28)));

  eps.push({
    n: 11, id: 'dominosteen', title: 'De dominosteen',
    stops: [[6.6, 8.2], [16.2, 99]],
    greets: [{ t: 3.0 }, { t: 7.0 }, { t: 11.4 }],
    hide: (t) => t >= 17.55,
    shakes: [[17.58, 0.8]],
    ghost: { t0: 20.6, x: 890, y: 600 },
    music: [[0, 14.0], [26.8, 30]],
    sfx: (() => {
      const s = [[14.0, 'rumble', 3.2], [16.4, 'blip'], [17.58, 'thud'], [18.2, 'boing'], [19.0, 'tick']];
      for (let i = 0; i < FWD; i++) s.push([fwdT(i) + 0.26, 'clack', 0, i]);
      for (let j = BACK - 1; j >= 0; j--) s.push([backT(j) + 0.26, 'clack', 0, 20 - j]);
      return s;
    })(),
    back(c, t, S) {
      const sx = S.sx(S.at(3.0) + 170);
      if (onScreen(sx)) c.drawImage(spr('snail', SNAIL, { S: '#9b6a3c', s: '#d9b27a', B: '#c9c08f', E: C.second }, 8), snap(sx + 6 * t), 812);
      const bx = S.sx(S.at(11.4) + 140);
      if (onScreen(bx)) { const f = Math.floor(t * 8) % 2; c.drawImage(spr('bfly' + f, BFLY[f], { Y: '#e9a23b', B: C.second }, 10), snap(bx + 30 * Math.sin(t * 3)), snap(700 + 40 * Math.sin(t * 5))); }
      // The chain he sets off, running away to the right…
      const d0 = S.at(7.0) + 200;
      for (let i = FWD - 1; i >= 0; i--) { const x = S.sx(d0 + i * 150); if (onScreen(x)) domino(c, x, fallAng(t, fwdT(i)), i); }
      // …and the line that comes back for him, all the way around the world.
      const b0 = S.at(16.2) - 150;
      for (let j = BACK - 1; j >= 1; j--) { const x = S.sx(b0 - j * 150); if (onScreen(x)) domino(c, x, fallAng(t, backT(j)), j + 1); }
    },
    front(c, t, S) {
      if (t > 16.4 && t < 17.0) bubble(c, 970, 590, '?');
      const x = S.sx(S.at(16.2) - 150);
      if (onScreen(x)) {
        if (t >= 17.55) { // his boots stick out from under the last domino
          c.fillStyle = C.pants; c.fillRect(x + 60 + DOM_H, 836, 30, 10);
          c.fillStyle = C.second; c.fillRect(x + 60 + DOM_H + 30, 826, 20, 34);
        }
        domino(c, x, fallAng(t, backT(0), true), 0);
      }
      puffs(c, t, 17.58, 1000, 850, { n: 10, reach: 170, size: 40, color: '#d9d2bf', life: 1.2, rise: 30, seed: 111 });
      if (t >= 18.2) { // his hat pops out and lands on top
        const u = clamp((t - 18.2) / 0.8);
        drawHat(c, snap(lerp(1100, 940, u)), snap(arc(u, 820, 730, 160)), u < 1 ? 360 * u : 0);
      }
    },
  });

  // ===================================================================== 12. DE DEUR
  const GOOSE = ['....WW...', '...WWEO..', '...WW....', '...WW....', 'WWWWWW...', 'WWWWWWW..', '.WWWWW...', '..O..O...'];
  const DOOR_W = 140, DOOR_H = 260;
  function door(c, x, open, lift, t) {
    x = snap(x); const y = GY - DOOR_H - (lift || 0);
    c.fillStyle = C.second; c.fillRect(x, y, DOOR_W, DOOR_H);
    if (open > 0) { // another world behind the door
      c.fillStyle = '#191630'; c.fillRect(x + 10, y + 10, DOOR_W - 20, DOOR_H - 10);
      c.fillStyle = C.accent;
      for (let i = 0; i < 9; i++) if (Math.sin(t * 3 + i) > -0.3) c.fillRect(x + 20 + snap(hash(i + 3) * 90), y + 20 + snap(hash(i + 9) * 210), 10, 10);
    }
    const pw = snap((DOOR_W - 20) * (1 - open), 10);
    if (pw > 0) {
      c.fillStyle = '#9b6a3c'; c.fillRect(x + 10, y + 10, pw, DOOR_H - 10);
      c.fillStyle = '#7c522c';
      if (pw >= 60) { c.fillRect(x + 20, y + 30, pw - 20, 80); c.fillRect(x + 20, y + 140, pw - 20, 90); }
      if (pw >= 40) { c.fillStyle = '#e9c13b'; c.fillRect(x + pw - 10, y + 140, 10, 10); }
    }
  }
  const doorWX = (S) => S.at(12.4) + 10 - DOOR_W / 2;

  eps.push({
    n: 12, id: 'deur', title: 'De deur',
    stops: [[7.6, 11.2], [12.4, 99]],
    greets: [{ t: 3.2 }, { t: 8.0 }],
    hide: (t) => t >= 12.4,
    ghost: null,
    coda: 'Hij is nu een deur.',
    music: [[0, 10.0], [15.6, 18.6], [26.8, 30]],
    sfx: [[3.6, 'honk'], [8.9, 'knock'], [9.15, 'knock'], [9.4, 'knock'], [10.0, 'creak'], [10.1, 'twinkle'], [12.6, 'slam'], [13.6, 'knock'], [13.8, 'knock'], [14.2, 'stretch'], [14.8, 'greet', 0, 2]],
    back(c, t, S) {
      const gx = S.sx(S.at(3.2) + 170);
      if (onScreen(gx)) c.drawImage(spr('goose', GOOSE, { W: '#f4f0e4', E: C.second, O: '#e07a2e' }, 10), snap(gx), snap(780 - (t > 3.6 && t < 3.9 ? 10 : 0)));
    },
    front(c, t, S) {
      if (t > 9.6 && t < 10.0) bubble(c, 970, 590, '?');
      let x = S.sx(doorWX(S)), open = t < 10.0 ? 0 : t < 10.4 ? ease.out((t - 10.0) / 0.4) : t < 12.6 ? 1 : 1 - ease.in(clamp((t - 12.6) / 0.25));
      // Light from the other side.
      if (open > 0.05) { c.save(); c.globalAlpha = 0.25 * open; c.fillStyle = C.accent; c.beginPath(); c.moveTo(x + 10, GY - DOOR_H + 10); c.lineTo(x - 260, GY); c.lineTo(x + 10, GY); c.fill(); c.restore(); }
      // The door gets legs, puts on his hat, greets and walks off.
      const lift = t < 14.2 ? 0 : snap(60 * ease.out(clamp((t - 14.2) / 0.4)), 10);
      const walk = t < 15.6 ? 0 : (t - 15.6) * 330;
      x += walk;
      const rattle = t > 13.6 && t < 14.0 ? (Math.floor(t * 30) % 2) * 10 : 0;
      if (lift > 0) {
        const f = walk > 0 ? Math.floor(t * 8) % 2 : 0;
        c.fillStyle = C.pants; c.fillRect(x + 30 + (f ? 10 : 0), GY - lift, 20, lift - 10); c.fillRect(x + 90 - (f ? 10 : 0), GY - lift, 20, lift - 10);
        c.fillStyle = C.second; c.fillRect(x + 20 + (f ? 10 : 0), GY - 10, 40, 10); c.fillRect(x + 90 - (f ? 10 : 0), GY - 10, 40, 10);
      }
      door(c, x + rattle, open, lift + (walk > 0 ? (Math.floor(t * 8) % 2) * 10 : 0), t);
      if (lift > 0) {
        const gl = M.greetCurve(t - 14.8);
        drawHat(c, x + 20, snap(GY - DOOR_H - lift - 40 - 40 * gl - (walk > 0 ? (Math.floor(t * 8) % 2) * 10 : 0)), -14 * gl);
      }
    },
  });

  // ===================================================================== 13. DE KAUWGOM
  const COW = ['..HH..........', '.HWWH.........', 'WWEWW..WWWWWW..', 'PPWWWWWWKKWWWW.', 'PPWWWWKKKWWWKWW', '..WWWWWWWWWWWW.', '..WWWWWWWWWWWW.', '..W.W.....W.W..', '..K.K.....K.K..'];
  const GUM = '#e889b5', GUMDK = '#c0588a';
  function gumWalker(t) {
    if (t < 9.0) return {};
    if (t < 10.4) return { frame: Math.floor(t * 10) % 2 ? 0 : 2, dx: (Math.floor(t * 20) % 2) * 4 };
    if (t < 12.0) { const u = (t - 10.4) / 1.6; return { frame: Math.floor(t * 6) % 4, dx: snap(380 * ease.out(u)) }; }
    if (t < 12.35) { const u = (t - 12.0) / 0.35; return { frame: 2, dx: snap(lerp(380, -1300, ease.in(u))), rot: -720 * u, shadow: false }; }
    if (t < 17.6) { const u = clamp((t - 17.0) / 0.6); return { frame: 2, dx: snap(lerp(1100, 0, u)), dy: snap(lerp(-300, 30, ease.in(u))), rot: -540 * u, shadow: false }; }
    return { frame: Math.floor(t * 7) % 2 ? 0 : 2, rot: 90, dy: 30, shadow: false, hat: false };
  }

  eps.push({
    n: 13, id: 'kauwgom', title: 'De kauwgom',
    speed: (t) => (t < 8.6 ? 1 : t < 9.0 ? 1 : 0),
    greets: [{ t: 3.0 }, { t: 6.3 }],
    hide: (t) => t >= 12.35 && t < 17.0,
    shakes: [[17.6, 0.9]],
    ghost: null,
    coda: 'Hij plakt er nog steeds.',
    music: [[0, 9.0], [26.8, 30]],
    sfx: [[3.3, 'moo'], [9.0, 'squelch'], [9.4, 'oops'], [10.4, 'stretch'], [11.2, 'stretch'], [12.0, 'twang'], [12.05, 'zoom', 0.4], [14.0, 'whistle', 1.2], [17.0, 'zoomback', 0.6], [17.6, 'splat'], [17.6, 'thud'], [18.5, 'tick'], [19.4, 'squelch'], [20.4, 'squelch']],
    walker: gumWalker,
    back(c, t, S) {
      const cx = S.sx(S.at(3.0) + 160);
      if (onScreen(cx)) c.drawImage(spr('cow', COW, { H: '#d9c9a0', W: '#f4f0e4', K: C.second, E: C.second, P: '#e39a9a' }, 12), snap(cx), 752);
      const sx = S.sx(S.at(6.3) + 180);
      if (onScreen(sx)) { // a warning sign, politely greeted and then ignored
        c.fillStyle = C.bark; c.fillRect(sx + 90, 680, 20, 180);
        c.fillStyle = C.second; c.fillRect(sx - 10, 590, 220, 110);
        c.fillStyle = '#efe7cf'; c.fillRect(sx, 600, 200, 90);
        text(c, 'Pas op', sx + 100, 610, 4, C.second, 'center');
        text(c, 'kauwgom', sx + 100, 650, 4, '#c0588a', 'center');
      }
      // The gum, and the strand from the gum to his boots.
      const gx = S.sx(S.at(9.0) + 30);
      if (!onScreen(gx)) return;
      const w = t >= 17.6 ? 140 : 60;
      c.fillStyle = GUMDK; c.fillRect(snap(gx - w / 2), 852, w, 10); c.fillStyle = GUM; c.fillRect(snap(gx - w / 2) + 10, 848, w - 20, 8);
      const o = gumWalker(t);
      let end = null;
      if (t >= 9.0 && t < 12.0) end = WX + 60 + (o.dx || 0);
      if (t >= 12.0 && t < 12.15) end = lerp(WX + 440, gx, (t - 12.0) / 0.15);
      if (end != null && end > gx + 10) { const th = snap(Math.max(4, 16 - (end - gx) / 30), 2); c.fillStyle = GUM; c.fillRect(snap(gx), 856 - th, snap(end - gx), th); }
      if (t >= 17.6) { // gum strands all over him
        c.fillStyle = GUM;
        for (let i = 0; i < 5; i++) c.fillRect(snap(gx - 60 + i * 30), 790 + snap(hash(i) * 40), 10, 70 - snap(hash(i) * 40));
      }
    },
    front(c, t, S) {
      if (t > 9.4 && t < 10.2) bubble(c, 970, 590, '?');
      if (t > 19.0 && t < 19.8) bubble(c, 1000, 640, '!');
      if (t >= 14.0 && t < 15.2) { // around the world, high over our heads
        const u = (t - 14.0) / 1.2;
        drawWalker(c, snap(lerp(2000, -200, u)), snap(200 + 40 * Math.sin(u * Math.PI)), { frame: 2, scale: 0.35, rot: -900 * u, shadow: false });
      }
      burst(c, t, 17.6, 960, 850, { n: 22, spread: 380, up: 600, color: GUM, seed: 131, life: 0.9 });
      if (t >= 17.65) { // his hat lands a bit further on
        const u = clamp((t - 17.65) / 0.85);
        drawHat(c, snap(lerp(980, 1180, u)), snap(arc(u, 700, 820, 220)), u < 1 ? 400 * u : 0);
      }
    },
  });

  // ===================================================================== 14. DE VLIEGENMEPPER
  const FLY = [['W.W.', '.WW.', 'KKKK', '.KK.'], ['....', 'WWWW', 'KKKK', '.KK.']];
  const FROG = ['.EG..GE.', 'GGGGGGGG', 'GGGGGGGG', 'GGRRRRGG', '.GGGGGG.', 'GG....GG'];
  const FROG_PAL = { G: '#5f9e3a', E: '#f4f0e4', R: '#c4553a' };
  // The swatter: [x centre, bottom y] through time.
  const SWAT = [[0, 1300, -60], [9.3, 1300, -60], [10.2, 1300, 420], [10.38, 1300, 380], [10.5, 1300, 860], [10.8, 1300, 860], [11.3, 620, 420], [11.85, 620, 380], [12.0, 620, 860], [12.3, 620, 860], [12.8, 960, 380], [14.2, 960, 360], [14.4, 960, 860], [15.0, 960, 860], [16.0, 960, -400], [99, 960, -400]];
  function swatAt(t) {
    for (let i = 0; i < SWAT.length - 1; i++) {
      const [a, x0, y0] = SWAT[i], [b, x1, y1] = SWAT[i + 1];
      if (t >= a && t < b) { const u = clamp((t - a) / (b - a)), e = y1 > y0 && y1 === 860 ? ease.in(u) : ease.io(u); return [lerp(x0, x1, e), lerp(y0, y1, e)]; }
    }
    return [960, -400];
  }
  function flyAt(t) {
    const orbit = (cx, cy, r) => [cx + r * Math.cos(t * 4.2), cy + 0.5 * r * Math.sin(t * 6.1)];
    if (t < 9.0) return orbit(990, 640, 110);
    if (t < 10.36) return orbit(1300, 700, 40);
    if (t < 11.0) return [lerp(1300, 620, ease.io((t - 10.36) / 0.64)), arc((t - 10.36) / 0.64, 700, 720, 300)];
    if (t < 11.9) return orbit(620, 720, 40);
    if (t < 12.6) return [lerp(620, 975, ease.io((t - 11.9) / 0.7)), arc((t - 11.9) / 0.7, 720, 668, 250)];
    if (t < 14.3) return [975, 668];
    if (t < 15.6) { const u = (t - 14.3) / 1.3; return [lerp(975, 1500, u), 668 - 300 * Math.sin(u * Math.PI)]; }
    if (t < 16.6) { const u = (t - 15.6) / 1.0; return [lerp(1500, 1000, u), lerp(668, 800, u)]; }
    return [1000, 800];
  }
  function swatter(c, x, y) {
    const L = snap(x - 110), T = snap(y - 220);
    c.fillStyle = '#7c522c'; c.fillRect(snap(x - 12), -100, 24, T + 100);
    c.fillStyle = '#c8473b'; c.fillRect(L, T, 220, 220);
    c.fillStyle = '#e06a5a';
    for (let k = 10; k < 210; k += 20) { c.fillRect(L + 10, T + k, 200, 4); c.fillRect(L + k, T + 10, 4, 200); }
  }

  eps.push({
    n: 14, id: 'vliegenmepper', title: 'De vliegenmepper',
    stops: [[12.5, 99]],
    greets: [{ t: 4.0 }, { t: 7.8 }, { t: 13.4, h: 1.3 }],
    hide: (t) => t >= 14.4,
    shakes: [[10.5, 0.4], [12.0, 0.4], [14.4, 0.9]],
    ghost: { t0: 19.4, x: 890, y: 620 },
    music: [[0, 9.3], [26.8, 30]],
    sfx: [[2.0, 'buzz', 12.3], [8.1, 'slurp'], [9.3, 'zoom', 0.9], [10.5, 'swat'], [12.0, 'swat'], [12.6, 'blip'], [14.4, 'swat'], [14.45, 'crash'], [15.0, 'stretch'], [15.4, 'buzz', 1.4], [15.9, 'tick'], [17.0, 'greet', 0, 3], [18.0, 'buzz', 1.5]],
    back(c, t, S) {
      const fx = S.sx(S.at(7.8) + 160);
      if (onScreen(fx)) {
        c.drawImage(spr('frog', FROG, FROG_PAL, 10), snap(fx), 800);
        if (t > 8.1 && t < 8.4) { const len = snap(200 * Math.sin(((t - 8.1) / 0.3) * Math.PI)); c.fillStyle = '#c4553a'; c.fillRect(snap(fx) - len + 10, 830, len, 8); }
      }
    },
    front(c, t, S) {
      if (t > 12.6 && t < 13.1) bubble(c, 970, 590, '!');
      const [sx, sy] = swatAt(t);
      if (sy > -60) {
        swatter(c, sx, sy);
        if (t >= 14.4) { // stuck to the swatter like a sticker
          drawWalker(c, snap(sx - 60), snap(sy - 195), { frame: 1, hat: t < 15.3, shadow: false, rot: 4 });
        }
      }
      if (t >= 15.3) { // his hat comes loose and drops
        const u = clamp((t - 15.3) / 0.6), [hx, hy] = swatAt(15.3);
        const fly = t > 16.6 && t < 17.6 ? M.greetCurve(t - 17.0) : 0;
        drawHat(c, snap(hx - 50), snap(lerp(hy - 180, 820, ease.in(u)) - 40 * fly), -14 * fly);
      }
      // The fly. It is always just a bit quicker.
      const [x, y] = flyAt(t);
      if (t > 1.8 && t < 19) c.drawImage(spr('fly' + (Math.floor(t * 20) % 2), FLY[Math.floor(t * 20) % 2], { W: '#dfe9f2', K: C.second }, 6), snap(x, 2), snap(y - (t > 16.6 && t < 17.6 ? 40 * M.greetCurve(t - 17.0) : 0), 2));
    },
  });

  // ===================================================================== 15. DE TOVENAAR
  const WIZHAT = ['....Y.....', '....PP....', '...PPPP...', '...PYPP...', '..PPPPPP..', 'PPPPPPPPPP'];
  const WIZ = ['...SSSS.....', '...SESS....T', '..BBBBBB...T', '..BBBBBB...T', '.RRBBBBRRRST', 'RRRRBBRRRR.T', '.RRRRRRRR..T', '.RRRYRRRR..T', '.RRRRRRRR..T', 'RRRRRRRRRR.T', 'RRRRRRRRRR.T'];
  const WIZ_PAL = { P: '#4b3577', Y: '#e9c13b', S: C.skin, E: C.second, B: '#efe9dd', R: '#6a4ca3', T: C.bark };
  const CHICK = ['..RR....', '.WWWW...', 'WEWWW...', 'OWWWW..W', '.WWWWWWW', '.WWWWWW.', '..WWWW..', '..O..O..'];
  const TEAPOT = ['....KK....', '...KKKK...', '.KKKKKKKK.', 'KKKKKKKKKKK', 'KKkKKKKKK.KK', 'KKKKKKKKK..K', '.KKKKKKKK.', '..KKKKKK..'];
  const FLOWER = ['.Y.Y.', 'YYOYY', '.YYY.', '..G..', '.GG..', '..G..'];
  const ZAPS = [9.6, 11.4, 12.9, 14.6, 16.5];
  const FORMS = [[9.75, 'frog'], [11.55, 'chick'], [13.05, 'teapot'], [14.75, 'man'], [16.65, 'none']];
  function formAt(t) { let f = 'man'; for (const [a, k] of FORMS) if (t >= a) f = k; return f; }

  eps.push({
    n: 15, id: 'tovenaar', title: 'De tovenaar',
    stops: [[7.2, 99]],
    greets: [{ t: 3.0 }, { t: 7.6 }, { t: 15.3 }],
    hide: (t) => formAt(t) !== 'man',
    ghost: { t0: 20.4, x: 890, y: 620 },
    music: [[0, 9.4], [26.8, 30]],
    sfx: [[8.3, 'greet', 0, 4], [9.3, 'twinkle'], ...ZAPS.map((z) => [z, 'zap']), ...FORMS.map(([a]) => [a, 'plof']), [10.3, 'croak'], [10.9, 'croak'], [11.9, 'cluck'], [12.4, 'cluck'], [13.4, 'kettle', 0.8], [15.4, 'greet', 0, 4], [16.3, 'achoo'], [17.4, 'tick'], [18.2, 'oops']],
    back(c, t, S) {
      const fx = S.sx(S.at(3.0) + 170);
      if (onScreen(fx)) c.drawImage(spr('flower', FLOWER, { Y: '#e9c13b', O: '#c4553a', G: C.leafdk }, 10), snap(fx), 800);
    },
    front(c, t, S) {
      // The wizard, facing our walker.
      const wx = S.sx(S.at(7.2) + 230) + (t > 18.4 ? (t - 18.4) * 320 : 0);
      if (onScreen(wx)) {
        const sneeze = t > 16.3 && t < 16.6 ? 10 : 0, bob = t > 18.4 ? (Math.floor(t * 8) % 2) * 10 : 0;
        c.save(); c.translate(snap(wx) + 120, 0); c.scale(-1, 1);
        c.drawImage(spr('wiz', WIZ, WIZ_PAL, 10), sneeze, GY - 110 - bob);
        const gl = Math.max(M.greetCurve(t - 8.3), M.greetCurve(t - 15.4));
        c.save(); c.translate(10 + sneeze, GY - 170 - bob - 40 * gl); c.rotate((14 * gl * Math.PI) / 180);
        c.drawImage(spr('wizhat', WIZHAT, WIZ_PAL, 10), 0, 0);
        c.restore();
        c.restore();
        // the star on his staff glows before every spell
        const glow = ZAPS.some((z) => t > z - 0.35 && t < z + 0.1);
        if (glow) { c.fillStyle = C.accent; c.fillRect(snap(wx) - 10, GY - 120 - bob, 30, 30); }
      }
      if (t > 16.3 && t < 16.8) text(c, 'Hatsjoe!', snap(wx) + 60, 560, 5, C.cream, 'center', C.second);
      // The spell: sparkles from the staff to him, then a puff.
      for (const z of ZAPS) {
        if (t < z || t > z + 0.2) continue;
        const u = (t - z) / 0.2;
        c.fillStyle = C.accent;
        for (let k = 0; k < 8; k++) { const v = clamp(u - k * 0.05); c.fillRect(snap(lerp(wx, 990, v)), snap(lerp(740, 760, v) + 20 * Math.sin(k * 2 + t * 30)), 10, 10); }
      }
      for (const [a] of FORMS) puffs(c, t, a, 960, 780, { n: 9, reach: 110, size: 40, color: '#eee6f6', life: 0.9, rise: 40, seed: Math.round(a * 10) });
      const f = formAt(t);
      if (f === 'frog') { c.drawImage(spr('frog', FROG, FROG_PAL, 10), 920, 800); drawHat(c, 910, 762, 0); if (t > 10.3 && t < 10.9) bubble(c, 980, 620, '?'); }
      if (f === 'chick') { const fl = t > 12.2 && Math.floor(t * 8) % 2 ? 10 : 0; c.drawImage(spr('chick', CHICK, { R: '#c4553a', W: '#f4f0e4', E: C.second, O: '#e9a23b' }, 10), 920, 780 - fl); drawHat(c, 900, 742 - fl, 0); }
      if (f === 'teapot') {
        c.drawImage(spr('teapot', TEAPOT, { K: '#5d7fa6', k: '#f4f0e4' }, 10), 905, 780); drawHat(c, 915, 742, 0);
        if (t > 13.4) puffs(c, t, 13.4, 1030, 790, { n: 5, reach: 50, size: 20, color: '#f4f0e4', life: 0.8, rise: 80, seed: 3 });
      }
      if (f === 'none' && t < 17.4) drawHat(c, 900, snap(lerp(690, 820, ease.in(clamp((t - 16.65) / 0.75)))), 0);
      if (f === 'none' && t >= 17.4) drawHat(c, 900, 820, 0);
      if (t > 17.8 && t < 18.3) bubble(c, snap(wx) + 20, 560, '!');
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis.MANNETJE : this.MANNETJE);
