// يحوّل مشهد الموشن لفيديو MP4 (1080×1350) — يشتغل داخل GitHub Actions
// المدخل: حدث repository_dispatch فيه client_payload = { id, scene, cover }
// المخرج: covers/<id>.mp4 (نجح) أو covers/<id>.json فيه سبب الفشل — n8n يراقب الاثنين
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
let ffmpeg; try { ffmpeg = require('ffmpeg-static'); } catch (e) { ffmpeg = 'ffmpeg'; }
const { spawn } = require('child_process');

// نشر النتيجة كملف داخل إصدار «covers» على قيت هب — رابط ثابت بنوع video/mp4 تقدر بلوتاتو تسحبه
async function publish(name, buf, type) {
  const tok = process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPOSITORY;
  if (!tok || !repo) return console.log('local run — skip upload', name);
  const H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'User-Agent': 'salem-motion' };
  let r = await fetch(`https://api.github.com/repos/${repo}/releases/tags/covers`, { headers: H });
  let rel = r.ok ? await r.json() : null;
  if (!rel) {
    r = await fetch(`https://api.github.com/repos/${repo}/releases`, { method: 'POST', headers: H, body: JSON.stringify({ tag_name: 'covers', name: 'covers', body: 'كفرات الموشن — تنحذف بعد 10 أيام' }) });
    rel = await r.json();
  }
  const now = Date.now();
  for (const a of rel.assets || []) {
    if (a.name === name || now - Date.parse(a.created_at) > 10 * 86400000)
      await fetch(`https://api.github.com/repos/${repo}/releases/assets/${a.id}`, { method: 'DELETE', headers: H });
  }
  const up = await fetch(`https://uploads.github.com/repos/${repo}/releases/${rel.id}/assets?name=${encodeURIComponent(name)}`, { method: 'POST', headers: Object.assign({}, H, { 'Content-Type': type }), body: buf });
  console.log('upload', name, up.status);
}

(async () => {
  const evPath = process.argv[2] || process.env.GITHUB_EVENT_PATH;
  const ev = JSON.parse(fs.readFileSync(evPath, 'utf8'));
  const P = ev.client_payload || ev.inputs || ev;
  const id = String(P.id || Date.now()).replace(/[^\w-]/g, '').slice(0, 40);
  const outDir = path.join(__dirname, 'covers'); fs.mkdirSync(outDir, { recursive: true });
  const fail = async (why) => { const j = JSON.stringify({ ok: false, error: String(why).slice(0, 500), at: Date.now() }); fs.writeFileSync(path.join(outDir, id + '.json'), j); console.error('FAIL', why); await publish(id + '.json', Buffer.from(j), 'application/json'); process.exit(0); };
  let scene = P.scene || '';
  if (!scene && P.sceneFile) scene = fs.readFileSync(path.join(__dirname, P.sceneFile), 'utf8');
  if (!scene) return await fail('no scene');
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
    if (errs.length) return await fail('scene error: ' + errs[0]);
    const dur = await page.evaluate(() => MOTION.dur);
    const fps = 30, N = Math.round(dur * fps);
    const out = path.join(outDir, id + '.mp4');
    const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'ignore', 'inherit'] });
    for (let f = 0; f < N; f++) {
      const t = f / fps;
      await page.evaluate(t => MOTION.render(t), t);
      if (errs.length) { ff.stdin.end(); return await fail('render error at ' + t.toFixed(2) + 's: ' + errs[0]); }
      ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    // معاينة صغيرة (منتصف المشهد) — تفيد بالمراجعة
    await page.evaluate(t => MOTION.render(t), dur / 2);
    await page.screenshot({ path: path.join(outDir, id + '.jpg'), type: 'jpeg', quality: 70 });
    console.log('OK', out, N, 'frames');
    await publish(id + '.jpg', fs.readFileSync(path.join(outDir, id + '.jpg')), 'image/jpeg');
    await publish(id + '.mp4', fs.readFileSync(out), 'video/mp4');   // آخر شي: وجوده يعني الفيديو جاهز
  } catch (e) { await fail(e && e.message || e); }
  finally { await browser.close(); }
})();
