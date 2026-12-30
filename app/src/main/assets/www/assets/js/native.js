/* অ্যাপের বাড়তি কাজ: নোটিফিকেশন, সময়সূচি ফোনকে দেওয়া, পেছনে যাওয়া, নতুন তারিখ আনা */
(() => {
  'use strict';
  if (!window.RMJNative) return;
  const N = window.RMJNative, { store, bn, jn, J } = window.RMJ, $ = s => document.querySelector(s), root = document.documentElement;

  /* ---------- ৪০০ দিনের সময় ফোনকে দেওয়া, যেন অ্যাপ বন্ধ থাকলেও আজান জানানো যায় ---------- */
  function plan() {
    if (!RMJ.chosen()) return;
    const start = Math.floor((Date.now() + 216e5) / 864e5) - 1, t = [];
    for (let d = start; d < start + 400; d++) { const x = Somoy.times(J(), d); t.push([x.sahri, x.fajr, x.sunrise, x.zuhr, x.asr, x.maghrib, x.isha]); }
    N.plan(JSON.stringify({ jela: jn(), start, first: RMJ.first, total: RMJ.total, t }));
  }

  /* ---------- নোটিফিকেশনের পাতা ---------- */
  const dlg = $('#dlgBell'), state = () => JSON.parse(N.state());
  function draw() {
    const s = state();
    const sw = (k, on, name, note) => `<button type="button" class="tog" role="switch" aria-checked="${on}" data-set="${k}" data-to="${on ? 0 : 1}"><span><b>${name}</b><small>${note}</small></span><i></i></button>`;
    const mins = [0, 30, 45, 60, 90];
    $('#bellBody').innerHTML =
      (s.notify ? '' : '<div class="need"><p><b>নোটিফিকেশন এখন বন্ধ।</b> চালু না করলে আজান, সাহরি ও ইফতারের সময় জানানো যাবে না।</p><button type="button" class="btn" data-do="askNotify">নোটিফিকেশন চালু করুন</button></div>') +
      (s.notify && !s.exact ? '<div class="need"><p><b>ঠিক সময়ে জানাতে আরেকটা অনুমতি লাগবে।</b> না দিলে নোটিফিকেশন এক ঘণ্টা পর্যন্ত দেরিতে আসতে পারে। যে পাতা খুলবে সেখানে “রমজান ২০২৭” চালু করুন।</p><button type="button" class="btn" data-do="askExact">অনুমতি দিন</button></div>' : '') +
      sw('azan', s.azan, 'আজান', 'পাঁচ ওয়াক্তের সময় হলে') +
      sw('iftar', s.iftar, 'ইফতার', 'রমজানে ইফতারের সময় হলে') +
      `<div class="pickmin"><b>সাহরির অ্যালার্ম</b><small>শেষ সময়ের কত মিনিট আগে জাগাবে</small><div class="mins">${mins.map(m => `<button type="button" data-set="sahri" data-to="${m}" aria-pressed="${s.sahri === m}">${m ? bn(m) : 'বন্ধ'}</button>`).join('')}</div></div>
      <h3>আওয়াজ</h3>
      <p class="fine tight">ফোনের সেটিংস খুলবে। Sound বেছে ফোনে রাখা যেকোনো আজান বা রিংটোন দিতে পারেন।</p>
      <div class="rowbtn"><button type="button" class="btn ghost" data-sound="azan">আজান</button><button type="button" class="btn ghost" data-sound="iftar">ইফতার</button><button type="button" class="btn ghost" data-sound="sahri">সাহরি</button></div>
      <h3>আরও</h3>
      <div class="rowbtn"><button type="button" class="btn ghost" data-do="test">এখন পরীক্ষা করুন</button>${s.widget ? '<button type="button" class="btn ghost" data-do="addWidget">হোম স্ক্রিনে উইজেট বসান</button>' : ''}</div>
      <details class="more"><summary>সময়মতো নোটিফিকেশন না এলে</summary><p>শাওমি, রিয়েলমি, অপো, ভিভো ও স্যামসাং ফোন ব্যাটারি বাঁচাতে অ্যাপ বন্ধ করে দেয়। নিচের বোতামে চাপুন, তারপর Battery থেকে “Unrestricted” বা “No restrictions” দিন, আর Autostart থাকলে চালু করুন।</p><button type="button" class="btn ghost" data-do="appSettings">অ্যাপের সেটিংস খুলুন</button></details>
      <p class="fine">সংস্করণ ${bn(s.version)}। <a href="https://github.com/GultiLive/ramadan/blob/main/PRIVACY.md">গোপনীয়তার নীতি</a></p>`;
    card(s);
  }
  function card(s) {
    s = s || state();
    const on = s.notify && (s.azan || s.iftar || s.sahri > 0);
    $('#bellCard').classList.toggle('on', on);
    $('#bellTitle').textContent = on ? 'নোটিফিকেশন চালু আছে' : 'আজান ও সাহরির নোটিফিকেশন চালু করুন';
    $('#bellNote').textContent = !on ? 'সময় হলে ফোন নিজে জানাবে, নেট লাগবে না' : !s.exact ? 'দেরি এড়াতে আরেকটা অনুমতি দিন' : [s.azan && 'আজান', s.iftar && 'ইফতার', s.sahri > 0 && `সাহরির ${bn(s.sahri)} মিনিট আগে`].filter(Boolean).join(', ');
  }
  function open() { store.set('bellAsked', '1'); draw(); dlg.showModal(); }
  $('#bellCard').addEventListener('click', open);
  dlg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.set) { N.set(b.dataset.set, +b.dataset.to); if (!state().notify && +b.dataset.to) N.askNotify(); draw(); }
    else if (b.dataset.sound) N.sound(b.dataset.sound);
    else if (b.dataset.do) { if (b.dataset.do === 'test' && !state().notify) N.askNotify(); else N[b.dataset.do](); }
  });
  RMJApp.refresh = () => { card(); if (dlg.open) draw(); };

  /* ---------- পেছনে বোতাম ---------- */
  RMJApp.back = () => {
    const d = [...document.querySelectorAll('dialog')].find(x => x.open);
    if (d) { if (d.id === 'dlgJela' && !RMJ.chosen()) return false; d.close(); return true; }
    if (document.body.dataset.view !== 'aj') { location.hash = 'aj'; return true; }
    return false;
  };

  /* ---------- উপরের ঘড়ি-ব্যাটারির রং পাতার সঙ্গে মেলানো ---------- */
  let last = '';
  function bars() {
    const rgb = c => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
    const [r, g, b] = rgb(getComputedStyle($('.top')).color), p = rgb(getComputedStyle(document.body).backgroundColor);
    const n = rgb(getComputedStyle($('.tabs')).backgroundColor), lum = c => c[0] * .299 + c[1] * .587 + c[2] * .114;
    const dark = lum([r, g, b]) < 128, below = lum(n) > 128, key = [dark, below, p].join();
    if (key !== last) { last = key; N.bars(dark, below, (p[0] << 16) | (p[1] << 8) | p[2]); }
  }
  new MutationObserver(() => setTimeout(bars, 700)).observe(root, { attributes: true, attributeFilter: ['data-rong'] });
  document.addEventListener('rmj:view', () => setTimeout(bars, 30));

  /* ---------- চাঁদ দেখার পর নতুন তারিখ বা ঘোষণা ---------- */
  async function news() {
    try {
      const r = await fetch('https://raw.githubusercontent.com/GultiLive/ramadan/main/config.json', { cache: 'no-store' });
      if (!r.ok) return;
      const c = await r.json();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.first_roza) || ![29, 30].includes(c.total_roza)) return;
      const next = JSON.stringify({ first: c.first_roza, total: c.total_roza, notice: typeof c.notice === 'string' ? c.notice.trim() : '' });
      const old = store.get('cfg', '');
      if (next === old) return;
      store.set('cfg', next);
      const o = old ? JSON.parse(old) : { notice: '' }, n = JSON.parse(next);
      if (Somoy.toDay(n.first) !== RMJ.first || n.total !== RMJ.total || n.notice !== o.notice) location.reload();
    } catch (e) {}
  }

  document.addEventListener('rmj:jela', () => { plan(); if (store.get('bellAsked', '') !== '1') setTimeout(open, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) news(); });
  $('#bellCard').hidden = false; card(); bars(); plan(); news();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => N.ready()));
})();
