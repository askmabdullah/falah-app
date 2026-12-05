/* Falah onboarding: splash, 12 steps, three languages. From the design prototype. */
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const app=$('#app');
const P={fajr:{c:'#0894FF',t:'#0B6FD1',tint:'#E8F4FF'},dhuhr:{c:'#FF9004',t:'#C96500',tint:'#FFF3E0'},asr:{c:'#FF2E54',t:'#D81B43',tint:'#FFEAEE'},maghrib:{c:'#C959DD',t:'#A033B8',tint:'#F8ECFB'},isha:{c:'#5B4BFF',t:'#4B3BE8',tint:'#EEECFF'}};
const ORDER=['fajr','dhuhr','asr','maghrib','isha'];
/* sample set of countries: main city, clock zone, usual method (Fajr angle, Isha angle or minutes), school most common there */
const C={PK:{n:['Pakistan','Pakistan','پاکستان'],city:['Lahore','Lahore','لاہور'],lat:31.5204,lng:74.3587,z:'Asia/Karachi',m:{fajr:18,isha:18},f:'hanafi'},
IN:{n:['India','India','بھارت'],city:['Delhi','Delhi','دہلی'],lat:28.6139,lng:77.209,z:'Asia/Kolkata',m:{fajr:18,isha:18},f:'hanafi'},
BD:{n:['Bangladesh','Bangladesh','بنگلہ دیش'],city:['Dhaka','Dhaka','ڈھاکہ'],lat:23.8103,lng:90.4125,z:'Asia/Dhaka',m:{fajr:18,isha:18},f:'hanafi'},
SA:{n:['Saudi Arabia','Saudi Arab','سعودی عرب'],city:['Riyadh','Riyadh','ریاض'],lat:24.7136,lng:46.6753,z:'Asia/Riyadh',m:{fajr:18.5,ishaMin:90},f:'hanbali'},
TR:{n:['Türkiye','Turkiye','ترکیہ'],city:['Istanbul','Istanbul','استنبول'],lat:41.0082,lng:28.9784,z:'Europe/Istanbul',m:{fajr:18,isha:17},f:'hanafi'},
ID:{n:['Indonesia','Indonesia','انڈونیشیا'],city:['Jakarta','Jakarta','جکارتہ'],lat:-6.2088,lng:106.8456,z:'Asia/Jakarta',m:{fajr:20,isha:18},f:'shafii'},
MY:{n:['Malaysia','Malaysia','ملائیشیا'],city:['Kuala Lumpur','Kuala Lumpur','کوالالمپور'],lat:3.139,lng:101.6869,z:'Asia/Kuala_Lumpur',m:{fajr:20,isha:18},f:'shafii'},
EG:{n:['Egypt','Misr','مصر'],city:['Cairo','Qahira','قاہرہ'],lat:30.0444,lng:31.2357,z:'Africa/Cairo',m:{fajr:19.5,isha:17.5},f:null},
IR:{n:['Iran','Iran','ایران'],city:['Tehran','Tehran','تہران'],lat:35.6892,lng:51.389,z:'Asia/Tehran',m:{fajr:17.7,isha:14,maghrib:4.5},f:'jafari'},
MA:{n:['Morocco','Marakash','مراکش'],city:['Casablanca','Casablanca','کاسابلانکا'],lat:33.5731,lng:-7.5898,z:'Africa/Casablanca',m:{fajr:18,isha:17},f:'maliki'},
GB:{n:['United Kingdom','Bartania','برطانیہ'],city:['London','London','لندن'],lat:51.5074,lng:-0.1278,z:'Europe/London',m:{fajr:18,isha:17},f:null},
US:{n:['United States','America','امریکہ'],city:['New York','New York','نیویارک'],lat:40.7128,lng:-74.006,z:'America/New_York',m:{fajr:15,isha:15},f:null}};
/* sample cities for each country: names, lat, lng, and a clock zone when it differs from the country's */
const CS={PK:[[['Lahore','Lahore','لاہور'],31.5204,74.3587],[['Karachi','Karachi','کراچی'],24.8607,67.0011],[['Islamabad','Islamabad','اسلام آباد'],33.6844,73.0479],[['Rawalpindi','Rawalpindi','راولپنڈی'],33.5651,73.0169],[['Faisalabad','Faisalabad','فیصل آباد'],31.4504,73.135],[['Multan','Multan','ملتان'],30.1575,71.5249],[['Peshawar','Peshawar','پشاور'],34.0151,71.5249],[['Quetta','Quetta','کوئٹہ'],30.1798,66.975]],
IN:[[['Delhi','Delhi','دہلی'],28.6139,77.209],[['Mumbai','Mumbai','ممبئی'],19.076,72.8777],[['Hyderabad','Hyderabad','حیدرآباد'],17.385,78.4867],[['Lucknow','Lucknow','لکھنؤ'],26.8467,80.9462],[['Kolkata','Kolkata','کولکتہ'],22.5726,88.3639]],
BD:[[['Dhaka','Dhaka','ڈھاکہ'],23.8103,90.4125],[['Chattogram','Chattogram','چٹاگانگ'],22.3569,91.7832],[['Sylhet','Sylhet','سلہٹ'],24.8949,91.8687],[['Khulna','Khulna','کھلنا'],22.8456,89.5403]],
SA:[[['Riyadh','Riyadh','ریاض'],24.7136,46.6753],[['Makkah','Makkah','مکہ'],21.4225,39.8262],[['Madinah','Madinah','مدینہ'],24.4672,39.6112],[['Jeddah','Jeddah','جدہ'],21.4858,39.1925],[['Dammam','Dammam','دمام'],26.4207,50.0888]],
TR:[[['Istanbul','Istanbul','استنبول'],41.0082,28.9784],[['Ankara','Ankara','انقرہ'],39.9334,32.8597],[['Izmir','Izmir','ازمیر'],38.4237,27.1428],[['Bursa','Bursa','برسا'],40.1885,29.061]],
ID:[[['Jakarta','Jakarta','جکارتہ'],-6.2088,106.8456],[['Surabaya','Surabaya','سورابایا'],-7.2575,112.7521],[['Bandung','Bandung','بانڈونگ'],-6.9175,107.6191],[['Medan','Medan','میدان'],3.5952,98.6722]],
MY:[[['Kuala Lumpur','Kuala Lumpur','کوالالمپور'],3.139,101.6869],[['Johor Bahru','Johor Bahru','جوہر بہرو'],1.4927,103.7414],[['George Town','George Town','جارج ٹاؤن'],5.4141,100.3288],[['Kota Kinabalu','Kota Kinabalu','کوٹا کنابالو'],5.9804,116.0735]],
EG:[[['Cairo','Qahira','قاہرہ'],30.0444,31.2357],[['Alexandria','Iskandariya','اسکندریہ'],31.2001,29.9187],[['Giza','Giza','جیزہ'],30.0131,31.2089],[['Luxor','Luxor','الاقصر'],25.6872,32.6396]],
IR:[[['Tehran','Tehran','تہران'],35.6892,51.389],[['Mashhad','Mashhad','مشہد'],36.2605,59.6168],[['Isfahan','Isfahan','اصفہان'],32.6546,51.668],[['Shiraz','Shiraz','شیراز'],29.5918,52.5837]],
MA:[[['Casablanca','Casablanca','کاسابلانکا'],33.5731,-7.5898],[['Rabat','Rabat','رباط'],34.0209,-6.8416],[['Marrakesh','Marrakesh','مراکش شہر'],31.6295,-7.9811],[['Fes','Fes','فاس'],34.0181,-5.0078]],
GB:[[['London','London','لندن'],51.5074,-0.1278],[['Birmingham','Birmingham','برمنگھم'],52.4862,-1.8904],[['Manchester','Manchester','مانچسٹر'],53.4808,-2.2426],[['Bradford','Bradford','بریڈفورڈ'],53.796,-1.7594],[['Glasgow','Glasgow','گلاسگو'],55.8642,-4.2518]],
US:[[['New York','New York','نیویارک'],40.7128,-74.006,'America/New_York'],[['Chicago','Chicago','شکاگو'],41.8781,-87.6298,'America/Chicago'],[['Houston','Houston','ہیوسٹن'],29.7604,-95.3698,'America/Chicago'],[['Los Angeles','Los Angeles','لاس اینجلس'],34.0522,-118.2437,'America/Los_Angeles'],[['Dearborn','Dearborn','ڈیئربورن'],42.3223,-83.1763,'America/Detroit']]};
const ZCITY={'America/Chicago':1,'America/Los_Angeles':3,'America/Detroit':4};
const ZONE={'Asia/Karachi':'PK','Asia/Kolkata':'IN','Asia/Calcutta':'IN','Asia/Dhaka':'BD','Asia/Riyadh':'SA','Europe/Istanbul':'TR','Asia/Jakarta':'ID','Asia/Kuala_Lumpur':'MY','Africa/Cairo':'EG','Asia/Tehran':'IR','Africa/Casablanca':'MA','Europe/London':'GB','America/New_York':'US','America/Chicago':'US','America/Denver':'US','America/Los_Angeles':'US'};
const F={hanafi:{n:['Hanafi','Hanafi','حنفی'],i:['Imam Abu Hanifa','Imam Abu Hanifa','امام ابو حنیفہ']},shafii:{n:['Shafi‘i','Shafi‘i','شافعی'],i:['Imam al-Shafi‘i','Imam Shafi‘i','امام شافعی']},maliki:{n:['Maliki','Maliki','مالکی'],i:['Imam Malik','Imam Malik','امام مالک']},hanbali:{n:['Hanbali','Hanbali','حنبلی'],i:['Imam Ahmad ibn Hanbal','Imam Ahmad bin Hanbal','امام احمد بن حنبل']},jafari:{n:['Ja‘fari','Ja‘fari','جعفری'],i:['Imam Ja‘far al-Sadiq','Imam Ja‘far Sadiq','امام جعفر صادق']}};
const FK=Object.keys(F);
const FREADY={hanafi:1},fdef=()=>{const f=C[S.country]&&C[S.country].f;return FREADY[f]?f:'hanafi'};
const PN={fajr:['Fajr','Fajr','فجر'],dhuhr:['Dhuhr','Zuhr','ظہر'],asr:['Asr','Asr','عصر'],maghrib:['Maghrib','Maghrib','مغرب'],isha:['Isha','Isha','عشاء']};
const T={s0a:['Pray all five.','Paanchon namazein.','پانچوں نمازیں۔'],s0b:['On time.','Waqt par.','وقت پر۔'],
s0p:['A calm place for your five prayers. It shapes itself around you.','Aap ki paanch namazon ke liye ek pur-sukoon jagah. Yeh aap ke mutabiq dhal jati hai.','آپ کی پانچ نمازوں کے لیے ایک پُرسکون جگہ۔ یہ آپ کے مطابق ڈھل جاتی ہے۔'],
lang:['Your language','Aap ki zaban','آپ کی زبان'],start:['Get started','Shuru karein','شروع کریں'],
signin:['Used Falah before? <u>Sign in</u>','Pehle Falah use kiya hai? <u>Sign in</u>','پہلے فلاح استعمال کی ہے؟ <u>سائن اِن</u>'],
nameh:['What should we <em>call you?</em>','Hum aap ko <em>kya kahein?</em>','ہم آپ کو <em>کیا کہیں؟</em>'],namep:['Only your first name.','Sirf pehla naam.','صرف پہلا نام۔'],nameph:['Your name','Aap ka naam','آپ کا نام'],
salam:['Assalamu alaikum,','Assalamu alaikum,','السلام علیکم،'],cont:['Continue','Aage barhein','آگے بڑھیں'],
genh:['Who is this <em>for?</em>','Yeh kis ke <em>liye hai?</em>','یہ کس کے <em>لیے ہے؟</em>'],genp:['Falah is built differently for each.','Falah dono ke liye alag bani hai.','فلاح دونوں کے لیے الگ بنی ہے۔'],
bro:['Brother','Bhai','بھائی'],bros:['Masjid, jamaat and Jumu’ah','Masjid, jamaat aur Juma','مسجد، جماعت اور جمعہ'],sis:['Sister','Behen','بہن'],siss:['Prayer at home, and private days','Ghar par namaz, aur private din','گھر پر نماز، اور نجی دن'],
gennote:['Stays private. You can change it later.','Yeh private rehta hai. Baad mein badal sakte hain.','یہ نجی رہتا ہے۔ بعد میں بدل سکتے ہیں۔'],
ageh:['What is your <em>date of birth?</em>','Aap ki date of birth <em>kya hai?</em>','آپ کی تاریخِ پیدائش <em>کیا ہے؟</em>'],agep:['So Qaza counts from the right day.','Taake Qaza sahi din se gini jaye.','تاکہ قضا صحیح دن سے گنی جائے۔'],dday:['Day','Din','دن'],dmon:['Month','Mahina','مہینہ'],dyr:['Year','Saal','سال'],agechip:['You are {n} years old','Aap {n} saal ke hain','آپ کی عمر {n} سال ہے'],agenote:['Tap any part to change it. This stays private.','Badalne ke liye kisi hisse par tap karein. Yeh private rehta hai.','بدلنے کے لیے کسی حصے پر ٹیپ کریں۔ یہ نجی رہتا ہے۔'],bornp:['I was born on','Meri date of birth','میری تاریخِ پیدائش'],bnext:['Next','Agla','اگلا'],bdone:['Done','Ho gaya','ہو گیا'],
couh:['Where in the <em>world?</em>','Dunya mein <em>kahan?</em>','دنیا میں <em>کہاں؟</em>'],coup:['Found from your phone’s clock. Change it if it is wrong.','Aap ke phone ki ghari se mila. Ghalat ho to badal dein.','آپ کے فون کی گھڑی سے ملا۔ غلط ہو تو بدل دیں۔'],chg:['Change','Badlein','بدلیں'],
qib:['Qibla <b>{d}°</b> · <b>{k} km</b> to Makkah','Qibla <b>{d}°</b> · Makkah <b>{k} km</b>','قبلہ <b>{d}°</b> · مکہ <b>{k} کلومیٹر</b>'],
fiqh:['Which school do <em>you follow?</em>','Aap kis fiqh par <em>amal karte hain?</em>','آپ کس فقہ پر <em>عمل کرتے ہیں؟</em>'],fiqp:['It sets your prayer times. Hanafi is ready now.','Is se namaz ke auqat tay hote hain. Abhi Hanafi tayyar hai.','اس سے نماز کے اوقات طے ہوتے ہیں۔ ابھی حنفی تیار ہے۔'],soon:['Coming soon','Jald aa raha hai','جلد آ رہا ہے'],fsoon:['{f} is coming soon.','{f} jald aa raha hai.','{f} جلد آ رہا ہے۔'],
asrlab:['Asr today in {c}','Aaj {c} mein Asr','آج {c} میں عصر'],common:['Common here','Yahan aam','یہاں عام'],
fiqnote:['The other schools are coming soon.','Baaqi schools jald aa rahe hain.','باقی مکاتبِ فکر جلد آ رہے ہیں۔'],
cith:['Which <em>city?</em>','Kaun sa <em>shehar?</em>','کون سا <em>شہر؟</em>'],citp:['Prayer times change from city to city.','Namaz ke auqat har shehar mein alag hote hain.','نماز کے اوقات ہر شہر میں الگ ہوتے ہیں۔'],useloc:['Use my location','Meri location lein','میری لوکیشن لیں'],
locno:['Location is not available in this preview. Pick your city.','Is preview mein location nahi mil sakti. Apna shehar chunein.','اس پریویو میں لوکیشن نہیں مل سکتی۔ اپنا شہر چنیں۔'],locfar:['You are outside this sample list. Pick the nearest city.','Aap is sample list se bahar hain. Qareebi shehar chunein.','آپ اس نمونہ فہرست سے باہر ہیں۔ قریبی شہر چنیں۔'],locok:['Found you near <b>{c}</b>.','Aap <b>{c}</b> ke qareeb hain.','آپ <b>{c}</b> کے قریب ہیں۔'],tday:['Today in {c}','Aaj {c} mein','آج {c} میں'],
habh:['How is your salah <em>these days?</em>','Aaj kal namaz <em>kaisi chal rahi hai?</em>','آج کل نماز <em>کیسی چل رہی ہے؟</em>'],habp:['Whatever it is, we start from there.','Jo bhi ho, hum wahin se shuru karenge.','جو بھی ہو، ہم وہیں سے شروع کریں گے۔'],
hab1:['All five, every day','Paanchon, har roz','پانچوں، ہر روز'],hab1s:['Help me keep it.','Ise qaim rakhne mein madad karein.','اسے قائم رکھنے میں مدد کریں۔'],hab2:['Most days, but some slip','Aksar, magar kuch reh jati hain','اکثر، مگر کچھ رہ جاتی ہیں'],hab2s:['Help me close the gaps.','Kami poori karne mein madad karein.','کمی پوری کرنے میں مدد کریں۔'],hab3:['Starting again','Naye sire se shuruaat','نئے سرے سے شروعات'],hab3s:['Help me begin, gently.','Aaraam se shuru karne mein madad karein.','آرام سے شروع کرنے میں مدد کریں۔'],
remh:['Remind you at <em>prayer time?</em>','Namaz ke waqt <em>yaad dilayein?</em>','نماز کے وقت <em>یاد دلائیں؟</em>'],remp:['A quiet nudge, so no prayer slips by.','Halki si yaad dehani, taake koi namaz reh na jaye.','ہلکی سی یاد دہانی، تاکہ کوئی نماز رہ نہ جائے۔'],
rem1:['When each prayer begins','Jab har namaz ka waqt shuru ho','جب ہر نماز کا وقت شروع ہو'],rem2:['20 min before its time ends','Waqt khatam hone se 20 min pehle','وقت ختم ہونے سے 20 منٹ پہلے'],remon:['Turn on reminders','Yaad dehani on karein','یاد دہانی آن کریں'],remskip:['Not now','Abhi nahi','ابھی نہیں'],
remnote:['Your phone will ask once. You can change this anytime.','Aap ka phone ek baar ijazat mangega. Baad mein badal sakte hain.','آپ کا فون ایک بار اجازت مانگے گا۔ بعد میں بدل سکتے ہیں۔'],remA:['Time to pray.','Namaz ka waqt ho gaya.','نماز کا وقت ہو گیا۔'],remB:['{p} ends in 20 min','{p} mein 20 min baqi','{p} میں 20 منٹ باقی'],remBs:['There is still time.','Abhi waqt hai.','ابھی وقت ہے۔'],now:['now','abhi','ابھی'],
remok:['Reminders on','Yaad dehani on','یاد دہانی آن'],goal_all:['First goal: all five on time, 7 days','Pehla goal: 7 din, paanchon waqt par','پہلا ہدف: 7 دن، پانچوں وقت پر'],goal_some:['First goal: all five today','Pehla goal: aaj paanchon','پہلا ہدف: آج پانچوں'],goal_new:['First goal: one prayer today','Pehla goal: aaj ek namaz','پہلا ہدف: آج ایک نماز'],
acch:['Keep your record <em>safe.</em>','Apna record <em>mehfooz karein.</em>','اپنا ریکارڈ <em>محفوظ کریں۔</em>'],accp:['One code, no password. Your record follows you to any phone.','Sirf ek code, koi password nahi. Aap ka record har phone par aap ke sath.','صرف ایک کوڈ، کوئی پاس ورڈ نہیں۔ آپ کا ریکارڈ ہر فون پر آپ کے ساتھ۔'],
accinh:['Welcome <em>back.</em>','Dobara <em>khush aamdeed.</em>','دوبارہ <em>خوش آمدید۔</em>'],accinp:['Use the email or phone you signed up with.','Wahi email ya phone likhein jis se account banaya tha.','وہی ای میل یا فون لکھیں جس سے اکاؤنٹ بنایا تھا۔'],
accem:['Email','Email','ای میل'],accph:['Phone','Phone','فون'],albl_e:['Your email','Aap ka email','آپ کا ای میل'],albl_p:['Your phone number','Aap ka phone number','آپ کا فون نمبر'],phph:['Phone number','Phone number','فون نمبر'],
accsend:['Send me a code','Mujhe code bhejein','مجھے کوڈ بھیجیں'],accnote:['Only used to sign you in.','Sirf sign in ke liye istemal hoga.','صرف سائن اِن کے لیے استعمال ہوگا۔'],proto:['Prototype: nothing is sent or saved.','Prototype: kuch bheja ya save nahi hota.','پروٹوٹائپ: کچھ بھیجا یا محفوظ نہیں ہوتا۔'],
codh:['Enter the <em>6 digits.</em>','6 hindse <em>likhein.</em>','6 ہندسے <em>لکھیں۔</em>'],codp:['Sent to {d}.','{d} par bheja gaya.','{d} پر بھیجا گیا۔'],codagain:['Send again in <b>{t}</b>','<b>{t}</b> mein dobara bhej sakte hain','<b>{t}</b> میں دوبارہ بھیج سکتے ہیں'],codnow:['Send again','Dobara bhejein','دوبارہ بھیجیں'],
codbad:['That code did not match. Try again.','Code match nahi hua. Dobara likhein.','کوڈ میچ نہیں ہوا۔ دوبارہ لکھیں۔'],codproto:['Prototype: no code is sent. Type any 6 digits. 000000 shows a wrong code.','Prototype: code nahi bheja jata. Koi bhi 6 hindse likhein. 000000 ghalat code dikhata hai.','پروٹوٹائپ: کوڈ نہیں بھیجا جاتا۔ کوئی بھی 6 ہندسے لکھیں۔ 000000 غلط کوڈ دکھاتا ہے۔'],
codok:['You are in, <em>{n}.</em>','Khush aamdeed, <em>{n}.</em>','خوش آمدید، <em>{n}۔</em>'],codsaved:['Your record is saved.','Aap ka record mehfooz hai.','آپ کا ریکارڈ محفوظ ہے۔'],codback:['Your record is back.','Aap ka record wapas aa gaya.','آپ کا ریکارڈ واپس آ گیا۔'],
revh:['Ready, <em>{n}.</em>','Tayyar hai, <em>{n}.</em>','تیار ہے، <em>{n}۔</em>'],revp:['Made from your answers. This is your Today.','Aap ke jawabon se bani. Yeh hai aap ka Aaj.','آپ کے جوابوں سے بنی۔ یہ ہے آپ کا آج۔'],
left:['<em>left</em> to pray','namaz ke liye <em>baqi</em>','نماز کے لیے باقی'],until:['<em>until</em> {p}','{p} mein <em>baqi</em>','{p} میں باقی'],
ends:['Ends at <b dir="ltr">{t}</b>','Khatam <b dir="ltr">{t}</b>','اختتام <b dir="ltr">{t}</b>'],begins:['Begins <b dir="ltr">{t}</b>','Shuru <b dir="ltr">{t}</b>','آغاز <b dir="ltr">{t}</b>'],
sch:[' · {s} times',' · {s} auqat',' · {s} اوقات'],hr:['hr','ghante','گھنٹے'],mn:['min','min','منٹ']};
const S={lang:0,name:'',gender:null,age:24,dob:{d:15,m:6,y:2002},country:'PK',city:0,gps:null,fiqh:'hanafi',habit:null,rem:{start:true,end:true,on:null},acc:{mode:'email',dest:''},signin:false,step:0,fiqhTouched:false};
const DIAL={PK:'+92',IN:'+91',BD:'+880',SA:'+966',TR:'+90',ID:'+62',MY:'+60',EG:'+20',IR:'+98',MA:'+212',GB:'+44',US:'+1'},esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L=()=>S.lang, tx=(k,o)=>{let s=T[k][L()];if(o)for(const a in o)s=s.split('{'+a+'}').join(o[a]);return s};
const buzz=n=>{try{const ua=navigator.userActivation;if(navigator.vibrate&&(!ua||ua.hasBeenActive))navigator.vibrate(n||6)}catch(e){}};

/* ---------- prayer times (adhan library, see js/times.js) ---------- */
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
function ptimes(lat,lng,tz,dt,o){return Falah.times(lat,lng,tz,dt,o)}
function zoneNow(z){const d=new Date();try{const p={};new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(d).forEach(x=>p[x.type]=+x.value);const u=Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second);return{off:Math.round((u-d.getTime())/60000)/60,y:p.year,m:p.month,d:p.day,h:p.hour%24+p.minute/60+p.second/3600}}catch(e){return{off:-d.getTimezoneOffset()/60,y:d.getFullYear(),m:d.getMonth()+1,d:d.getDate(),h:d.getHours()+d.getMinutes()/60}}}
function method(code,fiqh){const c=C[code];if(fiqh==='jafari')return{fajr:16,isha:14,maghrib:4,asr:1};return Object.assign({},c.m,{asr:fiqh==='hanafi'?2:1,code})}
function cityOf(code){code=code||S.country;const g=S.gps;if(g&&g.cc===code)return g;const a=CS[code][code===S.country?S.city:0];return{n:a[0],lat:a[1],lng:a[2],z:a[3]||C[code].z}}
function timesFor(code,fiqh){const p=cityOf(code),n=zoneNow(p.z);return{t:ptimes(p.lat,p.lng,n.off,n,method(code,fiqh)),now:n}}
function clock(h){h=((h%24)+24)%24;let m=Math.round(h*60)%1440;const H=Math.floor(m/60),M=m%60;return(((H+11)%12)+1)+':'+String(M).padStart(2,'0')}
function clockAP(h){h=((h%24)+24)%24;const m=Math.round(h*60)%1440;return clock(h)+(m<720?' AM':' PM')}

/* ---------- copy in three languages ---------- */
function applyText(){app.classList.toggle('ur',L()===2);app.classList.toggle('ru',L()===1);app.dir=L()===2?'rtl':'ltr';document.documentElement.lang=['en','ur-Latn','ur'][L()];
 $$('[data-t]').forEach(e=>{e.innerHTML=T[e.dataset.t][L()]});$('#name').placeholder=T.nameph[L()];
 $('#goRem').textContent=T[S.rem.start||S.rem.end?'remon':'cont'][L()];drawFan();drawCountry(false);buildCities();drawCity(false);buildFiqh();drawAsr(false);drawRem();drawAcc();dobTok(false);if(S.step===11)codeText();if(S.step===9)drawReveal();placeThumb()}
function placeThumb(){const b=$('#seg button[aria-pressed=true]'),th=$('#thumb');th.style.width=b.offsetWidth+'px';th.style.transform='translateX('+b.offsetLeft+'px)'}
$$('#seg button').forEach((b,i)=>b.addEventListener('click',()=>{if(S.lang===i)return;buzz();$$('#seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));placeThumb();$('#s0').classList.add('swapping');setTimeout(()=>{S.lang=i;applyText();$('#s0').classList.remove('swapping')},230)}));

/* ---------- scenes ---------- */
const ACC=['fajr','fajr','dhuhr','asr','maghrib','isha','fajr','dhuhr','asr',null,'maghrib','isha'],NQ=8,LAST=9,MAXS=11;
/* colour schemes: five prayer colours, and for some schemes one accent for the whole app */
const SKY={fajr:['#0894FF','#0B6FD1','#E8F4FF'],dhuhr:['#F5B400','#9A6900','#FFF5D8'],asr:['#FF8A1F','#C05A00','#FFEEDC'],maghrib:['#E2572B','#B8431B','#FDEADF'],isha:['#2F5BEA','#2247C4','#E9EFFF']};
const OLD={fajr:['#0894FF','#0B6FD1','#E8F4FF'],dhuhr:['#FF9004','#C96500','#FFF3E0'],asr:['#FF2E54','#D81B43','#FFEAEE'],maghrib:['#C959DD','#A033B8','#F8ECFB'],isha:['#5B4BFF','#4B3BE8','#EEECFF']};
const BASE={n:['#2F6BFF','#1D55D8','#E9F0FF'],m:['#2F6BFF','#1D55D8','#E9F0FF'],f:['#E05C84','#B8395F','#FDEFF3']};
const SCH={you:{p:SKY,base:true},old:{p:OLD},sky:{p:SKY},green:{p:SKY,one:['#0E9F7F','#0A7A62','#E1F5EF']},sand:{p:SKY,one:['#C08A1E','#8F6410','#F6EFE0']},blue:{p:SKY,one:['#2F6BFF','#1D55D8','#E9F0FF']}};
let ONE=null,BASEON=false,ready=false;
function accentOf(k,time){if(ONE)return ONE;if(BASEON&&!time){const a=BASE[S.gender||'n'];return{c:a[0],t:a[1],tint:a[2]}}return P[k]}
function setAccent(k,time){const p=accentOf(k,time);app.style.setProperty('--c',p.c);app.style.setProperty('--t',p.t);app.style.setProperty('--tint',p.tint);app.classList.toggle('base',BASEON||!!ONE)}
function setScheme(id){const sc=SCH[id]||SCH.sky;S.scheme=id;ORDER.forEach((k,i)=>{const a=sc.p[k];P[k]={c:a[0],t:a[1],tint:a[2]};app.style.setProperty('--p'+(i+1),a[0])});ONE=sc.one?{c:sc.one[0],t:sc.one[1],tint:sc.one[2]}:null;BASEON=!!sc.base;
 if(!ready)return;$('#tl').innerHTML='';$('#trow5').innerHTML='';lastT=null;drawFan();drawCity(false);buildFiqh();drawAsr(false);if(S.step===LAST)drawReveal();else setAccent(ACC[S.step])}
function go(n){if(n<0||n>MAXS)return;const prev=S.step;S.step=n;
 $$('.scene').forEach((s,i)=>{s.classList.toggle('on',i===n);s.classList.toggle('out',i===prev&&n>prev)});
 setTimeout(()=>$$('.scene.out').forEach(s=>s.classList.remove('out')),600);
 $('#bar').classList.toggle('hide',n===0||n===LAST);$('#bar').classList.toggle('solo',n>LAST);
 $$('#prog i').forEach((s,i)=>{s.style.setProperty('--f',i<n-1?1:(i===n-1?.5:0));s.classList.toggle('cur',i===n-1)});
 if(n>=1&&n<=NQ){$('#count').textContent=n+' / '+NQ;$('#prog').setAttribute('aria-label','Step '+n+' of '+NQ)}
 if(n===LAST){drawReveal()}else setAccent(ACC[n]);
 if(n===1)setTimeout(()=>{try{$('#name').focus({preventScroll:true})}catch(e){}},650);else $('#name').blur();
 if(n===10){drawAcc();setTimeout(()=>{if(S.step===10)try{accEl().focus({preventScroll:true})}catch(e){}},700)}else{$('#aemail').blur();$('#aphone').blur()}
 if(n===11)codeEnter();else{clearInterval(otpT);$('#code').blur()}
 if(n===3)dobEnter();else if(dobPart){clearTimeout(dobT);dobOpen(null)}else clearTimeout(dobT);if(n===4)globeEnter();if(n===5){buildCities();drawCity(false)}if(n===6){if(!S.fiqhTouched)S.fiqh=fdef();buildFiqh();drawAsr(false)}if(n===8)drawRem();
 globeOn=(n===4)}
$('#back').addEventListener('click',()=>{buzz();if(S.step===10&&S.signin){S.signin=false;go(0)}else go(S.step-1)});
$('#go0').addEventListener('click',()=>{buzz(10);S.signin=false;go(1)});
$('.signin').addEventListener('click',()=>{buzz(10);S.signin=true;go(10)});

/* tilt: objects lean toward the finger */
$$('.tilt').forEach(t=>{const box=t.parentElement;box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;t.style.setProperty('--ry',(x*16).toFixed(1)+'deg');t.style.setProperty('--rx',(-y*14).toFixed(1)+'deg')});
 const back=()=>{t.style.setProperty('--ry','0deg');t.style.setProperty('--rx','0deg')};box.addEventListener('pointerleave',back);box.addEventListener('pointerup',back)});

/* 0 · the five cards */
function drawFan(){const {t}=timesFor(S.country,S.fiqh),X=[-130,-69,0,69,130],Y=[30,8,0,8,30],R=[-14,-7,0,7,14],Z=[0,34,68,34,0];
 $('#fan').innerHTML=ORDER.map((k,i)=>'<button type="button" class="pc" style="--i:'+i+';--x:'+X[i]+'px;--y:'+Y[i]+'px;--r:'+R[i]+'deg;--z:'+Z[i]+'px;--pt:'+P[k].t+(i>2?';--ta:right;--al:flex-end':'')+'" aria-label="'+PN[k][0]+'"><b><span class="ck"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span><span><span class="nm" style="display:block">'+PN[k][L()]+'</span><span class="tm" style="display:block">'+clock(t[k])+'</span></span></b></button>').join('');
 $$('#fan .pc').forEach(c=>c.addEventListener('click',()=>hop(c)))}
function hop(c){buzz();c.classList.remove('hop');void c.offsetWidth;c.classList.add('hop')}
let wv=0;setInterval(()=>{if(S.step!==0)return;const cs=$$('#fan .pc');if(cs.length)hop(cs[wv++%5])},3400);

/* 1 · name */
const nameEl=$('#name');
nameEl.addEventListener('input',()=>{S.name=nameEl.value.trim();const n=Math.min(5,S.name.length);$$('#ndots .l').forEach((d,i)=>d.classList.toggle('lit',i<n));$('#ndots .d').classList.toggle('lit',n>=5);$('#go1').disabled=S.name.length<2;const c=$('#ncard');c.classList.remove('nudge');void c.offsetWidth;c.classList.add('nudge');buzz(4)});
nameEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&S.name.length>=2){nameEl.blur();go(2)}});
$('#go1').addEventListener('click',()=>{buzz(10);go(2)});

/* 2 · brother or sister */
$$('.gcard').forEach(b=>b.addEventListener('click',()=>{buzz(10);S.gender=b.dataset.g;setAccent(ACC[S.step]);$$('.gcard').forEach(x=>{x.classList.toggle('sel',x===b);x.classList.toggle('dim',x!==b);x.setAttribute('aria-pressed',x===b)});clearTimeout(go.t);go.t=setTimeout(()=>go(3),850)}));

/* 3 · date of birth wheels */
const MON=[['January','February','March','April','May','June','July','August','September','October','November','December'],null,['جنوری','فروری','مارچ','اپریل','مئی','جون','جولائی','اگست','ستمبر','اکتوبر','نومبر','دسمبر']];MON[1]=MON[0];
const NOWD=new Date(),YMAX=NOWD.getFullYear()-7,YMIN=NOWD.getFullYear()-100,DSTEP=21,DRAD=104,DPX=38;
let dD,dM,dY,dobLock=0,dobT=0;
function mkDrum(el,n,label){const items=[];for(let i=0;i<n;i++){const e=document.createElement('span');e.className='di';el.appendChild(e);items.push(e)}
 const d={el,n,max:n-1,pos:0,vel:0,drag:null,raf:0,val:-1,moving:false};
 d.text=()=>items.forEach((e,i)=>e.textContent=label(i));
 d.draw=()=>{const near=Math.max(0,Math.min(d.max,Math.round(d.pos)));items.forEach((e,i)=>{const dd=i-d.pos;if(Math.abs(dd)>3.7||i>d.max){e.style.display='none';return}e.style.display='flex';e.style.transform='translateZ(-'+DRAD+'px) rotateX('+(-dd*DSTEP)+'deg) translateZ('+DRAD+'px)';e.style.opacity=Math.max(0,Math.pow(Math.cos(Math.min(1.5,Math.abs(dd)*DSTEP*Math.PI/180)),1.15));e.classList.toggle('cur',i===near)});
  if(near!==d.val){d.val=near;el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',d.max);el.setAttribute('aria-valuenow',near);el.setAttribute('aria-valuetext',label(near));if(!dobLock)buzz(3);dobSet()}};
 d.loop=()=>{if(d.drag)return;d.vel*=.92;if(Math.abs(d.vel)>.004)d.pos+=d.vel;else{d.vel=0;d.pos+=(Math.round(d.pos)-d.pos)*.2}
  d.pos=Math.max(-.3,Math.min(d.max+.3,d.pos));d.draw();if(Math.abs(d.vel)>.004||Math.abs(Math.round(d.pos)-d.pos)>.004)d.raf=requestAnimationFrame(d.loop);else{d.pos=Math.round(d.pos);d.moving=false;d.draw();dobSet()}};
 d.to=(v,delay)=>{cancelAnimationFrame(d.raf);d.vel=0;d.moving=true;const t0=performance.now(),from=d.pos;(function a(now){const p=Math.min(1,(now-t0-(delay||0))/760);if(p>0){const e=1-Math.pow(1-p,3);d.pos=from+(v-from)*(e+Math.sin(p*Math.PI)*.05)}d.draw();if(p<1)d.raf=requestAnimationFrame(a);else{d.pos=v;d.moving=false;d.draw();dobSet()}})(t0)};
 el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);cancelAnimationFrame(d.raf);d.moving=true;d.drag={y:e.clientY,p:d.pos,ly:e.clientY,lt:performance.now(),moved:false};d.vel=0});
 el.addEventListener('pointermove',e=>{if(!d.drag)return;const dy=e.clientY-d.drag.y;if(Math.abs(dy)>4)d.drag.moved=true;d.pos=Math.max(-.4,Math.min(d.max+.4,d.drag.p-dy/DPX));const now=performance.now();d.vel=-(e.clientY-d.drag.ly)/DPX/Math.max(1,(now-d.drag.lt)/16);d.drag.ly=e.clientY;d.drag.lt=now;d.draw()});
 const end=e=>{if(!d.drag)return;if(!d.drag.moved){const r=el.getBoundingClientRect(),y=e.clientY-r.top-r.height/2;if(Math.abs(y)>30)d.pos=Math.max(0,Math.min(d.max,Math.round(d.pos)+(y>0?1:-1)));d.vel=0}d.drag=null;d.raf=requestAnimationFrame(d.loop)};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 el.addEventListener('wheel',e=>{e.preventDefault();d.pos=Math.max(0,Math.min(d.max,Math.round(d.pos)+Math.sign(e.deltaY)));cancelAnimationFrame(d.raf);d.moving=true;d.raf=requestAnimationFrame(d.loop)},{passive:false});
 el.addEventListener('keydown',e=>{const k={ArrowUp:-1,ArrowDown:1}[e.key];if(k){e.preventDefault();cancelAnimationFrame(d.raf);d.pos=Math.max(0,Math.min(d.max,Math.round(d.pos)+k));d.draw()}});
 return d}
function ageOf(o){let a=NOWD.getFullYear()-o.y;if(NOWD.getMonth()+1<o.m||(NOWD.getMonth()+1===o.m&&NOWD.getDate()<o.d))a--;return a}
function dobChip(pop){const c=$('#agechip');c.innerHTML=tx('agechip',{n:'<b dir="ltr">'+S.age+'</b>'});if(pop){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')}}
function tokFit(){const w=$('.toks');if(!w.clientWidth)return;for(let z=44;z>=30;z-=2){w.style.setProperty('--tk',z+'px');if(w.scrollWidth<=w.clientWidth+1)break}}
function dobTok(bump){const o=S.dob,v={tokD:String(o.d),tokM:MON[L()][o.m-1],tokY:String(o.y)};for(const k in v){const e=$('#'+k);if(e.textContent!==v[k]){e.textContent=v[k];if(bump){e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}}}tokFit()}
function dobSet(){if(dobLock||!dY||dD.val<0||dM.val<0||dY.val<0)return;const y=YMIN+dY.val,m=dM.val+1,dim=new Date(y,m,0).getDate();
 if(!dM.moving&&!dY.moving&&dD.max!==dim-1){dD.max=dim-1;if(dD.pos>dD.max){dD.drag=null;dD.to(dD.max)}else dD.draw()}
 S.dob={d:Math.min(dD.val+1,dim),m,y};dobTok(true);const a=ageOf(S.dob);if(a!==S.age){S.age=a;dobChip(true)}}
dD=mkDrum($('#drD'),31,i=>i+1);dM=mkDrum($('#drM'),12,i=>MON[L()][i]);dY=mkDrum($('#drY'),YMAX-YMIN+1,i=>YMIN+i);
let dobPart=null;const DPART={d:['#drD','dday','m'],m:['#drM','dmon','y'],y:['#drY','dyr',null]};
function dobOpen(p){dobPart=p;$('#bsheet').classList.toggle('open',!!p);$$('.tok').forEach(t=>{t.classList.toggle('on',t.dataset.p===p);t.classList.remove('bump')});if(!p)return;
 const cfg=DPART[p],dr={d:dD,m:dM,y:dY}[p];['d','m','y'].forEach(k=>{$(DPART[k][0]).hidden=k!==p});$('#btitle').textContent=T[cfg[1]][L()];$('#bnext').textContent=T[cfg[2]?'bnext':'bdone'][L()];
 const v=Math.max(0,Math.min(dr.max,Math.round(dr.pos)));dr.pos=v-1.4;dr.draw();dr.to(v,120)}
function dobEnter(){const t=S.dob;clearTimeout(dobT);dobLock=1;dD.max=new Date(t.y,t.m,0).getDate()-1;
 [[dD,t.d-1],[dM,t.m-1],[dY,t.y-YMIN]].forEach(([d,v])=>{cancelAnimationFrame(d.raf);d.text();d.pos=v;d.vel=0;d.moving=false;d.val=-1;d.draw()});dobLock=0;S.age=ageOf(t);dobTok(false);dobChip(false);dobOpen(null);
 dobT=setTimeout(()=>{if(S.step===3)dobOpen('d')},1100)}
$$('.tok').forEach(t=>t.addEventListener('click',e=>{e.stopPropagation();buzz(8);clearTimeout(dobT);dobOpen(dobPart===t.dataset.p?null:t.dataset.p)}));
$('#bnext').addEventListener('click',()=>{buzz(10);dobOpen(DPART[dobPart]?DPART[dobPart][2]:null)});
$('#dobzone').addEventListener('click',()=>{if(dobPart)dobOpen(null)});
$('#go3').addEventListener('click',()=>{buzz(10);go(4)});

/* 4 · the globe, your country, and the line to Makkah */
const MK={lat:21.4225,lng:39.8262},cv=$('#globe'),cx=cv.getContext('2d');let globeOn=false,gLon=60,gLat=24,gT0=0,gDrag=null,gArc=0;
function qibla(c){const p1=rad(c.lat),p2=rad(MK.lat),dl=rad(MK.lng-c.lng),b=(deg(Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl)))+360)%360;
 const a=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return{b:Math.round(b),km:Math.round(2*6371*Math.asin(Math.sqrt(a))/10)*10}}
function vec(lat,lng){const p=rad(lat),l=rad(lng);return[Math.cos(p)*Math.sin(l),Math.sin(p),Math.cos(p)*Math.cos(l)]}
function proj(v,l0,p0){const cl=Math.cos(l0),sl=Math.sin(l0),cp=Math.cos(p0),sp=Math.sin(p0),x=v[0]*cl-v[2]*sl,z1=v[0]*sl+v[2]*cl,y=v[1]*cp-z1*sp,z=v[1]*sp+z1*cp;return[x,y,z]}
const LV=[];for(let i=0;i<LAND.length;i+=2)LV.push(vec(LAND[i]/2,LAND[i+1]/2));
function target(){const c=cityOf();let ml=(c.lng+MK.lng)/2,mp=(c.lat+MK.lat)/2;if(Math.abs(c.lng-MK.lng)>180)ml+=180;return{lon:ml*.35+c.lng*.65,lat:Math.max(-40,Math.min(50,mp*.4+c.lat*.6))}}
function globeEnter(){const t=target();gLon=t.lon-150;gLat=t.lat+18;gT0=performance.now();gArc=0;drawCountry(true)}
function drawGlobe(now){requestAnimationFrame(drawGlobe);if(!globeOn)return;const box=cv.getBoundingClientRect();if(!box.width)return;const dpr=Math.min(2.5,window.devicePixelRatio||1),W=Math.round(box.width*dpr);if(cv.width!==W){cv.width=W;cv.height=W}
 const t=target(),el=(now-gT0)/1000;if(!gDrag){const k=el<1.7?.07:.05;let dl=((t.lon+Math.sin(now/2600)*5-gLon+540)%360)-180;gLon+=dl*k;gLat+=(t.lat+Math.cos(now/3100)*2.5-gLat)*k}
 if(el>1.1)gArc=Math.min(1,gArc+.02);
 const R=(box.width-60)/2*dpr,o=W/2,l0=rad(gLon),p0=rad(gLat),acc=getComputedStyle(app).getPropertyValue('--c').trim()||'#C959DD';
 cx.clearRect(0,0,W,W);
 for(let i=0;i<LV.length;i++){const q=proj(LV[i],l0,p0);if(q[2]<0){if(q[2]>-.92){cx.globalAlpha=.07;cx.fillStyle='#0A0A0A';cx.beginPath();cx.arc(o+q[0]*R,o-q[1]*R,dpr*.8,0,6.283);cx.fill()}continue}
  cx.globalAlpha=.22+.78*q[2];cx.fillStyle='#0A0A0A';cx.beginPath();cx.arc(o+q[0]*R,o-q[1]*R,dpr*(.75+.85*q[2]),0,6.283);cx.fill()}
 cx.globalAlpha=1;const c=cityOf(),a=vec(c.lat,c.lng),b=vec(MK.lat,MK.lng),dot=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),om=Math.acos(dot),N=48;
 if(om>.02){cx.lineCap='round';cx.lineWidth=dpr*3;cx.strokeStyle=acc;cx.beginPath();let pen=false;const end=Math.floor(N*gArc);
  for(let i=0;i<=end;i++){const f=i/N,s1=Math.sin((1-f)*om)/Math.sin(om),s2=Math.sin(f*om)/Math.sin(om),lift=1+.13*Math.sin(Math.PI*f)*Math.min(1,om*1.6),v=[(a[0]*s1+b[0]*s2)*lift,(a[1]*s1+b[1]*s2)*lift,(a[2]*s1+b[2]*s2)*lift],q=proj(v,l0,p0);if(q[2]<-.15){pen=false;continue}const X=o+q[0]*R,Y=o-q[1]*R;if(pen)cx.lineTo(X,Y);else{cx.moveTo(X,Y);pen=true}}
  cx.stroke();
  if(gArc>=1){const f=(now/1700)%1,s1=Math.sin((1-f)*om)/Math.sin(om),s2=Math.sin(f*om)/Math.sin(om),lift=1+.13*Math.sin(Math.PI*f)*Math.min(1,om*1.6),q=proj([(a[0]*s1+b[0]*s2)*lift,(a[1]*s1+b[1]*s2)*lift,(a[2]*s1+b[2]*s2)*lift],l0,p0);if(q[2]>-.1){cx.fillStyle='#fff';cx.beginPath();cx.arc(o+q[0]*R,o-q[1]*R,dpr*3.2,0,6.283);cx.fill();cx.strokeStyle=acc;cx.lineWidth=dpr*1.6;cx.stroke()}}}
 const qa=proj(a,l0,p0),qb=proj(b,l0,p0);
 if(qb[2]>0&&gArc>.9){const X=o+qb[0]*R,Y=o-qb[1]*R,s=dpr*7;cx.fillStyle='#fff';cx.beginPath();cx.roundRect(X-s-dpr*2.5,Y-s-dpr*2.5,2*s+dpr*5,2*s+dpr*5,dpr*5.5);cx.fill();cx.fillStyle='#0A0A0A';cx.beginPath();cx.roundRect(X-s,Y-s,2*s,2*s,dpr*3.5);cx.fill();cx.fillStyle='#E7C873';cx.fillRect(X-s,Y-s+dpr*3.4,2*s,dpr*1.6)}
 if(qa[2]>0){const X=o+qa[0]*R,Y=o-qa[1]*R,ph=(now/1500)%1;cx.globalAlpha=.4*(1-ph);cx.fillStyle=acc;cx.beginPath();cx.arc(X,Y,dpr*(6+ph*16),0,6.283);cx.fill();cx.globalAlpha=1;cx.fillStyle='#fff';cx.beginPath();cx.arc(X,Y,dpr*8,0,6.283);cx.fill();cx.fillStyle=acc;cx.beginPath();cx.arc(X,Y,dpr*5.5,0,6.283);cx.fill()}}
if(!cx.roundRect)cx.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
requestAnimationFrame(drawGlobe);
const gl=$('#gl');gl.addEventListener('pointerdown',e=>{gl.setPointerCapture(e.pointerId);gDrag={x:e.clientX,y:e.clientY,lon:gLon,lat:gLat}});
gl.addEventListener('pointermove',e=>{if(!gDrag)return;gLon=gDrag.lon-(e.clientX-gDrag.x)*.5;gLat=Math.max(-70,Math.min(70,gDrag.lat+(e.clientY-gDrag.y)*.5))});
const gend=()=>{gDrag=null};gl.addEventListener('pointerup',gend);gl.addEventListener('pointercancel',gend);
let qTimer=0;function drawCountry(count){const c=C[S.country],q=qibla(cityOf());$('#cname').textContent=c.n[L()];const el=$('#qstat');clearInterval(qTimer);
 if(!count){el.innerHTML=tx('qib',{d:q.b,k:q.km.toLocaleString('en-US')});return}let i=0;const n=34;el.innerHTML=tx('qib',{d:0,k:0});qTimer=setInterval(()=>{i++;const e=1-Math.pow(1-i/n,3);el.innerHTML=tx('qib',{d:Math.round(q.b*e),k:(Math.round(q.km*e/10)*10).toLocaleString('en-US')});if(i>=n)clearInterval(qTimer)},32)}
function buildList(){$('#clist').innerHTML=Object.keys(C).map(k=>'<button type="button" class="crow" data-c="'+k+'" aria-pressed="'+(k===S.country)+'"><span>'+C[k].n[L()]+'</span><small>'+C[k].city[L()]+'</small></button>').join('');
 $$('#clist .crow').forEach(b=>b.addEventListener('click',()=>{buzz(10);S.country=b.dataset.c;S.city=0;S.gps=null;if(!S.fiqhTouched)S.fiqh=fdef();$('#sheetwrap').classList.remove('open');gT0=performance.now()-600;gArc=0;drawCountry(true);drawFan()}))}
$('#chg').addEventListener('click',()=>{buzz();buildList();$('#sheetwrap').classList.add('open')});
$('#sheetbg').addEventListener('click',()=>$('#sheetwrap').classList.remove('open'));
$('#go4').addEventListener('click',()=>{buzz(10);go(5)});

/* 5 · city: the day's times move as the city changes */
function dist(a1,o1,a2,o2){const p1=rad(a1),p2=rad(a2),x=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(rad(o2-o1)/2)**2;return 2*6371*Math.asin(Math.sqrt(x))}
function buildCities(){$('#cities').innerHTML=CS[S.country].map((a,i)=>'<button type="button" class="cty" data-i="'+i+'" aria-pressed="'+(i===S.city)+'">'+a[0][L()]+'</button>').join('');
 $$('#cities .cty').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;if(i===S.city&&!S.gps)return;buzz(10);S.city=i;S.gps=null;$('#locmsg').textContent='';$$('#cities .cty').forEach(x=>x.setAttribute('aria-pressed',x===b));drawCity(true)}))}
function drawCity(anim){const {t}=timesFor(S.country,S.fiqh),r=$('#trow5');$('#tdaylab').innerHTML=tx('tday',{c:'<b>'+cityOf().n[L()]+'</b>'});
 if(!r.children.length)r.innerHTML=ORDER.map((k,i)=>'<span class="t5" style="--pc:'+P[k].c+';--i:'+i+'"><i></i><span></span><b></b></span>').join('');
 ORDER.forEach((k,i)=>{const e=r.children[i],b=e.lastChild,v=clock(t[k]);e.children[1].textContent=PN[k][L()];if(b.textContent!==v){b.textContent=v;if(anim){b.classList.remove('roll');void b.offsetWidth;b.classList.add('roll')}}});if(anim)drawFan()}
$('#loc').addEventListener('click',()=>{const b=$('#loc'),m=$('#locmsg');if(b.classList.contains('busy'))return;buzz(10);const fail=()=>{b.classList.remove('busy');m.textContent=T.locno[L()]};
 if(!navigator.geolocation){fail();return}b.classList.add('busy');m.textContent='';
 try{navigator.geolocation.getCurrentPosition(pos=>{b.classList.remove('busy');const la=pos.coords.latitude,lo=pos.coords.longitude;let best=null;
   for(const cc in CS)CS[cc].forEach((a,i)=>{const d=dist(la,lo,a[1],a[2]);if(!best||d<best.d)best={d,cc,i,a}});
   if(best.d>400){m.textContent=T.locfar[L()];return}
   if(best.cc!==S.country){S.country=best.cc;if(!S.fiqhTouched)S.fiqh=fdef();drawCountry(false)}
   S.city=best.i;S.gps={n:best.a[0],lat:la,lng:lo,z:best.a[3]||C[best.cc].z,cc:best.cc};buildCities();drawCity(true);m.innerHTML=tx('locok',{c:best.a[0][L()]})},fail,{enableHighAccuracy:false,timeout:8000,maximumAge:600000})}catch(e){fail()}});
$('#goCity').addEventListener('click',()=>{buzz(10);go(6)});

/* 7 · where your salah is today */
$$('.hcard').forEach(b=>b.addEventListener('click',()=>{buzz(10);S.habit=b.dataset.h;$$('.hcard').forEach(x=>{x.classList.toggle('sel',x===b);x.classList.toggle('dim',x!==b);x.setAttribute('aria-pressed',x===b)});clearTimeout(go.t);go.t=setTimeout(()=>go(8),950)}));

/* 8 · reminders: what the alerts will look like, for the real next prayer */
function drawRem(){const {t,now}=timesFor(S.country,S.fiqh);let ni=ORDER.findIndex(k=>t[k]>now.h);if(ni<0)ni=0;const nx=ORDER[ni],pv=ORDER[(ni+4)%5];
 $('#ntAt').innerHTML=PN[nx][L()]+' · <span dir="ltr">'+clockAP(t[nx])+'</span>';$('#ntBt').textContent=tx('remB',{p:PN[pv][L()]});
 $('#ntA').classList.toggle('off',!S.rem.start);$('#ntB').classList.toggle('off',!S.rem.end);
 $$('.trw').forEach(b=>b.setAttribute('aria-checked',!!S.rem[b.dataset.r]));const any=S.rem.start||S.rem.end;$('#goRem').textContent=T[any?'remon':'cont'][L()];$('#skipRem').style.visibility=any?'':'hidden'}
$$('.trw').forEach(b=>b.addEventListener('click',()=>{buzz();S.rem[b.dataset.r]=!S.rem[b.dataset.r];drawRem()}));
$('#goRem').addEventListener('click',()=>{buzz(10);S.rem.on=S.rem.start||S.rem.end;go(9)});
$('#skipRem').addEventListener('click',()=>{buzz();S.rem.on=false;go(9)});
function drawMade(){const flag='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"></path><path d="M5 4h12l-2.5 4 2.5 4H5"></path></svg>',bell='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"></path><path d="M10 20a2 2 0 0 0 4 0"></path></svg>';
 $('#made').innerHTML=(S.habit?'<span class="mp" style="--i:0">'+flag+T['goal_'+S.habit][L()]+'</span>':'')+(S.rem.on?'<span class="mp" style="--i:1">'+bell+T.remok[L()]+'</span>':'')}


/* 10 · sign-up: email or phone. 11 · the code. Nothing leaves this page. */
const accEl=()=>$(S.acc.mode==='email'?'#aemail':'#aphone');
function accValid(){return S.acc.mode==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#aemail').value.trim()):/^\d{7,12}$/.test($('#aphone').value.replace(/\D/g,''))}
function drawAcc(){const m=S.acc.mode,ph=m==='phone';$('#acch').innerHTML=T[S.signin?'accinh':'acch'][L()];$('#accp').textContent=T[S.signin?'accinp':'accp'][L()];
 $('#aseg').dataset.m=m;$$('#aseg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));$('#albl').textContent=T[ph?'albl_p':'albl_e'][L()];$('#albl').htmlFor=ph?'aphone':'aemail';
 $('#adial').hidden=!ph;$('#adial').textContent=DIAL[S.country];$('#aphone').hidden=!ph;$('#aemail').hidden=ph;$('#aphone').placeholder=T.phph[L()];accMark()}
function accMark(){const v=accEl().value.trim(),ok=accValid(),n=ok?5:Math.min(4,Math.floor(v.length/3));$$('#adots .l').forEach((d,i)=>d.classList.toggle('lit',i<n));$('#adots .d').classList.toggle('lit',n>=5);$('#goAcc').disabled=!ok}
$$('#aseg button').forEach(b=>b.addEventListener('click',()=>{if(S.acc.mode===b.dataset.m)return;buzz();S.acc.mode=b.dataset.m;drawAcc();try{accEl().focus({preventScroll:true})}catch(e){}}));
['#aemail','#aphone'].forEach(q=>{const e=$(q);e.addEventListener('input',()=>{if(q==='#aphone')e.value=e.value.replace(/[^\d ]/g,'');accMark();const c=$('#acard');c.classList.remove('nudge');void c.offsetWidth;c.classList.add('nudge');buzz(4)});
 e.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&accValid())sendCode()})});
function sendCode(){buzz(10);S.acc.dest=S.acc.mode==='email'?$('#aemail').value.trim():DIAL[S.country]+' '+$('#aphone').value.trim();accEl().blur();Falah.Auth.send(S.acc.mode,S.acc.dest).catch(()=>{});go(11)}
$('#goAcc').addEventListener('click',sendCode);
const codeEl=$('#code'),otp=$('#otp');let otpT=0,otpLeft=60,otpBusy=false,otpDone=false;
function drawOtp(){const v=codeEl.value,foc=document.activeElement===codeEl;$$('#otp i').forEach((c,i)=>{const had=c.textContent;c.textContent=v[i]||'';c.classList.toggle('cur',foc&&!otpBusy&&i===Math.min(5,v.length));if(v[i]&&!had){c.classList.remove('fill');void c.offsetWidth;c.classList.add('fill')}})}
function codeText(){$('#codh').innerHTML=otpDone?(S.signin?T.accinh[L()]:tx('codok',{n:esc(S.name||'Ahmed')})):T.codh[L()];$('#codp').innerHTML=tx('codp',{d:'<b dir="ltr" id="codd" style="color:var(--ink);font-weight:600"></b>'});$('#codd').textContent=S.acc.dest;
 if(otpDone){$('#omsg').textContent=T[S.signin?'codback':'codsaved'][L()];$('#oagain').textContent=''}else otpTick()}
function otpTick(){const a=$('#oagain');if(otpLeft>0)a.innerHTML=tx('codagain',{t:'0:'+String(otpLeft).padStart(2,'0')});else{clearInterval(otpT);a.innerHTML='<button type="button" class="lnk" id="resend">'+T.codnow[L()]+'</button>';$('#resend').addEventListener('click',()=>{buzz(10);otpStart()})}}
function otpStart(){clearInterval(otpT);otpLeft=60;otpTick();otpT=setInterval(()=>{otpLeft--;otpTick()},1000)}
function codeEnter(){otpDone=false;otpBusy=false;codeEl.value='';otp.classList.remove('ok','bad');$('#omsg').textContent='';$('#omsg').classList.remove('err');$('#codchg').hidden=false;codeText();otpStart();drawOtp();setTimeout(()=>{if(S.step===11)try{codeEl.focus({preventScroll:true})}catch(e){}},700)}
codeEl.addEventListener('input',()=>{if(otpBusy){codeEl.value=codeEl.value.slice(0,6);return}codeEl.value=codeEl.value.replace(/\D/g,'').slice(0,6);otp.classList.remove('bad');$('#omsg').textContent='';$('#omsg').classList.remove('err');buzz(4);drawOtp();if(codeEl.value.length===6)checkCode()});
codeEl.addEventListener('focus',drawOtp);codeEl.addEventListener('blur',drawOtp);
function checkCode(){otpBusy=true;drawOtp();const t0=Date.now();Falah.Auth.verify(S.acc.mode,S.acc.dest,codeEl.value).then(ok=>ok,()=>false).then(ok=>setTimeout(()=>{if(S.step!==11)return;
  if(!ok){otp.classList.add('bad');buzz([30,40,30]);$('#omsg').classList.add('err');$('#omsg').textContent=T.codbad[L()];setTimeout(()=>{otp.classList.remove('bad');codeEl.value='';otpBusy=false;drawOtp()},1100);return}
  otpDone=true;codeEl.blur();otp.classList.add('ok');buzz(20);clearInterval(otpT);$('#codchg').hidden=true;codeText();setTimeout(()=>{if(S.step===11&&otpDone)fxEnter()},1500)},Math.max(0,420-(Date.now()-t0))))}
$('#codchg').addEventListener('click',()=>{buzz();go(10)});

/* 6 · school of fiqh, and what it does to the day */
const fcar=$('#fcar');let fDrag=null;
function buildFiqh(){const com=C[S.country].f;if(!FREADY[S.fiqh])S.fiqh=fdef();fcar.innerHTML=FK.map(k=>(FREADY[k]?'<button type="button" class="fc" role="option" data-f="'+k+'"><span class="ftag" style="visibility:hidden" aria-hidden="true"></span>':'<button type="button" class="fc soon" role="option" aria-disabled="true" data-f="'+k+'"><span class="ftag">'+T.soon[L()]+'</span>')+'<span><span class="fn" style="display:block">'+F[k].n[L()]+'</span><span class="fi" style="display:block">'+F[k].i[L()]+'</span></span></button>').join('');
 $$('.fc').forEach(b=>b.addEventListener('click',()=>{if(fDrag&&fDrag.moved)return;pick(b.dataset.f)}));layFiqh()}
function layFiqh(off){const si=FK.indexOf(S.fiqh)-(off||0);$$('.fc').forEach((b,i)=>{let d=((i-si+2.5)%5+5)%5-2.5;const ad=Math.abs(d),far=ad>1.7;b.style.transform='translateX('+(d*132)+'px) translateZ('+(-ad*90)+'px) rotateY('+(-d*30)+'deg)';b.style.opacity=far?0:1-ad*.3;b.style.pointerEvents=far?'none':'';b.style.zIndex=10-Math.round(ad*2);const on=ad<.5&&!off;b.classList.toggle('sel',on);b.setAttribute('aria-selected',on)})}
let fsT=null;function fiqhSoon(k,drag){if(drag)layFiqh();else{const d=((FK.indexOf(k)-FK.indexOf(S.fiqh)+2.5)%5+5)%5-2.5;layFiqh(d>0?.2:-.2);setTimeout(()=>layFiqh(),170)}
 buzz([6,50,6]);const n=$('[data-t=fiqnote]');if(n){n.innerHTML='<span class="hey">'+esc(tx('fsoon',{f:F[k].n[L()]}))+'</span>';clearTimeout(fsT);fsT=setTimeout(()=>{n.innerHTML=T.fiqnote[L()]},2600)}}
function pick(k,drag){if(!FREADY[k]){fiqhSoon(k,drag);return}if(k===S.fiqh){layFiqh();return}buzz(10);S.fiqh=k;S.fiqhTouched=true;layFiqh();drawAsr(true)}
fcar.addEventListener('pointerdown',e=>{fDrag={x:e.clientX,moved:false}});
fcar.addEventListener('pointermove',e=>{if(!fDrag)return;const dx=e.clientX-fDrag.x;if(Math.abs(dx)>6){fDrag.moved=true;$$('.fc').forEach(b=>b.style.transitionDuration='0s');layFiqh(dx/132)}});
const fend=e=>{if(!fDrag)return;$$('.fc').forEach(b=>b.style.transitionDuration='');if(fDrag.moved){const dx=e.clientX-fDrag.x,i=((FK.indexOf(S.fiqh)-Math.round(dx/132))%5+5)%5;const k=FK[i];setTimeout(()=>{fDrag=null},30);if(k===S.fiqh)layFiqh();else pick(k,true)}else fDrag=null};
fcar.addEventListener('pointerup',fend);fcar.addEventListener('pointerleave',fend);fcar.addEventListener('pointercancel',fend);
let lastT=null;function drawAsr(anim){const {t}=timesFor(S.country,S.fiqh),c=C[S.country];$('#asrlab').textContent=tx('asrlab',{c:cityOf().n[L()]});const a=$('#asrt'),s=clockAP(t.asr);if(a.textContent!==s){a.textContent=s;if(anim){a.classList.remove('roll');void a.offsetWidth;a.classList.add('roll')}}
 const lo=t.fajr-.6,hi=t.isha+.6,tl=$('#tl');if(!tl.children.length)tl.innerHTML=ORDER.map((k,i)=>'<i class="td '+(i===2||i===4?'up':'dn')+'" style="--pc:'+P[k].c+'"><span></span></i>').join('');
 ORDER.forEach((k,i)=>{const d=tl.children[i];d.style.left=((t[k]-lo)/(hi-lo)*100).toFixed(2)+'%';d.firstChild.textContent=clock(t[k]);if(anim&&lastT&&Math.abs(lastT[k]-t[k])>.01){d.classList.remove('hot');void d.offsetWidth;d.classList.add('hot')}});lastT=t}
$('#go5').addEventListener('click',()=>{buzz(10);go(7)});

/* 6 · made for you: the real Today, ticking */
function drawReveal(lite){const {t,now}=timesFor(S.country,S.fiqh),c=C[S.country],h=now.h;let cur,end,gap=false;
 if(h<t.fajr){cur='isha';end=t.fajr}else if(h<t.sunrise){cur='fajr';end=t.sunrise}else if(h<t.dhuhr){cur='dhuhr';end=t.dhuhr;gap=true}else if(h<t.asr){cur='dhuhr';end=t.asr}else if(h<t.maghrib){cur='asr';end=t.sunset}else if(h<t.isha){cur='maghrib';end=t.isha}else{cur='isha';end=t.fajr+24}
 setAccent(cur,true);const mins=Math.max(0,Math.round((end-h)*60)),H=Math.floor(mins/60),M=mins%60;
 $('#revh').innerHTML=tx('revh',{n:esc(S.name||'Ahmed')});$('#tnow').textContent=PN[cur][L()];
 $('#tn').textContent=(H?H+' '+(L()===1&&H===1?'ghanta':T.hr[L()])+' ':'')+M+' '+T.mn[L()];
 $('#tl2').innerHTML=gap?tx('until',{p:PN[cur][L()]}):T.left[L()];$('#tmeta').innerHTML=tx(gap?'begins':'ends',{t:clockAP(end)});
 $('#tcity').textContent=cityOf().n[L()]+', '+c.n[L()];$('#tsch').textContent=tx('sch',{s:F[S.fiqh].n[L()]});
 if(lite)return;drawMade();$('#chips').innerHTML=ORDER.map((k,i)=>'<span class="chip'+(k===cur&&!gap?' now':'')+'" style="--i:'+i+';--pc:'+P[k].c+'"><i></i>'+PN[k][L()]+'<small>'+clock(t[k])+'</small></span>').join('')}
setInterval(()=>{if(S.step===LAST)drawReveal(true)},1000);
$('#go6').addEventListener('click',()=>{buzz(10);S.signin=false;go(10)});
