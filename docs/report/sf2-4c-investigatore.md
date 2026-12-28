# sf2 lotto 4c: gruppo Investigatore / Spadaccino / Inventore

## Esito
Fatto. Branch `lavoro/sf2-4c-investigatore` (base `lavoro/seguiti-finali-2`), un commit `fix(talenti-attivi-4c):`. Niente push, niente merge.

## File e comportamento
Ogni lettura di `character.feats` che decide «il PG ha il talento / ne applica l'effetto» ora passa dai lettori di `src/utils/featSlotUsage.ts` (import relativo, nessun nuovo ciclo). Nessuna regola di gioco cambiata: spariscono solo effetti di talenti inattivi (slot `archetype` con Archetipo Gratuito spento) o non ancora presi (livello voce > livello PG). Le voci restano in `character.feats`.

| File | Letture migrate | Lettore |
|---|---|---|
| `investigatorDeviseStratagem.ts` | 9 (`hasFeat`, Investigator Expertise, Known Weaknesses, Shared Stratagem, Strategic Assessment, Certain Stratagem, Exploit Blunder, Detective's Readiness, scelta di Empiricism) | `getEffectiveFeats` |
| `investigatorMethodology.ts` | 2 (Alchemical Discoveries: fiale e formule) | `getEffectiveFeats` |
| `investigatorPursueALead.ts` | 10 (Investigator Expertise, Detective's Readiness, 8 rilevatori) | `getEffectiveFeats` |
| `investigatorVials.ts` | 5 (Alchemical Discoveries, Athletic Strategist, Takedown Expert, Just One More Thing, Investigator Expertise; un solo calcolo `effectiveFeats` nella funzione situazionale) | `getEffectiveFeats` |
| `swashbucklerPanache.ts` | 10 rilevatori | `getEffectiveFeats` |
| `swashbucklerStrike.ts` | 1 (`hasFeat`, usato anche da `hasSwashbucklerFeat`) | `getEffectiveFeats` |
| `inventorWeapon.ts` | 4 (Manifold Modifications, Boost Modulation, Persistent Boost, Megaton Strike) | `getEffectiveFeats` |
| `inventorActionDamage.ts` | 1 (`owns`) | `getActiveFeats`: la funzione ha gia' il proprio controllo `f.level <= character.level`, non filtrato due volte |

Totale: 41 letture a `getEffectiveFeats`, 1 a `getActiveFeats`. Nessuna lettura lasciata sul grezzo (nessun marcatore `// feats-grezzo`). Correzione del primo report: gli altri file sono modali, tiri e pannelli, ma `inventorWeapon.getActiveWeaponModifications` E' raggiunta dal ricalcolo: `recalcMovementSenses.ts:227` chiama `getEffectiveArmorPenalties`, poi `applyHeavyConstruction`, `hasActiveHeavyConstruction` e `getActiveWeaponModifications` (`inventorArmor.ts:23`); `pf2e-math.ts` ed `encumbrance.ts` passano da `getEffectiveEquippedArmor`. Anche `inventorConstruct.ts:97` la chiama.
- Scelta voluta (correttivo): la modifica del livello 8 (Manifold Modifications) resta su `getEffectiveFeats`, non `getActiveFeats`. `m.level <= character.level` e' il livello dello slot della modifica; il livello della voce del talento e' un controllo diverso (invariante del builder: voce sopra il livello corrente resta in `feats` ma non da' nulla; scendendo di livello la seconda modifica iniziale sparisce, risalendo torna). Nel ricalcolo gli altri lettori fanno `getActiveFeats(...).filter(f => f.level <= character.level)` (es. `recalcMovementSenses.ts:316`), cioe' lo stesso risultato. Commento aggiunto sulla funzione.
- Test sul percorso del ricalcolo (nuovo, `inventorArmor.test.ts`, describe «Heavy Construction in the level 8 slot»): Heavy Construction nello slot di livello 8 con `recalculateCharacter` e penalita' di velocita' dell'armatura. Con la voce di Manifold Modifications a livello 8 la velocita' scende di 5 piedi; senza la voce no; con la voce di livello 10 e PG di livello 8 non conta (conta a livello 10); in slot archetipo con Archetipo Gratuito spento non conta. Mutazione a mano: lettura grezza `(character.feats ?? [])` al posto di `getEffectiveFeats` -> 2 test rossi; ripristinato, verdi.
- Segnalazione fuori gruppo: `classFeatureChoices.ts:147` (stessa condizione, elenco delle modifiche come privilegi di classe) usa `getActiveFeats` senza filtro sul livello della voce: con voce di livello 19 e PG di livello 8 l'elenco include la modifica di livello 8 mentre `getActiveWeaponModifications` no. File non del gruppo, non toccato.

`rawFeatsReads.audit.test.ts`: tolte da `PENDING_BY_BATCH` (lotto 4c) le 8 righe `inventorActionDamage`, `inventorWeapon`, `investigatorDeviseStratagem`, `investigatorMethodology`, `investigatorPursueALead`, `investigatorVials`, `swashbucklerPanache`, `swashbucklerStrike`. Non toccato altro.

Test nuovo: `src/utils/investigatorGroup.activeFeats.test.ts` (67 test): 26 rilevatori booleani x (a) slot archetype con Archetipo Gratuito spento/assente -> falso, acceso -> vero, slot di classe -> vero; (b) voce di livello 6 con PG di livello 4/5 -> falso, a livello 6 -> vero, voce ancora in `character.feats`. Piu' effetti numerici reali: bonus Pursue a Lead, Detective's Readiness sui TS, scelta di Empiricism, fiale/formule di Alchemical Discoveries, Athletic Strategist, modificatori situazionali (Takedown Expert, Just One More Thing), modificatori di Strike dello stratagemma, Deadly Grace / Flamboyant Cruelty / Bleeding Finisher, Megaton Strike, Boost Modulation, Persistent Boost, Manifold Modifications, Megavolt (talento reale dal loader).

Mutazione a mano: rimesso `(character.feats ?? [])` al posto di `getEffectiveFeats(character)` / `getActiveFeats(character)` in tutti gli 8 file (replace_all, poi ripristino da copia): tutti i 67 test diventano rossi. Ripristinato, 67 verdi.

Fixture esistenti: nessuna riallineata (tutti i test esistenti dei file verdi senza modifiche).

Regole di gioco: nessun dubbio, nessuna modifica alle regole; nessun manuale consultato.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-4c-investigatore lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` su 23 file (nuovo test, test dei file toccati e di chi li importa: inventorActionDamage/Armor/Construct/LightMortar/OffensiveBoost/Overdrive/Unstable/Weapon, investigatorDeviseStratagem/Methodology/Vials, swashbucklerFixes/Panache/StylishTricks, InventorInvestigatorModals, esoterica, situationalToggles(+orphans, coverage audit), specializationSkills, rawFeatsReads.audit, importCycles): 23 file, 252 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: VERDE (esito riportato da riserva-n6 nel rapporto del workflow, docs/report/sf2-4c-workflow.md).

## Non verificato
- Suite completa (non richiesta). Browser non aperto.
- `grep` per altri importatori fuori da `src/utils` fatto solo per i simboli principali; i test dei modali Inventore/Investigatore sono verdi.

## Da ricontrollare nel browser
- Scheda Investigatore con Archetipo Gratuito spento e un talento Investigatore preso in slot archetipo (es. Known Weaknesses): nel modale Investigatore il talento risulta non posseduto; riacceso l'Archetipo Gratuito torna posseduto.
- Scheda Spadaccino con Flamboyant Cruelty / Deadly Grace preso a livello superiore al livello del PG: nel pannello situazionale dei tiri di arma non compaiono i modificatori finche' non si sale al livello del talento.
- Scheda Inventore con Megaton Strike o Persistent Boost in slot archetipo con Archetipo Gratuito spento: nessun dado extra nel danno dell'arma innovazione.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: la prova «test rosso se rimetti il lettore sul grezzo» si fa a mano (copia, replace_all, ripristino) per ogni gruppo -> uno script `scripts/mutate-feats-readers.mjs` che sostituisce `getEffectiveFeats(character)`/`getActiveFeats(character)` con `(character.feats ?? [])` in un elenco di file e rilancia il test indicato, ripristinando i file, eviterebbe il lavoro ripetuto in ogni lotto 4c.
- Nessuna lezione nuova. Nota: `generate:pf2e-data` in background e' lento (oltre 2 minuti); prima della notifica di fine i file `.js` generati non esistono ancora e i test falliscono con «Failed to load url ./data/generated/pf2e-data.generated.js».
