/* Falah prayer times. Uses the adhan library (js/vendor), not hand-written sun maths.
   Asr is always Hanafi (shadow factor 2). The method follows the country (HANDOFF 6.1).
   Returns hours in the city's own clock, e.g. 15.37 = 3:22 PM, so the screens can use them directly. */
'use strict';
window.Falah=window.Falah||{};
(function(F){
 const M={PK:'Karachi',IN:'Karachi',BD:'Karachi',SA:'UmmAlQura',EG:'Egyptian',MY:'Singapore',US:'NorthAmerica',TR:'Turkey',GB:'MuslimWorldLeague',MA:'MuslimWorldLeague',IR:'Tehran'};
 const cache={};
 function params(o){
  const name=M[o.code];let p;
  if(name&&adhan.CalculationMethod[name])p=adhan.CalculationMethod[name]();
  else{p=adhan.CalculationMethod.Other();p.fajrAngle=o.fajr;if(o.ishaMin)p.ishaInterval=o.ishaMin;else p.ishaAngle=o.isha;if(o.maghrib)p.maghribAngle=o.maghrib}
  p.madhab=adhan.Madhab.Hanafi;
  return p}
 /* lat, lng, tz = the city's UTC offset in hours, dt = {y,m,d} in the city's clock, o = method(...) */
 F.times=function(lat,lng,tz,dt,o){
  const key=[lat,lng,tz,dt.y,dt.m,dt.d,o.code].join('|');if(cache[key])return Object.assign({},cache[key]);
  const c=new adhan.Coordinates(lat,lng),p=params(o);
  try{p.highLatitudeRule=adhan.HighLatitudeRule.recommended(c)}catch(e){}
  const pt=new adhan.PrayerTimes(c,new Date(dt.y,dt.m-1,dt.d),p),base=Date.UTC(dt.y,dt.m-1,dt.d);
  const h=d=>(d.getTime()-base)/36e5+tz;
  const R={fajr:h(pt.fajr),sunrise:h(pt.sunrise),dhuhr:h(pt.dhuhr),asr:h(pt.asr),sunset:h(pt.sunset||pt.maghrib),maghrib:h(pt.maghrib),isha:h(pt.isha)};
  cache[key]=R;return Object.assign({},R)};
})(window.Falah);
