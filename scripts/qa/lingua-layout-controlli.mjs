// Controlli di layout che `layout-controlli.mjs` non ha, usati da `lingua-layout.mjs`. Stanno a parte per non muovere la baseline di
// `layout.mjs`. `controllaLayout` li mette insieme a quelli condivisi; `analizzaExtra` gira DENTRO la pagina
// (`page.evaluate(analizzaExtra, opz)`): è serializzata, niente import né variabili esterne. Le prove sintetiche di ogni controllo
// stanno in lingua-layout-prove.mjs.
//
//   fuori-schermo        comando che esce dallo schermo senza uno scorrimento che lo porti dentro (a destra o a sinistra; in
//                        verticale solo se sta in un riquadro fisso o la pagina non scorre)
//   pulsanti-sovrapposti due comandi, nessuno dentro l'altro, che si coprono per almeno il 20% del più piccolo (verificato con
//                        elementFromPoint quando il punto è sullo schermo: se a coprire è un terzo elemento non conta)
//   parola-spezzata      una parola di 4+ lettere finisce su due righe («incantesi/mo», bug B700)
//   errore-schermata     al posto della schermata c'è l'avviso di errore (ErrorBoundary / ChunkBoundary)
//   bersaglio-piccolo    (solo touch) comando con un lato sotto `soglia` px, contando l'area allargata con ::before / ::after
//                        (i pallini dei Punti Eroe sono di 12 px ma si toccano su 44); media sotto i 24 px, bassa fra 24 e la soglia
//   testo-sovrapposto    due scritte diverse stampate una sull'altra (rettangoli delle lettere, non dei contenitori): non conta se
//                        fra le due c'è uno sfondo pieno, cioè un riquadro che galleggia sopra una lista che scorre. Guarda anche
//                        sotto la piega, della pagina e dei pannelli che scorrono
//   righe-lista          (solo con `lista`, il selettore delle righe) nel selettore aperto si vedono intere meno di `minimoRighe`
//                        righe; una lista più corta deve vedersi tutta
//   voce-scelta          (solo con `lista` e `scelta`, il selettore che distingue la riga scelta) la riga scelta non è fra quelle
//                        intere (media), o nessuna riga risulta scelta (alta: la schermata non è nello stato da controllare)
import { analizzaPagina } from './layout-controlli.mjs';
import { misuraOverflow } from './layout-schermate.mjs';

const SOGLIA_TOCCO = 44;
const TAGLIO_MINIMO = 6;
/** Sotto 10,5 px: una scritta da 10,83 o 10,88 px (0,68rem) a schermo è da 11, una da 10 no. */
const FONT_MINIMO = 10.5;
/** Righe intere che un selettore deve lasciare visibili a 375x812: vedi docs/QA-PLAYBOOK.md, «Selettori sul telefono». */
export const RIGHE_MINIME = 3;

/**
 * Tutti i controlli di layout di uno stato della pagina: `{ tipo, gravita, sel, testo, dettaglio }`. `carta` = foglio di stampa: le
 * misure sono in punti per l'A4, il controllo del testo piccolo a schermo non vale.
 */
export async function controllaLayout(page, { scopeSel = null, touch = false, lista = null, scelta = null, carta = false } = {}) {
  const base = await page.evaluate(analizzaPagina, { scopeSel, touch: false, soglie: { bersaglio: SOGLIA_TOCCO, fontPx: FONT_MINIMO } });
  // Un taglio sotto i 6 px, o di un'icona senza testo a schermo (la «×» di chiusura), è estetico: bassa invece di alta
  const layout = base.filter((f) => f.tipo === 'taglio' || f.tipo === 'taglio-verticale' || (f.tipo === 'testo-piccolo' && !carta))
    .map((f) => (f.tipo === 'taglio' && (f.px < TAGLIO_MINIMO || f.senzaTesto) ? { ...f, gravita: 'bassa' } : f));
  layout.push(...await page.evaluate(analizzaExtra, { scopeSel, touch, soglia: SOGLIA_TOCCO, lista, scelta, minimoRighe: RIGHE_MINIME }));
  const ov = await misuraOverflow(page);
  if (ov.overflow) layout.push({ tipo: 'scorrimento-orizzontale', gravita: 'alta', sel: 'documento', testo: '', dettaglio: ov.dettaglio });
  return layout;
}

export function analizzaExtra(opz) {
  const { scopeSel, touch, soglia = 44, lista = null, scelta = null, minimoRighe = 3 } = opz;
  const radice = (scopeSel ? [...document.querySelectorAll(scopeSel)].slice(-1)[0] : null) || document.body;
  const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight; // innerWidth sul telefono emulato si allarga col contenuto che esce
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
  // il `value` di una casella («on») non è una scritta
  const testoDi = (el) => String(el.innerText || (/^(checkbox|radio)$/.test(el.type) ? '' : el.value) || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  /** Un comando senza parole («×», «+», un'icona) da solo non dice dov'è: si aggiunge il testo della riga che lo contiene. */
  const nellaRiga = (el) => {
    if (/\p{L}{3}/u.test(testoDi(el))) return '';
    for (let p = el.parentElement, i = 0; p && p !== document.body && i < 5; p = p.parentElement, i++) if (/\p{L}{3}/u.test(p.innerText || '')) return ` nella riga «${testoDi(p)}»`;
    return '';
  };
  const push = (tipo, gravita, el, dettaglio) => out.push({ tipo, gravita, sel: etichetta(el), testo: testoDi(el), dettaglio: dettaglio + nellaRiga(el) });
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

  // ---- 4) scritte una sull'altra ----
  // Un riquadro che ritaglia (hidden, clip) nasconde per sempre; uno che scorre no, quello che contiene si raggiunge. I riquadri di un
  // elemento stanno perciò in fila, dal più interno, e per ogni coppia ci si ferma allo scorrimento che le due scritte hanno in
  // comune: lì dentro si muovono insieme. Senza uno in comune contano tutti, come a schermo.
  const file = new Map();
  const riquadri = (el) => {
    if (file.has(el)) return file.get(el);
    const f = { x: [], y: [] };
    let saltaStatici = false;
    for (let p = el; p && p !== document.body && p !== de; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (!(saltaStatici && cs.position === 'static')) {
        const q = p.getBoundingClientRect();
        if (cs.overflowX !== 'visible') f.x.push({ p, da: q.left, a: q.right, scorre: /auto|scroll/.test(cs.overflowX) && p.clientWidth >= 12 && p.scrollWidth > p.clientWidth + 1 });
        if (cs.overflowY !== 'visible') f.y.push({ p, da: q.top, a: q.bottom, scorre: /auto|scroll/.test(cs.overflowY) && p.clientHeight >= 12 && p.scrollHeight > p.clientHeight + 1 });
        saltaStatici = false;
      }
      if (cs.position === 'fixed') break;
      if (cs.position === 'absolute') saltaStatici = true;
    }
    file.set(el, f);
    return f;
  };
  /** Estremi `da`-`a` dopo i riquadri in fila, fino al primo per cui `basta` è vero (escluso). */
  const ritaglia = (da, a, fila, basta) => {
    for (const c of fila) { if (basta(c)) break; da = Math.max(da, c.da); a = Math.min(a, c.a); }
    return [da, a];
  };
  /**
   * Copre davvero quello che ha sotto: il suo colore è opaco almeno al 90%. In una sfumatura basta un colore pieno: è una dissolvenza
   * voluta, piena dove sta la scritta (le frecce delle linguette sul telefono); una velatura tutta trasparente no.
   */
  const opaco = (sfondo) => {
    const colori = [...sfondo.matchAll(/(rgba?|color|oklab|oklch|lab|lch)\(([^()]+)\)/g)];
    return colori.length ? colori.some(([, , c]) => { const alfa = c.includes('/') ? c.split('/')[1] : c.split(',')[3]; return alfa === undefined || parseFloat(alfa) >= 0.9; }) : sfondo !== 'none';
  };
  const pieno = (el) => { const cs = getComputedStyle(el); return opaco(cs.backgroundColor) || opaco(cs.backgroundImage); };
  const scritte = [];
  const passo = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
  for (let nodo = passo.nextNode(); nodo; nodo = passo.nextNode()) {
    const el = nodo.parentElement;
    if (!el || !nodo.nodeValue.trim() || el.closest('svg, script, style, option, textarea, [data-qa-ignora]') || !visibile(el)) continue;
    const f = riquadri(el);
    range.selectNodeContents(nodo);
    for (const q of range.getClientRects()) {
      const bordo = q.height * 0.2; // il rettangolo di una riga è più alto delle lettere: due righe fitte si sfiorano senza toccarsi
      const [l, r] = ritaglia(q.left, q.right, f.x, (c) => c.scorre), [t, b] = ritaglia(q.top + bordo, q.bottom - bordo, f.y, (c) => c.scorre);
      if (r - l >= 3 && b - t >= 3) scritte.push({ nodo, el, f, l, r, t, b });
    }
  }
  scritte.sort((a, b) => a.t - b.t);
  const comuneA = (a, b) => { let c = a; while (!c.contains(b)) c = c.parentElement; return c; };
  /** `el` sta fuori dal flusso (piè fisso, menu, dettaglio incollato) rispetto all'antenato `fino`. */
  const galleggia = (el, fino) => { for (let p = el; p && p !== fino; p = p.parentElement) if (/absolute|fixed|sticky/.test(getComputedStyle(p).position)) return true; return false; };
  /**
   * La scritta in `el` è nascosta da un riquadro pieno: non c'è lettera su lettera. Un riquadro IN FLUSSO che porta l'altra scritta
   * invece conta: due blocchi in flusso non devono mai finire uno sull'altro. `el` può mancare dalla pila (la scritta esce dal suo
   * riquadro, ed è il difetto tipico): vale il primo antenato che c'è.
   */
  const nascosta = (pila, el, altra) => {
    let mio = el;
    while (mio && !pila.includes(mio)) mio = mio.parentElement;
    const quota = mio ? pila.indexOf(mio) : pila.length;
    return pila.slice(0, quota).some((q) => {
      if (q.contains(el) || !pieno(q)) return false;
      const fuori = galleggia(q, comuneA(q, el));
      if (mio !== el && !fuori && !(el.compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING)) return false; // sta prima: è dipinto sotto
      return fuori === q.contains(altra); // chi galleggia conta solo se porta l'altra scritta: se le copre tutte e due, scorrendo si vedono
    });
  };
  /** Sotto la piega non c'è una pila da leggere: la scritta sta in un riquadro incollato, o assoluto con uno sfondo che copre? */
  const riparata = (el, fino) => {
    let sfondo = false;
    for (let p = el; p && p !== fino; p = p.parentElement) {
      const { position } = getComputedStyle(p);
      sfondo ||= pieno(p);
      if (position === 'sticky' || position === 'fixed' || (position === 'absolute' && sfondo)) return true;
    }
    return false;
  };
  /** Parte di `s` che si può vedere insieme ad `altra`; senza `altra`, quella a schermo adesso. */
  const parte = (s, altra) => {
    const comune = (asse) => (c) => !!altra && c.scorre && altra.f[asse].some((k) => k.p === c.p);
    const [l, r] = ritaglia(s.l, s.r, s.f.x, comune('x')), [t, b] = ritaglia(s.t, s.b, s.f.y, comune('y'));
    return { l, r, t, b };
  };
  const coppie = new Set();
  for (let i = 0; i < scritte.length; i++) for (let j = i + 1; j < scritte.length && scritte[j].t < scritte[i].b - 3; j++) {
    const A = scritte[i], B = scritte[j];
    if (A.nodo === B.nodo && B.t - A.t < 2) continue; // una scritta troncata con «…» ha due rettangoli sulla stessa riga
    if (Math.min(A.r, B.r) - Math.max(A.l, B.l) < 3 || Math.min(A.b, B.b) - B.t < 3) continue;
    const a = parte(A, B), z = parte(B, A);
    const l = Math.max(a.l, z.l), r = Math.min(a.r, z.r), t = Math.max(a.t, z.t), b = Math.min(a.b, z.b);
    if (r - l < 3 || b - t < 3) continue;
    const x = (l + r) / 2, y = (t + b) / 2;
    const aSchermo = x >= 0 && x < W && y >= 0 && y < H && [A, B].every((s) => { const q = parte(s); return x >= q.l && x <= q.r && y >= q.t && y <= q.b; });
    if (aSchermo) {
      const pila = document.elementsFromPoint(x, y);
      if (nascosta(pila, A.el, B.el) || nascosta(pila, B.el, A.el)) continue;
    } else {
      const comune = comuneA(A.el, B.el);
      if (riparata(A.el, comune) || riparata(B.el, comune)) continue;
    }
    const chiave = `${etichetta(A.el)}|${etichetta(B.el)}|${A.nodo.nodeValue}|${B.nodo.nodeValue}`;
    if (coppie.has(chiave)) continue; // la stessa coppia su più righe è un caso solo
    coppie.add(chiave);
    out.push({ tipo: 'testo-sovrapposto', gravita: 'alta', sel: etichetta(B.el), testo: B.nodo.nodeValue.trim().slice(0, 40), dettaglio: `sopra «${A.nodo.nodeValue.trim().slice(0, 40)}» (${etichetta(A.el)}): ${Math.round(r - l)}x${Math.round(b - t)}px di lettere` });
  }

  // ---- 5) righe della lista che restano in un selettore ----
  if (lista) {
    const righe = [...radice.querySelectorAll(lista)].filter(visibile);
    const intera = (el) => { // con 4 px di bordo coperti la riga si legge ancora tutta
      const q = el.getBoundingClientRect(), x = q.left + q.width / 2;
      return q.height >= 12 && [q.top + 4, (q.top + q.bottom) / 2, q.bottom - 4].every((y) => y >= 0 && y < H && el.contains(document.elementFromPoint(x, y)));
    };
    const daChi = (el) => {
      const q = el.getBoundingClientRect(), sopra = document.elementFromPoint(q.left + q.width / 2, Math.min(H - 1, Math.max(0, q.bottom - 2)));
      return sopra && !el.contains(sopra) ? ' da ' + etichetta(sopra) : '';
    };
    const viste = righe.filter(intera);
    const attese = Math.min(minimoRighe, righe.length);
    if (!righe.length) out.push({ tipo: 'righe-lista', gravita: 'alta', sel: lista, testo: '', dettaglio: 'nessuna riga nella lista' });
    else if (viste.length < attese) {
      const coperta = righe.find((el) => !viste.includes(el) && el.getBoundingClientRect().bottom > 0) || righe[0];
      push('righe-lista', viste.length ? 'media' : 'alta', coperta, `righe intere visibili ${viste.length} su ${righe.length}, ne servono ${attese}; questa è coperta${daChi(coperta)}`);
    }
    if (scelta && righe.length) {
      const scelte = righe.filter((el) => el.matches(scelta));
      if (!scelte.length) out.push({ tipo: 'voce-scelta', gravita: 'alta', sel: lista + scelta, testo: '', dettaglio: 'nessuna riga risulta scelta' });
      for (const el of scelte) if (!viste.includes(el)) push('voce-scelta', 'media', el, `la voce scelta non si vede intera: è coperta o fuori dalla lista${daChi(el)}`);
    }
  }
  return out;
}
