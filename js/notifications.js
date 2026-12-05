/* Falah · notifications module (placeholder for Phase 2).
   Phase 1 ships without reminders. The app already calls these hooks, so Phase 2 only has to
   fill them in (permission prompt, Push API / Notification Triggers, a server for web push on iOS).

   Contract:
     Falah.Notify.supported          -> boolean, can this browser show notifications at all
     Falah.Notify.enabled            -> boolean, user switched reminders on (always false in Phase 1)
     Falah.Notify.schedule(windows)  -> called with today's five prayer windows after every recompute
     Falah.Notify.cancelAll()        -> called on reset/import
*/
(function (F) {
  'use strict';
  F.Notify = {
    phase: 1,
    supported: typeof window !== 'undefined' && 'Notification' in window,
    enabled: false,
    schedule: function (windows) { /* Phase 2: azan + "ends in 20 min" reminders for each window */ },
    cancelAll: function () { /* Phase 2 */ }
  };
})(window.Falah = window.Falah || {});
