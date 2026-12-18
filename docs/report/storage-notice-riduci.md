# StorageErrorNotice: avviso riducibile — report

Brief: Coord-A, dopo il QA della PR #108 (`docs/report/qa-affidabilita/REPORT.md`). Branch di lavoro: `claude/k16-gradi-ts-2` (parte da `lavoro/affidabilita`).

## File e comportamento
- [StorageErrorNotice.tsx](../../src/components/common/StorageErrorNotice.tsx): l'avviso resta persistente, ma ha un pulsante «Riduci» (nella riga del titolo) che lo trasforma in una barra di una riga: icona + «Modifiche non salvate» + «Riprova» + «Espandi». Stato ridotto solo in memoria (store di modulo + `useSyncExternalStore`, niente localStorage). `isNoticeCollapsed(collapsed, error, successfulSaves)`: la riduzione vale solo per quel tipo di errore e finché non c'è un salvataggio riuscito; errore di tipo diverso o nuovo errore dopo un salvataggio riuscito → di nuovo espanso. Un altro salvataggio fallito con lo stesso errore NON riespande (altrimenti ogni modifica lo riaprirebbe).
- [storage-error-notice.css](../../src/styles/storage-error-notice.css): su mobile (≤56rem) l'avviso sta in basso come su desktop (tolta la regola che lo metteva in alto sopra l'intestazione), `max-height: 50vh` con scroll interno; classe `--compact` (flex, altezza ≤ 3rem), `__header` per titolo + Riduci.
- Stringhe nuove in [en.ts](../../src/i18n/en.ts) / [it.ts](../../src/i18n/it.ts): `storageError.retryShort`, `.collapse`, `.expand`, `.compactTitle`.
- Test: [StorageErrorNotice.test.tsx](../../src/components/common/StorageErrorNotice.test.tsx) (vista compatta, Riduci → compatta con Riprova, Espandi, errore nuovo dopo salvataggio riuscito → espanso, `isNoticeCollapsed`).

## Comandi eseguiti (con risultato)
- `npm test -- --run src/components/common/StorageErrorNotice.test.tsx`: 8 test verdi.
- `npx tsc -b`: 0 errori. `npm run check:delegato -- --base lavoro/affidabilita`: vedi esito in coda al messaggio di consegna.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `src/styles/storage-error-notice.css` (il CSS del solo componente, caricato dal componente stesso), niente `!important`, niente `style={{}}`.
- Elementi toccati: `.storage-error-notice` (avviso espanso e ridotto, `.storage-error-notice--compact`, `.storage-error-notice__header`), visibile su qualsiasi pagina (montato in `App.tsx`), provato in `/sheet/<id>` con `Storage.prototype.setItem` che lancia `QuotaExceededError` e clic su Livello «+».
- Misure con `getBoundingClientRect()` nel browser integrato (dev server su porta 5217). «Prima» = misure del QA di Coord-A (`qa-affidabilita/REPORT.md`, PG diverso ma stesso testo); a 375 prima l'avviso era in alto (y=16) e copriva l'intestazione.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| avviso espanso | 448×222, in basso a sinistra (y 662) | 448×232 (y 652), in basso | 343×308, IN ALTO (y 16-324): copre Menu, tab, Livello | 343×318, IN BASSO (y 478-796): intestazione e Livello liberi |
| avviso ridotto (nuovo) | — | 448×46 (y 839) | — | 343×46 (y 751-796) |

- Il +10 px dell'espanso è il pulsante «Riduci» più alto del titolo. `scrollWidth` a 375 = 375 (nessun overflow orizzontale). A 375 il titolo ridotto «Modifiche non salvate» sta intero (163 px su 163), senza ellissi.
- Screenshot: `storage-notice-riduci-375-espanso.jpg`, `storage-notice-riduci-375-compatto.jpg`, `storage-notice-riduci-1440-compatto.jpg` (in questa cartella; gli scatti del browser integrato possono essere in ritardo di un fotogramma: i numeri fanno fede).

## Da ricontrollare nel browser
- 375 px, `/sheet/<id>` con errore di salvataggio: avviso espanso in basso senza coprire l'intestazione; «Riduci» → barra di una riga; «Espandi» → di nuovo pieno; «Riprova» nella barra.
- 375 px con `PwaUpdateNotice` visibile (stesso bordo inferiore): l'avviso di errore ha z-index maggiore e lo copre in parte (non provato: non compare in dev). Se serve, il CSS del PwaUpdateNotice va spostato in alto di una riga quando c'è l'errore (file fuori ambito).
- 1440 px: avviso ridotto non copre più «Nascondi piano», slot talento, pulsanti «Tira».
- Errore nuovo dopo un salvataggio riuscito: espanso (provato solo da test, non nel browser).

## Non verificato
- Suite completa e lint dell'intero progetto; Playwright del kit (usato il browser integrato).
