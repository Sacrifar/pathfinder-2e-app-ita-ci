# Report: audit archetype-testmatrix verde

Branch: `claude/audit-testmatrix-eae6eb`. Esito: `npm run audit:effects` verde (13 file, 42 test). Nessun difetto reale trovato: tutti i finding erano artefatti del test; nessun codice di produzione toccato, `KNOWN_BUGS` resta vuota.

## Per punto
1. **GATE_OTHER x1957**: causa confermata riproducendo il rosso. `archetypeDedications.*` (`featsCount`, e dopo il primo filtro anche `dedicationLevel`, x36) e' contabilita' di tracciamento scritta da `reconcileDedicationTracking` dentro `recalculateCharacter`. Escluso il sottoalbero dal diff del gate di livello (commento nel test).
2. **REMOVE_LEAVES_MEMBERS (Blackjacket, Spellshot) e REMOVE_LOSES_FEATS (Runelord)**: artefatti del test, non difetti.
   - Reactive Striker (Blackjacket), Basic Arcana e Basic Wizard Spellcasting (Spellshot) sono talenti "aggiuntivi" dell'archetipo (`archetypeAdditionalFeats.ts`): contano come suoi solo in slot Archetipo; il test li metteva in slot `class` e il codice (voluto, vedi commento di `isFeatOfArchetype`) li tiene. Ora il test li piazza in slot `archetype`.
   - Tattoo Artist (Runelord, talento di abilita' aggiuntivo): il test lo aggiungeva senza `slotType`, e `isArchetypeSlotFeat` lo prendeva per slot Archetipo. `migrateCharacter` valorizza sempre `slotType` sulle schede reali; il test ora lo imposta (`skill`/`general`/`ancestry`/`class`).
3. **Quarto finding non previsto**, LEVEL_ROUNDTRIP_DIFF x16 su `spellcasting.focusPool.current` (emerso dopo i fix sopra, nascosto nel messaggio): `current` e' stato di gioco, `recalcSpells` lo limita al nuovo max scendendo di livello e non lo rialza (voluto, "preserving current uses"). Escluso solo `current` dal diff del roundtrip, `max` resta confrontato.
4. Report `docs/audit/archetype-testmatrix.md` rigenerato (ora senza finding); riga di `AGENTS.md` per `audit:effects` corretta (non e' piu' "report-only").

## File cambiati
`src/audit/archetype-testmatrix.audit.test.ts`, `docs/audit/archetype-testmatrix.md`, `AGENTS.md` (una riga), questo report, `docs/LEZIONI-AGENTI.md`.

## Comandi
- `npm install` ok; `npm run generate:pf2e-data` (serve nel worktree nuovo, vedi attriti); `npm run audit:effects` verde; `npm run check:delegato -- --base fix/seguiti-audit-2` VERDE (area SALTATA: manca --allow).

## Non verificato
Suite principale (`npm test`) non lanciata: nessun file di produzione toccato. Un coordinatore potrebbe voler un `pf2e-reviewer` sulle 3 esclusioni (motivate nei commenti).

## Attriti del worktree
- Nel worktree nuovo manca `src/data/generated/pf2e-data.generated.js`: `vitest` diretto fallisce; serve `npm run generate:pf2e-data` (`npm run audit:effects` lo fa via `preaudit:effects`). Il comando modifica `public/assets/themes/default/*.json` (ripristinato con git checkout, non committato).
- L'output dell'audit e' ~750k righe: va su file e filtrato con grep (il messaggio del test mostra solo i finding non classificati, 1 riga per codice).
