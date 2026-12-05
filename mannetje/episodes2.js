// De Eeuwige Wandelaar — afleveringen 6 tot 10.
(function (M) {
  'use strict';
  const { C, mix, clamp, lerp, ease, snap, hash, spr, text, bubble, drawWalker, drawHat, burst, puffs, WX, GY, W } = M;
  const eps = M.episodes;
  const HEADY = GY - 170;
  const BIRD = ['...BB.', '.BBBEY', 'BBBBB.', '..B...'];
  const BIRD_PAL = { B: '#c4553a', E: C.second, Y: C.accent };
  const BFLY = [['Y.Y', '.B.', 'Y.Y'], ['.Y.', 'YBY', '.Y.']];
  const arc = (u, y0, y1, h) => lerp(y0, y1, u) - h * 4 * u * (1 - u);

  // ===================================================================== 6. DE PADDENSTOEL
  const SHROOM_BIG = ['......RRRRRR......', '....RRRRwwRRRR....', '..RRRwwRRRRRRwRR..', '.RRRRRRRRRRwwRRRR.', 'RRwwRRRRRRRRRRRRRR', 'RRRRRRRwwRRRRRwwRR', '..cccccccccccccc..',
    '......SSSSSS......', '......SSSSSS......', '......SSSSSS......', '......SSSSSS......', '.....SSSSSSSS.....'];
  const SHROOM_PAL = { R: '#c8473b', w: '#f4f0e4', c: '#e9dcc0', S: '#efe4c8' };
  const SHROOM_SMALL = ['.RRRR.', 'RRwRRR', 'RRRRwR', '..SS..', '..SS..'];
  const RABBIT = ['.W.W..', '.W.W..', 'WWWW..', 'WEWWWW', 'WWWWWW', '.WWWW.'];
  // Bounces: [t0, t1, y0, y1, height] in dy (0 = ground, -144 = on the cap).
  const BOUNCES = [[11.4, 12.3, 0, -144, 260], [12.3, 13.5, -144, -144, 420], [13.5, 15.0, -144, -144, 650]];
  const CAP = -144;
  function bounceDy(t) {
    for (const [a, b, y0, y1, h] of BOUNCES) if (t >= a && t < b) return arc((t - a) / (b - a), y0, y1, h);
    if (t >= 15) return CAP - 1700 * (t - 15) - 900 * (t - 15) * (t - 15);
    return 0;
  }

  eps.push({
    n: 6, id: 'paddenstoel', title: 'De paddenstoel',
    stops: [[11.4, 99]],
    greets: [{ t: 3.0 }, { t: 7.0 }, { t: 12.75, h: 1.2 }, { t: 14.0, h: 1.6 }],
    hide: (t) => t >= 15.8,
    shakes: [[18.6, 1]],
    ghost: { t0: 21.0, x: 1240, y: 640 },
    fresh: { stop: 480 },
    music: [[0, 15.3], [26.8, 30]],
    sfx: [[11.4, 'jump'], [12.3, 'boing'], [13.5, 'boing'], [15.0, 'boing'], [15.05, 'stretch'], [17.4, 'whistle', 1.2], [18.6, 'thud'], [20.5, 'tick']],
    walker(t) {
      if (t < 11.4) return {};
      return { dy: snap(bounceDy(t)), frame: 2, shadow: false };
    },
    back(c, t, S) {
      const sx = S.sx(S.at(3.0) + 170);
      if (sx > -100 && sx < 2000) c.drawImage(spr('shroom-s', SHROOM_SMALL, SHROOM_PAL, 10), sx, 810);
      const rx = S.sx(S.at(7.0) + 170), hop = Math.max(0, Math.sin(t * 5)) * 30;
      if (rx > -100 && rx < 2000) c.drawImage(spr('rabbit', RABBIT, { W: '#efe9dd', E: C.second }, 10), rx, snap(800 - hop));
      // The giant mushroom, squashing a little on every landing.
      const mx = S.sx(S.at(11.9)) - 108;
      if (mx > -300 && mx < 2000) {
        const img = spr('shroom-b', SHROOM_BIG, SHROOM_PAL, 12);
        const sq = [12.3, 13.5, 15.0].some((b) => t > b && t < b + 0.15) ? 0.86 : 1;
        c.drawImage(img, mx, 860 - img.height * sq, img.width, img.height * sq);
      }
    },
    front(c, t) {
      // Head first into the ground, boots in the air.
      if (t >= 18.3) {
        const dy = t < 18.6 ? lerp(-1000, 70, ease.in((t - 18.3) / 0.3)) : 70;
        const kick = t > 18.8 && t < 20.6 ? (Math.floor(t * 6) % 2 ? 0 : 2) : 1;
        c.save(); c.beginPath(); c.rect(-100, -1200, 2200, 2058); c.clip();
        drawWalker(c, 1290, HEADY + snap(dy), { frame: kick, rot: 180, hat: false, shadow: false });
        c.restore();
        c.fillStyle = C.dirtdk; c.fillRect(1310, 852, 80, 10);
      }
      burst(c, t, 18.6, 1350, 850, { n: 16, spread: 300, up: 600, color: C.dirt, seed: 61, life: 0.8 });
      puffs(c, t, 18.6, 1350, 840, { n: 8, reach: 150, size: 40, color: '#d9d2bf', life: 1.2, rise: 30, seed: 62 });
      // His hat flutters down onto his boot.
      if (t >= 18.8) {
        const u = clamp((t - 18.8) / 1.7), x = 1290 + 40 * Math.sin(u * 9) * (1 - u), y = lerp(-80, 720, u);
        drawHat(c, snap(x), snap(y), u < 1 ? 18 * Math.sin(u * 9) : 0);
      }
    },
  });

  // ===================================================================== 7. HET GAT
  const HOLE = ['......KKKKKKKK......', '..KKKKKKKKKKKKKKKK..', 'KKKKKKKKKKKKKKKKKKKK', '..KKKKKKKKKKKKKKKK..'];
  const MOLE = ['..MMMM..', '.MMMMMM.', 'MEMMMMEM', 'MMMPPMMM', 'MMMMMMMM', 'MMMMMMMM'];
  const MOLE_PAL = { M: '#5a4a3f', E: '#f4f0e4', P: '#e39a9a' };
  const MOUND = ['...DDD...', '.DDDDDDD.', 'DDDDDDDDD'];
  function holeX(t, S) {
    const p12 = S.at(12.2) - 950;
    if (t < 10) return null;
    if (t < 10.6) return lerp(2000, 1040, ease.out((t - 10) / 0.6));
    if (t < 12.2) return 1040;
    if (t < 14.4) return 1040 - (S.pos - p12);
    if (t < 15.0) return lerp(-300, 830, ease.out((t - 14.4) / 0.6));
    if (t < 16.3) return 830;
    if (t < 17.3) return lerp(830, 2100, ease.in((t - 16.3) / 1.0));
    if (t < 18.0) return null;
    if (t < 18.5) return lerp(2100, 830, ease.out((t - 18) / 0.5));
    if (t < 20.0) return 830;
    if (t < 20.8) return lerp(830, -300, ease.in((t - 20) / 0.8));
    return null;
  }

  eps.push({
    n: 7, id: 'gat', title: 'Het gat',
    stops: [[10.4, 12.2], [15.0, 99]],
    greets: [{ t: 3.3 }, { t: 6.9 }, { t: 11.4, h: 1.2 }, { t: 13.6 }],
    hide: (t) => t >= 15.15,
    ghost: { t0: 21.0, x: 890, y: 700 },
    music: [[0, 14.6], [26.8, 30]],
    sfx: [[3.2, 'pop'], [6.8, 'pop'], [10.0, 'zip'], [12.2, 'jump'], [14.4, 'zip'], [15.2, 'fall', 1.4], [16.3, 'zip'], [18.0, 'zip'], [18.5, 'pop'], [19.0, 'greet', 0, 3], [20.0, 'zip']],
    walker(t) {
      if (t >= 12.2 && t < 12.9) return { dy: snap(arc((t - 12.2) / 0.7, 0, 0, 170)), frame: 2, shadow: false };
      return {};
    },
    back(c, t, S) {
      // Two mole hills; the mole pops up to be greeted.
      [[3.3, 3.0], [6.9, 6.6]].forEach(([g, pop], i) => {
        const mx = S.sx(S.at(g) + 170);
        if (mx < -200 || mx > 2000) return;
        const u = t - pop, h = u > 0 && u < 1.6 ? Math.min(1, u / 0.2, (1.6 - u) / 0.2) * 50 : 0;
        if (h > 0) {
          c.save(); c.beginPath(); c.rect(mx, 0, 100, 836); c.clip();
          c.drawImage(spr('mole', MOLE, MOLE_PAL, 10), mx + 10, snap(836 - h));
          c.restore();
        }
        c.drawImage(spr('mound', MOUND, { D: C.dirt }, 10), mx, 830);
      });
      const hx = holeX(t, S);
      if (hx != null) c.drawImage(spr('hole', HOLE, { K: '#0d0a08' }, 12), snap(hx), 846);
    },
    front(c, t, S) {
      if (t > 10.8 && t < 11.3) bubble(c, 970, 590, '?');
      if (t > 14.7 && t < 15.15) bubble(c, 970, 590, '!');
      // Falling into the hole: everything below the rim is hidden.
      if (t >= 15.15 && t < 15.8) {
        const u = t - 15.15;
        c.save(); c.beginPath(); c.rect(-100, -100, 2200, 958); c.clip();
        drawWalker(c, WX, HEADY + snap(0.5 * 2400 * u * u), { frame: 2, hat: false, shadow: false });
        c.restore();
      }
      if (t >= 15.15 && t < 16.1) {
        const u = Math.max(0, t - 15.55);
        c.save(); c.beginPath(); c.rect(-100, -100, 2200, 958); c.clip();
        drawHat(c, 900, snap(690 + 0.5 * 2400 * u * u), 0);
        c.restore();
      }
      // The mole comes back in the hole, wearing his hat, and greets.
      if (t >= 18.5 && t < 20.0) {
        const u = t - 18.5, h = Math.min(1, u / 0.2, (1.5 - u) / 0.2) * 60, hx = holeX(t, S) + 80;
        const gl = M.greetCurve(t - 19.0) * 0.9;
        c.save(); c.beginPath(); c.rect(-100, -100, 2200, 958); c.clip();
        c.drawImage(spr('mole', MOLE, MOLE_PAL, 10), snap(hx), snap(860 - h));
        drawHat(c, snap(hx - 10), snap(860 - h - 30 - gl * 40), -14 * gl);
        c.restore();
      }
    },
  });

  // ===================================================================== 8. DE REGENWOLK
  const CLOUD = ['....ddd.....', '..ddddddd.d.', '.dddddddddd.', 'dddddddddddd', '.DDDDDDDDDD.'];
  const sizeAt = (t) => (t < 5 ? 1 : Math.max(0.07, lerp(1, 0.07, (t - 5) / 12)));
  const FLOWER = ['.Y.Y.', 'YYOYY', '.YYY.', '..G..', '.GG..', '..G..'];

  eps.push({
    n: 8, id: 'regenwolk', title: 'De regenwolk',
    speed: (t) => (t < 5 ? 1 : t < 17 ? clamp(sizeAt(t) * 1.15) : 0),
    greets: [{ t: 3.4 }, { t: 8.4 }, { t: 12.4 }, { t: 15.8, h: 1.5 }],
    hide: (t) => t >= 19.25,
    ghost: { t0: 20.8, x: 890, y: 620 },
    music: [[0, 17.0], [26.8, 30]],
    sfx: [[2.0, 'rumble', 0.8], [4.0, 'rain', 13.0], [17.0, 'twinkle'], [18.0, 'chirp'], [19.2, 'peck'], [19.7, 'chirp']],
    walker(t) {
      const s = sizeAt(t);
      return { scale: s, dy: snap(85 * (1 - s), 2) };
    },
    back(c, t, S) {
      const fx = S.sx(S.at(8.4) + 150);
      if (fx > -100 && fx < 2000) c.drawImage(spr('rainflower', FLOWER, { Y: '#e9c13b', O: '#c4553a', G: C.leafdk }, 10), fx, 800);
      // The puddle under him grows.
      if (t > 5) { const w = snap(lerp(40, 260, clamp((t - 5) / 12)), 20); c.fillStyle = '#4f7aa6'; c.fillRect(960 - w / 2, 854, w, 10); }
    },
    front(c, t) {
      // The cloud follows him, rains only on him, then drifts away.
      if (t > 1.6 && t < 20) {
        const cx = t < 3 ? lerp(2100, 960, ease.out((t - 1.6) / 1.4)) : t < 17.5 ? 960 + 10 * Math.sin(t * 2) : lerp(960, 2200, ease.in((t - 17.5) / 2.5));
        const cy = t < 17.5 ? 420 : lerp(420, 120, ease.in((t - 17.5) / 2.5));
        const img = spr('raincloud', CLOUD, { d: '#6f7480', D: '#555a66' }, 22);
        if (t > 4 && t < 17) {
          c.fillStyle = '#3f6894';
          for (let i = 0; i < 44; i++) {
            const ph = ((t - 4) * 1.8 + hash(i)) % 1, x = cx - 110 + hash(i + 7) * 220, y = 500 + 360 * ph;
            if (y < 858) c.fillRect(snap(x, 2), snap(y, 2), 6, 24);
          }
        }
        c.drawImage(img, snap(cx - img.width / 2), snap(cy - img.height / 2));
      }
      // A robin comes by and picks him up.
      if (t > 17.8) {
        let x, y, f = 0;
        if (t < 18.6) { const u = (t - 17.8) / 0.8; x = lerp(1950, 1000, u); y = 828 - Math.abs(Math.sin(u * Math.PI * 4)) * 40; }
        else if (t < 19.6) { x = 1000; y = 828 + (t > 19.15 && t < 19.35 ? 10 : 0); }
        else { const u = t - 19.6; x = 1000 - 520 * u; y = 828 - 420 * u; f = Math.floor(t * 10) % 2; }
        const map = f ? ['......', '.BBBEY', 'BBBBB.', '.B.B..'] : BIRD;
        c.save(); c.translate(snap(x) + 24, snap(y)); c.scale(-1, 1);
        c.drawImage(spr('robin' + f, map, BIRD_PAL, 8), -24, 0);
        c.restore();
        if (t > 19.6 && x > -100) { c.fillStyle = C.tunic; c.fillRect(snap(x) - 6, snap(y) + 14, 8, 8); }
      }
    },
  });

  // ===================================================================== 9. DE FOUT
  const CURSOR = ['K.......', 'KK......', 'KWK.....', 'KWWK....', 'KWWWK...', 'KWWWWK..', 'KWWWWWK.', 'KWWKKKK.', 'KWK.....', 'KK......', 'K.......'];
  const copyCount = (t) => (t < 9.5 ? 0 : t < 11.5 ? 1 : t < 13.5 ? 3 : t < 15 ? 7 : 15);
  const COPY_X = [1240, 560, 1500, 260, 1720, 740, 1080, 380, 1400, 120, 640, 1600, 1840, 1000, 300];
  const copyAt = (i) => ({ x: COPY_X[i], dy: hash(i + 20) < 0.35 ? -snap(120 + hash(i + 40) * 380) : 0, t0: i < 1 ? 9.5 : i < 3 ? 11.5 : i < 7 ? 13.5 : 15, gone: 19.3 + i * 0.08 });
  const TEARS = [10, 12, 14, 16];

  eps.push({
    n: 9, id: 'fout', title: 'De fout',
    speed: (t) => (t < 17 ? 1 : 0),
    greets: [{ t: 3.0 }, { t: 9.8 }, { t: 15.2, h: 1.5 }],
    hide: (t) => t >= 20.0,
    ghost: { t0: 20.8, x: 890, y: 600 },
    music: [[0, 17.0], [26.8, 30]],
    sfx: [[10, 'glitch'], [12, 'glitch'], [14, 'glitch'], [16, 'glitch'], [9.5, 'pop'], [11.5, 'pop'], [13.5, 'pop'], [15.0, 'pop'], [17.0, 'click'], [17.4, 'error'], [19.0, 'click'], [19.3, 'deletes', 16], [20.6, 'stretch'], [21.9, 'tick']],
    walker(t, S) { return t >= 17 ? { frame: Math.floor(S.phase * 8) % 4 } : {}; },
    back(c, t, S) {
      const bx = S.sx(S.at(3.0) + 160);
      if (bx > -100 && bx < 2000) { const f = Math.floor(t * 8) % 2; c.drawImage(spr('bfly' + f, BFLY[f], { Y: '#e9a23b', B: C.second }, 10), snap(bx + 30 * Math.sin(t * 3)), snap(730 + 40 * Math.sin(t * 5))); }
      // His copies, walking in step with him, greeting when he greets.
      const n = copyCount(t), frame = t >= 17 ? Math.floor(S.phase * 8) % 4 : S.frame;
      for (let i = 0; i < 15; i++) {
        const cp = copyAt(i);
        if (i >= n || t >= cp.gone) continue;
        drawWalker(c, cp.x, HEADY + cp.dy, { frame, lift: S.greet.lift, l: S.greet.l, shadow: cp.dy === 0 });
      }
      for (let i = 0; i < 15; i++) { const cp = copyAt(i); puffs(c, t, cp.gone, cp.x + 60, HEADY + cp.dy + 90, { n: 6, reach: 60, size: 30, color: '#eef2f6', life: 0.5, rise: 0, seed: i }); }
    },
    front(c, t, S) {
      // He is deleted from the top down; only his hat is left, which then drops.
      if (t >= 20.0 && t < 20.6) {
        const wy = HEADY + 40 + snap(140 * ((t - 20.0) / 0.6));
        c.save(); c.beginPath(); c.rect(WX - 20, wy, 160, 400); c.clip();
        drawWalker(c, WX, HEADY, { frame: Math.floor(S.phase * 8) % 4, hat: false });
        c.restore();
        c.fillStyle = '#e9f0ff'; c.fillRect(WX - 10, wy, 140, 4);
      }
      if (t >= 20.0) {
        const y = t < 21.5 ? 690 : lerp(690, 820, ease.in(clamp((t - 21.5) / 0.4)));
        drawHat(c, 900, snap(y), 0);
      }
    },
    top(c, t, S) {
      // A short tear across the picture, four times (never more than once a second).
      for (const a of TEARS) {
        if (t < a || t > a + 0.25) continue;
        for (let k = 0; k < 6; k++) {
          const y = snap(hash(a * 10 + k) * 1000, 10), h = 30 + snap(hash(a + k * 3) * 60, 10), dx = snap((hash(a + k) - 0.5) * 120, 10);
          c.drawImage(c.canvas, 0, y, W, h, dx, y, W, h);
        }
      }
      // The error box and the cursor.
      if (t >= 17.4 && t < 19.2) {
        const pop = t < 17.5 ? 0.9 : 1, bx = 580, by = 340;
        c.save(); c.translate(960, 490); c.scale(pop, pop); c.translate(-960, -490);
        c.fillStyle = C.second; c.fillRect(bx - 10, by - 10, 780, 320);
        c.fillStyle = '#efe7cf'; c.fillRect(bx, by, 760, 300);
        c.fillStyle = '#8a3b2f'; c.fillRect(bx, by, 760, 60);
        text(c, 'Fout', bx + 30, by + 14, 5, '#fff6e0', 'left');
        c.fillStyle = '#fff6e0'; c.fillRect(bx + 700, by + 15, 30, 30);
        text(c, 'De wandelaar', bx + 380, by + 100, 5, C.second, 'center');
        text(c, 'reageert niet.', bx + 380, by + 150, 5, C.second, 'center');
        const press = t > 19.0;
        [['Wachten', bx + 70], ['Afsluiten', bx + 420]].forEach(([w, x], i) => {
          c.fillStyle = C.second; c.fillRect(x, by + 220, 270, 56);
          c.fillStyle = i === 1 && press ? '#c9bf9f' : '#fbf6e8'; c.fillRect(x + 5, by + 225, 260, 46);
          text(c, w, x + 135, by + 234, 4, C.second, 'center');
        });
        c.restore();
        const u = ease.io(clamp((t - 17.8) / 1.0)), cx = lerp(1700, 1140, u), cy = lerp(1000, 590, u);
        c.drawImage(spr('cursor', CURSOR, { K: C.second, W: '#ffffff' }, 6), snap(cx, 2), snap(cy, 2));
      }
    },
  });

  // ===================================================================== 10. DE SNEEUWBAL
  const SNOWMAN = ['...WWW...', '..WEWEW..', '..WWWOOO.', '...WWW...', '..WWWWW..', '.WWWWWWW.', '.WWWKWWW.', '.WWWWWWW.', 'WWWWWWWWW', 'WWWWKWWWW', 'WWWWWWWWW', '.WWWWWWW.'];
  const PINE = ['....W....', '...WWW...', '...GWG...', '..GGWGG..', '..WWGWW..', '.GGGGGGG.', '.WWGGGWW.', 'GGGGGGGGG', 'WWGGGGGWW', '....T....', '....T....'];
  function circle(c, cx, cy, r, col) {
    c.fillStyle = col;
    for (let y = -r; y < r; y += 10) {
      const yy = y + 5, w = Math.sqrt(Math.max(0, r * r - yy * yy));
      c.fillRect(snap(cx - w), snap(cy + y), snap(2 * w), 10);
    }
  }
  function ballAt(t) {
    if (t < 10.5) return null;
    if (t < 16) { const u = ease.in((t - 10.5) / 5.5); const r = lerp(10, 200, u); return { x: lerp(1780, 1150, u), r, y: 860 - r - lerp(140, 0, ease.out(u)) }; }
    if (t < 18.6) return { x: 1150 - 700 * (t - 16) - 60 * (t - 16) * (t - 16), r: 200, y: 660 };
    return null;
  }
  // Something stuck in the ball, pointing outward at angle a (radians, screen space).
  function stuck(c, b, a, draw) {
    c.save(); c.translate(b.x, b.y); c.rotate(a); c.translate(b.r - 20, 0); draw(); c.restore();
  }

  eps.push({
    n: 10, id: 'sneeuwbal', title: 'De sneeuwbal',
    sky: ['#aebfd2', '#dde5ee'],
    tint: () => ['#f1f5fa', 0.55],
    moon: false,
    stops: [[13.0, 99]],
    greets: [{ t: 3.8 }, { t: 7.8 }, { t: 14.2, h: 1.3 }],
    hide: (t) => t >= 16.05,
    shakes: [[16.05, 0.8], [19.6, 0.5]],
    ghost: { t0: 20.8, x: 890, y: 640 },
    music: [[0, 12.8], [26.8, 30]],
    sfx: [[10.5, 'rumble', 2.5], [13.0, 'rumble', 3.0], [16.05, 'thud'], [16.1, 'rumble', 2.0], [19.6, 'crash'], [20.5, 'tick']],
    back(c, t, S) {
      const sx = S.sx(S.at(3.8) + 170);
      if (sx > -100 && sx < 2000) c.drawImage(spr('snowman', SNOWMAN, { W: '#f6f8fb', E: C.second, O: '#e07a2e', K: C.second }, 10), sx, 740);
      const px = S.sx(S.at(7.8) + 170);
      if (px > -100 && px < 2000) c.drawImage(spr('pine', PINE, { W: '#f6f8fb', G: C.leafdk, T: C.bark }, 12), px, 728);
      // A snowy rim on the ground.
      c.fillStyle = '#f6f8fb'; c.fillRect(0, 850, W, 10);
    },
    front(c, t) {
      if (t > 13.3 && t < 14.0) bubble(c, 970, 590, '?');
      const b = ballAt(t);
      if (b) {
        const rot = t < 16 ? 0 : -(1150 - b.x) / b.r;
        if (t >= 16) {
          stuck(c, b, rot - 0.3, () => { c.fillStyle = C.pants; c.fillRect(0, -22, 80, 18); c.fillRect(0, 4, 80, 18); c.fillStyle = C.second; c.fillRect(80, -26, 20, 26); c.fillRect(80, 0, 20, 26); });
          stuck(c, b, rot + 1.4, () => { c.fillStyle = C.bark; c.fillRect(0, -5, 130, 10); });
          stuck(c, b, rot + 3.2, () => { c.fillStyle = C.tunic; c.fillRect(0, -8, 30, 16); c.fillStyle = C.skin; c.fillRect(30, -8, 16, 16); });
        }
        circle(c, b.x, b.y, b.r + 8, '#6f8299');
        circle(c, b.x + 8, b.y + 8, b.r, '#b9c6d5');
        circle(c, b.x, b.y, b.r - 4, '#f2f6fa');
        if (b.r > 60) { c.fillStyle = '#dfe7ef'; c.fillRect(snap(b.x - b.r * 0.4), snap(b.y - b.r * 0.5), 20, 10); c.fillRect(snap(b.x + b.r * 0.2), snap(b.y + b.r * 0.3), 30, 10); }
      }
      burst(c, t, 16.05, 960, 830, { n: 26, spread: 420, up: 700, color: '#f6f8fb', seed: 101, life: 1.0 });
      // After a crash far away, his hat comes flying back.
      if (t >= 19.7) {
        const u = clamp((t - 19.7) / 0.8), x = lerp(-120, 900, u), y = t < 20.5 ? lerp(300, 820, u) - 260 * Math.sin(u * Math.PI) : 820;
        drawHat(c, snap(x), snap(y), t < 20.5 ? 540 * u : 0);
      }
    },
    top(c, t) {
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 70; i++) {
        const sz = hash(i + 5) < 0.5 ? 10 : 6;
        const x = ((hash(i) * 2000 - 40 * t * (0.5 + hash(i + 1)) + 20 * Math.sin(t + i)) % 2000 + 2000) % 2000 - 40;
        const y = (hash(i + 2) * 1100 + t * (70 + 60 * hash(i + 3))) % 1100 - 10;
        c.globalAlpha = 0.85; c.fillRect(snap(x, 2), snap(y, 2), sz, sz);
      }
      c.globalAlpha = 1;
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis.MANNETJE : this.MANNETJE);
