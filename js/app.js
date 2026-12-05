'use strict';
/* ===== Falah app: runs after the onboarding, inside the same page ===== */
const fxHost=$('#fx'), fxRoot=fxHost.attachShadow({mode:'open'});
const PRN={fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'};
const RAK={fajr:'2 sunnah, then 2 fard',dhuhr:'4 sunnah, 4 fard, then 2 sunnah',asr:'4 sunnah, then 4 fard',maghrib:'3 fard, then 2 sunnah',isha:'4 fard, 2 sunnah, then 3 witr'};
const NA='Not in the prototype yet';
const SOON='Coming in the next build',FXMON=['January','February','March','April','May','June','July','August','September','October','November','December'],FXWD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
let HIST={ym:null,day:null};
let ST=null,fxOn=false,fxV='b',fxTab=null,fr,tabsEl,flowsEl,bgEl,shEl,toastEl,navEl,tdy=null,TS=null,SH={kind:null},PS=null,MS=null,toastT=0,toastUndo=null,dirty={};
const q=(s,r)=>(r||fxRoot).querySelector(s), qa=(s,r)=>[...(r||fxRoot).querySelectorAll(s)];
function stLoad(){return Falah.Store.load()}
function stSave(){Falah.Store.save(ST)}
function tk(s,m){return s.replace(/@([A-Z0-9]+)@/g,(x,k)=>k in m?m[k]:x)}
function dur(m){m=Math.max(0,Math.round(m));const H=Math.floor(m/60),M=m%60;return(H?H+' hr ':'')+M+' min'}
function cityName(){try{return cityOf().n[0]}catch(e){return 'Lahore'}}
function DAYS(){if(ST.sample)return ST.sdays||(ST.sdays={});return ST.days||(ST.days={})}
function recOf(day){return DAYS()[day]||{}}
function rec(day){const d=DAYS();return d[day]||(d[day]={})}
function doneN(day){const r=recOf(day||ST.day);return ORDER.filter(k=>r[k]).length}
function dayAdd(day,n){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function inPause(day){if(fxV!=='r'||ST.sample)return false;const p=ST.pause;if(p&&day>=p.a)return true;return(ST.pauses||[]).some(x=>day>=x.a&&day<=x.b)}
function resumeH(day){return fxV==='r'&&!ST.sample&&ST.resumes?ST.resumes[day]:null}
function streak(){let n=0,d=ST.day,g=0;if(!d)return 0;if(doneN(d)===5)n++;d=dayAdd(d,-1);while(g++<800){if(inPause(d)||(resumeH(d)!=null&&doneN(d)<5)){d=dayAdd(d,-1);continue}if(doneN(d)!==5)break;n++;d=dayAdd(d,-1)}return n}
function bestRun(){const ks=Object.keys(DAYS()).filter(k=>doneN(k)===5).sort();let b=0,r=0,p=null;for(const k of ks){r=p&&dayAdd(p,1)===k?r+1:1;if(r>b)b=r;p=k}return b}
function firstDay(){return !ST.sample&&ST.day===ST.joined}
function isPre(k,n){const rh=resumeH(ST.day);if(rh!=null&&n.W[k][1]<=rh)return true;return firstDay()&&!ST.sim&&n.W[k][1]<=ST.joinH}
function hasMasjid(){return !!ST.sample||!!ST.masjid}
function days(n){return n+(n===1?' day':' days')}
function allDirty(){dirty={circle:1,streak:1,more:1,mydays:1,masjid:1}}
function ymd(y,m,d){return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
function sampleFill(n){const d={};for(let i=1;i<=44;i++){const r={};ORDER.forEach((k,j)=>{let ok=true;if(i===13)ok=k!=='fajr';if(i===20)ok=k!=='asr';if(i===21)ok=k!=='fajr'&&k!=='isha';if(i===33)ok=k!=='dhuhr';if(ok)r[k]={at:1,how:(i+j)%3?'jamaat':'alone',late:(i*7+j)%11===0}});d[dayAdd(n.day,-i)]=r}
 const t={};ORDER.forEach(k=>{if(n.W[k][1]<=n.hh)t[k]={at:1,seed:1,how:'jamaat'}});d[n.day]=t;ST.sdays=d}
/* ---------- time and state ---------- */
function fxNow(){
 const r=timesFor(S.country,S.fiqh),t=r.t,now=r.now;let h=now.h;
 const W={fajr:[t.fajr,t.sunrise],dhuhr:[t.dhuhr,t.asr],asr:[t.asr,t.sunset],maghrib:[t.maghrib,t.isha],isha:[t.isha,t.fajr+24]};
 const dk=Date.UTC(now.y,now.m-1,now.d)-(h<t.fajr?864e5:0);
 if(ST.sim){const w=W[ST.sim.k];h=ST.sim.soon?w[1]-12/60:w[0]+(ST.sim.k==='isha'?75:9)/60}
 const hh=h<t.fajr?h+24:h;let cur=null;for(const k of ORDER)if(hh>=W[k][0]&&hh<W[k][1])cur=k;
 return{t,W,hh,cur,day:new Date(dk).toISOString().slice(0,10)}}
function fxDay(n){if(ST.day===n.day&&ST.joined&&(!ST.sample||(ST.sdays&&ST.sdays[n.day])))return;ST.day=n.day;ST.dh={};if(!ST.joined){ST.joined=n.day;ST.joinH=n.hh}if(ST.sample&&!(ST.sdays&&ST.sdays[n.day]))sampleFill(n);stSave();allDirty()}
function fxState(n){const r=recOf(ST.day);
 if(doneN()===5)return{s:'done'};
 if(n.cur&&!r[n.cur]){const left=(n.W[n.cur][1]-n.hh)*60;return{s:left<=20?'soon':'calm',k:n.cur,left,end:n.W[n.cur][1]}}
 let nx=ORDER.find(k=>n.W[k][0]>n.hh),az;if(nx)az=n.W[nx][0];else{nx='fajr';az=n.t.fajr+24}
 return{s:'rest',k:nx,left:(az-n.hh)*60,az}}
function hm(v){const p=String(v).split(':');return +p[0]+(+p[1]||0)/60}
function jamOf(k,n){const t=n.t,night=k==='fajr'&&n.hh>=n.t.isha;
 if(!ST.sample){const m=ST.masjid;if(!m)return null;const fri=new Date(ST.day+'T00:00:00Z').getUTCDay()===5,v=m.times[k==='dhuhr'&&fri&&m.times.jumuah?'jumuah':k];if(!v)return null;return hm(v)+(night?24:0)}
 const r5=x=>Math.round(x*12)/12,J={fajr:r5(t.fajr+40/60),dhuhr:(13.5>t.dhuhr+.15&&13.5<t.asr-.3)?13.5:r5(t.dhuhr+45/60),asr:r5(t.asr+28/60),maghrib:t.maghrib+6/60,isha:r5(t.isha+35/60)}[k];return night?J+24:J}
function nextName(k){const i=ORDER.indexOf(k);return PRN[ORDER[(i+1)%5]]}
function rowHTML(n,st){const H=FX.today.hero[st.k],ends=()=>tk(H.ends,{ENDS:clockAP(st.end),NEXT:nextName(st.k)});
 if(st.s==='soon')return ends();
 if(fxV==='r')return tk(H.rak,{RAK:RAK[st.k]});
 if(!hasMasjid())return st.s==='calm'?ends():FX.today.nomasjid[st.k];
 const J=jamOf(st.k,n);if(J==null)return st.s==='calm'?ends():'';
 if(st.s==='calm'){if(n.hh>=J)return ends();
  const lead=Math.round((J-n.hh)*60-10);return tk(H.jam,{JAM:clock(J),JNOTE:lead>=60?'leave at '+clock(J-10/60):lead>0?'leave in '+lead+' min':'leave now'})}
 const lead=Math.round((J-n.hh)*60-10);return tk(H.jam,{JAM:clock(J),JNOTE:lead<60&&lead>0?'leave in '+lead+' min':'leave at '+clock(J-10/60)})}
/* ---------- Today ---------- */
function stepFor(n,rem){const K=FX.today.K;if(n<=1)return 0;const av=K.ROWW-10-rem*66-(rem-1)*6;return Math.max(26,Math.min(56,(av-K.CW)/(n-1)))}
function stackHTML(n,done,rest,nowK,missed,pre,newK){const T=FX.today,K=T.K,c=done.length;
 const chipOf=k=>tk(T.chip[k][k===nowK?'now':pre.indexOf(k)>=0?'pre':missed.indexOf(k)>=0?'miss':'plain'],{T:clock(n.t[k])});
 if(!c)return'<div style="margin: 21px 16px 0px; height: 80px; display: flex; align-items: center; gap: 6px">'+rest.map(chipOf).join('')+'</div>';
 const prefix=done.every((k,i)=>ORDER[i]===k);
 if(prefix){const chips=rest.map(chipOf).join(''),full=!rest.length,st=(full&&c>1)?(K.ROWW-K.CW)/(c-1):stepFor(c,rest.length),sw=K.CW+(c-1)*st;
  const cards=done.map((k,i)=>tk(T.card[k][i===c-1?'1':'0'],{ROT:i<c-1?K.ROT[i%4]:-2,LEFT:Math.round(i*st),Z:i+1,CLS:k===newK?'cin':''})).join('');
  return'<div style="margin: 21px 16px 0px; height: 80px; display: flex; align-items: center; gap: 10px"><div aria-label="'+c+' prayed today" style="position: relative; flex: none; width: '+Math.round(sw)+'px; height: 80px">'+cards+'</div>'+(rest.length?'<div class="'+(newK?'chin':'')+'" style="flex: 1; display: flex; gap: 6px">'+chips+'</div>':'')+'</div>'}
 const gs=[];ORDER.forEach(k=>{const d=done.indexOf(k)>=0,g=gs[gs.length-1];if(g&&g.d===d)g.ks.push(k);else gs.push({d,ks:[k]})});
 const ng=gs.filter(g=>g.d).length,items=rest.length+ng;let st=30,wd=g=>K.CW+(g.ks.length-1)*st,cw=()=>(K.ROWW-gs.filter(g=>g.d).reduce((a,g)=>a+wd(g),0)-6*(items-1))/rest.length;if(cw()<50)st=20;
 return'<div style="margin: 21px 16px 0px; height: 80px; display: flex; align-items: center; gap: 6px">'+gs.map(g=>g.d?'<div style="position: relative; flex: none; width: '+wd(g)+'px; height: 80px">'+g.ks.map((k,i)=>tk(T.card[k][i===g.ks.length-1?'1':'0'],{ROT:i<g.ks.length-1?K.ROT[i%4]:-2,LEFT:i*st,Z:i+1,CLS:k===newK?'cin':''})).join('')+'</div>':g.ks.map(chipOf).join('')).join('')+'</div>'}
function cpill(c,total,col){const R=6.5,C=2*Math.PI*R;return'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.5" fill="none" stroke="#E1E2E7" stroke-width="2.2"></circle>'+(c?'<circle cx="9" cy="9" r="6.5" fill="none" stroke="'+col+'" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="'+(C*c/total).toFixed(2)+' '+C.toFixed(2)+'" transform="rotate(-90 9 9)"></circle>':'')+'</svg><span>'+c+' <span style="font-weight: 500; color: '+FX.today.K.INK3+'">/ '+total+'</span></span>'}
function dhkPaint(){if(!TS||!TS.dk)return;const sec=q('section[aria-label="Dhikr"]',tdy);if(!sec)return;const b=q('button',sec),cnt=FX.today.dhkc[TS.dk],c=(ST.dh||{})[TS.dk]||0,col=FX.today.live[TS.dk].t;
 if(typeof cnt==='number')b.innerHTML=cpill(Math.min(c,cnt),cnt,col);
 else if(cnt===null&&c)b.innerHTML='<span style="width: 16px; height: 16px; flex: none; border-radius: 50%; background: '+col+'; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>Said</span>'}
function sigOf(n,st,row){const r=recOf(ST.day);return[st.s,st.k||'',ORDER.map(k=>r[k]?1:!r[k]&&n.W[k][1]<=n.hh?(isPre(k,n)?3:2):0).join(''),row?row.indexOf('Jamaat')>=0?'j':row.indexOf('Add your')>=0?'m':'e':'',streak(),ST.day,ST.sample?1:0].join('|')}
function renderToday(anim){anim=anim||{};
 if(fxV==='r'&&!ST.sample&&ST.pause){const Pz=FX.pz,n0=fxNow();fxDay(n0);const pk=n0.cur||ORDER.find(x=>n0.W[x][0]>n0.hh)||'fajr',dn=dDiff(ST.pause.a,ST.day)+1;
  tdy.innerHTML=tk(Pz.head,{STR:streak()})+'<div'+(anim.hero?' class="hin"':'')+'>'+tk(Pz.hero,{DAY:dn,PR:PRN[pk]})+'</div>'+Pz.card+Pz.pills;tdy.closest('.scr').style.background='linear-gradient(180deg, #F1F1F4 0px, #FFFFFF 210px)';TS={sig:'pause|'+pk+'|'+dn,n:n0,st:{s:'pause'},pause:true};return}
 const T=FX.today,n=fxNow();fxDay(n);const st=fxState(n),r=recOf(ST.day),sk=streak();
 const done=ORDER.filter(k=>r[k]),rest=ORDER.filter(k=>!r[k]),pre=rest.filter(k=>isPre(k,n)),missed=rest.filter(k=>n.W[k][1]<=n.hh&&pre.indexOf(k)<0);
 const mine=ORDER.filter(k=>r[k]&&!r[k].seed).length,wel=firstDay()&&!mine&&st.s!=='done';
 let hero,bottom,wk,row='',dk=null;
 if(st.s==='done'){wk='isha';hero=tk(T.done,{STR:sk,STRP:Math.max(0,sk-1),FAJR:clockAP(n.t.fajr)}).replace('Streak is 1 days','Streak is 1 day');bottom=T.dhk.isha;dk='isha'}
 else{wk=st.k;row=rowHTML(n,st);const txt=dur(st.left);
  hero=tk(T.hero[st.k][st.s],{L1:txt,ARIA:txt+(st.s==='rest'?' until '+PRN[st.k]+' azan':' left to pray '+PRN[st.k]),ENDS:st.end!=null?clockAP(st.end):'',AZAN:st.az!=null?clockAP(st.az):'',ROW:row});
  if(wel)bottom=T.welcome[st.k];
  else if(st.s==='rest'){const pv=ORDER[(ORDER.indexOf(st.k)+4)%5];if(r[pv]&&!r[pv].seed){bottom=T.dhk[pv];dk=pv}else bottom=T.had[st.k]}else bottom=T.had[st.k]}
 const cls=anim.hero?' class="hin"':'',hdr=(firstDay()&&!sk&&done.length<5)?T.dhead:tk(T.hdr[done.length],{STR:sk});
 tdy.innerHTML=hdr+'<div'+cls+'>'+hero+'</div>'+stackHTML(n,done,rest,st.s==='calm'||st.s==='soon'?st.k:null,missed,pre,anim.card)+'<div'+cls+(anim.hero?' style="animation-delay:.08s"':'')+'>'+bottom+'</div>';
 tdy.closest('.scr').style.background='linear-gradient(180deg, '+T.live[wk].wash+' 0px, #FFFFFF 210px)';
 TS={sig:sigOf(n,st,row),n,st,k:st.k,dk,row};dhkPaint();
 if(anim.card){const c=q('.cin',tdy);if(c&&anim.from!=null)c.style.setProperty('--from',anim.from+'px');
  const segs=qa('header svg path',tdy);const sg=segs[done.length-1];if(sg)sg.classList.add('seg');const fl=q('header .fl-fl',tdy);if(fl)fl.classList.add('flare');
  if(st.s==='done'){const num=q('header button span',tdy);if(num)num.classList.add('pop')}}}
function tickToday(){if(!fxOn||!tdy)return;if(!TS)return renderToday();
 if(fxV==='r'&&!ST.sample&&ST.pause){const n1=fxNow(),k1=n1.cur||ORDER.find(x=>n1.W[x][0]>n1.hh)||'fajr';if(TS.sig!=='pause|'+k1+'|'+(dDiff(ST.pause.a,n1.day)+1))renderToday();return}
 if(TS.pause)return renderToday({hero:1});const n=fxNow();if(n.day!==ST.day)return renderToday({hero:1});const st=fxState(n);
 if(st.s==='done'){if(TS.sig!==sigOf(n,st,''))renderToday({hero:1});return}
 const row=rowHTML(n,st);if(sigOf(n,st,row)!==TS.sig)return renderToday({hero:1});
 const h2=q('section[aria-label="Current prayer"] h2',tdy);if(h2){const s=h2.firstElementChild,txt=dur(st.left);if(s&&s.textContent!==txt)s.textContent=txt}
 if(row!==TS.row){const a=q('section[aria-label="Current prayer"] a',tdy);if(a){a.outerHTML=row;TS.row=row}}
 TS.n=n;TS.st=st}
function chipFrom(k){const K=FX.today.K,r=recOf(ST.day),done=ORDER.filter(x=>r[x]),rest=ORDER.filter(x=>!r[x]),c=done.length,idx=rest.indexOf(k);if(idx<0||!done.concat([k]).sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b)).every((x,i)=>ORDER[i]===x))return 40;
 const st=stepFor(c,rest.length),sw=c?K.CW+(c-1)*st:0,x0=c?sw+10:0,cw=(K.ROWW-x0-(rest.length-1)*6)/rest.length,x=x0+idx*(cw+6);
 const after=ORDER.filter(x=>r[x]||x===k),pos=after.indexOf(k),r2=rest.length-1,st2=(!r2&&after.length>1)?(K.ROWW-K.CW)/(after.length-1):stepFor(after.length,r2);return Math.round(x-pos*st2)}
function markPrayed(k,info){const from=chipFrom(k);rec(ST.day)[k]=Object.assign({at:Date.now()},info||{});const full=doneN()===5;stSave();allDirty();
 renderToday({card:k,from,hero:1});buzz(full?[20,70,20,70,50]:18);
 toast(PRN[k]+' marked',()=>{delete rec(ST.day)[k];stSave();allDirty();renderToday({hero:1})},true)}
/* ---------- sheets ---------- */
function openSheet(html,kind){shEl.innerHTML=html;shEl.scrollTop=0;SH.kind=kind;shEl.style.transform='';requestAnimationFrame(()=>requestAnimationFrame(()=>{bgEl.classList.add('on');shEl.classList.add('on')}));buzz(8)}
function closeSheet(){SH.kind=null;bgEl.classList.remove('on');shEl.classList.remove('on');shEl.style.transform=''}
function dismissSheet(){const k=SH.kind;if(!k)return;if(k==='pray'){const p=PS;closeSheet();setTimeout(()=>markPrayed(p.k,{}),240)}else closeSheet()}
function prayHTML(){const d=FX.today.sheet[PS.k];
 const how=fxV==='r'?'':d.howlab+'<div style="display: flex; gap: 8px">'+d.how[0][PS.how==='jamaat'?1:0]+d.how[1][PS.how==='alone'?1:0]+'</div>';
 return tk(d.sk,{HOW:how,CHIPS:d.chips.map((c,i)=>c[PS.sel[i]?1:0]).join(''),TOT:d.items.reduce((a,it,i)=>a+(PS.sel[i]?it[0]:0),0)})}
function startPray(k){buzz(14);PS={k,how:null,sel:FX.today.sheet[k].items.map(i=>!!i[2])};openSheet(prayHTML(),'pray')}
function missedOpen(k,pre){const n=TS.n;MS={k,pre:!!pre};openSheet(tk(FX.today[pre?'missedpre':'missed'],{NM:PRN[k],END:clockAP(n.W[k][1]),NX:PRN[n.cur||TS.k||'asr']}),'missed')}
function sheetTap(t){const b=t.closest('button');if(!b)return;const lab=b.textContent.replace(/\s+/g,' ').trim(),k=SH.kind;
 if(k==='pray'){
  if(b.hasAttribute('aria-pressed')){const all=qa('button[aria-pressed]',shEl),i=all.indexOf(b),off=fxV==='r'?0:2;
   if(i<off)PS.how=PS.how===(i?'alone':'jamaat')?null:(i?'alone':'jamaat');else PS.sel[i-off]=!PS.sel[i-off];
   const y=shEl.scrollTop;shEl.innerHTML=prayHTML();shEl.scrollTop=y;const nb=qa('button[aria-pressed]',shEl)[i];if(nb)nb.classList.add('pop');buzz(6);return}
  if(lab==='Skip')return dismissSheet();
  if(lab.indexOf('Save')===0){const p=PS;closeSheet();setTimeout(()=>markPrayed(p.k,{how:p.how,rak:p.sel}),240);return}
  return}
 if(k==='missed'){if(b.hasAttribute('aria-pressed'))return void selTap(b);if(lab==='Close')return closeSheet();
  if(lab==='Save'){const i=qa('button[aria-pressed]',shEl).findIndex(x=>x.getAttribute('aria-pressed')==='true'),mk=MS.k,pre=MS.pre;closeSheet();if(i===2)toast(pre?'Left as it is':'It waits in Qaza');else setTimeout(()=>markPrayed(mk,{late:i===1}),240)}return}
 if(k==='day'){if(lab==='Done')return closeSheet();const pk=b.dataset.pk;if(!pk)return;const key=HIST.day,r=rec(key);
  if(r[pk])delete r[pk];else if(key===ST.day){const n=fxNow();if(n.W[pk][0]>n.hh){toast(PRN[pk]+' has not started yet');return}r[pk]={at:Date.now(),late:n.W[pk][1]<=n.hh&&!isPre(pk,n)}}else r[pk]={at:Date.now()};
  stSave();allDirty();const y=shEl.scrollTop;shEl.innerHTML=dayHTML(key);shEl.scrollTop=y;buzz(8);histPaint(true);if(tdy)renderToday();return}
 if(k==='qlv')return qlvTap(b);
 if(k==='pause'){if(b.hasAttribute('aria-pressed'))return void selTap(b);if(lab==='Cancel')return closeSheet();
  if(lab==='Pause'){const i=qa('button[aria-pressed]',shEl).findIndex(x=>x.getAttribute('aria-pressed')==='true');ST.pause={a:ST.day,kind:i===1?'nifas':'haidh'};stSave();closeSheet();allDirty();if(tdy)renderToday({hero:1});tabBox(fxTab);toast('Paused. Your streaks are safe.',null,true);buzz(14)}return}
 if(k==='nudge'){if(b.hasAttribute('aria-pressed'))return void selTap(b);if(lab==='Cancel')return closeSheet();
  if(lab==='Send nudge'){closeSheet();ST.nudged=true;stSave();paintCircle();toast('Nudge sent to Zainab');buzz(14)}return}
 if(k==='addstreak'){const inp=q('input',shEl);
  if(b.hasAttribute('aria-pressed')){selTap(b);if(inp&&b.parentElement.style.flexWrap==='wrap')inp.value=b.textContent.trim();return}
  if(lab==='Cancel')return closeSheet();
  if(lab==='Start streak'){const f=qa('button[aria-pressed="true"]',shEl).map(x=>x.textContent.trim()),nm=((inp&&inp.value)||f[0]||'My streak').trim().slice(0,28);closeSheet();
   if(!ST.sample){ST.custom=ST.custom||[];ST.custom.push({n:nm,f:f[f.length-1]||'Every day',c:0,d:null});stSave();dirty.streak=1;tabBox('streak')}toast('Streak added',null,true);buzz(14)}return}
}
/* ---------- small controls ---------- */
function swapSel(a,b){const sa=a.getAttribute('style'),sb=b.getAttribute('style');if(sa!==null&&sb!==null){a.setAttribute('style',sb);b.setAttribute('style',sa)}
 if(a.tagName.toLowerCase()==='svg'||b.tagName.toLowerCase()==='svg')return;const ca=[...a.children],cb=[...b.children];
 if(ca.length===cb.length)for(let i=0;i<ca.length;i++)swapSel(ca[i],cb[i]);else if(!a.textContent.trim()&&!b.textContent.trim()){const h=a.innerHTML;a.innerHTML=b.innerHTML;b.innerHTML=h}}
function selTap(el){const grp=[...el.parentElement.children].filter(x=>x.hasAttribute('aria-pressed'));if(grp.length<2)return false;if(el.getAttribute('aria-pressed')==='true')return true;
 const cur=grp.find(x=>x.getAttribute('aria-pressed')==='true');if(!cur)return false;swapSel(cur,el);cur.setAttribute('aria-pressed','false');el.setAttribute('aria-pressed','true');buzz(6);return true}
function toggleSw(sw){const on=sw.getAttribute('aria-checked')==='true',kn=sw.firstElementChild;
 if(!sw.dataset.init){sw.dataset.init=1;if(on)sw.dataset.on=sw.style.background;kn.style.transition='none';kn.style.right='auto';kn.style.left='3px';kn.style.transform=on?'translateX(18px)':'translateX(0px)';kn.offsetWidth;kn.style.transition=''}
 kn.style.transform=on?'translateX(0px)':'translateX(18px)';sw.style.background=on?'#DADBE0':(sw.dataset.on||FX.acc[fxV].t);sw.setAttribute('aria-checked',on?'false':'true');buzz(8)}
function toast(msg,undo,check){toastUndo=undo||null;toastEl.innerHTML='<div role="status" style="height: 46px; padding: 0px '+(undo?'8px':'18px')+' 0px 16px; border-radius: 23px; background: #0A0A0A; box-shadow: 0 16px 28px -14px rgba(10, 10, 10, 0.55); color: #FFFFFF; display: flex; align-items: center; gap: 12px; font-size: 14px; line-height: 18px; font-weight: 500; white-space: nowrap"><span style="display: flex; align-items: center; gap: 7px">'+(check?'<span style="width: 18px; height: 18px; border-radius: 50%; background: #FFFFFF; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>':'')+msg+'</span>'+(undo?'<button type="button" style="height: 32px; padding: 0px 13px; border: none; border-radius: 16px; background: rgba(255, 255, 255, 0.16); color: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer">Undo</button>':'')+'</div>';
 toastEl.classList.toggle('hi',!!q('.scr.cta',flowsEl));toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.classList.remove('on');toastUndo=null},undo?5200:2200)}
function copyText(t){try{navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}}
function shareText(t){try{if(navigator.share){navigator.share({text:t}).catch(()=>{});return}}catch(e){}copyText(t);toast('Copied')}
function sent(el,txt){el.innerHTML='<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="flex: none"><polyline points="20 6 9 17 4 12"></polyline></svg>'+txt;el.style.background='#0A0A0A';el.style.color='#FFFFFF';el.style.boxShadow='none';el.dataset.done=1;el.classList.add('pop');buzz(12)}
function paintCircle(){if(!ST.nudged)return;const t=q('.tab[data-tab="circle"]');if(!t)return;qa('button',t).forEach(b=>{if(b.textContent.trim()==='Nudge'){b.textContent='Nudged';b.style.opacity='.45';b.dataset.done=1}})}

function paintMasjid(){const box=q('.tab[data-tab="masjid"]',tabsEl);if(!box)return;const sec=q('section[aria-label="My masjid"]',box);if(!sec||sec.children.length<3)return;
 const n=fxNow(),A=FX.acc.b,J=ORDER.map(k=>jamOf(k,n));let ni=-1;J.forEach((j,i)=>{if(j!=null&&j>n.hh&&(ni<0||j<J[ni]))ni=i});
 const chips=[...sec.children[2].children],nj=sec.children[1];
 if(!ST.sample)chips[1].children[1].textContent=new Date(ST.day+'T00:00:00Z').getUTCDay()===5?'Jumu’ah':'Dhuhr';
 chips.forEach((c,i)=>{const now=i===ni,past=!now&&J[i]!=null&&J[i]<=n.hh,d=c.children;c.style.background=now?A.tint:'#F5F5F7';c.style.boxShadow=now?'inset 0 0 0 1.5px '+A.c:'none';
  d[0].style.opacity=past?'0.42':'1';d[1].style.color=now?A.t:'#5C5C66';d[1].style.opacity=past?'0.42':'1';d[2].style.color=now?A.t:'#0A0A0A';d[2].style.opacity=past?'0.42':'1';d[2].textContent=J[i]==null?'–':clock(J[i])});
 const top=nj.children[0],big=nj.children[1],lab=top.children[0],mb=q('b',top.children[1]),num=big.children[0].children[0],unit=big.children[0].children[1],em=big.children[1].children[0],lb=big.children[1].children[1];
 if(ni<0){if(lab.firstChild&&lab.firstChild.nodeType===3)lab.firstChild.nodeValue='Jamaat';if(mb)mb.textContent='–';num.textContent='–';unit.textContent='';em.textContent='add your';lb.textContent='times';return}
 const mins=Math.max(0,Math.round((J[ni]-n.hh)*60));if(lab.firstChild&&lab.firstChild.nodeType===3)lab.firstChild.nodeValue=chips[ni].children[1].textContent+' jamaat';if(mb)mb.textContent=clockAP(J[ni]);
 if(mins<100){num.textContent=mins;unit.textContent='min'}else{num.textContent=Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0');unit.textContent='hr'}
 const lead=mins-10;if(lead>0&&lead<100){em.textContent='leave in';lb.textContent=lead+' min'}else if(lead<=0){em.textContent='leave';lb.textContent='now'}else{em.textContent='leave at';lb.textContent=clock(J[ni]-10/60)}}
function meditPaint(sc){const keys=['fajr','dhuhr','jumuah','asr','maghrib','isha'],d=ST.mdraft;qa('span[style*="min-width: 76px"]',sc).forEach((p,i)=>{const k=keys[i],v=d.times[k];p.textContent=v?clockAP(hm(v)):'Set';p.style.position='relative';p.style.background='#F5F5F7';p.style.boxShadow='none';p.style.color=v?'#0A0A0A':'#9EA1A9';
  const inp=document.createElement('input');inp.type='time';inp.dataset.ti=k;inp.value=v||'';inp.setAttribute('aria-label',k+' jamaat time');inp.setAttribute('style','position: absolute; left: 0px; top: 0px; width: 100%; height: 100%; margin: 0px; padding: 0px; border: none; opacity: 0; font-size: 16px; -webkit-appearance: none; appearance: none');p.appendChild(inp)})}
function editTimes(){ST.mdraft={name:ST.masjid.name,times:Object.assign({},ST.masjid.times)};pushFlow('medit')}
function masjidTap(t,sc,sid){const b=t.closest('button,a');if(!b||b.closest('header'))return false;const lab=b.textContent.replace(/\s+/g,' ').trim(),foot=sc.querySelector(':scope > div:not(.sc)'),cta=foot&&foot.contains(b),cb=foot&&q('button',foot);
 if(sid==='madd'){
  if(cta){const inp=q('input[data-mn]',sc),sel=q('button[aria-pressed="true"]',sc),nm=inp?inp.value.trim():sel?(q('span[style*="font-weight: 600"]',sel)||sel).textContent.trim():'';if(!nm){toast(inp?'Type the name of your masjid':'Pick one, or add it by hand');return true}
   ST.mdraft={name:nm,times:{}};stSave();pushFlow('medit');return true}
  if(b.hasAttribute('aria-pressed')){selTap(b);const nm=(q('span[style*="font-weight: 600"]',b)||b).textContent.trim();if(cb)cb.textContent='Add '+nm;return true}
  if(lab.indexOf('Not here')===0){b.outerHTML=FX.mz.hand;const i=q('input[data-mn]',sc);if(cb)cb.textContent='Add this masjid';try{i.focus()}catch(e){}return true}
  return false}
 if(sid==='medit'&&cta){const d=ST.mdraft;if(!Object.keys(d.times).some(k=>d.times[k])){toast('Set at least one time');return true}ST.masjid={name:d.name,times:d.times};delete ST.mdraft;stSave();flowsEl.innerHTML='';allDirty();tabBox('masjid');if(tdy)renderToday();toast('Masjid saved',null,true);buzz(16);return true}
 return false}

/* ---------- own circle ---------- */
function circleBody(){const Z=FX.cz[fxV],c=ST.circle,D=Z.day,today=ST.day,dow=(new Date(today+'T00:00:00Z').getUTCDay()+6)%7;let strip=D.open,full=0;
 for(let i=0;i<7;i++){const key=dayAdd(today,i-dow),ok=key>=c.on&&doneN(key)===5;if(ok&&i<=dow)full++;strip+=tk(D.wrap,{C:i===dow?D.t:D.ink2,D:'MTWTFSS'[i],CELL:i>dow?D.fut:ok?D.done:i===dow?D.today:D.past})}
 return tk(Z.hero,{NAME:esc(c.name),DAYS:days(full),STRIP:strip+'</div>'})+Z.lab+tk(Z.you,{INI:esc((ST.name||'A').trim().charAt(0).toUpperCase()),N:doneN()})+Z.invite+Z.note}
function circleTap(t,sc,sid){const b=t.closest('button,a');if(!b||b.closest('header'))return false;const lab=b.textContent.replace(/\s+/g,' ').trim(),foot=sc.querySelector(':scope > div:not(.sc)'),cta=foot&&foot.contains(b);
 if(sid==='cempty'){if(b.hasAttribute('aria-pressed')){selTap(b);return true}if(lab==='Start a circle'){const i=qa('button[aria-pressed]',sc).findIndex(x=>x.getAttribute('aria-pressed')==='true');pushFlow(i===1?'cjoin':'cnew');return true}return false}
 if(sid==='cnew'&&cta){const nm=(q('input[data-cn]',sc).value||'').trim();if(!nm){toast('Give your circle a name');return true}const sel=q('button[aria-pressed="true"]',sc),A2='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let code='';for(let i=0;i<6;i++)code+=A2[Math.floor(Math.random()*A2.length)];
  ST.circle={name:nm.slice(0,20),kind:sel?sel.textContent.trim():'Family',code,on:ST.day};stSave();flowsEl.innerHTML='';allDirty();tabBox('circle');pushFlow('invite');toast('Circle created',null,true);buzz(16);return true}
 if(sid==='cjoin'&&cta){const v=(q('input[data-jc]',sc).value||'').trim();toast(v.length<6?'Six letters, please':'That code is not active. Ask for a new one.');return true}
 if(sid==='cset0'){if(lab==='Leave this circle'){delete ST.circle;stSave();flowsEl.innerHTML='';allDirty();tabBox('circle');toast('You left the circle');return true}if(cta){pushFlow('invite');return true}}
 return false}
function onInput(e){const t=e.target;if(!t||!t.dataset)return;const sc=t.closest('.scr');if(!sc)return;
 if(t.dataset.cn){const c=q('[data-cc]',sc);if(c)c.textContent=t.value.length+' / 20'}
 if(t.dataset.mn){const f=sc.querySelector(':scope > div:not(.sc)'),cb=f&&q('button',f);if(cb)cb.textContent=t.value.trim()?'Add '+t.value.trim():'Add this masjid'}}
/* ---------- screens, tabs, pushes ---------- */
function fill(s,id){const nm=esc(ST.name),ini=esc((ST.name||'A').trim().charAt(0).toUpperCase()),cty=esc(cityName()),av='align-items: center; justify-content: center">M</span>',E=!ST.sample;
 if(id==='more'){s=s.replace('>Muhammad<','>'+nm+'<').replace(av,av.replace('>M<','>'+ini+'<')).replace('12 day streak · Lahore',streak()+' day streak · '+cty).replace('For Lahore','For '+cty);
  if(E)s=s.replace('>3 to make up<','>'+(ST.qaza?nf(qLeft())+' to make up':'Not set up')+'<').replace('>5 lights<','>0 lights<');}
 if(id==='circle')s=s.replace(av,av.replace('>M<','>'+ini+'<')).replace('2 of 5 so far',doneN()+' of 5 so far');
 if(id==='streak')s=s.replace('>12 days</span><br>','>'+days(streak())+'</span><br>').replace('>2 of 5</b>','>'+doneN()+' of 5</b>');
 if(id==='masjid'||id==='qibla')s=s.replace('</svg>Lahore</span>','</svg>'+cty+'</span>').replace(' from Lahore',' from '+cty);
 if(id==='mempty')s=s.replace('</svg>Lahore</span>','</svg>'+cty+'</span>');
 if(id==='mymasjid'&&ST.masjid)s=s.replace('</svg>Lahore</span>','</svg>'+cty+'</span>').replace(/<b[^>]*>10 min<\/b> to /,'').replace('10 min to ','').replace('10 min walk','Your masjid').split('N2 Masjid').join(esc(ST.masjid.name));
 if(id==='medit'&&E&&ST.mdraft)s=s.replace('>N2 Masjid<','>'+esc(ST.mdraft.name)+'<');
 if(id==='invite'&&E&&ST.circle){let i=0;const cd=ST.circle.code;s=s.replace(/(width: 46px; height: 60px;[^>]*>)([A-Z0-9])(<\/span>)/g,(m,a,b,c)=>a+cd[i++]+c).replace(av,av.replace('>M<','>'+ini+'<'))}
 if(id==='cset0'&&ST.circle)s=s.replace('@NAME@',esc(ST.circle.name)).replace('@INI@',ini).replace('@ON@',ST.circle.on===ST.day?'today':'on '+fD(ST.circle.on));
 if(id==='set'){s=s.replace('>Lahore, Pakistan<','>'+cty+', '+esc(C[S.country].n[0])+'<');if(fxV==='r')s=s.replace('>Brother<','>Sister<');if(ST.mail)s=s.replace('>ahmed@email.com<','>'+esc(ST.mail)+'<');if(E)s=s.replace('Last saved today, 2:10 PM','Not saved yet')}
 if(id==='backup'&&E)s=s.replace('today, 2:10 PM','not yet');
 if(id==='dhikr'&&E){FX.dz[fxV].forEach(p=>{s=s.replace(p[0],p[1])});s=s.replace('>2 of 5</b>','>0 of 5</b>')}
 if(id==='medit'){const n=fxNow(),t=n.t,J=k=>clockAP(jamOf(k,n));s=s.replace('Begins 5:14 AM','Begins '+clockAP(t.fajr)).replace('Begins 11:51 AM','Begins '+clockAP(t.dhuhr)).replace('Begins 3:22 PM','Begins '+clockAP(t.asr)).replace('Begins 6:25 PM','Begins '+clockAP(t.isha))
  .replace('>6:00 AM<','>'+J('fajr')+'<').replace(/>1:30 PM</g,'>'+J('dhuhr')+'<').replace('>3:50 PM<','>'+J('asr')+'<').replace('>7:00 PM<','>'+J('isha')+'<')}
 return s}
function rootId(tab){if(ST.sample)return tab;if(tab==='masjid')return ST.masjid?'mymasjid':'mempty';if(tab==='circle')return ST.circle?'circle':'cempty';return tab}
function pageId(id){return(!ST.sample&&id==='qaza'&&!ST.qaza)?'qstart':id}
function mkScr(id){const el=document.createElement('div');el.dataset.id=id;
 if(id==='today'){el.className='scr tab0';el.innerHTML='<div class="sc"><div class="pad"></div></div>';return el}
 if(id==='history'){const h=FX.hist[fxV];HIST.ym=null;el.className='scr k-page';el.style.background=h.bg;el.innerHTML='<div class="sc"><div class="pad">'+h.h+'<div id="hb">'+histHTML()+'</div></div></div>';return el}
 if(/^qz/.test(id)){const Q=FX.qz[fxV],kk={qz1:'v1',qz2:'v2',qz3:'v3',qzs:'vs',qz4:'v4',qz5:'v5',qzn:'vn'}[id];el.className='scr k-flow cta';el.style.background=FX.scr[fxV].cset.bg;el.innerHTML='<div class="sc"><div class="pad">'+qzBody(id)+'</div></div>'+(id==='qz3'&&ST.qz&&ST.qz.g==='f'?Q[kk].foot.replace('Count it','Continue'):Q[kk].foot);if(id!=='qzn')qzDates(el);else if(ST.qz&&ST.qz.ver===2&&q('.scr[data-id="qz4"]',flowsEl)){const c=qzCalc();qa('input[data-qn]',el).forEach(i=>{i.value=c.owe[i.dataset.qn]})}return el}
 const d=FX.scr[fxV][id];let body=d.b;if(!ST.sample){if(id==='streak')body=streakBody();else if(id==='mydays')body=mydaysBody();else if(id==='qaza'&&ST.qaza)body=qhomeBody();else if(id==='circle'&&ST.circle)body=circleBody()}
 el.className='scr k-'+d.k+(d.c?' cta':'');el.style.background=d.bg;el.innerHTML='<div class="sc"><div class="pad">'+fill(d.h+body,id)+'</div></div>'+(d.c||'');if(!ST.sample&&id==='medit'&&ST.mdraft)meditPaint(el);return el}
function tabBox(id){let el=q('.tab[data-tab="'+id+'"]',tabsEl);if(!el){el=document.createElement('div');el.className='tab';el.dataset.tab=id;const s=mkScr(rootId(id));el.appendChild(s);tabsEl.appendChild(el);if(id==='today'){tdy=q('.pad',s);renderToday()}if(id==='circle')paintCircle()}
 else if(dirty[id]&&id!=='today'){const old=el.firstElementChild,y=q('.sc',old).scrollTop,nw=mkScr(rootId(id));if(old.classList.contains('under'))nw.classList.add('under');el.replaceChild(nw,old);q('.sc',nw).scrollTop=y;if(id==='circle')paintCircle()}
 delete dirty[id];if(id==='masjid')paintMasjid();return el}
function switchTab(id,quiet){const tabs=FX.nav[fxV].tabs.map(x=>x==='cal'?'mydays':x),i=tabs.indexOf(id);if(i<0)return;
 if(id===fxTab&&!quiet){const el=tabBox(id);if(el.children.length>1)popPage(el);else{const sc=q('.sc',el);try{sc.scrollTo({top:0,behavior:'smooth'})}catch(e){sc.scrollTop=0}}return}
 fxTab=id;qa('.tab',tabsEl).forEach(x=>x.classList.remove('on'));tabBox(id).classList.add('on');
 qa('a',navEl).forEach((a,j)=>a.classList.toggle('on',j===i));q('.pill',navEl).style.transform='translateX('+(i*54)+'px)';if(id==='today')tickToday()}
function pushInto(box,id,after){const top=box.lastElementChild,el=mkScr(id);el.classList.add('pin');box.appendChild(el);if(top){top.classList.remove('back');top.classList.add('under')}
 el.addEventListener('animationend',()=>{el.classList.remove('pin')},{once:true});if(after)after(el);buzz(6);return el}
function popFrom(box){const el=box.lastElementChild;if(!el||el.classList.contains('pout'))return;if(box!==flowsEl&&box.children.length<2)return;const under=el.previousElementSibling;
 if(under&&box===flowsEl&&/^qz[1-5s]$/.test(under.dataset.id)&&ST.qz&&ST.qz.ver===2)qzPaint(under,under.dataset.id);
 el.classList.remove('pin');el.classList.add('pout');if(under){under.classList.remove('under');under.classList.add('back');under.addEventListener('animationend',()=>under.classList.remove('back'),{once:true})}
 el.addEventListener('animationend',()=>el.remove(),{once:true});setTimeout(()=>{if(el.parentNode)el.remove()},420)}
function pushPage(id){return pushInto(tabBox(fxTab),pageId(id))}
function popPage(box){popFrom(box||tabBox(fxTab));setTimeout(()=>{if(fxTab)tabBox(fxTab)},40)}
function pushFlow(id,after){return pushInto(flowsEl,id,after)}
function popFlow(){popFrom(flowsEl)}

/* ---------- tasbih and free count ---------- */
function beadStyle(i,total,count,R,big,mid,small,col,pc,marks){const a=(-90+i*360/total)*Math.PI/180,x=160+R*Math.cos(a),y=160+R*Math.sin(a),mk=marks&&(i+1===33||i+1===66||i+1===99);let sz,st,cur=false;
 if(i===count-1){sz=big;st='background: '+col+'; box-shadow: 0 0 0 3px #FFFFFF; --pc: '+pc;cur=true}else if(i<count){sz=mk?mid:small;st='background: '+col}
 else{sz=mk?mid:small;st=marks?(mk?'background: #FFFFFF; box-shadow: 0 0 0 1px rgba(10, 10, 10, 0.16)':'background: #DADCE2'):'background: #FFFFFF; box-shadow: 0 0 0 1px rgba(10, 10, 10, 0.07), 0 2px 3px -1px rgba(10, 10, 10, 0.2)'}
 return[cur,'position: absolute; left: '+(x-sz/2).toFixed(1)+'px; top: '+(y-sz/2).toFixed(1)+'px; width: '+sz+'px; height: '+sz+'px; border-radius: 50%; '+st]}
function tasPaint(el,bump){const D=FX.tasD[fxV],stp=ST.tas.step,total=D.steps[stp][3],c=ST.tas.count,g=q('[role=group]',el);if(!g)return;
 qa(':scope > span',g).forEach((b,i)=>{const r=beadStyle(i,total,c,141,17,12,12,D.c,D.pc,false);b.className=r[0]?'tb-cur':'';b.setAttribute('style',r[1])});
 const disc=q('.tb-disc',g),num=disc.firstElementChild;num.textContent=c;num.classList.add('num');if(bump){num.classList.remove('tk');num.offsetWidth;num.classList.add('tk')}g.setAttribute('aria-label',c+' of '+total);
 const seg=q('[aria-label^="Dhikr"]',el);if(seg&&seg.children[stp])seg.children[stp].firstElementChild.style.width=(c/total*100)+'%'}
function openPaint(el,bump){const A=FX.acc[fxV],o=ST.open,g=q('[role=group]',el);if(!g)return;const pos=o.count?((o.count-1)%100)+1:0;
 qa(':scope > span',g).forEach((b,i)=>{const r=beadStyle(i,100,pos,141,13,9,6,A.c,A.pc,true);b.className=r[0]?'tb-cur':'';b.setAttribute('style',r[1])});
 const disc=q('.tb-disc',g),num=disc.firstElementChild;num.textContent=o.count;num.classList.add('num');if(bump){num.classList.remove('tk');num.offsetWidth;num.classList.add('tk')}disc.children[1].textContent=o.stop?'of '+o.stop:'counted';g.setAttribute('aria-label',o.count+(o.stop?' of '+o.stop:''))}
function tasOpen(){if(!ST.tas||ST.tas.step>3)ST.tas={step:0,count:0};pushFlow('tas'+ST.tas.step,el=>tasPaint(el))}
function tasSwap(id){const old=flowsEl.lastElementChild,el=mkScr(id);el.classList.add('xf');flowsEl.replaceChild(el,old);return el}
function discDown(el){const d=q('.tb-disc',el);if(!d)return;d.classList.add('dn');setTimeout(()=>d.classList.remove('dn'),90)}
function countTap(t,el,sid){const b=t.closest('button'),lab=b?(b.getAttribute('aria-label')||b.textContent).trim():'';
 if(b&&lab!=='Count one'){
  if(lab==='Undo one'){if(sid==='open'){ST.open.count=Math.max(0,ST.open.count-1);openPaint(el,1)}else{ST.tas.count=Math.max(0,ST.tas.count-1);tasPaint(el,1)}stSave();buzz(6);return true}
  if(lab==='Vibration'){ST.vib=ST.vib===false;stSave();b.style.opacity=ST.vib===false?'.4':'1';toast('Vibration '+(ST.vib===false?'off':'on'));return true}
  if(sid==='open'&&b.hasAttribute('aria-pressed')){selTap(b);const v=b.textContent.trim();ST.open.stop=v==='No limit'?0:+v;stSave();openPaint(el);return true}
  return false}
 if(t.closest('header'))return false;
 if(sid==='open'){const o=ST.open;if(o.stop&&o.count>=o.stop){toast('Reached '+o.stop+'. Change “Stop at” to go on.');return true}o.count++;discDown(el);openPaint(el,1);stSave();
  if(ST.vib!==false)buzz(o.stop&&o.count===o.stop?[30,50,30]:7);if(o.stop&&o.count===o.stop)toast(o.stop+' counted',null,true);return true}
 const D=FX.tasD[fxV],total=D.steps[ST.tas.step][3];if(ST.tas.busy)return true;ST.tas.count++;discDown(el);tasPaint(el,1);if(ST.vib!==false)buzz(ST.tas.count>=total?[30,50,30]:7);
 if(ST.tas.count>=total){ST.tas.busy=true;setTimeout(()=>{ST.tas.busy=false;ST.tas.step++;ST.tas.count=0;stSave();if(ST.tas.step>3)tasSwap('tdone');else tasPaint(tasSwap('tas'+ST.tas.step))},520)}else stSave();return true}

/* ---------- taps ---------- */
function rowLabel(t){let el=t,lab='';while(el&&el!==fr&&!(el.classList&&el.classList.contains('pad'))){const s=(el.textContent||'').replace(/\s+/g,' ').trim();if(s.length>90)break;lab=s;el=el.parentElement}return lab}
const soon=()=>toast(SOON);
const ROUTE={
 masjid:[['Add a masjid',()=>pushFlow('madd')],['Edit times',()=>pushFlow('medit')],['My masjid',()=>pushFlow('medit')],['Directions',()=>toast('Opens your maps app')],['Set as mine',el=>sent(el,'Yours')]],
 mempty:[['Add a masjid',()=>pushFlow('madd')]],
 mymasjid:[['Edit times',editTimes],['My masjid',editTimes],['Directions',()=>toast('Opens your maps app')],['Add a masjid',()=>toast('One masjid in this prototype')]],
 madd:[['Add N2 Masjid',()=>{popFlow();toast('Masjid added',null,true)}]],
 medit:[['Save times',()=>{popFlow();toast('Times saved',null,true)}]],
 circle:[['Circle settings',()=>pushFlow(ST.sample?'cset':'cset0')],['Invite someone',()=>pushFlow('invite')],['MashaAllah',el=>sent(el,'Sent')],['Nudge',()=>openSheet(FX.sheet[fxV].nudge,'nudge')]],
 cset:[['Invite someone',()=>pushFlow('invite')]],
 invite:[['Copy code',()=>{copyText(ST.circle&&!ST.sample?ST.circle.code:'K7Q2MF');toast('Code copied',null,true)}],['Share',()=>shareText('Join my circle on Falah. The code is '+(ST.circle&&!ST.sample?ST.circle.code:'K7Q2MF')+'.')]],
 streak:[['History',()=>pushPage('history')],['Add a streak',()=>openSheet(FX.sheet[fxV].addstreak,'addstreak')],['Qaza, private',()=>pushPage('qaza')],['Mark',el=>sent(el,'Done')]],
 more:[['Qibla',()=>pushPage('qibla')],['Qaza',()=>pushPage('qaza')],['Dhikr',()=>pushPage('dhikr')],['Settings',()=>pushPage('set')],['Soon',()=>toast('Coming soon')]],
 dhikr:[['Start tasbih',tasOpen],['SubhanAllah 33',tasOpen],['Free count',()=>pushFlow('open',el=>openPaint(el))]],
 qstart:[['Start counting',qStartGo]],
 mydays:[['I am not praying these days',()=>openSheet(FX.mi.psheet,'pause')],['I am praying again',pauseEnd]],
 backup:[['Save a backup now',()=>toast('Prototype: nothing is saved')]]};
function todayTap(t){const b=t.closest('button');
 if(TS&&TS.pause){if(b){const l=b.textContent.trim();if(l==='Open tasbih')pushFlow('open',el=>openPaint(el));else if(l==='Praying again')pauseEnd()}else if(t.closest('header')){buzz(6);switchTab('streak')}return true}
 if(b){const lab=(b.getAttribute('aria-label')||b.textContent).replace(/\s+/g,' ').trim();
  if(lab.indexOf('I prayed')===0){if(TS.st.k)startPray(TS.st.k);return true}
  if(lab.indexOf('day streak')>0){buzz(6);switchTab('streak');return true}
  if(lab==='Share this hadith'){const sec=b.closest('section');shareText(qa('p',sec).map(p=>p.textContent.trim()).join(' · '));return true}
  if(b.closest('section[aria-label="Dhikr"]')){const cnt=FX.today.dhkc[TS.dk];ST.dh=ST.dh||{};
   if(typeof cnt==='number'){const c=ST.dh[TS.dk]||0;if(c<cnt){ST.dh[TS.dk]=c+1;buzz(c+1===cnt?[30,50,30]:7);stSave();dhkPaint();b.classList.remove('pop');b.offsetWidth;b.classList.add('pop')}}
   else if(cnt===null){ST.dh[TS.dk]=1;stSave();dhkPaint();buzz(14)}else toast('The reader is not in the prototype yet');return true}
  return false}
 const chip=t.closest('[data-chip]');if(chip){const k=chip.dataset.chip,kind=chip.dataset.kind;if(kind==='now')startPray(k);else if(kind==='miss'||kind==='pre'){buzz(8);missedOpen(k,kind==='pre')}else toast(PRN[k]+' begins at '+clockAP(TS.n.t[k]));return true}
 if(t.closest('[data-card]')){buzz(6);dayOpen(ST.day);return true}
 if(t.closest('header')){buzz(6);switchTab('streak');return true}
 if(t.closest('section[aria-label="Dhikr"]')){if(TS.dk==='dhuhr')tasOpen();return true}
 const a=t.closest('section[aria-label="Current prayer"] a');if(a){const x=a.textContent;if(fxV==='b'&&(x.indexOf('Jamaat')>=0||x.indexOf('Add your')>=0)){buzz(6);switchTab('masjid')}return true}
 return false}
function onTap(e){const t=e.target;if(!t||!t.closest)return;if(t.closest('a'))e.preventDefault();
 if(t.closest('#toast')){if(t.closest('button')&&toastUndo){const u=toastUndo;toastUndo=null;toastEl.classList.remove('on');buzz(8);u()}return}
 const nv=t.closest('.navw a');if(nv){const id=nv.getAttribute('href').slice(1);buzz(6);switchTab(id==='cal'?'mydays':id);return}
 if(t===bgEl)return dismissSheet();
 if(t.closest('.sh'))return sheetTap(t);
 const sc=t.closest('.scr');if(!sc)return;const sid=sc.dataset.id,inFlow=sc.parentElement===flowsEl;
 if(/^qz/.test(sid)&&qzTap(t,sc,sid))return;
 if(!ST.sample&&(sid==='madd'||sid==='medit')&&masjidTap(t,sc,sid))return;
 if(!ST.sample&&(sid==='cempty'||sid==='cnew'||sid==='cjoin'||sid==='cset0')&&circleTap(t,sc,sid))return;
 if(sid==='qaza'&&!ST.sample&&ST.qaza&&qhomeTap(t,sc))return;
 const sw=t.closest('[role=switch]');if(sw)return toggleSw(sw);
 const bk=t.closest('button[aria-label^="Back"]');
 if(sid==='tdone'&&t.closest('button')){ST.tas={step:0,count:0};stSave();popFlow();if(fxTab!=='today')switchTab('today');buzz(6);return}
 if(bk){buzz(6);if(inFlow)popFlow();else popPage();return}
 if(sid==='today'&&todayTap(t))return;
 if(sid==='open'||/^tas\d$/.test(sid)){if(countTap(t,sc,sid))return}
 if(sid==='history'){const dc=t.closest('[data-day]');if(dc){if(dc.dataset.off){toast(dc.dataset.day>ST.day?'That day has not come yet':inPause(dc.dataset.day)?'A paused day':'Before you started');return}buzz(6);dayOpen(dc.dataset.day);return}
  const mb=t.closest('button[aria-label$="month"]');if(mb){const d=mb.getAttribute('aria-label').indexOf('Next')===0?1:-1;let y=HIST.ym[0],m=HIST.ym[1]+d;if(m<1){m=12;y--}if(m>12){m=1;y++}HIST.ym=[y,m];buzz(6);histPaint();return}}
 const el=t.closest('button,a');
 if(!el){if(sid==='set'||sid==='cset'||sid==='medit'){const lab=rowLabel(t);if(lab.indexOf('Back up')===0)return void pushFlow('backup');const row=t.closest('div');const s2=row&&q('[role=switch]',row);if(s2&&lab)return toggleSw(s2);if(lab&&lab.length<70)toast(NA)}return}
 if(el.dataset.done)return;
 const ct=el.closest('[data-ci]');if(ct&&el.tagName==='BUTTON'){const c=(ST.custom||[])[+ct.dataset.ci];if(c&&c.d!==ST.day){c.d=ST.day;c.c++;stSave();dirty.streak=1;tabBox('streak');buzz(14);toast(esc(c.n)+' marked',null,true)}return}
 const lab=(el.getAttribute('aria-label')||el.textContent).replace(/\s+/g,' ').trim(),rt=ROUTE[sid]||[];
 for(const r of rt)if(lab.indexOf(r[0])===0){r[1](el);return}
 if(el.hasAttribute('aria-pressed')&&selTap(el))return;
 toast(NA)}
/* ---------- history: every day, month by month ---------- */
function dotsHTML(key){const r=recOf(key),L=FX.st[fxV].live;return ORDER.map(k=>{const c=L[k].c;
 if(r[k])return r[k].late?'<span style="width: 5px; height: 5px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid '+c+'"></span>':'<span style="width: 5px; height: 5px; border-radius: 50%; background: '+c+'"></span>';
 return'<span style="width: 5px; height: 5px; border-radius: 50%; background: #DCDDE2"></span>'}).join('')}
function statT(n,l){return'<div style="flex: 1; padding: 12px 12px 11px; border-radius: 20px; background: #F5F5F7; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 24px; line-height: 28px; font-weight: 600; letter-spacing: -0.04em; color: #0A0A0A">'+n+'</span><span style="font-size: 12px; line-height: 15px; color: #5C5C66">'+l+'</span></div>'}
function histFrom(){return ST.sample?dayAdd(ST.day,-44):ST.joined}
function histHTML(){const Z=FX.st[fxV],A=FX.acc[fxV];if(!HIST.ym){const p=ST.day.split('-');HIST.ym=[+p[0],+p[1]]}
 const y=HIST.ym[0],m=HIST.ym[1],lead=new Date(Date.UTC(y,m-1,1)).getUTCDay(),dim=new Date(Date.UTC(y,m,0)).getUTCDate(),today=ST.day,from=histFrom(),mk=ymd(y,m,1).slice(0,7);
 const cur=today.slice(0,7)<=mk,first=mk<=dayAdd(today,-720).slice(0,7);let cells='',full=0,pr=0,tot=0;for(let i=0;i<lead;i++)cells+='<span></span>';
 for(let d=1;d<=dim;d++){const key=ymd(y,m,d),off=key>today||key<from||inPause(key),n=off?0:doneN(key),isT=key===today;if(!off){tot+=5;pr+=n;if(n===5)full++}
  cells+='<button type="button" data-day="'+key+'"'+(off?' data-off="1"':'')+' aria-label="'+d+' '+FXMON[m-1]+(off?'':', '+n+' of 5')+'" style="height: 54px; padding: 0px; border: none; border-radius: 16px; background: '+(n===5?A.tint:'transparent')+'; box-shadow: '+(isT?'inset 0 0 0 1.5px '+A.c:'none')+'; font: inherit; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; cursor: pointer"><span style="font-size: 14.5px; line-height: 17px; font-weight: '+(off?400:600)+'; color: '+(off?'#C9CBD2':n===5?A.t:'#0A0A0A')+'">'+d+'</span><span style="height: 5px; display: flex; gap: 2.5px">'+(off?'':dotsHTML(key))+'</span></button>'}
 const dis='opacity: 0.3; pointer-events: none; ';
 return'<div style="margin: 16px 16px 0px; display: flex; align-items: center; justify-content: space-between">'+(first?Z.nav.prev.replace('style="','style="'+dis):Z.nav.prev)+'<span style="font-family: '+FX.serif+'; font-size: 28px; line-height: 32px; color: #0A0A0A">'+FXMON[m-1]+' <i style="font-style: italic; color: #9EA1A9">'+y+'</i></span>'+(cur?Z.nav.next.replace('style="','style="'+dis):Z.nav.next)+'</div>'
 +'<section aria-label="'+FXMON[m-1]+' '+y+'" style="margin: 14px 16px 0px; padding: 12px 8px 8px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px rgba(10, 10, 10, 0.07)"><div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px">'
 +'SMTWTFS'.split('').map(c=>'<span style="height: 20px; font-size: 11.5px; line-height: 16px; font-weight: 600; color: #9EA1A9; text-align: center">'+c+'</span>').join('')+cells+'</div></section>'
 +'<div style="margin: 12px 16px 0px; display: flex; gap: 8px">'+statT(full,full===1?'full day':'full days')+statT(pr,'of '+tot+' prayers')+statT(streak(),'day streak now')+'</div>'
 +'<p style="margin: 14px 30px 0px; text-align: center; text-wrap: balance; '+Z.sky.emb+'">Five dots are the five prayers, Fajr to Isha. A ring means made up late. Tap a day to see it or to fix it.</p>'}
function histPaint(quiet){const b=q('#hb');if(!b)return;b.innerHTML=histHTML();if(!quiet){b.classList.remove('xf');b.offsetWidth;b.classList.add('xf')}}
function dayHTML(key){const T=FX.today,r=recOf(key),p=key.split('-'),dt=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])),A=FX.acc[fxV],n=key===ST.day?fxNow():null;
 const rows=ORDER.map(k=>{const x=r[k],wait=n&&n.W[k][0]>n.hh,sub=x?((x.late?'Made up late':'On time')+(x.how==='jamaat'?' · with jamaat':x.how==='alone'?' · on my own':'')):(wait?'Not time yet':'Not marked');return tk(T.hrow[k][x?1:0],{SUB:sub}).replace('<button ','<button data-pk="'+k+'" ')}).join('');
 return tk(T.daysheet,{KC:A.t,KICK:key===ST.day?'Today':FXWD[dt.getUTCDay()],H:(+p[2])+' <i style="font-style: italic">'+FXMON[+p[1]-1]+'</i>',SUB:'Tap a prayer to mark it, or to clear it.',ROWS:rows})}
function dayOpen(key){HIST.day=key;openSheet(dayHTML(key),'day')}

/* ---------- streak page from the real record ---------- */
function rng(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function skyHTML(){const S2=FX.st[fxV].sky,R=rng(7),cw=318/7,rh=31,today=ST.day,from=ST.sample?null:ST.joined;let cells='',lit=0,cnt=0;
 for(let i=0;i<35;i++){const key=dayAdd(today,i-34),cx=(i%7)*cw+cw/2+(R()*10-5),cy=Math.floor(i/7)*rh+rh/2+(R()*8-4),s=[11,12,13,15][Math.floor(R()*4)],o=[0.72,0.85,1][Math.floor(R()*3)],dl=(R()*3).toFixed(1),on=doneN(key)===5,counted=!from||key>=from;
  if(counted&&(i<34||on))cnt++;
  if(on){lit++;cells+='<svg class="st-tw" aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 12 12" style="position: absolute; left: '+(cx-s/2).toFixed(1)+'px; top: '+(cy-s/2).toFixed(1)+'px; --o: '+o+'; opacity: '+o+'; animation-delay: '+dl+'s"><path d="'+S2.spk+'" fill="'+S2.ink+'"></path></svg>'}
  else if(i===34)cells+='<span style="position: absolute; left: '+(cx-9).toFixed(1)+'px; top: '+(cy-9).toFixed(1)+'px; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 1.8px solid '+S2.t+'; display: flex; align-items: center; justify-content: center"><span style="width: 5px; height: 5px; border-radius: 50%; background: '+S2.t+'"></span></span>';
  else cells+='<span style="position: absolute; left: '+(cx-2).toFixed(1)+'px; top: '+(cy-2).toFixed(1)+'px; width: 4px; height: 4px; border-radius: 50%; background: '+(counted?'#C9CBD2':'#E7E8EC')+'"></span>'}
 const tl=doneN(today)===5;
 return'<section aria-label="Your sky" style="margin: 0px 16px 0px; padding: 18px 20px 14px; border-radius: 24px; background: '+S2.cloud+'"><p style="margin: 0px; font-family: '+S2.serif+'; font-size: 23px; line-height: 28px; letter-spacing: -0.005em; color: '+S2.ink+'">'+S2.p+'</p><div style="position: relative; margin-top: 10px; height: '+(5*rh)+'px">'+cells+'</div>'
 +'<div style="margin-top: 8px; display: flex; align-items: center; justify-content: space-between"><p style="margin: 0px; '+S2.emb+'">'+(lit?lit+' of '+cnt+' days lit':'No stars yet')+'</p><p style="margin: 0px; '+S2.emb+'">Today’s star is '+(tl?'lit':'waiting')+'</p></div></section>'}
function msHTML(s){const Z=FX.st[fxV];let now=false,nx='';const h=[7,30,100].map(n=>{if(s>=n)return Z.ms[n].done;if(!now){now=true;nx='Next: '+n+' days';return tk(Z.ms[n].now,{PCT:Math.round(s/n*100),CUR:s})}return Z.ms[n].later}).join('');
 return tk(Z.lab.ms,{NX:nx||'All reached'})+'<div style="position: relative; margin: 0px 16px; height: 106px">'+h+'</div>'}
function heatHTML(){const H=FX.st[fxV].heat,today=ST.day,from=ST.sample?null:ST.joined,n=fxNow(),keys=[];let head='',rows='',weak=null;for(let i=6;i>=0;i--)keys.push(dayAdd(today,-i));
 keys.forEach((k,i)=>{head+=tk(H.hc,{C:i===6?H.ht:H.h3,D:'SMTWTFS'[new Date(k+'T00:00:00Z').getUTCDay()]})});
 ORDER.forEach(p=>{let cells='',c=0,tot=0;keys.forEach(key=>{const x=recOf(key)[p];let ch;
   if(x)ch=x.late?'q':x.how==='jamaat'?'j':'o';else if((from&&key<from)||inPause(key))ch='.';else if(key<today)ch='x';else ch=(n.W[p][1]<=n.hh&&!isPre(p,n))?'x':'.';
   if(ch!=='.'){tot++;if(ch==='o'||ch==='j')c++}cells+=ch==='x'?H.x:ch==='.'?H.f:H.cell[p][ch]});
  rows+=tk(H.row,{NM:PRN[p],CELLS:cells,N:c,TOT:tot});if(tot>=3&&(!weak||c/tot<weak.r))weak={p,c,tot,r:c/tot}});
 return[H.open+tk(H.hr,{HEAD:head})+rows+H.close,weak]}
function streakBody(){const Z=FX.st[fxV],s=streak(),b=bestRun(),ht=heatHTML(),cs=ST.custom||[];
 let h=tk(Z.hero,{SD:days(s),TD:doneN()+' of 5'});
 if(cs.length)h+=tk(Z.lab.more,{N:cs.length+' running'})+tk(Z.grid,{TILES:cs.map((c,i)=>tk(Z.tile[c.d===ST.day?'done':'mark'],{I:i,NM:esc(c.n),SUB:esc(c.f),N:c.c,UNIT:c.c===1?'day':'days'})).join('')});
 h+=Z.add+Z.lab.sky+skyHTML()+msHTML(s)+tk(Z.best,{BEST:b?'Best so far, '+days(b)+'.':'Your first full day starts the count.'})+Z.lab.wk+ht[0];
 if(ht[1])h+=tk(Z.ins,{TXT:'You’re '+ht[1].c+' of '+ht[1].tot+' at '+Z.hli+PRN[ht[1].p]+'</i> this week.',SUB:'On time, this week so far'});
 return h+Z.hrow+tk(Z.qrow,{Q:ST.qaza?nf(qLeft())+' to make up':'not set up'})+Z.foot}

/* ---------- sisters: my days ---------- */
function calHTML(y,m,pause,today){const first=new Date(Date.UTC(y,m-1,1)),t0=first.getTime()-first.getUTCDay()*864e5;let cells='';
 const head='SMTWTFS'.split('').map(d=>'<span style="height: 16px; font-size: 11.5px; line-height: 16px; font-weight: 600; color: #9EA1A9; text-align: center">'+d+'</span>').join('');
 for(let w=0;w<6;w++){const wk=[];for(let i=0;i<7;i++)wk.push(new Date(t0+(w*7+i)*864e5).toISOString().slice(0,10));if(w>0&&+wk[0].slice(5,7)!==m)break;
  wk.forEach((key,i)=>{const inm=+key.slice(5,7)===m,p=!!pause[key],t=key===today;let band='';
   if(p){const f=i===0||!pause[wk[i-1]],l=i===6||!pause[wk[i+1]];band='background: #E9EAEE; border-radius: '+(f?'17px':'0px')+' '+(l?'17px':'0px')+' '+(l?'17px':'0px')+' '+(f?'17px':'0px')+';'}
   const inner=t?'background: #0A0A0A; color: #FFFFFF; font-weight: 600':p?'color: #0A0A0A; font-weight: 600':!inm?'color: #D0D2D8':key<today?'color: #0A0A0A':'color: #5C5C66';
   cells+='<span data-cal="'+key+'" style="height: 31px; display: flex; align-items: center; justify-content: center; '+band+'"><span style="width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13.5px; line-height: 17px; '+inner+'">'+(+key.slice(8))+'</span></span>'})}
 return'<section aria-label="'+FXMON[m-1]+' '+y+'" style="margin: 0px 16px; padding: 12px 12px 10px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px rgba(10, 10, 10, 0.07)"><div style="display: grid; grid-template-columns: repeat(7, 1fr); row-gap: 2px">'+head+cells+'</div></section>'}
function fRange(x){const n=dDiff(x.a,x.b)+1,pa=x.a.split('-'),pb=x.b.split('-');if(n===1)return(+pa[2])+' '+MO3[+pa[1]-1]+', 1 day';return(+pa[2])+(pa[1]!==pb[1]?' '+MO3[+pa[1]-1]:'')+' to '+(+pb[2])+' '+MO3[+pb[1]-1]+', '+days(n)}
function pauseEnd(){const p=ST.pause;if(!p)return;const y=dayAdd(ST.day,-1),n=fxNow();(ST.pauses=ST.pauses||[]).push({a:p.a,b:y<p.a?p.a:y,kind:p.kind});(ST.resumes=ST.resumes||{})[ST.day]=n.hh;delete ST.pause;stSave();allDirty();if(tdy)renderToday({hero:1});tabBox(fxTab);toast('Praying again from now',null,true);buzz(16)}
function mydaysBody(){const M=FX.mi,p=ST.day.split('-'),ps=ST.pauses||[],cur=ST.pause,marks={};
 ps.concat(cur?[{a:cur.a,b:ST.day}]:[]).forEach(x=>{let d=x.a,g=0;while(d<=x.b&&g++<80){marks[d]=1;d=dayAdd(d,1)}});
 let h=cur?tk(M.on,{SINCE:cur.a===ST.day?'today':FXWD[new Date(cur.a+'T00:00:00Z').getUTCDay()],DAYN:'Day '+(dDiff(cur.a,ST.day)+1),KIND:cur.kind}):tk(M.hero,{PN:ps.length?String(ps.length):'none'});
 h+=tk(M.lab,{MON:FXMON[+p[1]-1]})+calHTML(+p[0],+p[1],marks,ST.day);
 if(ps.length){const l=ps.slice(-3).reverse();h+=tk(M.card,{ROWS:l.map((x,i)=>tk(M.row[i===l.length-1?1:0],{S:fRange(x)})).join('')})}
 return h+M.note}
/* ---------- Qaza: calculator, plan, home ---------- */
const KS=['fajr','dhuhr','asr','maghrib','isha','witr'],KSN={fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha',witr:'Witr'},LVF=[1,0.75,0.5,0.25,0],MO3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dDiff(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5)}
function fD(x){if(!x)return'';const p=x.split('-');return(+p[2])+' '+MO3[+p[1]-1]+' '+p[0]}
function fM(x){const p=x.split('-');return MO3[+p[1]-1]+' '+p[0]}
function nf(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function realToday(){const n=timesFor(S.country,S.fiqh).now;return ymd(n.y,n.m,n.d)}
const QLV=[['None','Did not pray',0],['Hardly any','About 1 in a week',1],['A few a week','4 or 5 in a week',4],['About 1 a day','Missed 4 a day',7],['About 2 a day','Missed 3 a day',14],['About 3 a day','Missed 2 a day',21],['About 4 a day','Missed 1 a day',28],['Almost all','Missed 1 or 2 a week',33],['All five','Nothing to count',35]];
let QS=null;
function qzInit(){const d=S.dob||{},o=ST.qz||{};ST.qz={ver:2,dob:o.dob||(d.y?ymd(d.y,d.m,d.d):''),g:o.g||(fxV==='r'?'f':'m'),mode:o.mode!=null?o.mode:1,age:o.age||14,conv:o.conv||'',now:null,since:'',sq:null,st:[],jum:null,witr:null,ram:null,made:0,trav:0,ovr:null,sis:o.sis||{h:7,np:0,b:0,nf:40},pace:o.pace||0,boost:!!o.boost,tog2:o.tog2!==false};stSave()}
function qzStart(){const z=ST.qz;if(z.mode===2)return z.conv||'';if(!z.dob)return'';return dayAdd(z.dob,Math.round((z.mode===0?z.age:15)*354.36707))}
function qzT(){return dayAdd(realToday(),-1)}
function monAdd(d,n){const p=d.split('-').map(Number);let y=p[0],m=p[1]+n;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return ymd(y,m,Math.min(p[2],new Date(Date.UTC(y,m,0)).getUTCDate()))}
function qSpan(a,b){const d=dDiff(a,b)+1,m=Math.round(d/30.4375);if(m<1)return d+(d===1?' day':' days');const y=Math.floor(m/12),r=m%12;return(y?y+' yr':'')+(y&&r?' ':'')+(r?r+' mo':'')}
function qRange(x,T){return x.a.slice(0,7)===x.b.slice(0,7)?fM(x.a):fM(x.a)+' to '+(x.b>=T?'today':fM(x.b))}
function qW(x){if(x.lv==null||x.lv==='nd')return null;if(x.lv==='x')return x.w;const v=QLV[x.lv][2]/5;return[v,v,v,v,v]}
function qPerWk(x){const w=qW(x);return w?Math.max(0,Math.round((35-(w[0]+w[1]+w[2]+w[3]+w[4]))*100)/100):0}
function qMF(x){return qPerWk(x)/35}
function qRate(x){const m=qPerWk(x);if(m<=0)return'';return m%7===0?(m/7)+' a day':(Math.round(m*10)/10)+' a week'}
function qLabel(x){return x.lv==='nd'?'Not due':x.lv==='x'?'Prayer by prayer':QLV[x.lv][0]}
function qzSync(){const z=ST.qz,S0=qzStart(),T=qzT();if(!S0||T<S0){z.st=[];return}
 let st=(z.st||[]).filter(x=>x.b>=S0&&x.a<=T&&x.a<=x.b).map(x=>Object.assign({},x,{a:x.a<S0?S0:x.a,b:x.b>T?T:x.b}));
 if(!st.length)st=[{a:S0,b:T,lv:null}];st.sort((p,q)=>p.a<q.a?-1:p.a>q.a?1:0);st[0].a=S0;st[st.length-1].b=T;
 const out=[];st.forEach(x=>{const p=out[out.length-1];if(p&&!p.u&&!x.u&&!p.now&&!x.now&&p.lv===x.lv&&p.lv!=='x'&&p.lv!=='nd')p.b=x.b;else out.push(x)});z.st=out}
function qzCarve(a,b,props){const z=ST.qz,out=[];z.st.forEach(x=>{if(x.b<a||x.a>b){out.push(x);return}
  if(x.a<a)out.push(Object.assign({},x,{b:dayAdd(a,-1)}));if(x.b>b)out.push(Object.assign({},x,{a:dayAdd(b,1)}))});
 out.push(Object.assign({a,b},props));out.sort((p,q)=>p.a<q.a?-1:p.a>q.a?1:0);z.st=out}
function qzRemove(i){const z=ST.qz,x=z.st[i];if(z.st.length<2){z.st=[{a:x.a,b:x.b,lv:null}];return}
 z.st.splice(i,1);if(i>0&&!z.st[i-1].now)z.st[i-1].b=x.b;else if(z.st[i]&&!z.st[i].now)z.st[i].a=x.a;else z.st.splice(i,0,{a:x.a,b:x.b,lv:null})}
function qzNow(){const z=ST.qz;qzSync();if(!z.st.length)return;const i=z.st.findIndex(x=>x.now);
 if(i>=0){const x=z.st[i];z.st.splice(i,1);if(z.st.length)z.st[z.st.length-1].b=x.b;else z.st=[{a:x.a,b:x.b,lv:null}]}
 if(z.now==='y'&&z.since){const T=z.st[z.st.length-1].b,S0=z.st[0].a,a=z.since<S0?S0:z.since;if(a<=T)qzCarve(a,T,{lv:8,now:true})}}
function qzCalc(o){const z=ST.qz;o=o||{};const pk=(k,d)=>o[k]!=null?o[k]:(z[k]==null?d:z[k]),jm=z.g==='f'?0:[1,0.5,0][pk('jum',2)],wf=[1,0.5,0][pk('witr',0)],rf=[0,0.5,1][pk('ram',2)],RM=1-(30/354.37)*(1-rf);
 const due=z.st.filter(x=>x.lv!=='nd'),QD=due.reduce((a,x)=>a+dDiff(x.a,x.b)+1,0),months=Math.round(QD/30.4375);
 let out=0;if(z.g==='f')out=Math.min(QD,Math.max(0,z.sis.h*Math.max(0,months-z.sis.np)+z.sis.b*z.sis.nf));
 const f=QD?1-out/QD:1,m=[0,0,0,0,0,0];
 due.forEach(x=>{const w=qW(x);if(!w)return;const dd=(dDiff(x.a,x.b)+1)*f;
  for(let k=0;k<5;k++){const pf=w[k]/7;m[k]+=dd*RM*(k===1&&jm?(6/7)*(1-pf)+(1/7)*(1-Math.max(pf,jm)):1-pf)}
  m[5]+=dd*(x.lv==='x'&&w[5]!=null?(1-w[5]/7)*RM:1-(1-(1-w[4]/7)*RM)*wf)});
 const made=Math.max(0,z.made||0),owe={};KS.forEach((k,i)=>{owe[k]=Math.max(0,Math.ceil(m[i]-1e-9)-made)});
 if(z.ovr&&!o.raw)KS.forEach(k=>{if(z.ovr[k]!=null)owe[k]=z.ovr[k]});
 return{QD,out,owe,m,total:KS.reduce((a,k)=>a+owe[k],0)}}
function qzSum(o){return qzCalc(Object.assign({raw:1},o)).m.reduce((a,b)=>a+b,0)}
function qBar(ps,V){const rgb=[1,3,5].map(i=>parseInt(V.c.slice(i,i+2),16)).join(', ');
 return'<div role="img" aria-label="Your years" style="margin: 0px 16px"><div style="display: flex; gap: 3px">'+ps.map(x=>'<span style="flex: '+(dDiff(x.a,x.b)+1)+' 1 0px; min-width: 5px; height: 12px; border-radius: 6px; background: '+(x.lv==null?'#E6E7EC':x.lv==='nd'?'#EDEEF2':'rgba('+rgb+', '+(0.1+0.6*qMF(x)).toFixed(2)+')')+'"></span>').join('')
  +'</div><div style="margin-top: 5px; display: flex; justify-content: space-between; font-size: 11px; line-height: 14px; color: '+V.ink3+'"><span>'+fM(ps[0].a)+'</span><span>'+fM(ps[ps.length-1].b)+'</span></div></div>'}
function qCard(x,i,V,T){const d=dDiff(x.a,x.b)+1,set=x.lv!=null,rate=set?qRate(x):'',bb='<b style="font-weight: 600; color: #0A0A0A">';
 const note=!set?'':x.lv==='nd'?'No prayer was due. Nothing is counted.':rate?'We count '+bb+rate+'</b> · about '+bb+nf(Math.ceil(d*qPerWk(x)/7))+'</b> prayers':'Nothing to count here.';
 return tk(V.card,{I:i,RANGE:qRange(x,T),DUR:qSpan(x.a,x.b)+(x.u?' · added by you':''),PILL:set?tk(V.pill[1],{P:qLabel(x)}):V.pill[0],NOTE:set?tk(V.note,{N:note}):''})}
function qWeekly(pace,boost){const n=pace+1;return boost?5*6*n+2*Math.max(18,6*n):7*6*n}
function worth(total){const m=Math.round(total/6/30.4375);return Math.floor(m/12)+' yr'+(m%12?' '+(m%12)+' mo':'')}
function qzBody(id){const Q=FX.qz[fxV],z=ST.qz,sis=z&&z.g==='f',of=sis?4:3,tp=(t,i,x)=>tk(t,Object.assign({STEP:i+' of '+of,SEGS:Q.segs[i+'_'+of]},x||{}));
 if(id==='qz1'){const st=qzStart();return tp(Q.v1.top,1,{DOB:z.dob?fD(z.dob):'Pick your date'})+Q.v1.seg[sis?1:0]+Q.v1.lab2+'<div style="margin: 0px 16px; display: flex; flex-direction: column; gap: 6px">'+Q.v1.opts.map((o,i)=>o[z.mode===i?1:0]).join('')+'</div>'
  +(z.mode===0?tk(Q.v1.age,{AGE:z.age}):z.mode===2?tk(Q.v1.conv,{CONV:z.conv?fD(z.conv):'Pick the date'}):'')+tk(Q.v1.strip,{START:st?fD(st):'once the date is in'})}
 if(id==='qz2'){qzSync();const V=Q.v2,T=qzT(),ni=z.now==='y'?1:z.now==='n'?2:0;let h=tp(V.top,2)+V.now[ni];
  if(z.now==='y'){h+=V.slab+'<div style="margin: 0px 16px; display: flex; gap: 6px">'+V.q.map((c,i)=>tk(c[z.sq===i?1:0],{Q:i})).join('')+'</div>'+tk(V.sdate,{SINCE:z.since&&z.sq==='d'?fD(z.since):'<span style="color: #5C5C66; font-weight: 400">Or pick the exact date</span>'});if(z.since)h+=tk(V.ok,{D:fD(z.since)})}
  if(!z.now)return h+tk(V.hint,{H:'Answer this first. Your years come next.'});
  if(z.now==='y'&&!z.since)return h+tk(V.hint,{H:'Pick how long. Your earlier years come next.'});
  const ps=z.st.filter(x=>!x.now);if(!ps.length)return h+tk(V.hint,{H:'That covers all your years. Nothing to count before it.'});
  h+=tk(V.lab,{T:z.now==='y'?'Before that':'Your years so far',R:qSpan(ps[0].a,ps[ps.length-1].b)})+qBar(ps,V)
   +'<div style="margin: 10px 16px 0px; display: flex; flex-direction: column; gap: 8px">'+z.st.map((x,i)=>x.now?'':qCard(x,i,V,T)).join('')+'</div>'+V.add+V.addnote;
  if(ps.every(x=>x.lv!=null))h+=tk(V.sofar,{N:nf(qzCalc({raw:1}).total)});
  return h}
 if(id==='qz3'){const V=Q.v3,c=qzCalc({raw:1}),base=qzSum(),df=o=>{const v=Math.round(qzSum(o)-base);return v>0?'−'+nf(v):''},E={jum:z.jum==null?'':df({jum:2}),witr:z.witr==null?'':'+'+nf(Math.ceil(c.m[5]-1e-9)),ram:z.ram==null?'':df({ram:2})};
  let h=tp(V.top,3);['jum','witr','ram'].forEach(k=>{if(k==='jum'&&sis)return;const C=V.cards[k];h+=tk(C.open,{E:E[k]?tk(V.eff,{V:E[k]}):''})+C.opts.map((o,i)=>o[z[k]===i?1:0]).join('')+C.close});
  return h+V.open+tk(V.made,{V:z.made||''})+tk(V.trav,{V:z.trav||''})+V.nd+V.close+tk(V.sofar,{N:nf(c.total)+' prayers'})}
 if(id==='qzs'){const c=qzCalc();return tp(Q.vs.top,4)+tk(Q.vs.body,{H:z.sis.h,NP:z.sis.np,B:z.sis.b,NF:z.sis.nf})+tk(Q.vs.strip,{OUT:nf(c.out)+' days'})}
 if(id==='qz4'){const c=qzCalc(),r=qzCalc({raw:1}),R=Q.v4.rline,base=qzSum(),J=Math.max(0,Math.round(qzSum({jum:2})-base)),RA=Math.max(0,Math.round(qzSum({ram:2})-base)),W=Math.ceil(r.m[5]-1e-9),tb=r.m.reduce((a,v)=>a+Math.ceil(v-1e-9),0),M=tb-r.total;
  let ln=tk(R[0],{T:'From your years',V:nf(tb-W+J+RA)});
  if(W)ln+=tk(R[1],{T:'Witr',V:nf(W)});if(J)ln+=tk(R[2],{T:'Jumu’ah you went to',V:nf(J)});if(RA)ln+=tk(R[2],{T:'Ramadans you prayed',V:nf(RA)});if(M)ln+=tk(R[2],{T:'Already made up',V:nf(M)});
  if(c.out)ln+=tk(R[0],{T:'Haidh and nifas, left out first',V:nf(c.out)+' days'});
  if(z.trav)ln+=tk(R[0],{T:'On journeys, as 2 rak’ah',V:nf(z.trav)+' days'});
  if(z.ovr)ln+=tk(R[0],{T:'Numbers edited by hand',V:'Yes'});
  return tk(Q.v4.top,{W:worth(c.total),TOTAL:nf(c.total)})+'<div style="margin: 12px 16px 0px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px">'+KS.map(k=>tk(Q.v4.tile[k],{V:nf(c.owe[k])})).join('')+'</div>'+Q.v4.ropen+ln+Q.v4.rclose+tk(Q.v4.hand,{T:z.ovr?'Edit by hand again':'Edit the numbers by hand'})}
 if(id==='qz5'){const c=qzCalc();return tk(Q.v5.top,{LEFT:nf(c.total),FIN:c.total?fM(dayAdd(realToday(),Math.ceil(c.total/qWeekly(z.pace,z.boost)*7))):'Today'})+Q.v5.seg[z.pace]+Q.v5.boost[z.boost?1:0]+Q.v5.tog[z.tog2?1:0]+Q.v5.rules}
 return Q.vn.top}
function qzDates(el){const z=ST.qz;qa('[data-date]',el).forEach(d=>{const k=d.dataset.date,i=document.createElement('input');i.type='date';i.dataset.di=k;i.value=z[k]||'';i.max=realToday();if(k==='since'&&qzStart())i.min=qzStart();
  i.setAttribute('aria-label',k==='dob'?'Date of birth':'Date');i.setAttribute('style','position: absolute; left: 0px; top: 0px; width: 100%; height: 100%; margin: 0px; padding: 0px; border: none; opacity: 0; font-size: 16px; -webkit-appearance: none; appearance: none');d.appendChild(i)})}
/* the sheet: how much did you pray in this time */
function qlvLim(){const nw=ST.qz.st.find(x=>x.now);return nw?dayAdd(nw.a,-1):qzT()}
function qlvW(){const s=QS;let v=0;if(typeof s.lv==='number')v=Math.round(QLV[s.lv][2]/5);return[v,v,v,v,v,v]}
function qlvOpen(mode,i,pre){const z=ST.qz,x=i!=null?z.st[i]:null;QS={mode,i,a:x?x.a:'',b:x?x.b:'',lv:x?x.lv:(pre||null),tab:x&&x.lv==='x'?1:0,w:x&&x.w?x.w.slice():null};openSheet(qlvHTML(),'qlv');qlvDates()}
function qlvHTML(){const H=FX.qz[fxV].sh,s=QS,T=qzT(),form=s.mode!=='pick';
 let h=H.open+tk(H.head,{WHEN:s.mode==='add'?'A different time':qRange({a:s.a,b:s.b},T),TITLE:'How much did you <i style="font-style: italic">pray then?</i>',SUB:s.mode==='add'?'Pick the months, then what was true.':'Rough is fine. Not sure? Pick the lower one.'});
 if(form)h+=tk(H.dates,{FROM:s.a?fM(s.a):'Pick month',TO:s.b?fM(s.b):'Pick month'});
 h+=H.seg[s.tab];
 if(s.tab===0){h+=H.gopen+QLV.map((L,i)=>tk(H.tile[s.lv===i?1:0],{LV:i,SPAN:i===8?'grid-column: 1 / -1; ':'',T:L[0],S:L[1]})).join('')+H.gclose;
  if(form)h+=H.other+tk(H.tile[s.lv==='nd'?1:0],{LV:'nd',SPAN:'width: 100%; ',T:'No prayer was due',S:'Not conscious for more than a day and a night'})}
 else{const w=s.w||qlvW();h+=H.pcap+'<div>'+KS.map((k,i)=>tk(H.prow[k],{V:w[i]})).join('')+'</div>'}
 if(s.mode==='edit')h+=H.rm;
 if(form||s.tab===1)h+=tk(H.save,{CTA:s.mode==='add'?'Add this time':'Save'});
 return h+H.close}
function qlvDates(){const S0=qzStart(),lim=qlvLim();qa('[data-mon]',shEl).forEach(d=>{const k=d.dataset.mon,i=document.createElement('input'),v=k==='from'?QS.a:QS.b;i.type='month';i.dataset.mi=k;i.value=v?v.slice(0,7):'';i.min=S0.slice(0,7);i.max=lim.slice(0,7);
  i.setAttribute('aria-label',k==='from'?'From month':'To month');i.setAttribute('style','position: absolute; left: 0px; top: 0px; width: 100%; height: 100%; margin: 0px; padding: 0px; border: none; opacity: 0; font-size: 16px; -webkit-appearance: none; appearance: none');d.appendChild(i)})}
function qlvPaint(){const y=shEl.scrollTop;shEl.innerHTML=qlvHTML();shEl.scrollTop=y;qlvDates()}
function qlvMonth(t){const v=t.value,S0=qzStart(),lim=qlvLim(),fr=t.dataset.mi==='from';
 if(!/^\d{4}-\d{2}/.test(v)){if(fr)QS.a='';else QS.b=''}
 else{const p=v.split('-').map(Number),d=fr?ymd(p[0],p[1],1):ymd(p[0],p[1],new Date(Date.UTC(p[0],p[1],0)).getUTCDate()),c=d<S0?S0:d>lim?lim:d;if(fr)QS.a=c;else QS.b=c}
 qlvPaint()}
function qlvDone(){ST.qz.ovr=null;stSave();closeSheet();QS=null;const top=flowsEl.lastElementChild;if(top&&/^qz[23]$/.test(top.dataset.id))qzPaint(top,top.dataset.id)}
function qlvApply(){const s=QS,z=ST.qz,props={lv:s.lv};if(s.lv==='x')props.w=s.w.slice();
 if(s.mode==='pick'){const x=z.st[s.i];x.lv=s.lv;if(s.lv==='x')x.w=s.w.slice();else delete x.w}
 else{if(s.mode==='edit')qzRemove(s.i);props.u=true;qzCarve(s.a,s.b,props)}
 buzz(12);qlvDone()}
function qlvTap(b){const s=QS,lab=(b.getAttribute('aria-label')||b.textContent).replace(/\s+/g,' ').trim();if(!s)return closeSheet();
 if(lab==='Cancel'){QS=null;return closeSheet()}
 if(b.dataset.lv!=null){s.lv=b.dataset.lv==='nd'?'nd':+b.dataset.lv;buzz(6);if(s.mode==='pick')return qlvApply();return qlvPaint()}
 if(b.dataset.rm){qzRemove(s.i);return qlvDone()}
 if(b.dataset.save){if(s.mode!=='pick'){if(!s.a||!s.b)return toast('Pick both months');if(s.b<s.a)return toast('The end is before the start')}if(s.lv==null)return toast('Choose what was true');return qlvApply()}
 const pw=b.closest('[data-pw]');if(pw&&(lab==='Less'||lab==='More')){const i=+pw.dataset.pw;s.w[i]=Math.max(0,Math.min(7,s.w[i]+(lab==='More'?1:-1)));buzz(6);return qlvPaint()}
 if(b.hasAttribute('aria-pressed')){const i=[...b.parentElement.children].indexOf(b);if(i===s.tab)return;s.tab=i;if(i===1){s.w=s.w||qlvW();s.lv='x'}else if(s.lv==='x')s.lv=null;buzz(6);return qlvPaint()}}
function qzPaint(el,id){const sc=q('.sc',el),y=sc.scrollTop;q('.pad',el).innerHTML=qzBody(id);sc.scrollTop=y;qzDates(el)}
function qzHome(o){const p=ST.qaza,made={};KS.forEach(k=>{made[k]=p&&p.made?p.made[k]||0:0});ST.qaza=Object.assign({made,on:p?p.on:realToday(),sets:p?p.sets:{},pace:0,boost:false},o);stSave();allDirty();flowsEl.innerHTML='';
 const box=tabBox(fxTab),old=q('.scr[data-id="qstart"]',box),cur=q('.scr[data-id="qaza"]',box);if(old){const nw=mkScr('qaza');nw.classList.add('xf');box.replaceChild(nw,old)}else if(cur&&!ST.sample)q('.pad',cur).innerHTML=fill(FX.scr[fxV].qaza.h+qhomeBody(),'qaza');
 toast(p?'Your count is updated':'Your Qaza is set up',null,true);buzz(16)}
function qStartGo(el){const sc=el.closest('.scr'),i=qa('button[aria-pressed]',sc).findIndex(x=>x.getAttribute('aria-pressed')==='true');
 if(i===1)pushFlow('qzn');else if(i===2)qzHome({owe:{fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0,witr:0}});else{if(!ST.qz||ST.qz.ver!==2)qzInit();pushFlow('qz1')}}
function qzTap(t,sc,sid){const z=ST.qz,re=()=>{z.ovr=null;stSave();qzPaint(sc,sid);buzz(6)};
 if(sid==='qz2'){const card=t.closest('[data-pi]');if(card){const i=+card.dataset.pi;buzz(6);qlvOpen(z.st[i].u?'edit':'pick',i);return true}}
 const b=t.closest('button,a,[role=switch]');if(!b)return t.tagName!=='INPUT';
 if(b.closest('header'))return false;
 const lab=(b.getAttribute('aria-label')||b.textContent).replace(/\s+/g,' ').trim(),cta=!!b.closest('.scr > div:not(.sc)');
 if(sid==='qz1'){
  if(cta){if(!z.dob)toast('Add your date of birth');else if(!qzStart())toast('Pick the date');else if(qzStart()>=qzT())toast('That date is still ahead');else pushFlow('qz2');return true}
  if(lab==='Brother'||lab==='Sister'){z.g=lab==='Sister'?'f':'m';re()}
  else if(lab==='Less'||lab==='More'){z.age=Math.max(9,Math.min(15,z.age+(lab==='More'?1:-1)));re()}
  else if(lab.indexOf('I remember')===0){z.mode=0;re()}else if(lab.indexOf('Not sure')===0){z.mode=1;re()}else if(lab.indexOf('I accepted')===0){z.mode=2;re()}
  return true}
 if(sid==='qz2'){
  if(cta){if(!z.now)toast('Answer the first question');else if(z.now==='y'&&!z.since)toast('Pick how long');else if(z.st.some(x=>!x.now&&x.lv==null))toast('Choose for each time');else pushFlow('qz3');return true}
  if(b.dataset.q!=null){z.sq=+b.dataset.q;z.since=monAdd(realToday(),-[1,3,6,12,24][z.sq]);qzNow();re();return true}
  if(lab==='Yes'||lab==='Not yet'){z.now=lab==='Yes'?'y':'n';if(z.now==='n'){z.since='';z.sq=null}qzNow();re();return true}
  if(b.getAttribute('href')==='#addp'){buzz(6);qlvOpen('add');return true}
  return true}
 if(sid==='qz3'){
  if(cta){const need=['jum','witr','ram'].find(k=>!(k==='jum'&&z.g==='f')&&z[k]==null);if(need)toast({jum:'Answer the Jumu’ah question',witr:'Answer the Witr question',ram:'Answer the Ramadan question'}[need]);else pushFlow(z.g==='f'?'qzs':'qz4');return true}
  const qq=b.closest('[data-qq]');if(qq&&b.hasAttribute('aria-pressed')){z[qq.dataset.qq]=[...b.parentElement.children].indexOf(b);re();return true}
  if(b.dataset.nd){buzz(6);qlvOpen('add',null,'nd');return true}
  return true}
 if(sid==='qzs'){
  if(cta){pushFlow('qz4');return true}
  if(lab==='Less'||lab==='More'){const i=qa('button[aria-label="'+lab+'"]',sc).indexOf(b),key=['h','np','b','nf'][i],lim={h:[3,10],np:[0,600],b:[0,15],nf:[0,40]}[key];z.sis[key]=Math.max(lim[0],Math.min(lim[1],z.sis[key]+(lab==='More'?1:-1)));re()}
  return true}
 if(sid==='qz4'){if(cta)pushFlow('qz5');else if(lab==='Change')popFlow();else if(b.getAttribute('href')==='#hand')pushFlow('qzn');return true}
 if(sid==='qz5'){
  if(cta){const c=qzCalc();qzHome({owe:c.owe,start:qzStart(),end:qzT(),st:z.st.map(x=>({a:x.a,b:x.b,mf:qMF(x)})),pace:z.pace,boost:z.boost});return true}
  const i=['One qaza','Two','Three'].indexOf(lab);if(i>=0){z.pace=i;stSave();qzPaint(sc,sid);buzz(6);return true}
  if(b.getAttribute('role')==='switch'){if(qa('[role=switch]',sc).indexOf(b)===0)z.boost=!z.boost;else z.tog2=!z.tog2;stSave();qzPaint(sc,sid);buzz(6)}
  return true}
 if(sid==='qzn'){if(cta){const owe={};qa('input[data-qn]',sc).forEach(i=>{owe[i.dataset.qn]=Math.max(0,Math.round(+i.value||0))});const r4=q('.scr[data-id="qz4"]',flowsEl);if(r4&&z){z.ovr=owe;stSave();popFlow();qzPaint(r4,'qz4');toast('Numbers saved',null,true)}else qzHome({owe})}return true}
 return false}
function qLeft(){const Qz=ST.qaza;return Qz?KS.reduce((a,k)=>a+Math.max(0,Qz.owe[k]-Qz.made[k]),0):0}
function qAllowed(n){const t=n.t,h=n.hh>=24?n.hh-24:n.hh;if(h>=t.sunrise&&h<t.sunrise+20/60)return'rise';if(h>=t.dhuhr-10/60&&h<t.dhuhr)return'zawal';if(h>=t.sunset-20/60&&h<t.sunset)return'set';return''}
function qRecent(){if(ST.sample||!ST.joined)return 0;const n=fxNow();let c=0,d=ST.joined;while(d<=ST.day){const r=recOf(d);ORDER.forEach(k=>{if(r[k]||inPause(d))return;if(d===ST.joined&&n.W[k][1]<=ST.joinH)return;if(d<ST.day||n.W[k][1]<=n.hh)c++});d=dayAdd(d,1)}return c}
function qYears(Qz,cl,each){const H=FX.qz[fxV].home,y0=+Qz.start.slice(0,4),y1=+Qz.end.slice(0,4),rgb=[1,3,5].map(i=>parseInt(H.c.slice(i,i+2),16)).join(', '),AL=[0.42,0.33,0.24,0.14,0.06],n=y1-y0+1,step=n>20?5:n>10?4:n>5?2:1,cy=+cl.slice(0,4);let cells='',labs='';
 for(let y=y0;y<=y1;y++){const mid=y+'-07-01',x=Qz.st.find(v=>v.a<=mid&&v.b>=mid)||(y===y0?Qz.st[0]:Qz.st[Qz.st.length-1]);let fp=0;if(each){if(y<cy)fp=100;else if(y===cy)fp=Math.max(4,Math.round(dDiff(y+'-01-01',cl)/365*100))}
  cells+='<span style="flex: 1; height: 24px; border-radius: 7px; background: rgba('+rgb+', '+(x.mf!=null?(0.06+0.36*x.mf).toFixed(2):AL[x.lv==null?0:x.lv])+'); overflow: hidden; display: flex">'+(fp?'<span style="width: '+fp+'%; background: '+H.t+'"></span>':'')+'</span>';
  labs+='<span style="flex: 1; font-size: 11px; line-height: 14px; color: '+H.ink3+'; text-align: center; white-space: nowrap">'+((y===y0||y===y1||((y-y0)%step===0&&y1-y>=step))?'’'+String(y).slice(2):'')+'</span>'}
 return'<div role="img" aria-label="Your years" style="margin: 0px 16px"><div style="display: flex; gap: 3px">'+cells+'</div><div style="margin-top: 5px; display: flex; gap: 3px">'+labs+'</div></div>'}
function qhomeBody(){const H=FX.qz[fxV].home,Z=FX.st[fxV],Qz=ST.qaza,n=fxNow(),day=realToday(),set=Qz.sets[day]||{},left=qLeft(),made=KS.reduce((a,k)=>a+Qz.made[k],0),no=qAllowed(n),dn=KS.filter(k=>set[k]).length;
 const fin=left?fM(dayAdd(day,Math.ceil(left/qWeekly(Qz.pace||0,Qz.boost)*7))):'',nowK=no?null:KS.find(k=>!set[k]&&Qz.owe[k]-Qz.made[k]>0);
 let h=tk(H.hero,{MADE:nf(made),LEFT:nf(left),PK:left?'On pace':'Nothing owed',PACE:left?'finish '+fin+', InshaAllah':'Alhamdulillah'});
 h+=tk(H.lab,{STATUS:tk(no?H.no:H.ok,{N:dn})})+'<div style="margin: 0px 16px; display: flex; gap: 5px">'+KS.map(k=>H.chip[k][set[k]?'done':k===nowK?'now':no?'dim':'']).join('')+'</div>';
 h+=tk(H.hint,{HINT:no?{rise:'The sun is rising.',zawal:'The sun is at its highest.',set:'The sun is setting. Today’s own Asr is still allowed.'}[no]:'Tap a prayer once you have prayed it. Tap again to undo.'});
 h+=tk(H.card,{CARD:no?'Not now. '+Z.hlb+'Opens again in a few minutes.</b>':nowK?'Intend: '+Z.hlb+'the first '+KSN[nowK]+' I still owe.</b>':left?'Today’s set is done. '+Z.hlb+'Alhamdulillah.</b>':'Nothing left to make up. '+Z.hlb+'Alhamdulillah.</b>'});
 if(Qz.start&&Qz.st&&Qz.st.length){const each=Math.floor(made/6),cl=dayAdd(Qz.start,each);h+=tk(H.ylab,{CL:each?'Cleared to '+fM(cl):'From '+fM(Qz.start)})+qYears(Qz,cl,each)}
 const rc=qRecent();return h+tk(H.recent,{R:rc?rc+' recent to make up':'nothing recent'})+H.recount}
function qhomeTap(t,sc){const b=t.closest('[data-qk]');if(!b){const a=t.closest('a');if(a&&a.getAttribute('href')==='#recount'){if(!ST.qz||ST.qz.ver!==2)qzInit();buzz(6);pushFlow('qz1');return true}if(a&&a.textContent.indexOf('This month')>=0){pushPage('history');return true}return false}
 const Qz=ST.qaza,k=b.dataset.qk,day=realToday(),set=Qz.sets[day]||(Qz.sets[day]={});
 if(set[k]){delete set[k];Qz.made[k]=Math.max(0,Qz.made[k]-1);buzz(6)}else{if(qAllowed(fxNow())){toast('Not an allowed time');return true}if(Qz.owe[k]-Qz.made[k]<=0){toast('No '+KSN[k]+' left to make up');return true}set[k]=1;Qz.made[k]++;buzz(14)}
 stSave();allDirty();const s2=q('.sc',sc),y=s2.scrollTop;q('.pad',sc).innerHTML=fill(FX.scr[fxV].qaza.h+qhomeBody(),'qaza');s2.scrollTop=y;return true}
function onChange(e){const t=e.target;if(!t||!t.dataset)return;if(t.dataset.mi&&QS)return qlvMonth(t);const sc=t.closest('.scr');if(!sc)return;
 if(t.dataset.ti&&ST.mdraft){ST.mdraft.times[t.dataset.ti]=t.value;stSave();meditPaint(sc);return}
 if(t.dataset.di&&ST.qz){const z=ST.qz,k=t.dataset.di;z[k]=t.value;if(k==='since'){z.sq=t.value?'d':null;qzNow()}z.ovr=null;stSave();qzPaint(sc,sc.dataset.id);return}
 if(t.dataset.qi&&ST.qz){ST.qz[t.dataset.qi]=Math.max(0,Math.min(99999,Math.round(+t.value||0)));ST.qz.ovr=null;stSave();qzPaint(sc,sc.dataset.id)}}

/* ---------- start ---------- */
function fxFit(){if(!fr)return;const w=fxHost.clientWidth,h=fxHost.clientHeight;if(!w||!h)return;const z=w/390;fr.style.setProperty('--z',z);if(window.CSS&&CSS.supports&&CSS.supports('zoom','1')){fr.style.zoom=z}else{fr.style.transformOrigin='0 0';fr.style.transform='scale('+z+')'}fr.style.height=(h/z)+'px';fr.style.setProperty('--top',window.matchMedia('(min-width:500px)').matches?'30px':'12px')}
function fxBuild(){fxV=S.gender==='f'?'r':'b';tdy=null;TS=null;fxTab=null;dirty={};SH.kind=null;
 fxRoot.innerHTML='<link rel="stylesheet" href="css/app.css?v=2.0.0-1"><style>'+FX.css+'</style><div class="fr"><div id="tabs"></div><div class="fade"></div><div class="navw">'+FX.nav[fxV].html+'</div><div id="flows"></div><div class="bg"></div><div class="sh"></div><div id="toast"></div></div>';
 fr=q('.fr');const css=q('link',fxRoot);if(css)css.addEventListener('load',fxFit);tabsEl=q('#tabs');flowsEl=q('#flows');bgEl=q('.bg');shEl=q('.sh');toastEl=q('#toast');navEl=q('.navw');
 const pill=document.createElement('i');pill.className='pill';q('nav>span',navEl).prepend(pill);
 fr.addEventListener('click',onTap);fr.addEventListener('change',onChange);fr.addEventListener('input',onInput);fr.addEventListener('touchstart',()=>{},{passive:true});
 let dy0=null,dy=0;shEl.addEventListener('touchstart',e=>{dy0=shEl.scrollTop<=0?e.touches[0].clientY:null;dy=0},{passive:true});
 shEl.addEventListener('touchmove',e=>{if(dy0===null)return;dy=e.touches[0].clientY-dy0;if(dy>6){shEl.classList.add('drag');shEl.style.transform='translateY('+dy+'px)'}},{passive:true});
 shEl.addEventListener('touchend',()=>{if(dy0===null)return;shEl.classList.remove('drag');if(dy>110)dismissSheet();else shEl.style.transform='';dy0=null;dy=0})}
function fxStart(now){if(ST.v!==2){delete ST.prayed;delete ST.streak;delete ST.inc;ST.days={};ST.joined=null;ST.day=null;ST.sample=false;ST.sim=null;ST.v=2}
 ST.days=ST.days||{};ST.custom=ST.custom||[];ST.dh=ST.dh||{};ST.open=ST.open||{count:0,stop:100};ST.tas=ST.tas||{step:0,count:0};ST.tas.busy=false;HIST={ym:null,day:null};
 fxBuild();fxOn=true;fxHost.classList.toggle('now',!!now);fxHost.classList.add('on');fxFit();switchTab('today',true)}
function fxEnter(){const o=stLoad()||{};ST=Object.assign(o,{ob:true,name:(S.name||'').trim()||o.name||'',gender:S.gender||o.gender||'m',country:S.country,city:S.city,gps:S.gps,fiqh:S.fiqh,lang:S.lang});
 if(S.acc&&S.acc.mode==='email'&&S.acc.dest)ST.mail=S.acc.dest;S.gender=ST.gender;S.name=ST.name;stSave();fxStart(false)}
function fxLaunch(then){const sp=$('#splash');if(!sp)return;sp.classList.remove('off','gone');sp.classList.add('top','fast');sp.style.display='none';void sp.offsetWidth;sp.style.display='';
 setTimeout(()=>{if(then)then()},1450);setTimeout(()=>sp.classList.add('gone'),1550);setTimeout(()=>{sp.classList.add('off');sp.classList.remove('top','fast','gone')},2300)}
function fxBoot(){const o=stLoad();if(!o||!o.ob)return false;ST=o;S.name=o.name||'';S.gender=o.gender||'m';
 if(C[o.country]){S.country=o.country;S.city=o.city||0;S.gps=o.gps||null;S.fiqh=(typeof FREADY!=='undefined'&&FREADY[o.fiqh])?o.fiqh:'hanafi'}S.lang=o.lang||0;fxStart(true);return true}
window.addEventListener('resize',fxFit);setInterval(()=>{if(!fxOn||SH.kind)return;if(fxTab==='today')tickToday();else if(fxTab==='masjid')paintMasjid()},5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&fxOn)tickToday()});
