/* سالم البديح — محرك كفر الموشن للكاروسيل (5 ديسمبر 2026)
 * كل شي يُحسب من الزمن t (ثواني) — بدون CSS animations — فكل فريم يطلع نفسه كل مرة.
 * الخط الزمني ثابت: الكفر الحقيقي ظاهر (الثمبنيل) ← يطلع المشهد ويحكي الموضوع ← يرجع الكفر ويثبت (آخر فريم = أول فريم).
 * المشهد ينكتب لكل بوست:  scene(L => ({ dur: 7, theme: 'dark', build(root) { ...; return state }, update(t, state) { ... } }))
 *   t داخل update = زمن المشهد من بداية ظهوره (0 لين L.len).
 */
(function () {
  const W = 1080, H = 1350;
  const GOLD = '#C9A84C', GOLD2 = '#E2C77A', INK = '#1C1C1A', CREAM = '#F6F2EA', DARK = '#141414', MUTED = '#8a8478';
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: p => p,
    out: p => 1 - Math.pow(1 - p, 3),
    out4: p => 1 - Math.pow(1 - p, 4),
    in: p => p * p * p,
    inOut: p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    back: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    spring: (p, k = 9, d = 5.5) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-d * p) * Math.cos(k * p)),
  };
  const pr = (t, a, d, ease = E.out) => ease(clamp((t - a) / Math.max(d, 1e-6)));
  const pulse = (t, a, d) => { const p = clamp((t - a) / d); return Math.sin(p * Math.PI); };

  const SVG = ['svg', 'path', 'circle', 'rect', 'line', 'g', 'polyline', 'polygon', 'ellipse', 'text', 'defs', 'linearGradient', 'radialGradient', 'stop'];
  function el(tag, cls, parent, html) {
    const e = SVG.includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    if (cls) e.setAttribute('class', cls);
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  const UNITLESS = ['opacity', 'zIndex', 'lineHeight', 'fontWeight', 'flex', 'flexGrow', 'order'];
  function css(e, o) { for (const k in o) e.style[k] = typeof o[k] === 'number' && !UNITLESS.includes(k) ? o[k] + 'px' : o[k]; return e; }
  function set(e, { x = 0, y = 0, s = 1, sx, sy, r = 0, o, b, origin } = {}) {
    e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx ?? s},${sy ?? s})`;
    if (o != null) e.style.opacity = clamp(o);
    if (b != null) e.style.filter = b > 0.05 ? `blur(${b}px)` : 'none';
    if (origin) e.style.transformOrigin = origin;
    return e;
  }
  function abs(e, l, t, w, h) { css(e, { position: 'absolute', left: l, top: t }); if (w != null) css(e, { width: w }); if (h != null) css(e, { height: h }); return e; }
  // يظهر عنصر: p من 0 إلى 1 (يطلع من تحت مع تلاشي)
  function show(e, p, dy = 40, s0 = 0.96) { if (e.dataset && e.dataset.collapse) e.style.display = p > 0.001 ? '' : 'none'; return set(e, { y: (1 - p) * dy, s: s0 + (1 - s0) * p, o: p }); }

  const ICON = {
    check: 'M14 34 L28 48 L54 18', x: 'M18 18 L50 50 M50 18 L18 50',
    bookmark: 'M20 10 H48 V58 L34 47 L20 58 Z', heart: 'M34 56 C10 40 8 22 20 16 C28 12 34 20 34 24 C34 20 40 12 48 16 C60 22 58 40 34 56 Z',
    arrowL: 'M54 34 H14 M28 20 L14 34 L28 48', arrowR: 'M14 34 H54 M40 20 L54 34 L40 48', arrowD: 'M34 12 V54 M20 40 L34 54 L48 40',
    clock: 'M34 8 A26 26 0 1 1 33.9 8 Z M34 20 V34 L44 40', bell: 'M20 46 V30 A14 14 0 0 1 48 30 V46 L52 50 H16 Z M30 54 A4 4 0 0 0 38 54',
    user: 'M34 32 A11 11 0 1 1 34.1 32 Z M14 58 C16 44 52 44 54 58', chat: 'M12 16 H56 V44 H30 L18 54 V44 H12 Z',
    lock: 'M20 30 H48 V56 H20 Z M26 30 V22 A8 8 0 0 1 42 22 V30', door: 'M18 8 H50 V60 H18 Z M42 34 V36',
    question: 'M24 24 A10 10 0 1 1 38 33 C34 35 34 38 34 42 M34 52 V54', pen: 'M14 54 L18 40 L44 14 L54 24 L28 50 Z M40 18 L50 28',
    calendar: 'M10 16 H58 V58 H10 Z M10 28 H58 M22 8 V20 M46 8 V20', phone: 'M22 6 H46 A6 6 0 0 1 52 12 V56 A6 6 0 0 1 46 62 H22 A6 6 0 0 1 16 56 V12 A6 6 0 0 1 22 6 Z M30 54 H38',
    scale: 'M34 10 V56 M18 56 H50 M12 20 H56 M12 20 L4 38 H20 Z M56 20 L48 38 H64 Z',
    broken: 'M34 56 C10 40 8 22 20 16 C28 12 34 20 34 24 L30 32 L38 38 L32 46 M34 24 C34 20 40 12 48 16 C60 22 58 40 34 56',
    eye: 'M6 34 C18 14 50 14 62 34 C50 54 18 54 6 34 Z M34 26 A8 8 0 1 1 33.9 26 Z',
    shield: 'M34 6 L58 16 V32 C58 46 48 56 34 62 C20 56 10 46 10 32 V16 Z', wall: 'M8 20 H60 V52 H8 Z M8 36 H60 M24 20 V36 M44 20 V36 M16 36 V52 M34 36 V52 M52 36 V52',
    send: 'M10 34 L58 12 L44 58 L34 38 Z M34 38 L58 12',
  };
  function icon(name, parent, { size = 68, color = GOLD, width = 4 } = {}) {
    const s = el('svg', null, parent);
    s.setAttribute('viewBox', '0 0 68 68'); s.setAttribute('width', size); s.setAttribute('height', size);
    const p = el('path', null, s);
    p.setAttribute('d', ICON[name] || name); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color);
    p.setAttribute('stroke-width', width); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.path = p; return s;
  }
  function draw(path, p) {
    if (!path.__len) { path.__len = path.getTotalLength(); path.style.strokeDasharray = path.__len; }
    path.style.strokeDashoffset = path.__len * (1 - clamp(p));
  }
  function type(e, text, p) { const n = Math.round(clamp(p) * text.length); if (e.__n !== n) { e.textContent = text.slice(0, n); e.__n = n; } }
  const esc = x => String(x == null ? '' : x).replace(/</g, '&lt;');

  // ───────── قطع جاهزة (K) — كل قطعة ترجع عناصرها، والمشهد يحرّكها بـ update ─────────
  const K = {
    // جوال فيه محادثة. messages: [{text, me, time}] — يرجع {root, bubbles, typing, meta, header}
    phone(parent, { name = 'هو', status = 'متصل الحين', messages = [], meta = '', x = 190, y = 170, w = 700, h = 980, size = 40 } = {}) {
      const root = abs(el('div', null, parent), x, y, w, h);
      css(root, { background: '#0f0f0f', borderRadius: 64, border: '12px solid #232323', boxShadow: '0 40px 90px rgba(0,0,0,.45)', overflow: 'hidden' });
      const header = el('div', null, root);
      css(header, { display: 'flex', alignItems: 'center', gap: 20, padding: '30px 34px', background: '#1b1b1b', borderBottom: '1px solid #2a2a2a' });
      css(el('div', null, header), { width: 78, height: 78, borderRadius: '50%', background: '#3a3a3a', flexShrink: 0 });
      const nm = el('div', null, header); el('div', null, nm, esc(name)).style.cssText = 'color:#fff;font-size:36px;font-weight:800';
      const st = el('div', null, nm, esc(status)); st.style.cssText = 'color:#8a8a8a;font-size:26px;font-weight:600';
      const body = el('div', null, root); css(body, { display: 'flex', flexDirection: 'column', gap: 18, padding: '34px 30px' });
      const bubbles = messages.map(m => {
        const b = el('div', null, body, esc(m.text) + (m.time ? `<div style="font-size:22px;opacity:.6;margin-top:6px;direction:ltr;text-align:${m.me ? 'left' : 'right'}">${esc(m.time)}</div>` : ''));
        css(b, { alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '80%', background: m.me ? GOLD : '#2A2A2A', color: m.me ? '#141414' : '#fff', borderRadius: 34, padding: '22px 30px', fontSize: size, fontWeight: 700, lineHeight: 1.45, opacity: 0 });
        b.style[m.me ? 'borderBottomLeftRadius' : 'borderBottomRightRadius'] = '8px';
        b.dataset.collapse = '1'; b.style.display = 'none';   // ما ياخذ مكان لين يظهر
        return b;
      });
      const typing = el('div', null, body, '<span>•</span><span>•</span><span>•</span>');
      css(typing, { alignSelf: 'flex-start', background: '#2A2A2A', color: '#bbb', borderRadius: 30, padding: '10px 26px', fontSize: 44, letterSpacing: 6, opacity: 0, display: 'none' });
      const mt = el('div', null, body, esc(meta)); css(mt, { alignSelf: 'flex-end', color: '#8a8a8a', fontSize: 24, fontWeight: 700, opacity: 0 });
      return { root, header, status: st, bubbles, typing, meta: mt };
    },
    // فقاعة «يكتب…»: on = ظاهرة ولا لا، والنقاط تتحرك مع t
    typing(typing, on, t) { typing.style.display = on ? '' : 'none'; typing.style.opacity = on ? 1 : 0; [...typing.children].forEach((d, i) => { d.style.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - i * 0.9)); }); },
    // شاشة قفل: الساعة + إشعارات. notifs: [{app, from, text}]
    lock(parent, { time = '2:14', day = '', notifs = [], x = 170, y = 150, w = 740, h = 1000 } = {}) {
      const root = abs(el('div', null, parent), x, y, w, h);
      css(root, { background: 'radial-gradient(120% 90% at 50% 15%,#2c2a26,#0d0d0d)', borderRadius: 64, border: '12px solid #232323', boxShadow: '0 40px 90px rgba(0,0,0,.45)', overflow: 'hidden', color: '#EDE6D6', textAlign: 'center' });
      const d = el('div', null, root, esc(day)); css(d, { marginTop: 80, fontSize: 36, fontWeight: 600, opacity: .8 });
      const clock = el('div', null, root, esc(time)); css(clock, { fontSize: 190, fontWeight: 300, lineHeight: 1, direction: 'ltr', margin: '6px 0 50px', letterSpacing: -4 });
      const cards = notifs.map(n => {
        const c = el('div', null, root, `<div style="display:flex;justify-content:space-between;font-size:26px;color:#cfc8b8;font-weight:700"><span>💬 ${esc(n.app || 'الرسائل')}${n.from ? ' · ' + esc(n.from) : ''}</span><span>الحين</span></div><div style="font-size:40px;color:#fff;font-weight:800;margin-top:10px;line-height:1.45">${esc(n.text)}</div>`);
        css(c, { background: 'rgba(255,255,255,.13)', borderRadius: 38, padding: '28px 34px', textAlign: 'right', margin: '18px 40px 0', opacity: 0, display: 'none' });
        c.dataset.collapse = '1'; return c;
      });
      return { root, clock, day: d, cards };
    },
    // خانة كتابة رسالة: type(el,text,p) للكتابة، وزر الإرسال يلمع
    composer(parent, { x = 140, y = 1050, w = 800, placeholder = 'اكتب رسالة' } = {}) {
      const root = abs(el('div', null, parent), x, y, w, 120);
      css(root, { display: 'flex', alignItems: 'center', gap: 18, background: '#1f1f1f', borderRadius: 60, padding: '0 22px 0 40px', border: '2px solid #333' });
      const txt = el('div', null, root); css(txt, { flex: 1, color: '#fff', fontSize: 40, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden' });
      const ph = el('div', null, root, esc(placeholder)); css(ph, { position: 'absolute', right: 40, color: '#666', fontSize: 36 });
      const btn = el('div', null, root); css(btn, { width: 84, height: 84, borderRadius: '50%', background: GOLD, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 });
      icon('send', btn, { size: 46, color: '#141414', width: 5 });
      return { root, text: txt, placeholder: ph, btn };
    },
    // كلمة/جملة كبيرة بالنص. words=true يرجع كل كلمة لحالها للحركة
    word(parent, text, { top = 520, size = 120, color = '#fff', weight = 900, words = false, width = 960 } = {}) {
      const root = abs(el('div', null, parent), (W - width) / 2, top, width);
      css(root, { textAlign: 'center', fontSize: size, fontWeight: weight, color, lineHeight: 1.3 });
      if (!words) { root.innerHTML = esc(text); return { root }; }
      const ws = String(text).split(/\s+/).map(w => { const s = el('span', null, root, esc(w)); css(s, { display: 'inline-block', margin: '0 10px', opacity: 0 }); return s; });
      return { root, words: ws };
    },
    // خط شطب ذهبي (أو أحمر) فوق عنصر: strike(el) يرجع خط، و draw بـ p
    strike(target, { color = '#C0503A', width = 10 } = {}) {
      const ln = el('div', null, target); css(ln, { position: 'absolute', left: 0, right: 0, top: '52%', height: width, background: color, borderRadius: width, transformOrigin: 'right center', transform: 'scaleX(0)' });
      if (getComputedStyle(target).position === 'static') target.style.position = 'relative';
      // الخط على عرض النص نفسه مو عرض الصندوق كله
      const fit = () => { if (ln.__fit) return; const rg = document.createRange(); rg.selectNodeContents(target); const a = rg.getBoundingClientRect(), b = target.getBoundingClientRect(); if (a.width > 4) { ln.style.left = (a.left - b.left - 8) + 'px'; ln.style.right = (b.right - a.right - 8) + 'px'; ln.__fit = 1; } };
      return { el: ln, draw(p) { if (p > 0) fit(); ln.style.transform = `scaleX(${clamp(p)})`; } };
    },
    // ساعة بعقارب: update(t) يمشّي العقرب. speed دورات بالثانية
    clock(parent, { x = 390, y = 380, size = 300, speed = 0.6 } = {}) {
      const s = abs(el('svg', null, parent), x, y); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('viewBox', '0 0 100 100');
      const c = el('circle', null, s); c.setAttribute('cx', 50); c.setAttribute('cy', 50); c.setAttribute('r', 46); c.setAttribute('fill', 'none'); c.setAttribute('stroke', GOLD); c.setAttribute('stroke-width', 3);
      for (let i = 0; i < 12; i++) { const l = el('line', null, s); const a = i * Math.PI / 6; l.setAttribute('x1', 50 + 38 * Math.sin(a)); l.setAttribute('y1', 50 - 38 * Math.cos(a)); l.setAttribute('x2', 50 + 43 * Math.sin(a)); l.setAttribute('y2', 50 - 43 * Math.cos(a)); l.setAttribute('stroke', '#666'); l.setAttribute('stroke-width', 2); }
      const hh = el('line', null, s), mm = el('line', null, s);
      [[hh, 24, 4], [mm, 36, 2.5]].forEach(([l, len, w]) => { l.setAttribute('x1', 50); l.setAttribute('y1', 50); l.setAttribute('x2', 50); l.setAttribute('y2', 50 - len); l.setAttribute('stroke', '#fff'); l.setAttribute('stroke-width', w); l.setAttribute('stroke-linecap', 'round'); });
      return { root: s, update(t) { mm.setAttribute('transform', `rotate(${t * 360 * speed} 50 50)`); hh.setAttribute('transform', `rotate(${t * 30 * speed} 50 50)`); } };
    },
    // بطاقة نص (بيضاء أو ذهبية)
    card(parent, html, { x = 140, y = 500, w = 800, gold = false, size = 46 } = {}) {
      const c = abs(el('div', null, parent, html), x, y, w);
      css(c, { background: gold ? GOLD : CREAM, color: gold ? '#141414' : INK, borderRadius: 36, padding: '40px 44px', fontSize: size, fontWeight: 800, lineHeight: 1.5, textAlign: 'center', boxShadow: '0 24px 60px rgba(0,0,0,.35)' });
      return c;
    },
    // شخص بسيط (رأس + جسم) بخط ذهبي أو رمادي — للمشاهد اللي فيها طرفين
    person(parent, { x = 300, y = 500, size = 260, color = GOLD } = {}) {
      const s = abs(el('svg', null, parent), x, y); s.setAttribute('width', size); s.setAttribute('height', size * 1.4); s.setAttribute('viewBox', '0 0 100 140');
      const h = el('circle', null, s); h.setAttribute('cx', 50); h.setAttribute('cy', 32); h.setAttribute('r', 22);
      const b = el('path', null, s); b.setAttribute('d', 'M12 136 C14 84 86 84 88 136');
      [h, b].forEach(p => { p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', 5); p.setAttribute('stroke-linecap', 'round'); });
      return { root: s, head: h, body: b };
    },
  };

  // ───────── الحالة والخط الزمني ─────────
  const M = { ready: false, dur: 7 };
  window.MOTION = M;
  let defineFn = null;
  window.scene = fn => { defineFn = fn; };
  const L = { W, H, GOLD, GOLD2, INK, CREAM, DARK, MUTED, E, clamp, lerp, pr, pulse, el, css, set, abs, show, icon, draw, type, esc, K, len: 0 };
  window.L = L;

  M.init = function (opts) {
    const def = defineFn ? defineFn(L) : {};
    M.def = def;
    M.dur = clamp(def.dur || 7, 5, 9);
    // الكفر ظاهر 0.5ث ← انتقال 0.5ث ← المشهد ← انتقال 0.7ث ← الكفر ثابت آخر 0.6ث
    M.inAt = 0.5; M.inLen = 0.5; M.outLen = 0.7; M.hold = 0.6;
    M.outAt = M.dur - M.hold - M.outLen;
    L.len = M.outAt + M.outLen - M.inAt;   // طول المشهد كامل بما فيه الدخول والخروج
    const theme = def.theme || opts.theme || 'dark';
    const frame = el('div', null, document.body); frame.id = 'frame';
    css(frame, { position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', background: theme === 'light' ? CREAM : DARK });
    const glow = el('div', null, frame); css(glow, { position: 'absolute', width: 900, height: 900, borderRadius: '50%', left: 90, top: 180, background: `radial-gradient(circle, ${theme === 'light' ? 'rgba(201,168,76,.18)' : 'rgba(201,168,76,.16)'}, transparent 65%)` });
    M.glow = glow;
    M.stage = el('div', null, frame); css(M.stage, { position: 'absolute', inset: 0, color: theme === 'light' ? INK : '#fff' });
    M.sig = el('div', null, frame, 'سالم البديح'); css(M.sig, { position: 'absolute', bottom: 22, left: 0, right: 0, textAlign: 'center', color: GOLD, fontSize: 30, fontWeight: 700, letterSpacing: 1 });
    M.cover = el('img', null, frame); css(M.cover, { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover' });
    M.state = def.build ? (def.build(M.stage) || {}) : {};
    M.ready = new Promise(res => { if (!opts.cover) return res(); M.cover.onload = res; M.cover.onerror = res; M.cover.src = opts.cover; });
  };

  M.render = function (t) {
    const pin = pr(t, M.inAt, M.inLen, E.inOut), pout = pr(t, M.outAt, M.outLen, E.inOut);
    // الكفر: يصغر ويختفي، وبالآخر يرجع يكبر ويثبت
    const coverOn = 1 - pin + pout;
    set(M.cover, { s: 1 - 0.08 * pin * (1 - pout), o: coverOn, b: 8 * pin * (1 - pout) });
    M.cover.style.borderRadius = (40 * pin * (1 - pout)) + 'px';
    const local = t - M.inAt;
    set(M.glow, { x: Math.sin(t * 0.6) * 60, y: Math.cos(t * 0.45) * 50 });
    M.stage.style.opacity = clamp(pin * (1 - pout));
    M.sig.style.opacity = clamp(pin * (1 - pout));
    if (M.def.update) M.def.update(clamp(local, 0, L.len), M.state);
  };
})();
