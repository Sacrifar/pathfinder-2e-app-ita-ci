// Controlli assoluti di layout (K7), eseguiti DENTRO la pagina da layout.mjs: `page.evaluate(analizzaPagina, opzioni)`.
// La funzione è autosufficiente (viene serializzata): niente import né variabili esterne.
//
// Tipi di segnalazione (gravità: alta | media | bassa):
//   taglio              testo o contenuto che esce da un contenitore con overflow hidden/clip (visivamente tagliato)   alta
//   taglio-verticale    contenuto più alto del contenitore con overflow-y hidden/clip                                    media
//   testo-fuori-box     il testo esce dal bordo del suo elemento (overflow visibile: spezzato o sovrapposto al vicino)   media
//   ellissi             testo troncato con "…" (text-overflow o line-clamp); a volte voluto, da mettere in whitelist     bassa
//   sovrapposizione     due fratelli in flusso si sovrappongono per più di 15% dell'area del più piccolo (>= 16 px²)    media
//   bersaglio-piccolo   (solo touch) controllo interattivo con lato minore < 24 px                                      media
//   testo-piccolo       font-size < 11 px                                                                               bassa
//   contrasto           rapporto di contrasto testo/sfondo < 3 (alta) o < 4.5 (media; per il testo grande < 3 e basta)
// Il contrasto si calcola solo dove lo sfondo è un colore pieno (gradienti e immagini: ignorati).
export function analizzaPagina(opz) {
  const { scopeSel, touch, soglie } = opz;
  const SOGLIA_BERSAGLIO = soglie.bersaglio, SOGLIA_FONT = soglie.fontPx;
  const roots = scopeSel ? [...document.querySelectorAll(scopeSel)].slice(-1) : [document.body];
  const radice = roots[0] || document.body;
  const out = [];
  const push = (tipo, gravita, el, dettaglio, altro) => out.push({ tipo, gravita, sel: etichetta(el), testo: String(el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), dettaglio, ...altro });
  // Per chi pesa i tagli (lingua-layout.mjs): px nascosti in tutto, e se a schermo c'è solo un'icona (nessuna lettera o cifra)
  const misura = (el, nascosti) => ({ px: Math.round(nascosti), senzaTesto: !/[\p{L}\p{N}]/u.test(el.innerText || el.value || '') });

  // ---- utilità ----
  function classi(el) { return typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : []; }
  function etichetta(el) {
    const parte = (e) => e.tagName.toLowerCase() + classi(e).map(c => '.' + c).join('');
    let s = parte(el);
    if (!classi(el).length) { // elemento senza classi: aggiungi il primo antenato con classi
      for (let p = el.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) { if (classi(p).length) { s = parte(p) + ' > ' + s; break; } }
    }
    return s;
  }
  /** Un elemento col suo testo, per dire QUALE riga o pulsante esce e non solo da quale contenitore. Il `value` di <progress> è un numero. */
  const nominato = (el) => { const t = String(el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40); return etichetta(el) + (t ? ` «${t}»` : ''); };
  const visibile = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const testoProprio = (el) => { for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; };
  const rettTesto = (el) => {
    const r = document.createRange(); let l = Infinity, rt = -Infinity, t = Infinity, b = -Infinity, n = 0;
    for (const nodo of el.childNodes) {
      if (nodo.nodeType !== 3 || !nodo.nodeValue.trim()) continue;
      r.selectNodeContents(nodo);
      for (const q of r.getClientRects()) { if (q.width === 0 && q.height === 0) continue; l = Math.min(l, q.left); rt = Math.max(rt, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); n++; }
    }
    return n ? { l, r: rt, t, b } : null;
  };
  const tagIgnorati = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'SVG', 'PATH', 'USE', 'DEFS', 'G', 'CIRCLE', 'RECT', 'LINE', 'POLYGON', 'POLYLINE', 'TEXT', 'TSPAN']);
  const tutti = [...radice.querySelectorAll('*')].filter(el => !tagIgnorati.has(el.tagName.toUpperCase()) && !el.closest('svg') && !el.closest('[data-qa-ignora]'));
  const vis = new Map();
  const isVis = (el) => { if (!vis.has(el)) vis.set(el, visibile(el)); return vis.get(el); };

  // colore -> [r,g,b,a] con un canvas (risolve qualsiasi sintassi CSS: rgb, color-mix, oklch, …)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cacheCol = new Map();
  function rgba(css) {
    if (cacheCol.has(css)) return cacheCol.get(css);
    let v;
    try { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255]; } catch { v = null; }
    // il canvas premoltiplica: con alpha < 1 i canali sono arrotondati; per i colori pieni è esatto
    cacheCol.set(css, v); return v;
  }
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const sopra = (fg, bg) => { const a = fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]; };
  function sfondoEffettivo(el) { // null = non calcolabile (gradiente/immagine prima di un colore pieno)
    const strati = [];
    let opac = 1;
    for (let p = el; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.backgroundImage !== 'none') return null;
      const c = rgba(cs.backgroundColor);
      if (c && c[3] > 0) { strati.push(c); if (c[3] >= 0.99) break; } // l'opacità di chi fornisce lo sfondo sbiadisce anche lo sfondo: non conta per il rapporto
      opac *= parseFloat(cs.opacity);
    }
    let base = [255, 255, 255, 1];
    if (strati.length && strati[strati.length - 1][3] >= 0.99) base = strati.pop();
    for (let i = strati.length - 1; i >= 0; i--) base = sopra(strati[i], base);
    return { colore: base, opacita: opac };
  }

  // ---- 1) taglio, testo fuori dal box, ellissi, taglio verticale ----
  for (const el of tutti) {
    if (!isVis(el)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const ox = cs.overflowX, oy = cs.overflowY;
    const taglioX = ox === 'hidden' || ox === 'clip', taglioY = oy === 'hidden' || oy === 'clip';
    const flaggato = new Set();
    if (testoProprio(el) && cs.display !== 'inline') {
      const t = rettTesto(el);
      if (t) {
        const padL = r.left + parseFloat(cs.borderLeftWidth), padR = r.right - parseFloat(cs.borderRightWidth);
        if (taglioX) {
          if (t.r > padR + 1 || t.l < padL - 1) {
            if (cs.textOverflow === 'ellipsis') push('ellissi', 'bassa', el, `testo ${Math.round(t.r - t.l)}px in ${Math.round(padR - padL)}px`);
            else push('taglio', 'alta', el, `testo ${Math.round(t.r - t.l)}px in ${Math.round(padR - padL)}px (overflow ${ox})`, misura(el, Math.max((t.r - t.l) - (padR - padL), t.r - padR, padL - t.l)));
            flaggato.add('x');
          }
        } else if (ox === 'visible' && (t.r > r.right + 1 || t.l < r.left - 1)) {
          push('testo-fuori-box', 'media', el, `testo ${Math.round(t.l)}…${Math.round(t.r)} fuori da ${Math.round(r.left)}…${Math.round(r.right)}`);
          flaggato.add('x');
        }
        if (taglioY && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 1) { push('ellissi', 'bassa', el, `line-clamp ${cs.webkitLineClamp}`); flaggato.add('y'); }
      }
    }
    if (taglioX && !flaggato.has('x') && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
      // scrollWidth conta anche il padding: tagliato davvero solo se un discendente visibile esce dal bordo interno
      const padR = r.right - parseFloat(cs.borderRightWidth), padL = r.left + parseFloat(cs.borderLeftWidth);
      let fuori = 0, chi = null;
      for (const d of el.querySelectorAll('*')) {
        if (d.closest('svg') && d.tagName.toLowerCase() !== 'svg') continue;
        const q = d.getBoundingClientRect(); if (q.width < 1 || q.height < 1) continue;
        const px = Math.max(q.right - padR, padL - q.left);
        if (px > fuori || (chi?.contains(d) && px > 1 && px >= fuori - 1)) chi = d; // a pari uscita il più interno: è lui il colpevole
        fuori = Math.max(fuori, px);
      }
      if (fuori > 1) push('taglio', 'alta', el, `esce ${nominato(chi)}: contenuto fuori di ${Math.round(fuori)}px (scrollWidth ${el.scrollWidth}px in ${el.clientWidth}px, overflow-x ${ox})`, misura(el, fuori));
    }
    if (taglioY && !flaggato.has('y') && el.scrollHeight > el.clientHeight + 1 && el.clientHeight > 2 && cs.webkitLineClamp === 'none') {
      const scorreDentro = (d) => { for (let p = d.parentElement; p && p !== el; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') return true; return false; };
      const chi = [...el.querySelectorAll('*')].find(d => !d.closest('svg') && isVis(d) && (testoProprio(d) || d.matches('button, input, select, textarea, img')) && d.getBoundingClientRect().bottom > r.bottom + 1 && !scorreDentro(d));
      push('taglio-verticale', 'media', el, `${chi ? `tagliato ${nominato(chi)}: ` : ''}contenuto ${el.scrollHeight}px in ${el.clientHeight}px (overflow-y ${oy})`);
    }
  }

  // ---- 2) sovrapposizione tra fratelli in flusso ----
  const parentiVisti = new Set();
  for (const el of tutti) {
    const p = el.parentElement;
    if (!p || parentiVisti.has(p) || !radice.contains(p) && p !== radice) continue;
    parentiVisti.add(p);
    const figli = [];
    for (const f of p.children) {
      if (tagIgnorati.has(f.tagName.toUpperCase()) || !isVis(f)) continue;
      const cs = getComputedStyle(f);
      if (!['static', 'relative', 'sticky'].includes(cs.position) || cs.display === 'inline' || cs.display === 'contents' || cs.pointerEvents === 'none') continue;
      if (!(f.innerText || '').trim() && !f.matches('button, input, select, textarea, img, a, [role="button"]')) continue;
      const r = f.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      figli.push({ f, r });
      if (figli.length > 120) break;
    }
    for (let i = 0; i < figli.length; i++) for (let j = i + 1; j < figli.length; j++) {
      const a = figli[i].r, b = figli[j].r;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w <= 0 || h <= 0) continue;
      const area = w * h, minore = Math.min(a.width * a.height, b.width * b.height);
      if (area >= 16 && area / minore > 0.15) push('sovrapposizione', 'media', figli[j].f, `con ${etichetta(figli[i].f)}: ${Math.round(w)}x${Math.round(h)}px (${Math.round(100 * area / minore)}% del più piccolo)`);
    }
  }

  // ---- 3) bersagli piccoli (solo touch) ----
  if (touch) {
    const SEL = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"]';
    for (const el of radice.querySelectorAll(SEL)) {
      if (!isVis(el) || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('svg')) continue;
      const anc = el.parentElement?.closest(SEL); if (anc && radice.contains(anc)) continue; // dentro un altro controllo: conta quello esterno
      const cs = getComputedStyle(el);
      if (el.tagName === 'A' && cs.display === 'inline') continue; // link dentro il testo: esente (WCAG 2.5.8)
      let r = el.getBoundingClientRect();
      const lab = el.closest('label'); if (lab && (el.type === 'checkbox' || el.type === 'radio')) { const lr = lab.getBoundingClientRect(); if (Math.min(lr.width, lr.height) > Math.min(r.width, r.height)) r = lr; }
      if (r.width === 0 || r.height === 0) continue;
      const lato = Math.min(r.width, r.height);
      if (lato < SOGLIA_BERSAGLIO) push('bersaglio-piccolo', 'media', el, `${Math.round(r.width)}x${Math.round(r.height)}px`);
    }
  }

  // ---- 4) testo piccolo e 5) contrasto ----
  for (const el of tutti) {
    if (!testoProprio(el) || !isVis(el)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const px = parseFloat(cs.fontSize);
    if (px < SOGLIA_FONT) push('testo-piccolo', 'bassa', el, `${px}px`);
    if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[disabled], [aria-disabled="true"]')) continue;
    if (cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color && rgba(cs.webkitTextFillColor)?.[3] === 0) continue;
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') continue;
    const fg0 = rgba(cs.color); if (!fg0) continue;
    const bg = sfondoEffettivo(el); if (!bg) continue;
    const fg = sopra([fg0[0], fg0[1], fg0[2], fg0[3] * bg.opacita], bg.colore);
    const l1 = lum(fg), l2 = lum(bg.colore);
    const rapporto = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const grande = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const soglia = grande ? 3 : 4.5;
    if (rapporto < soglia) push('contrasto', rapporto < 3 ? 'alta' : 'media', el, `${rapporto.toFixed(2)}:1 (${cs.color} su rgb(${bg.colore.slice(0, 3).map(Math.round).join(',')}))`);
  }
  return out;
}
