// يحوّل مشهد الموشن لفيديو MP4 (1080×1350) — يشتغل داخل GitHub Actions
// المدخل: حدث repository_dispatch فيه client_payload = { id, scene, cover }
// المخرج: covers/<id>.mp4 (نجح) أو covers/<id>.json فيه سبب الفشل — n8n يراقب الاثنين
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
let ffmpeg; try { ffmpeg = require('ffmpeg-static'); } catch (e) { ffmpeg = 'ffmpeg'; }
const { spawn } = require('child_process');

(async () => {
  const evPath = process.argv[2] || process.env.GITHUB_EVENT_PATH;
  const ev = JSON.parse(fs.readFileSync(evPath, 'utf8'));
  const P = ev.client_payload || ev.inputs || ev;
  const id = String(P.id || Date.now()).replace(/[^\w-]/g, '').slice(0, 40);
  const outDir = path.join(__dirname, 'covers'); fs.mkdirSync(outDir, { recursive: true });
  const fail = (why) => { fs.writeFileSync(path.join(outDir, id + '.json'), JSON.stringify({ ok: false, error: String(why).slice(0, 500), at: Date.now() })); console.error('FAIL', why); process.exit(0); };
  let scene = P.scene || '';
  if (!scene && P.sceneFile) scene = fs.readFileSync(path.join(__dirname, P.sceneFile), 'utf8');
  if (!scene) return fail('no scene');
  const kit = fs.readFileSync(path.join(__dirname, 'kit.js'), 'utf8');
  const html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800;900&display=swap" rel="stylesheet">'
    + '<style>html,body{margin:0;width:1080px;height:1350px;overflow:hidden;background:#141414;font-family:Cairo,sans-serif;direction:rtl}*{box-sizing:border-box}</style>'
    + '</head><body><script>' + kit + '</script><script>' + scene.replace(/<\/script/gi, '<\\/script') + '</script></body></html>';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.setContent(html, { waitUntil: 'networkidle', timeout: 30000 });
    await page.evaluate(o => { MOTION.init(o); return MOTION.ready; }, { cover: P.cover || '' });
    await page.evaluate(() => document.fonts.ready);
    if (errs.length) return fail('scene error: ' + errs[0]);
    const dur = await page.evaluate(() => MOTION.dur);
    const fps = 30, N = Math.round(dur * fps);
    const out = path.join(outDir, id + '.mp4');
    const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'ignore', 'inherit'] });
    for (let f = 0; f < N; f++) {
      const t = f / fps;
      await page.evaluate(t => MOTION.render(t), t);
      if (errs.length) { ff.stdin.end(); return fail('render error at ' + t.toFixed(2) + 's: ' + errs[0]); }
      ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    // معاينة صغيرة (منتصف المشهد) — تفيد بالمراجعة
    await page.evaluate(t => MOTION.render(t), dur / 2);
    await page.screenshot({ path: path.join(outDir, id + '.jpg'), type: 'jpeg', quality: 70 });
    console.log('OK', out, N, 'frames');
  } catch (e) { fail(e && e.message || e); }
  finally { await browser.close(); }
  // تنظيف: أي ملف أقدم من 10 أيام ينحذف (الفيديو بعد ما ينشر محفوظ عند بلوتاتو)
  const now = Date.now();
  for (const f of fs.readdirSync(outDir)) { const st = fs.statSync(path.join(outDir, f)); if (now - st.mtimeMs > 10 * 86400000) fs.unlinkSync(path.join(outDir, f)); }
})();
