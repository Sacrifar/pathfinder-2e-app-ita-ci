# Report SF2 basse L-m (concessioni del Comandante: slug / _id e livello)

Branch `lavoro/sf2-basse-lm` (da `lavoro/seguiti-finali-2`). Nessun push.

## Esito
Fatto. Stessa regola di L-k (Exemplar/Taumaturgo) applicata a `ensureCommanderShieldBlock`.

## Modifiche
`src/utils/commanderSimpleFeats.ts`: `COMMANDER_GRANTS` ha ora `ids` (slug + `_id` Foundry, verificati nei JSON: Shield Block `jM72TjJ965jocBV8`, Lengthy Diversion `HEBXaS656MZTiWFu`, Battle Medicine `wYerMk6F1RZb0Fwt`). In `ensureCommanderShieldBlock`:
- `covered` = esiste una voce diversa dalla concessione, con slug o `_id` del talento e `level <= livello della concessione` (per Lengthy Diversion e Battle Medicine il livello della concessione è quello del talento genitore, come già prima).
- `want && !has && !covered` → concessione aggiunta; `want && has && covered` → la voce concessa (derivata) viene tolta; `!want && has` → tolta; livello disallineato → riallineato (solo se non coperta). Una copia manuale più alta resta in elenco (builder-mode: nessuna voce cancellata per livello).
- Idempotente (stesso oggetto se nulla cambia).

## Test (nuovi, `commanderSimpleFeats.test.ts`)
Shield Block per `_id` → nessuna seconda voce (stesso oggetto); manuale al 10 → concessione al 1, copia conservata, idempotente; manuale al 10 per `_id` a livello 2 → concessione attiva, 2 voci; copia a livello 1 (slug e `_id`) → nessun doppione; concessione già presente + copia propria a livello <= concessione → voce concessa tolta, idempotente; Battle Medicine per `_id` al livello del genitore → nessun doppione, copia al 10 con genitore al 2 → concessione al 2 e copia conservata; Lengthy Diversion per `_id` → nessun doppione.
In rosso prima del fix: 6 su 11 rossi (lanciato prima di modificare il codice); dopo il fix 11/11.

## Comandi
- `npx vitest run commanderSimpleFeats + clearFeatSlotConfirm + featSlotUsage`: 47/47.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc 0 errori, eslint 0 su 2 file; area saltata: nessun `--allow`).

## Non verificato
- Suite completa (spetta al coordinatore); nessuna prova nel browser (modifica di sola logica di concessione).

## Da ricontrollare nel browser
- Comandante con Shield Block preso a mano al livello alto: a livello 2 una sola voce Shield Block attiva (la concessione), la copia manuale resta in elenco.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento (già segnalato in L-k): lo schema «ensure…» con `covered`/`want`/`has` è ora in 3 punti (Exemplar, Taumaturgo, Comandante). Un helper comune `ensureGrantedFeat({ grant, ids, level, want })` con test condivisi lo unificherebbe; NON creato qui per non toccare i file di L-k.
