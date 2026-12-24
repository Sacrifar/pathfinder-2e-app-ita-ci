# Ottimizzazione, Lotto D: Google Fonts non bloccanti

## Esito
Chiuso. Il font non blocca più l'avvio: con fonts.googleapis.com/gstatic bloccati l'app parte (prima: schermo vuoto, `Unable to preload CSS for /assets/bootstrap-*.css`). Con rete normale l'aspetto è identico (screenshot 1440 px byte-identici prima/dopo, stessi font caricati).

## File e comportamento
- `index.html`: aggiunti `preconnect` a fonts.gstatic.com e il foglio Google Fonts come `<link rel="stylesheet" media="print" onload="this.media='all'">` (non bloccante, stessa URL con `display=swap`) più `<noscript>` con il link normale. Il `preconnect`/`dns-prefetch` a fonts.googleapis.com c'era già.
- `src/styles/index.css`: tolto l'`@import url(fonts.googleapis...)` (sostituito da un commento). Lo stack `--font-family-display/body` in `design-tokens.css` ha già i ripieghi di sistema (Georgia/serif, system-ui): invariato.
- PWA (`vite.config.ts`): NON toccata. `runtimeCaching` già mette in cache gstatic (CacheFirst) e googleapis (StaleWhileRevalidate); il foglio ora è un `<link>` normale, quindi passa dallo stesso runtimeCaching.

## Comandi eseguiti (con risultato)
- `npm install`, `npm run build` (prima e dopo): ok.
- `npx vite preview --port 5189 --strictPort` (fermato a fine lavoro) + Playwright (script nello scratchpad `qa/fonts.mjs`, un Chromium chiuso in `finally`, service worker bloccato nel contesto per poter usare `page.route`).
  - (a) rete normale, `/` e `/sheet`, prima e dopo: computed font-family titolo `Cinzel, Georgia, serif`, corpo `Inter, -apple-system, ... sans-serif`; `document.fonts` caricati uguali (home: Cinzel 700, Inter 400/500; sheet: Cinzel 600, Inter 400-700). Screenshot 1440 px md5 identici prima/dopo. Dopo anche a 375 px: l'app si apre.
  - (b) `page.route(/fonts\.(googleapis|gstatic)\.com/, abort)`: PRIMA root vuoto, pageerror `Unable to preload CSS`; DOPO root renderizzato su `/` e `/sheet`, computed font-family invariato (ripiego di sistema), unico errore proprio dei font = `requestfailed` fonts.googleapis.com + `Failed to load resource: net::ERR_FAILED`.
  - FCP (una misura per caso, rumorosa): home 1444 -> 1192 ms, sheet 1120 -> 1420 ms con rete normale; non significativa a questa risoluzione, il guadagno vero è la tenuta senza rete esterna.
- `npm run check:delegato -- --base lavoro/ottimizzazione`: vedi sotto.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; unica modifica in `src/styles/index.css` (rimosso `@import` dei font, nessuna regola di stile).
- Elementi toccati: nessun selettore; stessi font, stesso `font-display: swap`.
- 1440 px: home e /sheet byte-identiche prima/dopo (md5 screenshot uguale).
- 375 px: dopo, home e /sheet si aprono; prima non misurato (nessun cambio di regole di layout, quindi non atteso).
- `!important` e `style={{}}` aggiunti: nessuno.

## Da ricontrollare nel browser
- Home e /sheet su rete reale (1440 e 375): nessun flash del testo diverso dal solito (con `display=swap` un breve passaggio dal font di sistema a Cinzel/Inter è normale, come prima).
- Installazione PWA offline dopo una visita: font ancora presenti dalla cache runtime (non provato: service worker bloccato nei test).

## Non verificato
- Cache offline PWA dei font; browser diversi da Chromium; `onload` inline con CSP (nessuna CSP presente in firebase.json/index.html).

## Candidato strumento
- Un `@import` esterno nei CSS rompe l'avvio se la rete esterna cade → un test/grep in `check:delegato` che vieti `@import url(http` in `src/**/*.css` lo vedrebbe.
