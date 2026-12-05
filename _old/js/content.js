/* Falah · daily light (hadith + ayat) with a light regional slant.
   Items with `region` only appear for those regions. Items with `heavy: true`
   are never shown on someone's first day — the tone stays encouraging.
   Regions: 'sa' South Asia, 'gulf', 'west'. No region = everyone. */
(function (F) {
  'use strict';

  var LIGHT = [
    { id: 'm233', ref: 'Sahih Muslim 233',
      en: 'The five daily prayers wipe out sins between them, as long as major sins are avoided.',
      ro: 'Paanch namazein apne darmiyan ke gunah mita deti hain, jab tak kabira gunahon se bacha jaye.',
      ur: 'پانچ نمازیں اپنے درمیان ہونے والے گناہوں کو مٹا دیتی ہیں، جب تک کبیرہ گناہوں سے بچا جائے۔' },
    { id: 'b527', ref: 'Sahih al-Bukhari 527',
      en: 'The deed most beloved to Allah is prayer at its proper time.',
      ro: 'Allah ko sab se mehboob amal waqt par namaz parhna hai.',
      ur: 'اللہ کو سب سے زیادہ محبوب عمل وقت پر نماز پڑھنا ہے۔' },
    { id: 'm656', ref: 'Sahih Muslim 656',
      en: 'Whoever prays Isha in jamaat, it is as if he stood half the night. Whoever prays Fajr in jamaat, it is as if he stood the whole night.',
      ro: 'Jis ne Isha jamaat se parhi goya aadhi raat qayam kiya, aur jis ne Fajr jamaat se parhi goya poori raat.',
      ur: 'جس نے عشاء جماعت سے پڑھی گویا اس نے آدھی رات قیام کیا، اور جس نے فجر جماعت سے پڑھی گویا اس نے پوری رات قیام کیا۔' },
    { id: 'q2_45', ref: 'Al-Baqarah 2:45',
      en: 'And seek help through patience and prayer.',
      ro: 'Aur sabr aur namaz se madad hasil karo.',
      ur: 'اور صبر اور نماز سے مدد حاصل کرو۔' },
    { id: 'q29_45', ref: 'Al-Ankabut 29:45',
      en: 'Indeed, prayer keeps one away from indecency and wrongdoing.',
      ro: 'Be shak namaz be-hayai aur bure kaamon se rokti hai.',
      ur: 'بے شک نماز بے حیائی اور برے کاموں سے روکتی ہے۔' },
    /* South Asia: the hadith most often quoted in Pakistan about leaving prayer.
       Serious in tone, so it is kept out of a new user's first day. */
    { id: 'm82', ref: 'Sahih Muslim 82', region: 'sa', heavy: true,
      en: 'Between a man and disbelief and polytheism is the abandonment of prayer.',
      ro: 'Bande aur kufr o shirk ke darmiyan namaz chhorne ka farq hai.',
      ur: 'بندے اور کفر و شرک کے درمیان نماز چھوڑ دینے کا فرق ہے۔' },
    { id: 'q20_14', ref: 'Taha 20:14', region: 'sa',
      en: 'Indeed, I am Allah. There is no god but Me, so worship Me and establish prayer for My remembrance.',
      ro: 'Be shak main hi Allah hoon, mere siwa koi mabood nahi, pas meri ibadat karo aur mere zikr ke liye namaz qaim karo.',
      ur: 'بے شک میں ہی اللہ ہوں، میرے سوا کوئی معبود نہیں، پس میری عبادت کرو اور میری یاد کے لیے نماز قائم کرو۔' },
    { id: 'b504', ref: 'Sahih al-Bukhari 504', region: 'sa',
      en: 'Prayer in jamaat is better than praying alone by twenty-seven degrees.',
      ro: 'Jamaat ki namaz akele se sattais darje afzal hai.',
      ur: 'جماعت کی نماز اکیلے پڑھنے سے ستائیس درجے افضل ہے۔' },
    { id: 'q4_103', ref: 'An-Nisa 4:103', region: 'gulf,west',
      en: 'And when you have finished the prayer, remember Allah standing, sitting and lying on your sides.',
      ro: 'Jab namaz poori kar lo to khare, baithe aur leti haalat mein Allah ko yaad karo.',
      ur: 'اور جب نماز پوری کر لو تو کھڑے، بیٹھے اور لیٹے اللہ کو یاد کرو۔' },
    { id: 't2616', ref: 'Jami at-Tirmidhi 2616',
      en: 'The head of the matter is Islam, its pillar is prayer.',
      ro: 'Is maamle ki jarh Islam hai, aur uska sutoon namaz hai.',
      ur: 'اس معاملے کی جڑ اسلام ہے، اور اس کا ستون نماز ہے۔' }
  ];

  var REGION = {
    PK: 'sa', IN: 'sa', BD: 'sa', NP: 'sa', LK: 'sa', AF: 'sa', MV: 'sa',
    SA: 'gulf', AE: 'gulf', QA: 'gulf', KW: 'gulf', BH: 'gulf', OM: 'gulf', IQ: 'gulf', JO: 'gulf', EG: 'gulf',
    GB: 'west', US: 'west', CA: 'west', AU: 'west', NZ: 'west', IE: 'west', DE: 'west', FR: 'west',
    NL: 'west', BE: 'west', SE: 'west', NO: 'west', DK: 'west', ES: 'west', IT: 'west', AT: 'west', CH: 'west'
  };

  function regionOf(country) { return REGION[String(country || 'PK').toUpperCase()] || 'other'; }

  /* the pack for a country, newest-feeling first: region items are mixed in, not appended */
  function pack(country, allowHeavy) {
    var r = regionOf(country);
    return LIGHT.filter(function (it) {
      if (it.heavy && !allowHeavy) return false;
      if (!it.region) return true;
      return it.region.split(',').indexOf(r) >= 0;
    });
  }

  /* dayIndex: day of year. firstDay: true on the user's very first day. */
  function pick(country, dayIndex, firstDay) {
    var list = pack(country, !firstDay);
    if (!list.length) list = LIGHT.slice(0, 5);
    return list[((dayIndex % list.length) + list.length) % list.length];
  }

  function byId(id) { for (var i = 0; i < LIGHT.length; i++) if (LIGHT[i].id === id) return LIGHT[i]; return null; }

  F.Content = { LIGHT: LIGHT, pack: pack, pick: pick, byId: byId, regionOf: regionOf };
})(window.Falah = window.Falah || {});
