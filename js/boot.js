/* Falah start-up: runs last. A returning user gets the short splash and lands on Today;
   a new user gets the full splash, then the welcome screen. */
'use strict';
try{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(ZONE[z])S.country=ZONE[z];if(ZCITY[z]&&S.country==='US')S.city=ZCITY[z]}catch(e){}
S.fiqh=fdef();
setScheme('you');applyText();ready=true;setAccent('fajr');window.addEventListener('resize',()=>{placeThumb();tokFit()});
function intro(){const sp=$('#splash');
 sp.classList.add('gone');go(0);ORDER.forEach((k,i)=>setTimeout(()=>app.style.setProperty('--tint',P[k].tint),260+i*210));setTimeout(()=>app.style.setProperty('--tint',accentOf('fajr').tint),1500);setTimeout(()=>sp.classList.add('off'),1400)}
if(fxBoot())fxLaunch();else setTimeout(intro,2300);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(placeThumb);
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
