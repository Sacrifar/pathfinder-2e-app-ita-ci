# fix-lingua-oracolo

Branch `fix/lingua-oracolo` (da `test/controlli-audit`).

## Esito
1. Chiuso. 2. Chiuso. Decisione utente 2026-11-13: forma uniforme "Vincolato dalla Maledizione" (come tratto, descrizioni e altre etichette).

## Stringhe prima -> dopo
- `src/i18n/it.ts` `oracle.curseboundValue`: "Valore Cursebound" -> "Valore Vincolato dalla Maledizione"
- `oracle.useCurseboundAbility`: "Usa Abilità Cursebound" -> "Usa Abilità Vincolata dalla Maledizione"
- `oracle.curseboundFeats`: il refuso "Feast Cursebound" -> "Talenti Vincolati dalla Maledizione"
- `OracleModal.tsx:472`: "(Major Curse)" -> "(Maledizione Maggiore)" (ramo it)
- `OracleModal.tsx:475`: "(Extreme Curse)" -> "(Maledizione Estrema)" (ramo it)

## Altri file
- `docs/GLOSSARIO-IT.md`: voce Cursebound/Major Curse/Extreme Curse e regola nell'elenco dei termini vietati.
- `src/i18n/glossario-vietati.json`: regola `cursebound`. Nessuna whitelist: le occorrenze nei `*.it.json` sono dentro `@UUID[...]` (ignorate dal motore).
- `src/i18n/glossarioVietati.test.ts`: caso con tre stringhe che scattano e le forme corrette che non scattano.

## Comandi
- `npx vitest run src/i18n src/data/i18n`: verde.
- `npm run check:delegato`: vedi messaggio finale.

## Da ricontrollare nel browser
Modale Oracolo (desktop e mobile), tab Maledizione: etichetta del valore, pulsante "Usa Abilità ...", titolo dei talenti, tooltip di sblocco sui segmenti 3 e 4 ("Sblocca: Liv. 11 (Maledizione Maggiore)", "Liv. 17 (Maledizione Estrema)"). Attesi: nessun testo inglese, forma "dalla" coerente ovunque, nessun a capo storto.
