/* Falah · first-run journey. One question per screen, nothing else on screen.
   This module owns #app until settings.onboarded is true. It writes the answers
   into settings + profile, and the flow is resumable: the current step name and
   the answers so far live in the store, so closing the app mid-setup reopens on
   the same screen.

   It borrows nothing from js/app.js except F.rerender() (set by app.js) and the
   existing masjid sheet, which it can ask app.js to open at the end. */
(function (F) {
  'use strict';

  /* ================= words ================= */
  function DB() { return F.Store.data; }
  function set() { return DB().settings; }
  function lang() { return set().lang; }
  function L(en, ro, ur) { var l = lang(); return l === 'ur' ? (ur || en) : l === 'ro' ? (ro || en) : en; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function svg(p, s) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    back: '<path d="m15 6-6 6 6 6"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.6-5A8.4 8.4 0 1 1 21 11.5z"/><path d="M8.5 12.2c.7 1.6 1.9 2.7 3.5 3.3"/>',
    plane: '<path d="M21.5 3.5 2.8 11.2l6 2.2 2.2 6z"/><path d="M21.5 3.5 10.4 14.6"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    dome: '<path d="M5 21v-8a7 6 0 0 1 14 0v8"/><path d="M12 3.5V7"/><path d="M3 21h18"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    man: '<circle cx="12" cy="7" r="3.4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/>',
    woman: '<circle cx="12" cy="6.6" r="3.2"/><path d="M8.6 21l1.2-6.6h4.4L15.4 21"/><path d="M9.8 14.4 7.6 21M14.2 14.4 16.4 21"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6A5 5 0 0 1 21 20"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4.5V9H8"/><path d="M12 8v4.5l3 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    book: '<path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    fajr: '<path d="M3 17h18"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 8v2M5.6 10.6 7 12M18.4 10.6 17 12"/><path d="M6 20.5h12"/>',
    dhuhr: '<circle cx="12" cy="9" r="4"/><path d="M12 2v1.5M12 14.5V16M5 9H3.5M20.5 9H19M7 4l1 1M17 4l-1 1M7 14l1-1M17 14l-1-1"/><path d="M3 20h18"/>',
    asr: '<circle cx="15" cy="12.5" r="3.5"/><path d="M3 20h18"/><path d="M15 5.5V7M21.5 12.5H20M19.8 7.7l-1 1M10.2 7.7l1 1"/>',
    maghrib: '<path d="M3 16h18"/><path d="M7.5 16a4.5 4.5 0 0 1 9 0"/><path d="M6 19.5h12"/><path d="M12 7.5V9M6.5 10.5l1 1M17.5 10.5l-1 1"/>',
    isha: '<path d="M15.5 4a7.5 7.5 0 1 0 5 12.4A6.2 6.2 0 0 1 15.5 4z"/><path d="M6 4.5l.6 1.4L8 6.5l-1.4.6L6 8.5l-.6-1.4L4 6.5l1.4-.6z"/>'
  };
  function icon(k, s) { return svg(IC[k] || '', s); }
  function arch(s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 44 44" aria-hidden="true"><path d="M11 37V21a11 11 0 0 1 22 0v16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="22" cy="29" r="3.6" fill="url(#gSig)"/></svg>'; }

  var PN = [
    { k: 'fajr', en: 'Fajr', ro: 'Fajr', ur: 'فجر' },
    { k: 'dhuhr', en: 'Dhuhr', ro: 'Zuhr', ur: 'ظہر' },
    { k: 'asr', en: 'Asr', ro: 'Asr', ur: 'عصر' },
    { k: 'maghrib', en: 'Maghrib', ro: 'Maghrib', ur: 'مغرب' },
    { k: 'isha', en: 'Isha', ro: 'Isha', ur: 'عشاء' }
  ];
  function pname(i) { var p = PN[i]; return L(p.en, p.ro, p.ur); }

  /* ================= countries ================= */
  /* [code, flag, English, Urdu, dial, calculation method] */
  var COUNTRIES = [
    ['PK', '🇵🇰', 'Pakistan', 'پاکستان', '92', 'Karachi'],
    ['IN', '🇮🇳', 'India', 'انڈیا', '91', 'Karachi'],
    ['BD', '🇧🇩', 'Bangladesh', 'بنگلہ دیش', '880', 'Karachi'],
    ['SA', '🇸🇦', 'Saudi Arabia', 'سعودی عرب', '966', 'UmmAlQura'],
    ['AE', '🇦🇪', 'United Arab Emirates', 'متحدہ عرب امارات', '971', 'Dubai'],
    ['GB', '🇬🇧', 'United Kingdom', 'برطانیہ', '44', 'MuslimWorldLeague'],
    ['US', '🇺🇸', 'United States', 'امریکہ', '1', 'NorthAmerica'],
    ['CA', '🇨🇦', 'Canada', 'کینیڈا', '1', 'NorthAmerica'],
    ['AU', '🇦🇺', 'Australia', 'آسٹریلیا', '61', 'MuslimWorldLeague'],
    ['AF', '🇦🇫', 'Afghanistan', 'افغانستان', '93', 'Karachi'],
    ['AT', '🇦🇹', 'Austria', 'آسٹریا', '43', 'MuslimWorldLeague'],
    ['BH', '🇧🇭', 'Bahrain', 'بحرین', '973', 'Qatar'],
    ['BE', '🇧🇪', 'Belgium', 'بیلجیم', '32', 'MuslimWorldLeague'],
    ['BN', '🇧🇳', 'Brunei', 'برونائی', '673', 'Singapore'],
    ['DK', '🇩🇰', 'Denmark', 'ڈنمارک', '45', 'MuslimWorldLeague'],
    ['EG', '🇪🇬', 'Egypt', 'مصر', '20', 'Egyptian'],
    ['FR', '🇫🇷', 'France', 'فرانس', '33', 'MuslimWorldLeague'],
    ['DE', '🇩🇪', 'Germany', 'جرمنی', '49', 'MuslimWorldLeague'],
    ['ID', '🇮🇩', 'Indonesia', 'انڈونیشیا', '62', 'Singapore'],
    ['IR', '🇮🇷', 'Iran', 'ایران', '98', 'Tehran'],
    ['IQ', '🇮🇶', 'Iraq', 'عراق', '964', 'Egyptian'],
    ['IE', '🇮🇪', 'Ireland', 'آئرلینڈ', '353', 'MuslimWorldLeague'],
    ['IT', '🇮🇹', 'Italy', 'اٹلی', '39', 'MuslimWorldLeague'],
    ['JO', '🇯🇴', 'Jordan', 'اردن', '962', 'Egyptian'],
    ['KE', '🇰🇪', 'Kenya', 'کینیا', '254', 'MuslimWorldLeague'],
    ['KW', '🇰🇼', 'Kuwait', 'کویت', '965', 'Kuwait'],
    ['MY', '🇲🇾', 'Malaysia', 'ملائیشیا', '60', 'Singapore'],
    ['MV', '🇲🇻', 'Maldives', 'مالدیپ', '960', 'Karachi'],
    ['MA', '🇲🇦', 'Morocco', 'مراکش', '212', 'MuslimWorldLeague'],
    ['NL', '🇳🇱', 'Netherlands', 'نیدرلینڈز', '31', 'MuslimWorldLeague'],
    ['NZ', '🇳🇿', 'New Zealand', 'نیوزی لینڈ', '64', 'MuslimWorldLeague'],
    ['NG', '🇳🇬', 'Nigeria', 'نائجیریا', '234', 'MuslimWorldLeague'],
    ['NP', '🇳🇵', 'Nepal', 'نیپال', '977', 'Karachi'],
    ['NO', '🇳🇴', 'Norway', 'ناروے', '47', 'MuslimWorldLeague'],
    ['OM', '🇴🇲', 'Oman', 'عمان', '968', 'Dubai'],
    ['PH', '🇵🇭', 'Philippines', 'فلپائن', '63', 'Singapore'],
    ['QA', '🇶🇦', 'Qatar', 'قطر', '974', 'Qatar'],
    ['SG', '🇸🇬', 'Singapore', 'سنگاپور', '65', 'Singapore'],
    ['ZA', '🇿🇦', 'South Africa', 'جنوبی افریقہ', '27', 'MuslimWorldLeague'],
    ['ES', '🇪🇸', 'Spain', 'اسپین', '34', 'MuslimWorldLeague'],
    ['LK', '🇱🇰', 'Sri Lanka', 'سری لنکا', '94', 'Karachi'],
    ['SE', '🇸🇪', 'Sweden', 'سویڈن', '46', 'MuslimWorldLeague'],
    ['CH', '🇨🇭', 'Switzerland', 'سوئٹزرلینڈ', '41', 'MuslimWorldLeague'],
    ['TZ', '🇹🇿', 'Tanzania', 'تنزانیہ', '255', 'MuslimWorldLeague'],
    ['TR', '🇹🇷', 'Turkey', 'ترکی', '90', 'Turkey'],
    ['UZ', '🇺🇿', 'Uzbekistan', 'ازبکستان', '998', 'MuslimWorldLeague'],
    ['YE', '🇾🇪', 'Yemen', 'یمن', '967', 'MuslimWorldLeague'],
    ['OT', '🌍', 'Somewhere else', 'کوئی اور ملک', '', 'MuslimWorldLeague']
  ];
  var TOP = ['PK', 'IN', 'BD', 'SA', 'AE', 'GB', 'US', 'CA', 'AU'];
  function country(code) { for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i]; return COUNTRIES[0]; }
  function cName(c) { return lang() === 'ur' ? c[3] : c[2]; }
  /* WhatsApp first in South Asia, Telegram first in the West */
  function waFirst(code) { return ['PK', 'IN', 'BD', 'NP', 'LK', 'AF', 'MV', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'EG', 'ID', 'MY', 'NG', 'KE', 'TZ', 'ZA', 'TR', 'MA', 'JO', 'IQ', 'BR'].indexOf(code) >= 0; }

  var FIQH = [
    ['Hanafi', 'Hanafi', 'حنفی', 'Hanafi'],
    ['Shafii', 'Shafi’i', 'شافعی', 'Shafi'],
    ['Maliki', 'Maliki', 'مالکی', 'Shafi'],
    ['Hanbali', 'Hanbali', 'حنبلی', 'Shafi'],
    ['Jafari', 'Ja’fari (Ithna Ashari)', 'جعفری (اثنا عشری)', 'Shafi']
  ];
  function fiqhRow(k) { for (var i = 0; i < FIQH.length; i++) if (FIQH[i][0] === k) return FIQH[i]; return FIQH[0]; }

  /* ================= flow state ================= */
  function ob() {
    var d = DB();
    if (!d.onboard || typeof d.onboard !== 'object') d.onboard = { step: 'splash', mode: 'signup', data: {} };
    if (!d.onboard.data) d.onboard.data = {};
    if (!d.onboard.step) d.onboard.step = 'splash';
    return d.onboard;
  }
  function da() { return ob().data; }
  function save() { F.Store.save(); }
  function rerender() { if (typeof F.rerender === 'function') F.rerender(); }

  var SIGNUP = ['splash', 'welcome', 'country', 'channel', 'dest', 'otp', 'name', 'gender', 'age', 'fiqh', 'habit', 'hardest', 'goal', 'location', 'masjid', 'private', 'catchup', 'done'];
  var LOGIN = ['dest', 'otp', 'name', 'gender', 'age', 'fiqh', 'habit', 'hardest', 'goal', 'location', 'masjid', 'private', 'catchup', 'done'];

  function list() {
    var base = (ob().mode === 'login' ? LOGIN : SIGNUP).slice();
    return base.filter(function (s) {
      if (s === 'private') return da().gender === 'woman';
      if (s === 'catchup') return endedToday().length > 0;
      return true;
    });
  }
  function step() { var s = ob().step, l = list(); return l.indexOf(s) >= 0 ? s : l[0]; }
  function go(name) { ob().step = name; save(); rerender(); }
  function next() {
    var l = list(), i = l.indexOf(step());
    dir = 'f';
    if (i < 0) return go(l[0]);
    if (step() === 'done' || i >= l.length - 1) return finish();
    go(l[i + 1]);
  }
  function back() {
    var l = list(), i = l.indexOf(step());
    dir = 'b';
    if (i <= 0) { if (ob().mode === 'login') { ob().mode = 'signup'; go('welcome'); } return; }
    var prev = l[i - 1];
    if (prev === 'splash') prev = l[Math.max(0, i - 2)] === 'splash' ? 'welcome' : 'welcome';
    go(prev);
  }
  var dir = 'f';

  /* ================= today's ended prayers (for catch-up) ================= */
  function todayKey() { return F.Prayer.prayerDay(new Date()); }
  function endedToday() {
    var k = todayKey(), w = F.Prayer.windows(k), now = Date.now(), out = [];
    for (var i = 0; i < 5; i++) if (now >= w[i].end.getTime()) out.push(i);
    return out;
  }

  /* ================= finishing ================= */
  function applyAnswers() {
    var d = da(), s = set(), DBx = DB();
    var c = country(d.country || s.country || 'PK');
    s.country = c[0];
    if (!d.keepMethod) s.method = c[5];
    var fq = fiqhRow(d.fiqh || 'Hanafi');
    s.fiqh = fq[0];
    s.madhab = fq[3] === 'Hanafi' ? 'Hanafi' : 'Shafi';
    if (fq[0] === 'Jafari') { s.method = 'Tehran'; s.combined = true; } else s.combined = false;
    if (d.name) s.name = String(d.name).slice(0, 40);
    DBx.profile = {
      name: s.name || '',
      gender: d.gender || '',
      birthYear: d.birthYear || 0,
      madhab: fq[0],
      habit: d.habit || '',
      hardest: d.hardest || '',
      goals: d.goals ? d.goals.slice() : [],
      country: c[0]
    };
    save();
  }
  function finish() {
    applyAnswers();
    var d = da(), DBx = DB();
    /* catch-up ticks become prayers marked on time */
    var ticks = d.caught || {};
    Object.keys(ticks).forEach(function (ix) {
      if (!ticks[ix]) return;
      var i = +ix, k = todayKey(), w = F.Prayer.windows(k)[i];
      DBx.marks[k] = DBx.marks[k] || {};
      if (!DBx.marks[k][F.Prayer.KEYS[i]]) DBx.marks[k][F.Prayer.KEYS[i]] = { s: 'prayed', at: w.start.getTime() + 60000, where: 'alone', late: false, caught: true };
    });
    /* women's private pause */
    if (d.haiz === 'yes') {
      var has = DBx.pauses.some(function (p) { return p.reason === 'haiz' && !p.to; });
      if (!has) DBx.pauses.push({ reason: 'haiz', from: todayKey(), to: null });
    }
    set().onboarded = true;
    DBx.onboard = { step: 'done', mode: ob().mode, data: {} };
    var openMasjid = !!d.openMasjid;
    save();
    if (openMasjid && F.Onboard.hooks && F.Onboard.hooks.openMasjid) F.Onboard.hooks.openMasjid();
    else rerender();
  }

  /* ================= building blocks ================= */
  function headBlock(title, sub) {
    return '<div class="ohead"><h1 class="otitle">' + title + '</h1>' + (sub ? '<p class="osub">' + sub + '</p>' : '') + '</div>';
  }
  function choice(act, arg, title, sub, ic, on) {
    return '<button type="button" class="ochoice press"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') +
      ' data-oact="' + act + '" data-arg="' + esc(arg) + '">' +
      (ic ? '<span class="oic">' + icon(ic, 22) + '</span>' : '') +
      '<span class="grow"><span class="it">' + title + '</span>' + (sub ? '<span class="is">' + sub + '</span>' : '') + '</span>' +
      '<span class="otick">' + icon('check', 15) + '</span></button>';
  }
  function bigCard(act, arg, ic, title, sub, badge) {
    return '<button type="button" class="ocard press" data-oact="' + act + '" data-arg="' + esc(arg) + '">' +
      (badge ? '<span class="obadge">' + badge + '</span>' : '') +
      '<span class="ocic">' + icon(ic, 30) + '</span><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
  }
  function cta(act, label, disabled) {
    return '<button type="button" class="cta full press"' + (disabled ? ' disabled aria-disabled="true"' : '') + ' data-oact="' + act + '"><span>' + label + '</span></button>';
  }
  function fine(txt) { return '<p class="ofine">' + txt + '</p>'; }

  /* ================= screens ================= */
  function scrSplash() {
    return '<div class="osplash"><span class="ologo">' + arch(96) + '</span><p class="owordmark">Falah</p><p class="otag">' + L('Pray all five. On time.', 'Paanchon parhein. Waqt par.', 'پانچوں پڑھیں۔ وقت پر۔') + '</p></div>';
  }
  function scrWelcome() {
    var h = '<div class="owelcome"><span class="ologo sm">' + arch(64) + '</span>';
    h += '<h1 class="otitle big">' + L('Pray all five.<br>On time.', 'Paanchon parhein.<br>Waqt par.', 'پانچوں نمازیں۔<br>وقت پر۔') + '</h1>';
    h += '<p class="osub">' + L('Falah keeps your five prayers in one calm place — your masjid’s jamaat, what you missed, and the habit, day by day.', 'Falah aap ki paanch namazein ek jagah rakhta hai — masjid ki jamaat, jo reh gayi, aur roz ki aadat.', 'فلاح آپ کی پانچ نمازیں ایک جگہ رکھتا ہے — مسجد کی جماعت، جو رہ گئی، اور دن بہ دن عادت۔') + '</p>';
    h += '<div class="obottom">' + cta('start', L('Get started', 'Shuru karein', 'شروع کریں'));
    h += '<button type="button" class="tbtn press" data-oact="login">' + L('I already have an account', 'Mera account pehle se hai', 'میرا اکاؤنٹ پہلے سے ہے') + '</button>';
    h += '<div class="olangs">';
    [['en', 'English'], ['ro', 'Roman Urdu'], ['ur', 'اردو']].forEach(function (x) {
      h += '<button type="button" class="olang" aria-pressed="' + (lang() === x[0]) + '" data-oact="lang" data-arg="' + x[0] + '"' + (x[0] === 'ur' ? ' lang="ur"' : '') + '>' + x[1] + '</button>';
    });
    return h + '</div></div></div>';
  }
  function scrCountry() {
    var q = (da().csearch || '').trim().toLowerCase(), cur = da().country || 'PK';
    var h = headBlock(L('Where do you live?', 'Aap kahan rehte hain?', 'آپ کہاں رہتے ہیں؟'), L('This sets your prayer-time method.', 'Isse namaz ke waqt ka tareeqa tay hota hai.', 'اس سے نماز کے اوقات کا طریقہ طے ہوتا ہے۔'));
    h += '<div class="osearch">' + icon('search', 18) + '<input class="ofield" type="search" data-oin="csearch" value="' + esc(da().csearch || '') + '" placeholder="' + esc(L('Search country', 'Mulk dhoondein', 'ملک تلاش کریں')) + '" aria-label="' + esc(L('Search country', 'Mulk dhoondein', 'ملک تلاش کریں')) + '"></div>';
    var sorted = COUNTRIES.slice().sort(function (a, b) {
      var ia = TOP.indexOf(a[0]), ib = TOP.indexOf(b[0]);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      if (a[0] === 'OT') return 1;
      if (b[0] === 'OT') return -1;
      return a[2] < b[2] ? -1 : 1;
    });
    var shown = sorted.filter(function (c) { return !q || c[2].toLowerCase().indexOf(q) >= 0 || c[3].indexOf(q) >= 0 || c[0].toLowerCase() === q; });
    h += '<div class="olist">';
    if (!shown.length) h += '<p class="ofine">' + L('No country by that name.', 'Is naam ka mulk nahi mila.', 'اس نام کا ملک نہیں ملا۔') + '</p>';
    shown.forEach(function (c) {
      h += '<button type="button" class="ocrow press" aria-pressed="' + (c[0] === cur) + '" data-oact="country" data-arg="' + c[0] + '"><span class="oflag">' + c[1] + '</span><span class="grow">' + esc(cName(c)) + '</span>' + (c[0] === cur ? '<span class="otick on">' + icon('check', 15) + '</span>' : '') + '</button>';
    });
    return h + '</div>';
  }
  function scrChannel() {
    var c = country(da().country || 'PK'), wa = waFirst(c[0]);
    var rec = L('Recommended', 'Behtar', 'تجویز کردہ');
    var waCard = bigCard('channel', 'whatsapp', 'chat', 'WhatsApp', L('Code on WhatsApp', 'Code WhatsApp par', 'کوڈ واٹس ایپ پر'), wa ? rec : '');
    var tgCard = bigCard('channel', 'telegram', 'plane', 'Telegram', L('Code on Telegram', 'Code Telegram par', 'کوڈ ٹیلیگرام پر'), wa ? '' : rec);
    var h = headBlock(L('How should we sign you in?', 'Sign in kaise karein?', 'سائن اِن کیسے کریں؟'), L('We’ll send a 6-digit code — no password to remember.', '6 ankon ka code bhejenge — koi password yaad rakhne ki zaroorat nahi.', 'ہم 6 ہندسوں کا کوڈ بھیجیں گے — کوئی پاس ورڈ یاد رکھنے کی ضرورت نہیں۔'));
    h += '<div class="ocards">' + (wa ? waCard + tgCard : tgCard + waCard) + '</div>';
    h += '<button type="button" class="olink press" data-oact="channel" data-arg="email">' + icon('mail', 16) + L('Use email instead', 'Email istemal karein', 'ای میل استعمال کریں') + '</button>';
    return h + fine(L('Falah has no server yet, so this step is a demo. Nothing is sent anywhere.', 'Falah ka abhi server nahi, yeh step demo hai. Kuch kahin nahi bheja jata.', 'فلاح کا ابھی سرور نہیں، یہ مرحلہ نمونہ ہے۔ کچھ کہیں نہیں بھیجا جاتا۔'));
  }
  function chanName(ch) { return ch === 'telegram' ? 'Telegram' : ch === 'email' ? L('email', 'email', 'ای میل') : 'WhatsApp'; }
  function scrDest() {
    var d = da(), ch = d.channel || 'whatsapp', c = country(d.country || set().country || 'PK'), login = ob().mode === 'login';
    var h = headBlock(ch === 'email' ? L('What’s your email?', 'Aap ka email?', 'آپ کا ای میل؟') : L('What’s your number?', 'Aap ka number?', 'آپ کا نمبر؟'),
      login ? L('The number or email you signed up with.', 'Jis number ya email se account banaya tha.', 'جس نمبر یا ای میل سے اکاؤنٹ بنایا تھا۔')
        : L('We’ll send your code on ', 'Code ', 'کوڈ ') + (lang() === 'ro' ? chanName(ch) + ' par bhejenge.' : lang() === 'ur' ? chanName(ch) + ' پر بھیجیں گے۔' : chanName(ch) + '.'));
    if (ch === 'email') {
      h += '<input class="ofield big" type="email" inputmode="email" autocomplete="email" data-oin="email" value="' + esc(d.email || '') + '" placeholder="name@example.com" dir="ltr" aria-label="Email">';
    } else {
      h += '<div class="ophone"><span class="odial" dir="ltr">' + (c[4] ? '+' + c[4] : '+') + '</span><input class="ofield big" type="tel" inputmode="numeric" autocomplete="tel-national" data-oin="phone" value="' + esc(d.phone || '') + '" placeholder="3XX XXX XXXX" dir="ltr" aria-label="' + esc(L('Phone number', 'Phone number', 'فون نمبر')) + '"></div>';
    }
    if (d.destErr) h += '<p class="oerr">' + d.destErr + '</p>';
    h += '<div class="obottom">' + cta('sendCode', L('Next', 'Aage', 'آگے'));
    h += fine(icon('shield', 14) + ' ' + L('Only used to send your code and your prayer reminders. Never shared.', 'Sirf code aur namaz ki yaad dahani ke liye. Kisi ke saath share nahi.', 'صرف کوڈ اور نماز کی یاد دہانی کے لیے۔ کسی کے ساتھ شیئر نہیں۔')) + '</div>';
    return h;
  }
  function destText() {
    var d = da(), c = country(d.country || set().country || 'PK');
    return d.channel === 'email' ? (d.email || '') : '+' + (c[4] || '') + ' ' + (d.phone || '');
  }
  function scrOtp() {
    var d = da(), ch = d.channel || 'whatsapp', code = (d.otp || '').split(''), left = F.Auth.secondsLeft();
    var where = ch === 'email' ? L('Check your email', 'Email dekhein', 'ای میل دیکھیں') : ch === 'telegram' ? L('Check your Telegram', 'Telegram dekhein', 'ٹیلیگرام دیکھیں') : L('Check your WhatsApp', 'WhatsApp dekhein', 'واٹس ایپ دیکھیں');
    var h = headBlock(where, L('We sent a 6-digit code to ', 'Code bheja gaya: ', 'کوڈ بھیجا گیا: ') + '<b dir="ltr">' + esc(destText()) + '</b>');
    var demo = F.Auth.demoCode();
    if (demo) h += '<p class="odemo" role="status"><b>' + L('Demo', 'Demo', 'نمونہ') + '</b> ' + L('Falah has no server yet, so your code is ', 'Server nahi hai, is liye aap ka code hai ', 'ابھی سرور نہیں، اس لیے آپ کا کوڈ ہے ') + '<b class="num">' + esc(demo) + '</b></p>';
    h += '<div class="ootp" dir="ltr">';
    for (var i = 0; i < 6; i++) h += '<input class="obox num" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" data-otp="' + i + '" value="' + esc(code[i] || '') + '" aria-label="' + L('Digit ', 'Ank ', 'ہندسہ ') + (i + 1) + '">';
    h += '</div>';
    if (d.otpErr) h += '<p class="oerr">' + d.otpErr + '</p>';
    h += '<div class="obottom">';
    h += left > 0
      ? '<p class="oresend" data-oc="resend"><span>' + L('Resend in ', 'Dobara ', 'دوبارہ ') + '<b class="num">' + left + '</b>' + L('s', 's', ' سیکنڈ میں') + '</span></p>'
      : '<button type="button" class="olink press" data-oact="resend">' + L('Send the code again', 'Code phir bhejein', 'کوڈ دوبارہ بھیجیں') + '</button>';
    h += '<button type="button" class="tbtn press" data-oact="wrongDest">' + (d.channel === 'email' ? L('Wrong email?', 'Email ghalat hai?', 'ای میل غلط ہے؟') : L('Wrong number?', 'Number ghalat hai?', 'نمبر غلط ہے؟')) + '</button>';
    return h + '</div>';
  }
  function scrName() {
    var h = headBlock(L('What should we call you?', 'Aap ko kya kahein?', 'ہم آپ کو کیا کہیں؟'), L('Just your first name is fine.', 'Sirf pehla naam kaafi hai.', 'صرف پہلا نام کافی ہے۔'));
    h += '<input class="ofield big" type="text" autocomplete="given-name" maxlength="40" data-oin="name" value="' + esc(da().name || '') + '" placeholder="' + esc(L('Your name', 'Aap ka naam', 'آپ کا نام')) + '" aria-label="' + esc(L('Your name', 'Aap ka naam', 'آپ کا نام')) + '">';
    h += '<div class="obottom">' + cta('nameNext', L('Next', 'Aage', 'آگے')) + '</div>';
    return h;
  }
  function scrGender() {
    var g = da().gender;
    var h = headBlock(L('Are you a man or a woman?', 'Aap mard hain ya khatoon?', 'آپ مرد ہیں یا خاتون؟'), '');
    h += '<div class="ocards">' + bigCard('gender', 'man', 'man', L('Man', 'Mard', 'مرد'), '', g === 'man' ? L('Chosen', 'Chuna', 'منتخب') : '') +
      bigCard('gender', 'woman', 'woman', L('Woman', 'Khatoon', 'خاتون'), '', g === 'woman' ? L('Chosen', 'Chuna', 'منتخب') : '') + '</div>';
    return h + fine(L('So we can set up your prayer tracking correctly.', 'Taake namaz ka hisaab theek se set ho.', 'تاکہ نماز کا حساب درست طریقے سے سیٹ ہو۔'));
  }
  function scrAge() {
    var age = da().age || 25;
    var h = headBlock(L('How old are you?', 'Aap ki umar?', 'آپ کی عمر؟'), L('Used only to estimate your old qaza, if you ever want that.', 'Sirf purani qaza ka andaza lagane ke liye.', 'صرف پرانی قضا کا اندازہ لگانے کے لیے۔'));
    h += '<div class="ostep"><button type="button" class="oround press" data-oact="age" data-arg="-1" aria-label="' + esc(L('Less', 'Kam', 'کم')) + '">' + icon('minus', 24) + '</button>';
    h += '<span class="ostepn num">' + age + '</span>';
    h += '<button type="button" class="oround press" data-oact="age" data-arg="1" aria-label="' + esc(L('More', 'Zyada', 'زیادہ')) + '">' + icon('plus', 24) + '</button></div>';
    h += '<p class="ostepy mono">' + L('Born about ', 'Paidaish taqreeban ', 'پیدائش تقریباً ') + '<span class="num">' + (new Date().getFullYear() - age) + '</span></p>';
    h += '<div class="obottom">' + cta('ageNext', L('Next', 'Aage', 'آگے')) + '</div>';
    return h;
  }
  function scrFiqh() {
    var cur = da().fiqh || 'Hanafi';
    var h = headBlock(L('Which fiqh do you follow?', 'Aap kis fiqh par amal karte hain?', 'آپ کس فقہ پر عمل کرتے ہیں؟'), L('This changes your Asr time and some rulings.', 'Isse Asr ka waqt aur kuch masail badalte hain.', 'اس سے عصر کا وقت اور کچھ مسائل بدلتے ہیں۔'));
    h += '<div class="olist">';
    FIQH.forEach(function (f) {
      var sub = f[0] === 'Hanafi' ? L('Most common in Pakistan and India', 'Pakistan aur India mein sab se aam', 'پاکستان اور انڈیا میں سب سے عام')
        : f[0] === 'Jafari' ? L('Later Maghrib, and Zuhr+Asr may be joined', 'Maghrib baad mein, Zuhr+Asr mila kar', 'مغرب بعد میں، ظہر اور عصر ملا کر')
          : L('Earlier Asr', 'Asr pehle', 'عصر پہلے');
      h += choice('fiqh', f[0], esc(lang() === 'ur' ? f[2] : f[1]), sub, 'book', cur === f[0]);
    });
    return h + '</div>';
  }
  function scrHabit() {
    var cur = da().habit;
    var opts = [
      ['all', L('All five', 'Paanchon', 'پانچوں'), L('MashaAllah. Let’s keep it steady.', 'MashaAllah. Isi par qaim rakhein.', 'ماشاءاللہ۔ اسی پر قائم رکھیں۔')],
      ['most', L('Three or four', 'Teen ya chaar', 'تین یا چار'), L('Close. We’ll work on the rest.', 'Qareeb hain. Baqi par kaam karenge.', 'قریب ہیں۔ باقی پر کام کریں گے۔')],
      ['few', L('One or two', 'Ek ya do', 'ایک یا دو'), L('A start is a start.', 'Shuruaat bhi shuruaat hai.', 'شروعات بھی شروعات ہے۔')],
      ['none', L('Hardly any — I want to start', 'Mushkil se koi — shuru karna hai', 'مشکل سے کوئی — شروع کرنا ہے'), L('You came here. That counts.', 'Aap yahan aaye, yeh bhi bohat hai.', 'آپ یہاں آئے، یہ بھی بہت ہے۔')]
    ];
    var h = headBlock(L('On a normal day, how many of the five do you pray?', 'Aam din mein paanch mein se kitni parhte hain?', 'عام دن میں پانچ میں سے کتنی پڑھتے ہیں؟'), L('No judgement. This only tunes your reminders.', 'Koi taana nahi. Isse sirf yaad dahani set hoti hai.', 'کوئی طعنہ نہیں۔ اس سے صرف یاد دہانی طے ہوتی ہے۔'));
    h += '<div class="olist">';
    opts.forEach(function (o) { h += choice('habit', o[0], o[1], o[2], '', cur === o[0]); });
    return h + '</div>';
  }
  function scrHardest() {
    var cur = da().hardest;
    var h = headBlock(L('Which one slips the most?', 'Kaunsi sab se zyada reh jati hai?', 'کون سی سب سے زیادہ رہ جاتی ہے؟'), L('We’ll put a little more care there.', 'Wahan thori zyada tawajjuh denge.', 'وہاں تھوڑی زیادہ توجہ دیں گے۔'));
    h += '<div class="olist">';
    for (var i = 0; i < 5; i++) h += choice('hardest', PN[i].k, esc(pname(i)), '', PN[i].k, cur === PN[i].k);
    h += choice('hardest', 'varies', L('It varies', 'Badalti rehti hai', 'بدلتی رہتی ہے'), '', 'clock', cur === 'varies');
    return h + '</div>';
  }
  function scrGoal() {
    var g = da().goals || [];
    var opts = [
      ['ontime', L('Pray all five on time', 'Paanchon waqt par', 'پانچوں وقت پر'), 'clock'],
      ['jamaat', L('Pray more in jamaat', 'Zyada jamaat se', 'زیادہ جماعت سے'), 'dome'],
      ['qaza', L('Make up my qaza', 'Apni qaza ada karni hai', 'اپنی قضا ادا کرنی ہے'), 'history'],
      ['family', L('Help my family pray', 'Ghar walon ki madad', 'گھر والوں کی مدد'), 'users']
    ];
    var h = headBlock(L('What do you want from Falah?', 'Falah se kya chahte hain?', 'فلاح سے کیا چاہتے ہیں؟'), L('Pick as many as you like.', 'Jitni chahein chunein.', 'جتنی چاہیں منتخب کریں۔'));
    h += '<div class="olist">';
    opts.forEach(function (o) { h += choice('goal', o[0], o[1], '', o[2], g.indexOf(o[0]) >= 0); });
    h += '</div><div class="obottom">' + cta('goalNext', L('Next', 'Aage', 'آگے'), !g.length) + '</div>';
    return h;
  }
  function scrLocation() {
    var s = set(), cityName = s.loc.key === 'gps' ? L('My location', 'Mera maqam', 'میرا مقام') : s.loc.name;
    var h = headBlock(L('Where should we take your times from?', 'Waqt kahan se liye jayein?', 'اوقات کہاں سے لیے جائیں؟'), L('Prayer times change city by city.', 'Namaz ke waqt har shehar mein mukhtalif hote hain.', 'نماز کے اوقات ہر شہر میں مختلف ہوتے ہیں۔'));
    h += '<div class="ostack">' + cta('geo', icon('pin', 18) + ' ' + L('Use my location', 'Mera maqam istemal karein', 'میرا مقام استعمال کریں'));
    h += '<button type="button" class="btn2 press" data-oact="pickCity">' + icon('globe', 16) + L('Pick my city', 'Apna shehar chunein', 'اپنا شہر چنیں') + '</button></div>';
    if (da().cities) {
      h += '<div class="olist">';
      F.Prayer.CITIES.forEach(function (c) {
        var on = s.loc.src === 'city' && s.loc.key === c.key;
        h += '<button type="button" class="ocrow press" aria-pressed="' + on + '" data-oact="city" data-arg="' + c.key + '"><span class="grow">' + esc(lang() === 'ur' ? c.ur : c.name) + '</span>' + (on ? '<span class="otick on">' + icon('check', 15) + '</span>' : '') + '</button>';
      });
      h += '</div>';
    }
    h += '<p class="ostatus">' + L('Using ', 'Istemal: ', 'استعمال: ') + '<b>' + esc(cityName) + '</b></p>';
    h += '<div class="obottom">' + cta('next', L('Continue', 'Aage', 'آگے')) + fine(L('Your location stays on this phone. It is never sent anywhere.', 'Maqam isi phone par rehta hai, kahin bheja nahi jata.', 'مقام اسی فون پر رہتا ہے، کہیں بھیجا نہیں جاتا۔')) + '</div>';
    return h;
  }
  function scrMasjid() {
    var h = headBlock(L('Add your masjid’s jamaat times?', 'Apni masjid ke jamaat ke waqt shamil karein?', 'اپنی مسجد کے جماعت کے اوقات شامل کریں؟'), L('Then Falah can tell you when to leave home.', 'Phir Falah bata sakega kab ghar se niklein.', 'پھر فلاح بتا سکے گا کہ کب گھر سے نکلیں۔'));
    h += '<div class="ocards">' + bigCard('masjidNow', '1', 'dome', L('Add now', 'Abhi shamil karein', 'ابھی شامل کریں'), L('Takes a minute', 'Ek minute', 'ایک منٹ'), '') +
      bigCard('next', '1', 'clock', L('Later', 'Baad mein', 'بعد میں'), L('From the Masjid tab', 'Masjid tab se', 'مسجد ٹیب سے'), '') + '</div>';
    return h;
  }
  function scrPrivate() {
    var cur = da().haiz;
    var h = headBlock(L('Are you in your menstrual days right now?', 'Kya aap in dinon mein hain?', 'کیا آپ ان دنوں میں ہیں؟'), L('If yes, Falah quietly pauses tracking so your streak is protected.', 'Agar haan, to Falah hisaab rok deta hai aur silsila mehfooz rehta hai.', 'اگر ہاں، تو فلاح حساب روک دیتا ہے اور سلسلہ محفوظ رہتا ہے۔'));
    h += '<div class="olist">';
    h += choice('haiz', 'yes', L('Yes', 'Haan', 'جی ہاں'), L('Pause tracking from today', 'Aaj se hisaab band', 'آج سے حساب بند'), 'shield', cur === 'yes');
    h += choice('haiz', 'no', L('No', 'Nahi', 'جی نہیں'), '', '', cur === 'no');
    h += choice('haiz', 'skip', L('Prefer not to say', 'Batana nahi chahti', 'بتانا نہیں چاہتی'), '', '', cur === 'skip');
    h += '</div>';
    return h + fine(icon('shield', 14) + ' ' + L('This is private, stays on your phone, and is never shared. You can switch it on or off any time in Settings.', 'Yeh zaati hai, isi phone par rehta hai, kabhi share nahi hota. Settings mein kabhi bhi badal sakti hain.', 'یہ ذاتی ہے، اسی فون پر رہتا ہے، کبھی شیئر نہیں ہوتا۔ ترتیبات میں کبھی بھی بدل سکتی ہیں۔'));
  }
  function fmtT(d) { var h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap; }
  function scrCatchup() {
    var ended = endedToday(), caught = da().caught || {}, w = F.Prayer.windows(todayKey());
    var h = headBlock(L('Today’s prayers so far', 'Aaj ab tak ki namazein', 'آج اب تک کی نمازیں'), L('Tick the ones you have already prayed today. Leave the rest — nothing from before you joined becomes qaza.', 'Jo aaj parh li hain un par tick karein. Baqi chhor dein — aane se pehle ki koi namaz qaza nahi banti.', 'جو آج پڑھ لی ہیں ان پر نشان لگائیں۔ باقی چھوڑ دیں — آنے سے پہلے کی کوئی نماز قضا نہیں بنتی۔'));
    h += '<div class="olist">';
    ended.forEach(function (i) {
      var on = !!caught[i];
      h += '<button type="button" class="ocrow tick press" role="checkbox" aria-checked="' + on + '" data-oact="catch" data-arg="' + i + '"><span class="oic">' + icon(PN[i].k, 20) + '</span><span class="grow">' + esc(pname(i)) + '<small class="num">' + fmtT(w[i].start) + '</small></span><span class="obox2' + (on ? ' on' : '') + '">' + (on ? icon('check', 15) : '') + '</span></button>';
    });
    h += '</div><div class="obottom">' + cta('next', L('Continue', 'Aage', 'آگے')) + '</div>';
    return h;
  }
  function scrDone() {
    var nm = (da().name || set().name || '').trim();
    var h = '<div class="odone"><span class="ologo">' + arch(80) + '</span>';
    h += '<h1 class="otitle big">' + L('Bismillah', 'Bismillah', 'بسم اللہ') + (nm ? ', ' + esc(nm) : '') + '.</h1>';
    h += '<p class="osub">' + L('Your five prayers are set up. May Allah make it easy and accept it.', 'Aap ki paanch namazein set ho gayi. Allah aasani kare aur qubool farmaye.', 'آپ کی پانچ نمازیں طے ہو گئیں۔ اللہ آسانی کرے اور قبول فرمائے۔') + '</p>';
    h += '<div class="obottom">' + cta('finish', L('Open Falah', 'Falah kholein', 'فلاح کھولیں')) + '</div></div>';
    return h;
  }

  var SCR = { splash: scrSplash, welcome: scrWelcome, country: scrCountry, channel: scrChannel, dest: scrDest, otp: scrOtp, name: scrName, gender: scrGender, age: scrAge, fiqh: scrFiqh, habit: scrHabit, hardest: scrHardest, goal: scrGoal, location: scrLocation, masjid: scrMasjid, private: scrPrivate, catchup: scrCatchup, done: scrDone };
  var PLAIN = { splash: 1, welcome: 1, done: 1 };

  var splashTimer = null;
  function screen() {
    var s = step(), l = list(), i = l.indexOf(s), body = (SCR[s] || scrWelcome)();
    var pct = PLAIN[s] ? 0 : Math.round((i + 1) / l.length * 100);
    var h = '<div class="onb s-' + s + (PLAIN[s] ? ' plain' : '') + '">';
    h += '<div class="obar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>';
    if (!PLAIN[s] && (i > 0 || ob().mode === 'login')) h += '<button type="button" class="obk press" data-oact="back" aria-label="' + esc(L('Back', 'Peeche', 'واپس')) + '">' + icon('back', 22) + '</button>';
    h += '<div class="obody ' + (dir === 'b' ? 'slb' : 'slf') + '" data-ostep="' + s + '">' + body + '</div></div>';
    if (s === 'splash') {
      clearTimeout(splashTimer);
      splashTimer = setTimeout(function () { if (active() && step() === 'splash') { dir = 'f'; go('welcome'); } }, 1500);
    }
    if (s === 'otp') startTick(); else stopTick();
    return h;
  }

  /* resend countdown without re-rendering (the OTP boxes keep focus) */
  var tick = null;
  function startTick() {
    if (tick) return;
    tick = setInterval(function () {
      if (!active() || step() !== 'otp') { stopTick(); return; }
      var el = document.querySelector('[data-oc=resend]');
      var left = F.Auth.secondsLeft();
      if (!el) { if (left <= 0) return; return; }
      if (left <= 0) { rerender(); return; }
      var b = el.querySelector('b'); if (b) b.textContent = String(left);
    }, 1000);
  }
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

  /* ================= actions ================= */
  function setOtpBoxes(val) { da().otp = val; }
  function tryVerify() {
    var code = (da().otp || '');
    if (code.length < 6) return;
    var r = F.Auth.verify(code);
    if (r.ok) { da().otp = ''; da().otpErr = ''; save(); next(); }
    else { da().otpErr = L('That code doesn’t match. Try again.', 'Yeh code theek nahi. Dobara koshish karein.', 'یہ کوڈ درست نہیں۔ دوبارہ کوشش کریں۔'); da().otp = ''; save(); rerender(); }
  }

  var ACT = {
    start: function () { ob().mode = 'signup'; next(); },
    login: function () { ob().mode = 'login'; dir = 'f'; go('dest'); },
    lang: function (a) { set().lang = a; save(); rerender(); },
    back: function () { back(); },
    next: function () { next(); },
    country: function (a) { da().country = a; da().csearch = ''; save(); next(); },
    channel: function (a) { da().channel = a; save(); next(); },
    sendCode: function () {
      var d = da(), ch = d.channel || 'whatsapp';
      if (ch === 'email') {
        var em = String(d.email || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { d.destErr = L('That email doesn’t look right.', 'Yeh email theek nahi lagta.', 'یہ ای میل درست نہیں لگتا۔'); save(); rerender(); return; }
      } else {
        var ph = String(d.phone || '').replace(/\D/g, '');
        if (ph.length < 7 || ph.length > 14) { d.destErr = L('Please enter your full number.', 'Poora number likhein.', 'پورا نمبر لکھیں۔'); save(); rerender(); return; }
        d.phone = ph;
      }
      d.destErr = ''; d.otp = ''; d.otpErr = '';
      F.Auth.requestCode(ch, destText());
      save(); next();
    },
    resend: function () { F.Auth.requestCode(da().channel || 'whatsapp', destText()); da().otp = ''; da().otpErr = ''; save(); rerender(); },
    wrongDest: function () { dir = 'b'; go('dest'); },
    nameNext: function () {
      var n = String(da().name || '').trim();
      if (!n) { da().name = ''; save(); rerender(); return; }
      da().name = n; set().name = n.slice(0, 40); save(); next();
    },
    gender: function (a) { da().gender = a; save(); next(); },
    age: function (a) { var v = (da().age || 25) + (+a); da().age = Math.max(7, Math.min(100, v)); save(); rerender(); },
    ageNext: function () { var a = da().age || 25; da().age = a; da().birthYear = new Date().getFullYear() - a; save(); next(); },
    fiqh: function (a) { da().fiqh = a; save(); next(); },
    habit: function (a) { da().habit = a; save(); next(); },
    hardest: function (a) { da().hardest = a; save(); next(); },
    goal: function (a) { var g = da().goals || []; var ix = g.indexOf(a); if (ix >= 0) g.splice(ix, 1); else g.push(a); da().goals = g; save(); rerender(); },
    goalNext: function () { if ((da().goals || []).length) next(); },
    pickCity: function () { da().cities = !da().cities; save(); rerender(); },
    city: function (a) {
      var c = F.Prayer.CITIES.filter(function (x) { return x.key === a; })[0];
      if (c) { set().loc = { key: c.key, name: c.name, lat: c.lat, lng: c.lng, src: 'city' }; set().locNoteDismissed = true; }
      da().cities = false; save(); rerender();
    },
    geo: function () {
      if (!navigator.geolocation) { da().cities = true; save(); rerender(); return; }
      navigator.geolocation.getCurrentPosition(function (pos) {
        var la = +pos.coords.latitude.toFixed(4), lo = +pos.coords.longitude.toFixed(4), nc = F.Prayer.nearestCity(la, lo);
        set().loc = { key: nc ? nc.key : 'gps', name: nc ? nc.name : 'My location', lat: la, lng: lo, src: 'gps' };
        set().locNoteDismissed = true; save(); rerender();
      }, function () { da().cities = true; save(); rerender(); }, { timeout: 15000, maximumAge: 600000, enableHighAccuracy: false });
    },
    masjidNow: function () { da().openMasjid = true; save(); next(); },
    haiz: function (a) { da().haiz = a; save(); next(); },
    catch: function (a) { var c = da().caught || {}; c[a] = !c[a]; da().caught = c; save(); rerender(); },
    finish: function () { finish(); }
  };

  function act(name, arg, el) {
    if (!ACT[name]) return false;
    ACT[name](arg, el);
    return true;
  }

  /* text inputs: never re-render on a keystroke, so focus and caret stay put */
  function input(e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-oin');
    if (k) {
      da()[k] = el.value;
      save();
      if (k === 'csearch') rerender();
      return true;
    }
    var ot = el.getAttribute && el.getAttribute('data-otp');
    if (ot == null) return false;
    var boxes = [].slice.call(document.querySelectorAll('[data-otp]'));
    var raw = el.value.replace(/\D/g, '');
    if (raw.length > 1) {                        /* paste or autofill */
      var start = +ot;
      for (var i = 0; i < raw.length && start + i < 6; i++) boxes[start + i].value = raw.charAt(i);
      el.value = raw.charAt(0);
    } else el.value = raw;
    var code = boxes.map(function (b) { return (b.value || '').replace(/\D/g, '').charAt(0) || ''; }).join('');
    setOtpBoxes(code);
    save();
    var nextEmpty = -1;
    for (var j = 0; j < 6; j++) if (!boxes[j].value) { nextEmpty = j; break; }
    if (code.length === 6) { boxes[5].blur(); tryVerify(); return true; }
    if (nextEmpty >= 0 && nextEmpty !== +ot) boxes[nextEmpty].focus();
    else if (raw && +ot < 5) boxes[+ot + 1].focus();
    return true;
  }
  function keydown(e) {
    var el = e.target, ot = el.getAttribute && el.getAttribute('data-otp');
    if (ot != null && e.key === 'Backspace' && !el.value && +ot > 0) {
      var boxes = document.querySelectorAll('[data-otp]');
      boxes[+ot - 1].focus();
      return true;
    }
    if (e.key === 'Enter') {
      var k = el.getAttribute && el.getAttribute('data-oin');
      if (k === 'name') { ACT.nameNext(); return true; }
      if (k === 'phone' || k === 'email') { ACT.sendCode(); return true; }
    }
    return false;
  }

  function active() { return !set().onboarded; }
  function reset(keepData) {
    var d = DB();
    /* running setup again skips the splash and the welcome: they already know Falah */
    d.onboard = { step: keepData ? 'country' : 'splash', mode: 'signup', data: keepData ? prefill() : {} };
    set().onboarded = false;
    save();
  }
  /* "Run setup again" starts from what we already know */
  function prefill() {
    var p = DB().profile || {}, s = set();
    return { country: p.country || s.country || 'PK', name: p.name || s.name || '', gender: p.gender || '', age: p.birthYear ? new Date().getFullYear() - p.birthYear : 25, birthYear: p.birthYear || 0, fiqh: p.madhab || s.fiqh || 'Hanafi', habit: p.habit || '', hardest: p.hardest || '', goals: (p.goals || []).slice(), keepMethod: false };
  }

  F.Onboard = {
    active: active, screen: screen, act: act, input: input, keydown: keydown,
    step: step, go: go, reset: reset, list: list,
    COUNTRIES: COUNTRIES, FIQH: FIQH, country: country, fiqhRow: fiqhRow, cName: cName,
    hooks: null
  };
})(window.Falah = window.Falah || {});
