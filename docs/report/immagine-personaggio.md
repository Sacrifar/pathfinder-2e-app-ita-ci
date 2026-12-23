# Immagine del personaggio (carica dal dispositivo)

Branch `claude/immagine-personaggio` (da `origin/lavoro/effetti-stampa-forme`, feadf1f4e). Richiesta utente via Coord-A.

## Esito
Fatto. Nella Biografia/About si carica un'immagine dal dispositivo (pulsante «Carica immagine», anteprima rotonda, «Rimuovi»); il campo link resta come alternativa. Funziona su desktop (1440) e mobile (375).

## Come funziona
- `src/utils/avatarImage.ts` (nuovo): rifiuta i file non `image/*`, decodifica (`createImageBitmap`, ripiego su `<img>`), ridimensiona su canvas con lato lungo max 512 px (mai ingrandire), codifica WebP q0.8 (ripiego JPEG q0.8 su sfondo bianco se il browser non fa WebP), restituisce data URL + byte + `tooLarge` (> 200 KB). `uploadAvatar()` chiama `onBiographyUpdate({...biography, avatarUrl: dataUrl})` e restituisce l'esito; con un errore la biografia non cambia.
- Salvataggio: stesso campo `biography.avatarUrl` (nessun campo nuovo), quindi export JSON, Drive e cloud la portano già.
- `BiographyPanel.tsx`: input file nascosto + pulsante, «Rimuovi» (svuota `avatarUrl`), nota «Immagine caricata (N KB)», messaggio d'errore (non immagine / illeggibile) o avviso (oltre 200 KB). Quando l'avatar è un data URL la casella del link resta vuota (non mostra la stringa base64). `key` sull'`<img>` perché un link rotto (nascosto da `onError`) non lasci nascosta l'immagine caricata dopo.
- Stringhe `biography.avatar*` in `en.ts` e `it.ts`; CSS in `components.css` (blocco avatar) e `mobile-character-sheet.css` (pulsanti 44 px).

## File
`src/utils/avatarImage.ts`, `src/utils/avatarImage.test.ts`, `src/components/desktop/BiographyPanel.tsx`, `src/styles/components.css`, `src/styles/mobile-character-sheet.css`, `src/i18n/en.ts`, `src/i18n/it.ts`, `docs/report/immagine-personaggio.md`, `docs/LEZIONI-AGENTI.md`.

## Verifiche
- `npx vitest run src/utils/avatarImage.test.ts src/utils/printPages.test.ts`: 22 test verdi (2000×1000 → 512×256, non immagine rifiutato, ripiego JPEG, avviso oltre soglia, `uploadAvatar` chiama l'aggiornamento con `data:image/…` e tiene gli altri campi).
- `npx tsc -b`: pulito. `npx eslint` sui file TS/TSX toccati: pulito.
- Browser (porta 5290, built-in browser, un PG vuoto seminato): a 1440 un PNG 2000×1000 diventa 512×256 WebP (4 KB), compare l'anteprima, «Rimuovi» appare, `localStorage` contiene `data:image/webp…`; dopo ricarica l'immagine c'è ancora; un `.txt` mostra «This file is not an image…» e non cambia l'avatar; «Rimuovi» riporta il segnaposto e `avatarUrl` = ''. A 375 un JPEG 1200×1600 diventa 384×512, pulsanti 167×44 px, nessuno scorrimento orizzontale. Il file si è «scelto» costruendo un `File` da canvas e assegnandolo all'input (`DataTransfer`), non con il selettore di sistema.
- Dev server fermato a fine prova.

## Dove si usa `avatarUrl` (punto 3)
Solo `BiographyPanel` e la stampa: `printPages.ts` (`buildPrintPage3`) accetta già solo data URL `data:image/…` e li mette nello «Schizzo del personaggio» (pagina 3): un'immagine caricata compare quindi in stampa (test esistente `printPages.test.ts` copre la forma data URL), un link http no. Nessuna intestazione/sidebar usa `avatarUrl`.

## Rischi trovati (da decidere, non toccati)
1. **Link di condivisione**: `toShareableCharacter` (`shareLink.ts`) include tutto il PG, quindi anche l'avatar. WebP/JPEG in base64 non si comprimono: un avatar da 30 KB aggiunge ~40k caratteri al link, uno da 200 KB ~270k; il limite è `MAX_SHARE_PAYLOAD_CHARS` = 400 000 (e regola Firestore `payload.size() <= 400000`). Una foto vicina alla soglia lascia poco margine e produce link lunghissimi. Proposta: in `toShareableCharacter` togliere `biography.avatarUrl` se è un data URL (o se supera ~60 KB); chi riceve il link non vede la foto, ma il link resta usabile. Non l'ho fatto (file fuori area).
2. **Documento Firestore** (sync cloud per PG): 1 MB per documento; con la soglia di avviso 200 KB e il lato 512 c'è ampio margine. Le regole `firestore.rules` non limitano la lunghezza di `avatarUrl` (non toccate).
3. Un GIF animato perde l'animazione (resta il primo fotogramma): voluto.

## Non verificato
- Selettore file di sistema (finestra del sistema operativo) e fotocamera su telefono reale (`accept="image/*"` mostra «scatta foto» su Android/iOS, non provato).
- Stampa/PDF reale con l'immagine (solo test della funzione che costruisce la pagina).
- Suite completa e `npm run lint` (spetta al coordinatore); `check:delegato` vedi sotto.

## Decisioni
Nessuna nuova oltre a quelle del brief. Soglia di avviso 200 KB e lato 512 come da brief; formato di uscita WebP (JPEG di ripiego) scelta mia.

## Ritocco: avatar caricato non nel link di condivisione (decisione Coord-A)
`toShareableCharacter` (`src/utils/shareLink.ts`) toglie `biography.avatarUrl` quando è un data URL (`data:`); un link http(s) resta, il personaggio originale non viene modificato. Chi riceve il link non vede la foto caricata, ma il link resta corto e sotto il limite. Prova: `shareLink.test.ts` (data URL → assente nel condiviso e `appearance` conservato; `https://…` → presente; originale intatto), 37 test verdi, `tsc -b` pulito.
