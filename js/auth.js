/* Falah sign-in seam. Email or phone, a 6-digit code, no passwords.
   There is NO real sign-in backend yet. Until one is plugged in here:
   - on the production site (falah-app-eta.vercel.app) every code is refused, so a fake
     code screen can never ship;
   - on preview links and on this computer, any 6 digits are accepted so the flow can be tested.
   To go live: implement send() and verify() against the real service (e.g. Supabase Auth OTP). */
'use strict';
window.Falah=window.Falah||{};
(function(F){
 const PROD=['falah-app-eta.vercel.app'];
 const isProd=()=>PROD.indexOf(location.hostname)>=0;
 F.Auth={
  real:false,
  /* mode 'email'|'phone', dest = the address or full number */
  send(mode,dest){return Promise.resolve(true)},
  verify(mode,dest,code){
   if(!/^\d{6}$/.test(String(code)))return Promise.resolve(false);
   if(isProd())return Promise.resolve(false);
   return Promise.resolve(true)}
 };
})(window.Falah);
