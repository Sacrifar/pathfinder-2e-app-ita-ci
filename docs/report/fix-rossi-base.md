# 4 rossi già presenti sulla base (CI 2199754c5)

Branch `claude/fix-rossi-base` da `origin/lavoro/migliorie-6`. Run della CI: 48980916822 (repo `pathfinder-2e-app-ita-ci`).

## Esito

Corretti tutti e 4; i file di test coinvolti sono verdi sul PC.

| Rosso | Causa | Correzione |
|---|---|---|
| `condizioniMaiuscole.altri` | Condizioni di gioco minuscole nelle note dei consumabili e dei talismani | Maiuscole nei due file; la lista degli usi comuni non cambia |
| `equipmentSpellNamesCase` | «volo» 1 → 2 con le Velocità scritte col nome | Lista chiusa a `volo: 2` col motivo: «la Velocità di volo» e «terminare il volo» sono la capacità di volare, non l'incantesimo |
| K16, lettori delle forme | `d89b71012` (One with the Spirits sui Colpi delle forme): `battleFormView` legge le `ItemAlteration` degli effetti accesi | Il codice è giusto. Eccezione dichiarata `NAMED_FOR_EFFECTS`, con tre controlli che la tengono vera |
| `tabelleMano`, `armature\|forgefathersSeal` | `0a49675d2` (Sigillo del Padre delle Forge): artefatto senza prezzo nel catalogo | Il dato è giusto (GM Core non dà un prezzo). Riga nota a cricchetto `RUNE_SENZA_PREZZO` |

## File e comportamento

- `src/data/itemSpells/consumables.ts`: «Privo di Sensi», «Stupefatto 1» (era «istupidito 1», fuori glossario e non visto dalla guardia), «Stordito 1», «Invisibile».
- `src/data/itemSpells/talismans.ts`: «Morente», «Ferito» (anche nei due usi che la guardia non conta).
- `src/data/i18n/equipmentSpellNamesCase.test.ts`: `volo: 2`.
- `src/audit/k16OccorrenzeForme.ts`, `k16OccorrenzeSuite.ts`: eccezione per `ItemAlteration`. Resta rosso se la definizione delle forme (`data/battleForms.ts`) nomina la chiave, se una forma entra nella libreria degli effetti, o se una forma ha una regola che il lettore del tipo di danno applicherebbe.
- `src/audit/tabelleManoLib.ts`: il livello si confronta anche quando il catalogo non ha il prezzo.
- `src/audit/tabelleMano.audit.test.ts`, `tabelleRicalcolo.known.ts`: riga nota del Sigillo; il prezzo della riga deve restare 0.

## Comandi eseguiti

Tutti con `--poolOptions.forks.maxForks=2`.

| Comando | Esito |
|---|---|
| `npm test -- --run` sui due test delle maiuscole | prima 2 falliti, poi 9/9 |
| `vitest … tabelleMano.audit.test.ts` (config audit) | prima 1 fallito, poi 29/29 |
| `vitest … k16Occorrenze.audit.test.ts` (config audit; è il file che esegue `k16OccorrenzeSuite.ts`) | prima il test dei lettori fallito, poi 7/7 |
| `eslint` sugli 8 file toccati | nessun errore |

Dopo l'ultima corsa di K16 è stato tolto solo un cast di tipo inutile in `k16OccorrenzeSuite.ts`.

## Da ricontrollare nel browser

1. IT, scheda con **Enigma-Sight Potion** in inventario, dettagli dell'oggetto: la nota dice «sei Stupefatto 1 per 1d4 round e Stordito 1».
2. IT, **Dreamtime Tea**: «sei Privo di Sensi e fai una domanda».
3. IT, **False Death Vial**: «Ferito aumenta di 1».

## Non verificato

- Suite completa, `check:delegato`, `test:guardie`, `tsc -b`, build: non lanciati.
- Parti 2-4 di K16: il test corretto sta solo nella parte 1.
- Browser: nessuna verifica (regola dei delegati).

## Decisioni

- `ItemAlteration` non è entrata in `PARSED`: non c'è una lista della definizione da cui togliere l'elemento, e una finta avrebbe nascosto un lettore futuro.
- «istupidito» → «Stupefatto», il termine di `translations.ts`.

## Visto di passaggio

- La guardia delle condizioni nei `.ts` non conta «ferito», «invisibile» né «istupidito»: possono rientrare senza rosso.
- Questi 4 test non stanno in `check:delegato` né in `test:guardie`: per questo sono arrivati rossi fino alla CI.
