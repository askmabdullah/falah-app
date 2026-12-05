/* Falah · local persistence. Everything lives in one localStorage key, wrapped in try/catch.
   If storage is blocked (private mode), the app keeps working in memory for the session. */
(function (F) {
  'use strict';
  var KEY = 'falah.v1';
  var VERSION = 1;
  var HOME_SECTIONS = ['light', 'quests', 'qaza', 'nextGlance', 'week'];
  var mem = null;          // in-memory copy (source of truth while running)
  var storageOk = true;

  /* Sample masajid from the design. Editable; none is "mine" until the user picks one. */
  function sampleMasajid() {
    return [
      { id: 'noor', sample: true, name: 'Masjid Noor', ur: 'مسجد نور', area: 'Block R1, Johar Town', dist: '450 m', w: 6, mode: 'walk',
        times: ['05:45', '13:15', '15:45', '17:06', '20:00'], jumuah: '13:30', phone: '0300 1234567', x: 34, y: 32,
        fac: ['Women’s area', 'Wudu', 'Parking', 'Wheelchair'] },
      { id: 'falah', sample: true, name: 'Jamia Masjid Al-Falah', ur: 'جامع مسجد الفلاح', area: 'Block G1, Johar Town', dist: '1.2 km', w: 15, mode: 'walk',
        times: ['05:50', '13:30', '16:00', '17:06', '20:15'], jumuah: '13:45', phone: '0301 2345678', x: 63, y: 25, fac: ['Wudu', 'Parking'] },
      { id: 'bilal', sample: true, name: 'Masjid Bilal', ur: 'مسجد بلال', area: 'Block J2, Johar Town', dist: '1.8 km', w: 22, mode: 'walk',
        times: ['05:40', '13:20', '15:50', '17:05', '19:45'], jumuah: '13:30', phone: '0302 3456789', x: 19, y: 72, fac: ['Women’s area', 'Wudu'] },
      { id: 'markazi', sample: true, name: 'Markazi Jamia Masjid Johar Town', ur: 'مرکزی جامع مسجد جوہر ٹاؤن', area: 'Main Boulevard, Johar Town', dist: '2.4 km', w: 8, mode: 'drive',
        times: ['05:45', '13:30', '16:00', '17:07', '20:00'], jumuah: '13:30', phone: '0303 4567890', x: 86, y: 62,
        fac: ['Women’s area', 'Wudu', 'Parking', 'Wheelchair'] }
    ];
  }

  function defaults() {
    var dark = false;
    try { dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) {}
    return {
      v: VERSION,
      startTs: Date.now(),             // tracking starts here: prayers that ended before it are "before you joined"
      settings: {
        lang: 'en', dark: dark, name: '',
        method: 'Karachi', madhab: 'Hanafi', fiqh: 'Hanafi', hijriAdj: 0,
        loc: { key: 'lahore', name: 'Lahore', lat: 31.5204, lng: 74.3587, src: 'city' },
        locNoteDismissed: false,
        myMasjid: null,
        country: 'PK',
        combined: false,                 // Ja'fari: show Zuhr+Asr / Maghrib+Isha as joinable
        onboarded: false,                // false = js/onboard.js owns the screen
        /* optional home sections: order + which are hidden. A new user starts with
           a calm home (header + now card + prayer times) and adds what they want. */
        home: { order: HOME_SECTIONS.slice(), hidden: HOME_SECTIONS.slice() }
      },
      /* every onboarding answer, changeable later in Settings → Profile */
      profile: { name: '', gender: '', birthYear: 0, madhab: 'Hanafi', habit: '', hardest: '', goals: [], country: 'PK' },
      onboard: { step: 'splash', mode: 'signup', data: {} },   // resume point while setting up
      auth: null,                                              // demo session from js/auth.js
      authPending: null,                                       // demo code in flight
      masajid: sampleMasajid(),
      marks: {},          // { 'YYYY-MM-DD': { fajr: {s, at, where, masjid, late, sunnah, kh, note} } }
      read: {},           // { 'YYYY-MM-DD': true }  daily light read
      saved: [],          // saved daily-light ids
      pauses: [],         // [{reason:'haiz'|'travel'|'illness', from:'YYYY-MM-DD', to:null|'YYYY-MM-DD'}]
      qazaPlan: null,     // { total:[5], left:[5], setAt }
      qazaSet: {},        // { 'YYYY-MM-DD': [bool x5] } today's set from the old-qaza plan
      best: 0,
      manzilSeen: []
    };
  }

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    Object.keys(over).forEach(function (k) {
      var b = base[k], o = over[k];
      if (b && o && typeof b === 'object' && typeof o === 'object' && !Array.isArray(b) && !Array.isArray(o)) base[k] = merge(b, o);
      else if (o !== undefined) base[k] = o;
    });
    return base;
  }

  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { storageOk = false; }
    var d = defaults();
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        d = merge(d, parsed);
        /* someone who was already using Falah 1.0 never saw onboarding: don't send them there */
        if (parsed.settings && parsed.settings.onboarded === undefined) d.settings.onboarded = true;
      } catch (e) { /* corrupt: keep defaults */ }
    }
    mem = d;
    /* keep the home-section list honest if an older backup is missing one */
    var hs = mem.settings.home || (mem.settings.home = { order: HOME_SECTIONS.slice(), hidden: [] });
    if (!Array.isArray(hs.order)) hs.order = HOME_SECTIONS.slice();
    if (!Array.isArray(hs.hidden)) hs.hidden = [];
    HOME_SECTIONS.forEach(function (k) { if (hs.order.indexOf(k) < 0) hs.order.push(k); });
    hs.order = hs.order.filter(function (k) { return HOME_SECTIONS.indexOf(k) >= 0; });
    if (!raw) save();
    return mem;
  }

  function save() {
    if (!mem) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(mem)); storageOk = true; } catch (e) { storageOk = false; }
  }

  function validImport(o) {
    return o && typeof o === 'object' && o.v === VERSION && o.settings && typeof o.marks === 'object';
  }

  F.Store = {
    KEY: KEY,
    HOME_SECTIONS: HOME_SECTIONS,
    load: load,
    save: save,
    get data() { return mem; },
    get ok() { return storageOk; },
    defaults: defaults,
    sampleMasajid: sampleMasajid,
    reset: function () { try { window.localStorage.removeItem(KEY); } catch (e) {} mem = null; return load(); },
    exportJSON: function () { return JSON.stringify(mem, null, 2); },
    importJSON: function (text) {
      var o = JSON.parse(text);
      if (!validImport(o)) throw new Error('Not a Falah backup');
      mem = merge(defaults(), o);
      save();
      return mem;
    }
  };
})(window.Falah = window.Falah || {});
