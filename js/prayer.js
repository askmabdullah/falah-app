/* Falah · prayer-time engine on top of adhan.js (vendored, v4.4.3).
   A "prayer day" runs from its Fajr to the next day's Fajr, so Isha after midnight still belongs to it. */
(function (F) {
  'use strict';
  var A = window.adhan;

  var METHODS = [
    ['Karachi', 'University of Islamic Sciences, Karachi'],
    ['MuslimWorldLeague', 'Muslim World League'],
    ['Egyptian', 'Egyptian General Authority'],
    ['UmmAlQura', 'Umm al-Qura, Makkah'],
    ['Dubai', 'Dubai'],
    ['Qatar', 'Qatar'],
    ['Kuwait', 'Kuwait'],
    ['MoonsightingCommittee', 'Moonsighting Committee'],
    ['Singapore', 'Singapore'],
    ['Turkey', 'Diyanet, Turkey'],
    ['Tehran', 'Tehran'],
    ['NorthAmerica', 'ISNA, North America']
  ];

  var CITIES = [
    { key: 'lahore', name: 'Lahore', ur: 'لاہور', lat: 31.5204, lng: 74.3587 },
    { key: 'karachi', name: 'Karachi', ur: 'کراچی', lat: 24.8607, lng: 67.0011 },
    { key: 'islamabad', name: 'Islamabad', ur: 'اسلام آباد', lat: 33.6844, lng: 73.0479 },
    { key: 'rawalpindi', name: 'Rawalpindi', ur: 'راولپنڈی', lat: 33.5651, lng: 73.0169 },
    { key: 'faisalabad', name: 'Faisalabad', ur: 'فیصل آباد', lat: 31.4504, lng: 73.1350 },
    { key: 'multan', name: 'Multan', ur: 'ملتان', lat: 30.1575, lng: 71.5249 },
    { key: 'peshawar', name: 'Peshawar', ur: 'پشاور', lat: 34.0151, lng: 71.5249 },
    { key: 'quetta', name: 'Quetta', ur: 'کوئٹہ', lat: 30.1798, lng: 66.9750 }
  ];

  var KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var cache = {}, sig = '';

  function settings() { return F.Store.data.settings; }
  function signature() { var s = settings(); return [s.loc.lat, s.loc.lng, s.method, s.madhab, s.fiqh || ''].join('|'); }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateOf(key) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0); }
  function addDays(key, n) { var d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); }

  function params() {
    var s = settings();
    var fn = A.CalculationMethod[s.method] || A.CalculationMethod.Karachi;
    var p = fn();
    p.madhab = s.madhab === 'Shafi' ? A.Madhab.Shafi : A.Madhab.Hanafi;
    return p;
  }

  /* raw adhan times for a calendar date key */
  function raw(key) {
    var sg = signature();
    if (sg !== sig) { cache = {}; sig = sg; }
    if (cache[key]) return cache[key];
    var s = settings();
    var pt = new A.PrayerTimes(new A.Coordinates(s.loc.lat, s.loc.lng), dateOf(key), params());
    var r = { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
    cache[key] = r;
    return r;
  }

  /* five windows for a prayer day: start = azan time, end = next boundary */
  function windows(key) {
    var t = raw(key), nf = raw(addDays(key, 1)).fajr;
    return [
      { i: 0, k: 'fajr', start: t.fajr, end: t.sunrise },
      { i: 1, k: 'dhuhr', start: t.dhuhr, end: t.asr },
      { i: 2, k: 'asr', start: t.asr, end: t.maghrib },
      { i: 3, k: 'maghrib', start: t.maghrib, end: t.isha },
      { i: 4, k: 'isha', start: t.isha, end: nf }
    ];
  }

  /* which prayer day "now" belongs to */
  function prayerDay(now) {
    var k = keyOf(now);
    if (now < raw(k).fajr) k = addDays(k, -1);
    return k;
  }

  /* Hijri date via Intl (Umm al-Qura), with a user day-adjustment for local moon sighting */
  var HM = {
    en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhu al-Qa’dah', 'Dhu al-Hijjah'],
    short: ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhul Qa’dah', 'Dhul Hijjah'],
    ur: ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الآخر', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ']
  };
  var hfmt = null;
  function hijri(key) {
    var d = dateOf(key);
    d.setDate(d.getDate() + (settings().hijriAdj || 0));
    try {
      if (!hfmt) hfmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
      var parts = hfmt.formatToParts(d), o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var y = parseInt(String(o.year || o.relatedYear || '').replace(/\D/g, ''), 10);
      return { d: parseInt(o.day, 10), m: parseInt(o.month, 10), y: y };
    } catch (e) { return null; }
  }
  /* all calendar keys in the Hijri month that contains key */
  function hijriMonthKeys(key) {
    var h = hijri(key); if (!h) return null;
    var first = addDays(key, -(h.d - 1)), out = [], k = first;
    for (var n = 0; n < 31; n++) {
      var hh = hijri(k);
      if (!hh || hh.m !== h.m) break;
      out.push(k); k = addDays(k, 1);
    }
    return { m: h.m, y: h.y, keys: out };
  }

  /* bearing from location to the Kaaba, degrees from true north */
  function qibla() {
    var s = settings();
    try { return A.Qibla(new A.Coordinates(s.loc.lat, s.loc.lng)); } catch (e) { return null; }
  }

  function nearestCity(lat, lng) {
    var best = null, bd = 1e9;
    CITIES.forEach(function (c) {
      var dl = (c.lat - lat) * 111, dg = (c.lng - lng) * 111 * Math.cos(lat * Math.PI / 180), d = Math.sqrt(dl * dl + dg * dg);
      if (d < bd) { bd = d; best = c; }
    });
    return bd < 60 ? best : null;
  }

  F.Prayer = {
    METHODS: METHODS, CITIES: CITIES, KEYS: KEYS, HM: HM,
    keyOf: keyOf, dateOf: dateOf, addDays: addDays,
    raw: raw, windows: windows, prayerDay: prayerDay,
    hijri: hijri, hijriMonthKeys: hijriMonthKeys, qibla: qibla, nearestCity: nearestCity,
    signature: signature
  };
})(window.Falah = window.Falah || {});
