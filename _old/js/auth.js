/* Falah · Auth.
   ─────────────────────────────────────────────────────────────────────────────
   DEMO MODE — THERE IS NO SERVER. Read this before wiring a real backend.

   Falah has no accounts yet. This module exists so the onboarding flow can be
   built, tested and shipped now, and a real backend can be dropped in later
   without touching js/onboard.js. Everything below runs on this phone only:

     requestCode(channel, dest)  makes up a random 6-digit code, keeps it in
                                 memory (and in the store so a reload mid-flow
                                 still works) and returns it so the UI can show
                                 it in a clearly marked "Demo" banner.
     verify(code)                compares against that code. 000000 is also
                                 accepted so a tester never gets stuck.
     session()                   the "signed in" record kept in localStorage.

   NOTHING IS SENT ANYWHERE. No fetch, no WhatsApp, no Telegram, no email.

   To make it real, replace ONLY the three functions marked [DEMO] with calls to
   your own endpoint, drop `demoCode` from the returned object, and the UI stops
   showing the banner by itself (it only shows when `code` is present).
   ───────────────────────────────────────────────────────────────────────────── */
(function (F) {
  'use strict';

  var RESEND_SECONDS = 30;
  var pending = null;   // { channel, dest, code, sentAt, tries }

  function store() { return F.Store.data; }
  function save() { F.Store.save(); }

  function sixDigits() {
    var n = '';
    try {
      var b = new Uint32Array(1);
      window.crypto.getRandomValues(b);
      n = String(b[0] % 1000000);
    } catch (e) { n = String(Math.floor(Math.random() * 1000000)); }
    while (n.length < 6) n = '0' + n;
    return n;
  }

  /* [DEMO] a real version posts to the server and returns { ok, sentAt } only. */
  function requestCode(channel, dest) {
    var code = sixDigits();
    pending = { channel: channel, dest: dest, code: code, sentAt: Date.now(), tries: 0 };
    var d = store();
    d.authPending = { channel: channel, dest: dest, code: code, sentAt: pending.sentAt };  // demo only: survives a reload
    save();
    return { ok: true, channel: channel, dest: dest, sentAt: pending.sentAt, demoCode: code };
  }

  /* [DEMO] a real version posts the code and trusts the server's answer. */
  function verify(code) {
    code = String(code || '').replace(/\D/g, '');
    var p = pending || store().authPending;
    if (!p) return { ok: false, reason: 'no-code' };
    p.tries = (p.tries || 0) + 1;
    if (code !== p.code && code !== '000000') return { ok: false, reason: 'wrong' };
    var d = store();
    d.auth = { channel: p.channel, dest: p.dest, verifiedAt: Date.now(), demo: true };
    d.authPending = null;
    pending = null;
    save();
    return { ok: true, session: d.auth };
  }

  /* [DEMO] a real version clears the server session too. */
  function signOut() { var d = store(); d.auth = null; d.authPending = null; pending = null; save(); }

  function current() { return pending || store().authPending || null; }
  function secondsLeft() {
    var p = current();
    if (!p) return 0;
    return Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - p.sentAt) / 1000));
  }

  F.Auth = {
    demo: true,
    RESEND_SECONDS: RESEND_SECONDS,
    requestCode: requestCode,
    verify: verify,
    signOut: signOut,
    session: function () { return store().auth || null; },
    pending: current,
    secondsLeft: secondsLeft,
    /* demo only: what the banner shows. Returns '' once a real backend is in. */
    demoCode: function () { var p = current(); return p ? p.code : ''; }
  };
})(window.Falah = window.Falah || {});
