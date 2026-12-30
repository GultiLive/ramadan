/* অ্যাপ খোলার একদম শুরুতে: চাঁদ দেখার ঘোষণায় তারিখ বদলালে আগেরবার নামানো নতুন তারিখটা বসানো */
(() => {
  const el = document.getElementById('app-cfg');
  try {
    const now = JSON.parse(el.textContent), saved = JSON.parse(localStorage.getItem('rmj.cfg') || 'null');
    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved.first) && [29, 30].includes(saved.total)) { now.first = saved.first; now.total = saved.total; }
    if (saved && saved.notice) {
      const p = document.createElement('p'); p.className = 'notice'; p.textContent = String(saved.notice).slice(0, 300);
      document.querySelector('#v-aj .wrap').prepend(p);
    }
    el.textContent = JSON.stringify(now);
  } catch (e) {}
  if (!window.RMJNative) return;

  // পরীক্ষার অ্যাপে (debug) শুরুতেই জেলা ও থিম ঠিক করে দেওয়া যায়
  if (RMJNative.debug()) {
    const q = new URLSearchParams(location.search);
    for (const k of ['jela', 'mode', 'bellAsked']) if (q.get(k)) localStorage.setItem('rmj.' + k, q.get(k));
  }
  // পর্দার উপরের ও নিচের ফাঁক
  const pad = s => { const [t, b] = s.split(','); const r = document.documentElement.style; r.setProperty('--sat', t + 'px'); r.setProperty('--sab', b + 'px'); };
  pad(RMJNative.insets());
  window.RMJApp = { insets: pad, refresh() {}, back() { return false; }, located() {} };

  // অবস্থান ফোনের নিজের ব্যবস্থা থেকে
  let ok = null, bad = null;
  RMJApp.located = (p, code) => { const a = ok, b = bad; ok = bad = null; if (p && a) a({ coords: { latitude: p.lat, longitude: p.lon } }); else if (b) b({ code }); };
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition(a, b) { ok = a; bad = b; RMJNative.locate(); } } });
})();
