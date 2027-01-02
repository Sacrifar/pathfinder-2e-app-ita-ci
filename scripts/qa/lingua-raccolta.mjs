// Raccolta nel DOM delle stringhe da dare a `lingua-regole.mjs`: testo visibile e attributi (title, aria-label, placeholder, alt,
// option, value dei pulsanti), con un selettore leggibile. Usata da `lingua.mjs` e `lingua-layout.mjs`.
export function raccogli(page, radice) {
  return page.evaluate((radice) => {
    const SALTA = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'TEMPLATE', 'HEAD', 'TITLE', 'META', 'LINK']);
    const roots = radice ? [...document.querySelectorAll(radice)].slice(-1) : [document.body];
    const voci = [];
    const visibile = (el) => {
      if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkVisibilityCSS: true })) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const sel = (el) => {
      const parts = [];
      for (let e = el; e && e !== document.body && parts.length < 4; e = e.parentElement) {
        const cls = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
        parts.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls ? '.' + cls : ''));
        if (e.id) break;
      }
      return parts.join(' > ');
    };
    const aggiungi = (k, t, el) => { const s = t.replace(/\s+/g, ' ').trim(); if (s.length >= 2) voci.push({ k, t: s, s: sel(el) }); };
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let n = walker.currentNode;
      const els = [];
      while (n) { els.push(n); n = walker.nextNode(); }
      for (const node of els) {
        if (node.nodeType === Node.TEXT_NODE) {
          const el = node.parentElement;
          if (!el || SALTA.has(el.tagName) || el.closest('svg') || !visibile(el)) continue;
          // ContentBrowser affianca il nome inglese alla traduzione (browse.originalName).
          // Gli attributi dello span e gli altri nodi della riga restano sotto controllo.
          if (el.matches('.content-browser-row .content-browser-row-name > span[title="Nome originale"]')) continue;
          // Una "stringa" è una riga; le righe lunghe (descrizioni) si dividono in frasi, così ogni frase inglese si vede da sola.
          for (const riga of node.data.split('\n')) for (const frase of riga.split(/(?<=\p{L}{4,}[.!?;])\s+(?=\p{Lu})/u)) aggiungi('testo', frase, el);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node;
          if (SALTA.has(el.tagName) || !visibile(el)) continue;
          for (const a of ['title', 'aria-label', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v) aggiungi(a, v, el); }
          if (el.tagName === 'SELECT') for (const o of el.options) aggiungi('option', o.text, el);
          if (el.tagName === 'INPUT' && ['button', 'submit'].includes(el.type) && el.value) aggiungi('value', el.value, el);
        }
      }
    }
    return voci;
  }, radice || null);
}
