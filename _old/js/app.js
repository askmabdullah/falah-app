/* Falah · app. Ported from the Claude Design prototype (design-source/index.html):
   same components, copy and three languages, now on a real clock, real prayer times and local storage.
   No points, levels or XP anywhere (owner's decision). */
(function () {
'use strict';
var F = window.Falah, PR = F.Prayer, ST = F.Store, ONB = F.Onboard, CT = F.Content;
var DB = ST.load();
var DEBUG = /[?&]debug=1\b/.test(location.search);
var VERSION = '1.1.0';
var offset = 0;                      // debug-only clock offset (ms)
function nowMs() { return Date.now() + offset; }

/* ================= data ================= */
var P = [
 {k:'fajr',en:'Fajr',ur:'فجر',ar:'الفجر'},
 {k:'dhuhr',en:'Dhuhr',ur:'ظہر',ar:'الظهر'},
 {k:'asr',en:'Asr',ur:'عصر',ar:'العصر'},
 {k:'maghrib',en:'Maghrib',ur:'مغرب',ar:'المغرب'},
 {k:'isha',en:'Isha',ur:'عشاء',ar:'العشاء'}
];
var JUM = {k:'dhuhr',en:'Jumu’ah',ur:'جمعہ',ar:'الجمعة'};
var PK = PR.KEYS;
var COL = {fajr:['#0894FF','#6CCBFF'],dhuhr:['#FF9004','#FFC53D'],asr:['#FF2E54','#FF7A3D'],maghrib:['#C959DD','#FF4F9A'],isha:['#5B4BFF','#9B6BFF']};
var TONE = {fajr:'dark',dhuhr:'light',asr:'light',maghrib:'light',isha:'dark'};
var WD = {en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ro:['Itwar','Peer','Mangal','Budh','Jumerat','Juma','Hafta'],ur:['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ']};
var WD1 = {en:['S','M','T','W','T','F','S'],ro:['It','Pe','Ma','Bu','Ju','Jm','Ha'],ur:['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ']};
var MO = {en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],ur:['جنوری','فروری','مارچ','اپریل','مئی','جون','جولائی','اگست','ستمبر','اکتوبر','نومبر','دسمبر']};

/* daily light lives in js/content.js (region-aware pack) */
var LIGHT = CT.LIGHT;

/* Manzilein: streak milestones. A calm card with a short dua, nothing to compare. */
var MZ = [
 {n:7,ar:'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ',ref:'Al-Baqarah 2:127',en:'Our Lord, accept this from us. You are the All-Hearing, the All-Knowing.',ur:'اے ہمارے رب! ہم سے قبول فرما، بے شک تو ہی سننے والا، جاننے والا ہے۔'},
 {n:40,ar:'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ',ref:'Ibrahim 14:40',en:'My Lord, make me one who establishes prayer, and my children too. Our Lord, accept my dua.',ur:'اے میرے رب! مجھے اور میری اولاد کو نماز قائم کرنے والا بنا۔ اے ہمارے رب! میری دعا قبول فرما۔'},
 {n:100,ar:'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',ref:'Sunan Abi Dawud 1522',en:'O Allah, help me to remember You, to thank You, and to worship You well.',ur:'اے اللہ! اپنے ذکر، اپنے شکر اور اپنی اچھی عبادت پر میری مدد فرما۔'},
 {n:365,ar:'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',ref:'Jami at-Tirmidhi 2140',en:'O Turner of hearts, keep my heart firm upon Your religion.',ur:'اے دلوں کو پھیرنے والے! میرے دل کو اپنے دین پر ثابت قدم رکھ۔'}
];

/* Circle preview (sample, coming soon) */
var MEMBERS = [
 {id:'me',n:'You',ro:'Aap',ur:'آپ',i:'',you:true},
 {id:'ammi',n:'Ammi',ur:'امی',i:'Am',done:true},
 {id:'abbu',n:'Abbu',ur:'ابو',i:'Ab',done:true},
 {id:'fatima',n:'Fatima',ur:'فاطمہ',i:'F',done:false},
 {id:'ali',n:'Ali',ur:'علی',i:'Al',done:false},
 {id:'usman',n:'Usman',ur:'عثمان',i:'U',paused:true}
];

/* ================= words ================= */
var D = {
 now:{en:'Now',ro:'Abhi',ur:'ابھی'},
 left:{en:'left',ro:'baqi',ur:'باقی'},
 inMin:{en:function(n){return 'in '+n+' min'},ro:function(n){return n+' min mein'},ur:function(n){return n+' منٹ میں'}},
 leaveNow:{en:'Leave now',ro:'Abhi niklein',ur:'ابھی نکلیں'},
 jDone:{en:'Jamaat done',ro:'Jamaat ho gayi',ur:'جماعت ہو گئی'},
 iPrayed:{en:'I prayed',ro:'Parh li',ur:'نماز پڑھ لی'},
 endsSoon:{en:'Ends soon',ro:'Waqt kam',ur:'وقت کم ہے'},
 nextIn:{en:function(p){return 'Next · '+p},ro:function(p){return 'Agli · '+p},ur:function(p){return 'اگلی · '+p}},
 prayedToday:{en:'prayed today',ro:'aaj parhi',ur:'آج پڑھیں'},
 sunrise:{en:'Sunrise',ro:'Tulu-e-aftab',ur:'طلوعِ آفتاب'},
 azan:{en:'Azan',ro:'Azan',ur:'اذان'},
 jamaat:{en:'Jamaat',ro:'Jamaat',ur:'جماعت'},
 upIn:{en:function(x){return 'in '+x},ro:function(x){return x+' mein'},ur:function(x){return x+' میں'}},
 qazaDone:{en:'Qaza prayed',ro:'Qaza parh li',ur:'قضا پڑھ لی'},
 quests:{en:'Daily quests',ro:'Aaj ke quests',ur:'آج کے مشن'},
 week:{en:'This week',ro:'Is hafte',ur:'اس ہفتے'},
 light:{en:'Daily light',ro:'Aaj ki roshni',ur:'آج کی روشنی'},
 tabToday:{en:'Today',ro:'Aaj',ur:'آج'},tabMasjid:{en:'Masjid',ro:'Masjid',ur:'مسجد'},tabCircle:{en:'Circle',ro:'Circle',ur:'حلقہ'},tabIstiqamah:{en:'Istiqamah',ro:'Istiqamat',ur:'استقامت'},tabMore:{en:'More',ro:'Mazeed',ur:'مزید'},
 sheetQ:{en:function(p){return 'How did you pray '+p+'?'},ro:function(p){return p+' kaise parhi?'},ur:function(p){return p+' کیسے پڑھی؟'}},
 alh:{en:'Alhamdulillah.',ro:'Alhamdulillah.',ur:'الحمدللہ۔'},
 qazaT:{en:function(p){return 'Making up '+p},ro:function(p){return p+' ki qaza'},ur:function(p){return p+' کی قضا'}},
 when:{en:'When',ro:'Kab',ur:'کب'},
 onTime:{en:'On time',ro:'Waqt par',ur:'وقت پر'},
 late:{en:'Late',ro:'Der se',ur:'دیر سے'},
 addMore:{en:'Add more',ro:'Mazeed',ur:'مزید شامل کریں'},
 sunnah:{en:'Sunnah prayed',ro:'Sunnat parhi',ur:'سنتیں پڑھیں'},
 focus:{en:'Focus',ro:'Tawajjuh',ur:'توجہ'},
 kh:{en:['Distracted','Okay','Present'],ro:['Bekhayal','Theek','Hazir'],ur:['بے دھیان','ٹھیک','حاضر']},
 note:{en:'Private note',ro:'Zaati note',ur:'ذاتی نوٹ'},
 save:{en:'Save',ro:'Save karein',ur:'محفوظ کریں'},
 j27:{en:'Prayer in jamaat is 27× superior to praying alone.',ro:'Jamaat ki namaz akele se 27 darje afzal hai.',ur:'جماعت کی نماز اکیلے سے 27 درجے افضل ہے۔'},
 habitNote:{en:'Falah keeps the habit. The reward is with Allah.',ro:'Falah sirf aadat ka hisaab rakhta hai. Ajr Allah ke paas hai.',ur:'فلاح صرف عادت کا حساب رکھتا ہے۔ اجر اللہ کے پاس ہے۔'},
 cont:{en:'Continue',ro:'Aage',ur:'آگے'},
 marked:{en:'Marked as prayed',ro:'Mark ho gayi',ur:'نشان لگ گیا'},
 undo:{en:'Undo',ro:'Wapas',ur:'واپس'},
 qubool:{en:'Alhamdulillah. May Allah accept it.',ro:'Alhamdulillah, Allah qubool farmaye.',ur:'الحمدللہ، اللہ قبول فرمائے۔'},
 sadaqah:{en:'Alhamdulillah. Give a little sadaqah in gratitude?',ro:'Alhamdulillah. Shukr mein kuch sadaqah kar dein?',ur:'الحمدللہ۔ شکر میں کچھ صدقہ کر دیں؟'},
 soon:{en:'Coming soon',ro:'Jald aa raha hai',ur:'جلد آ رہا ہے'}
};

/* ================= UI state (not persisted) ================= */
var S = {tab:'today',sub:null,detail:null,sheet:null,si:0,sk:null,mode:'normal',form:{},cel:null,toast:null,undo:null,justMarked:null,enter:true,scrollTo:null,draft:{},dbg:false,installEvt:null};
var C = null;   // clock context for this render

/* ================= helpers ================= */
function set() { return DB.settings; }
function profile() { if (!DB.profile) DB.profile = {name: set().name || '', gender: '', birthYear: 0, madhab: set().fiqh || 'Hanafi', habit: '', hardest: '', goals: [], country: set().country || 'PK'}; return DB.profile; }
function lang() { return set().lang; }
function t(k) { var v = D[k][lang()]; if (v === undefined) v = D[k].en; if (typeof v === 'function') return v.apply(null, [].slice.call(arguments, 1)); return v; }
function L(en, ro, ur) { var l = lang(); return l === 'ur' ? (ur || en) : l === 'ro' ? (ro || en) : en; }
function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function n2(x) { return Number(x).toLocaleString('en-US'); }
function isFriday(key) { return PR.dateOf(key).getDay() === 5; }
function pObj(i, key) { return (i === 1 && isFriday(key || C.key)) ? JUM : P[i]; }
function pn(i, key) { var p = pObj(i, key); return lang() === 'ur' ? p.ur : p.en; }
function pnEn(i, key) { return pObj(i, key).en; }
function fmt(d) { if (!(d instanceof Date)) d = new Date(d); var h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12; if (h === 0) h = 12; return h + ':' + pad(m) + ' ' + ap; }
function fmtShort(d) { return fmt(d).replace(/ (AM|PM)$/, ''); }
function hms(s) { if (s < 0) s = 0; s = Math.floor(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h + ':' + pad(m) + ':' + pad(x); }
function dur(s) { if (s < 0) s = 0; var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; }
function touch() { rev++; ST.save(); }
var rev = 0;
function hhmmToDate(key, hhmm) { var p = String(hhmm || '00:00').split(':'), d = PR.dateOf(key); d.setHours(+p[0] || 0, +p[1] || 0, 0, 0); return d; }
function calToday() { return PR.keyOf(new Date(nowMs())); }
function startKey() { return PR.prayerDay(new Date(DB.startTs)); }
function dayLabel(key, withHijri) {
 var d = PR.dateOf(key), l = lang(), wd = WD[l][d.getDay()], mo = l === 'ur' ? MO.ur[d.getMonth()] : MO.en[d.getMonth()];
 var s = l === 'en' ? wd + ' ' + d.getDate() + ' ' + mo : wd + ' ' + d.getDate() + ' ' + mo;
 if (withHijri) { var h = PR.hijri(key); if (h) s += ' · ' + h.d + ' ' + (l === 'ur' ? PR.HM.ur[h.m - 1] : PR.HM.short[h.m - 1]); }
 return s;
}
function cityName(loc) { if (loc.key === 'gps') return L('My location','Mera maqam','میرا مقام'); if (lang() === 'ur') { var c = PR.CITIES.filter(function (x) { return x.key === loc.key; })[0]; if (c) return c.ur; } return loc.name; }

/* ================= masajid ================= */
function mById(id) { for (var i = 0; i < DB.masajid.length; i++) if (DB.masajid[i].id === id) return DB.masajid[i]; return null; }
function myM() { return set().myMasjid ? mById(set().myMasjid) : null; }
function mn(m) { return lang() === 'ur' && m.ur ? m.ur : m.name; }
function jamaatAt(m, i, key) { key = key || C.key; return hhmmToDate(key, (i === 1 && isFriday(key) && m.jumuah) ? m.jumuah : m.times[i]); }
function walkTxt(m) { return m.mode === 'drive' ? L(m.w + ' min drive', m.w + ' min gaari', m.w + ' منٹ گاڑی') : L(m.w + ' min walk', m.w + ' min paidal', m.w + ' منٹ پیدل'); }

/* ================= marks + states ================= */
function getMark(key, i) { var d = DB.marks[key]; return d ? d[PK[i]] : null; }
function setMark(key, i, mk) { (DB.marks[key] = DB.marks[key] || {})[PK[i]] = mk; touch(); }
function delMark(key, i) { var d = DB.marks[key]; if (d) { delete d[PK[i]]; if (!Object.keys(d).length) delete DB.marks[key]; } touch(); }
function pauseFor(key) { for (var i = 0; i < DB.pauses.length; i++) { var p = DB.pauses[i]; if (p.from <= key && (!p.to || key <= p.to)) return p.reason; } return null; }
function activePause(reason) { for (var i = 0; i < DB.pauses.length; i++) if (DB.pauses[i].reason === reason && !DB.pauses[i].to) return DB.pauses[i]; return null; }
/* prayed | jamaat | qaza | now | upcoming | missed | untracked | excused */
function stateOf(key, i, tm) {
 var mk = getMark(key, i); if (mk) return mk.s;
 var w = PR.windows(key)[i]; tm = tm || nowMs();
 if (tm >= w.end) { if (w.end <= DB.startTs) return 'untracked'; if (pauseFor(key) === 'haiz') return 'excused'; return 'missed'; }
 if (tm >= w.start) return 'now';
 return 'upcoming';
}
function state(i) { return stateOf(C.key, i, C.t); }
function isDone(s) { return s === 'prayed' || s === 'jamaat' || s === 'qaza'; }
function doneCount(key) { var n = 0; for (var i = 0; i < 5; i++) if (isDone(stateOf(key || C.key, i, C.t))) n++; return n; }
function qazaDeadline(key, i) { if (i < 4) { var d = PR.dateOf(key); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0).getTime(); } return PR.raw(PR.addDays(key, 1)).sunrise.getTime(); }
var memo = {}, memoSig = '';
function memoCheck() { var s = rev + '|' + Math.floor(nowMs() / 60000) + '|' + PR.signature() + '|' + DB.startTs; if (s !== memoSig) { memo = {}; memoSig = s; } }
/* a day counts if all five are prayed (on time or late within the day) or made up the same day */
function dayInfo(key) {
 memoCheck(); var m = memo['d' + key]; if (m) return m;
 var cnt = 0, full = 0, tm = nowMs();
 for (var i = 0; i < 5; i++) {
  var mk = getMark(key, i), s = stateOf(key, i, tm);
  if (isDone(s)) cnt++;
  if (s === 'prayed' || s === 'jamaat' || (s === 'qaza' && mk && mk.at <= qazaDeadline(key, i))) full++;
 }
 m = {count: cnt, complete: full === 5, excused: pauseFor(key)};
 memo['d' + key] = m; return m;
}
function streakInfo() {
 memoCheck(); if (memo.streak) return memo.streak;
 var today = C.key, sk = startKey(), cur = 0, k, d, todayDone = dayInfo(today).complete;
 if (todayDone) cur = 1;
 k = PR.addDays(today, -1);
 while (k >= sk) { d = dayInfo(k); if (d.complete) cur++; else if (!d.excused) break; k = PR.addDays(k, -1); }
 var best = 0, run = 0; k = sk;
 var guard = 0;
 while (k <= today && guard++ < 4000) { d = dayInfo(k); if (d.complete) run++; else if (!d.excused && k !== today) run = 0; if (run > best) best = run; k = PR.addDays(k, 1); }
 best = Math.max(best, cur, DB.best || 0);
 if (best > (DB.best || 0)) { DB.best = best; ST.save(); }
 memo.streak = {cur: cur, best: best, todayDone: todayDone};
 return memo.streak;
}
function fajrRun() {
 var k = C.key, sk = startKey(), n = 0, first = true;
 while (k >= sk) {
  var mk = getMark(k, 0), s = stateOf(k, 0, C.t);
  if (mk && (mk.s === 'prayed' || mk.s === 'jamaat') && !mk.late) n++;
  else if (!(first && (s === 'now' || s === 'upcoming')) && !pauseFor(k)) break;
  first = false; k = PR.addDays(k, -1);
 }
 return n;
}
function jamaatWeek() {
 var k = C.key, n = 0;
 for (var g = 0; g < 7; g++) { for (var i = 0; i < 5; i++) { var mk = getMark(k, i); if (mk && mk.s === 'jamaat') n++; } if (PR.dateOf(k).getDay() === 1) break; k = PR.addDays(k, -1); }
 return n;
}
/* every unmarked prayer whose time ended becomes qaza (newest first) */
function missedList() {
 memoCheck(); if (memo.missed) return memo.missed;
 var out = [], k = C.key, sk = startKey(), g = 0;
 while (k >= sk && g++ < 4000) { for (var i = 4; i >= 0; i--) if (stateOf(k, i, C.t) === 'missed') out.push({key: k, i: i}); k = PR.addDays(k, -1); }
 memo.missed = out; return out;
}
function qazaMadeToday() {
 var tk = calToday(), n = 0;
 Object.keys(DB.marks).forEach(function (k) { var d = DB.marks[k]; PK.forEach(function (pk) { var mk = d[pk]; if (mk && mk.s === 'qaza' && PR.keyOf(new Date(mk.at)) === tk) n++; }); });
 var qs = DB.qazaSet[C.key]; if (qs) qs.forEach(function (x) { if (x) n++; });
 return n;
}
function curIndex() { for (var i = 0; i < 5; i++) if (C.t >= C.W[i].start && C.t < C.W[i].end) return i; return -1; }
function nextPrayer() { for (var i = 0; i < 5; i++) if (C.W[i].start > C.t && stateOf(C.key, i, C.t) === 'upcoming') return i; return -1; }
function nowSub() { var w = C.W[C.cur], ends = (w.end - C.t) / 1000; return {k: ends < 20 * 60 ? 'ending' : 'now', ends: ends}; }
function windowFrac() { var w = C.W[C.cur]; return Math.max(0, Math.min(1, (C.t - w.start) / (w.end - w.start))); }
function makeCtx() { var tm = nowMs(), key = PR.prayerDay(new Date(tm)); C = {t: tm, key: key, W: PR.windows(key)}; C.cur = curIndex(); }

/* ================= icons + graphics ================= */
function svg(p, s, extra) { s = s || 22; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' + (extra || '') + '>' + p + '</svg>'; }
var IC = {
 fajr:'<path d="M3 17h18"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 8v2M5.6 10.6 7 12M18.4 10.6 17 12"/><path d="M6 20.5h12"/>',
 dhuhr:'<circle cx="12" cy="9" r="4"/><path d="M12 2v1.5M12 14.5V16M5 9H3.5M20.5 9H19M7 4l1 1M17 4l-1 1M7 14l1-1M17 14l-1-1"/><path d="M3 20h18"/>',
 asr:'<circle cx="15" cy="12.5" r="3.5"/><path d="M3 20h18"/><path d="M15 5.5V7M21.5 12.5H20M19.8 7.7l-1 1M10.2 7.7l1 1"/>',
 maghrib:'<path d="M3 16h18"/><path d="M7.5 16a4.5 4.5 0 0 1 9 0"/><path d="M6 19.5h12"/><path d="M12 7.5V9M6.5 10.5l1 1M17.5 10.5l-1 1"/>',
 isha:'<path d="M15.5 4a7.5 7.5 0 1 0 5 12.4A6.2 6.2 0 0 1 15.5 4z"/><path d="M6 4.5l.6 1.4L8 6.5l-1.4.6L6 8.5l-.6-1.4L4 6.5l1.4-.6z"/>',
 sunrise:'<path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v4M9.5 8.5 12 6l2.5 2.5"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>',up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 dome:'<path d="M5 21v-8a7 6 0 0 1 14 0v8"/><path d="M12 3.5V7"/><path d="M3 21h18"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/>',
 home:'<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
 mat:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 18v-6a3 3 0 0 1 6 0v6"/>',
 users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6A5 5 0 0 1 21 20"/>',
 spark:'<path d="M12 3C12.9 8.6 15.4 11.1 21 12C15.4 12.9 12.9 15.4 12 21C11.1 15.4 8.6 12.9 3 12C8.6 11.1 11.1 8.6 12 3Z"/>',
 grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 flameo:'<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.9-8.3.4 1.8 1.4 3 2.6 3.6.2-2.6 1.4-5 3.6-6.6-.3 2.8.9 4.6 2.2 6.4 1 1.4 1.7 2.9 1.7 4.9 0 3.6-2.6 6.2-7.5 6.2z"/>',
 bookmark:'<path d="M7 4h10v17l-5-3.5L7 21z"/>',
 share:'<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 13v6.5h14V13"/>',
 pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
 book:'<path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/>',
 beads:'<circle cx="12" cy="5" r="2"/><circle cx="6" cy="10" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
 heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
 history:'<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4.5V9H8"/><path d="M12 8v4.5l3 2"/>',
 walk:'<circle cx="13" cy="4.5" r="1.8"/><path d="m10 21 2-6 3 3v3M9 12l2-4 3 1.5 2 3M7.5 11.5 9 8"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 nav:'<path d="M4 11l16-7-7 16-2-7z"/>',alert:'<path d="M12 7v6M12 16.6v.4"/>',
 shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
 ring:'<circle cx="12" cy="12" r="7"/><path d="M12 3v2.5M21 12h-2.5M12 21v-2.5M3 12h2.5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 moon:'<path d="M15.5 4a7.5 7.5 0 1 0 5 12.4A6.2 6.2 0 0 1 15.5 4z"/>',
 car:'<path d="M5 16v-4l2-5h10l2 5v4"/><path d="M4 16h16v3H4z"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 download:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
 upload:'<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 19.5h14"/>',
 phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
 star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'
};
function icon(k, s, x) { return svg(IC[k], s, x); }
function flameIcon(s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c-4.2 0-7-2.8-7-6.7 0-3.6 2.8-5.7 4.2-8.9.4 1.9 1.5 3.2 2.8 3.9.2-2.8 1.5-5.4 3.9-7.1-.3 3 1 4.9 2.4 6.9 1 1.5 1.7 3.1 1.7 5.2 0 3.9-2.8 6.7-8 6.7z" fill="url(#gFlame)"/><path d="M12 22c-1.9 0-3.2-1.3-3.2-3.1 0-1.7 1.2-2.7 1.9-4.2.3 1 .9 1.6 1.6 1.9.3-1.2.9-2.3 1.9-3 .1 1.6.8 2.4 1.3 3.3.4.7.7 1.4.7 2.3 0 1.6-1.4 2.8-4.2 2.8z" fill="#FFE7A3" opacity=".9"/></svg>'; }
function archIcon(s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 44 44" aria-hidden="true"><path d="M11 37V21a11 11 0 0 1 22 0v16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="22" cy="29" r="3.6" fill="url(#gSig)"/></svg>'; }
function defs() {
 return '<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="gSig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0894FF"/><stop offset=".38" stop-color="#C959DD"/><stop offset=".7" stop-color="#FF2E54"/><stop offset="1" stop-color="#FF9004"/></linearGradient><linearGradient id="gFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF2E54"/><stop offset=".6" stop-color="#FF9004"/><stop offset="1" stop-color="#FFC53D"/></linearGradient></defs></svg>';
}
function arcPt(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function arcD(cx, cy, r, a0, a1) { var p0 = arcPt(cx, cy, r, a0), p1 = arcPt(cx, cy, r, a1), lg = (a1 - a0) > 180 ? 1 : 0; return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + lg + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2); }
function sigStops() { return '<stop offset="0" stop-color="#0894FF"/><stop offset=".38" stop-color="#C959DD"/><stop offset=".7" stop-color="#FF2E54"/><stop offset="1" stop-color="#FF9004"/>'; }
/* the day ring: five prayer segments */
function ringSVG(o) {
 var sz = o.size, sw = o.sw, c = sz / 2, r = c - sw / 2 - (o.pad === undefined ? 4 : o.pad), gap = o.gap || 8, pre = o.pre, st = [0,1,2,3,4].map(state);
 var h = '<svg class="ring" width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" aria-hidden="true"><defs>';
 for (var i = 0; i < 5; i++) { var a0 = i * 72 + gap / 2, a1 = (i + 1) * 72 - gap / 2, p0 = arcPt(c, c, r, a0), p1 = arcPt(c, c, r, a1), k = P[i].k; h += '<linearGradient id="' + pre + i + '" gradientUnits="userSpaceOnUse" x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + p1[0].toFixed(1) + '" y2="' + p1[1].toFixed(1) + '"><stop offset="0" stop-color="' + COL[k][0] + '"/><stop offset="1" stop-color="' + COL[k][1] + '"/></linearGradient>'; }
 if (o.glow) h += '<filter id="' + pre + 'f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="' + (sw * 0.42).toFixed(1) + '"/></filter>';
 h += '</defs>';
 for (var j = 0; j < 5; j++) {
  var b0 = j * 72 + gap / 2, b1 = (j + 1) * 72 - gap / 2, d = arcD(c, c, r, b0, b1), s = st[j], nw = o.newSeg === j ? ' drawnew' : '';
  h += '<path d="' + d + '" fill="none" stroke="var(--cloud2)" stroke-width="' + sw + '" stroke-linecap="round"/>';
  if (s === 'prayed' || s === 'jamaat') {
   if (o.glow) h += '<path class="seg' + nw + '" pathLength="1" style="--sd:' + (j * 90) + 'ms" d="' + d + '" fill="none" stroke="url(#' + pre + j + ')" stroke-width="' + sw + '" stroke-linecap="round" filter="url(#' + pre + 'f)" opacity=".55"/>';
   h += '<path class="seg' + nw + '" pathLength="1" style="--sd:' + (j * 90) + 'ms" d="' + d + '" fill="none" stroke="url(#' + pre + j + ')" stroke-width="' + sw + '" stroke-linecap="round"/>';
   if (s === 'jamaat' && o.dots) { var mid = arcPt(c, c, r, (b0 + b1) / 2); h += '<circle cx="' + mid[0].toFixed(1) + '" cy="' + mid[1].toFixed(1) + '" r="' + (sw * 0.15).toFixed(1) + '" fill="#fff"/>'; }
  } else if (s === 'qaza') { h += '<path class="seg' + nw + '" pathLength="1" d="' + d + '" fill="none" stroke="url(#' + pre + j + ')" stroke-width="' + sw + '" stroke-linecap="round" opacity=".42"/>'; }
  else if (s === 'missed') { h += '<path d="' + d + '" pathLength="1" fill="none" stroke="var(--miss)" stroke-width="' + Math.max(2, sw * 0.26).toFixed(1) + '" stroke-linecap="round" stroke-dasharray=".015 .045"/>'; }
  else if (s === 'now' && j === C.cur) {
   var fr = Math.max(0.05, windowFrac()), e1 = b0 + (b1 - b0) * fr, hp = arcPt(c, c, r, e1);
   h += '<path d="' + arcD(c, c, r, b0, e1) + '" fill="none" stroke="url(#' + pre + j + ')" stroke-width="' + sw + '" stroke-linecap="round"/>';
   h += '<circle cx="' + hp[0].toFixed(1) + '" cy="' + hp[1].toFixed(1) + '" r="' + (sw * 0.3).toFixed(1) + '" fill="#fff"/>';
  }
 }
 return h + '</svg>';
}
function bloom() { return '<i class="bloom b1"></i>'; }
function ribbonSVG(pre, hh) { hh = hh || 360; var d = 'M-30 ' + (hh * 0.3).toFixed(0) + ' C 70 ' + (hh * 0.02).toFixed(0) + ', 150 ' + (hh * 0.92).toFixed(0) + ', 235 ' + (hh * 0.62).toFixed(0) + ' S 360 ' + (hh * 0.08).toFixed(0) + ', 430 ' + (hh * 0.34).toFixed(0);
 return '<svg class="ribbon" viewBox="0 0 390 ' + hh + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + pre + 'rg" x1="0" x2="1">' + sigStops() + '</linearGradient><filter id="' + pre + 'rb" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs><path class="rl" pathLength="1" d="' + d + '" fill="none" stroke="url(#' + pre + 'rg)" stroke-width="12" filter="url(#' + pre + 'rb)" opacity=".75"/><path class="rl" pathLength="1" d="' + d + '" fill="none" stroke="url(#' + pre + 'rg)" stroke-width="2.6"/></svg>'; }
function initial() { var n = (set().name || '').trim(); return n ? esc(n.charAt(0).toUpperCase()) : ''; }
function avatarBtn(sz, asSpan) {
 var tag = asSpan ? 'span' : 'button', ini = initial();
 return '<' + tag + (asSpan ? '' : ' type="button" data-act="goMore" aria-label="' + esc(L('Open More','Mazeed kholein','مزید کھولیں')) + '"') + ' class="me' + (asSpan ? '' : ' press') + '" style="width:' + sz + 'px;height:' + sz + 'px"><b>' + (ini || archIcon(Math.round(sz * 0.62))) + '</b></' + tag + '>';
}

/* ================= render ================= */
var root = document.getElementById('app');
function screenKey() { return S.tab + '|' + (S.detail || '') + '|' + (S.sub || ''); }
function applyChrome() {
 var dark = !!set().dark, ur = lang() === 'ur';
 root.className = 'screen' + (dark ? ' dark' : '') + (ur ? ' ur' : '');
 root.setAttribute('dir', ur ? 'rtl' : 'ltr');
 document.documentElement.setAttribute('lang', ur ? 'ur' : 'en');
 document.documentElement.setAttribute('dir', ur ? 'rtl' : 'ltr');
 document.documentElement.classList.toggle('dk', dark);
 var tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.setAttribute('content', dark ? '#0A0A0A' : '#FFFFFF');
}
/* While setup is unfinished, js/onboard.js owns the screen. The masjid sheet can
   still open over it, so the last onboarding step reuses the real editor. */
function renderOnboard() {
 applyChrome();
 var h = defs() + '<div class="content anim">' + ONB.screen() + '</div>';
 if (S.sheet) h += '<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(sheetLabel()) + '">' + sheet().replace('<div class="grab"></div>', '<div class="grabz" data-grab="1"><div class="grab"></div></div>') + '</div>';
 if (S.toast) h += '<div class="toast" role="status"><span>' + esc(S.toast.msg) + '</span></div>';
 if (DEBUG) h += debugPanel();
 root.innerHTML = h;
 root.dataset.key = 'onb|' + ONB.step() + '|' + (S.sheet || '');
}
function render() {
 makeCtx();
 if (ONB.active()) { S.enter = false; return renderOnboard(); }
 var oldC = root.querySelector('.content'), key = screenKey(), same = root.dataset.key === key, top = (oldC && same && !S.enter) ? oldC.scrollTop : 0, enter = !same || S.enter;
 /* A sheet that was already open stays put: no slide-up replay, same scroll position. */
 var oldSh = root.querySelector('.sheet'), stay = !!(S.sheet && S._open === S.sheet && oldSh), shTop = stay ? oldSh.scrollTop : 0;
 S._open = S.sheet || null;
 S.enter = false;
 applyChrome();
 var h = defs();
 h += '<div class="content' + (enter ? ' anim' : '') + '"><main class="scr">' + tabBody() + '</main></div>' + (S.tab === 'masjid' && S.detail ? '' : '<i class="topfade" aria-hidden="true"></i>') + tabbar();
 if (S.cel) h += celebration();
 if (S.sheet) h += '<div class="scrim' + (stay ? ' stay' : '') + '" data-act="closeSheet"></div><div class="sheet' + (stay ? ' stay' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(sheetLabel()) + '">' + sheet().replace('<div class="grab"></div>', '<div class="grabz" data-grab="1"><div class="grab"></div></div>') + '</div>';
 if (S.toast) h += '<div class="toast" role="status"><span>' + esc(S.toast.msg) + '</span>' + (S.toast.undo ? '<button type="button" data-act="undo">' + t('undo') + '</button>' : '') + '</div>';
 if (DEBUG) h += debugPanel();
 root.innerHTML = h; root.dataset.key = key;
 var c = root.querySelector('.content'); if (c && top) c.scrollTop = top;
 if (stay && shTop) { var nsh = root.querySelector('.sheet'); if (nsh) nsh.scrollTop = shTop; }
 if (S.scrollTo && c) { var se = root.querySelector(S.scrollTo); S.scrollTo = null; if (se) c.scrollTo({top: Math.max(0, se.offsetTop - 120), behavior: 'smooth'}); }
 S.justMarked = null;
 F.Notify.schedule(C.W);
}
function tabBody() { if (S.tab === 'today') return today(); if (S.tab === 'masjid') return masjidTab(); if (S.tab === 'circle') return circleTab(); if (S.tab === 'istiqamah') return istiqamahTab(); return moreTab(); }
function tabbar() {
 var tabs = [['today','sunrise',t('tabToday')],['masjid','dome',t('tabMasjid')],['circle','users',t('tabCircle')],['istiqamah','spark',t('tabIstiqamah')],['more','grid',t('tabMore')]], h = '<nav class="tabbar" aria-label="Main">';
 var dot = missedList().length > 0;
 tabs.forEach(function (x) { var on = S.tab === x[0]; h += '<button type="button" class="tab' + (on ? ' on' : '') + '" data-act="tab" data-arg="' + x[0] + '"' + (on ? ' aria-current="page"' : '') + '><span class="tic">' + icon(x[1], 21) + '</span><span>' + x[2] + '</span>' + (x[0] === 'istiqamah' && dot && !on ? '<i class="tdot" aria-label="' + esc(L('Qaza to make up','Qaza baqi','قضا باقی')) + '"></i>' : '') + '</button>'; });
 return h + '</nav>';
}

/* ================= TODAY ================= */
function inTxt(mins) { return mins < 60 ? t('inMin', mins) : t('upIn', dur(mins * 60)); }
/* Slim home header: who you are, what day it is, the streak, you.
   The old giant streak block and the five-capsule strip are gone — prayer status
   is shown in exactly one place now, the prayer times card. */
function homeHead() {
 var st = streakInfo(), nm = (set().name || '').trim();
 var greet = nm ? L('Assalamu alaikum, ', 'Assalamu alaikum, ', 'السلام علیکم، ') + esc(nm) : L('Assalamu alaikum', 'Assalamu alaikum', 'السلام علیکم');
 var h = '<header class="hhead rise" style="--i:0">';
 h += '<span class="hlogo" aria-hidden="true">' + archIcon(34) + '</span>';
 h += '<span class="grow"><span class="hgreet">' + greet + '</span><span class="hdate">' + esc(dayLabel(C.key, true)) + '</span></span>';
 h += '<button type="button" class="strk chip press" data-act="tab" data-arg="istiqamah" aria-label="' + esc(st.cur + ' ' + L('day streak. Open Istiqamah', 'din ka silsila. Istiqamat kholein', 'دن کا سلسلہ۔ استقامت کھولیں')) + '"><span class="fl">' + flameIcon(17) + '</span><b class="num">' + st.cur + '</b></button>';
 h += avatarBtn(44);
 return h + '</header>';
}
/* one short line, and only while it actually helps */
function helperLine() {
 var i, miss = -1, untracked = false;
 for (i = 0; i < 5; i++) { var s = state(i); if (s === 'missed' && miss < 0) miss = i; if (s === 'untracked') untracked = true; }
 if (miss >= 0) return '<p class="goal rise" style="--i:1">' + L('Make up <b>' + esc(pnEn(miss)) + '</b> today to keep your streak.', 'Aaj <b>' + esc(pnEn(miss)) + ' ki qaza</b> parh lein, silsila mehfooz rahega.', 'آج <b>' + esc(pn(miss)) + ' کی قضا</b> پڑھ لیں، سلسلہ محفوظ رہے گا۔') + '</p>';
 if (untracked) return '<p class="goal rise" style="--i:1">' + L('Mark what you prayed earlier today.', 'Aaj jo pehle parhi, mark kar lein.', 'آج جو پہلے پڑھی، نشان لگا لیں۔') + '</p>';
 if (pauseFor(C.key)) return '<p class="goal rise" style="--i:1">' + L('<b>Paused today.</b> Your streak is protected.', '<b>Aaj waqfa hai.</b> Silsila mehfooz hai.', '<b>آج وقفہ ہے۔</b> سلسلہ محفوظ ہے۔') + '</p>';
 return '';
}
function doneLabel(i) {
 var s = state(i), mk = getMark(C.key, i), how;
 if (isDone(s)) { how = mk.s === 'jamaat' ? L('prayed in jamaat','jamaat se parh li','جماعت سے پڑھ لی') : mk.s === 'qaza' ? L('qaza prayed','qaza parh li','قضا پڑھ لی') : L('prayed','parh li','پڑھ لی'); return '<p class="lab ok mono">' + icon('check', 14) + esc(pn(i)) + ' ' + how + '</p>'; }
 if (s === 'missed') return '<p class="lab mono" style="color:var(--miss)">' + icon('alert', 14) + esc(pn(i)) + ' ' + L('missed · added to qaza','reh gayi · qaza mein','رہ گئی · قضا میں') + '</p>';
 return '<p class="lab mono" style="color:var(--ink2)">' + icon('sunrise', 14) + t('sunrise') + ' <span class="num">' + fmt(PR.raw(C.key).sunrise) + '</span></p>';
}
/* one tappable line: your masjid's jamaat for this prayer, or an invite to add it.
   This replaces the three stacked info rows of v1.0. */
function jamaatLine(j) {
 var m = myM(), chev = icon('chev', 15, 'class="flip" style="color:var(--ink3);flex:none"'), h = '<div class="jwrap">';
 if (!m) {
  h += '<button type="button" class="jline press" data-act="editMasjid" data-arg=""><span class="jic">' + icon('dome', 17) + '</span><span class="grow"><b>' + L('Add your masjid', 'Apni masjid shamil karein', 'اپنی مسجد شامل کریں') + '</b><small>' + L('Its five jamaat times', 'Jamaat ke paanch waqt', 'جماعت کے پانچ اوقات') + '</small></span>' + chev + '</button>';
 } else {
  if (j < 0) j = 0;
  var jt = jamaatAt(m, j), jin = Math.ceil((jt - C.t) / 60000), leave = jin - m.w, right;
  if (jin <= 0) right = '<span class="ir">' + t('jDone') + '</span>';
  else if (leave <= 0) right = '<span class="ir go p-' + P[j].k + '"><i class="livedot"></i>' + t('leaveNow') + '</span>';
  else right = '<span class="ir num">' + inTxt(jin) + '</span>';
  h += '<button type="button" class="jline press" data-act="tab" data-arg="masjid"><span class="jic">' + icon('dome', 17) + '</span><span class="grow"><b>' + t('jamaat') + ' <span class="num">' + fmt(jt) + '</span> · ' + esc(mn(m)) + '</b><small>' + esc(pn(j)) + ' · ' + walkTxt(m) + '</small></span>' + right + chev + '</button>';
 }
 if (!set().locNoteDismissed) h += '<button type="button" class="jlink press" data-act="goSettings">' + icon('pin', 13) + L('Times for ', 'Waqt: ', 'اوقات: ') + esc(cityName(set().loc)) + '</button>';
 return h + '</div>';
}
function nowCard() {
 var i = C.cur, m = myM(), h;
 if (i < 0 || isDone(state(i))) {
  var nx = nextPrayer(), lab = doneLabel(i < 0 ? 0 : i);
  if (nx >= 0) { var np = pObj(nx);
   h = '<section class="nowc rest p-' + P[nx].k + ' rise" style="--i:2" aria-label="' + esc(L('Next prayer','Agli namaz','اگلی نماز')) + '"><div class="nrow"><div>' + lab + '<h1 class="nname"><small>' + L('Next','Agli','اگلی') + '</small>' + esc(pn(nx)) + ' <span class="ar">' + np.ar + '</span></h1></div><span class="ntile pgr" aria-hidden="true">' + icon(P[nx].k, 26) + '</span></div>';
   h += '<p class="count"><span class="num" data-live="cdn">' + hms((C.W[nx].start - C.t) / 1000) + '</span><small>' + L('to azan','azan mein','اذان میں') + '</small></p>';
   h += '<p class="wlab" style="margin-top:16px"><span>' + t('azan') + ' <b class="num">' + fmt(C.W[nx].start) + '</b></span><span>' + L('Ends','Khatam','ختم') + ' <b class="num">' + fmt(C.W[nx].end) + '</b></span></p>';
   return h + jamaatLine(nx) + '</section>';
  }
  var dc = doneCount(), all = dc === 5, k = P[i < 0 ? 0 : i].k;
  h = '<section class="nowc rest p-' + k + ' rise" style="--i:2" aria-label="' + esc(t('tabToday')) + '"><div class="nrow"><div>' + lab + '<h1 class="nname">' + (all ? L('All five prayed.','Paanchon parh li.','پانچوں پڑھ لیں۔') : L(dc + ' of 5 today.','Aaj 5 mein se ' + dc + '.','آج 5 میں سے ' + dc + '۔')) + '</h1></div><span class="ntile pgr" aria-hidden="true">' + icon('check', 26) + '</span></div><p class="nnote">' + (all ? L('Day complete. Alhamdulillah.','Din mukammal. Alhamdulillah.','دن مکمل۔ الحمدللہ') : L('Make up what you missed to complete the day.','Jo reh gayi, uski qaza parh kar din mukammal karein.','جو رہ گئی، اس کی قضا پڑھ کر دن مکمل کریں۔')) + '</p>';
  h += '<p class="wlab"><span>' + L('Fajr tomorrow','Kal Fajr','کل فجر') + ' <b class="num">' + fmt(C.W[4].end) + '</b></span></p>';
  return h + jamaatLine(0) + '</section>';
 }
 var p = pObj(i), k2 = P[i].k, ns = nowSub(), end = ns.k === 'ending';
 h = '<section class="nowc p-' + k2 + (end ? ' ending' : '') + ' rise" style="--i:2" aria-label="' + esc(L('Current prayer','Abhi ki namaz','موجودہ نماز')) + '">';
 h += '<div class="nrow"><div><p class="lab mono"><i class="livedot"></i>' + (end ? t('endsSoon') : t('now')) + '</p><h1 class="nname">' + esc(pn(i)) + ' <span class="ar">' + p.ar + '</span></h1></div><span class="ntile pgr" aria-hidden="true">' + icon(k2, 26) + '</span></div>';
 h += '<p class="count"><span class="num" data-live="cd">' + hms(ns.ends) + '</span><small>' + t('left') + '</small></p>';
 h += '<div class="wbar" aria-hidden="true"><i data-live="wbar" style="width:' + (windowFrac() * 100).toFixed(2) + '%"></i></div>';
 h += '<p class="wlab"><span>' + t('azan') + ' <b class="num">' + fmt(C.W[i].start) + '</b></span><span>' + L('Ends','Khatam','ختم') + ' <b class="num">' + fmt(C.W[i].end) + '</b></span></p>';
 h += '<button type="button" class="cta full press" data-act="openMark" data-i="' + i + '">' + icon('check', 20) + '<span>' + t('iPrayed') + '</span></button>';
 return h + jamaatLine(i) + '</section>';
}
/* the one place prayer status is shown: icon, name, status chip, time */
function trow(i) {
 var p = pObj(i), s = state(i), m = myM(), mk = getMark(C.key, i), node, cls = s, chip = '', sub = '', w = C.W[i];
 if (s === 'now') {
  cls = nowSub().k; node = '<span class="node now">' + icon(P[i].k, 17) + '</span>';
  chip = '<span class="tchip now">' + (cls === 'ending' ? t('endsSoon') : t('now')) + '</span>';
  sub = m ? t('jamaat') + ' <span class="num">' + fmt(jamaatAt(m, i)) + '</span>' : L('Ends','Khatam','ختم') + ' <span class="num">' + fmt(w.end) + '</span>';
 } else if (s === 'jamaat') {
  var mm = mk.masjid ? mById(mk.masjid) : null; node = '<span class="node done">' + icon('check', 16) + '</span>';
  chip = '<span class="tchip dn">' + icon('check', 12) + t('jamaat') + '</span>';
  sub = esc(mk.where === 'home' ? L('at home','ghar par','گھر پر') : mm ? mn(mm) : L('at the masjid','masjid mein','مسجد میں')) + (mk.late ? ' · ' + t('late') : '');
 } else if (s === 'prayed') {
  node = '<span class="node done">' + icon('check', 16) + '</span>';
  chip = '<span class="tchip dn">' + icon('check', 12) + L('Prayed','Parh li','پڑھ لی') + '</span>';
  sub = mk.late ? t('late') : '';
 } else if (s === 'qaza') {
  node = '<span class="node qz">' + icon('check', 16) + '</span>';
  chip = '<span class="tchip qz">' + L('Qaza','Qaza','قضا') + '</span>';
 } else if (s === 'missed') {
  node = '<span class="node miss">' + icon('alert', 16) + '</span>';
  chip = '<span class="tchip miss">' + L('Missed','Reh gayi','رہ گئی') + '</span>';
  sub = '<span class="misst">' + L('Tap to make up','Qaza ke liye tap karein','قضا کے لیے ٹیپ کریں') + '</span>';
 } else if (s === 'untracked') {
  node = '<span class="node up">' + icon(P[i].k, 17) + '</span>';
  chip = '<span class="tchip up">' + L('Before you started','Shuru se pehle','آغاز سے پہلے') + '</span>';
 } else if (s === 'excused') {
  node = '<span class="node up">' + icon('shield', 16) + '</span>';
  chip = '<span class="tchip up">' + L('Paused','Waqfa','وقفہ') + '</span>';
 } else {
  node = '<span class="node up">' + icon(P[i].k, 17) + '</span>';
  if (m) sub = t('jamaat') + ' <span class="num">' + fmt(jamaatAt(m, i)) + '</span>';
 }
 var name = '<span class="tname">' + esc(pn(i)) + ' <span class="ar">' + p.ar + '</span></span>';
 return '<button type="button" class="trow p-' + P[i].k + ' st-' + cls + (S.justMarked === i ? ' flash' : '') + '" data-act="cardTap" data-i="' + i + '">' + node +
  '<span class="grow">' + name + (sub ? '<span class="ttime">' + sub + '</span>' : '') + '</span>' + chip +
  '<span class="tright num">' + fmt(w.start) + '</span></button>';
}
function fiqhLabel() {
 var f = set().fiqh || 'Hanafi';
 if (f === 'Jafari') return L('Ja’fari','Jafari','جعفری');
 if (f === 'Maliki') return L('Maliki','Maliki','مالکی');
 if (f === 'Hanbali') return L('Hanbali','Hanbali','حنبلی');
 if (f === 'Shafii' || set().madhab === 'Shafi') return L('Shafi’i','Shafi','شافعی');
 return L('Hanafi','Hanafi','حنفی');
}
function timesCard() {
 var comb = !!set().combined;
 var h = '<div class="sechead rise" style="--i:4"><h2>' + L('Prayer times','Namaz ke waqt','نماز کے اوقات') + '</h2><span class="mpill">' + esc(dayLabel(C.key, true)) + '</span></div><section class="sec card tl' + (comb ? ' comb' : '') + ' rise" style="--i:4">';
 for (var i = 0; i < 5; i++) { h += trow(i); if (i === 0) h += '<div class="sunrow"><span class="nodesp">' + icon('sunrise', 16) + '</span><span>' + t('sunrise') + '</span><span class="tright num">' + fmt(PR.raw(C.key).sunrise) + '</span></div>'; }
 h += '</section>';
 if (comb) h += '<p class="calcnote mono">' + L('Zuhr + Asr and Maghrib + Isha may be prayed together. Falah still tracks all five.','Zuhr+Asr aur Maghrib+Isha mila kar parhi ja sakti hain. Falah phir bhi paanchon ginta hai.','ظہر اور عصر، مغرب اور عشاء ملا کر پڑھی جا سکتی ہیں۔ فلاح پھر بھی پانچوں گنتا ہے۔') + '</p>';
 h += '<p class="calcnote mono">' + esc(cityName(set().loc)) + ' · ' + esc(fiqhLabel()) + ' ' + L('Asr','Asr','عصر') + ' · ' + esc(methodShort()) + '</p>';
 return h;
}
function methodShort() { var m = set().method; return m === 'Karachi' ? 'Karachi' : m === 'MuslimWorldLeague' ? 'MWL' : m === 'UmmAlQura' ? 'Umm al-Qura' : m === 'MoonsightingCommittee' ? 'Moonsighting' : m === 'NorthAmerica' ? 'ISNA' : m; }
function quests() {
 var jam = false; for (var i = 0; i < 5; i++) { var mk = getMark(C.key, i); if (mk && mk.s === 'jamaat') jam = true; }
 return [{id:'jamaat',done:jam},{id:'qaza',done:qazaMadeToday() > 0},{id:'read',done:!!DB.read[C.key]}];
}
function questTitle(q) { if (q.id === 'jamaat') return L('Pray one prayer in jamaat','Ek namaz jamaat se parhein','ایک نماز جماعت سے پڑھیں'); if (q.id === 'qaza') return L('Make up 1 qaza','1 qaza parhein','ایک قضا پڑھیں'); return L('Read today’s light','Aaj ki roshni parhein','آج کی روشنی پڑھیں'); }
function questSub(q) { if (q.id === 'jamaat') return L('Masjid or home, with others','Masjid ya ghar, saath mil kar','مسجد یا گھر، مل کر'); if (q.id === 'qaza') return L('From your qaza list or plan','Qaza list ya plan se','قضا فہرست یا پلان سے'); return L('One hadith, 30 seconds','Ek hadith, 30 second','ایک حدیث، 30 سیکنڈ'); }
/* quests are rows that take you somewhere, not checkboxes. No points. */
function questsCard(ix) {
 ix = ix || 5;
 var qs = quests(), done = qs.filter(function (q) { return q.done; }).length, chev = icon('chev', 16, 'class="flip" style="color:var(--ink3);flex:none"'), h = '<div class="sechead rise" style="--i:' + ix + '"><h2>' + t('quests') + '</h2><span class="mpill"><span class="num">' + done + ' / 3</span></span></div><section class="sec card qcard2 rise" style="--i:' + ix + '">';
 qs.forEach(function (q) { var inner = '<span class="qdot">' + (q.done ? icon('check', 14) : '') + '</span><span class="grow"><span class="qtitle">' + esc(questTitle(q)) + '</span><span class="qsub">' + esc(questSub(q)) + '</span></span>';
  h += q.done ? '<div class="qr on">' + inner + '</div>' : '<button type="button" class="qr press" data-act="quest" data-arg="' + q.id + '">' + inner + chev + '</button>'; });
 return h + '</section>';
}
/* region pack + nothing heavy on the user's very first day */
function lightOf(key) { var d = PR.dateOf(key), start = new Date(d.getFullYear(), 0, 0), doy = Math.floor((d - start) / 864e5); return CT.pick(set().country, doy, key === startKey()); }
function lightCard(ix) {
 ix = ix || 6;
 var lt = lightOf(C.key), rd = !!DB.read[C.key], sv = DB.saved.indexOf(lt.id) >= 0;
 var h = '<div class="sechead rise" style="--i:' + ix + '"><h2>' + t('light') + '</h2><span class="mpill">' + esc(lt.ref) + '</span></div><section class="sec card lightc rise" style="--i:' + ix + '"><span class="qmark grad" aria-hidden="true">“</span>';
 h += '<p class="hen"' + (lang() === 'ro' ? '' : ' lang="en" dir="ltr"') + '>' + esc(lang() === 'ro' ? (lt.ro || lt.en) : lt.en) + '</p><p class="hur" lang="ur">' + esc(lt.ur) + '</p>';
 h += '<div class="lactions">' + (rd ? '<span class="sbtn on">' + icon('check', 15) + L('Read','Parh li','پڑھ لی') + '</span>' : '<button type="button" class="sbtn dark press" data-act="readLight">' + L('Mark as read','Parh li','پڑھ لی') + '</button>') + '<button type="button" class="sbtn press' + (sv ? ' on' : '') + '" data-act="saveLight" aria-pressed="' + sv + '">' + icon('bookmark', 15) + (sv ? L('Saved','Mehfooz','محفوظ') : t('save')) + '</button><button type="button" class="sbtn press" data-act="shareLight" aria-label="' + esc(L('Share','Share','شیئر')) + '">' + icon('share', 15) + '</button></div>';
 return h + '</section>';
}
/* ---- optional home sections: user picks which and in what order (More → Customise home) ---- */
var HOME_LABEL = {
 light: function () { return L('Daily light','Aaj ki roshni','آج کی روشنی'); },
 quests: function () { return L('Daily quests','Aaj ke quests','آج کے مشن'); },
 qaza: function () { return L('Qaza reminder','Qaza ki yaad dahani','قضا کی یاد دہانی'); },
 nextGlance: function () { return L('Next prayer at a glance','Agli namaz ek nazar mein','اگلی نماز ایک نظر میں'); },
 week: function () { return L('This week’s progress','Is hafte ki raftaar','اس ہفتے کی رفتار'); }
};
var HOME_DESC = {
 light: function () { return L('One hadith or ayah a day','Roz ek hadith ya ayat','روز ایک حدیث یا آیت'); },
 quests: function () { return L('Three small things to aim for','Teen chhoti cheezein','تین چھوٹی چیزیں'); },
 qaza: function () { return L('How many prayers are waiting','Kitni namazein baqi hain','کتنی نمازیں باقی ہیں'); },
 nextGlance: function () { return L('Name, time and how long left','Naam, waqt aur kitna baqi','نام، وقت اور کتنا باقی'); },
 week: function () { return L('Seven days, complete or not','Saat din, mukammal ya nahi','سات دن، مکمل یا نہیں'); }
};
function qazaCardHome(ix) {
 var ml = missedList().length, plan = DB.qazaPlan, left = plan ? plan.left.reduce(function (a, b) { return a + b; }, 0) : 0;
 var h = '<div class="sechead rise" style="--i:' + ix + '"><h2>' + L('Qaza','Qaza','قضا') + '</h2><span class="mpill">' + L('Private','Zaati','ذاتی') + '</span></div>';
 h += '<button type="button" class="sec card hqz rise press" style="--i:' + ix + '" data-act="goQaza"><span class="iic">' + icon('history', 20) + '</span><span class="grow"><span class="it">' + (ml ? n2(ml) + ' ' + L('to make up','baqi','باقی') : L('Nothing to make up','Koi qaza nahi','کوئی قضا نہیں')) + '</span><span class="is">' + (plan ? n2(left) + ' ' + L('old prayers in your plan','purani namazein plan mein','پرانی نمازیں پلان میں') : L('Alhamdulillah','Alhamdulillah','الحمدللہ')) + '</span></span>' + icon('chev', 16, 'class="flip" style="color:var(--ink3);flex:none"') + '</button>';
 return h;
}
function nextGlanceCard(ix) {
 var nx = nextPrayer(), i = nx >= 0 ? nx : 0, p = pObj(i), when = nx >= 0 ? C.W[i].start : C.W[4].end;
 var mins = Math.max(0, Math.ceil((when - C.t) / 60000));
 var h = '<div class="sechead rise" style="--i:' + ix + '"><h2>' + L('Next','Agli','اگلی') + '</h2><span class="mpill">' + esc(inTxt(mins)) + '</span></div>';
 h += '<section class="sec card hng p-' + P[i].k + ' rise" style="--i:' + ix + '"><span class="ntile pgr" aria-hidden="true">' + icon(P[i].k, 22) + '</span><span class="grow"><span class="it">' + esc(pn(i)) + ' <span class="ar">' + p.ar + '</span></span><span class="is">' + t('azan') + ' <span class="num">' + fmt(when) + '</span></span></span><b class="num hngt">' + fmt(when) + '</b></section>';
 return h;
}
function weekCard(ix) {
 var keys = weekKeys(), l = lang();
 var h = '<div class="sechead rise" style="--i:' + ix + '"><h2>' + t('week') + '</h2><span class="mpill">' + keys.filter(function (k) { return dayInfo(k).complete; }).length + ' / 7</span></div>';
 h += '<section class="sec card hwk rise" style="--i:' + ix + '">';
 keys.forEach(function (k) {
  var inf = dayInfo(k), cls = inf.complete ? 'full' : inf.excused ? 'pause' : inf.count ? 'part' : 'none';
  h += '<span class="hwd ' + cls + '"><i style="--f:' + (inf.count / 5 * 100).toFixed(0) + '%"></i><small>' + WD1[l][PR.dateOf(k).getDay()] + '</small></span>';
 });
 return h + '</section>';
}
function homeSection(k, ix) {
 if (k === 'light') return lightCard(ix);
 if (k === 'quests') return questsCard(ix);
 if (k === 'qaza') return qazaCardHome(ix);
 if (k === 'nextGlance') return nextGlanceCard(ix);
 if (k === 'week') return weekCard(ix);
 return '';
}
function homeCfg() { var s = set(); if (!s.home) s.home = {order: ST.HOME_SECTIONS.slice(), hidden: []}; return s.home; }
function today() {
 var cfg = homeCfg(), h = homeHead() + helperLine() + nowCard() + timesCard(), ix = 5;
 cfg.order.forEach(function (k) { if (cfg.hidden.indexOf(k) >= 0) return; h += homeSection(k, ix++); });
 h += '<button type="button" class="homelink press" data-act="goHome">' + icon('gear', 14) + L('Customise home','Home set karein','ہوم ترتیب دیں') + '</button>';
 return h;
}

/* ================= MASJID ================= */
function mapSVG(m) {
 var you = [205, 168], pin = m ? [m.x * 3.66, m.y * 2.32] : null;
 var h = '<svg class="mapsvg" viewBox="0 0 366 232" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="routeG" x1="0" y1="1" x2="1" y2="0">' + sigStops() + '</linearGradient><filter id="routeB" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>';
 h += '<rect width="366" height="232" fill="var(--cloud)"/><rect x="236" y="14" width="104" height="70" rx="16" fill="var(--parkc)"/><rect x="18" y="150" width="70" height="46" rx="12" fill="var(--parkc)"/>';
 h += '<path d="M-10 214 C 90 192, 180 232, 380 196" stroke="var(--waterc)" stroke-width="14" fill="none"/>';
 h += '<g stroke="var(--streetc)" stroke-linecap="round" fill="none"><path d="M-10 62 L380 50" stroke-width="12"/><path d="M-10 138 L380 130" stroke-width="9"/><path d="M72 -10 L60 240" stroke-width="9"/><path d="M168 -10 L176 240" stroke-width="13"/><path d="M292 -10 L302 240" stroke-width="8"/><path d="M-10 236 L236 -10" stroke-width="6"/><path d="M110 100 L240 96" stroke-width="5"/></g>';
 if (pin) { var d = 'M' + you[0] + ' ' + you[1] + ' C ' + you[0] + ' ' + ((you[1] + pin[1]) / 2).toFixed(0) + ', ' + pin[0].toFixed(0) + ' ' + ((you[1] + pin[1]) / 2 + 12).toFixed(0) + ', ' + pin[0].toFixed(0) + ' ' + (pin[1] + 6).toFixed(0);
  h += '<path d="' + d + '" stroke="url(#routeG)" stroke-width="10" fill="none" stroke-linecap="round" opacity=".5" filter="url(#routeB)"/><path class="route" d="' + d + '" stroke="url(#routeG)" stroke-width="4.5" fill="none" stroke-linecap="round"/>'; }
 return h + '</svg>';
}
function timeChips(m) {
 var h = '<div class="tchips">';
 for (var i = 0; i < 5; i++) { var k = P[i].k, s = state(i), nx = i === C.cur && !isDone(s); h += '<span class="tc p-' + k + (nx ? ' nx tone-' + TONE[k] : '') + (isDone(s) ? ' dn' : '') + '"><i></i><b>' + esc(pn(i)) + '</b><span class="num">' + fmtShort(jamaatAt(m, i)) + '</span></span>'; }
 return h + '</div>';
}
function mapsHref(m) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(m.name + (m.area ? ', ' + m.area : '') + ', ' + set().loc.name); }
function masjidTab() {
 if (S.detail) { var dm = mById(S.detail); if (dm) return masjidDetail(dm); S.detail = null; }
 var m = myM(), i = C.cur >= 0 && !isDone(state(C.cur)) ? C.cur : nextPrayer(), h;
 if (i < 0) i = 0;
 var k = P[i].k;
 h = '<header class="phead rise" style="--i:0"><div><span class="mpill"><i class="d"></i>' + esc(cityName(set().loc)) + '</span><h1 class="ptitle">' + L('Masajid','Masajid','مساجد') + '<span class="slant grad">.</span></h1></div><button type="button" class="rbtn press" data-act="editMasjid" data-arg="" aria-label="' + esc(L('Add a masjid','Masjid shamil karein','مسجد شامل کریں')) + '">' + icon('plus', 20) + '</button></header>';
 h += '<section class="sec card mapcard rise" style="--i:1" aria-label="' + esc(L('Your masajid (illustration)','Aap ki masajid','آپ کی مساجد')) + '">' + mapSVG(m);
 DB.masajid.forEach(function (x) { var mine = m && x.id === m.id; h += '<button type="button" class="pin' + (mine ? ' mine' : '') + '" style="left:' + x.x + '%;top:' + x.y + '%" data-act="detail" data-arg="' + esc(x.id) + '" aria-label="' + esc(x.name) + '"><span class="pb">' + icon('dome', mine ? 22 : 18) + '</span><span class="ps"></span></button>'; });
 h += '<span class="youdot" style="left:56%;top:72%" aria-hidden="true"></span>' + (m ? '<span class="mapchip">' + icon(m.mode === 'drive' ? 'car' : 'walk', 16) + '<b class="num">' + m.w + ' min</b> ' + L('to','tak','تک') + ' ' + esc(mn(m)) + '</span>' : '') + '</section>';
 if (m) {
  var jt = jamaatAt(m, i), jin = Math.ceil((jt - C.t) / 60000), leave = jin - m.w, cd = isDone(state(i));
  h += '<section class="sec card mym rise p-' + k + '" style="--i:2"><div class="mymtop"><span class="dtile">' + icon('dome', 26) + '</span><div class="grow"><span class="mpill"><i class="d"></i>' + L('My masjid','Meri masjid','میری مسجد') + '</span><h3>' + esc(mn(m)) + '</h3><p class="mymsub">' + (m.dist ? esc(m.dist) + ' · ' : '') + walkTxt(m) + '</p></div></div>';
  if (m.sample) h += '<p class="samplenote">' + icon('info', 15) + '<span>' + L('Sample times. Tap Edit times to match your masjid.','Sample waqt hain. Apni masjid ke mutabiq Edit karein.','نمونے کے اوقات ہیں۔ اپنی مسجد کے مطابق تبدیل کریں۔') + '</span></p>';
  h += '<div class="nextj"><div><p class="mono">' + L('Next jamaat','Agli jamaat','اگلی جماعت') + ' · ' + esc(pn(i)) + '</p><p class="njt num">' + (jin > 0 && !cd ? jin + '<small>min</small>' : '<small>' + (cd ? L('Prayed','Parh li','پڑھ لی') : t('jDone')) + '</small>') + '</p></div><div class="njr">' + (jin > 0 && !cd ? (leave <= 0 ? '<span class="leave urgent">' + t('leaveNow') + '</span>' : '<span class="leave">' + L('Leave in','Niklein','نکلیں') + ' ' + leave + ' min</span>') : '') + '<p class="num">' + fmt(jt) + '</p></div></div>';
  h += timeChips(m) + '<div class="mymacts"><a class="btn2 dark press" href="' + esc(mapsHref(m)) + '" target="_blank" rel="noopener">' + icon('nav', 16) + L('Directions','Rasta','راستہ') + '</a><button type="button" class="btn2 press" data-act="editMasjid" data-arg="' + esc(m.id) + '">' + icon('edit', 16) + L('Edit times','Waqt badlein','اوقات بدلیں') + '</button></div></section>';
 } else {
  h += '<section class="sec card mym rise" style="--i:2"><div class="mymtop"><span class="dtile">' + icon('dome', 26) + '</span><div class="grow"><span class="mpill"><i class="d"></i>' + L('My masjid','Meri masjid','میری مسجد') + '</span><h3>' + L('Not set yet','Abhi set nahi','ابھی طے نہیں') + '</h3><p class="mymsub">' + L('Add the masjid you pray at and its five jamaat times. Today uses them to tell you when to leave.','Jis masjid mein parhte hain uske jamaat ke waqt likhein. Aaj ki screen batayegi kab niklein.','جس مسجد میں پڑھتے ہیں اس کی جماعت کے اوقات لکھیں۔ آج کی اسکرین بتائے گی کب نکلیں۔') + '</p></div></div><button type="button" class="cta full press" data-act="editMasjid" data-arg="">' + icon('plus', 18) + '<span>' + L('Add my masjid','Apni masjid shamil karein','اپنی مسجد شامل کریں') + '</span></button></section>';
 }
 var others = DB.masajid.filter(function (x) { return !m || x.id !== m.id; });
 if (others.length) h += '<div class="sechead rise" style="--i:3"><h2>' + L('Other masajid','Doosri masajid','دیگر مساجد') + '</h2><span class="mpill">' + others.length + ' ' + L('saved','mehfooz','محفوظ') + '</span></div>';
 others.forEach(function (x, n) {
  h += '<section class="sec card mcard rise p-' + k + '" style="--i:' + (4 + n) + '"><button type="button" class="mlrow" data-act="detail" data-arg="' + esc(x.id) + '"><span class="dt2">' + icon('dome', 22) + '</span><span class="grow"><span class="mlname" style="display:block">' + esc(mn(x)) + (x.sample ? ' <span class="tag">' + L('Sample','Sample','نمونہ') + '</span>' : '') + '</span><span class="mlsub" style="display:block">' + esc(x.area || '') + '</span></span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button><div class="mlbot"><span class="pchip"><i></i>' + esc(pn(i)) + ' <span class="num">' + fmt(jamaatAt(x, i)) + '</span></span><span class="gchip">' + icon(x.mode === 'drive' ? 'car' : 'walk', 14) + (x.dist ? esc(x.dist) : x.w + ' min') + '</span><button type="button" class="linkb" data-act="setMasjid" data-arg="' + esc(x.id) + '">' + L('Set as mine','Meri masjid','میری مسجد بنائیں') + '</button></div></section>';
 });
 return h;
}
var DOME = '<path d="M62 210V128h106v82"/><path d="M70 128c0-48 90-48 90 0"/><path d="M115 82V64"/><path d="M121 52a7 7 0 1 1-6-9 5.5 5.5 0 0 0 6 9z"/><path d="M28 210V96l9-16 9 16v114"/><path d="M184 210V96l9-16 9 16v114"/><path d="M32 120h10M188 120h10M32 150h10M188 150h10"/><path d="M98 210v-34a17 17 0 0 1 34 0v34"/><path d="M74 150h10M146 150h10"/>';
function domeArt(k) { var c = COL[k]; return '<svg class="domeart neon2" viewBox="0 0 230 210" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="dmg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient><filter id="dmf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs><g stroke="url(#dmg)" stroke-width="6" opacity=".5" filter="url(#dmf)">' + DOME + '</g><g stroke="url(#dmg)" stroke-width="2">' + DOME + '</g></svg>'; }
function masjidDetail(m) {
 var i = C.cur >= 0 ? C.cur : Math.max(0, nextPrayer()), k = P[i].k, mine = set().myMasjid === m.id;
 var h = '<div class="dhero p-' + k + ' rise" style="--i:0">' + bloom() + domeArt(k) + '<button type="button" class="backc glass press" data-act="detailBack" aria-label="' + esc(L('Back to masajid','Wapas','واپس')) + '">' + icon('back', 20, 'class="flip"') + '</button><div class="dh"><span class="gpill glass">' + icon(m.mode === 'drive' ? 'car' : 'walk', 13) + (m.dist ? esc(m.dist) + ' · ' : '') + walkTxt(m) + '</span><h1>' + esc(mn(m)) + '</h1><p>' + esc(m.area || '') + '</p></div></div>';
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Jamaat times','Jamaat ke waqt','جماعت کے اوقات') + '</h2><span class="mpill">' + (m.sample ? L('Sample','Sample','نمونہ') : L('Set by you','Aap ne likhe','آپ نے لکھے')) + '</span></div><section class="sec card ttable rise" style="--i:1">';
 for (var j = 0; j < 5; j++) { var nx = j === i && !isDone(state(j)); h += '<div class="ttr p-' + P[j].k + (nx ? ' nx' : '') + '"><i></i><span>' + esc(lang() === 'ur' ? P[j].ur : P[j].en) + '</span>' + (nx ? '<span class="nxt mono">' + L('Next','Agli','اگلی') + '</span>' : '') + '<b class="num">' + fmt(hhmmToDate(C.key, m.times[j])) + '</b></div>'; }
 h += '<div class="ttr p-dhuhr"><i></i><span>' + esc(lang() === 'ur' ? JUM.ur : JUM.en) + '</span><b class="num">' + (m.jumuah ? fmt(hhmmToDate(C.key, m.jumuah)) : '—') + '</b></div></section>';
 h += '<section class="sec stack rise" style="--i:2;display:flex;flex-direction:column;gap:8px;margin-top:14px">' + (mine ? '<span class="btn2" style="cursor:default">' + icon('check', 16) + L('Your masjid','Aap ki masjid','آپ کی مسجد') + '</span>' : '<button type="button" class="cta full press" data-act="setMasjid" data-arg="' + esc(m.id) + '"><span>' + L('Set as my masjid','Meri masjid banayein','میری مسجد بنائیں') + '</span></button>');
 h += '<button type="button" class="btn2 press" data-act="editMasjid" data-arg="' + esc(m.id) + '">' + icon('edit', 16) + L('Edit times','Waqt badlein','اوقات بدلیں') + '</button><a class="btn2 press" href="' + esc(mapsHref(m)) + '" target="_blank" rel="noopener">' + icon('nav', 16) + L('Directions in Maps','Maps mein rasta','نقشے میں راستہ') + '</a>' + (!mine ? '<button type="button" class="btn2 press danger" data-act="delMasjid" data-arg="' + esc(m.id) + '">' + icon('trash', 16) + L('Remove','Hata dein','ہٹا دیں') + '</button>' : '') + '</section>';
 if ((m.fac && m.fac.length) || m.phone) { h += '<section class="sec card soft rise" style="--i:3;padding:16px 18px"><p class="mono" style="color:var(--ink3)">' + L('Facilities','Sahooliat','سہولیات') + '</p><div class="facs">'; (m.fac || []).forEach(function (f) { h += '<span class="gchip">' + esc(f) + '</span>'; }); h += '</div>' + (m.phone ? '<p style="font-size:13px;color:var(--ink2);margin-top:12px">' + L('Contact','Rabta','رابطہ') + ' <span class="num">' + esc(m.phone) + '</span></p>' : '') + '</section>'; }
 return h;
}

/* ================= CIRCLE (coming soon preview) ================= */
function circleTab() {
 var meDone = streakInfo().todayDone;
 var h = '<header class="phead rise" style="--i:0"><div><span class="mpill"><i class="d"></i>' + t('soon') + '</span><h1 class="ptitle">' + L('Ghar wale','Ghar wale','گھر والے') + '<span class="slant grad">.</span></h1></div></header>';
 h += '<section class="sec card soft soonc rise" style="--i:1"><span class="iic">' + icon('users', 20) + '</span><div class="grow"><p class="it">' + L('Coming soon — family circle','Jald aa raha hai — family circle','جلد آ رہا ہے — خاندانی حلقہ') + '</p><p class="is">' + L('Pray together with your family. This is a preview with sample people. No accounts yet, nothing leaves your phone.','Ghar walon ke saath. Yeh sirf preview hai, sample logon ke saath. Abhi koi account nahi, kuch bhi phone se bahar nahi jata.','گھر والوں کے ساتھ۔ یہ صرف نمونہ ہے۔ ابھی کوئی اکاؤنٹ نہیں، کچھ بھی فون سے باہر نہیں جاتا۔') + '</p></div></section>';
 h += '<div class="preview" aria-label="' + esc(L('Preview','Preview','نمونہ')) + '"><span class="prevtag mono">' + L('Preview','Preview','نمونہ') + '</span>';
 h += '<section class="sec coop ink tone-dark rise" style="--i:2">' + ribbonSVG('cp', 300) + '<span class="gpill glass">' + icon('users', 13) + L('Together this week','Is hafte saath','اس ہفتے ساتھ') + '</span><p class="coopn num">23<small>/42</small></p><p class="coopsub">' + L('days completed together this week','is hafte saath mukammal din','اس ہفتے ساتھ مکمل دن') + '</p><div class="coopbar"><i style="width:55%"></i></div></section>';
 h += '<div class="sechead rise" style="--i:3"><h2>' + L('Today','Aaj','آج') + '</h2><span class="mpill">' + L('No ranks · only “day complete”','No ranks','کوئی رینک نہیں') + '</span></div><section class="sec card mlist rise" style="--i:3">';
 MEMBERS.forEach(function (mb) {
  var done = mb.you ? meDone : mb.done, name = mb.you ? (set().name || L(mb.n, mb.ro, mb.ur)) : (lang() === 'ur' ? mb.ur : mb.n), ini = mb.you ? (initial() || 'F') : mb.i, act;
  if (mb.paused) act = '';
  else if (done) act = '<span class="react" aria-disabled="true">' + icon('heart', 14) + 'MashaAllah</span>';
  else act = mb.you ? '' : '<button type="button" class="nudge" disabled>' + L('Nudge','Yaad dilayen','یاد دلائیں') + '</button>';
  h += '<div class="mrow"><span class="mav' + (mb.paused ? ' paused' : '') + (done ? ' full' : '') + '" style="width:48px;height:48px"><b>' + ini + '</b></span><div class="grow"><p class="mn">' + esc(name) + (mb.you && set().name ? ' <span class="tag">' + L('You','Aap','آپ') + '</span>' : '') + '</p><p class="mstreak">' + (mb.paused ? L('Paused','Waqfa','وقفہ') : done ? icon('check', 13) + L('Day complete','Din mukammal','دن مکمل') : L('Not yet','Abhi nahi','ابھی نہیں')) + '</p></div>' + act + '</div>';
 });
 h += '</section></div>';
 h += '<section class="sec card soft priv rise" style="--i:4">' + icon('shield', 20) + '<span>' + L('When it comes, your circle will see only “day complete”. Never which prayer, qaza, notes, pauses or location.','Jab aayega, circle sirf “din mukammal” dekhega. Kaunsi namaz, qaza, notes, waqfa ya maqam kabhi nahi.','جب آئے گا، حلقہ صرف “دن مکمل” دیکھے گا۔ کون سی نماز، قضا، نوٹس، وقفہ یا مقام کبھی نہیں۔') + '</span></section>';
 return h;
}

/* ================= ISTIQAMAH ================= */
function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function starPath(x, y, s) { return 'M' + x.toFixed(1) + ' ' + (y - s).toFixed(1) + ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + s).toFixed(1) + ' ' + y.toFixed(1) + ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + s).toFixed(1) + ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x - s).toFixed(1) + ' ' + y.toFixed(1) + ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y - s).toFixed(1) + 'Z'; }
function skyMonth() {
 var hm = PR.hijriMonthKeys(C.key);
 if (hm && hm.keys.length >= 28) return {keys: hm.keys, label: (lang() === 'ur' ? PR.HM.ur[hm.m - 1] : PR.HM.en[hm.m - 1]) + ' ' + hm.y};
 var d = PR.dateOf(C.key), first = new Date(d.getFullYear(), d.getMonth(), 1, 12), keys = [];
 while (first.getMonth() === d.getMonth()) { keys.push(PR.keyOf(first)); first.setDate(first.getDate() + 1); }
 return {keys: keys, label: MO.en[d.getMonth()] + ' ' + d.getFullYear()};
}
/* each day of the Hijri month is a star; brightness = prayers completed that day */
function skySVG(o) {
 o = o || {};
 var mo = skyMonth(), cols = ['#6CCBFF', '#FFC53D', '#FF7A3D', '#FF4F9A', '#9B6BFF'], sk = startKey(), full = 0, past = 0;
 var h = '<svg viewBox="0 0 340 206" role="img" aria-label="' + esc(mo.label) + '"><defs><radialGradient id="moonG" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#FFFBEA"/><stop offset="1" stop-color="#E6D3A0"/></radialGradient><radialGradient id="moonGl"><stop offset="0" stop-color="#FFF0C8" stop-opacity=".5"/><stop offset="1" stop-color="#FFF0C8" stop-opacity="0"/></radialGradient><linearGradient id="skyL" x1="0" x2="1">' + sigStops() + '</linearGradient></defs>';
 for (var s = 0; s < 46; s++) h += '<circle cx="' + (rnd(s + 200) * 340).toFixed(0) + '" cy="' + (rnd(s + 400) * 206).toFixed(0) + '" r="' + (0.5 + rnd(s + 600) * 0.9).toFixed(1) + '" fill="#fff" opacity="' + (0.15 + rnd(s + 800) * 0.35).toFixed(2) + '"/>';
 h += '<circle cx="292" cy="44" r="44" fill="url(#moonGl)"/><circle cx="292" cy="44" r="21" fill="url(#moonG)"/><circle cx="285" cy="38" r="3.6" fill="#D9C48C" opacity=".55"/><circle cx="298" cy="51" r="2.6" fill="#D9C48C" opacity=".5"/><circle cx="296" cy="35" r="1.6" fill="#D9C48C" opacity=".5"/>';
 var pos = []; for (var d = 0; d < mo.keys.length; d++) { var col = d % 6, row = Math.floor(d / 6); pos.push([24 + col * 42 + (rnd(d) * 16 - 8), 26 + row * 38 + (rnd(d + 50) * 14 - 7)]); }
 var info = mo.keys.map(function (k) { return k > C.key || k < sk ? null : dayInfo(k); });
 var path = '';
 for (d = 1; d < mo.keys.length; d++) if (info[d] && info[d - 1] && info[d].complete && info[d - 1].complete) path += 'M' + pos[d - 1][0].toFixed(1) + ' ' + pos[d - 1][1].toFixed(1) + ' L' + pos[d][0].toFixed(1) + ' ' + pos[d][1].toFixed(1) + ' ';
 if (path) h += '<path d="' + path + '" fill="none" stroke="url(#skyL)" stroke-width="1.2" opacity=".6"/>';
 for (d = 0; d < mo.keys.length; d++) {
  var x = pos[d][0], y = pos[d][1], k = mo.keys[d], inf = info[d], c = cols[d % 5], isT = k === C.key, nw = isT && o.fresh ? ' skynew' : '';
  if (inf && inf.complete) full++;
  if (inf && !isT) past++;
  if (isT) {
   var dc = inf ? inf.count : 0;
   if (inf && inf.complete) h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="11" fill="' + c + '" opacity=".22"/><path class="twk' + nw + '" d="' + starPath(x, y, 8) + '" fill="' + c + '"/>';
   else h += '<circle class="spinslow" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="12" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 3.5"/><path d="' + starPath(x, y, 2.5 + dc * 1.1) + '" fill="#fff"/>';
   h += '<text x="' + (x + 15).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" font-family="Geist Mono,monospace" font-size="9" fill="#fff" opacity=".8">' + L('TODAY','AAJ','آج') + '</text>';
  }
  else if (!inf) h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.7" fill="#fff" opacity=".28"/>';
  else if (inf.complete) h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10" fill="' + c + '" opacity=".18"/><path class="twk" style="animation-delay:-' + (rnd(d) * 3).toFixed(1) + 's" d="' + starPath(x, y, 7.5) + '" fill="' + c + '"/>';
  else if (inf.excused && !inf.count) h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="none" stroke="#fff" stroke-width="1" opacity=".45"/>';
  else if (inf.count) h += '<path d="' + starPath(x, y, 2.4 + inf.count * 0.9) + '" fill="' + c + '" opacity="' + (0.35 + inf.count * 0.1).toFixed(2) + '"/>';
  else h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.2" fill="#fff" opacity=".4"/>';
 }
 h += '</svg>';
 return {svg: h, full: full, days: past + 1, label: mo.label};
}
function weekKeys() { var out = []; for (var n = 6; n >= 0; n--) out.push(PR.addDays(C.key, -n)); return out; }
function heatmap(keys) {
 var l = lang(), h = '<div class="hgrid"><span></span>';
 keys.forEach(function (k, ix) { h += '<span class="hd' + (ix === 6 ? ' td' : '') + '">' + WD1[l][PR.dateOf(k).getDay()] + '</span>'; });
 for (var r = 0; r < 5; r++) { var kk = P[r].k; h += '<span class="rl">' + esc(lang() === 'ur' ? P[r].ur : P[r].en) + '</span>';
  keys.forEach(function (k) { var s = k < startKey() && !getMark(k, r) ? 'untracked' : stateOf(k, r, C.t); var c = {prayed:'p',jamaat:'j',qaza:'q',missed:'m',now:'n',upcoming:'f',untracked:'f',excused:'x'}[s]; h += '<span class="hc p-' + kk + ' ' + c + '"></span>'; }); }
 h += '</div><div class="legend"><span><i style="background:linear-gradient(135deg,#FF2E54,#FF7A3D)"></i>' + L('Prayed','Parh li','پڑھ لی') + '</span><span><i style="background:linear-gradient(135deg,#FF2E54,#FF7A3D);box-shadow:inset 0 0 0 3px #FF2E54,inset 0 0 0 6px #fff"></i>' + t('jamaat') + '</span><span><i style="box-shadow:inset 0 0 0 2px #FF2E54"></i>' + L('Qaza made up','Qaza ada','قضا ادا') + '</span><span><i style="box-shadow:inset 0 0 0 2px #C2413A"></i>' + L('Missed','Reh gayi','رہ گئی') + '</span></div>';
 return h;
}
function onTimeRows(keys) { var out = [], avail = 0; for (var r = 0; r < 5; r++) { var n = 0; keys.forEach(function (k) { var mk = getMark(k, r), s = stateOf(k, r, C.t); if (mk && (mk.s === 'prayed' || mk.s === 'jamaat') && !mk.late) n++; if (s !== 'upcoming' && s !== 'untracked' && s !== 'excused' && s !== 'now') avail++; else if (s === 'now' && mk) avail++; }); out.push(n); } out.avail = avail; return out; }
function manzilFor(n) { for (var i = 0; i < MZ.length; i++) if (MZ[i].n === n) return MZ[i]; return null; }
function manzilCard() {
 var st = streakInfo(), h = '<div class="sechead rise" style="--i:4"><h2>' + L('Manzilein','Manzilein','منزلیں') + '</h2><span class="mpill">' + L('Milestones','Manzilein','سنگِ میل') + '</span></div><section class="sec card mzc rise" style="--i:4">';
 MZ.forEach(function (z) {
  var got = st.best >= z.n || DB.manzilSeen.indexOf(z.n) >= 0, pr = Math.min(1, st.cur / z.n), inner = '<span class="mzn num">' + z.n + '</span><span class="grow"><span class="it">' + z.n + ' ' + L('days','din','دن') + '</span><span class="is">' + (got ? L('Reached · Alhamdulillah','Mil gayi · Alhamdulillah','حاصل · الحمدللہ') : (z.n - st.cur) + ' ' + L('days to go','din baqi','دن باقی')) + '</span>' + (got ? '' : '<span class="mzbar"><i style="width:' + (pr * 100).toFixed(1) + '%"></i></span>') + '</span>';
  h += got ? '<button type="button" class="mzrow got press" data-act="viewManzil" data-arg="' + z.n + '">' + inner + '<span class="mzck">' + icon('check', 14) + '</span></button>' : '<div class="mzrow">' + inner + '</div>';
 });
 return h + '</section>';
}
function istiqamahTab() {
 if (S.sub === 'qaza') return qazaScreen();
 var st = streakInfo(), keys = weekKeys(), ot = onTimeRows(keys), tot = ot.reduce(function (a, b) { return a + b; }, 0), sky = skySVG();
 var h = '<header class="phead rise" style="--i:0"><div><span class="mpill"><i class="d"></i>' + L('Steadfast, day by day','Din ba din, saabit qadam','دن بہ دن، ثابت قدم') + '</span><h1 class="ptitle">' + t('tabIstiqamah') + '<span class="slant grad">.</span></h1></div></header>';
 h += '<div class="bento rise" style="--i:1"><button type="button" class="btile big press" data-act="toast" data-msg="' + esc(L('Best streak: ','Behtareen silsila: ','بہترین سلسلہ: ') + st.best) + '"><span class="bflame">' + flameIcon(74) + '</span><span><b class="num">' + st.cur + '</b><small>' + L('day streak · best ' + st.best, 'din ka silsila · best ' + st.best, 'دن کا سلسلہ · بہترین ' + st.best) + '</small></span></button><div class="btile"><span class="bic" style="color:var(--asrT)">' + icon('dome', 22) + '</span><span><b class="num">' + jamaatWeek() + '</b><small>' + L('jamaat this week','is hafte jamaat','اس ہفتے جماعت') + '</small></span></div><div class="btile"><span class="bic" style="color:var(--fajrT)">' + icon('fajr', 22) + '</span><span><b class="num">' + fajrRun() + '</b><small>' + L('Fajr on time in a row','Fajr waqt par musalsal','فجر وقت پر مسلسل') + '</small></span></div></div>';
 h += '<div class="sechead rise" style="--i:2"><h2>' + L('Your sky','Aap ka aasman','آپ کا آسمان') + '</h2><span class="mpill">' + esc(sky.label) + '</span></div><section class="sec skyc rise" style="--i:2">' + sky.svg + '<p class="skycap"><span>' + (sky.full ? L('Every full day lights a star.','Har poora din ek sitara.','ہر مکمل دن ایک ستارہ۔') : L('Pray all five and today’s star lights up.','Paanchon parhein, aaj ka sitara roshan hoga.','پانچوں پڑھیں، آج کا ستارہ روشن ہو گا۔')) + '</span><span class="num">' + sky.full + ' / ' + sky.days + '</span></p></section>';
 h += manzilCard();
 h += '<div class="sechead rise" style="--i:5"><h2>' + t('week') + '</h2><span class="mpill"><span class="num">' + (ot.avail ? Math.round(tot / ot.avail * 100) : 0) + '%</span> ' + L('on time','waqt par','وقت پر') + '</span></div><section class="sec card heat rise" style="--i:5">' + heatmap(keys) + '</section>';
 h += '<div class="sechead rise" style="--i:6"><h2>' + L('On time, by prayer','Waqt par, har namaz','وقت پر، ہر نماز') + '</h2><span class="mpill">' + L('Last 7 days','Pichle 7 din','پچھلے 7 دن') + '</span></div><section class="sec card bars rise" style="--i:6">';
 for (var r = 0; r < 5; r++) h += '<div class="brow p-' + P[r].k + '"><span>' + esc(lang() === 'ur' ? P[r].ur : P[r].en) + '</span><span class="bar"><i style="width:' + (ot[r] / 7 * 100).toFixed(0) + '%"></i></span><span class="num">' + ot[r] + '/7</span></div>';
 /* one gentle line from the user's own answer in setup, never a daily guilt message */
 var hp = profile().hardest, hi = -1;
 for (var z = 0; z < 5; z++) if (P[z].k === hp) hi = z;
 if (hi >= 0) h += '<p class="bonus" style="margin-top:4px">' + icon(P[hi].k, 18) + '<span class="grow"><b>' + esc(lang() === 'ur' ? P[hi].ur : P[hi].en) + ' ' + L('is your hardest.','sab se mushkil hai.','سب سے مشکل ہے۔') + '</b> ' + L('You’re ','Aap ','آپ ') + '<b class="num">' + ot[hi] + '</b> ' + L('of 7 this week.','/7 is hafte.','/7 اس ہفتے۔') + '</span></p>';
 else if (tot > 0) { var low = ot.indexOf(Math.min.apply(null, ot.slice(0, 5)));
  h += '<p class="bonus" style="margin-top:4px">' + icon(P[low].k, 18) + '<span class="grow"><b>' + esc(lang() === 'ur' ? P[low].ur : P[low].en) + ' ' + L('is your hardest.','sab se mushkil hai.','سب سے مشکل ہے۔') + '</b> ' + (low === 0 ? L('Try sleeping 30 min earlier this week.','Is hafte 30 min pehle soyein.','اس ہفتے 30 منٹ پہلے سوئیں۔') : L('Pick one fixed spot in your day for it.','Iske liye din mein ek waqt pakka kar lein.','اس کے لیے دن میں ایک وقت پکا کر لیں۔')) + '</span></p>'; }
 h += '</section>';
 var ml = missedList().length, plan = DB.qazaPlan, left = plan ? plan.left.reduce(function (a, b) { return a + b; }, 0) : 0;
 h += '<button type="button" class="sec card qzcard rise press" style="--i:7" data-act="sub" data-arg="qaza">' + qzRing(60, 8) + '<span class="grow"><span class="mono" style="color:var(--ink3);display:block">' + L('Qaza · private','Qaza · zaati','قضا · ذاتی') + '</span><b class="num" style="font-size:26px;font-weight:500;letter-spacing:-.05em;display:block;margin-top:4px">' + n2(ml) + ' <span style="font-size:14px;color:var(--ink2);letter-spacing:0">' + L('to make up','baqi','باقی') + '</span></b><span style="font-size:13px;color:var(--ink2)">' + (plan ? n2(left) + ' ' + L('old prayers in your plan','purani namazein plan mein','پرانی نمازیں پلان میں') : L('Add an old-qaza plan (optional)','Purani qaza ka plan (ikhtiyari)','پرانی قضا کا پلان (اختیاری)')) + '</span></span>' + icon('chev', 20, 'class="flip" style="color:var(--ink3)"') + '</button>';
 h += '<p class="foot mono">' + t('habitNote') + '</p>';
 return h;
}
function qzRing(sz, sw) { var plan = DB.qazaPlan, pct = 0; if (plan) { var tt = plan.total.reduce(function (a, b) { return a + b; }, 0), lf = plan.left.reduce(function (a, b) { return a + b; }, 0); pct = tt ? 1 - lf / tt : 0; } else pct = missedList().length ? 0 : 1; var c = sz / 2, r = c - sw / 2, Cc = 2 * Math.PI * r; return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" aria-hidden="true" style="flex:none"><circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="var(--cloud2)" stroke-width="' + sw + '"/>' + (pct > 0 ? '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="url(#gSig)" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + (Cc * pct).toFixed(1) + ' ' + Cc.toFixed(1) + '" transform="rotate(-90 ' + c + ' ' + c + ')"/>' : '') + '</svg>'; }
function qazaScreen() {
 var ml = missedList(), plan = DB.qazaPlan;
 var h = '<header class="phead rise" style="--i:0;align-items:flex-start;flex-direction:column"><button type="button" class="backbtn" data-act="sub" data-arg="">' + icon('back', 20, 'class="flip"') + t('tabIstiqamah') + '</button><h1 class="ptitle" style="margin-top:6px">' + L('Qaza','Qaza','قضا') + '<span class="slant grad">.</span></h1></header>';
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Recent','Haal ki','حال کی') + '</h2><span class="mpill"><span class="num">' + ml.length + '</span></span></div><section class="sec card mlist rise" style="--i:1">';
 if (!ml.length) h += '<p class="empty">' + L('Nothing to make up. Alhamdulillah. A prayer you don’t mark by its end time shows up here.','Koi qaza nahi. Alhamdulillah. Jo namaz waqt khatam hone tak mark na ho, yahan aa jati hai.','کوئی قضا نہیں۔ الحمدللہ۔ جو نماز وقت ختم ہونے تک نشان نہ لگے، یہاں آ جاتی ہے۔') + '</p>';
 ml.slice(0, 60).forEach(function (q) { h += '<div class="mrow p-' + P[q.i].k + '"><span class="fdot">' + icon(P[q.i].k, 17) + '</span><div class="grow"><p class="mn">' + esc(pn(q.i, q.key)) + '</p><p class="mstreak">' + esc(dayLabel(q.key)) + '</p></div><button type="button" class="nudge press" data-act="qazaOpen" data-arg="' + q.key + '|' + q.i + '">' + L('Prayed','Parh li','پڑھ لی') + '</button></div>'; });
 if (ml.length > 60) h += '<p class="empty">+' + (ml.length - 60) + ' ' + L('older','purani','پرانی') + '</p>';
 h += '</section>';
 h += '<div class="sechead rise" style="--i:2"><h2>' + L('Old qaza plan','Purani qaza ka plan','پرانی قضا کا پلان') + '</h2><span class="mpill">' + L('Private, never shared','Zaati','ذاتی') + '</span></div>';
 if (!plan || S.form.editPlan) {
  h += '<section class="sec card planform rise" style="--i:2"><p class="is" style="margin:0 0 4px">' + L('Prayers from before you started Falah. Estimate how long, and make up one set a day. Witr is not counted here.','Falah se pehle ki namazein. Andaza lagayein kitna arsa, aur roz ek set parhein. Witr shamil nahi.','فلاح سے پہلے کی نمازیں۔ اندازہ لگائیں کتنا عرصہ، اور روز ایک سیٹ پڑھیں۔ وتر شامل نہیں۔') + '</p><div class="frow"><label class="lbl" for="qy">' + L('Years','Saal','سال') + '</label><input id="qy" class="field num" type="number" inputmode="numeric" min="0" max="80" data-bind="qy" value="' + esc(S.draft.qy || '') + '" placeholder="0"></div><div class="frow"><label class="lbl" for="qm">' + L('Months','Mahine','مہینے') + '</label><input id="qm" class="field num" type="number" inputmode="numeric" min="0" max="11" data-bind="qm" value="' + esc(S.draft.qm || '') + '" placeholder="0"></div><button type="button" class="cta full press" data-act="savePlan"><span>' + L('Save plan','Plan save karein','پلان محفوظ کریں') + '</span></button>' + (plan ? '<button type="button" class="tbtn press" data-act="cancelPlan">' + L('Cancel','Rehne dein','منسوخ') + '</button>' : '') + '</section>';
 } else {
  var tt = plan.total.reduce(function (a, b) { return a + b; }, 0), lf = plan.left.reduce(function (a, b) { return a + b; }, 0), pct = tt ? Math.round((1 - lf / tt) * 100) : 100, days = Math.max.apply(null, plan.left), yrs = Math.floor(days / 365), mos = Math.round((days - yrs * 365) / 30.4);
  h += '<section class="sec card qzhero rise" style="--i:2"><div class="qzring">' + qzRing(196, 16) + '<div class="pct"><b class="num">' + pct + '%</b><span class="mono" style="color:var(--ink3)">' + L('made up','ada','ادا') + '</span></div></div><p class="qzleft num">' + n2(lf) + '</p><p style="color:var(--ink2);font-size:14px;margin-top:6px">' + L('old prayers left','purani namazein baqi','پرانی نمازیں باقی') + '</p><div class="qzchips">';
  for (var i = 0; i < 5; i++) h += '<span class="tc p-' + P[i].k + '"><i></i><b>' + esc(lang() === 'ur' ? P[i].ur : P[i].en) + '</b><span class="num">' + n2(plan.left[i]) + '</span></span>';
  h += '</div>' + (days > 0 ? '<p class="bonus" style="margin-top:14px">' + icon('history', 18) + '<span class="grow">' + L('At 1 set a day you finish in about','Roz 1 set se takreeban','روز 1 سیٹ سے تقریباً') + ' <b>' + (yrs ? yrs + ' ' + L('years','saal','سال') + ' ' : '') + mos + ' ' + L('months','mahine','مہینے') + '</b>. InshaAllah.</span></p>' : '') + '<button type="button" class="tbtn press" data-act="editPlan">' + L('Edit plan','Plan badlein','پلان بدلیں') + '</button></section>';
  h += '<div class="sechead rise" style="--i:3"><h2>' + L('Today’s set','Aaj ka set','آج کا سیٹ') + '</h2><span class="mpill">' + L('Tap each one you pray','Jo parhein us par tap','جو پڑھیں اس پر ٹیپ') + '</span></div><section class="sec card ttiles rise" style="--i:3">';
  var qs = DB.qazaSet[C.key] || [false, false, false, false, false];
  for (var j = 0; j < 5; j++) { var on = !!qs[j]; h += '<button type="button" class="tt p-' + P[j].k + ' tone-' + TONE[P[j].k] + '" role="checkbox" aria-checked="' + on + '" data-act="qazaTick" data-arg="' + j + '"><span class="tic">' + (on ? icon('check', 16) : icon(P[j].k, 16)) + '</span>' + esc(lang() === 'ur' ? P[j].ur : P[j].en) + '</button>'; }
  h += '</section>';
 }
 return h;
}

/* ================= MORE + SETTINGS ================= */
function moreTab() {
 if (S.sub === 'settings') return settings();
 if (S.sub === 'home') return customiseHome();
 if (S.sub === 'profile') return profileScreen();
 var st = streakInfo(), q = PR.qibla(), ml = missedList().length;
 var h = '<header class="phead rise" style="--i:0"><div><span class="mpill"><i class="d"></i>Falah</span><h1 class="ptitle">' + t('tabMore') + '<span class="slant grad">.</span></h1></div></header>';
 h += '<button type="button" class="sec card soft prof rise press" style="--i:1" data-act="goSettings">' + avatarBtn(58, true) + '<span class="grow"><h3>' + (set().name ? esc(set().name) : L('Assalamu alaikum','Assalamu alaikum','السلام علیکم')) + '</h3><p>' + st.cur + ' ' + L('day streak','din ka silsila','دن کا سلسلہ') + ' · ' + esc(cityName(set().loc)) + '</p></span>' + icon('chev', 20, 'class="flip" style="color:var(--ink3)"') + '</button>';
 var tiles = [
  ['p-isha','book','Quran',L('Coming soon','Jald','جلد'),'toast',L('The Quran reader comes in a later update.','Quran reader agle update mein.','قرآن ریڈر اگلی اپ ڈیٹ میں۔')],
  ['p-maghrib','beads',L('Duas & tasbih','Duain aur tasbih','دعائیں اور تسبیح'),L('Coming soon','Jald','جلد'),'toast',L('Duas and tasbih come in a later update.','Duain aur tasbih agle update mein.','دعائیں اور تسبیح اگلی اپ ڈیٹ میں۔')],
  ['p-fajr','compass','Qibla',q != null ? Math.round(q) + '° ' + L('from North','North se','شمال سے') : '—','toast',q != null ? L('Qibla is ' + Math.round(q) + '° from true North for ' + cityName(set().loc) + '.','Qibla ' + cityName(set().loc) + ' se ' + Math.round(q) + '° North se.','قبلہ ' + cityName(set().loc) + ' سے ' + Math.round(q) + '° شمال سے۔') : ''],
  ['p-asr','history',L('Qaza','Qaza','قضا'),ml + ' ' + L('to make up','baqi','باقی'),'go',''],
  ['p-dhuhr','bookmark',L('Saved','Mehfooz','محفوظ'),DB.saved.length + ' ' + L('hadith','hadith','احادیث'),'saved',''],
  ['sigt','phone',L('Install','Install','انسٹال'),L('Add to Home Screen','Home screen par','ہوم اسکرین پر'),'install','']
 ];
 h += '<div class="mgrid rise" style="--i:2">';
 tiles.forEach(function (x) { var act = x[4] === 'go' ? 'data-act="goQaza"' : x[4] === 'install' ? 'data-act="openInstall"' : x[4] === 'saved' ? 'data-act="openSaved"' : 'data-act="toast" data-msg="' + esc(x[5]) + '"'; h += '<button type="button" class="mtile ' + x[0] + ' press" ' + act + '><span class="mic">' + icon(x[1], 22) + '</span><span><b>' + x[2] + '</b><small class="num">' + esc(x[3]) + '</small></span></button>'; });
 h += '</div><section class="sec card rows rise" style="--i:3"><button type="button" class="rowbtn" data-act="goProfile"><span class="ri">' + icon('users', 18) + '</span><span class="grow">' + L('Profile','Profile','پروفائل') + '</span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button><button type="button" class="rowbtn" data-act="goHome"><span class="ri">' + icon('grid', 18) + '</span><span class="grow">' + L('Customise home','Home set karein','ہوم ترتیب دیں') + '</span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button><button type="button" class="rowbtn" data-act="goSettings"><span class="ri">' + icon('gear', 18) + '</span><span class="grow">' + L('Settings','Settings','ترتیبات') + '</span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button>' + lockInfoRow() + '<button type="button" class="rowbtn" data-act="toast" data-msg="' + esc(L('Falah is free. No ads, no points, and your data stays on your phone.','Falah muft hai. Na ads, na points, data aap ke phone par.','فلاح مفت ہے۔ نہ اشتہار، نہ پوائنٹس، ڈیٹا آپ کے فون پر۔')) + '"><span class="ri">' + icon('heart', 18) + '</span><span class="grow">' + L('About Falah','Falah ke baare mein','فلاح کے بارے میں') + '</span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button></section>';
 h += '<p class="foot mono">Falah ' + VERSION + ' · ' + L('Phase 1 · data stays on this phone','Phase 1 · data isi phone par','مرحلہ 1 · ڈیٹا اسی فون پر') + '</p>';
 return h;
}
function lockInfoRow() { return '<div class="rowbtn inforow"><span class="ri">' + icon('lock', 18) + '</span><span class="grow"><span style="display:block">' + L('App lock comes with the Android app','App lock Android app ke saath aayega','ایپ لاک اینڈرائیڈ ایپ کے ساتھ آئے گا') + '</span><span class="rsub">' + L('A web app can’t pause other apps. Reminders also come in the next update.','Web app doosri apps nahi rok sakti. Reminders agle update mein.','ویب ایپ دوسری ایپس نہیں روک سکتی۔ یاد دہانیاں اگلی اپ ڈیٹ میں۔') + '</span></span></div>'; }
function pauseName(r) { return r === 'haiz' ? L('Women’s mode','Khawateen mode','خواتین موڈ') : r === 'travel' ? L('Travel','Safar','سفر') : L('Illness','Bimari','بیماری'); }
function subHead(title, backTo) {
 return '<header class="phead rise" style="--i:0;align-items:flex-start;flex-direction:column"><button type="button" class="backbtn" data-act="sub" data-arg="' + (backTo || '') + '">' + icon('back', 20, 'class="flip"') + (backTo === 'settings' ? L('Settings','Settings','ترتیبات') : t('tabMore')) + '</button><h1 class="ptitle" style="margin-top:6px">' + title + '<span class="slant grad">.</span></h1></header>';
}
/* ---------- Customise home ---------- */
function customiseHome() {
 var cfg = homeCfg(), h = subHead(L('Home','Home','ہوم'));
 h += '<p class="goal rise" style="--i:1">' + L('Your home always shows the greeting, the prayer you’re in and your prayer times. Everything below is yours to choose.','Home par salam, maujooda namaz aur aaj ke waqt hamesha rehte hain. Neeche wali cheezein aap ki marzi.','ہوم پر سلام، موجودہ نماز اور آج کے اوقات ہمیشہ رہتے ہیں۔ نیچے والی چیزیں آپ کی مرضی۔') + '</p>';
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Optional sections','Ikhtiyari hisse','اختیاری حصے') + '</h2><span class="mpill">' + (cfg.order.length - cfg.hidden.length) + ' / ' + cfg.order.length + '</span></div>';
 h += '<section class="sec card rows rise" style="--i:1">';
 cfg.order.forEach(function (k, ix) {
  var on = cfg.hidden.indexOf(k) < 0;
  h += '<div class="hrow" data-sec="' + k + '"><span class="grow"><span id="hs' + k + '" class="it">' + HOME_LABEL[k]() + '</span><span class="is">' + HOME_DESC[k]() + '</span></span>';
  h += '<span class="hmove"><button type="button" class="hbtn press" data-act="homeMove" data-arg="' + k + '|-1"' + (ix === 0 ? ' disabled aria-disabled="true"' : '') + ' aria-label="' + esc(L('Move up','Ooper','اوپر')) + '">' + icon('up', 18) + '</button><button type="button" class="hbtn press" data-act="homeMove" data-arg="' + k + '|1"' + (ix === cfg.order.length - 1 ? ' disabled aria-disabled="true"' : '') + ' aria-label="' + esc(L('Move down','Neeche','نیچے')) + '">' + icon('down', 18) + '</button></span>';
  h += '<button type="button" class="toggle" role="switch" aria-labelledby="hs' + k + '" aria-checked="' + on + '" data-act="homeToggle" data-arg="' + k + '"></button></div>';
 });
 h += '</section>';
 h += '<p class="fine" style="text-align:start;margin:12px 22px 0">' + L('Order and visibility are saved on this phone.','Tarteeb aur dikhai isi phone par mehfooz.','ترتیب اور دکھائی اسی فون پر محفوظ۔') + '</p>';
 return h;
}
/* ---------- Settings → Profile: every setup answer, changeable ---------- */
function profileScreen() {
 var p = profile(), s = set(), h = subHead(L('Profile','Profile','پروفائل'));
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Your name','Aap ka naam','آپ کا نام') + '</h2></div><div class="sec rise" style="--i:1"><input class="field" id="pfname" data-change="name" maxlength="40" value="' + esc(s.name) + '" placeholder="' + esc(L('Your name','Aap ka naam','آپ کا نام')) + '" aria-label="' + esc(L('Your name','Aap ka naam','آپ کا نام')) + '"></div>';
 h += '<div class="sechead rise" style="--i:2"><h2>' + L('Country','Mulk','ملک') + '</h2><span class="mpill">' + esc(ONB.cName(ONB.country(p.country || s.country))) + '</span></div><div class="sec rise" style="--i:2"><select class="field" data-change="country" dir="ltr" aria-label="' + esc(L('Country','Mulk','ملک')) + '">';
 ONB.COUNTRIES.forEach(function (c) { h += '<option value="' + c[0] + '"' + ((p.country || s.country) === c[0] ? ' selected' : '') + '>' + esc(c[2]) + '</option>'; });
 h += '</select><p class="fine" style="text-align:start">' + L('Sets the default calculation method and which hadith you see.','Isse hisaab ka tareeqa aur hadith ka intikhab tay hota hai.','اس سے حساب کا طریقہ اور احادیث کا انتخاب طے ہوتا ہے۔') + '</p></div>';
 h += '<div class="sechead rise" style="--i:3"><h2>' + L('Gender','Jins','جنس') + '</h2></div><div class="sec rise" style="--i:3"><div class="seg2"><button type="button" aria-pressed="' + (p.gender === 'man') + '" data-act="pfGender" data-arg="man">' + L('Man','Mard','مرد') + '</button><button type="button" aria-pressed="' + (p.gender === 'woman') + '" data-act="pfGender" data-arg="woman">' + L('Woman','Khatoon','خاتون') + '</button></div><p class="fine" style="text-align:start">' + L('Choosing Woman unlocks the private pause in Settings.','Khatoon chunne par Settings mein zaati waqfa aa jata hai.','خاتون منتخب کرنے پر ترتیبات میں ذاتی وقفہ آ جاتا ہے۔') + '</p></div>';
 h += '<div class="sechead rise" style="--i:4"><h2>' + L('Age','Umar','عمر') + '</h2><span class="mpill num">' + (p.birthYear ? (new Date().getFullYear() - p.birthYear) : '—') + '</span></div><div class="sec rise" style="--i:4"><div class="ostep inset"><button type="button" class="oround press" data-act="pfAge" data-arg="-1" aria-label="' + esc(L('Less','Kam','کم')) + '">' + icon('minus', 22) + '</button><span class="ostepn num">' + (p.birthYear ? (new Date().getFullYear() - p.birthYear) : 25) + '</span><button type="button" class="oround press" data-act="pfAge" data-arg="1" aria-label="' + esc(L('More','Zyada','زیادہ')) + '">' + icon('plus', 22) + '</button></div></div>';
 h += '<div class="sechead rise" style="--i:5"><h2>' + L('Fiqh','Fiqh','فقہ') + '</h2><span class="mpill">' + esc(fiqhLabel()) + '</span></div><div class="sec opts rise" style="--i:5">';
 ONB.FIQH.forEach(function (f) {
  var on = (s.fiqh || 'Hanafi') === f[0];
  h += '<button type="button" class="opt" aria-pressed="' + on + '" data-act="pfFiqh" data-arg="' + f[0] + '"><span><b' + (lang() === 'ur' ? ' lang="ur"' : '') + '>' + esc(lang() === 'ur' ? f[2] : f[1]) + '</b><small>' + (f[0] === 'Hanafi' ? L('Later Asr','Asr baad mein','عصر بعد میں') : f[0] === 'Jafari' ? L('Tehran times, later Maghrib','Tehran ke waqt, Maghrib baad mein','تہران کے اوقات، مغرب بعد میں') : L('Earlier Asr','Asr pehle','عصر پہلے')) + '</small></span>' + (on ? icon('check', 20) : '') + '</button>';
 });
 h += '</div>';
 var habits = [['all',L('All five','Paanchon','پانچوں')],['most',L('Three or four','Teen ya chaar','تین یا چار')],['few',L('One or two','Ek ya do','ایک یا دو')],['none',L('Hardly any','Mushkil se koi','مشکل سے کوئی')]];
 h += '<div class="sechead rise" style="--i:6"><h2>' + L('Normal day','Aam din','عام دن') + '</h2></div><div class="sec opts rise" style="--i:6">';
 habits.forEach(function (x) { h += '<button type="button" class="opt city" aria-pressed="' + (p.habit === x[0]) + '" data-act="pfHabit" data-arg="' + x[0] + '"><b>' + x[1] + '</b>' + (p.habit === x[0] ? icon('check', 18) : '') + '</button>'; });
 h += '</div>';
 h += '<div class="sechead rise" style="--i:7"><h2>' + L('Hardest prayer','Sab se mushkil namaz','سب سے مشکل نماز') + '</h2></div><div class="sec rise" style="--i:7"><div class="cgrid">';
 for (var i = 0; i < 5; i++) h += '<button type="button" class="opt city" aria-pressed="' + (p.hardest === P[i].k) + '" data-act="pfHardest" data-arg="' + P[i].k + '"><b' + (lang() === 'ur' ? ' lang="ur"' : '') + '>' + esc(pn(i)) + '</b>' + (p.hardest === P[i].k ? icon('check', 18) : '') + '</button>';
 h += '<button type="button" class="opt city" aria-pressed="' + (p.hardest === 'varies') + '" data-act="pfHardest" data-arg="varies"><b>' + L('It varies','Badalti rehti hai','بدلتی رہتی ہے') + '</b>' + (p.hardest === 'varies' ? icon('check', 18) : '') + '</button></div></div>';
 var goals = [['ontime',L('All five on time','Paanchon waqt par','پانچوں وقت پر')],['jamaat',L('More jamaat','Zyada jamaat','زیادہ جماعت')],['qaza',L('Make up qaza','Qaza ada karna','قضا ادا کرنا')],['family',L('Help my family','Ghar walon ki madad','گھر والوں کی مدد')]];
 h += '<div class="sechead rise" style="--i:8"><h2>' + L('Your goals','Aap ke maqasid','آپ کے مقاصد') + '</h2></div><div class="sec rise" style="--i:8"><div class="cgrid">';
 goals.forEach(function (x) { var on = (p.goals || []).indexOf(x[0]) >= 0; h += '<button type="button" class="opt city" aria-pressed="' + on + '" data-act="pfGoal" data-arg="' + x[0] + '"><b>' + x[1] + '</b>' + (on ? icon('check', 18) : '') + '</button>'; });
 h += '</div></div>';
 var au = F.Auth.session();
 h += '<div class="sechead rise" style="--i:9"><h2>' + L('Account','Account','اکاؤنٹ') + '</h2><span class="mpill">' + (au ? L('Demo','Demo','نمونہ') : L('None','Koi nahi','کوئی نہیں') ) + '</span></div><section class="sec card rows rise" style="--i:9"><div class="rowbtn inforow"><span class="ri">' + icon('phone', 18) + '</span><span class="grow"><span style="display:block" dir="ltr">' + esc(au ? au.dest : '—') + '</span><span class="rsub">' + L('Falah has no server yet, so sign-in is a demo kept on this phone.','Falah ka server abhi nahi, is liye sign-in demo hai aur isi phone par hai.','فلاح کا سرور ابھی نہیں، اس لیے سائن اِن نمونہ ہے اور اسی فون پر ہے۔') + '</span></span></div></section>';
 h += '<div class="sec stack rise" style="--i:10;display:flex;flex-direction:column;gap:8px;margin-top:14px"><button type="button" class="btn2 press" data-act="runSetup">' + icon('history', 16) + L('Run setup again','Setup dobara chalayein','سیٹ اپ دوبارہ چلائیں') + '</button></div>';
 h += '<p class="foot mono">' + L('Every answer stays on this phone.','Har jawab isi phone par rehta hai.','ہر جواب اسی فون پر رہتا ہے۔') + '</p>';
 return h;
}
function settings() {
 var s = set(), h = subHead(L('Settings','Settings','ترتیبات'));
 h += '<section class="sec card rows rise" style="--i:1"><button type="button" class="rowbtn" data-act="goProfile"><span class="ri">' + icon('users', 18) + '</span><span class="grow"><span style="display:block">' + L('Profile','Profile','پروفائل') + '</span><span class="rsub">' + L('Name, country, gender, age, fiqh, goals','Naam, mulk, jins, umar, fiqh, maqasid','نام، ملک، جنس، عمر، فقہ، مقاصد') + '</span></span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button><button type="button" class="rowbtn" data-act="goHome"><span class="ri">' + icon('grid', 18) + '</span><span class="grow">' + L('Customise home','Home set karein','ہوم ترتیب دیں') + '</span>' + icon('chev', 18, 'class="flip" style="color:var(--ink3)"') + '</button></section>';
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Your name','Aap ka naam','آپ کا نام') + '</h2></div><div class="sec rise" style="--i:1"><input class="field" id="fname" data-change="name" maxlength="40" autocomplete="given-name" value="' + esc(s.name) + '" placeholder="' + esc(L('Optional, stays on this phone','Ikhtiyari, isi phone par','اختیاری، اسی فون پر')) + '" aria-label="' + esc(L('Your name','Aap ka naam','آپ کا نام')) + '"></div>';
 h += '<div class="sechead rise" style="--i:1"><h2>' + L('Language','Zaban','زبان') + '</h2></div><div class="sec opts rise" style="--i:1">';
 [['en','English','Asr is in 20 minutes'],['ro','Roman Urdu','Asr mein 20 minute baqi hain'],['ur','اردو','عصر میں 20 منٹ باقی ہیں']].forEach(function (l) { h += '<button type="button" class="opt" aria-pressed="' + (s.lang === l[0]) + '" data-act="lang" data-arg="' + l[0] + '"><span><b' + (l[0] === 'ur' ? ' lang="ur"' : '') + '>' + l[1] + '</b><small>' + l[2] + '</small></span>' + (s.lang === l[0] ? icon('check', 20) : '') + '</button>'; });
 h += '</div><div class="sechead rise" style="--i:2"><h2>' + L('Appearance','Roop','ظاہری شکل') + '</h2></div><div class="sec rise" style="--i:2"><div class="seg2"><button type="button" aria-pressed="' + (!s.dark) + '" data-act="setDark" data-arg="0">' + L('Light','Roshan','روشن') + '</button><button type="button" aria-pressed="' + !!s.dark + '" data-act="setDark" data-arg="1">' + L('Dark','Andhera','تاریک') + '</button></div></div>';
 // location
 h += '<div class="sechead rise" style="--i:3"><h2>' + L('Location','Maqam','مقام') + '</h2><span class="mpill">' + esc(cityName(s.loc)) + (s.loc.src === 'gps' ? ' · GPS' : '') + '</span></div><div class="sec rise" style="--i:3"><button type="button" class="btn2 press" style="width:100%" data-act="geo">' + icon('pin', 16) + L('Use my location','Mera maqam istemal karein','میرا مقام استعمال کریں') + '</button><div class="cgrid">';
 PR.CITIES.forEach(function (c) { var on = s.loc.src === 'city' && s.loc.key === c.key; h += '<button type="button" class="opt city" aria-pressed="' + on + '" data-act="city" data-arg="' + c.key + '"><b' + (lang() === 'ur' ? ' lang="ur"' : '') + '>' + esc(lang() === 'ur' ? c.ur : c.name) + '</b>' + (on ? icon('check', 18) : '') + '</button>'; });
 h += '</div><p class="fine" style="text-align:start">' + L('Your location is used only on this phone to work out prayer times. It is never sent anywhere.','Maqam sirf isi phone par namaz ke waqt ke liye. Kahin bheja nahi jata.','مقام صرف اسی فون پر نماز کے اوقات کے لیے۔ کہیں بھیجا نہیں جاتا۔') + '</p></div>';
 // calculation
 h += '<div class="sechead rise" style="--i:4"><h2>' + L('Prayer times','Namaz ke waqt','نماز کے اوقات') + '</h2></div><div class="sec rise" style="--i:4"><p class="lbl" style="margin-top:0">' + L('Asr (madhab)','Asr (maslak)','عصر (مسلک)') + '</p><div class="seg2"><button type="button" aria-pressed="' + (s.madhab !== 'Shafi') + '" data-act="madhab" data-arg="Hanafi">' + L('Hanafi','Hanafi','حنفی') + '</button><button type="button" aria-pressed="' + (s.madhab === 'Shafi') + '" data-act="madhab" data-arg="Shafi">' + L('Shafi’i, Maliki, Hanbali','Shafi, Maliki, Hanbali','شافعی، مالکی، حنبلی') + '</button></div>';
 h += '<label class="lbl" for="fmethod">' + L('Calculation method','Hisaab ka tareeqa','حساب کا طریقہ') + '</label><select id="fmethod" class="field" data-change="method" dir="ltr">';
 PR.METHODS.forEach(function (m) { h += '<option value="' + m[0] + '"' + (s.method === m[0] ? ' selected' : '') + '>' + esc(m[1]) + (m[0] === 'Karachi' ? ' (default)' : '') + '</option>'; });
 var hj = PR.hijri(C.key);
 h += '</select><p class="lbl">' + L('Hijri date','Hijri tareekh','ہجری تاریخ') + (hj ? ' · <span class="num">' + hj.d + '</span> ' + esc(lang() === 'ur' ? PR.HM.ur[hj.m - 1] : PR.HM.en[hj.m - 1]) + ' <span class="num">' + hj.y + '</span>' : '') + '</p><div class="seg2">';
 [-1, 0, 1].forEach(function (a) { h += '<button type="button" aria-pressed="' + ((s.hijriAdj || 0) === a) + '" data-act="hijri" data-arg="' + a + '"><span class="num">' + (a > 0 ? '+1' : a < 0 ? '−1' : '0') + '</span> ' + L(Math.abs(a) === 1 ? 'day' : 'days', 'din', 'دن') + '</button>'; });
 h += '</div><p class="fine" style="text-align:start">' + L('Umm al-Qura calendar. Adjust by a day to match the moon sighting where you live.','Umm al-Qura calendar. Apne ilaqe ki ruyat ke mutabiq ek din aage peeche karein.','ام القریٰ کیلنڈر۔ اپنے علاقے کی رؤیت کے مطابق ایک دن آگے پیچھے کریں۔') + '</p></div>';
 // pauses
 h += '<div class="sechead rise" style="--i:5"><h2>' + L('Pauses','Waqfa','وقفہ') + '</h2><span class="mpill">' + L('Streak protected','Silsila mehfooz','سلسلہ محفوظ') + '</span></div><section class="sec card rise" style="--i:5;padding:2px 16px">';
 var pzRows = [['travel', L('Qasr days. Missed prayers still go to qaza.','Qasr ke din. Reh jane wali namaz qaza mein jati hai.','قصر کے دن۔ رہ جانے والی نماز قضا میں جاتی ہے۔')], ['illness', L('Missed prayers still go to qaza.','Reh jane wali namaz qaza mein jati hai.','رہ جانے والی نماز قضا میں جاتی ہے۔')]];
 /* the private pause belongs to women's mode: unlocked by the gender answer in setup */
 if (profile().gender === 'woman' || activePause('haiz')) pzRows.unshift(['haiz', L('Private. No qaza is added on these days.','Zaati. In dinon qaza shamil nahi hoti.','ذاتی۔ ان دنوں قضا شامل نہیں ہوتی۔')]);
 pzRows.forEach(function (x) {
  var on = !!activePause(x[0]); h += '<div class="setrow"><span><span id="pz' + x[0] + '" style="display:block">' + pauseName(x[0]) + '</span><span class="rsub">' + x[1] + '</span></span><button type="button" class="toggle" role="switch" aria-labelledby="pz' + x[0] + '" aria-checked="' + on + '" data-act="pause" data-arg="' + x[0] + '"></button></div>'; });
 h += '</section><p class="fine" style="text-align:start;margin:10px 20px 0">' + L('While a pause is on, days that aren’t complete don’t break your streak. Only you can see this.','Waqfa ke dauran adhoore din silsila nahi torte. Sirf aap dekh sakte hain.','وقفے کے دوران ادھورے دن سلسلہ نہیں توڑتے۔ صرف آپ دیکھ سکتے ہیں۔') + '</p>';
 // reminders + lock
 h += '<div class="sechead rise" style="--i:6"><h2>' + L('Reminders','Yaad dahani','یاد دہانی') + '</h2></div><section class="sec card rows rise" style="--i:6"><div class="rowbtn inforow"><span class="ri">' + icon('bell', 18) + '</span><span class="grow"><span style="display:block">' + L('Prayer reminders come in the next update','Namaz ki yaad dahani agle update mein','نماز کی یاد دہانی اگلی اپ ڈیٹ میں') + '</span><span class="rsub">' + L('For now, open Falah to see what’s next.','Abhi ke liye Falah khol kar dekhein.','ابھی کے لیے فلاح کھول کر دیکھیں۔') + '</span></span></div>' + lockInfoRow() + '</section>';
 // data
 h += '<div class="sechead rise" style="--i:7"><h2>' + L('Your data','Aap ka data','آپ کا ڈیٹا') + '</h2><span class="mpill">' + L('On this phone only','Sirf isi phone par','صرف اسی فون پر') + '</span></div><div class="sec stack rise" style="--i:7;display:flex;flex-direction:column;gap:8px"><button type="button" class="btn2 press" data-act="export">' + icon('download', 16) + L('Export backup (JSON)','Backup export (JSON)','بیک اپ ایکسپورٹ (JSON)') + '</button><label class="btn2 press" for="fimport">' + icon('upload', 16) + L('Import backup','Backup import','بیک اپ امپورٹ') + '</label><input id="fimport" type="file" accept="application/json,.json" data-change="import" class="vh"><button type="button" class="btn2 press danger" data-act="resetAll">' + icon('trash', 16) + L('Erase all data','Sara data mitayein','سارا ڈیٹا مٹائیں') + '</button>' + (!ST.ok ? '<p class="fine" style="color:var(--miss)">' + L('Storage is blocked in this browser, so nothing will be saved after you close it.','Is browser mein storage band hai, band karne par data nahi bachega.','اس براؤزر میں اسٹوریج بند ہے، بند کرنے پر ڈیٹا نہیں بچے گا۔') + '</p>' : '') + '</div>';
 h += '<p class="foot mono">Falah ' + VERSION + ' · adhan.js 4.4.3</p>';
 return h;
}

/* ================= celebrations ================= */
function particles(k) {
 var cols = [COL[k][0], COL[k][1], '#0894FF', '#C959DD', '#FF2E54', '#FF9004'], h = '<div class="burst" aria-hidden="true">';
 for (var n = 0; n < 36; n++) { var a = Math.random() * Math.PI * 2, d = 95 + Math.random() * 95, sz = 4 + Math.random() * 7;
  h += '<i class="pt s' + (n % 3) + '" style="--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d).toFixed(0) + 'px;--r:' + (Math.random() * 540 - 270).toFixed(0) + 'deg;--dl:' + (1080 + Math.random() * 200).toFixed(0) + 'ms;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;background:' + cols[n % cols.length] + '"></i>'; }
 return h + '</div>';
}
function celebration() {
 var c = S.cel, st = streakInfo();
 if (c.stage === 'celebrate') {
  var i = c.i, k = P[i].k, mk = getMark(C.key, i), nx = nextPrayer();
  if (!mk) { S.cel = null; return ''; }
  var h = '<div class="ov cel p-' + k + '" role="dialog" aria-modal="true" aria-label="' + esc(L('Prayer saved','Namaz save ho gayi','نماز محفوظ')) + '"><div class="celglow"></div><div class="celring">' + ringSVG({size: 248, sw: 20, gap: 9, glow: true, pre: 'cr', newSeg: i, dots: true}) + '<div class="ringcenter"><p class="big num">' + doneCount() + '<span>/5</span></p><small>' + t('prayedToday') + '</small></div>' + particles(k) + '</div>';
  h += '<h2 class="ctitle"><span class="slant pgrad">' + (mk.s === 'qaza' ? L('Qaza prayed.','Qaza parh li.','قضا پڑھ لی۔') : t('alh')) + '</span></h2>';
  h += '<p class="csub">' + esc(pn(i)) + ' ' + (mk.s === 'jamaat' ? L('prayed in jamaat at','jamaat se parhi,','جماعت سے پڑھی،') : mk.s === 'qaza' ? L('made up at','qaza ada,','قضا ادا،') : L('prayed at','parhi,','پڑھی،')) + ' <span class="num">' + fmt(mk.at) + '</span>.</p>';
  h += '<div class="cstats"><div class="cstat"><b class="num">' + flameIcon(20) + st.cur + '</b><small>' + L('day streak','din ka silsila','دن کا سلسلہ') + '</small></div><div class="cstat"><b class="num">' + jamaatWeek() + '</b><small>' + L('jamaat this week','is hafte jamaat','اس ہفتے جماعت') + '</small>' + (mk.s === 'jamaat' ? '<span class="up">+1</span>' : '') + '</div><div class="cstat"><b class="num">' + doneCount() + '/5</b><small>' + t('prayedToday') + '</small></div></div>';
  if (nx >= 0) h += '<div class="cnext p-' + P[nx].k + '"><i></i><span>' + t('nextIn', esc(pn(nx))) + '</span><b class="num">' + fmt(C.W[nx].start) + '</b></div>';
  h += '<button type="button" class="cta full press" data-act="celNext"><span>' + t('cont') + '</span></button><p class="fine">' + t('habitNote') + '</p></div>';
  return h;
 }
 if (c.stage === 'daydone') {
  var sky = skySVG({fresh: true});
  return '<div class="ov dd" role="dialog" aria-modal="true" aria-label="' + esc(L('Day complete','Din mukammal','دن مکمل')) + '"><span class="mpill"><i class="d"></i>' + esc(sky.label) + '</span><section class="skyc skybig">' + sky.svg + '<p class="skycap"><span>' + L('Today’s star is lit.','Aaj ka sitara roshan.','آج کا ستارہ روشن۔') + '</span><span class="num">' + sky.full + ' / ' + sky.days + '</span></p></section><h2 class="ctitle"><span class="slant grad">' + L('Day complete.','Din mukammal.','دن مکمل۔') + '</span></h2><p class="csub">' + L('All five prayers today. Alhamdulillah.','Aaj paanchon namazein. Alhamdulillah.','آج پانچوں نمازیں۔ الحمدللہ') + '</p><div class="cnext" style="justify-content:center">' + flameIcon(18) + '<span><b class="num">' + st.cur + '</b> ' + L(st.cur === 1 ? 'day streak' : 'day streak', 'din ka silsila', 'دن کا سلسلہ') + '</span></div><button type="button" class="cta full press" data-act="celNext"><span>' + t('cont') + '</span></button></div>';
 }
 var z = manzilFor(c.manzil) || MZ[0];
 return '<div class="ov calm" role="dialog" aria-modal="true" aria-label="' + esc(L('Manzil','Manzil','منزل')) + ' ' + z.n + '"><div class="calmc"><span class="mono calmk">' + L('Manzil','Manzil','منزل') + ' · <span class="num">' + z.n + '</span> ' + L('days','din','دن') + '</span><p class="calmn num">' + z.n + '</p><p class="calmd">' + L('days of istiqamah','din ki istiqamat','دن کی استقامت') + '</p><p class="calmar ar" lang="ar" dir="rtl">' + z.ar + '</p><p class="calmtr"' + (lang() === 'ur' ? ' lang="ur"' : '') + '>' + esc(lang() === 'ur' ? z.ur : z.en) + '</p><p class="mono calmref">' + esc(z.ref) + '</p><p class="calmq">' + t('qubool') + '</p><p class="calms">' + t('sadaqah') + '</p></div><button type="button" class="cta full press" data-act="celNext"><span>' + t('cont') + '</span></button></div>';
}

/* ================= sheets ================= */
function sheetLabel() { return S.sheet === 'mark' ? L('Mark prayer','Namaz mark karein','نماز کا نشان') : S.sheet === 'masjid' ? L('Masjid','Masjid','مسجد') : S.sheet === 'install' ? L('Install','Install','انسٹال') : L('Saved','Mehfooz','محفوظ'); }
function sheet() {
 if (S.sheet === 'mark') {
  var i = S.si, key = S.sk, p = P[i], f = S.form, q = S.mode === 'qaza', other = key !== C.key;
  var h = '<div class="grab"></div><div class="shead p-' + p.k + '"><span class="ptile pgr">' + icon(p.k, 28) + '</span><div><h2><span class="slant pgrad">' + (q ? L('Koi baat nahi.','Koi baat nahi.','کوئی بات نہیں۔') : t('alh')) + '</span></h2><p>' + (q ? t('qazaT', esc(pn(i, key))) + (other ? ' · ' + esc(dayLabel(key)) : '') + '. ' + L('Allah make it easy.','Allah aasani kare.','اللہ آسانی کرے۔') : t('sheetQ', esc(pn(i, key)))) + '</p></div></div>';
  if (!q) {
   h += '<div class="wtiles">';
   [['masjid','dome',L('Masjid','Masjid','مسجد'),L('with jamaat','jamaat se','جماعت سے')],['home','home',L('Home','Ghar','گھر'),L('with jamaat','jamaat se','جماعت سے')],['alone','mat',L('Alone','Akele','اکیلے'),L('by myself','khud','خود')]].forEach(function (o) { var on = f.where === o[0]; h += '<button type="button" class="wtile p-' + p.k + ' press" aria-pressed="' + on + '" data-act="fWhere" data-arg="' + o[0] + '">' + '<span class="wck" aria-hidden="true">' + icon('check', 11) + '</span>' + '<span class="wic">' + icon(o[1], 26) + '</span><b>' + o[2] + '</b><small>' + o[3] + '</small></button>'; });
   h += '</div><p class="j27"><b class="grad num">27×</b><span>' + t('j27') + ' <span class="mono" style="white-space:nowrap">Bukhari 645</span></span></p>';
   h += '<p class="lbl">' + t('when') + '</p><div class="seg2"><button type="button" aria-pressed="' + (f.when === 'ontime') + '" data-act="fWhen" data-arg="ontime">' + t('onTime') + '</button><button type="button" aria-pressed="' + (f.when === 'late') + '" data-act="fWhen" data-arg="late">' + t('late') + '</button></div>';
   h += '<button type="button" class="morebtn" data-act="fMore" aria-expanded="' + !!f.more + '">' + t('addMore') + icon(f.more ? 'up' : 'down', 15) + '</button>';
   if (f.more) { h += '<div class="moreb' + (S._moreAnim ? ' xin' : '') + '"><div class="setrow" style="margin-top:4px"><span id="lsn">'; S._moreAnim = false; h += '' + t('sunnah') + '</span><button type="button" class="toggle" role="switch" aria-labelledby="lsn" aria-checked="' + !!f.sunnah + '" data-act="fSunnah"></button></div><p class="lbl">' + t('focus') + '</p><div class="seg2">'; t('kh').forEach(function (w, ix) { h += '<button type="button" aria-pressed="' + (f.kh === ix) + '" data-act="fKh" data-arg="' + ix + '">' + w + '</button>'; }); h += '</div><label class="lbl" for="pnote">' + t('note') + '</label><input id="pnote" class="field" data-bind="note" maxlength="200" value="' + esc(S.draft.note || '') + '" placeholder="' + esc(L('Only you can see this','Sirf aap dekh sakte hain','صرف آپ دیکھ سکتے ہیں')) + '"></div>'; }
  } else {
   h += '<div class="qzinfo">' + (other ? L('Pray it now and it is marked as qaza prayed.','Abhi parhein, qaza ada ho jayegi.','ابھی پڑھیں، قضا ادا ہو جائے گی۔') : L('Pray it now and it is marked as qaza prayed. Your streak counts a day as complete when a missed prayer is made up the same day.','Abhi parhein, qaza ada ho jayegi. Usi din qaza parhne se din poora ginta hai.','ابھی پڑھیں، قضا ادا ہو جائے گی۔ اسی دن قضا پڑھنے سے دن مکمل گنا جاتا ہے۔')) + '</div>';
  }
  h += '<button type="button" class="cta full press" data-act="saveMark"><span>' + t('save') + '</span></button>';
  if (q) h += '<button type="button" class="tbtn press" data-act="saveOnTime">' + L('I prayed it on time, just didn’t mark it','Waqt par parhi thi, mark nahi ki','وقت پر پڑھی تھی، نشان نہیں لگایا') + '</button>';
  h += '<p class="fine">' + t('habitNote') + '</p>';
  return h;
 }
 if (S.sheet === 'masjid') {
  var d = S.draft, isNew = !S.form.mid;
  var h2 = '<div class="grab"></div><div class="shead"><span class="ptile pgr p-isha">' + icon('dome', 28) + '</span><div><h2>' + (isNew ? L('Add a masjid','Masjid shamil karein','مسجد شامل کریں') : L('Edit masjid','Masjid badlein','مسجد بدلیں')) + '</h2><p>' + L('Jamaat times as your masjid sets them.','Jamaat ke waqt jaise masjid mein hain.','جماعت کے اوقات جیسے مسجد میں ہیں۔') + '</p></div></div>';
  h2 += '<label class="lbl" for="m_name">' + L('Name','Naam','نام') + '</label><input id="m_name" class="field" data-bind="m_name" maxlength="60" value="' + esc(d.m_name || '') + '" placeholder="Masjid ...">';
  h2 += '<label class="lbl" for="m_area">' + L('Area','Ilaqa','علاقہ') + '</label><input id="m_area" class="field" data-bind="m_area" maxlength="60" value="' + esc(d.m_area || '') + '">';
  h2 += '<p class="lbl">' + L('Getting there','Kaise jate hain','کیسے جاتے ہیں') + '</p><div class="frow2"><div class="seg2" style="flex:1"><button type="button" aria-pressed="' + (d.m_mode !== 'drive') + '" data-act="mMode" data-arg="walk">' + L('Walk','Paidal','پیدل') + '</button><button type="button" aria-pressed="' + (d.m_mode === 'drive') + '" data-act="mMode" data-arg="drive">' + L('Drive','Gaari','گاڑی') + '</button></div><input class="field num mins" type="number" inputmode="numeric" min="0" max="120" data-bind="m_w" value="' + esc(d.m_w == null ? '' : d.m_w) + '" aria-label="' + esc(L('Minutes to get there','Pahunchne ke minute','پہنچنے کے منٹ')) + '"><span class="minlbl">min</span></div>';
  h2 += '<p class="lbl">' + L('Jamaat times','Jamaat ke waqt','جماعت کے اوقات') + '</p><div class="tgrid">';
  for (var j = 0; j < 5; j++) h2 += '<label class="tcell p-' + P[j].k + '"><span><i class="pdot"></i>' + esc(lang() === 'ur' ? P[j].ur : P[j].en) + '</span><input class="field num" type="time" data-bind="m_t' + j + '" value="' + esc(d['m_t' + j] || '') + '" dir="ltr"></label>';
  h2 += '<label class="tcell p-dhuhr"><span><i class="pdot"></i>' + esc(lang() === 'ur' ? JUM.ur : JUM.en) + '</span><input class="field num" type="time" data-bind="m_jum" value="' + esc(d.m_jum || '') + '" dir="ltr"></label></div>';
  if (isNew) h2 += '<div class="setrow"><span id="lmine">' + L('Make it my masjid','Meri masjid banayein','میری مسجد بنائیں') + '</span><button type="button" class="toggle" role="switch" aria-labelledby="lmine" aria-checked="' + !!d.m_mine + '" data-act="mMine"></button></div>';
  h2 += '<button type="button" class="cta full press" data-act="saveMasjid"><span>' + t('save') + '</span></button>';
  return h2;
 }
 if (S.sheet === 'install') {
  var h3 = '<div class="grab"></div><div class="shead"><span class="ptile key appi">' + archIcon(34) + '</span><div><h2>' + L('Add Falah to your Home Screen','Falah ko Home Screen par lagayein','فلاح کو ہوم اسکرین پر لگائیں') + '</h2><p>' + L('It opens full screen and works offline.','Poori screen par khulta hai, offline bhi chalta hai.','پوری اسکرین پر کھلتا ہے، آف لائن بھی چلتا ہے۔') + '</p></div></div>';
  if (S.installEvt) h3 += '<button type="button" class="cta full press" data-act="doInstall"><span>' + L('Install Falah','Falah install karein','فلاح انسٹال کریں') + '</span></button>';
  h3 += '<div class="qzinfo"><b>iPhone</b> · Safari: ' + L('tap Share, then “Add to Home Screen”.','Share dabayein, phir “Add to Home Screen”.','شیئر دبائیں، پھر “Add to Home Screen”۔') + '<br><br><b>Android</b> · Chrome: ' + L('tap ⋮, then “Install app” or “Add to Home screen”.','⋮ dabayein, phir “Install app”.','⋮ دبائیں، پھر “Install app”۔') + '</div>';
  return h3;
 }
 if (S.sheet === 'saved') {
  var h4 = '<div class="grab"></div><div class="shead"><span class="ptile pgr p-dhuhr">' + icon('bookmark', 26) + '</span><div><h2>' + L('Saved','Mehfooz','محفوظ') + '</h2><p>' + DB.saved.length + ' ' + L('hadith and ayat','ahadith aur ayat','احادیث اور آیات') + '</p></div></div>';
  if (!DB.saved.length) h4 += '<p class="qzinfo">' + L('Tap Save on the daily light to keep it here.','Aaj ki roshni par Save dabayein.','آج کی روشنی پر محفوظ دبائیں۔') + '</p>';
  DB.saved.forEach(function (id) { var lt = LIGHT.filter(function (x) { return x.id === id; })[0]; if (!lt) return; h4 += '<div class="qzinfo"><p style="color:var(--ink)" lang="en" dir="ltr">' + esc(lt.en) + '</p><p class="hur" lang="ur" style="margin-top:6px">' + esc(lt.ur) + '</p><p class="mono" style="margin-top:6px">' + esc(lt.ref) + '</p></div>'; });
  return h4;
 }
 return '';
}

/* ================= debug panel (?debug=1 only) ================= */
function debugPanel() {
 var h = '<button type="button" class="dbgbtn" data-act="dbgToggle" aria-label="Debug panel">DBG</button>';
 if (!S.dbg) return h;
 h += '<aside class="dbg" aria-label="Debug panel"><p class="dbgt">Debug · ' + new Date(nowMs()).toLocaleString() + (offset ? ' (simulated)' : '') + '</p><p class="dbgh">Jump to prayer</p><div class="dgrid">';
 P.forEach(function (p, i) { h += '<button type="button" class="dbtn" data-act="dbgJump" data-arg="' + i + '"><i style="background:linear-gradient(135deg,' + COL[p.k][0] + ',' + COL[p.k][1] + ')"></i>' + p.en + '</button>'; });
 h += '<button type="button" class="dbtn" data-act="dbgEnding">Last 20 min</button><button type="button" class="dbtn" data-act="dbgNext">Next prayer start</button><button type="button" class="dbtn" data-act="dbgReal">Real time</button><button type="button" class="dbtn" data-act="dbgDayDone">Play day complete</button><button type="button" class="dbtn" data-act="dbgSeed">Seed 6 full days</button></div><p class="dbgh">Language</p><div class="dgrid">';
 [['en','English'],['ro','Roman Urdu'],['ur','اردو']].forEach(function (l) { h += '<button type="button" class="dbtn" aria-pressed="' + (lang() === l[0]) + '" data-act="lang" data-arg="' + l[0] + '">' + l[1] + '</button>'; });
 h += '</div><p class="dbgh">Theme</p><div class="dgrid"><button type="button" class="dbtn" aria-pressed="' + !set().dark + '" data-act="setDark" data-arg="0">Light</button><button type="button" class="dbtn" aria-pressed="' + !!set().dark + '" data-act="setDark" data-arg="1">Dark</button></div><p class="dbgh">Data</p><div class="dgrid"><button type="button" class="dbtn wide" data-act="dbgReset">Reset all data</button><button type="button" class="dbtn" data-act="dbgOnb">Run setup</button><button type="button" class="dbtn" data-act="dbgSkipOnb">Skip setup</button></div></aside>';
 return h;
}
function dbgSetTime(ms) { offset = ms - Date.now(); var pd = PR.prayerDay(new Date(ms)), w0 = PR.windows(pd)[0].start.getTime(); if (DB.startTs > w0) { DB.startTs = w0; touch(); } }

/* ================= actions ================= */
var toastTimer = null;
function toast(msg, undo) { S.toast = {msg: msg, undo: !!undo}; clearTimeout(toastTimer); toastTimer = setTimeout(function () { S.toast = null; if (!undo) S.undo = null; render(); }, undo ? 5000 : 2800); }
function freshForm() { return {where: myM() ? 'masjid' : 'alone', when: 'ontime', more: false, sunnah: true, kh: 1}; }
function openMark(key, i, mode) {
 S.sk = key; S.si = i; S.mode = mode; S.draft = {};
 var mk = getMark(key, i);
 if (mk && mode === 'normal') { S.form = {where: mk.where || 'alone', when: mk.late ? 'late' : 'ontime', more: !!mk.note, sunnah: mk.sunnah !== false, kh: mk.kh == null ? 1 : mk.kh}; S.draft.note = mk.note || ''; }
 else { S.form = freshForm(); var w = PR.windows(key)[i]; if (mode === 'normal' && nowMs() >= w.end) S.form.when = 'ontime'; }
 S.sheet = 'mark';
}
function syncInputs() { root.querySelectorAll('[data-bind]').forEach(function (el) { S.draft[el.getAttribute('data-bind')] = el.value; }); }
function nextManzil() { var st = streakInfo(), hit = null; MZ.forEach(function (z) { if (st.cur >= z.n && DB.manzilSeen.indexOf(z.n) < 0) hit = z.n; }); if (hit) { MZ.forEach(function (z) { if (z.n <= hit && DB.manzilSeen.indexOf(z.n) < 0) DB.manzilSeen.push(z.n); }); ST.save(); } return hit; }
function saveMark(onTimeForgot) {
 var key = S.sk, i = S.si, prev = getMark(key, i), f = S.form, mk, tm = nowMs();
 if (S.mode === 'qaza' && !onTimeForgot) mk = {s: 'qaza', at: tm, where: 'alone'};
 else if (onTimeForgot) mk = {s: 'prayed', at: tm, where: 'alone', late: false, forgot: true};
 else mk = {s: f.where === 'alone' ? 'prayed' : 'jamaat', at: tm, where: f.where, masjid: f.where === 'masjid' ? (set().myMasjid || null) : null, late: f.when === 'late', sunnah: !!f.sunnah, kh: f.kh, note: (S.draft.note || '').slice(0, 200)};
 if (prev && prev.s !== 'qaza' && mk.s !== 'qaza') { mk.at = prev.at; setMark(key, i, mk); S.sheet = null; toast(L('Updated','Update ho gaya','اپ ڈیٹ ہو گیا')); return; }
 if (prev) { setMark(key, i, mk); S.sheet = null; toast(L('Updated','Update ho gaya','اپ ڈیٹ ہو گیا')); return; }
 makeCtx();
 var wasComplete = dayInfo(key).complete;
 setMark(key, i, mk); makeCtx();
 S.undo = {key: key, i: i}; S.sheet = null;
 if (key !== C.key) { toast(pn(i, key) + ' · ' + (mk.s === 'qaza' ? L('qaza prayed','qaza ada','قضا ادا') : L('marked','mark ho gayi','نشان لگ گیا')), true); return; }
 var dayDone = !wasComplete && dayInfo(key).complete, mz = dayDone ? nextManzil() : null;
 S.justMarked = i; S.toast = null; clearTimeout(toastTimer);
 S.cel = {stage: 'celebrate', i: i, dayDone: dayDone, manzil: mz};
}
function celNext() {
 var c = S.cel; if (!c) return;
 if (c.stage === 'celebrate' && c.dayDone) { c.stage = 'daydone'; return; }
 if ((c.stage === 'celebrate' || c.stage === 'daydone') && c.manzil) { c.stage = 'manzil'; return; }
 S.cel = null; if (c.i != null) S.justMarked = c.i;
 if (S.undo && !c.view) toast(t('marked'), true);
}
function newId() { return 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
function openMasjidEditor(id) {
 var m = id ? mById(id) : null; S.form = {mid: id || null};
 var base = m || (DB.masajid[0] ? DB.masajid[0] : {times: ['05:45','13:30','16:00','17:10','20:00'], jumuah: '13:30'});
 S.draft = {m_name: m ? m.name : '', m_area: m ? m.area || '' : '', m_w: m ? m.w : 10, m_mode: m ? m.mode || 'walk' : 'walk', m_jum: base.jumuah || '', m_mine: !m && !set().myMasjid};
 for (var j = 0; j < 5; j++) S.draft['m_t' + j] = base.times[j];
 S.sheet = 'masjid';
}
function saveMasjid() {
 var d = S.draft, name = (d.m_name || '').trim();
 if (!name) { toast(L('Please add the masjid’s name','Masjid ka naam likhein','مسجد کا نام لکھیں')); return; }
 var times = []; for (var j = 0; j < 5; j++) { var v = d['m_t' + j]; if (!/^\d{2}:\d{2}$/.test(v || '')) { toast(L('Please set all five times','Paanchon waqt likhein','پانچوں اوقات لکھیں')); return; } times.push(v); }
 var w = Math.max(0, Math.min(120, parseInt(d.m_w, 10) || 0)), m = S.form.mid ? mById(S.form.mid) : null;
 if (!m) { var spots = [[40, 45], [70, 40], [28, 55], [78, 30], [50, 25], [62, 58]], sp = spots[DB.masajid.length % spots.length]; m = {id: newId(), x: sp[0], y: sp[1], fac: []}; DB.masajid.push(m); if (d.m_mine) set().myMasjid = m.id; }
 if (m.ur && name !== m.name) m.ur = ''; m.name = name; m.area = (d.m_area || '').trim(); m.w = w; m.mode = d.m_mode === 'drive' ? 'drive' : 'walk'; m.times = times; m.jumuah = /^\d{2}:\d{2}$/.test(d.m_jum || '') ? d.m_jum : ''; m.sample = false;
 touch(); S.sheet = null; toast(L('Saved','Mehfooz ho gaya','محفوظ ہو گیا'));
}
function download(name, text) { try { var b = new Blob([text], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return true; } catch (e) { return false; } }
var A = {
 tab: function (a) { S.tab = a; S.detail = null; S.sub = null; },
 sub: function (a) { S.sub = a || null; S.form = {}; },
 goMore: function () { S.tab = 'more'; S.sub = null; S.detail = null; },
 goSettings: function () { S.tab = 'more'; S.sub = 'settings'; S.detail = null; if (!set().locNoteDismissed) { set().locNoteDismissed = true; touch(); } },
 goHome: function () { S.tab = 'more'; S.sub = 'home'; S.detail = null; S.enter = true; },
 goProfile: function () { S.tab = 'more'; S.sub = 'profile'; S.detail = null; S.enter = true; },
 homeToggle: function (a) { var hd = homeCfg().hidden, ix = hd.indexOf(a); if (ix >= 0) hd.splice(ix, 1); else hd.push(a); touch(); },
 homeMove: function (a) { var p = a.split('|'), k = p[0], d = +p[1], o = homeCfg().order, ix = o.indexOf(k), to = ix + d;
  if (ix < 0 || to < 0 || to >= o.length) return;
  o.splice(ix, 1); o.splice(to, 0, k); touch(); },
 pfGender: function (a) { profile().gender = a; touch(); },
 pfAge: function (a) { var p = profile(), yr = new Date().getFullYear(), age = p.birthYear ? yr - p.birthYear : 25;
  age = Math.max(7, Math.min(100, age + (+a))); p.birthYear = yr - age; touch(); },
 pfFiqh: function (a) {
  var f = ONB.fiqhRow(a), s = set();
  s.fiqh = f[0]; s.madhab = f[3] === 'Hanafi' ? 'Hanafi' : 'Shafi';
  if (f[0] === 'Jafari') { s.method = 'Tehran'; s.combined = true; }
  else { s.combined = false; if (s.method === 'Tehran') s.method = ONB.country(s.country || 'PK')[5]; }
  profile().madhab = f[0]; rev++; touch();
  toast(L('Prayer times updated','Waqt update ho gaye','اوقات اپ ڈیٹ ہو گئے'));
 },
 pfHabit: function (a) { profile().habit = a; touch(); },
 pfHardest: function (a) { profile().hardest = a; touch(); },
 pfGoal: function (a) { var g = profile().goals || (profile().goals = []), ix = g.indexOf(a); if (ix >= 0) g.splice(ix, 1); else g.push(a); touch(); },
 runSetup: function () {
  if (!window.confirm(L('Run setup again? Your prayers, qaza and masajid are kept.','Setup dobara chalayein? Namazein, qaza aur masajid mehfooz rahengi.','سیٹ اپ دوبارہ چلائیں؟ نمازیں، قضا اور مساجد محفوظ رہیں گی۔'))) return;
  ONB.reset(true); S.tab = 'today'; S.sub = null; S.sheet = null; S.enter = true; rev++;
 },
 toast: function (a, el) { var m = el.getAttribute('data-msg'); if (m) toast(m); },
 openMark: function (a, el) { openMark(C.key, +el.getAttribute('data-i'), 'normal'); },
 cardTap: function (a, el) { var i = +el.getAttribute('data-i'), s = state(i);
  if (s === 'now' || s === 'untracked') openMark(C.key, i, 'normal');
  else if (s === 'missed') openMark(C.key, i, 'qaza');
  else if (isDone(s)) openMark(C.key, i, s === 'qaza' ? 'qaza' : 'normal');
  else if (s === 'excused') toast(L('Paused day. Your streak is protected.','Waqfa ka din. Silsila mehfooz.','وقفے کا دن۔ سلسلہ محفوظ۔'));
  else toast(pn(i) + ' ' + L('starts at','shuru','شروع') + ' ' + fmt(C.W[i].start)); },
 closeSheet: function () { S.sheet = null; },
 fWhere: function (a) { S.form.where = a; }, fWhen: function (a) { S.form.when = a; }, fMore: function () { S.form.more = !S.form.more; S._moreAnim = S.form.more; }, fSunnah: function () { S.form.sunnah = !S.form.sunnah; }, fKh: function (a) { S.form.kh = +a; },
 saveMark: function () { saveMark(false); },
 saveOnTime: function () { saveMark(true); },
 celNext: function () { celNext(); },
 undo: function () { var u = S.undo; if (u) { delMark(u.key, u.i); S.undo = null; } S.toast = null; },
 quest: function (a) { if (a === 'jamaat') { if (C.cur >= 0 && !isDone(state(C.cur))) { openMark(C.key, C.cur, 'normal'); S.form.where = 'masjid'; } else { S.tab = 'masjid'; S.detail = null; S.sub = null; } } else if (a === 'qaza') { S.tab = 'istiqamah'; S.sub = 'qaza'; } else S.scrollTo = '.lightc'; },
 readLight: function () { DB.read[C.key] = true; touch(); toast(L('JazakAllah khair','JazakAllah khair','جزاک اللہ خیر')); },
 saveLight: function () { var id = lightOf(C.key).id, ix = DB.saved.indexOf(id); if (ix >= 0) DB.saved.splice(ix, 1); else DB.saved.push(id); touch(); toast(ix >= 0 ? L('Removed from saved','Hata diya','ہٹا دیا') : L('Saved','Mehfooz ho gaya','محفوظ ہو گیا')); },
 shareLight: function () { var lt = lightOf(C.key), text = lt.en + '\n' + lt.ur + '\n(' + lt.ref + ')';
  if (navigator.share) { navigator.share({text: text}).catch(function () {}); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(L('Copied','Copy ho gaya','کاپی ہو گیا')); render(); }, function () {}); },
 detail: function (a) { S.detail = a; },
 detailBack: function () { S.detail = null; },
 setMasjid: function (a) { set().myMasjid = a; S.detail = null; touch(); var m = mById(a); toast(mn(m) + ' ' + L('is now your masjid','ab aap ki masjid hai','اب آپ کی مسجد ہے')); },
 editMasjid: function (a) { openMasjidEditor(a || null); },
 mMode: function (a) { S.draft.m_mode = a; }, mMine: function () { S.draft.m_mine = !S.draft.m_mine; },
 saveMasjid: function () { saveMasjid(); },
 delMasjid: function (a) { var m = mById(a); if (!m || !window.confirm(L('Remove ' + m.name + '?', m.name + ' hata dein?', m.name + ' ہٹا دیں؟'))) return; DB.masajid = DB.masajid.filter(function (x) { return x.id !== a; }); if (set().myMasjid === a) set().myMasjid = null; S.detail = null; touch(); },
 qazaOpen: function (a) { var p = a.split('|'); openMark(p[0], +p[1], 'qaza'); },
 qazaTick: function (a) { var j = +a, qs = DB.qazaSet[C.key] = DB.qazaSet[C.key] || [false, false, false, false, false], on = !qs[j]; qs[j] = on; var pl = DB.qazaPlan; if (pl) { pl.left[j] = Math.max(0, Math.min(pl.total[j], pl.left[j] + (on ? -1 : 1))); } touch(); if (on) toast(pn(j) + ' · ' + L('qaza prayed','qaza ada','قضا ادا')); },
 savePlan: function () { var y = Math.max(0, Math.min(80, parseInt(S.draft.qy, 10) || 0)), mo = Math.max(0, Math.min(11, parseInt(S.draft.qm, 10) || 0)), per = Math.round(y * 365.25 + mo * 30.44);
  if (!per) { if (DB.qazaPlan) { DB.qazaPlan = null; touch(); } S.form.editPlan = false; toast(L('No old qaza. Alhamdulillah.','Koi purani qaza nahi. Alhamdulillah.','کوئی پرانی قضا نہیں۔ الحمدللہ۔')); return; }
  var old = DB.qazaPlan, done = old ? old.total.map(function (tt, ix) { return tt - old.left[ix]; }) : [0, 0, 0, 0, 0];
  DB.qazaPlan = {total: [per, per, per, per, per], left: done.map(function (d) { return Math.max(0, per - d); }), setAt: nowMs()}; S.form.editPlan = false; touch(); },
 editPlan: function () { var pl = DB.qazaPlan; S.form.editPlan = true; if (pl) { var days = pl.total[0], y = Math.floor(days / 365.25); S.draft.qy = String(y); S.draft.qm = String(Math.round((days - y * 365.25) / 30.44)); } },
 cancelPlan: function () { S.form.editPlan = false; },
 goQaza: function () { S.tab = 'istiqamah'; S.sub = 'qaza'; S.detail = null; },
 viewManzil: function (a) { S.cel = {stage: 'manzil', manzil: +a, view: true}; },
 openInstall: function () { S.sheet = 'install'; },
 doInstall: function () { var e = S.installEvt; if (e) { e.prompt(); e.userChoice.finally(function () { S.installEvt = null; S.sheet = null; render(); }); } },
 openSaved: function () { S.sheet = 'saved'; },
 lang: function (a) { set().lang = a; touch(); S.enter = true; },
 setDark: function (a) { set().dark = a === '1'; touch(); },
 city: function (a) { var c = PR.CITIES.filter(function (x) { return x.key === a; })[0]; set().loc = {key: c.key, name: c.name, lat: c.lat, lng: c.lng, src: 'city'}; set().locNoteDismissed = true; touch(); toast(L('Times for ','Waqt: ','اوقات: ') + cityName(set().loc)); },
 geo: function () {
  if (!navigator.geolocation) { toast(L('Location isn’t available here. Pick a city below.','Maqam dastiyab nahi. Shehar chunein.','مقام دستیاب نہیں۔ شہر چنیں۔')); return; }
  toast(L('Finding your location…','Maqam dhoond rahe hain…','مقام ڈھونڈ رہے ہیں…'));
  navigator.geolocation.getCurrentPosition(function (pos) {
   var la = +pos.coords.latitude.toFixed(4), lo = +pos.coords.longitude.toFixed(4), nc = PR.nearestCity(la, lo);
   set().loc = {key: nc ? nc.key : 'gps', name: nc ? nc.name : 'My location', lat: la, lng: lo, src: 'gps'}; set().locNoteDismissed = true; touch();
   toast(L('Using your location','Aap ka maqam istemal ho raha hai','آپ کا مقام استعمال ہو رہا ہے') + (nc ? ' · ' + cityName(set().loc) : '')); render();
  }, function () { toast(L('Couldn’t get your location. Pick a city below.','Maqam nahi mila. Neeche shehar chunein.','مقام نہیں ملا۔ نیچے شہر چنیں۔')); render(); }, {timeout: 15000, maximumAge: 600000, enableHighAccuracy: false});
 },
 madhab: function (a) { var s = set();
  s.madhab = a === 'Shafi' ? 'Shafi' : 'Hanafi';
  /* keep the fiqh answer in step with the Asr school chosen here */
  if (s.madhab === 'Hanafi') { s.fiqh = 'Hanafi'; s.combined = false; }
  else if (s.fiqh === 'Hanafi' || !s.fiqh) s.fiqh = 'Shafii';
  profile().madhab = s.fiqh; rev++; touch(); },
 hijri: function (a) { set().hijriAdj = +a; touch(); },
 pause: function (a) { var ap = activePause(a), tk = C.key;
  if (ap) { if (ap.from >= tk) DB.pauses.splice(DB.pauses.indexOf(ap), 1); else ap.to = PR.addDays(tk, -1); }
  else DB.pauses.push({reason: a, from: tk, to: null});
  touch(); },
 export: function () { var ok = download('falah-backup-' + calToday() + '.json', ST.exportJSON()); toast(ok ? L('Backup saved to your downloads','Backup downloads mein save','بیک اپ ڈاؤن لوڈز میں محفوظ') : L('Couldn’t export','Export nahi hua','ایکسپورٹ نہیں ہوا')); },
 resetAll: function () { if (!window.confirm(L('Erase all Falah data on this phone? This can’t be undone. Export a backup first if you need it.','Is phone se Falah ka sara data mita dein? Wapas nahi aayega.','اس فون سے فلاح کا سارا ڈیٹا مٹا دیں؟ واپس نہیں آئے گا۔'))) return; F.Notify.cancelAll(); DB = ST.reset(); rev++; S.tab = 'today'; S.sub = null; S.detail = null; S.enter = true; toast(L('All data erased','Sara data mit gaya','سارا ڈیٹا مٹ گیا')); },
 dbgToggle: function () { S.dbg = !S.dbg; },
 dbgJump: function (a) { var w = PR.windows(calToday())[+a]; dbgSetTime(w.start.getTime() + 2 * 60000); S.tab = 'today'; S.sub = null; S.detail = null; S.cel = null; S.sheet = null; S.enter = true; rev++; },
 dbgEnding: function () { makeCtx(); var i = C.cur >= 0 ? C.cur : 1; dbgSetTime(C.W[i].end.getTime() - 18 * 60000); rev++; },
 dbgNext: function () { makeCtx(); var nx = -1; for (var i = 0; i < 5; i++) if (C.W[i].start.getTime() > C.t) { nx = i; break; } var tgt = nx >= 0 ? C.W[nx].start.getTime() + 30000 : C.W[4].end.getTime() + 30000; dbgSetTime(tgt); rev++; S.enter = true; },
 dbgReal: function () { offset = 0; rev++; },
 dbgDayDone: function () { var w = PR.windows(calToday()); dbgSetTime(w[4].start.getTime() + 5 * 60000); makeCtx(); for (var i = 0; i < 4; i++) if (!getMark(C.key, i)) setMark(C.key, i, {s: 'prayed', at: C.W[i].start.getTime() + 10 * 60000, where: 'alone', late: false}); if (getMark(C.key, 4)) delMark(C.key, 4); S.sk = C.key; S.si = 4; S.mode = 'normal'; S.form = freshForm(); S.form.where = 'masjid'; S.draft = {}; saveMark(false); S.dbg = false; },
 dbgSeed: function () { var tk = calToday(); for (var n = 1; n <= 6; n++) { var k = PR.addDays(tk, -n), w = PR.windows(k); for (var i = 0; i < 5; i++) setMark(k, i, {s: i === 0 ? 'jamaat' : 'prayed', at: w[i].start.getTime() + 15 * 60000, where: i === 0 ? 'masjid' : 'alone', late: false}); } var w0 = PR.windows(PR.addDays(tk, -6))[0].start.getTime(); if (DB.startTs > w0) DB.startTs = w0; touch(); toast('Seeded 6 full days'); },
 /* debug reset keeps setup done, so the app itself stays testable; dbgOnb replays setup */
 dbgReset: function () { offset = 0; DB = ST.reset(); set().onboarded = true; touch(); rev++; S.tab = 'today'; S.sub = null; S.detail = null; S.cel = null; S.sheet = null; S.enter = true; },
 dbgOnb: function () { ONB.reset(false); S.tab = 'today'; S.sub = null; S.detail = null; S.cel = null; S.sheet = null; S.enter = true; rev++; },
 dbgSkipOnb: function () { set().onboarded = true; touch(); S.enter = true; }
};
root.addEventListener('click', function (e) {
 if (ONB.active() && !S.sheet) {
  var oe = e.target.closest('[data-oact]');
  if (oe && root.contains(oe) && !oe.disabled) { ONB.act(oe.getAttribute('data-oact'), oe.getAttribute('data-arg'), oe); return; }
  if (oe) return;
 }
 var el = e.target.closest('[data-act]'); if (!el || !root.contains(el) || el.disabled) return;
 var act = el.getAttribute('data-act'); if (!A[act]) return;
 if (act === 'closeSheet' && root.querySelector('.sheet')) { e.preventDefault(); closeSheetAnimated(); return; }
 syncInputs();
 /* Choices inside the mark sheet update in place, so nothing reloads and the tiles animate. */
 if (S.sheet === 'mark' && PATCH[act]) { A[act](el.getAttribute('data-arg'), el); patchMarkSheet(); return; }
 A[act](el.getAttribute('data-arg'), el);
 if (act.indexOf('dbg') === 0 && act !== 'dbgToggle') S.dbg = false;
 render();
});
root.addEventListener('change', function (e) {
 var el = e.target, k = el.getAttribute && el.getAttribute('data-change'); if (!k) return;
 if (k === 'name') { set().name = el.value.trim().slice(0, 40); profile().name = set().name; touch(); }
 else if (k === 'method') { set().method = el.value; touch(); toast(L('Times updated','Waqt update ho gaye','اوقات اپ ڈیٹ ہو گئے')); render(); }
 else if (k === 'country') {
  var cc = ONB.country(el.value); set().country = cc[0]; profile().country = cc[0];
  if (set().fiqh !== 'Jafari') set().method = cc[5];
  rev++; touch(); toast(L('Times updated','Waqt update ho gaye','اوقات اپ ڈیٹ ہو گئے')); render();
 }
 else if (k === 'import') {
  var file = el.files && el.files[0]; if (!file) return;
  var rd = new FileReader();
  rd.onload = function () { try { if (!window.confirm(L('Replace everything on this phone with this backup?','Is backup se sab kuch badal dein?','اس بیک اپ سے سب کچھ بدل دیں؟'))) return; DB = ST.importJSON(String(rd.result)); rev++; S.enter = true; toast(L('Backup imported','Backup import ho gaya','بیک اپ امپورٹ ہو گیا')); } catch (err) { toast(L('That file isn’t a Falah backup','Yeh Falah backup nahi','یہ فلاح بیک اپ نہیں')); } render(); };
  rd.readAsText(file);
 }
});
root.addEventListener('input', function (e) { if (ONB.active() && !S.sheet) ONB.input(e); });
root.addEventListener('keydown', function (e) {
 if (ONB.active() && !S.sheet) { if (ONB.keydown(e)) { e.preventDefault(); return; } }
 if (e.key === 'Escape' && S.sheet && !S.dbg) { closeSheetAnimated(); return; }
 if (e.key === 'Escape' && (S.sheet || S.dbg)) { S.sheet = null; S.dbg = false; render(); }
});

/* ================= sheet: in-place updates, close animation, swipe down ================= */
var PATCH = {fWhere: 1, fWhen: 1, fKh: 1, fSunnah: 1};
function patchMarkSheet() {
 var f = S.form, sh = root.querySelector('.sheet'); if (!sh) return;
 sh.querySelectorAll('[data-act=fWhere]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-arg') === f.where)); });
 sh.querySelectorAll('[data-act=fWhen]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-arg') === f.when)); });
 sh.querySelectorAll('[data-act=fKh]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-arg') === f.kh)); });
 sh.querySelectorAll('[data-act=fSunnah]').forEach(function (b) { b.setAttribute('aria-checked', String(!!f.sunnah)); });
}
var closing = false;
function closeSheetAnimated(fromY) {
 var sh = root.querySelector('.sheet'), sc = root.querySelector('.scrim');
 if (!sh || closing) { S.sheet = null; render(); return; }
 closing = true;
 sh.classList.add('stay'); if (sc) sc.classList.add('stay');
 sh.style.transition = 'transform .26s cubic-bezier(.4,0,1,1)';
 if (sc) { sc.style.transition = 'opacity .26s ease-out'; sc.style.opacity = '0'; }
 requestAnimationFrame(function () { sh.style.transform = 'translateY(' + (sh.offsetHeight + 40) + 'px)'; });
 setTimeout(function () { closing = false; S.sheet = null; render(); }, 270);
}
(function swipe() {
 var drag = null;
 root.addEventListener('touchstart', function (e) {
  var sh = e.target.closest && e.target.closest('.sheet'); if (!sh || closing || e.touches.length !== 1) return;
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  var onGrab = !!e.target.closest('[data-grab]');
  drag = {sh: sh, sc: root.querySelector('.scrim'), y0: e.touches[0].clientY, t0: Date.now(), dy: 0, grab: onGrab, active: false};
 }, {passive: true});
 root.addEventListener('touchmove', function (e) {
  if (!drag) return;
  var dy = e.touches[0].clientY - drag.y0;
  if (!drag.active) {
   if (dy <= 4) { if (dy < -4 && !drag.grab) drag = null; return; }
   if (!drag.grab && drag.sh.scrollTop > 0) { drag = null; return; }
   drag.active = true; drag.sh.classList.add('stay'); drag.sh.style.transition = 'none';
  }
  e.preventDefault();
  drag.dy = Math.max(0, dy);
  drag.sh.style.transform = 'translateY(' + drag.dy + 'px)';
  if (drag.sc) drag.sc.style.opacity = String(Math.max(0, 1 - drag.dy / (drag.sh.offsetHeight || 600)));
 }, {passive: false});
 function end() {
  if (!drag) return; var d = drag; drag = null; if (!d.active) return;
  var v = d.dy / Math.max(1, Date.now() - d.t0);
  if (d.dy > Math.min(140, d.sh.offsetHeight * 0.3) || (v > 0.5 && d.dy > 40)) { closeSheetAnimated(); return; }
  d.sh.style.transition = 'transform .32s cubic-bezier(.2,.9,.3,1.1)'; d.sh.style.transform = '';
  if (d.sc) { d.sc.style.transition = 'opacity .32s'; d.sc.style.opacity = ''; }
 }
 root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
})();

/* ================= live tick ================= */
var lastKey = '';
function liveKey() { makeCtx(); var s = C.cur >= 0 ? state(C.cur) + nowSub().k : '-'; return C.key + '|' + C.cur + '|' + s + '|' + Math.floor(C.t / 60000); }
function typing() { var a = document.activeElement; return a && root.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); }
setInterval(function () {
 var k = liveKey();
 if (ONB.active()) { lastKey = k; return; }   /* setup owns the screen: never re-render under the user's typing */
 if (k !== lastKey) { lastKey = k; if (!S.sheet && !S.cel && !typing()) { render(); return; } }
 var cd = root.querySelector('[data-live=cd]'); if (cd && C.cur >= 0) cd.textContent = hms(nowSub().ends);
 var wb = root.querySelector('[data-live=wbar]'); if (wb && C.cur >= 0) wb.style.width = (windowFrac() * 100).toFixed(2) + '%';
 var cdn = root.querySelector('[data-live=cdn]'); if (cdn) { var nx = nextPrayer(); if (nx >= 0) cdn.textContent = hms((C.W[nx].start - C.t) / 1000); }
}, 1000);
document.addEventListener('visibilitychange', function () { if (!document.hidden && !S.sheet && !typing() && !ONB.active()) { S.enter = false; render(); } });
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; });

/* ================= service worker ================= */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
 window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').then(function (r) { window.__falahSW = 'registered'; }, function (err) { window.__falahSW = 'failed'; }); });
}

/* onboarding talks back through these two */
F.rerender = render;
ONB.hooks = { openMasjid: function () { openMasjidEditor(null); S.tab = 'today'; S.sub = null; S.enter = true; render(); } };

lastKey = liveKey();
render();
window.Falah.debug = DEBUG ? {render: render, setTime: function (ms) { dbgSetTime(ms); render(); }, get offset() { return offset; }, skipOnboarding: function () { set().onboarded = true; touch(); S.enter = true; render(); }} : undefined;
})();
