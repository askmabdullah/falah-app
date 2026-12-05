/* Falah data layer. Everything is kept on this device for now (localStorage), as one object
   with the shape in HANDOFF section 7. When a backend exists, only this file changes:
   load() and save() can sync the same object per signed-in user. */
window.Falah=window.Falah||{};
(function(F){
 const KEY='falah_v1';
 // Prototype-only fields that must never come back (sample mode, simulated clock).
 const DROP=['sample','sdays','sim'];
 function clean(o){if(!o||typeof o!=='object')return o;DROP.forEach(k=>{delete o[k]});return o}
 F.Store={
  key:KEY,
  load(){try{return clean(JSON.parse(localStorage.getItem(KEY)||'null'))}catch(e){return null}},
  save(o){try{localStorage.setItem(KEY,JSON.stringify(clean(o)))}catch(e){}},
  clear(){try{localStorage.removeItem(KEY)}catch(e){}}
 };
})(window.Falah);
