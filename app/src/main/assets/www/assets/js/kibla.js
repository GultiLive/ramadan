/* কিবলা কম্পাস
   দিক বের হয় জেলার (বা ফোনের) অবস্থান থেকে, তাই নেট লাগে না। ফোন কোন দিকে মুখ করে আছে তা জানায় ফোনের কম্পাস সেন্সর। */
(() => {
  'use strict';
  const { store, bn } = window.RMJ, $ = s => document.querySelector(s);
  const DIRS = ['উত্তর', 'উত্তর-পূর্ব', 'পূর্ব', 'দক্ষিণ-পূর্ব', 'দক্ষিণ', 'দক্ষিণ-পশ্চিম', 'পশ্চিম', 'উত্তর-পশ্চিম'];
  const dir = d => DIRS[Math.round(d / 45) % 8];
  const diff = (a, b) => ((a - b + 540) % 360) - 180;          // a, b এর কত ডানে (+) বা বামে (-)
  const side = d => (d >= 0 ? 'ডানে ' : 'বামে ') + bn(Math.abs(Math.round(d))) + '°';

  let gps = null, K = null, me = null;
  try { gps = JSON.parse(store.get('gps', 'null')); } catch (e) {}
  if (gps && !(Math.abs(gps.lat) <= 90 && Math.abs(gps.lon) <= 180)) gps = null;

  /* দাগ আঁকা */
  let t = '';
  for (let i = 0; i < 360; i += 10) t += `<path d="M0-104V${i % 30 ? -99 : -96}" transform="rotate(${i})"/>`;
  $('#kbTicks').innerHTML = t;

  function place() {
    const d = Somoy.districts[RMJ.J()];
    me = gps || { lat: d.lat, lon: d.lon };
    K = Somoy.kibla(me.lat, me.lon);
    const c = Math.round(K.deg / 90) * 90, off = K.deg - c, from = DIRS[(c / 45) % 8];
    const exact = Math.abs(off) < 0.5 ? `ঠিক ${from} দিকে` : `${from} দিক থেকে ${Math.abs(off) < 15 ? 'একটু ' : ''}${off > 0 ? 'ডানে' : 'বামে'}, ${bn(Math.abs(off).toFixed(1))}°`;
    $('#kbLead').textContent = `${gps ? 'আপনার অবস্থান' : RMJ.jn() + ' জেলা'} থেকে কাবা ${exact}। দূরত্ব প্রায় ${bn((Math.round(K.km / 10) * 10).toLocaleString('en-IN'))} কিলোমিটার।`;
    $('#kbMat').setAttribute('transform', `rotate(${K.deg})`);
    // কাবার ছবির নিচে পড়ে গেলে সেই দিকের নামটা লুকানো থাকে
    document.querySelectorAll('.kb-dir text').forEach((e, i) => { e.style.display = Math.abs(diff(K.deg, i * 90)) < 20 ? 'none' : ''; });
    $('#kbWhere').textContent = gps ? 'এখন আপনার ফোনের অবস্থান ধরে দেখানো হচ্ছে।' : `এখন ${RMJ.jn()} জেলা ধরে দেখানো হচ্ছে।`;
    $('#kbGps').textContent = gps ? 'জেলা ধরে দেখান' : 'আমার অবস্থান থেকে দেখান';
    if (!gps && new Date().getTimezoneOffset() !== -360) $('#kbGpsMsg').textContent = 'আপনার ফোনের সময় বাংলাদেশের সময় নয়। দেশের বাইরে থাকলে এই বোতামে চাপুন, না হলে কিবলা ভুল দেখাবে। আপনার অবস্থান শুধু এই ফোনেই থাকে।';
    noCompass();
  }

  /* সূর্য ও ছায়া দেখে */
  function noCompass() {
    const s = Somoy.sunAt(RMJ.now(), me.lat, me.lon), L = [], up = s.alt > 4;
    const sun = $('#kbSun');
    sun.style.display = up ? '' : 'none'; sun.setAttribute('transform', `rotate(${s.az})`);
    if (up && s.alt < 75) {
      const d = diff(K.deg, s.az);
      L.push(`<b>এখন সূর্য দেখে:</b> সূর্য আছে ${dir(s.az)} দিকে। সূর্যের দিকে মুখ করে দাঁড়ান, তারপর ${side(d)} ঘুরুন। সেটাই কিবলা।`);
    } else if (up) L.push('<b>এখন সূর্য দেখে:</b> সূর্য প্রায় মাথার ওপরে, একটু পরে আবার দেখুন।');
    else L.push('<b>সূর্য দেখে:</b> এখন সূর্য নেই। দিনের বেলা এখানে লেখা থাকবে সূর্য থেকে কত ডিগ্রি ঘুরলে কিবলা।');
    // আজ সূর্য কোথায় ডোবে
    let lo = RMJ.now() - (RMJ.now() + me.lon * 24e4) % 864e5 + 432e5, hi = lo + 432e5;
    if (Somoy.sunAt(lo, me.lat, me.lon).alt > 0 && Somoy.sunAt(hi, me.lat, me.lon).alt < 0) {
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; Somoy.sunAt(mid, me.lat, me.lon).alt > -0.83 ? lo = mid : hi = mid; }
      const d = diff(K.deg, Somoy.sunAt(lo, me.lat, me.lon).az);
      L.push(`<b>সূর্যাস্ত দেখে:</b> আজ সূর্য যেখানে ডোবে, সেদিকে মুখ করে ${Math.abs(d) < 1 ? 'দাঁড়ালেই কিবলা' : side(d) + ' ঘুরলে কিবলা'}।`);
    }
    L.push('<b>বছরে দুই দিন:</b> ২৮ মে বিকাল ৩:১৮ ও ১৬ জুলাই বিকাল ৩:২৭ মিনিটে (বাংলাদেশ সময়) সূর্য ঠিক কাবার ওপরে থাকে। তখন সূর্যের দিকটাই কিবলা।');
    $('#kbNo').innerHTML = L.map(x => `<li>${x}</li>`).join('');
  }

  /* ---------- সেন্সর ---------- */
  let open = false, live = false, listening = false, got = 0, sx = 0, sy = 0, shown = 0, raf = 0, ok = false, flat = true, wait = 0, poor = false;
  const iosAsk = !window.RMJNative && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  const say = s => { const e = $('#kbSay'); if (e.textContent !== s) e.textContent = s; };

  function onMove(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) { h = e.webkitCompassHeading; poor = e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25; }
    else if (e.alpha !== null && (e.absolute === true || e.type === 'deviceorientationabsolute')) h = 360 - e.alpha;
    if (h === null || isNaN(h)) return;
    feed(h + ((screen.orientation && screen.orientation.angle) || 0), Math.abs(e.beta || 0) < 55 && Math.abs(e.gamma || 0) < 55);
  }
  function feed(h, isFlat) {
    flat = isFlat;
    const r = h * Math.PI / 180, k = got ? 0.18 : 1;            // কাঁপুনি কমানো
    sx += (Math.cos(r) - sx) * k; sy += (Math.sin(r) - sy) * k; got = Date.now(); live = true;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function draw() {
    raf = 0; if (!open) return;
    const h = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
    shown += diff(h, ((shown % 360) + 360) % 360);              // সব সময় ছোট পথে ঘোরে
    $('#kbRose').style.transform = `rotate(${-shown}deg)`;
    const d = diff(K.deg, h), was = ok;
    ok = flat && Math.abs(d) < (was ? 6 : 4);
    $('#kbDial').classList.toggle('ok', ok);
    if (ok && !was && navigator.vibrate) navigator.vibrate(60);
    say(!flat ? 'ফোনটা সমান করে ধরুন' : ok ? 'এটাই কিবলা' : `${d > 0 ? 'ডানে' : 'বামে'} ঘুরুন, ${bn(Math.round(Math.abs(d)))}°`);
    $('#kbStart').hidden = true;
    $('#kbHint').textContent = poor ? 'কম্পাস ঠিকমতো কাজ করছে না। ফোনটা বাতাসে 8 এর মতো কয়েকবার ঘোরান।' : 'জায়নামাজের মাথা উপরের তীরের সঙ্গে মিললে ফোন যেদিকে মুখ করা, সেটাই কিবলা।';
  }
  function still() {
    live = false; ok = false; shown = 0;
    $('#kbRose').style.transform = ''; $('#kbDial').classList.remove('ok');
    say(`কিবলা ${dir(K.deg)} দিকে`);
    if (iosAsk && !asked) { $('#kbStart').hidden = false; $('#kbHint').textContent = 'কম্পাস চালু করতে বোতামে চাপুন, অনুমতি চাইলে “Allow” দিন। ছবিতে এখন উপরের দিক উত্তর।'; return; }
    $('#kbHint').textContent = 'এই ফোনের কম্পাস পাওয়া যায়নি, তাই ছবিটা ঘুরছে না। ছবিতে উপরের দিক উত্তর। নিচের উপায়ে কিবলা বের করতে পারেন।';
  }
  window.RMJHeading = (h, isFlat, isPoor) => { if (open) { poor = isPoor; feed(h, isFlat); } };   // অ্যাপে ফোনের নিজের সেন্সর থেকে
  function listen() {
    if (window.RMJNative) { if (!RMJNative.compass(true, me.lat, me.lon)) { still(); return; } }
    else     if (!listening) {
      listening = true;
      addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onMove);
    }
    clearTimeout(wait); wait = setTimeout(() => { if (open && !live) still(); }, 1500);
  }
  function stop() {
    listening = false; live = false; got = 0; clearTimeout(wait);
    if (window.RMJNative) RMJNative.compass(false, 0, 0);
    removeEventListener('deviceorientationabsolute', onMove); removeEventListener('deviceorientation', onMove);
  }
  let asked = false;                                           // আইফোনে আগে অনুমতি নিতে হয়
  function start() { place(); say('কম্পাস দেখা হচ্ছে'); listen(); }
  $('#kbStart').addEventListener('click', async () => {
    let yes = false; asked = true;
    try { yes = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch (e) {}
    $('#kbStart').hidden = true;
    if (yes) listen(); else { still(); $('#kbHint').textContent = 'কম্পাসের অনুমতি দেওয়া হয়নি। পাতাটি আবার খুলে অনুমতি দিন, অথবা নিচের উপায়ে কিবলা বের করুন।'; }
  });
  $('#kbGps').addEventListener('click', () => {
    if (gps) { gps = null; store.set('gps', 'null'); place(); if (!live) still(); return; }
    const m = $('#kbGpsMsg');
    if (!navigator.geolocation) { m.textContent = 'এই ব্রাউজারে অবস্থান জানা যায় না।'; return; }
    m.textContent = 'অবস্থান খোঁজা হচ্ছে';
    navigator.geolocation.getCurrentPosition(p => {
      gps = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; store.set('gps', JSON.stringify(gps));
      m.textContent = 'অবস্থান পাওয়া গেছে। অন্য জায়গায় গেলে বোতামটি দুবার চেপে নতুন করে নিন।'; place(); if (!live) still();
    }, e => { m.textContent = e.code === 1 ? 'অবস্থানের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংস থেকে এই সাইটের Location চালু করুন।' : 'অবস্থান পাওয়া যায়নি। ফোনের লোকেশন চালু করে আবার চাপুন।'; }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 6e5 });
  });

  function view(v) { const o = v === 'kibla'; if (o === open) { if (o) place(); return; } open = o; o ? start() : stop(); }
  document.addEventListener('rmj:view', e => view(e.detail));
  document.addEventListener('rmj:minute', () => { if (open) place(); });
  document.addEventListener('visibilitychange', () => { if (open) document.hidden ? stop() : listen(); });
  view(document.body.dataset.view);
})();
