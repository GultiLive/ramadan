/* নামাজ, সাহরি ও ইফতারের সময়
   - রমজান ২০২৭-এর সাহরি, ফজর ও ইফতার: ইসলামিক ফাউন্ডেশনের তালিকা (data/jela.json)
   - বাকি সব দিন ও ওয়াক্ত: সূর্যের অবস্থান থেকে হিসাব। ফজর ও এশা ১৮°, আসর হানাফি।
     প্রতিটি জেলার পূর্ব ও পশ্চিম প্রান্ত ধরে, ফাউন্ডেশনের নিয়মেই: সাহরিতে সেকেন্ড বাদ, আজান ও ইফতারে পূর্ণ মিনিট। */
const Somoy = (() => {
  const R = Math.PI / 180;
  const DATA = JSON.parse(document.getElementById('jela-data').textContent);
  const toDay = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const START = toDay(DATA.start);

  function sun(jd) {
    const d = jd - 2451545;
    const g = (357.529 + 0.98560028 * d) * R, q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R;
    const e = (23.439 - 0.00000036 * d) * R;
    let ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15;
    let eq = (((q / 15 - ra) % 24) + 24) % 24;
    if (eq > 12) eq -= 24;
    return { dec: Math.asin(Math.sin(e) * Math.sin(L)), eq };
  }

  // day: ১৯৭০ থেকে দিনের সংখ্যা। ফল: বাংলাদেশ সময়ে মধ্যরাত থেকে মিনিট
  function at(day, lat, lon, sign, angleOf) {
    const jd = day + 2440587.5;
    let h = 18 - lon / 15 + sign * 6;
    for (let i = 0; i < 3; i++) {
      const { dec, eq } = sun(jd + (h - 6) / 24);
      const noon = 18 - lon / 15 - eq;
      if (!sign) { h = noon; continue; }
      const a = angleOf(dec, lat * R);
      const c = (Math.sin(a) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec));
      h = noon + sign * Math.acos(Math.max(-1, Math.min(1, c))) / R / 15;
    }
    return h * 60;
  }
  const fixed = deg => () => -deg * R;
  const asrAngle = (dec, la) => Math.atan(1 / (2 + Math.tan(Math.abs(la - dec))));

  const memo = new Map();
  function times(id, day) {
    const key = id + day;
    if (memo.has(key)) return memo.get(key);
    const d = DATA.districts[id], n = day - START;
    const official = n >= 0 && n < d.S.length;
    const east = d.pS[1], west = d.pI[1];
    const t = {
      sahri: official ? d.S[n] : Math.floor(at(day, d.pS[0], d.lon, -1, fixed(18)) + east),
      fajr: official ? d.F[n] : Math.ceil(at(day, d.pF[0], d.lon, -1, fixed(18)) + d.pF[1]),
      sunrise: Math.floor(at(day, d.lat, d.lon, -1, fixed(0.8333)) + east),
      zuhr: Math.ceil(at(day, d.lat, d.lon, 0) + west),
      asr: Math.ceil(at(day, d.lat, d.lon, 1, asrAngle) + west),
      maghrib: official ? d.I[n] : Math.ceil(at(day, d.pI[0], d.lon, 1, fixed(0.8333)) + west),
      isha: Math.ceil(at(day, d.lat, d.lon, 1, fixed(18)) + west),
      official
    };
    if (memo.size > 400) memo.clear();
    memo.set(key, t);
    return t;
  }
  /* সূর্য এখন আকাশের কোথায়: az উত্তর থেকে ডানে ঘুরে ডিগ্রি, alt দিগন্ত থেকে কত উঁচুতে */
  function sunAt(ms, lat, lon) {
    const jd = ms / 864e5 + 2440587.5, { dec, eq } = sun(jd), ut = (ms / 36e5) % 24;
    const H = (ut + lon / 15 + eq - 12) * 15 * R, la = lat * R;
    const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / R + 180;
    return { alt: alt / R, az: (az + 360) % 360 };
  }
  /* কাবার দিক (সবচেয়ে ছোট পথ ধরে) ও দূরত্ব */
  function kibla(lat, lon) {
    const kl = 21.4225 * R, dl = (39.8262 - lon) * R, la = lat * R;
    const b = Math.atan2(Math.sin(dl), Math.cos(la) * Math.tan(kl) - Math.sin(la) * Math.cos(dl)) / R;
    const h = Math.sin((kl - la) / 2) ** 2 + Math.cos(la) * Math.cos(kl) * Math.sin(dl / 2) ** 2;
    return { deg: (b + 360) % 360, km: 2 * 6371 * Math.asin(Math.sqrt(h)) };
  }
  return { times, sunAt, kibla, toDay, districts: DATA.districts, divisions: DATA.divisions };
})();
