#!/usr/bin/env node
// Renders KEREL to videos/kerel.mp4 (1920x1080, 30 fps, 30 s, with sound).
//   node kerel/render.js            -> the video
//   node kerel/render.js --stills   -> PNG check frames in videos/stills/
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), { chromium } = require('playwright');
const dir = __dirname;
const K = require(path.join(dir, 'kerel.js')), A = require(path.join(dir, 'audio.js'));
const stills = process.argv.includes('--stills'), out = path.join(dir, 'videos');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('file://' + path.join(dir, 'index.html') + '?render');
  const grab = (t, type) => page.evaluate(([tt, ty]) => { window.renderAt(tt); return document.getElementById('cv').toDataURL(ty); }, [t, type]);
  if (stills) {
    const sd = path.join(out, 'stills'); fs.mkdirSync(sd, { recursive: true });
    const ts = (process.env.TIMES || '1,2.5,3.6,4.4,5.3,6.6,7.5,9,10,11,12,12.9,14,15.5,17,18,20,21,23,24,26,27.5,29,29.8').split(',').map(Number);
    for (const t of ts) fs.writeFileSync(path.join(sd, String(t).padStart(5, '0') + '.png'), Buffer.from((await grab(t, 'image/png')).split(',')[1], 'base64'));
    await browser.close(); return;
  }
  const wavFile = path.join(out, 'kerel.wav');
  fs.writeFileSync(wavFile, Buffer.from(A.wav(A.synth(K.soundPlan()))));
  // render in parallel parts (JPEG frames are much faster than PNG), then join them and add the sound
  const n = K.DUR * K.FPS, parts = +(process.env.PARTS || 3), per = Math.ceil(n / parts);
  const part = async (k) => {
    const pg = k === 0 ? page : await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    if (k) await pg.goto('file://' + path.join(dir, 'index.html') + '?render');
    const file = path.join(out, 'part' + k + '.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(K.FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (code) => (code ? rej(new Error('ffmpeg ' + code)) : res())));
    for (let i = k * per; i < Math.min(n, (k + 1) * per); i++) {
      const url = await pg.evaluate((tt) => { window.renderAt(tt); return document.getElementById('cv').toDataURL('image/jpeg', 0.95); }, i / K.FPS);
      if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log('frame ' + i + '/' + n);
    }
    ff.stdin.end(); await done; return file;
  };
  const files = await Promise.all([...Array(parts).keys()].map(part));
  const list = path.join(out, 'parts.txt');
  fs.writeFileSync(list, files.map((f) => "file '" + f + "'").join('\n'));
  const mp4 = path.join(out, 'kerel.mp4');
  await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', wavFile,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', String(K.DUR), '-movflags', '+faststart', mp4], { stdio: 'inherit' })
    .on('close', (code) => (code ? rej(new Error('ffmpeg ' + code)) : res())));
  [...files, list, wavFile].forEach((f) => fs.unlinkSync(f));
  console.log('-> ' + path.relative(process.cwd(), mp4));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
