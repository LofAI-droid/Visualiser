// KEREL — eenvoudige "MIDI-stijl" muziek, zelf gecomponeerd: per dans een eigen jaren-80-groove
// (rock-'n-roll, new wave, dance-pop, funk, pop-funk). Geen bestaande liedjes.
(function (root) {
  'use strict';
  const SR = 44100, DUR = 30;
  const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const W = {
    sq: (p, d) => ((p % 1) < (d || 0.5) ? 1 : -1),
    saw: (p) => 2 * (p % 1) - 1,
    tri: (p) => { const x = p % 1; return 4 * Math.abs(x - 0.5) - 1; },
    sin: (p) => Math.sin(2 * Math.PI * p),
  };
  function tone(buf, t0, dur, f, type, vol, o) {
    o = o || {};
    const i0 = Math.max(0, Math.floor(t0 * SR)), n = Math.floor(dur * SR), atk = (o.atk || 0.004) * SR, rel = (o.rel || 0.03) * SR;
    let ph = 0;
    for (let i = 0; i < n && i0 + i < buf.length; i++) {
      const u = i / n, hz = typeof f === 'function' ? f(u) : f;
      ph += hz / SR;
      let env = Math.min(1, i / atk, (n - i) / rel);
      if (o.decay) env *= Math.exp(-o.decay * (i / SR));
      buf[i0 + i] += vol * env * W[type](ph, o.duty);
    }
  }
  let seed = 1;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; };
  function noise(buf, t0, dur, vol, o) {
    o = o || {};
    const i0 = Math.max(0, Math.floor(t0 * SR)), n = Math.floor(dur * SR);
    let y = 0;
    for (let i = 0; i < n && i0 + i < buf.length; i++) {
      const u = i / n, lp = typeof o.lp === 'function' ? o.lp(u) : o.lp || 0.4, x = rnd();
      y += lp * (x - y);
      let env = Math.min(1, i / (0.003 * SR), (n - i) / (0.02 * SR));
      if (o.decay) env *= Math.exp(-o.decay * (i / SR));
      if (o.swell) env *= u;
      buf[i0 + i] += vol * env * (o.hp ? x - y : y);
    }
  }
  // ---------- drum machine ----------
  const kick = (b, t, v) => tone(b, t, 0.22, (u) => 150 * Math.pow(0.3, u) + 40, 'sin', 0.55 * (v || 1), { decay: 12 });
  const snare = (b, t, v) => { noise(b, t, 0.16, 0.28 * (v || 1), { lp: 0.6, decay: 18 }); tone(b, t, 0.08, 185, 'tri', 0.15 * (v || 1), { decay: 30 }); };
  const clap = (b, t) => { for (let i = 0; i < 3; i++) noise(b, t + i * 0.012, 0.09, 0.18, { lp: 0.7, hp: true, decay: 30 }); };
  const hat = (b, t, open) => noise(b, t, open ? 0.14 : 0.035, open ? 0.08 : 0.07, { lp: 0.95, hp: true, decay: open ? 14 : 60 });
  const snapFx = (b, t) => noise(b, t, 0.04, 0.22, { lp: 0.8, hp: true, decay: 70 });

  // A-minor world: Am - F - G (two beats each) over a six-beat dance.
  const CH = [[57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const ROOT = [45, 41, 43];

  function section(b, k, t0, B, len) {
    const S = B / 4, steps = Math.round(len / S);
    for (let s = 0; s < steps; s++) {
      const t = t0 + s * S, beat = Math.floor(s / 4), sub = s % 4, ci = Math.floor(beat / 2) % 3, root = ROOT[ci], ch = CH[ci];
      const swing = k === 0 && sub % 2 === 1 ? S * 0.33 : 0, tt = t + swing;
      if (k === 0) { // rock'n'roll shuffle: walking bass, backbeat, boogie stabs
        const walkNotes = [0, 4, 7, 9, 10, 9, 7, 4];
        if (sub % 2 === 0) tone(b, t, S * 1.8, mtof(root + walkNotes[(s / 2) % 8 | 0]), 'tri', 0.22, { rel: 0.02 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) snare(b, t);
        hat(b, tt);
        if (sub === 2) ch.forEach((n) => tone(b, tt, S * 0.9, mtof(n + 12), 'sq', 0.035, { duty: 0.3 }));
      } else if (k === 1) { // new wave: octave bass, bell melody
        tone(b, t, S * 0.9, mtof(root + (s % 2 ? 12 : 0)), 'saw', 0.09, { rel: 0.02 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) snare(b, t);
        if (sub % 2 === 0) hat(b, t);
        const mel = [76, 0, 79, 81, 0, 79, 76, 74, 72, 0, 74, 76, 79, 0, 76, 0, 74, 72, 69, 0, 72, 0, 74, 76];
        const n = mel[s % mel.length];
        if (n) { tone(b, t, S * 1.6, mtof(n), 'sin', 0.09, { decay: 4 }); tone(b, t, S * 1.2, mtof(n + 12), 'sin', 0.03, { decay: 8 }); }
      } else if (k === 2) { // dance-pop: four on the floor, offbeat open hat, arpeggio
        if (sub === 0) kick(b, t);
        if (sub === 2) hat(b, t, true);
        if (sub === 0 && beat % 2 === 1) clap(b, t);
        tone(b, t, S * 0.8, mtof(root + (s % 2 ? 12 : 0)), 'saw', 0.08);
        const arp = [ch[0], ch[1], ch[2], ch[1]];
        tone(b, t, S * 0.7, mtof(arp[s % 4] + 12), 'sq', 0.05, { duty: 0.25 });
        if (sub === 0) ch.forEach((n) => tone(b, t, B * 0.95, mtof(n), 'sq', 0.018, { duty: 0.5, atk: 0.05, rel: 0.1 }));
      } else if (k === 3) { // funk: syncopated kick, claps, short chord stabs
        if ([0, 3, 6, 10].includes(s % 16)) kick(b, t);
        if (s % 8 === 4) { snare(b, t, 0.8); clap(b, t); }
        hat(b, t);
        if ([2, 5, 7, 11, 14].includes(s % 16)) [...ch, ch[0] + 10].forEach((n) => tone(b, t, S * 0.6, mtof(n + 12), 'sq', 0.03, { duty: 0.4 }));
        if ([0, 3, 6, 8, 11, 14].includes(s % 16)) tone(b, t, S * 0.9, mtof(root + ([8, 14].includes(s % 16) ? 12 : 0)), 'sq', 0.09, { duty: 0.5, decay: 8 });
      } else { // pop-funk: 16th bass ostinato, snaps, short synth hook
        const bass = [0, 0, 12, 0, 10, 0, 7, 0, 0, 0, 12, 0, 7, 10, 12, 7];
        tone(b, t, S * 0.75, mtof(root + bass[s % 16]), 'sq', 0.08, { duty: 0.5 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) { snare(b, t); snapFx(b, t); }
        if (sub === 2) hat(b, t);
        const hook = [81, 0, 0, 79, 0, 76, 0, 0, 79, 0, 81, 0, 0, 0, 76, 0];
        const n = hook[s % 16];
        if (n && beat % 2 === 1) tone(b, t, S * 1.4, mtof(n), 'saw', 0.045, { rel: 0.05 });
      }
    }
  }

  function synth(plan) {
    seed = 7;
    const b = new Float32Array(SR * DUR), B = plan.beat, SEC = plan.sections;
    // intro pad: soft A-minor, breathing
    [57, 60, 64, 69].forEach((n, i) => tone(b, 0.4, 12.4, mtof(n), 'sin', 0.035, { atk: 2.5, rel: 1.2, duty: 0 }));
    tone(b, 0.4, 12.4, (u) => mtof(45) * (1 + 0.002 * Math.sin(u * 40)), 'tri', 0.04, { atk: 3, rel: 1 });
    // drum fill into the music
    for (let i = 0; i < 4; i++) snare(b, SEC[0] - 0.5 + i * B / 4, 0.4 + i * 0.15);
    for (let k = 0; k < 5; k++) section(b, k, SEC[k], B, (k < 4 ? SEC[k + 1] : SEC[5]) - SEC[k]);
    // final hit and its echoes
    const fin = SEC[5];
    for (let e = 0; e < 4; e++) {
      const v = Math.pow(0.5, e);
      [57, 64, 67, 71, 76].forEach((n) => tone(b, fin + e * B, 0.6, mtof(n), 'saw', 0.05 * v, { decay: 3 }));
      tone(b, fin + e * B, 0.5, mtof(33), 'sq', 0.12 * v, { decay: 4 });
    }
    kick(b, fin); noise(b, fin, 1.6, 0.22, { lp: 0.9, hp: true, decay: 2.2 });
    // sound effects
    for (const e of plan.events) {
      const t = e.t;
      if (e.type === 'step') noise(b, t, 0.06, 0.1, { lp: 0.2, decay: 40 });
      if (e.type === 'whoosh') noise(b, t, 0.9, 0.12, { lp: (u) => (e.p < 0 ? 0.05 + 0.3 * (1 - u) : 0.05 + 0.3 * u), swell: true });
      if (e.type === 'slide') tone(b, t, 0.55, (u) => 1200 - 700 * u, 'sin', 0.08, { rel: 0.1 });
      if (e.type === 'brow') tone(b, t, 0.3, (u) => 500 + 500 * u, 'sq', 0.04, { duty: 0.2 });
      if (e.type === 'ting') { tone(b, t, 0.6, mtof(100), 'sin', 0.08, { decay: 6 }); tone(b, t, 0.6, mtof(107), 'sin', 0.04, { decay: 6 }); }
      if (e.type === 'click') { noise(b, t, 0.03, 0.2, { lp: 0.8, decay: 80 }); tone(b, t + 0.03, 0.3, mtof(91), 'sin', 0.05, { decay: 10 }); }
      if (e.type === 'grab') noise(b, t, 0.05, 0.15, { lp: 0.5, decay: 50 });
      if (e.type === 'tick') noise(b, t, 0.02, 0.18, { lp: 0.9, hp: true, decay: 120 });
      if (e.type === 'snap') snapFx(b, t);
      if (e.type === 'sweep') noise(b, t, 0.8, 0.07, { lp: 0.5, hp: true, swell: true });
    }
    for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * 1.3) * 0.85;
    return b;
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
  root.KEREL_AUDIO = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
