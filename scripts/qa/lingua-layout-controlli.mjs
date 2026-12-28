// Controlli di layout che `layout-controlli.mjs` non ha, usati da `lingua-layout.mjs`. Stanno a parte per non muovere la baseline di
// `layout.mjs`. La funzione gira DENTRO la pagina (`page.evaluate(analizzaExtra, opz)`): è serializzata, niente import né
// variabili esterne.
//
//   fuori-schermo        comando che esce dallo schermo senza uno scorrimento che lo porti dentro (a destra o a sinistra; in
//                        verticale solo se sta in un riquadro fisso o la pagina non scorre)
//   pulsanti-sovrapposti due comandi, nessuno dentro l'altro, che si coprono per almeno il 20% del più piccolo (verificato con
//                        elementFromPoint quando il punto è sullo schermo: se a coprire è un terzo elemento non conta)
//   parola-spezzata      una parola di 4+ lettere finisce su due righe («incantesi/mo», bug B700)
//   errore-schermata     al posto della schermata c'è l'avviso di errore (ErrorBoundary / ChunkBoundary)
//   bersaglio-piccolo    (solo touch) comando con un lato sotto `soglia` px, contando l'area allargata con ::before / ::after
//                        (i pallini dei Punti Eroe sono di 12 px ma si toccano su 44); media sotto i 24 px, bassa fra 24 e la soglia
export function analizzaExtra(opz) {
  const { scopeSel, touch, soglia = 44 } = opz;
  const radice = (scopeSel ? [...document.querySelectorAll(scopeSel)].slice(-1)[0] : null) || document.body;
  const W = window.innerWidth, H = window.innerHeight;
  const out = [];
  const classi = (el) => (typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : []);
  const etichetta = (el) => {
    const parte = (e) => e.tagName.toLowerCase() + classi(e).map((c) => '.' + c).join('');
    let s = parte(el);
    if (!classi(el).length) {
      for (let p = el.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) { if (classi(p).length) { s = parte(p) + ' > ' + s; break; } }
    }
    return s;
  };
  const testoDi = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const push = (tipo, gravita, el, dettaglio) => out.push({ tipo, gravita, sel: etichetta(el), testo: testoDi(el), dettaglio });
  const visibile = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const SEL = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"]';

  if (document.querySelector('[data-testid="chunk-fallback"]')) push('errore-schermata', 'alta', document.querySelector('[data-testid="chunk-fallback"]'), 'avviso di contenuto non caricato');
  const avviso = document.querySelector('#root > div[role="alert"]');
  if (avviso) push('errore-schermata', 'alta', avviso, 'avviso di errore a tutto schermo');

  // ---- antenati: scorrimento, riquadro fisso, trasformazioni ----
  const antenati = (el) => {
    let scorreX = null, scorreY = null, fisso = false, trasformato = false, appiccicato = false;
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (p !== el && p !== document.body) {
        if (!scorreX && /auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) scorreX = p;
        if (!scorreY && /auto|scroll/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) scorreY = p;
      }
      if (cs.position === 'fixed') fisso = true;
      if (cs.position === 'sticky') appiccicato = true;
      if (cs.transform !== 'none') trasformato = true;
    }
    return { scorreX, scorreY, fisso, appiccicato, trasformato };
  };
  const de = document.documentElement;
  const paginaScorre = de.scrollHeight > H + 1 && getComputedStyle(document.body).overflowY !== 'hidden' && getComputedStyle(de).overflowY !== 'hidden';

  const comandi = [];
  for (const el of radice.querySelectorAll(SEL)) {
    if (el.closest('svg') || el.closest('[data-qa-ignora]') || !visibile(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    comandi.push({ el, r, a: antenati(el), cs: getComputedStyle(el) });
  }

  // ---- 1) fuori schermo ----
  for (const { el, r, a } of comandi) {
    const parzialeX = (r.left < W - 1 && r.right > W + 1) || (r.left < -1 && r.right > 1);
    const interoX = r.left >= W - 1 || r.right <= 1;
    // un comando del tutto fuori sotto un antenato trasformato è un cassetto chiuso o una scheda accanto: voluto
    if (!a.scorreX && (parzialeX || (interoX && !a.trasformato))) { push('fuori-schermo', 'alta', el, `orizzontale: ${Math.round(r.left)}…${Math.round(r.right)} su ${W}px`); continue; }
    if (!a.scorreY && (a.fisso || !paginaScorre) && (r.bottom > H + 1 || r.top < -1) && !(a.trasformato && (r.top >= H || r.bottom <= 0))) push('fuori-schermo', 'alta', el, `verticale: ${Math.round(r.top)}…${Math.round(r.bottom)} su ${H}px, senza scorrimento`);
  }

  // ---- 2) pulsanti sovrapposti ----
  // Contenuto che passa sotto un comando galleggiante (barra in basso, frecce delle linguette, «Nascondi piano») non è un
  // difetto se scorrendo se ne esce: lo è se la corsa che resta non basta a liberarlo.
  const liberabile = (sotto, sopra) => {
    const s = sotto.r, g = sopra.r;
    const vie = [];
    // galleggia chi sta fuori dal riquadro che scorre, o ci sta dentro ma incollato (piè «Annulla / Salva» di un modulo)
    const incollato = sopra.a.appiccicato && !sotto.a.appiccicato;
    if (sotto.a.scorreY && (incollato || !sotto.a.scorreY.contains(sopra.el))) vie.push(['y', sotto.a.scorreY]);
    if (sotto.a.scorreX && !sotto.a.scorreX.contains(sopra.el)) vie.push(['x', sotto.a.scorreX]);
    if (paginaScorre && (sopra.a.fisso || sopra.a.appiccicato) && !(sotto.a.fisso || sotto.a.appiccicato)) vie.push(['y', de]);
    return vie.some(([asse, c]) => (asse === 'y'
      ? c.scrollHeight - c.clientHeight - c.scrollTop >= s.bottom - g.top || c.scrollTop >= g.bottom - s.top
      : c.scrollWidth - c.clientWidth - c.scrollLeft >= s.right - g.left || c.scrollLeft >= g.right - s.left));
  };
  const solidi = comandi.filter((c) => c.cs.pointerEvents !== 'none');
  for (let i = 0; i < solidi.length; i++) for (let j = i + 1; j < solidi.length; j++) {
    const A = solidi[i], B = solidi[j];
    const w = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), h = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
    if (w <= 1 || h <= 1) continue;
    const area = w * h, minore = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
    if (area < 16 || area / minore < 0.2 || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    const x = Math.max(A.r.left, B.r.left) + w / 2, y = Math.max(A.r.top, B.r.top) + h / 2;
    if (x >= 0 && x < W && y >= 0 && y < H) {
      const sopra = document.elementFromPoint(x, y);
      if (!sopra || !(A.el.contains(sopra) || B.el.contains(sopra))) continue;
    } else if (A.a.fisso || B.a.fisso || A.a.appiccicato || B.a.appiccicato || A.a.scorreY !== B.a.scorreY || A.a.scorreX !== B.a.scorreX) continue;
    if (liberabile(A, B) || liberabile(B, A)) continue;
    // Carta cliccabile: un pulsante d'angolo in posizione assoluta SOPRA un link almeno 4 volte più grande è voluto (Duplica ed
    // Elimina nell'elenco dei personaggi). Se invece il pulsante finisce sotto il link non si può premere, e si segnala.
    const [grande, piccolo] = A.r.width * A.r.height >= B.r.width * B.r.height ? [A, B] : [B, A];
    if (grande.el.tagName === 'A' && grande.r.width * grande.r.height >= 4 * piccolo.r.width * piccolo.r.height) {
      let assoluto = false;
      for (let q = piccolo.el; q && !q.contains(grande.el); q = q.parentElement) if (getComputedStyle(q).position === 'absolute') assoluto = true;
      const px = piccolo.r.left + piccolo.r.width / 2, py = piccolo.r.top + piccolo.r.height / 2;
      const inVista = px >= 0 && px < W && py >= 0 && py < H;
      if (assoluto && (!inVista || piccolo.el.contains(document.elementFromPoint(px, py)))) continue;
    }
    const quota = Math.round((100 * area) / minore);
    push('pulsanti-sovrapposti', quota >= 50 ? 'alta' : 'media', B.el, `con ${etichetta(A.el)} «${testoDi(A.el)}»: ${Math.round(w)}x${Math.round(h)}px (${quota}% del più piccolo)`);
  }

  // ---- bersagli di tocco ----
  if (touch) {
    for (const { el, r, cs, a } of comandi) {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
      const esterno = el.parentElement?.closest(SEL);
      if (esterno && radice.contains(esterno)) continue; // dentro un altro comando: conta quello esterno
      if (el.tagName === 'A' && cs.display === 'inline') continue; // link dentro il testo: esente (WCAG 2.5.8)
      if (!a.scorreX && !a.trasformato && (r.left >= W || r.right <= 0)) continue;
      let w = r.width, h = r.height;
      const lab = el.closest('label');
      if (lab && (el.type === 'checkbox' || el.type === 'radio')) { const q = lab.getBoundingClientRect(); if (Math.min(q.width, q.height) > Math.min(w, h)) { w = q.width; h = q.height; } }
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(el, pseudo);
        if (ps.content === 'none' || ps.position !== 'absolute' || ps.pointerEvents === 'none') continue;
        w = Math.max(w, parseFloat(ps.width) || 0); h = Math.max(h, parseFloat(ps.height) || 0);
      }
      const lato = Math.min(w, h);
      if (lato < soglia - 0.5) push('bersaglio-piccolo', lato < 24 ? 'media' : 'bassa', el, `${Math.round(w)}x${Math.round(h)}px`);
    }
  }

  // ---- 3) parole spezzate ----
  const range = document.createRange();
  const walker = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
  for (let nodo = walker.nextNode(); nodo; nodo = walker.nextNode()) {
    const el = nodo.parentElement;
    if (!el || !nodo.nodeValue.trim() || el.closest('svg, script, style, option, textarea, [data-qa-ignora]')) continue;
    range.selectNodeContents(nodo);
    if (range.getClientRects().length < 2 || !visibile(el)) continue; // tutto su una riga: niente da cercare
    for (const m of nodo.nodeValue.matchAll(/[\p{L}]{4,}/gu)) {
      range.setStart(nodo, m.index); range.setEnd(nodo, m.index + m[0].length);
      const righe = [...range.getClientRects()].filter((q) => q.width > 0);
      if (righe.length < 2 || Math.abs(righe[righe.length - 1].top - righe[0].top) <= righe[0].height / 2) continue;
      const dentroComando = !!el.closest(SEL);
      out.push({ tipo: 'parola-spezzata', gravita: dentroComando ? 'media' : 'bassa', sel: etichetta(el), testo: m[0], dettaglio: `«${m[0]}» su ${righe.length} righe` });
    }
  }
  return out;
}
