# SF-scan-it: scansione dei testi italiani (pezzo di SF-L9)

Branch `lavoro/sf-scan-it` (da `lavoro/seguiti-finali`). Test nuovo: [src/i18n/scansioneIt.test.ts](../../src/i18n/scansioneIt.test.ts). `it.ts` non modificato.

## Cosa fa il test

1. **Bloccante, `it.ts` senza distanze in piedi.** Cerca `numero + ft | feet | foot | piedi | piede` (anche `10ft`, `2,5 feet`, `30-foot`, maiuscole, annotazioni Foundry escluse) in tutti i valori di `it.ts`. Eccezioni in `FT_ECCEZIONI` (chiave → motivo, oggi vuota; un'eccezione che non serve più fa fallire il test).
2. **Rapporto non bloccante, IT identico all'EN.** Stringhe di `it.ts` uguali a `en.ts` con più di 2 parole (segnaposto `{x}` esclusi). Lista con `SCAN_IT_REPORT=1 npx vitest run src/i18n/scansioneIt.test.ts`. Eccezioni in `IDENTICHE_ECCEZIONI`.
3. **Rapporto non bloccante, «ft» nei `src/data/i18n/*.it.json`.** Conteggio per file in console (lista con `SCAN_IT_REPORT=1`).

## Esiti sullo stato attuale

- `it.ts`: **0 distanze in piedi** (le chiavi `unit.ft`, `*.feet`, `monk.ft` valgono già «m»). Test verde senza correzioni.
- Identiche all'EN: **1 caso** (`biography.birthplacePlaceholder`, «Magnimar, Sandpoint, Westcrown...», nomi propri di Golarion): messo in eccezione motivata. Nessun altro testo non tradotto lungo più di 2 parole.
- JSON italiani: **6 stringhe** con «piede», tutte in `spells.it.json`, tutte nella forma «Area 1 piede cubo» (aree di incantesimo). Non toccate (task: solo rapporto); da decidere se diventano «30 cm cubo» o restano.

## Prova

Aggiunta a mano in `it.ts` di `'prova.ft': 'velocità 30 ft'`: test rosso con `prova.ft: «30 ft» in «velocità 30 ft»`; riga tolta, `it.ts` ripristinato (`git diff` vuoto).

## Da segnalare

- [docs/GLOSSARIO-IT.md](../GLOSSARIO-IT.md) righe 10 e 136 dicono ancora «Le unità restano in piedi: "30 ft"» e «Unità: "25 ft" con spazio (it)», in contrasto con la decisione utente 2026-11-15 (metri, 1,5 m = 5 ft) e con la riga 185 (distanze in metri). Non è nei miei file: da aggiornare dal coordinatore.
- Il test non copre numeri scritti a lettere («cinque piedi») né «ft» senza numero davanti.

## Verifiche

- `npx vitest run src/i18n/scansioneIt.test.ts`: 9/9 verdi (vedi report finale per check:delegato).
