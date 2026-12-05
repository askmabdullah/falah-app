// Structural accessibility checks without axe. Runs inside the page, over the light DOM and over
// the open shadow root of #fx (the app screens).
export function auditInPage() {
  const out = [];
  let checked = 0;
  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  const esc = (s) => (window.CSS && CSS.escape ? CSS.escape(s) : s);
  const selector = (el) => {
    if (el.id) return el.tagName.toLowerCase() + '#' + esc(el.id);
    const root = el.getRootNode();
    const scope = root instanceof ShadowRoot ? '#fx >> ' : '';
    const cls = [...el.classList].filter((c) => !/^(on|sel|cur|open|hide|act|pressed)$/.test(c)).slice(0, 2).map((c) => '.' + esc(c)).join('');
    const extra = ['type', 'data-g', 'data-h', 'data-f', 'data-chip', 'data-id', 'data-t', 'data-k'].map((a) => (el.hasAttribute(a) ? `[${a}="${el.getAttribute(a)}"]` : '')).join('');
    return scope + el.tagName.toLowerCase() + cls + extra;
  };
  const textOf = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const nameOf = (el) => {
    const root = el.getRootNode();
    const byId = (id) => root.getElementById ? root.getElementById(id) : root.querySelector('#' + esc(id));
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb.split(/\s+/).map((id) => byId(id)).filter(Boolean).map(textOf).join(' ').trim();
      if (t) return t;
    }
    const al = (el.getAttribute('aria-label') || '').trim();
    if (al) return al;
    if (el.tagName === 'INPUT') {
      const t = el.type;
      if (t === 'submit' || t === 'button' || t === 'reset') return (el.value || '').trim();
      if (el.labels && el.labels.length) return [...el.labels].map(textOf).join(' ').trim();
      return (el.getAttribute('title') || '').trim();
    }
    const t = textOf(el);
    if (t) return t;
    const img = el.querySelector('img[alt], [role="img"][aria-label]');
    if (img) return (img.getAttribute('alt') || img.getAttribute('aria-label') || '').trim();
    return (el.getAttribute('title') || '').trim();
  };
  const scan = (root, label) => {
    const hasA11yHidden = (el) => !!el.closest('[aria-hidden="true"]');
    for (const el of root.querySelectorAll('button, a[href], a, input, select, textarea, [role="button"]')) {
      if (el.tagName === 'INPUT' && el.type === 'hidden') continue;
      if (!visible(el) || hasA11yHidden(el)) continue;
      checked++;
      if (!nameOf(el)) out.push({ rule: 'accessible-name', selector: selector(el), where: label });
    }
    for (const el of root.querySelectorAll('img')) {
      if (!visible(el)) continue;
      const ok = el.hasAttribute('alt') || ['presentation', 'none'].includes(el.getAttribute('role')) || el.getAttribute('aria-hidden') === 'true';
      if (!ok) out.push({ rule: 'img-alt', selector: selector(el), where: label });
    }
    const seen = new Map();
    for (const el of root.querySelectorAll('[id]')) seen.set(el.id, (seen.get(el.id) || 0) + 1);
    for (const [id, n] of seen) for (let i = 1; i < n; i++) out.push({ rule: 'duplicate-id', selector: '#' + id, where: label });
  };
  scan(document, 'light');
  const fx = document.getElementById('fx');
  if (fx && fx.shadowRoot) scan(fx.shadowRoot, 'fx');
  const h1 = [...document.querySelectorAll('h1')].filter(visible).length + (fx && fx.shadowRoot ? [...fx.shadowRoot.querySelectorAll('h1')].filter(visible).length : 0);
  const fields = [...document.querySelectorAll('input, textarea')].filter((e) => e.type !== 'hidden' && visible(e)).map((e) => ({
    selector: selector(e), type: e.type, autocomplete: e.getAttribute('autocomplete'), inputmode: e.getAttribute('inputmode'),
  }));
  return { checked, violations: out, visibleH1: h1, fields };
}
