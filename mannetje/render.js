#!/usr/bin/env node
// Renders every episode to a 30 s MP4 (1920x1080, 30 fps, with sound) in mannetje/videos/.
//   node mannetje/render.js            -> all episodes
//   node mannetje/render.js 1 3        -> only episodes 1 and 3
//   node mannetje/render.js --stills 2 -> a few PNG stills of episode 2 (for checking)
// Needs: Playwright (Chromium) and ffmpeg.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const dir = __dirname;
require(path.join(dir, 'engine.js'));
require(path.join(dir, 'episodes.js'));
require(path.join(dir, 'episodes2.js'));
require(path.join(dir, 'episodes3.js'));
const A = require(path.join(dir, 'audio.js'));
const M = globalThis.MANNETJE;

const args = process.argv.slice(2);
const stills = args.includes('--stills');
const only = args.filter((x) => /^\d+$/.test(x)).map(Number);
const list = M.episodes.filter((e) => !only.length || only.includes(e.n));
const out = path.join(dir, 'videos');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('file://' + path.join(dir, 'index.html') + '?render');
  for (const ep of list) {
    const idx = M.episodes.indexOf(ep), name = ep.n + '-' + ep.id;
    const grab = (t) => page.evaluate(([i, tt]) => { window.renderAt(i, tt); return document.getElementById('cv').toDataURL('image/png'); }, [idx, t]);
    if (stills) {
      const sd = path.join(out, 'stills');
      fs.mkdirSync(sd, { recursive: true });
      for (const t of [1, 3, 8, 10.5, 12, 13.2, 14, 15.2, 15.8, 16.5, 17, 18.3, 18.7, 19.1, 20, 20.3, 21, 22, 25.5, 28.5]) {
        fs.writeFileSync(path.join(sd, name + '-' + t.toFixed(1) + '.png'), Buffer.from((await grab(t)).split(',')[1], 'base64'));
      }
      console.log('stills', name);
      continue;
    }
    const wavFile = path.join(out, name + '.wav');
    fs.writeFileSync(wavFile, Buffer.from(A.wav(A.synth(M.soundPlan(ep)))));
    // Render in parallel parts (one browser page each), then join them and add the sound.
    const n = M.DUR * M.FPS, parts = +(process.env.PARTS || 4), per = Math.ceil(n / parts);
    const part = async (k) => {
      const pg = k === 0 ? page : await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      if (k) await pg.goto('file://' + path.join(dir, 'index.html') + '?render');
      const file = path.join(out, name + '-part' + k + '.mp4');
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(M.FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '20', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
      const done = new Promise((res, rej) => ff.on('close', (code) => (code ? rej(new Error('ffmpeg ' + code)) : res())));
      for (let i = k * per; i < Math.min(n, (k + 1) * per); i++) {
        const url = await pg.evaluate(([ii, tt]) => { window.renderAt(ii, tt); return document.getElementById('cv').toDataURL('image/png'); }, [idx, i / M.FPS]);
        if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); await done; if (k) await pg.close(); return file;
    };
    const files = await Promise.all([...Array(parts).keys()].map(part));
    const lst = path.join(out, name + '-parts.txt');
    fs.writeFileSync(lst, files.map((f) => "file '" + f + "'").join('\n'));
    const mp4 = path.join(out, name + '.mp4');
    await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', wavFile,
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(M.DUR), '-movflags', '+faststart', mp4], { stdio: 'inherit' })
      .on('close', (code) => (code ? rej(new Error('ffmpeg ' + code)) : res())));
    [...files, lst, wavFile].forEach((f) => fs.unlinkSync(f));
    console.log('\r' + name + ' -> ' + path.relative(process.cwd(), mp4));
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
