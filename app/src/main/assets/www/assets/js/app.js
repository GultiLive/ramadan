(() => {
  'use strict';
  const CFG = JSON.parse(document.getElementById('app-cfg').textContent);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* ---------- ফোনে জমা রাখা ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rmj.' + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('rmj.' + k, v); } catch (e) {} }
  };

  /* ---------- বাংলা লেখা ---------- */
  const bn = v => String(v).replace(/\d/g, c => '০১২৩৪৫৬৭৮৯'[c]);
  const two = n => String(n).padStart(2, '0');
  const MONTH = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  const WEEK = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
  const WEEK_S = ['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'];
  const dt = day => new Date(day * 864e5);
  const dateBn = (day, year) => bn(dt(day).getUTCDate()) + ' ' + MONTH[dt(day).getUTCMonth()] + (year ? ' ' + bn(dt(day).getUTCFullYear()) : '');
  const week = day => WEEK[dt(day).getUTCDay()];
  const clock = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return bn((h % 12 || 12) + ':' + two(m % 60)); };
  const part = m => { const h = Math.floor(m / 60); return h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 17 ? 'বিকাল' : h < 19 ? 'সন্ধ্যা' : 'রাত'; };
  const ordinal = n => bn(n) + (['', 'ম', 'য়', 'য়', 'র্থ', 'ম', 'ষ্ঠ', 'ম', 'ম', 'ম', 'ম'][n] || 'তম');
  const span = min => { const h = Math.floor(min / 60), m = min % 60; return (h ? bn(h) + ' ঘণ্টা ' : '') + (m || !h ? bn(m) + ' মিনিট' : '').trim(); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- সময়: সব সময় বাংলাদেশ সময় (+৬) ----------
     ঠিকানায় ?now=2027-02-20T17:00 দিলে সেই মুহূর্তে সাইট কেমন দেখাবে তা দেখা যায় */
  let shift = 0;
  const fake = new URLSearchParams(location.search).get('now');
  if (fake && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(fake)) shift = Date.parse(fake + ':00+06:00') - Date.now();
  const nowBD = () => { const ms = Date.now() + shift + 216e5; const day = Math.floor(ms / 864e5); return { day, sec: Math.floor((ms - day * 864e5) / 1000) }; };

  const FIRST = Somoy.toDay(CFG.first), LAST = FIRST + CFG.total - 1, EID = LAST + 1;
  const DOSHOK = [
    { id: 'rahmat', name: 'রহমত', from: 1, to: 10, mean: 'আল্লাহর দয়া' },
    { id: 'magfirat', name: 'মাগফিরাত', from: 11, to: 20, mean: 'গুনাহের ক্ষমা' },
    { id: 'najat', name: 'নাজাত', from: 21, to: CFG.total, mean: 'আগুন থেকে মুক্তি' }
  ];
  // আসল অমাবস্যা: ৬ ফেব্রুয়ারি ২০২৭, রাত ৯:৫৬ (বাংলাদেশ সময়)। চাঁদের দশা এখান থেকে গোনা
  const NEWMOON = Somoy.toDay('2027-02-06') + 0.914;
  const moonAge = d => (((d - NEWMOON) % 29.53) + 29.53) % 29.53;
  const doshokOf = r => DOSHOK[Math.min(2, Math.floor((r - 1) / 10))];

  let jela = store.get('jela', '');
  if (!Somoy.districts[jela]) jela = '';
  const J = () => jela || 'dhaka';
  const jn = () => Somoy.districts[J()].n;
  const T = day => Somoy.times(J(), day);

  /* ---------- চাঁদের ছবি: রমজানের রাত মানে চাঁদের বয়স ---------- */
  function moon(age, cls) {
    const p = (age / 29.53) % 1, c = Math.cos(2 * Math.PI * p), rx = Math.abs(c).toFixed(3), wax = p < 0.5;
    const lit = `M0-1A1 1 0 0 ${wax ? 1 : 0} 0 1A${rx} 1 0 0 ${wax ? (c > 0 ? 0 : 1) : (c > 0 ? 1 : 0)} 0-1Z`;
    return `<svg class="${cls}" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><circle r="1" class="dark"/><path d="${lit}" class="lit"/></svg>`;
  }

  /* ---------- এখন কোন অবস্থা ---------- */
  function phase(n) {
    const m = n.sec / 60, t = T(n.day);
    if (n.day < FIRST - 1 || (n.day === FIRST - 1 && m < T(FIRST - 1).maghrib))
      return { k: 'pre', label: 'রমজান আসতে বাকি', day: FIRST - 1, min: T(FIRST - 1).maghrib, roza: 0 };
    if (n.day > EID) return { k: 'post' };
    if (n.day === EID || (n.day === LAST && m >= t.maghrib)) return { k: 'eid' };
    if (n.day >= FIRST && m < t.sahri) return { k: 'sahri', label: 'সাহরি শেষ হতে বাকি', day: n.day, min: t.sahri, roza: n.day - FIRST + 1 };
    if (n.day >= FIRST && m < t.maghrib) return { k: 'iftar', label: 'ইফতারের বাকি', day: n.day, min: t.maghrib, roza: n.day - FIRST + 1 };
    return { k: 'sahri', label: 'সাহরি শেষ হতে বাকি', day: n.day + 1, min: T(n.day + 1).sahri, roza: n.day - FIRST + 2 };
  }

  const digits = s => s.split('').map(c => c === ':' ? '<i>:</i>' : `<b>${bn(c)}</b>`).join('');

  /* ---------- আজানের তালিকা ---------- */
  const WAQT = [['fajr', 'ফজর'], ['sunrise', 'সূর্যোদয়'], ['zuhr', 'জোহর'], ['asr', 'আসর'], ['maghrib', 'মাগরিব'], ['isha', 'এশা']];
  const wName = (k, day) => k === 'zuhr' && dt(day).getUTCDay() === 5 ? 'জুমা' : WAQT.find(w => w[0] === k)[1];
  function waqtNow(n) {
    const m = n.sec / 60, t = T(n.day);
    let cur = null, next = null;
    for (const [k] of WAQT) {
      if (m >= t[k]) cur = k;
      else if (!next && k !== 'sunrise') next = { k, day: n.day, left: Math.ceil(t[k] - m) };
    }
    if (!next) next = { k: 'fajr', day: n.day + 1, left: Math.ceil(T(n.day + 1).fajr + 1440 - m) };
    if (cur === null) cur = 'isha';
    if (cur === 'sunrise') cur = null;
    return { cur, next };
  }
  function drawAzan(n) {
    const t = T(n.day), w = waqtNow(n);
    $('#azanSub').textContent = `${jn()} জেলা, ${week(n.day)}, ${dateBn(n.day)}`;
    $('#azan').innerHTML = WAQT.map(([k]) => {
      const isNext = w.next.k === k && w.next.day === n.day;
      const cls = k === 'sunrise' ? 'sr' : w.cur === k ? 'cur' : isNext ? 'next' : '';
      const tag = k !== 'sunrise' && w.cur === k ? 'এখন চলছে' : isNext ? span(w.next.left) + ' পর' : '';
      return `<li class="${cls}"><span class="wn">${wName(k, n.day)}</span><span class="wt">${tag}</span><time>${part(t[k])} ${clock(t[k])}</time></li>`;
    }).join('');
    $('#azanNote').textContent = 'এটি ওয়াক্ত শুরুর সময়। মসজিদভেদে আজান ও জামাত কিছু পরে হতে পারে। ' +
      (t.official ? 'ফজর ও মাগরিব ইসলামিক ফাউন্ডেশনের তালিকা থেকে, বাকিগুলো হিসাব করা।' : 'সময়গুলো সূর্যের অবস্থান থেকে হিসাব করা।');
  }

  /* ---------- তিন দশক ---------- */
  let pickedDoshok = null;
  function drawTri(ph) {
    const now = ph.roza || 0, cur = now ? doshokOf(now) : null, show = pickedDoshok || (cur ? cur.id : 'rahmat');
    $('#tri').innerHTML = DOSHOK.map(d => {
      let dots = '';
      for (let r = d.from; r <= d.to; r++) dots += `<i class="${ph.k === 'eid' || ph.k === 'post' || r < now ? 'done' : r === now ? 'on' : ''}"></i>`;
      return `<button type="button" class="tri-b ${d.id}" data-d="${d.id}" aria-pressed="${show === d.id}"><b>${d.name}</b><small>${d.mean}</small><span class="dots">${dots}</span></button>`;
    }).join('');
    $$('.tri-dua').forEach(e => { e.hidden = e.dataset.doshok !== show; });
  }

  /* ---------- উপরের দৃশ্য ---------- */
  function drawTwo(ph, n) {
    let L, R, cap;
    if (ph.k === 'eid' || ph.k === 'post') {
      const t = T(n.day);
      L = ['ফজর', t.fajr]; R = ['মাগরিব', t.maghrib]; cap = 'আজ';
    } else {
      const day = ph.k === 'pre' ? FIRST : FIRST + ph.roza - 1, t = T(day);
      L = ['সাহরির শেষ', t.sahri]; R = ['ইফতার', t.maghrib];
      cap = ph.k === 'pre' ? `প্রথম রোজা<br>${dateBn(day)}` : day === n.day ? '' : 'আগামীকাল';
    }
    $('#two').innerHTML = `<div><span>${L[0]}</span><b>${clock(L[1])}</b></div>${cap ? `<em>${cap}</em>` : ''}<div><span>${R[0]}</span><b>${clock(R[1])}</b></div>`;
  }

  /* ---------- এখন যা করবেন ---------- */
  function drawDo(n, ph) {
    const m = n.sec / 60, t = T(n.day);
    let h, x, d = '';
    if (ph.k === 'eid') [h, x, d] = ['ঈদ মোবারক', 'ঈদের নামাজের আগে ফিতরা দিন। পথে যেতে যেতে তাকবির পড়ুন।', 'takbir-tashrik'];
    else if (ph.k === 'post') [h, x] = ['রমজানের পরেও চলুক', 'পাঁচ ওয়াক্ত নামাজের সময় প্রতিদিন এখানেই পাবেন। শাওয়ালের ছয় রোজা রাখতে পারেন।'];
    else if (ph.k === 'pre') [h, x] = ph.day - n.day <= 1 ? ['চাঁদ দেখার দিন কাছে', 'সন্ধ্যায় চাঁদ দেখা গেলে সেই রাতেই তারাবি ও সাহরি।'] : ['রমজানের প্রস্তুতি নিন', 'ছোট সূরাগুলো ঝালিয়ে নিন, আগের কাজা রোজা থাকলে শেষ করুন। নিয়মিত ওষুধ খেলে ডাক্তারের সঙ্গে কথা বলুন।'];
    else if (ph.k === 'iftar') {
      if (m < t.fajr) [h, x, d] = ['সাহরির সময় শেষ', 'এখন আর খাওয়া যাবে না। মনে রোজার নিয়ত করুন, একটু পরেই ফজরের আজান।', 'niyot'];
      else if (m < t.sunrise) [h, x, d] = ['ফজরের নামাজ পড়ুন', 'দুই রাকাত সুন্নত, দুই রাকাত ফরজ। তারপর কিছুক্ষণ কুরআন পড়ুন।'];
      else if (m < t.asr) [h, x] = ['রোজা চলছে', 'সময়মতো নামাজ পড়ুন, কুরআন পড়ুন, মিথ্যা ও গিবত থেকে দূরে থাকুন। ভুলে কিছু খেয়ে ফেললে রোজা ভাঙে না।'];
      else [h, x, d] = ['ইফতারের আগে দোয়া করুন', 'সময় হলে দেরি না করে ইফতার শুরু করুন। খেজুর না থাকলে পানি দিয়ে।', 'iftar'];
    } else if (n.day >= FIRST && m >= t.maghrib && m < t.isha) [h, x, d] = ['ইফতার করে মাগরিব পড়ুন', 'ইফতারের পরের দোয়াটি পড়ুন।', 'iftar-por'];
    else if (m >= t.maghrib && m < t.isha) [h, x, d] = ['চাঁদ দেখা গেলে কাল রোজা', 'আজ রাতেই তারাবি শুরু। চাঁদ দেখার দোয়া পড়ুন।', 'chand'];
    else if (m >= t.isha) [h, x, d] = ph.roza > 20 && ph.roza % 2 ? ['আজ বিজোড় রাত', 'লাইলাতুল কদর হতে পারে। এশা ও তারাবির পর এই দোয়া বেশি করে পড়ুন।', 'kodor'] : ['এশা ও তারাবির সময়', 'এশার ফরজ ও সুন্নতের পর তারাবি, তারপর বিতর।', 'tarabi'];
    else [h, x, d] = ['তাহাজ্জুদ ও সাহরি', 'দুই রাকাত তাহাজ্জুদ পড়ে সাহরি খান। শেষ সময় ' + part(t.sahri) + ' ' + clock(t.sahri) + '।', 'niyot'];
    $('#doHead').textContent = h; $('#doText').textContent = x;
    const box = $('#doDua');
    if (box.dataset.d !== d) {
      box.dataset.d = d; box.replaceChildren();
      const src = d && document.getElementById('dua-' + d);
      if (src) [...src.children].forEach(c => { if (c.tagName !== 'SUMMARY' && !c.classList.contains('ref') && !c.classList.contains('note')) box.append(c.cloneNode(true)); });
    }
  }

  /* ---------- নফল ও নিষিদ্ধ সময় ---------- */
  function drawExtra(n) {
    const t = T(n.day), nx = T(n.day + 1), noon = t.zuhr - 6, night = nx.fajr + 1440 - t.maghrib;
    const r = (a, b) => `${part(a)} ${clock(a)} থেকে ${clock(b)}`;
    const rows = [['নিষিদ্ধ: সূর্যোদয়', r(t.sunrise, t.sunrise + 15), 1], ['ইশরাক', part(t.sunrise + 16) + ' ' + clock(t.sunrise + 16) + ' থেকে'], ['চাশত', r(t.sunrise + 120, noon - 1)], ['নিষিদ্ধ: ঠিক দুপুর', r(noon, t.zuhr), 1], ['নিষিদ্ধ: সূর্যাস্তের আগে', r(t.maghrib - 15, t.maghrib), 1], ['তাহাজ্জুদের সেরা সময়', part(t.maghrib + night * 2 / 3) + ' ' + clock(Math.round(t.maghrib + night * 2 / 3)) + ' থেকে']];
    $('#extra').innerHTML = rows.map(x => `<li class="${x[2] ? 'no' : ''}"><span class="wn">${x[0]}</span><time>${x[1]}</time></li>`).join('');
  }

  /* ---------- আজকের আমল ---------- */
  const AMAL = [['fajr', 'ফজর'], ['zuhr', 'জোহর'], ['asr', 'আসর'], ['maghrib', 'মাগরিব'], ['isha', 'এশা'], ['roza', 'রোজা', 1], ['tarabi', 'তারাবি', 1], ['quran', 'কুরআন পড়া'], ['jikir', 'জিকির ও তওবা'], ['dan', 'দান বা কারও উপকার']];
  const amalOf = day => { try { return JSON.parse(store.get('amal.' + day, '[]')); } catch (e) { return []; } };
  function drawAmal(n) {
    const ram = n.day >= FIRST && n.day <= LAST, list = AMAL.filter(a => ram || !a[2]), done = amalOf(n.day), c = list.filter(a => done.includes(a[0])).length;
    $('#amal').innerHTML = list.map(a => `<button type="button" role="checkbox" aria-checked="${done.includes(a[0])}" data-amal="${a[0]}">${a[0] === 'zuhr' ? wName('zuhr', n.day) : a[1]}</button>`).join('');
    $('#amalSum').textContent = c === list.length ? 'মাশাআল্লাহ, আজকের সব আমল হয়েছে।' : `${bn(list.length)}টির মধ্যে ${bn(c)}টি হয়েছে। করা হলে চাপ দিন।`;
  }
  function flipAmal(k) {
    const n = nowBD(), s = amalOf(n.day), i = s.indexOf(k);
    i < 0 ? s.push(k) : s.splice(i, 1);
    store.set('amal.' + n.day, JSON.stringify(s)); drawAmal(n);
    const b = $(`[data-amal=${k}]`); if (b) b.focus();
  }

  /* ---------- গুরুত্বপূর্ণ দিন ---------- */
  function drawDates(n) {
    let bida = LAST; while (dt(bida).getUTCDay() !== 5) bida--;
    const L = [[FIRST - 1, 'চাঁদ দেখার সন্ধ্যা, প্রথম তারাবি'], [FIRST, 'প্রথম রোজা, রহমতের দশক শুরু'], [FIRST + 10, 'মাগফিরাতের দশক শুরু'], [FIRST + 19, 'সূর্যাস্তের আগে ইতিকাফ শুরু'], [FIRST + 20, 'নাজাতের দশক শুরু']];
    for (let r = 21; r <= 29; r += 2) L.push([FIRST + r - 2, `${bn(r)}তম রাত, লাইলাতুল কদর হতে পারে`, 1]);
    L.push([bida, 'জুমাতুল বিদা'], [LAST, 'শেষ রোজা, ঈদের চাঁদ দেখার সন্ধ্যা'], [EID, 'ঈদুল ফিতর']);
    L.sort((a, b) => a[0] - b[0]);
    $('#dates').innerHTML = L.map(x => `<li class="${x[0] < n.day ? 'gone' : x[0] === n.day ? 'on' : ''}"><time>${dateBn(x[0])}<small>${week(x[0])}${x[2] ? ' সন্ধ্যা থেকে' : ''}</small></time><span>${x[1]}</span></li>`).join('');
  }

  /* ---------- শেয়ার ---------- */
  let toastT = 0;
  function toast(s) { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2600); }
  async function share() {
    const n = nowBD(), day = n.day, t = T(day), r = day - FIRST + 1, ram = r >= 1 && r <= CFG.total;
    const text = `${jn()} জেলা, ${week(day)}, ${dateBn(day, true)}${ram ? `\n${ordinal(r)} রোজা\nসাহরির শেষ: ${clock(t.sahri)}\nইফতার: ${clock(t.maghrib)}` : ''}\n\nফজর ${clock(t.fajr)}\n${wName('zuhr', day)} ${clock(t.zuhr)}\nআসর ${clock(t.asr)}\nমাগরিব ${clock(t.maghrib)}\nএশা ${clock(t.isha)}\n\n${window.RMJNative ? 'https://play.google.com/store/apps/details?id=' + RMJNative.pkg() : location.origin + location.pathname}`;
    if (window.RMJNative) { RMJNative.share(text); return; }
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('সময়সূচি কপি হয়েছে, এখন যেখানে খুশি পেস্ট করুন'); } catch (e) { toast('এই ব্রাউজার থেকে শেয়ার করা যাচ্ছে না'); }
  }

  /* ---------- জাকাত ---------- */
  const num = s => { const v = parseFloat(String(s).replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/[^\d.]/g, '')); return isNaN(v) ? null : v; };
  const taka = v => bn(Math.round(v).toLocaleString('en-IN')) + ' টাকা';
  function zakat() {
    const h = num($('#zkHave').value), d = num($('#zkDebt').value) || 0, s = num($('#zkSilver').value), o = $('#zkOut');
    if (h === null || !s) { o.textContent = 'মোট সম্পদ ও রুপার দাম লিখলে এখানে হিসাব দেখাবে।'; o.className = ''; return; }
    const net = h - d, nis = s * 52.5; o.className = 'has';
    o.textContent = net >= nis ? `আপনার জাকাত ${taka(net * 0.025)}। (নিসাব ${taka(nis)}, আপনার হিসাবযোগ্য সম্পদ ${taka(net)})` : `আপনার সম্পদ নিসাবের কম, তাই জাকাত ফরজ নয়। (নিসাব ${taka(nis)})`;
  }

  let lastKey = '', lastMin = -1;
  function tick() {
    const n = nowBD(), ph = phase(n), min = Math.floor(n.sec / 60);
    const count = $('#nowCount');
    if (ph.min !== undefined) {
      let s = Math.max(0, (ph.day - n.day) * 86400 + ph.min * 60 - n.sec);
      const d = Math.floor(s / 86400); s -= d * 86400;
      count.innerHTML = (d ? `<span class="dd">${bn(d)} দিন</span>` : '') + `<span class="hms">${digits(two(Math.floor(s / 3600)) + ':' + two(Math.floor(s % 3600 / 60)) + ':' + two(s % 60))}</span>`;
    }
    const key = [n.day, ph.k, ph.roza, J()].join();
    if (key !== lastKey) {
      const newDay = lastKey && +lastKey.split(',')[0] !== n.day;
      lastKey = key; lastMin = -1;
      $('#nowLabel').textContent = ph.label || (ph.k === 'eid' ? 'ঈদ মোবারক' : 'আজকের নামাজের সময়');
      $('#nowDay').textContent = week(n.day) + ', ' + dateBn(n.day, true) + (ph.roza ? `। ${FIRST + ph.roza - 1 > n.day ? 'আগামীকাল ' : ''}${ordinal(ph.roza)} রোজা` : '');
      count.hidden = ph.min === undefined;
      drawTwo(ph, n); drawTri(ph); drawCalendar(n); drawExtra(n); drawAmal(n); drawDates(n);
      if (newDay) pickedDoshok = null;
    }
    if (min !== lastMin) { lastMin = min; drawAzan(n); drawDo(n, ph); applyTheme(); document.dispatchEvent(new Event('rmj:minute')); }
  }

  /* ---------- ক্যালেন্ডার ---------- */
  function drawCalendar(n) {
    $('#calSub').textContent = `${jn()} জেলা। ${bn(CFG.hijri)} হিজরি, সম্ভাব্য শুরু ${week(FIRST)}, ${dateBn(FIRST, true)}। সম্ভাব্য ঈদুল ফিতর ${dateBn(EID)}।`;
    const today = n.day - FIRST + 1;
    $('#calMoon').innerHTML = DOSHOK.map(d => {
      let cells = '';
      for (let r = d.from; r <= d.to; r++) {
        const day = FIRST + r - 1, t = T(day), wd = dt(day).getUTCDay(), kadr = r > 20 && r % 2;
        cells += `<button type="button" class="cell${r === today ? ' now' : ''}${r < today ? ' past' : ''}${wd === 5 ? ' fri' : ''}" data-day="${day}" aria-label="${ordinal(r)} রোজা, ${week(day)} ${dateBn(day)}, সাহরি ${clock(t.sahri)}, ইফতার ${clock(t.maghrib)}">
          ${kadr ? '<span class="star" aria-hidden="true">★</span>' : ''}${moon(moonAge(day - 0.25), 'mn')}<b>${bn(r)}</b><small>${WEEK_S[wd]} ${bn(dt(day).getUTCDate())}</small><span class="ts">${clock(t.sahri)}</span><span class="ti">${clock(t.maghrib)}</span></button>`;
      }
      return `<section class="band ${d.id}"><header><h2>${d.name}</h2><p>${dateBn(FIRST + d.from - 1)} থেকে ${dateBn(FIRST + d.to - 1)}</p></header><div class="grid">${cells}</div>${d.id === 'najat' ? '<p class="fine">★ রোজার আগের রাতটি বিজোড় রাত, লাইলাতুল কদর তালাশের রাত।</p>' : ''}</section>`;
    }).join('');
    $('#calList').innerHTML = DOSHOK.map(d => {
      let rows = '';
      for (let r = d.from; r <= d.to; r++) {
        const day = FIRST + r - 1, t = T(day);
        rows += `<tr class="${r === today ? 'now' : ''}"><th scope="row">${bn(r)}</th><td>${dateBn(day)}<small>${week(day)}</small></td><td class="ts">${clock(t.sahri)}</td><td>${clock(t.fajr)}</td><td class="ti">${clock(t.maghrib)}</td></tr>`;
      }
      return `<table class="${d.id}"><caption>${d.name}</caption><thead><tr><th scope="col">রোজা</th><th scope="col">তারিখ</th><th scope="col">সাহরির শেষ</th><th scope="col">ফজর আজান</th><th scope="col">ইফতার</th></tr></thead><tbody>${rows}</tbody></table>`;
    }).join('');
  }
  function openDay(day) {
    const t = T(day), r = day - FIRST + 1, d = doshokOf(r);
    $('#dayHead').textContent = `${ordinal(r)} রোজা`;
    const rows = [['সাহরির শেষ', t.sahri, 'ts'], ['ফজরের আজান', t.fajr], ['সূর্যোদয়', t.sunrise], [wName('zuhr', day), t.zuhr], ['আসর', t.asr], ['মাগরিব ও ইফতার', t.maghrib, 'ti'], ['এশা, তারপর তারাবি', t.isha]];
    $('#dayBody').innerHTML = `<div class="day-top">${moon(moonAge(day - 0.25), 'mn')}<p>${week(day)}, ${dateBn(day, true)}<br>${jn()} জেলা<br>${d.name}ের দশক</p></div><ol class="azan">${rows.map(x => `<li class="${x[2] || ''}"><span class="wn">${x[0]}</span><time>${part(x[1])} ${clock(x[1])}</time></li>`).join('')}</ol>`;
    $('#dlgDay').showModal();
  }

  /* ---------- আবহাওয়া ও থিম ---------- */
  const THEMES = {
    rod: ['রোদেলা দিন', 'clear', 0], megh: ['মেঘলা', 'cloud', 0], kuasha: ['কুয়াশা', 'fog', 0], brishti: ['বৃষ্টি', 'rain', 0], jhor: ['ঝড়', 'storm', 1],
    raat: ['জোছনা রাত', 'clear', 1], bhor: ['ভোর', 'clear', 0], godhuli: ['গোধূলি', 'clear', 0],
    dhankhet: ['ধানখেত', 'clear', 0], shapla: ['শাপলা', 'clear', 0], padma: ['পদ্মা', 'clear', 1], jamdani: ['জামদানি', 'clear', 0]
  };
  let mode = store.get('mode', 'auto');
  if (mode !== 'auto' && !THEMES[mode]) mode = 'auto';
  let wx = null;

  const group = c => c >= 95 ? 'storm' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : c >= 3 ? 'cloud' : 'clear';
  const wxText = c => c >= 95 ? 'বজ্রসহ বৃষ্টি' : c >= 80 && c <= 82 ? 'দমকা বৃষ্টি' : c >= 61 && c <= 67 ? 'বৃষ্টি' : c >= 51 && c <= 57 ? 'গুঁড়ি গুঁড়ি বৃষ্টি' : c === 45 || c === 48 ? 'কুয়াশা' : c === 3 ? 'মেঘলা' : c === 2 ? 'আংশিক মেঘলা' : c > 3 ? 'মেঘলা' : 'পরিষ্কার আকাশ';

  function autoTheme(m, t) {
    const g = wx ? group(wx.code) : 'clear';
    const part = m < t.fajr || m >= t.maghrib + 40 ? 'raat' : m < t.sunrise + 35 ? 'bhor' : m >= t.maghrib - 45 ? 'godhuli' : 'day';
    let th = part === 'day' ? 'rod' : part;
    if (g === 'storm') th = 'jhor';
    else if (part !== 'raat' && g !== 'clear') th = { cloud: 'megh', fog: 'kuasha', rain: 'brishti' }[g];
    return [th, g];
  }
  function applyTheme() {
    const n = nowBD(), m = n.sec / 60, t = T(n.day);
    const [th, g] = mode === 'auto' ? autoTheme(m, t) : [mode, THEMES[mode][1]];
    if (root.dataset.rong !== th) root.dataset.rong = th;
    if (root.dataset.wx !== g) root.dataset.wx = g;
    store.set('lastTheme', th);
    const meta = $('meta[name=theme-color]'), sky = getComputedStyle(root).getPropertyValue('--sky-a').trim();
    if (sky) meta.content = sky;

    // সূর্য বা চাঁদ নিজের পথে কোথায়
    const isDay = m >= t.sunrise && m < t.maghrib;
    const night = THEMES[th][2] === 1 || (th === 'godhuli' && m >= t.maghrib) || (th === 'bhor' && m < t.sunrise);
    let f = isDay ? (m - t.sunrise) / (t.maghrib - t.sunrise) : ((m < t.sunrise ? m + 1440 : m) - t.maghrib) / (1440 - t.maghrib + t.sunrise);
    if (night === isDay) f = 0.8;
    f = Math.max(0.03, Math.min(0.97, f));
    const orb = $('#orb');
    orb.style.left = (7 + 86 * f) + '%';
    orb.style.top = (18.5 - 6 * Math.sin(Math.PI * f)) + '%';
    const kind = night ? 'moon' : 'sun';
    const age = moonAge(n.day + m / 1440);
    const tag = kind + Math.round(age * 4);
    if (orb.dataset.k !== tag) { orb.dataset.k = tag; orb.className = 'orb ' + kind; orb.innerHTML = night ? moon(age, 'mn') : ''; }

    const line = $('#nowWx');
    line.textContent = wx ? `${jn()}: ${wxText(wx.code)}, ${bn(wx.temp)}° সেলসিয়াস` + (Date.now() - wx.at > 54e5 ? ' (আগের তথ্য)' : '') : jn() + ' জেলা';
    rain.set(g === 'rain' || g === 'storm');
  }

  async function getJson(url) {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(k); }
  }
  async function loadWx() {
    const id = J();
    try { const s = JSON.parse(store.get('wx.' + id, 'null')); wx = s && Date.now() - s.at < 216e5 ? s : null; } catch (e) { wx = null; }
    applyTheme();
    if (wx && Date.now() - wx.at < 15 * 6e4) return;
    let got = null;
    if (!window.RMJNative) try { const r = await getJson('api/weather.php?jela=' + id); if (r.ok) got = { temp: r.temp, code: r.code }; } catch (e) {}
    if (!got) try { // সার্ভার না পারলে ফোন থেকে সরাসরি
      const d = Somoy.districts[id], r = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&current=temperature_2m,weather_code&timezone=Asia%2FDhaka`);
      got = { temp: Math.round(r.current.temperature_2m), code: r.current.weather_code };
    } catch (e) {}
    if (!got) return;
    got.at = Date.now();
    store.set('wx.' + id, JSON.stringify(got));
    if (id === J()) { wx = got; applyTheme(); }
  }

  /* ---------- বৃষ্টি ---------- */
  const rain = (() => {
    const cv = $('#rain'), cx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
    let on = false, raf = 0, drops = [];
    function size() {
      const r = cv.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return;
      cv.width = r.width * q; cv.height = r.height * q; cx.setTransform(q, 0, 0, q, 0, 0);
      drops = Array.from({ length: Math.round(r.width / 5) }, () => ({ x: Math.random() * r.width * 1.2, y: Math.random() * r.height, l: 9 + Math.random() * 16, v: 7 + Math.random() * 6 }));
      cv._w = r.width; cv._h = r.height;
    }
    function draw() {
      cx.clearRect(0, 0, cv._w, cv._h);
      cx.strokeStyle = 'rgba(235,246,250,.5)'; cx.lineWidth = 1; cx.beginPath();
      for (const d of drops) {
        cx.moveTo(d.x, d.y); cx.lineTo(d.x - d.l * 0.22, d.y + d.l);
        if (!still.matches) { d.y += d.v; d.x -= d.v * 0.22; if (d.y > cv._h) { d.y = -20; d.x = Math.random() * cv._w * 1.2; } }
      }
      cx.stroke();
      raf = on && !still.matches && !document.hidden && !$('#v-aj').hidden ? requestAnimationFrame(draw) : 0;
    }
    function kick() { if (on && !raf && !$('#v-aj').hidden) { if (!cv._w) size(); if (cv._w) draw(); } }
    addEventListener('resize', () => { if (on) { size(); kick(); } });
    document.addEventListener('visibilitychange', kick);
    return { set(v) { if (v === on) { kick(); return; } on = v; cv.style.display = v ? 'block' : 'none'; if (v) { size(); kick(); } }, kick };
  })();

  /* ---------- জেলা বাছাই ---------- */
  function drawJela(q = '') {
    q = q.trim();
    const html = Somoy.divisions.map(d => {
      const ids = d.ids.filter(i => !q || Somoy.districts[i].n.includes(q) || i.startsWith(q.toLowerCase()));
      return ids.length ? `<h3>${d.n} বিভাগ</h3><div class="jl">${ids.map(i => `<button type="button" data-j="${i}" aria-pressed="${i === jela}">${Somoy.districts[i].n}</button>`).join('')}</div>` : '';
    }).join('');
    $('#jelaList').innerHTML = html || `<p class="empty">“${esc(q)}” নামে জেলা পাওয়া যায়নি। বানান মিলিয়ে দেখুন।</p>`;
  }
  function setJela(id) {
    jela = id; store.set('jela', id);
    $('#jelaName').textContent = jn();
    lastKey = ''; wx = null; tick(); loadWx();
    document.dispatchEvent(new Event('rmj:jela'));
  }

  /* ---------- থিম বাছাই ---------- */
  function drawModes() {
    const b = k => `<button type="button" class="sw" data-m="${k}" data-rong="${k}" aria-pressed="${mode === k}"><i></i>${THEMES[k][0]}</button>`;
    $('#modeList').innerHTML = `<button type="button" class="auto" data-m="auto" aria-pressed="${mode === 'auto'}"><b>আবহাওয়া অনুযায়ী</b><small>${jn()} জেলার আবহাওয়া ও দিনের সময় দেখে নিজে বদলাবে</small></button>
      <h3>আবহাওয়ার থিম</h3><div class="sws">${['rod', 'megh', 'kuasha', 'brishti', 'jhor', 'raat', 'bhor', 'godhuli'].map(b).join('')}</div>
      <h3>রঙের থিম</h3><div class="sws">${['dhankhet', 'shapla', 'padma', 'jamdani'].map(b).join('')}</div>`;
    const sz = store.get('size', '1');
    $$('#sizeSeg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.size === sz));
  }

  /* ---------- পাতা বদল ---------- */
  const VIEWS = $$('.view').map(v => v.dataset.view);
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    const el = h && !VIEWS.includes(h) ? document.getElementById(h) : null;
    const view = VIEWS.includes(h) ? h : el && el.closest('.view') ? el.closest('.view').dataset.view : 'aj';
    $$('.view').forEach(v => { v.hidden = v.dataset.view !== view; });
    $$('.tabs a').forEach(a => a.dataset.tab === ({ surah: 'dua', guide: 'aj' }[view] || view) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.body.dataset.view = view;
    document.dispatchEvent(new CustomEvent('rmj:view', { detail: view }));
    if (el && el.closest('.view')) { if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView(); } else scrollTo(0, 0);
    if (view === 'aj') rain.kick();
  }

  /* ---------- চাপের কাজ ---------- */
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (ev.target.tagName === 'DIALOG') { ev.target.close(); return; }
    if (!b) return;
    if ('close' in b.dataset) b.closest('dialog').close();
    else if (b.id === 'openJela') { $('#jelaFind').value = ''; drawJela(); $('#dlgJela').showModal(); }
    else if (b.id === 'openMode') { drawModes(); $('#dlgMode').showModal(); }
    else if (b.dataset.j) { setJela(b.dataset.j); $('#dlgJela').close(); }
    else if (b.dataset.m) { mode = b.dataset.m; store.set('mode', mode); applyTheme(); drawModes(); }
    else if (b.dataset.size) { store.set('size', b.dataset.size); root.style.setProperty('--fs', b.dataset.size); drawModes(); }
    else if (b.dataset.amal) flipAmal(b.dataset.amal);
    else if (b.id === 'share') share();
    else if (b.dataset.day) openDay(+b.dataset.day);
    else if (b.dataset.d) { pickedDoshok = b.dataset.d; drawTri(phase(nowBD())); $(`.tri-b[data-d=${pickedDoshok}]`).focus(); }
    else if (b.dataset.cal) {
      const list = b.dataset.cal === 'list';
      $('#calMoon').hidden = list; $('#calKey').hidden = list; $('#calList').hidden = !list;
      $$('[data-cal]').forEach(x => x.setAttribute('aria-pressed', x === b)); store.set('cal', b.dataset.cal);
    }
  });
  $('#jelaFind').addEventListener('input', e => drawJela(e.target.value));
  $('#duaFind').addEventListener('input', e => {
    const q = e.target.value.trim(); let any = false;
    $$('.dua-cat').forEach(c => {
      let hit = false;
      $$('.dua', c).forEach(d => { const ok = !q || d.textContent.includes(q); d.hidden = !ok; hit = hit || ok; });
      c.hidden = !hit; any = any || hit;
    });
    $('#duaEmpty').hidden = any;
  });
  $('#zk').addEventListener('input', zakat);
  $('#zk').addEventListener('submit', e => { e.preventDefault(); zakat(); });
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); loadWx(); } });
  addEventListener('online', loadWx);

  /* কিবলা পাতার জন্য (kibla.js) */
  window.RMJ = { first: FIRST, total: CFG.total, chosen: () => !!jela, toast, store, bn, J, jn, clock, part, now: () => Date.now() + shift, bdDay: () => nowBD().day };

  /* ---------- শুরু ---------- */
  root.style.setProperty('--fs', store.get('size', '1'));
  if (jela) $('#jelaName').textContent = jn();
  route(); tick(); loadWx();
  setInterval(tick, 1000); setInterval(loadWx, 18e5);
  if (store.get('cal', '') === 'list') $('[data-cal=list]').click();
  if (!jela) { drawJela(); $('#dlgJela').showModal(); }
  if (!window.RMJNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js?v=' + CFG.v).catch(() => {});
})();
