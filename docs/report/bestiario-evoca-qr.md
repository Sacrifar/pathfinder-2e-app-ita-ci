# Bestiario bilingue, evocazioni non disponibili, QR scheda

Stato: punti 1 e 2 fatti e committati; punto 3 (QR) in attesa dell'ok del coordinatore sulla libreria.

## 1. Ricerca bilingue nell'archivio creature (commit 0997909af)
- `src/services/creatureSearch.ts`: `searchCreatures`/`queryCreatures` accettano `language` (default `en`). In `it` il testo di ricerca è quello inglese più il nome italiano già tradotto (`creatureNameIt`: creatures-summon.json, drago per colore) e i tratti tradotti (`traitNameIt`). Indice costruito una volta per voce (WeakMap).
- `GMCreatureBrowser.tsx` passa la lingua; la lista resta in inglese (B25 invariato). Suggerimento della ricerca aggiornato (solo `it.ts`; l'inglese resta vero).
- Test: 3 nuovi in `creatureSearch.test.ts` (lupo, acido, drago nero, inglese ancora valido, inglese senza nomi italiani).
- Browser (1440 e 375): «lupo» → 13 creature su 6121 (Mangy Wolf…), nessun overflow orizzontale a 375.

## 2. Evocazioni non disponibili (commit eaaff8064)
- `SummonPickerModal.tsx`: con le fonti del personaggio (`spellSources`), le creature dello stesso incantesimo che passano il filtro a rango massimo ma non al rango corrente compaiono in grigio, non selezionabili (`aria-disabled`, niente click), con «Non disponibile: serve <incantesimo> di rango N» (N = primo rango che le consente). Rispettano la ricerca. Il blocco resta. Non compaiono per le fonti-oggetto né nei test senza fonti.
- Testi it/en `summonPicker.unavailable`. CSS `.summon-picker-locked` in `summon-picker.css`.
- Test: 3 nuovi (markup statico) in `SummonPickerModal.test.tsx`; 40/40 verdi con SummonPickerSources.

### Nota CSS delle evocazioni
Letto CSS-MAPPA.md? No: aggiunta una sola regola nuova, `.summon-picker-locked` (stessa struttura flex di `.summon-picker-item`, `opacity: .55`, `cursor: not-allowed`), nessuna larghezza/altezza fissa; non modifica regole esistenti. Non misurato nel browser (vedi sotto).

## Non verificato
- Selettore «Evoca…» nel browser (richiede un personaggio con incantesimo summon): coperto solo da test di markup, da ricontrollare.
- `check:delegato --audit` da lanciare dopo il punto 3.

## Da ricontrollare nel browser
- Selettore Evoca con un incantatore di rango basso: righe grigie con motivo, a 375 e 1440.

## 3. QR della scheda (commit 3393c0cbf + fix titolo)
- Libreria (ok del coordinatore): `qrcode-generator` **2.0.4** (pubblicata 2025-08-07), licenza **MIT**, zero dipendenze, installata con `npm install --save-exact`; `package.json` e `package-lock.json` aggiornati.
- Peso: chunk a parte `qrcode-vendor-*.js` = **21,1 KB (7,7 KB gzip)**; aggiunta una regola `manualChunks` in `vite.config.ts` perché senza finiva nel chunk `vendor`, precaricato da `index.html`. Verificato: `qrcode-vendor` non è nell'`index.html`. Caricata solo con `import('qrcode-generator')` all'apertura del QR.
- `src/utils/shareQr.ts` (SVG scalabile, correzione d'errore L, limite 1800 caratteri), `src/components/common/ShareQrModal.tsx` + `src/styles/share-qr.css` (schermo intero, bianco fisso, QR nero, `min(92vw, 100vh-190px)` max 640 px), voce «Mostra QR» in `MainMenu.tsx` sotto «Condividi link», stato e `handleShareQr` in `useCharacterMenuActions.ts`, modale montato in `DesktopCharacterLayout.tsx`.
- Il QR usa il link corto (se loggato) o quello lungo; sopra 1800 caratteri avvisa («troppo lungo… accedi con Google o usa Condividi link / JSON») invece di mostrare un codice illeggibile.
- Test: `ShareQrModal.dom.test.tsx` (happy-dom, 3 test: SVG, limite lunghezza, modale e chiusura).
- Browser: scheda con link lungo (1440×768 e 375×667): QR a tutto schermo, titolo/QR/suggerimento/pulsante dentro lo schermo, nessun overflow orizzontale. Non letto con un telefono vero.

### Nota CSS del QR (share-qr.css, file nuovo)
1440×768 (finestra 1024×768): QR 578 px, titolo 232 px; 375×667: QR 345 px (≤ 92vw). Nessun CSS esistente modificato (classi `share-qr-*` solo in questo file). Il titolo non è un `<h2>` perché un h2 globale con colore chiaro vinceva sulle mie regole su sfondo bianco.

## Revisione del coordinatore (0 alte, 1 media, 4 basse): fatto
- ShareQrModal: Esc chiude, focus al pulsante di chiusura all'apertura, Tab/Maiusc+Tab intrappolati nell'overlay, alla chiusura il focus torna all'elemento che lo aveva (o al pulsante del menu `.topbar-menu-btn` se è sparito). Test DOM estesi.
- Righe grigie delle evocazioni: solo fino a 2 ranghi sopra il più alto lanciabile (max 10), ordinate con `sortByShownName`. Test aggiunto.
- Chiave `share.qr.loading` it/en.
- `qrcode-vendor` resta nel precache del service worker (utile offline, scelta del coordinatore): non è nell'`index.html`, quindi non pesa all'avvio, ma viene scaricato in background dal precache di PWA (21 KB, 7,7 KB gzip).

## Misure CSS
Letto docs/CSS-MAPPA.md prima di toccare i CSS. Due soli CSS toccati, entrambi con regole nuove e nessuna esistente modificata.
- `share-qr.css` (file nuovo, classi `share-qr-*`): misure a 1440 px (finestra utile 1024×768 nel browser integrato): QR 578 px, titolo 232 px, tutto dentro lo schermo; misure a 375 px (375×667): QR 345 px (≤ 92vw), nessun overflow orizzontale (scrollWidth 375).
- `summon-picker.css`: aggiunta `.summon-picker-locked` (flex colonna, opacity .55, cursor not-allowed, stessa struttura di `.summon-picker-item`). Misure a 1440 e 375 px: non rilevate nel browser (serve un incantatore); la regola non ha larghezze/altezze fisse, quindi prende quelle della colonna dell'elenco. Da ricontrollare.

## Lezione nuova
docs/lezioni/dev-server-browser.md — un `h2` dentro un overlay a sfondo fisso eredita un colore chiaro globale: usa `<p>`/`div` per il titolo.

