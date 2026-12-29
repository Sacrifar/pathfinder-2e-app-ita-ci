# SR1: rune del Runefabbro in italiano (B422)

**Esito**: fatto. Tutte le rune con invocazione hanno ora il testo italiano (38 voci aggiunte; le 6 di B212 restano). Il registro parlava di 34: in realtà le rune senza traduzione erano 38 (44 rune, 6 già tradotte).

## Ambito
Il modale del Runefabbro mostra solo l'**invocazione** della runa (`getRuneInvocation`), tramite la tabella `RUNE_INVOCATION_IT` in `src/data/runesmithRunesIt.ts`. I campi `passive`, `heightened`, `usage` del catalogo non sono mostrati da nessuna parte (verificato con grep), quindi non li ho tradotti. Se in futuro verranno mostrati serve una tabella analoga.

## File
- `src/data/runesmithRunesIt.ts`: +38 voci, commento di testata aggiornato (non è più un campione).
- `src/data/runesmithRunesIt.test.ts` (nuovo): per ogni runa con invocazione, traduzione italiana non vuota, diversa dall'inglese, nessuna chiave orfana, nessun termine di gioco inglese rimasto.
- `src/utils/classModalTextsB212.test.ts`: il test "ripiego sull'inglese" cercava una runa senza traduzione (ora non ne esistono); usa una runa finta futura. Titolo del describe senza "sample".
- `src/data/runesmithRunes.ts`: non modificato (nessuna traduzione mancante lì).

## Comandi
- Prima: `npx vitest run src/data/runesmithRunesIt.test.ts` rosso (38 id mancanti elencati).
- Dopo: `npx vitest run src/data/runesmithRunesIt.test.ts src/utils/classModalTextsB212.test.ts src/utils/runesmithTrace.test.ts` 16/16 verdi.
- `npx vitest run src/components/desktop`: 33 file, 236 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (tsc, eslint, i18n allineate, dati intatti). Area saltata (nessun `--allow`).

## NON verificato
- Suite completa del repo (la lancia il coordinatore).
- Render nel browser del modale Runefabbro in italiano.

## Termini dubbi (nessuno nuovo introdotto: usati equivalenti già presenti)
- "Incapacitazione" (tratto incapacitation, Rovan): nessun equivalente trovato nell'app; scelta provvisoria.
- "tratto morte" (Ochygholl, death): non verificato il termine esatto dei tratti IT.
- "non sottile" (incantesimo non subtle, Oraloq): "Sottile" è nell'app per Furto Sottile, ma il tratto degli incantesimi non l'ho trovato.
- "Riposizionare" non usato; "Preparare" (Ready) per Nesh, "Passo/Colpo/Muoversi/Cercare/Volare" come nelle azioni dell'app.
- Distanze lasciate in "ft" come nel catalogo e nel resto dell'interfaccia; "Punti Ferita" per HP.
- "velocizzato", "rallentato", "prosciugato", "condannato", "occultato", "impreparato", "accecato", "pietrificato", "trattenuto" da `translations.ts`.

## Da ricontrollare nel browser
1. Scheda Runefabbro (lingua IT), aprire il modale Runefabbro, tab con repertorio: nell'elenco delle rune invocate e tracciate l'invocazione di una runa di 9° e una di 17° livello (es. Cruonign, Ochygholl) deve essere in italiano, senza testo inglese.
2. Una runa diacritica (es. Ur-) nel repertorio: testo italiano.
