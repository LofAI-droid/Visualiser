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

  // Chord progressions (two beats per chord), one per episode: [chord notes, bass root].
  const PROGS = [
    [[[57, 60, 64], 45], [[53, 57, 60], 41], [[55, 59, 62], 43]],            // 1: Am F G
    [[[62, 65, 69], 38], [[58, 62, 65], 46], [[60, 64, 67], 48]],            // 2: Dm Bb C
    [[[64, 67, 71], 40], [[60, 64, 67], 36], [[62, 66, 69], 38]],            // 3: Em C D
    [[[64, 68, 71], 40], [[57, 61, 64], 45], [[62, 66, 69], 38]],            // 4: E A D
    [[[60, 64, 67], 48], [[65, 69, 72], 41], [[67, 71, 74], 43]],            // 5: C F G
    [[[60, 63, 67], 36], [[56, 60, 63], 44], [[58, 62, 65], 46]],            // 6: Cm Ab Bb
  ];
  const OLD = { rnr: 0, newwave: 1, dancepop: 2, funk: 3, popfunk: 4 };

  function section(b, style, t0, B, len, prog) {
    const S = B / 4, steps = Math.round(len / S), PR = PROGS[prog || 0];
    const k = OLD[style];
    for (let s = 0; s < steps; s++) {
      const t = t0 + s * S, beat = Math.floor(s / 4), sub = s % 4, ci = Math.floor(beat / 2) % 3, root = PR[ci][1], ch = PR[ci][0];
      const swing = (k === 0 || style === 'hiphop') && sub % 2 === 1 ? S * 0.33 : 0, tt = t + swing;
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
      } else if (k === 4) { // pop-funk: 16th bass ostinato, snaps, short synth hook
        const bass = [0, 0, 12, 0, 10, 0, 7, 0, 0, 0, 12, 0, 7, 10, 12, 7];
        tone(b, t, S * 0.75, mtof(root + bass[s % 16]), 'sq', 0.08, { duty: 0.5 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) { snare(b, t); snapFx(b, t); }
        if (sub === 2) hat(b, t);
        const hook = [81, 0, 0, 79, 0, 76, 0, 0, 79, 0, 81, 0, 0, 0, 76, 0];
        const n = hook[s % 16];
        if (n && beat % 2 === 1) tone(b, t, S * 1.4, mtof(n), 'saw', 0.045, { rel: 0.05 });
      } else if (style === 'disco' || style === 'strings') { // disco: octave bass, four on the floor, offbeat open hat
        if (sub === 0) kick(b, t);
        if (sub === 2) hat(b, t, true); else hat(b, t);
        if (sub === 0 && beat % 2 === 1) snare(b, t, 0.7);
        tone(b, t, S * 0.85, mtof(root + (s % 2 ? 12 : 0)), 'saw', 0.085, { rel: 0.02 });
        if (style === 'disco') { if (sub === 2 && beat % 2 === 0) ch.forEach((n) => tone(b, t, S * 1.5, mtof(n + 12), 'saw', 0.03, { decay: 6 })); }
        else if (sub === 0) { // a soaring string line
          const line = [ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[2] + 14];
          ch.forEach((n) => tone(b, t, B * 0.98, mtof(n), 'saw', 0.012, { atk: 0.08, rel: 0.1 }));
          tone(b, t, B * 0.95, (u) => mtof(line[beat % 6]) * (1 + 0.004 * Math.sin(u * 30)), 'saw', 0.035, { atk: 0.05, rel: 0.08 });
        }
      } else if (style === 'cossack') { // two-step oom-pah in minor, with "hey!" stabs
        if (sub === 0) tone(b, t, S * 1.5, mtof(root), 'tri', 0.25, { decay: 6 });
        if (sub === 2) { ch.forEach((n) => tone(b, t, S * 1.2, mtof(n + 12), 'sq', 0.03, { duty: 0.3, decay: 8 })); hat(b, t); }
        if (sub === 0) kick(b, t, 0.8);
        if (sub === 2 && beat % 2 === 1) snare(b, t);
        const mel = [74, 0, 72, 0, 70, 0, 69, 0, 70, 72, 74, 0, 77, 0, 74, 0];
        const n = mel[s % 16] && mel[s % 16] - 62 + ch[0] - 0;
        if (n) tone(b, t, S * 1.6, mtof(n + 12), 'sq', 0.05, { duty: 0.5, rel: 0.04 });
        if (s % 24 === 22) noise(b, t, 0.12, 0.2, { lp: 0.5, decay: 20 });
      } else if (style === 'hiphop') { // boom-bap: swung hats, heavy kick, scratch
        if ([0, 7, 10].includes(s % 16)) kick(b, t, 1.2);
        if (s % 8 === 4) snare(b, t, 1.1);
        hat(b, tt);
        if (sub === 0) tone(b, t, S * 2.5, mtof(root), 'sin', 0.22, { decay: 3 });
        if (s % 16 === 14) noise(b, t, 0.18, 0.12, { lp: (u) => 0.1 + 0.6 * Math.abs(Math.sin(u * 9)), hp: false });
        if (sub === 2 && beat % 2 === 0) tone(b, t, S * 1.2, mtof(ch[1] + 12), 'tri', 0.06, { decay: 6 });
      } else if (style === 'latin') { // tumbao bass, clave, piano montuno
        const clave = [0, 3, 6, 10, 12];
        if (clave.includes(s % 16)) noise(b, t, 0.05, 0.16, { lp: 0.9, hp: true, decay: 50 });
        if (sub === 0 && beat % 2 === 0) kick(b, t, 0.8);
        if ([3, 6, 11, 14].includes(s % 16)) tone(b, t, S * 2.4, mtof(root + (s % 16 === 6 || s % 16 === 14 ? 7 : 0)), 'tri', 0.22, { rel: 0.03 });
        const mont = [ch[0], ch[2], ch[1], ch[2]];
        if (sub !== 1) tone(b, t, S * 0.8, mtof(mont[s % 4] + 12), 'sq', 0.04, { duty: 0.25, decay: 10 });
        if (sub === 2) hat(b, t);
      } else if (style === 'jump') { // a stomping hip-hop bounce with a squealing horn
        if (sub === 0) kick(b, t, 1.1);
        if (sub === 0 && beat % 2 === 1) { snare(b, t, 1.1); clap(b, t); }
        hat(b, t);
        if (sub === 0 && beat % 4 === 0) tone(b, t, B * 1.4, (u) => mtof(ch[2] + 12) * (1 + 0.4 * u), 'saw', 0.05, { rel: 0.1 });
        if (sub === 0) tone(b, t, S * 2, mtof(root), 'sq', 0.08, { duty: 0.5, decay: 6 });
      } else if (style === 'eurodance') { // fast four on the floor, offbeat saw stabs, rave lead
        if (sub === 0) kick(b, t, 1.1);
        if (sub === 2) { hat(b, t, true); ch.forEach((n) => tone(b, t, S * 0.9, mtof(n + 12), 'saw', 0.035, { rel: 0.02 })); }
        if (sub === 0 && beat % 2 === 1) clap(b, t);
        if (sub === 2) tone(b, t, S * 1.6, mtof(root + 12), 'saw', 0.1, { rel: 0.02 });
        const lead = [0, 0, 7, 0, 12, 0, 10, 0, 7, 0, 0, 7, 0, 5, 7, 0];
        if (s % 16 && lead[s % 16]) tone(b, t, S * 0.9, mtof(ch[0] + 12 + lead[s % 16]), 'sq', 0.035, { duty: 0.25 });
      } else if (style === 'rock' || style === 'metal' || style === 'glam') { // power chords
        const pc = (n, d, v) => { [0, 7, 12].forEach((x) => { tone(b, t, d, mtof(n + x) * 1.003, 'sq', v, { duty: 0.4, rel: 0.02 }); tone(b, t, d, mtof(n + x) * 0.997, 'saw', v * 0.7, { rel: 0.02 }); }); };
        if (style === 'metal') { // fast chugs and double kick
          if (sub % 2 === 0) kick(b, t, 0.9);
          if (sub === 0 && beat % 2 === 1) snare(b, t, 1.1);
          if (!(s % 8 === 6)) pc(root + 12, S * 0.6, 0.03);
          hat(b, t);
        } else if (style === 'glam') { // stomping glam beat with handclaps
          if (sub === 0 && beat % 2 === 0) kick(b, t, 1.1);
          if (sub === 2 && beat % 2 === 0) kick(b, t, 1.1);
          if (sub === 0 && beat % 2 === 1) { snare(b, t); clap(b, t); }
          if (sub === 0) pc(root + 12, B * 0.45, 0.03);
          if (sub === 2) pc(root + 14, S * 0.8, 0.02);
        } else {
          if (sub === 0 && beat % 2 === 0) kick(b, t);
          if (sub === 0 && beat % 2 === 1) snare(b, t);
          hat(b, t);
          if (sub % 2 === 0) tone(b, t, S * 1.8, mtof(root), 'tri', 0.2, { rel: 0.02 });
          if (s % 8 === 0) pc(root + 12, B * 1.2, 0.035);
          if (s % 8 === 6) pc(root + 14, S * 1.4, 0.03);
        }
      } else if (style === 'stomp') { // stomp, stomp, clap... then the band joins
        const bb = beat % 3;
        if (beat < 5) { if (sub === 0 && bb < 2) { kick(b, t, 1.3); noise(b, t, 0.1, 0.14, { lp: 0.15, decay: 20 }); } if (sub === 0 && bb === 2) { clap(b, t); clap(b, t + 0.01); } }
        else {
          if (sub === 0) [0, 7, 12].forEach((x) => tone(b, t, S * 3.6, mtof(root + 12 + x), 'sq', 0.035, { duty: 0.4, decay: 1.5 }));
          if (sub === 0) kick(b, t);
        }
      } else if (style === 'polka') { // oom-pah with an accordion-ish melody
        if (sub === 0) tone(b, t, S * 1.4, mtof(root + (beat % 2 ? 7 : 0)), 'tri', 0.24, { decay: 5 });
        if (sub === 2) { ch.forEach((n) => tone(b, t, S * 1.3, mtof(n + 12), 'sq', 0.03, { duty: 0.5, decay: 6 })); hat(b, t); }
        const mel = [12, 12, 14, 12, 16, 16, 12, 0, 11, 11, 12, 11, 14, 14, 11, 0];
        const n = mel[s % 16];
        if (n && sub % 2 === 0) tone(b, t, S * 1.8, (u) => mtof(ch[0] + n) * (1 + 0.006 * Math.sin(u * 60)), 'sq', 0.04, { duty: 0.3, rel: 0.04 });
        if (sub === 0 && beat % 2 === 1) snare(b, t, 0.6);
      } else if (style === 'conga') { // latin march: step step step KICK
        if (sub === 0) tone(b, t, S * 1.6, mtof(root + (beat % 2 ? 7 : 0)), 'tri', 0.22, { rel: 0.02 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (s % 8 === 6) { kick(b, t, 1.2); noise(b, t, 0.08, 0.2, { lp: 0.6, decay: 25 }); }
        if (sub === 2) noise(b, t, 0.05, 0.12, { lp: 0.9, hp: true, decay: 40 });
        if (s % 8 < 6 && sub !== 3) tone(b, t, S * 0.8, mtof(ch[(s / 2 | 0) % 3] + 24), 'sq', 0.03, { duty: 0.25, decay: 10 });
      } else if (style === 'robot') { // sequenced electronics: square arpeggio, blip snare
        if (sub === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) noise(b, t, 0.08, 0.2, { lp: 0.9, hp: true, decay: 30 });
        const seq = [0, 12, 7, 12, 3, 12, 7, 15];
        tone(b, t, S * 0.7, mtof(root + 12 + seq[s % 8]), 'sq', 0.045, { duty: 0.125 });
        if (sub === 0) tone(b, t, S * 3.5, mtof(root), 'sq', 0.08, { duty: 0.5, rel: 0.05 });
        if (s % 16 === 10) tone(b, t, 0.1, (u) => 1800 - 1200 * u, 'sq', 0.03, { duty: 0.5 });
      } else if (style === 'spooky') { // creepy minor bass line and organ
        const line = [0, 0, 12, 0, 10, 0, 7, 0, 5, 0, 7, 0, 3, 0, 5, 0];
        tone(b, t, S * 0.9, mtof(PR[0][1] + line[s % 16]), 'sq', 0.08, { duty: 0.5 });
        if (sub === 0 && beat % 2 === 0) kick(b, t);
        if (sub === 0 && beat % 2 === 1) snare(b, t);
        if (sub % 2 === 0) hat(b, t);
        if (sub === 0 && beat % 2 === 0) ch.forEach((n) => tone(b, t, B * 1.9, (u) => mtof(n + 12) * (1 + 0.008 * Math.sin(u * 40)), 'tri', 0.03, { atk: 0.05 }));
      }
    }
  }

  function synth(plan) {
    seed = 7;
    const b = new Float32Array(SR * DUR), B = plan.beat, SEC = plan.sections;
    // intro pad: the episode's first chord, soft and breathing
    const P0 = PROGS[plan.prog || 0][0];
    [...P0[0], P0[0][0] + 12].forEach((n) => tone(b, 0.4, 12.4, mtof(n), 'sin', 0.035, { atk: 2.5, rel: 1.2, duty: 0 }));
    tone(b, 0.4, 12.4, (u) => mtof(P0[1]) * (1 + 0.002 * Math.sin(u * 40)), 'tri', 0.04, { atk: 3, rel: 1 });
    // drum fill into the music
    for (let i = 0; i < 4; i++) snare(b, SEC[0] - 0.5 + i * B / 4, 0.4 + i * 0.15);
    for (let k = 0; k < 5; k++) section(b, plan.styles[k], SEC[k], B, (k < 4 ? SEC[k + 1] : SEC[5]) - SEC[k], plan.prog);
    // final hit and its echoes
    const fin = SEC[5];
    for (let e = 0; e < 4; e++) {
      const v = Math.pow(0.5, e);
      [...P0[0], P0[0][1] + 7, P0[0][0] + 12].forEach((n) => tone(b, fin + e * B, 0.6, mtof(n), 'saw', 0.05 * v, { decay: 3 }));
      tone(b, fin + e * B, 0.5, mtof(P0[1] - 12), 'sq', 0.12 * v, { decay: 4 });
    }
    kick(b, fin); noise(b, fin, 1.6, 0.22, { lp: 0.9, hp: true, decay: 2.2 });
    // sound effects
    for (const e of plan.events) {
      const t = e.t;
      if (e.type === 'step') noise(b, t, 0.06, 0.1, { lp: 0.2, decay: 40 });
      if (e.type === 'whoosh') noise(b, t, 0.9, 0.12, { lp: (u) => (e.p < 0 ? 0.05 + 0.3 * (1 - u) : 0.05 + 0.3 * u), swell: true });
      if (e.type === 'slide') tone(b, t, 0.55, (u) => 1200 - 700 * u, 'sin', 0.08, { rel: 0.1 });
      if (e.type === 'brow') tone(b, t, 0.22, (u) => (e.p ? 700 : 500) + 500 * u, 'sq', 0.04, { duty: 0.2 });
      if (e.type === 'ting') { tone(b, t, 0.6, mtof(100), 'sin', 0.08, { decay: 6 }); tone(b, t, 0.6, mtof(107), 'sin', 0.04, { decay: 6 }); }
      if (e.type === 'click') { noise(b, t, 0.03, 0.2, { lp: 0.8, decay: 80 }); tone(b, t + 0.03, 0.3, mtof(91), 'sin', 0.05, { decay: 10 }); }
      if (e.type === 'grab') noise(b, t, 0.05, 0.15, { lp: 0.5, decay: 50 });
      if (e.type === 'tick') noise(b, t, 0.02, 0.18, { lp: 0.9, hp: true, decay: 120 });
      if (e.type === 'snap') snapFx(b, t);
      if (e.type === 'whip') tone(b, t, 0.25, (u) => 400 + 1400 * u, 'sin', 0.06, { rel: 0.05 });
      if (e.type === 'scrape') noise(b, t, 0.14, 0.09, { lp: (u) => 0.3 + 0.5 * u, hp: true, decay: 10 });
      if (e.type === 'chew') for (let i = 0; i < 4; i++) noise(b, t + i * 0.21, 0.08, 0.1, { lp: 0.15, decay: 30 });
      if (e.type === 'inflate') tone(b, t, 1.7, (u) => 180 + 520 * u * u, 'sin', 0.07, { atk: 0.2, rel: 0.05 });
      if (e.type === 'pop') { noise(b, t, 0.12, 0.45, { lp: 0.8, decay: 40 }); tone(b, t, 0.15, (u) => 300 - 200 * u, 'sin', 0.2, { decay: 20 }); }
      if (e.type === 'wipe') noise(b, t, 0.5, 0.08, { lp: (u) => 0.1 + 0.4 * Math.sin(u * Math.PI), swell: false });
      if (e.type === 'riff') [0, 7, 12].forEach((x) => { tone(b, t, 0.7, mtof(40 + x) * 1.004, 'sq', 0.05, { duty: 0.4, decay: 2 }); tone(b, t, 0.7, mtof(40 + x) * 0.996, 'saw', 0.04, { decay: 2 }); });
      if (e.type === 'shine') { tone(b, t, 0.5, mtof(103), 'sin', 0.06, { decay: 7 }); tone(b, t + 0.08, 0.5, mtof(108), 'sin', 0.05, { decay: 7 }); }
      if (e.type === 'beep') { tone(b, t, 0.12, 880, 'sq', 0.05, { duty: 0.5 }); tone(b, t + 0.16, 0.18, 660, 'sq', 0.05, { duty: 0.5 }); }
      if (e.type === 'servo') tone(b, t, 0.16, (u) => 300 + 250 * u, 'sq', 0.035, { duty: 0.3 });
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
