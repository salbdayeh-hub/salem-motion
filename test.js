// تجربة: «تنتظره يتصل أول؟ هذا مو كبرياء.. هذا خوف»
scene(L => ({
  dur: 7.5,
  theme: 'dark',
  build(root) {
    const { K, el, css } = L;
    const ph = K.phone(root, { name: 'صديق قديم', status: 'آخر ظهور قبل 3 أسابيع', x: 190, y: 150, w: 700, h: 900, messages: [
      { text: 'تذكرتك اليوم، شلونك؟', me: true, time: '9:14 م' },
      { text: 'والله كنت بكلمك من شهر 🤍', me: false, time: '9:20 م' },
      { text: 'بس استحيت', me: false } ] });
    const comp = K.composer(root, { x: 190, y: 1075, w: 700 });
    const draft = 'تذكرتك اليوم، شلونك؟';
    const days = K.word(root, 'يوم ١', { top: 60, size: 46, color: L.GOLD, weight: 800 });
    const head = K.word(root, 'مو كبرياء.. خوف', { top: 1170, size: 60, color: '#fff' });
    return { ph, comp, draft, days, head };
  },
  update(t, s) {
    const { pr, show, type, E, K } = L;
    // 1) أيام تمر والمحادثة ساكتة
    const dayN = Math.min(21, 1 + Math.floor(Math.max(0, t - 0.2) * 14));
    s.days.root.textContent = 'يوم ' + dayN.toLocaleString('ar-EG');
    s.days.root.style.opacity = 1 - pr(t, 2.6, 0.3);
    // 2) يكتب ويمسح… ثم يكتب ويرسل
    let txt = '';
    if (t < 1.4) txt = s.draft.slice(0, Math.round(pr(t, 0.3, 1.0, E.lin) * 9));
    else if (t < 1.9) txt = s.draft.slice(0, Math.round((1 - pr(t, 1.4, 0.4, E.lin)) * 9));
    else txt = s.draft.slice(0, Math.round(pr(t, 2.1, 0.9, E.lin) * s.draft.length));
    const sent = t > 3.2;
    s.comp.text.textContent = sent ? '' : txt;
    s.comp.placeholder.style.opacity = (txt && !sent) ? 0 : 1;
    L.set(s.comp.btn, { s: 1 + 0.25 * L.pulse(t, 3.05, 0.35) });
    show(s.ph.bubbles[0], pr(t, 3.2, 0.35, E.back));
    // 3) يكتب… ويرد
    const typingOn = t > 3.7 && t < 4.5;
    K.typing(s.ph.typing, typingOn, t);
    show(s.ph.bubbles[1], pr(t, 4.5, 0.4, E.back));
    show(s.ph.bubbles[2], pr(t, 4.95, 0.4, E.back));
    s.ph.status.textContent = t > 3.7 ? 'متصل الحين' : 'آخر ظهور قبل 3 أسابيع';
    // 4) الخلاصة
    show(s.head.root, pr(t, 5.3, 0.45, E.out4), 30);
  }
}));
