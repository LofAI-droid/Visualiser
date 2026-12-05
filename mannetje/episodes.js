// De Eeuwige Wandelaar — vijf afleveringen van 30 s.
// Elke keer wandelt hij, groet hij (hoedje op) en komt hij op een absurde manier aan zijn einde.
// Daarna: een spookje groet nog één keer, "Einde." ... en een nieuwe wandelaar stapt het beeld in.
(function (M) {
  'use strict';
  const { C, mix, clamp, lerp, ease, snap, hash, spr, paint, text, bubble, drawWalker, drawHat, burst, puffs, WX, GY } = M;
  const eps = M.episodes;
  const HEADY = GY - 170; // top of the walker sprite

  // ===================================================================== 1. DE PIANO
  const PIANO = ['......................BB..', '.....................BB...', '....................BB....', '...................BB.....', '..................BB......',
    'BBBBBBBBBBBBBBBBBBBBBBBBB.', 'BbbbbbbbbbbbbbbbbbbbbbbBBB', 'WKWKKWKWKKWKWKKWBBBBBBBBBB', 'WWWWWWWWWWWWWWWWBBBBBBBBB.', 'BBBBBBBBBBBBBBBBBBBBBBBB..',
    '.BB.................BB....', '.BB.................BB....', '.BB.................BB....', '.BB.................BB....', '.BB..........G......BB....', 'BBBB........GGG....BBBB...'];
  const PIANO_PAL = { B: '#1c1714', b: '#3d342e', W: '#f4f0e4', K: '#1c1714', G: '#c9a640' };
  const BIRD = ['...BB.', '.BBBEY', 'BBBBB.', '..B...'];
  const BIRD_PAL = { B: '#c4553a', E: C.second, Y: C.accent };
  const SHEEP = ['.....wwwww..', 'FF.wwwwwwwww', 'FEFwwwwwwwww', 'FF.wwwwwwwww', '...wwwwwwww.', '....L..L.L..', '....L..L.L..'];
  const SHEEP_PAL = { w: '#f4f1e8', F: '#3b2f2a', E: C.accent, L: '#3b2f2a' };

  eps.push({
    n: 1, id: 'piano', title: 'De piano',
    stops: [[15.6, 99]],
    greets: [{ t: 2.9 }, { t: 7.9 }, { t: 16.8, h: 1.2 }],
    hide: (t) => t >= 18.1,
    shakes: [[18.1, 1]],
    ghost: { t0: 19.6, x: 890, y: 560 },
    music: [[0, 15.9], [26.8, 30]],
    sfx: [[3.2, 'chirp'], [8.1, 'baa'], [15.9, 'whistle', 2.2], [18.1, 'crash'], [18.12, 'cluster'], [19.0, 'tick'], [19.5, 'plink']],
    back(c, t, S) {
      // A fence post with a robin that flies off after the greeting.
      const px = S.sx(S.at(2.9) + 170);
      if (px > -100 && px < 2000) {
        c.fillStyle = C.bark; c.fillRect(px, 790, 20, 70);
        c.fillStyle = mix(C.bark, C.second, 0.7); c.fillRect(px, 790, 20, 10);
        const u = Math.max(0, t - 3.5), flap = Math.floor(t * 10) % 2;
        c.drawImage(spr('bird' + (u > 0 ? flap : 0), u > 0 && flap ? ['......', '.BBBEY', 'BBBBB.', '.B.B..'] : BIRD, BIRD_PAL, 8), snap(px - 18 + 380 * u), snap(758 - 420 * u - 60 * u * u));
      }
      // A sheep that doesn't greet back.
      const sx = S.sx(S.at(7.9) + 170);
      if (sx > -200 && sx < 2000) c.drawImage(spr('sheep', SHEEP, SHEEP_PAL, 10), sx, 790);
      // The shadow that keeps growing under him.
      if (t > 12.5 && t < 18.1) {
        const w = snap(30 + 240 * ease.in(clamp((t - 12.5) / 5.6)), 20);
        c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(950 - w / 2, 856, w, 14);
      }
      // Under the piano: his boots stick out on one side, his stick on the other.
      if (t >= 18.1) {
        c.fillStyle = C.tunic; c.fillRect(840, 850, 220, 10);
        c.fillStyle = C.second; c.fillRect(790, 850, 40, 10); c.fillRect(800, 840, 20, 10);
        c.fillStyle = C.bark; c.fillRect(1070, 850, 70, 10);
        c.fillStyle = C.skin; c.fillRect(1060, 850, 10, 10);
      }
    },
    front(c, t, S) {
      if (t > 15.9 && t < 16.7) bubble(c, 970, 590, '!');
      if (t > 17.3) {
        const u = clamp((t - 17.3) / 0.8), y = t < 18.1 ? snap(lerp(-200, 700, ease.in(u))) : 700;
        const img = spr('piano', PIANO, PIANO_PAL, 10);
        const sq = t >= 18.1 && t < 18.3 ? 0.86 : 1;
        c.drawImage(img, 820, y + img.height * (1 - sq), img.width, img.height * sq);
      }
      if (t >= 18.1) {
        const u = t - 18.1, hu = Math.min(u, 0.9), hy = u < 0.9 ? 690 - 700 * hu + 800 * hu * hu : 710;
        drawHat(c, 900, snap(hy), u < 0.9 ? 400 * hu : 0);
      }
      burst(c, t, 18.1, 830, 850, { n: 10, spread: 260, up: 420, color: C.stone, seed: 1, life: 0.6 });
      burst(c, t, 18.1, 1070, 850, { n: 10, spread: 260, up: 420, color: C.dirt, seed: 2, life: 0.6 });
      puffs(c, t, 18.1, 950, 840, { n: 10, reach: 200, size: 50, color: '#d9d2bf', life: 1.4, rise: 30, seed: 3 });
    },
  });

  // ===================================================================== 2. TE BELEEFD
  const rise = (t) => { const u = t - 15; if (u <= 0) return 0; if (u < 2) return 30 * u * u; const v = u - 2; return 120 + 120 * v + 60 * v * v; };
  const TULIP = ['.R.R.R.', '.RRRRR.', '.RRRRR.', '..RRR..', '...G...', '.L.G...', '..LG.L.', '...GLL.', '...G...'];
  const SNAIL = ['E.E........', '.B.B..SSSS.', '..BB.SsSSsS', '..BB.SsSsSS', '..BBBSsssSS', '.BBBBBBBBBBB'];
  const STAR4 = ['....Y....', '....Y....', '...YYY...', 'YYYYWYYYY', '...YYY...', '....Y....', '....Y....'];
  const GULL = [['B.....B', '.B...B.', '..BBB..'], ['..BBB..', '.B...B.', 'B.....B']];

  eps.push({
    n: 2, id: 'beleefd', title: 'Te beleefd',
    stops: [[13.4, 99]],
    greets: [{ t: 2.8, h: 1, pitch: 0 }, { t: 6.6, h: 1.7, pitch: 1 }, { t: 10.9, h: 2.6, pitch: 2 }],
    camY: (t) => Math.max(0, rise(t) - 300),
    night: (t) => clamp((Math.max(0, rise(t) - 300) - 500) / 1800),
    hide: (t) => t >= 24,
    fresh: false,
    music: [[0, 13.5], [26.9, 30]],
    sfx: [[3.0, 'boing'], [13.6, 'stretch'], [15.0, 'float', 8.8], [24.0, 'twinkle'], [27.0, 'stretch']],
    walker(t) {
      if (t < 13.6) return {};
      const up = clamp((t - 13.6) / 0.8), r = rise(t), e = ease.io(clamp((t - 21) / 3));
      return {
        dx: snap(290 * e),
        lift: snap(110 * ease.out(up)), l: 0.25 * up,
        dy: -snap(Math.min(r, 300)) + snap(125 * e),
        frame: r > 0 ? (Math.floor(t * 2) % 2 ? 3 : 1) : 1,
        shadow: r < 10,
        scale: t > 21 ? lerp(1, 0.22, ease.io(clamp((t - 21) / 3))) : 1,
      };
    },
    back(c, t, S) {
      const cy = Math.round(S.camY);
      const fx = S.sx(S.at(2.8) + 170);
      if (fx > -100 && fx < 2000) c.drawImage(spr('tulip', TULIP, { R: '#d9534f', G: C.leafdk, L: C.leaf }, 10), fx, 770 + cy);
      const nx = S.sx(S.at(6.6) + 170);
      if (nx > -100 && nx < 2000) c.drawImage(spr('snail', SNAIL, { S: '#b5763a', s: '#e0a35c', B: '#c9b98a', E: C.second }, 8), nx, 812 + cy);
      if (t > 9.4 && t < 13.6) {
        const x = 1950 - 560 * (t - 9.4), y = 470 + 20 * Math.sin(t * 6);
        c.drawImage(spr('gull' + (Math.floor(t * 6) % 2), GULL[Math.floor(t * 6) % 2], { B: C.second }, 10), snap(x), snap(y));
      }
    },
    front(c, t) {
      if (t >= 23.9) {
        const k = t < 24.3 ? ease.back(clamp((t - 23.9) / 0.4)) : 1 + 0.12 * Math.sin((t - 24.3) * 3);
        const p = Math.max(2, Math.round(8 * k));
        const img = spr('star4-' + p, STAR4, { Y: C.accent, W: '#ffffff' }, p);
        const cx = 1250, cy = 600;
        c.drawImage(img, cx - img.width / 2, cy - img.height / 2);
        c.drawImage(spr('tinyhat', ['....HHH.....', '...HHHHH....', '...hhhhh....', '.HHHHHHHHH..'], { H: C.second, h: C.accent }, 3), cx - 15, cy - img.height / 2 - 10);
      }
      burst(c, t, 23.9, 1250, 600, { n: 18, spread: 300, up: 260, g: 0, color: C.accent, seed: 5, life: 0.9, fade: true });
    },
    top(c, t) {
      // ...and the next walker, already on his way up.
      if (t >= 27) {
        const u = clamp((t - 27) / 3), y = snap(lerp(1150, 640, ease.out(u)));
        drawWalker(c, 320, y, { frame: Math.floor(t * 2) % 2 ? 3 : 1, lift: 110, l: 0.25, shadow: false, scale: 0.5 });
      }
    },
  });

  // ===================================================================== 3. DE BEEK
  const WHALE = ['..........BBBBBBBBBB............', '......BBBBBBBBBBBBBBBBB.......BB', '...BBBBBBBBBBBBBBBBBBBBBB....BBB', '..BBBBBEBBBBBBBBBBBBBBBBBB..BBBB',
    '.BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.', 'MMMMMMMMBBBBBBBBBBBBBBBBBBBBB...', 'MRRRRRMMMBBBBBBBBBBBBBBBBBBB....', 'MMMMMMMMbbbbbbbbbbbbbbbbbbb.....',
    '.bbbbbbbbbbbbbbbbbbbbbbbbb......', '..bbbbbbbbbbbbbbbbbbbbbbb.......', '....bbbbbbbbbbbbbbbbbbb.........'];
  const WHALE_PAL = { B: mix(C.ground, C.second, 0.42), b: mix(C.accent, C.ground, 0.55), M: C.second, R: '#d9776b', E: '#f4f0e4' };
  const FISH = ['.AAA....A', 'AAAAA..AA', 'AEAAAAAAA', 'AAAAA..AA', '.AAA....A'];
  const FISH_PAL = { A: mix(C.accent, C.main, 0.55), E: C.second };
  const JUMPS = [{ a: 10.3, d: 1.2, x0: 235, x1: 65, h: 240, p: 10 }, { a: 11.6, d: 1.3, x0: 245, x1: 55, h: 300, p: 14 }];
  const bridgeAt = (S) => S.at(13.0) - 150;

  eps.push({
    n: 3, id: 'beek', title: 'De beek',
    stops: [[13.0, 99]],
    greets: [{ t: 10.5 }, { t: 11.9, h: 1.3 }],
    hide: (t) => t >= 15.85,
    shakes: [[15.6, 0.6], [17.6, 0.8]],
    ghost: { t0: 20.9, x: 890, y: 640 },
    fresh: { stop: 480 },
    music: [[0, 14.0], [26.8, 30]],
    sfx: [[10.3, 'splash'], [11.5, 'splash'], [11.6, 'splash'], [12.9, 'splash'], [14.3, 'bubble'], [14.6, 'bubble'], [14.9, 'bubble'], [15.0, 'rumble', 0.6], [15.6, 'bigsplash'], [15.85, 'gulp'], [17.6, 'bigsplash'], [18.6, 'spout', 2.0], [21.0, 'tick']],
    back(c, t, S) {
      const ox = S.sx(bridgeAt(S));
      if (ox < -400 || ox > 2000) return;
      const jit = t > 14.6 && t < 15.7 ? snap(Math.sin(t * 60) * 6, 2) : 0;
      c.fillStyle = C.water; c.fillRect(ox + 40, 856, 220, 230);
      c.fillStyle = mix(C.water, C.accent, 0.65); c.fillRect(ox + 40, 856 + jit, 220, 10);
      for (let i = 0; i < 6; i++) c.fillRect(ox + 40 + snap(((i * 53 + t * 40) % 170)), 890 + (i % 3) * 50, 20 + (i % 2) * 20, 10);
      const reed = ['.C..C', '.C..C', '.R.RR', '.RRR.', 'RRR..', '.R...'];
      const rimg = spr('reed', reed, { C: C.bark, R: C.leafdk }, 10);
      c.drawImage(rimg, ox - 20, 800); c.drawImage(rimg, ox + 250, 800);
      // Bubbles before the whale.
      if (t > 14.2 && t < 15.6) {
        c.fillStyle = mix(C.water, C.accent, 0.4);
        for (let i = 0; i < 8; i++) { const ph = ((t - 14.2) * 1.6 + hash(i)) % 1; c.fillRect(ox + 60 + snap(hash(i + 9) * 180), snap(1000 - 150 * ph), 10, 10); }
      }
      // Fish jumps.
      for (const j of JUMPS) {
        const p = (t - j.a) / j.d;
        if (p <= 0 || p >= 1) continue;
        const x = ox + lerp(j.x0, j.x1, p), y = 880 - j.h * 4 * p * (1 - p);
        c.save(); c.beginPath(); c.rect(-100, -100, 2200, 966); c.clip();
        c.translate(snap(x), snap(y)); c.rotate((lerp(45, -45, p) * Math.PI) / 180);
        const img = spr('fish' + j.p, FISH, FISH_PAL, j.p); c.drawImage(img, -img.width / 2, -img.height / 2);
        c.restore();
      }
      if (t < 15.85) {
        const wood = C.bark, lit = mix(C.bark, C.accent, 0.65), dark = mix(C.bark, C.second, 0.7);
        c.fillStyle = dark; c.fillRect(ox + 60, 866, 20, 120); c.fillRect(ox + 220, 866, 20, 120);
        c.fillStyle = wood; c.fillRect(ox, 770, 20, 90); c.fillRect(ox + 140, 770, 20, 90); c.fillRect(ox + 280, 770, 20, 90);
        c.fillStyle = lit; c.fillRect(ox, 780, 300, 10);
        c.fillStyle = wood; c.fillRect(ox, 810, 300, 10);
        paint(c, ['pPPPpPPPpPPPpPPPpPPPpPPPpPPPpP', 'qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq'], { P: wood, p: lit, q: dark }, ox, 860, 10);
      } else if (t < 17.5) {
        // Splinters of the bridge.
        burst(c, t, 15.85, ox + 150, 860, { n: 12, spread: 320, up: 560, color: C.bark, seed: 7, life: 1.2, size: 10 });
      }
    },
    front(c, t, S) {
      const ox = S.sx(bridgeAt(S));
      if (t > 14.0 && t < 14.8) bubble(c, 970, 590, '?');
      if (t > 15.6 && t < 17.6) {
        const u = (t - 15.6) / 2, k = Math.sin(u * Math.PI), cx = lerp(ox + 190, ox + 110, u) - 240 * k, cy = 1020 - 760 * k, rot = 80 * Math.cos(u * Math.PI);
        c.save();
        c.beginPath(); c.rect(-200, -400, 2400, 1256); c.rect(ox + 40, 856, 220, 400); c.clip();
        c.translate(snap(cx), snap(cy)); c.rotate((rot * Math.PI) / 180);
        const img = spr('whale', WHALE, WHALE_PAL, 18);
        c.drawImage(img, -img.width / 2, -img.height / 2);
        c.restore();
      }
      const water = mix(C.water, C.accent, 0.55);
      burst(c, t, 15.6, ox + 150, 860, { n: 26, spread: 420, up: 900, color: water, seed: 11, life: 1.2, size: 20 });
      burst(c, t, 17.6, ox + 150, 860, { n: 30, spread: 480, up: 1000, color: water, seed: 12, life: 1.3, size: 20 });
      for (const j of JUMPS) for (const [tt, xx] of [[j.a, j.x0], [j.a + j.d, j.x1]]) burst(c, t, tt, ox + xx, 862, { n: 6, spread: 120, up: 300, color: water, seed: tt * 10, life: 0.5 });
      // The whale's spout lifts his hat, then drops it on the bank.
      if (t > 18.6 && t < 20.7) {
        const hh = (380 * ease.out(clamp((t - 18.6) / 0.5)) + 15 * Math.sin(t * 14)) * (1 - clamp((t - 20.4) / 0.25));
        const x = ox + 120;
        c.fillStyle = water; c.fillRect(x, snap(856 - hh), 60, snap(hh));
        c.fillStyle = mix(water, '#ffffff', 0.5); c.fillRect(x + 20, snap(856 - hh), 10, snap(hh));
        c.fillStyle = water; c.fillRect(x - 20, snap(856 - hh) - 10, 100, 20);
        if (t < 20.4) drawHat(c, x - 20, snap(856 - hh - 50), 8 * Math.sin(t * 9));
      }
      if (t >= 20.4) {
        const u = clamp((t - 20.4) / 0.6), x = lerp(ox + 100, 700, u), y = t < 21 ? lerp(470, 820, ease.in(u)) - 200 * Math.sin(u * Math.PI) : 820;
        drawHat(c, snap(x), snap(y), t < 21 ? 360 * u : -8);
      }
    },
  });

  // ===================================================================== 4. DE RAND
  const edgeAt = (S) => S.at(15.3);
  const BFLY = [['Y.Y', '.B.', 'Y.Y'], ['.Y.', 'YBY', '.Y.']];
  const SHROOM = ['.RRRR.', 'RRwRRR', 'RRRRwR', '..SS..', '..SS..'];

  eps.push({
    n: 4, id: 'rand', title: 'De rand',
    stops: [[16.0, 99]],
    greets: [{ t: 3.4 }, { t: 7.2 }, { t: 10.6, h: 1.1 }, { t: 17.7, h: 1.2 }],
    hide: (t) => t > 21,
    ghost: { t0: 22.6, x: 890, y: 1000 },
    fresh: (S) => ({ stop: snap(S.sx(edgeAt(S)) - 150) }),
    music: [[0, 16.2], [26.8, 30]],
    sfx: [[16.3, 'blip'], [17.2, 'blip'], [18.9, 'oops'], [19.4, 'fall', 2.8], [22.3, 'plof']],
    walker(t, S) {
      const o = { shadow: 960 < S.sx(edgeAt(S)) };
      if (t >= 17.2) o.front = true;
      if (t >= 19.4) { const u = t - 19.4; o.dy = snap(0.5 * 2800 * u * u); o.hat = false; }
      return o;
    },
    back(c, t, S) {
      const bx = S.sx(S.at(3.4) + 160);
      if (bx > -100 && bx < 2000) {
        const f = Math.floor(t * 8) % 2;
        c.drawImage(spr('bfly' + f, BFLY[f], { Y: '#e9a23b', B: C.second }, 10), snap(bx + 30 * Math.sin(t * 3)), snap(730 + 40 * Math.sin(t * 5)));
      }
      const mx = S.sx(S.at(7.2) + 170);
      if (mx > -100 && mx < 2000) c.drawImage(spr('shroom', SHROOM, { R: '#c8473b', w: '#f4f0e4', S: '#efe4c8' }, 10), mx, 810);
      // A sign, which he greets politely.
      const sx = S.sx(S.at(10.6) + 170);
      if (sx > -300 && sx < 2000) {
        c.fillStyle = C.bark; c.fillRect(sx + 90, 720, 20, 140);
        c.fillStyle = mix(C.bark, C.second, 0.6); c.fillRect(sx - 10, 600, 220, 150);
        c.fillStyle = mix(C.bark, C.accent, 0.55); c.fillRect(sx, 610, 200, 130);
        ['Einde', 'van de', 'wereld'].forEach((w, i) => text(c, w, sx + 100, 622 + i * 38, 4, C.second, 'center'));
      }
      // Beyond the edge: nothing at all.
      const X = S.sx(edgeAt(S));
      if (X < 2000) {
        c.fillStyle = C.void; c.fillRect(X, -100, 2200 - X, 1300);
        for (let y = -40; y < 1120; y += 40) { const k = Math.floor(hash(y * 0.37 + 3) * 3) * 20; c.fillRect(X - k, y, k, 40); }
        c.fillStyle = '#16142a';
        const g0 = X + ((80 - (((X % 80) + 80) % 80)) % 80);
        for (let x = g0; x < 1920; x += 80) c.fillRect(x, 0, 2, 1080);
        for (let y = 0; y < 1080; y += 80) c.fillRect(Math.max(X, 0), y, 1920, 2);
        const crumbs = [C.leaf, C.dirt, C.sky, C.cloud, C.stone, C.far];
        for (let i = 0; i < 16; i++) {
          c.fillStyle = crumbs[i % crumbs.length];
          const yy = (hash(i + 1) * 1080 + t * (20 + 30 * hash(i + 4))) % 1080;
          c.fillRect(snap(X + 20 + hash(i + 2) * 260), snap(yy), 10, 10);
        }
      }
    },
    front(c, t) {
      if (t > 16.3 && t < 17.1) bubble(c, 970, 590, '?');
      if (t > 18.9 && t < 19.4) bubble(c, 970, 590, '!');
      if (t >= 19.4 && t < 21) {
        const u = t - 19.4, hu = Math.max(0, u - 0.35);
        drawHat(c, 900, snap(690 + 0.5 * 2800 * hu * hu), 0);
      }
    },
  });

  // ===================================================================== 5. DE VALLENDE STER
  const STAR = ['...Y...', '...Y...', '..YYY..', 'YYYWYYY', '..YYY..', '.YY.YY.', 'YY...YY'];
  const FACE = ['....Y....', '...YYY...', 'YYYYYYYYY', '.YEYYYEY.', '..YYYYY..', '.YYY.YYY.', 'YY.....YY'];
  function starAt(t) {
    if (t < 9.8) return null;
    if (t < 11.0) { const u = (t - 9.8) / 1.2; return { x: lerp(1950, 250, u), y: lerp(100, 330, u), p: 5, moving: true }; }
    if (t < 12.4) return { x: 250 + 6 * Math.sin(t * 9), y: 330, p: 5 };
    if (t < 13.4) { const u = ease.io((t - 12.4) / 1.0); return { x: lerp(250, 1450, u), y: lerp(330, 140, u) - 120 * Math.sin(u * Math.PI), p: 5, moving: true }; }
    if (t < 16.4) { const u = ease.in((t - 13.4) / 3.0); return { x: lerp(1450, 960, u), y: lerp(140, 770, u), p: Math.round(lerp(5, 14, u)), moving: true }; }
    return null;
  }

  eps.push({
    n: 5, id: 'ster', title: 'De vallende ster',
    night: () => 1, flies: true,
    stops: [[13.6, 99]],
    greets: [{ t: 3.0 }, { t: 7.0 }, { t: 10.6 }, { t: 14.4, h: 1.4 }],
    hide: (t) => t >= 19.6,
    shakes: [[16.4, 1.2]],
    ghost: { t0: 20.8, x: 890, y: 560 },
    music: [[0, 13.6], [26.8, 30]],
    sfx: [[9.8, 'zoom', 1.2], [12.4, 'zoomback', 1.0], [13.4, 'whistle', 3.0], [15.6, 'blip'], [16.4, 'boom'], [17.83, 'tick'], [18.4, 'blink'], [18.9, 'blink'], [19.6, 'crumble']],
    walker(t) {
      if (t < 16.4) return {};
      return { pal: 'char', hat: false, frame: 1, shadow: false, lift: 0, l: 0 };
    },
    back(c, t) {
      // Trail and star.
      const st = starAt(t);
      if (st) {
        if (st.moving) for (let k = 8; k >= 1; k--) {
          const q = starAt(t - k * 0.035);
          if (!q) continue;
          c.globalAlpha = 0.5 * (1 - k / 9); c.fillStyle = C.accent;
          const sz = snap(st.p * 3, 2); c.fillRect(snap(q.x - sz / 2, 2), snap(q.y - sz / 2, 2), sz, sz);
        }
        c.globalAlpha = 1;
        const img = spr('star' + st.p, STAR, { Y: C.accent, W: '#ffffff' }, st.p);
        c.drawImage(img, snap(st.x - img.width / 2, 2), snap(st.y - img.height / 2, 2));
      }
      if (t >= 16.4) {
        c.fillStyle = '#1a1411'; c.fillRect(820, 852, 280, 14);
        c.fillStyle = C.dirtdk; c.fillRect(800, 846, 20, 10); c.fillRect(1100, 846, 20, 10);
        // The star, rather embarrassed, next to him.
        const blink = [20.4, 22.2, 23.8, 27.6].some((b) => t > b && t < b + 0.15);
        c.drawImage(spr('face' + (blink ? 1 : 0), FACE, { Y: C.accent, E: blink ? C.accent : C.second }, 8), 1110, 800);
      }
    },
    front(c, t) {
      if (t > 15.6 && t < 16.3) bubble(c, 970, 590, '!');
      // Blinks in the charred face.
      if ([18.4, 18.9].some((b) => t > b && t < b + 0.15) && t < 19.6) { c.fillStyle = '#1a1411'; c.fillRect(WX + 60, HEADY + 50, 10, 10); }
      // The hat: blown up, lands back on his head, smokes, then drops onto the little heap.
      if (t >= 16.4) {
        const u = t - 16.4;
        let y, rot = 0;
        if (u < 1.43) { y = 690 - 1000 * u + 700 * u * u; rot = 720 * u; }
        else if (t < 19.6) y = 690;
        else y = lerp(690, 800, ease.in(clamp((t - 19.6) / 0.6)));
        drawHat(c, 900, snap(y), rot);
        if (t > 17.9 && t < 21) {
          c.fillStyle = '#9a948a';
          for (let i = 0; i < 4; i++) { const ph = ((t - 17.9) * 0.8 + i / 4) % 1; c.globalAlpha = 0.7 * (1 - ph); c.fillRect(snap(940 + 20 * Math.sin(ph * 6 + i)), snap(y - 20 - 120 * ph), 10, 10); }
          c.globalAlpha = 1;
        }
      }
      // He crumbles to a small heap of pixels.
      if (t >= 19.6) {
        const map = M.walkerMap(1), P = M.PAL.char;
        let i = 0;
        for (let cy = 0; cy < map.length; cy++) for (let cx = 0; cx < map[cy].length; cx++) {
          const ch = map[cy][cx];
          if (ch === '.') continue;
          i++;
          const d = (16 - cy) * 0.02 + hash(i) * 0.15, u = Math.max(0, t - 19.6 - d);
          const y0 = HEADY + cy * 10, ty = 850 - 10 * Math.floor(hash(i + 50) * 4);
          const y = Math.min(y0 + 0.5 * 2600 * u * u, ty), k = clamp((y - y0) / Math.max(1, ty - y0));
          const x = WX + cx * 10 + (hash(i + 99) - 0.5) * 90 * k;
          c.fillStyle = P[ch] || '#1a1411'; c.fillRect(snap(x), snap(y), 10, 10);
        }
      }
      puffs(c, t, 16.4, 960, 800, { n: 12, reach: 230, size: 80, color: '#9a948a', life: 2.6, rise: 40, seed: 21 });
      puffs(c, t, 16.7, 960, 760, { n: 10, reach: 160, size: 70, color: '#bdb6aa', life: 2.2, rise: 60, seed: 22 });
      burst(c, t, 16.4, 960, 850, { n: 18, spread: 420, up: 700, color: C.accent, seed: 23, life: 0.9, fade: true });
    },
    top(c, t) {
      if (t > 16.4 && t < 16.9) { c.fillStyle = '#fffbe9'; c.globalAlpha = 0.9 * (1 - (t - 16.4) / 0.5); c.fillRect(-50, -50, 2100, 1200); c.globalAlpha = 1; }
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis.MANNETJE : this.MANNETJE);
