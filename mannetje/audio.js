// De Eeuwige Wandelaar — chiptune score and sound effects, synthesised from an episode's sound plan.
// Pure maths: runs in the browser (player) and in Node (MP4 renderer).
(function (root) {
  'use strict';
  const SR = 44100, DUR = 30;
  const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function noiseGen(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296) * 2 - 1; }; }

  const wave = {
    sq: (ph, duty) => ((ph % 1) < (duty || 0.5) ? 1 : -1),
    tri: (ph) => { const x = ph % 1; return 4 * Math.abs(x - 0.5) - 1; },
    sin: (ph) => Math.sin(2 * Math.PI * ph),
  };

  // Add a tone. f: Hz or function(u) -> Hz (u = 0..1 through the note).
  function tone(buf, t0, dur, f, type, vol, o) {
    o = o || {};
    const i0 = Math.max(0, Math.floor(t0 * SR)), n = Math.floor(dur * SR), atk = (o.atk || 0.005) * SR, rel = (o.rel || 0.04) * SR;
    let ph = 0;
    for (let i = 0; i < n && i0 + i < buf.length; i++) {
      const u = i / n, hz = typeof f === 'function' ? f(u) : f;
      ph += hz / SR;
      let env = Math.min(1, i / atk, (n - i) / rel);
      if (o.decay) env *= Math.exp(-o.decay * (i / SR));
      if (o.vib) ph += (o.vib * Math.sin(2 * Math.PI * 6 * (i / SR))) / SR;
      buf[i0 + i] += vol * env * wave[type || 'sq'](ph, o.duty);
    }
  }
  // Filtered noise; lp is the one-pole coefficient (smaller = darker).
  function noise(buf, t0, dur, vol, o) {
    o = o || {};
    const rnd = noiseGen(Math.floor(t0 * 1000) + 7), i0 = Math.max(0, Math.floor(t0 * SR)), n = Math.floor(dur * SR);
    let y = 0;
    for (let i = 0; i < n && i0 + i < buf.length; i++) {
      const u = i / n, lp = typeof o.lp === 'function' ? o.lp(u) : o.lp || 0.3;
      y += lp * (rnd() - y);
      let env = Math.min(1, i / (0.004 * SR), (n - i) / (0.03 * SR));
      env *= o.decay ? Math.exp(-o.decay * (i / SR)) : 1;
      buf[i0 + i] += vol * env * (o.hp ? rnd() - y : y);
    }
  }

  // ---------- the score: an original little walking tune (C - Am - F - G) ----------
  const STEP = 0.22; // one eighth note
  const MEL = [72, 0, 76, 79, 76, 0, 74, 72, 74, 76, 0, 79, 81, 79, 76, 74, 72, 0, 76, 79, 81, 0, 79, 76, 74, 72, 0, 74, 76, 74, 72, 0];
  const ROOTS = [48, 45, 41, 43];
  function music(buf, a, b) {
    const s0 = Math.ceil(a / STEP), s1 = Math.floor(b / STEP);
    for (let k = s0; k < s1; k++) {
      const t = k * STEP, fade = Math.min(1, (t - a) / 0.6 + 0.2, (b - t) / 0.4);
      if (fade <= 0) continue;
      const n = MEL[k % MEL.length];
      if (n) tone(buf, t, STEP * 0.9, mtof(n), 'sq', 0.055 * fade, { duty: 0.25, rel: 0.05 });
      const root = ROOTS[Math.floor(k / 8) % 4];
      tone(buf, t, STEP * 0.85, mtof(root + (k % 2 ? 12 : 0) + (k % 4 === 2 ? 7 : 0)), 'tri', 0.09 * fade, { rel: 0.03 });
      if (k % 2 === 0) noise(buf, t, 0.03, 0.03 * fade, { lp: 0.9, hp: true });
    }
  }

  // ---------- effects ----------
  const FX = {
    step: (b, e) => noise(b, e.t, 0.05, 0.05, { lp: 0.15, decay: 40 }),
    greet: (b, e) => { const p = [0, 3, 5, 7, -5][e.p || 0] || 0; tone(b, e.t, 0.07, mtof(84 + p), 'sq', 0.07, { duty: 0.5 }); tone(b, e.t + 0.08, 0.1, mtof(91 + p), 'sq', 0.07, { duty: 0.5 }); },
    blip: (b, e) => tone(b, e.t, 0.08, mtof(88), 'sq', 0.06, { duty: 0.5 }),
    chirp: (b, e) => { for (let i = 0; i < 4; i++) tone(b, e.t + i * 0.07, 0.05, (u) => 2600 + 900 * u, 'sin', 0.08); },
    baa: (b, e) => tone(b, e.t, 0.6, (u) => 330 - 40 * u, 'sq', 0.06, { duty: 0.3, vib: 18, rel: 0.2 }),
    boing: (b, e) => tone(b, e.t, 0.35, (u) => 220 + 500 * u * (1 - u) * 4 * (1 - u), 'tri', 0.12, { rel: 0.15 }),
    whistle: (b, e) => tone(b, e.t, e.dur || 2, (u) => 1900 - 1500 * u, 'sin', 0.12, { atk: 0.1, rel: 0.05 }),
    fall: (b, e) => tone(b, e.t, e.dur || 2.5, (u) => 1500 - 1200 * u, 'sin', 0.12, { atk: 0.05, rel: 1.2, decay: 0.6 }),
    crash: (b, e) => { noise(b, e.t, 0.9, 0.5, { lp: 0.5, decay: 5 }); tone(b, e.t, 0.5, (u) => 90 - 50 * u, 'sin', 0.5, { decay: 6 }); },
    cluster: (b, e) => { [36, 37, 42, 43, 48, 49, 54, 61].forEach((n, i) => tone(b, e.t + i * 0.004, 2.2, mtof(n), 'tri', 0.07, { decay: 1.6, rel: 0.6 })); },
    plink: (b, e) => tone(b, e.t, 1.2, mtof(83), 'tri', 0.12, { decay: 3 }),
    tick: (b, e) => noise(b, e.t, 0.04, 0.12, { lp: 0.4, decay: 60 }),
    woo: (b, e) => tone(b, e.t, 1.6, (u) => 420 + 160 * Math.sin(u * Math.PI), 'sin', 0.07, { vib: 25, atk: 0.3, rel: 0.6 }),
    sad: (b, e) => { [67, 66, 65].forEach((n, i) => tone(b, e.t + i * 0.32, 0.3, mtof(n), 'sq', 0.06, { duty: 0.35, rel: 0.08 })); tone(b, e.t + 0.96, 1.0, mtof(64), 'sq', 0.06, { duty: 0.35, vib: 14, rel: 0.3 }); },
    stretch: (b, e) => tone(b, e.t, 0.9, (u) => 300 + 700 * u, 'sq', 0.05, { duty: 0.2, rel: 0.2 }),
    float: (b, e) => { const d = e.dur || 8, notes = [72, 76, 79, 84, 79, 76]; for (let t = 0, i = 0; t < d; t += 0.18, i++) tone(b, e.t + t, 0.16, mtof(notes[i % 6] + 12 * Math.floor(t / (d / 2))), 'tri', 0.06 * Math.min(1, (d - t) / 1.5), { rel: 0.05 }); },
    twinkle: (b, e) => { [96, 100, 103, 108, 103, 108].forEach((n, i) => tone(b, e.t + i * 0.07, 0.25, mtof(n), 'sin', 0.05, { decay: 6 })); },
    splash: (b, e) => noise(b, e.t, 0.35, 0.18, { lp: (u) => 0.7 - 0.5 * u, hp: true, decay: 8 }),
    bigsplash: (b, e) => { noise(b, e.t, 1.0, 0.35, { lp: (u) => 0.8 - 0.6 * u, decay: 3.5 }); noise(b, e.t, 0.6, 0.2, { lp: 0.8, hp: true, decay: 5 }); },
    bubble: (b, e) => { for (let i = 0; i < 3; i++) tone(b, e.t + i * 0.08, 0.06, (u) => 500 + 900 * u, 'sin', 0.08); },
    rumble: (b, e) => { noise(b, e.t, e.dur || 0.6, 0.35, { lp: 0.03 }); tone(b, e.t, e.dur || 0.6, 45, 'sin', 0.25, { atk: 0.2 }); },
    gulp: (b, e) => tone(b, e.t, 0.35, (u) => 320 - 250 * u, 'sq', 0.12, { duty: 0.4, rel: 0.1 }),
    spout: (b, e) => noise(b, e.t, e.dur || 2, 0.14, { lp: 0.55, hp: true }),
    oops: (b, e) => { tone(b, e.t, 0.12, mtof(79), 'sq', 0.06, { duty: 0.5 }); tone(b, e.t + 0.15, 0.2, mtof(72), 'sq', 0.06, { duty: 0.5 }); },
    plof: (b, e) => { tone(b, e.t, 0.2, (u) => 120 - 60 * u, 'sin', 0.12, { decay: 12 }); noise(b, e.t, 0.15, 0.05, { lp: 0.1, decay: 20 }); },
    zoom: (b, e) => noise(b, e.t, e.dur || 1, 0.16, { lp: (u) => 0.05 + 0.5 * u * (1 - u) * 4, hp: false }),
    zoomback: (b, e) => tone(b, e.t, e.dur || 1, (u) => 700 + 900 * Math.sin(u * Math.PI), 'sin', 0.06, { rel: 0.2 }),
    boom: (b, e) => { noise(b, e.t, 2.2, 0.6, { lp: (u) => 0.4 - 0.35 * u, decay: 1.8 }); tone(b, e.t, 1.2, (u) => 70 - 35 * u, 'sin', 0.6, { decay: 3 }); },
    blink: (b, e) => tone(b, e.t, 0.04, mtof(96), 'sq', 0.03, { duty: 0.5 }),
    zip: (b, e) => tone(b, e.t, 0.3, (u) => 400 + 1400 * u, 'sq', 0.05, { duty: 0.15, rel: 0.05 }),
    jump: (b, e) => tone(b, e.t, 0.18, (u) => 300 + 600 * u, 'sq', 0.06, { duty: 0.5 }),
    thud: (b, e) => { noise(b, e.t, 0.4, 0.4, { lp: 0.2, decay: 9 }); tone(b, e.t, 0.3, (u) => 110 - 60 * u, 'sin', 0.45, { decay: 8 }); },
    rain: (b, e) => noise(b, e.t, e.dur || 10, 0.07, { lp: 0.6, hp: true }),
    pop: (b, e) => tone(b, e.t, 0.06, (u) => 900 - 500 * u, 'sq', 0.06, { duty: 0.5 }),
    glitch: (b, e) => { for (let i = 0; i < 6; i++) tone(b, e.t + i * 0.04, 0.035, 200 + ((i * 737) % 1800), 'sq', 0.05, { duty: 0.3 }); },
    error: (b, e) => { tone(b, e.t, 0.15, mtof(81), 'sq', 0.07, { duty: 0.5 }); tone(b, e.t + 0.17, 0.3, mtof(76), 'sq', 0.07, { duty: 0.5 }); },
    click: (b, e) => noise(b, e.t, 0.03, 0.15, { lp: 0.6, decay: 80 }),
    deletes: (b, e) => { const n = e.dur || 16; for (let i = 0; i < n; i++) tone(b, e.t + i * 0.08, 0.05, mtof(96 - i), 'sq', 0.04, { duty: 0.5 }); },
    peck: (b, e) => { for (let i = 0; i < 3; i++) noise(b, e.t + i * 0.09, 0.02, 0.12, { lp: 0.7, decay: 90 }); },
    clack: (b, e) => { const v = Math.min(1, 0.25 + 0.05 * (e.p || 0)); noise(b, e.t, 0.04, 0.22 * v, { lp: 0.7, decay: 70 }); tone(b, e.t, 0.05, mtof(79 + ((e.p || 0) % 3) * 2), 'sq', 0.04 * v, { duty: 0.5 }); },
    honk: (b, e) => { tone(b, e.t, 0.18, 330, 'sq', 0.07, { duty: 0.3, vib: 20 }); tone(b, e.t + 0.22, 0.18, 330, 'sq', 0.07, { duty: 0.3, vib: 20 }); },
    knock: (b, e) => { noise(b, e.t, 0.06, 0.3, { lp: 0.12, decay: 45 }); tone(b, e.t, 0.06, 140, 'sin', 0.25, { decay: 40 }); },
    creak: (b, e) => tone(b, e.t, 0.6, (u) => 180 + 140 * Math.sin(u * 9) * u, 'sq', 0.04, { duty: 0.1, rel: 0.1 }),
    slam: (b, e) => { noise(b, e.t, 0.3, 0.45, { lp: 0.2, decay: 14 }); tone(b, e.t, 0.25, (u) => 100 - 40 * u, 'sin', 0.4, { decay: 10 }); },
    moo: (b, e) => tone(b, e.t, 0.9, (u) => 150 - 30 * u + 20 * Math.sin(u * 3), 'sq', 0.06, { duty: 0.4, vib: 6, atk: 0.1, rel: 0.3 }),
    squelch: (b, e) => { noise(b, e.t, 0.25, 0.2, { lp: (u) => 0.05 + 0.3 * u, decay: 8 }); tone(b, e.t, 0.2, (u) => 200 + 300 * u, 'sin', 0.08, { decay: 10 }); },
    twang: (b, e) => tone(b, e.t, 0.6, (u) => 180 * (1 + 0.15 * Math.sin(u * 80) * (1 - u)), 'tri', 0.2, { decay: 5 }),
    splat: (b, e) => { noise(b, e.t, 0.35, 0.35, { lp: (u) => 0.5 - 0.4 * u, decay: 10 }); tone(b, e.t, 0.2, (u) => 400 - 300 * u, 'sq', 0.06, { duty: 0.5 }); },
    buzz: (b, e) => tone(b, e.t, e.dur || 2, (u) => 210 + 40 * Math.sin(u * (e.dur || 2) * 11) + 25 * Math.sin(u * (e.dur || 2) * 37), 'sq', 0.022, { duty: 0.15, atk: 0.1, rel: 0.2 }),
    slurp: (b, e) => tone(b, e.t, 0.3, (u) => 900 - 700 * u, 'sin', 0.08, { rel: 0.05 }),
    swat: (b, e) => { noise(b, e.t - 0.08, 0.1, 0.12, { lp: (u) => 0.1 + 0.6 * u }); noise(b, e.t, 0.25, 0.5, { lp: 0.6, decay: 18 }); tone(b, e.t, 0.2, (u) => 120 - 60 * u, 'sin', 0.35, { decay: 12 }); },
    zap: (b, e) => { for (let i = 0; i < 6; i++) tone(b, e.t + i * 0.03, 0.06, mtof(84 + i * 3), 'sq', 0.05, { duty: 0.25 }); },
    croak: (b, e) => { for (let i = 0; i < 2; i++) tone(b, e.t + i * 0.16, 0.12, (u) => 160 - 40 * u, 'sq', 0.07, { duty: 0.3, vib: 30 }); },
    cluck: (b, e) => { for (let i = 0; i < 3; i++) tone(b, e.t + i * 0.12, 0.07, (u) => 900 - 400 * u, 'sq', 0.05, { duty: 0.4 }); },
    kettle: (b, e) => tone(b, e.t, e.dur || 0.8, (u) => 1800 + 200 * u, 'sin', 0.05, { atk: 0.3, vib: 30, rel: 0.1 }),
    achoo: (b, e) => { tone(b, e.t, 0.2, (u) => 500 + 300 * u, 'sq', 0.04, { duty: 0.3 }); noise(b, e.t + 0.22, 0.35, 0.3, { lp: 0.7, hp: true, decay: 8 }); },
    crumble: (b, e) => { for (let i = 0; i < 26; i++) noise(b, e.t + i * 0.035 + (i % 3) * 0.01, 0.03, 0.06, { lp: 0.5, decay: 60 }); },
  };

  function synth(plan, sr) {
    if (sr && sr !== SR) throw new Error('sample rate must be ' + SR);
    const buf = new Float32Array(SR * DUR);
    for (const [a, b] of plan.music) music(buf, a, b);
    for (const e of plan.events) if (FX[e.type]) FX[e.type](buf, e);
    for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * 1.4) * 0.85;
    return buf;
  }
  function wav(buf) {
    const n = buf.length, out = new DataView(new ArrayBuffer(44 + n * 2));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, SR, true);
    out.setUint32(28, SR * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, buf[i])) * 32767, true);
    return out.buffer;
  }
  const A = { SR, synth, wav };
  root.MANNETJE_AUDIO = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
