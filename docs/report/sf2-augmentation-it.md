# sf2-augmentation-it — etichette IT delle sotto-scelte delle migliorie dell'Automa

Branch `lavoro/sf2-augmentation-it` (da `lavoro/seguiti-finali-2`).

## Esito
Il select del Piano per le sotto-scelte di Lesser/Greater Augmentation non mostra più in italiano le chiavi Foundry umanizzate («Magical Resistance All», «Magical Resistance Increase»). Ora usa la stessa tabella talento+scelta (`FEAT_CHOICE_IT`) già usata negli atomi `enhancement:*`, quindi pannello Difesa, atomi e select dicono la stessa cosa.

## Modifiche
- `src/utils/featChoiceLabels.ts`: `localizeFoundryOptionLabel` risolve
  - le 5 etichette `PF2E.SpecificRule.Automaton.Enhancement.*` (MagicalResistanceAll/Increase, ArcaneLocomotionClimbSpeed/SwimSpeed/IncreaseSpeed) tramite `featChoiceLabel(...)` (solo IT; EN invariato, resta la chiave umanizzata);
  - i tipi di velocità `PF2E.Actor.Speed.Type.{Land,Fly,Swim,Climb,Burrow}` (scelta di Locomozione Arcana stessa, Scalata/Nuoto) tramite `situational.speedType.*` (EN uguale a prima: Climb/Swim/Fly/Land).
- `src/utils/choiceLabel.ts`: aggiunta `'arcane-locomotion:swim': 'Nuoto'` a `FEAT_CHOICE_IT`.
- Test nuovo `src/utils/automatonEnhancementLabels.test.ts` (4 test): Automa L10 con Resistenza Magica scelta «increase»: in IT le opzioni sono «Tutte le resistenze» / «Resistenza aumentata», senza «Magical Resistance», «Increase» né «All»; EN invariato; Greater Augmentation su Locomozione Arcana (Nuoto / Velocità aumentata, EN invariato); Locomozione Arcana (Scalata, Nuoto / Climb, Swim).
- Non servono chiavi nuove in `en.ts`/`it.ts` (riuso di chiavi esistenti).

## Altre migliorie con lo stesso meccanismo
- Automaton Lore (sotto-scelta abilità Arcano/Artigianato): già tradotta (etichette `PF2E.Skill.*`), verificato: opzioni «Arcano», «Artigianato».
- Greater Augmentation: stesse tabelle, coperte dal test.
- Il resto delle migliorie ha solo la scelta della miglioria (nome del talento già localizzato).

## Decisioni terminologiche
Nessun termine nuovo: riuso di GLOSSARIO-IT (riga «scelte dei talenti Automa»: «Tutte le resistenze», «Resistenza aumentata», «Velocità aumentata», «Scalata») + «Nuoto» (come `choiceLabel.ts` / `situational.speedType.swim`). Non ho usato «Tutti i tipi»/«Aumento» del brief per restare coerente con la decisione già in glossario e con gli atomi.

## Comandi
- `npx vitest run` su choiceLabel, automatonEnhancements, automatonEnhancementLabels, featChoiceLabels.armor, useRollAtomFormatterEnhancement, PlanChoiceSummary.automaton.dom, featPlanChoices*: 20 file, 150 test verdi.
- `npx eslint` sui 3 file: 0; `npx tsc -b`: 0 errori.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (area saltata: manca `--allow`).

## Non verificato
Suite completa; browser (nessun dev server avviato).

## Da ricontrollare nel browser
Automa L9/L10 IT con Resistenza Magica + Potenziamento Inferiore → Resistenza Magica: la sotto-scelta nel select del Piano mostra «Tutte le resistenze» / «Resistenza aumentata», non troncata in modo illeggibile; Difesa → Resistenze invariata (Gelo 5 / 6 a L10). Locomozione Arcana: select «Scalata / Nuoto». Osservazione minore del QA (sotto-scelta con la stessa etichetta «Potenziamento Inferiore — Scelta» della scelta principale) NON toccata: fuori dal brief.

Lezione nuova: nessuna.
