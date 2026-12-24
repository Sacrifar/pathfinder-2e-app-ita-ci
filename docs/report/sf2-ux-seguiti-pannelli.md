# SF2-UX seguiti L11 e L6 (pannelli desktop)

## Esito
Fatto. Branch `lavoro/sf2-ux-seguiti-pannelli` (da `lavoro/seguiti-finali-2`), un commit. Nessun CSS toccato. Coordinatore: Coord-A.

## File e comportamento
- [SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx)
  - `defaultRankOpen`: dal livello 11 si apre il rango più alto; se il più alto è il 10 (lanciatori completi L19-20, un solo slot) si apre anche il 9. Fino al livello 10 e per i trucchetti tutto resta aperto come prima.
  - `rankMap`: lo storage `pf2e-spell-rank-open` non è più riletto e interpretato a ogni render quando lo stato appartiene a un altro personaggio: `useMemo` per `character.id` (`storedRankChoices`); lo stato aggiornato con il clic continua a vincere per il personaggio corrente.
- [WeaponsPanel.tsx](../../src/components/desktop/WeaponsPanel.tsx): con rango Non addestrato (nessun badge attivo) il contenitore `.proficiency-badges` ha `role="group"`, `title` e `aria-label` = `t('proficiency.untrained')` (chiave già esistente, IT «Non addestrato»). Senza regressioni per gli altri ranghi (i badge attivi hanno già il loro title). Nessuna chiave i18n nuova.

## Test
- [SpellsPanel.rankCollapse.dom.test.tsx](../../src/components/desktop/SpellsPanel.rankCollapse.dom.test.tsx) (happy-dom): 11 test (erano 6).
  - L20 a ranghi 1-10 reali: aperti 10 e 9, chiusi 1-8, contatori visibili; un clic apre il rango scelto senza chiudere gli altri. L18 (più alto 9): solo il 9.
  - Mago (preparato, `renderPreparedSlotGroup`): L20 apre 9 e 10; L11 solo il 6, un clic sul 2 lo apre.
  - Voce archetipo (chiave `a:wizard-dedication:<rango>`): solo il rango più alto della voce aperto da L11, comprimibile, scelta salvata con la chiave giusta.
  - Scelta esplicita sopravvive a L11 → L10 → L11 (aperto il 2 e chiuso il 6 restano tali; il rango 1 torna al predefinito).
  - Per personaggio: tornando al primo personaggio dopo un altro, la sua scelta torna.
  - Storage non riletto a ogni render dello stesso personaggio (spia su `Storage.prototype.getItem`, ripristinata nel `finally`).
- [WeaponsPanelLabels.test.tsx](../../src/components/desktop/WeaponsPanelLabels.test.tsx): 6 test (erano 5).
  - Lega con render vero (niente più ricerca sul sorgente): Inventore L15 con Manifold Alloy e arma innovazione → etichetta d20 con «(ferro freddo + argento)» in IT e «(cold iron + silver)» in EN. L'arma passa per `applyWeaponInnovation` → `innovationMaterials` (letto in `strikeData.ts:184`).
  - Bonus negativo con arma da guerra forzata nella fixture (Mago For/Des 6 con Longsword impugnata, non addestrato): l'etichetta di quell'arma finisce con ` -N`, mai `+-`. Non dipende più dagli attacchi presenti per caso.
  - Non addestrato: Mago L1, 2 contenitori su 4 (da guerra, avanzate) con `title` e `aria-label` «Non addestrato»; gli altri 2 senza etichetta.
- Reset: `localStorage.clear()` in `beforeEach`/`afterEach`, spia ripristinata con `mockRestore`, stub globali con `vi.unstubAllGlobals()` (già presente).

## Comandi eseguiti
- `npx vitest run src/components/desktop/SpellsPanel.rankCollapse.dom.test.tsx` → 11/11 verdi (prima, a ranghi 1-10, la regola vecchia lasciava il 9 chiuso).
- `npx vitest run src/components/desktop/WeaponsPanelLabels.test.tsx` → 6/6 verdi.
- `npx tsc -b` → pulito. `npx eslint` sui 4 file → pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → ESITO: VERDE (area saltata: nessun `--allow`; nessun CSS cambiato).

## Non verificato
- Nessun browser: aspetto reale e lettore di schermo non provati. Suite completa e `test:all`: spettano al coordinatore.

## Da ricontrollare nel browser
- Scheda → Incantesimi di un Mago/Stregone L20 (1440 e 375): aperti i ranghi 9 e 10, chiusi 1-8; L11: solo il 6. Il 10, con un solo slot, ha il contatore 1/1 leggibile.
- Scheda → Armi: un personaggio con arma da guerra non addestrata (es. Mago): il badge row «Da guerra» non ha lettere accese e il tooltip sul contenitore dice «Non addestrato».

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: nessuno.
