# Lotto A: talenti che concedono un talento a scelta

Implementati: Signature Synergy, Spell Trickster Dedication (`src/data/featSupplementRules.ts`, test in `src/utils/grantedFeatChoiceLotA.test.ts`, 4 test verdi).
In whitelist (`docs/audit/overrides/textchoices.json`): Cascade Bearer's Flexibility, Boundless Reprisals.

## 1. Signature Synergy (liv 14)
Frase: "You gain one evolution feat from the following list: Airborne Form, Burrowing Form, Ever-Vigilant Senses, Hulking Size." Le regole Foundry erano vuote, nessuna gestione nel codice (grep per nome/slug/`_id` AiDelwfA0uVT2lN3).
Fix: ChoiceSet con 4 uuid + GrantItem. Test: opzioni esattamente quelle 4; scelta in `feats[].choices` dopo scendere a L5 e risalire a L14.
Non modellato: "livello da summoner = livello personaggio - 4" per i prerequisiti (il testo elenca solo quattro talenti, non si filtra).

## 2. Cascade Bearer's Flexibility (liv 6): whitelist
Frase: "Until the end of your turn, you gain a single spellshape feat from the druid class or the wizard class..." (1/giorno, requisito: non hai ancora agito nel turno). Scelta al tavolo, nessun talento permanente: nessun selettore.

## 3. Spell Trickster Dedication (liv 2)
Frase: "Choose up to two 4th-level spell trickster archetype feats for which you meet the spell-casting prerequisite. You gain those feats, ignoring their level prerequisite."
Fix: due ChoiceSet (flag `spellTricksterFeatA/B`) sui talenti archetipo spell trickster di livello <= 4 (Dedication escluso) + due GrantItem. Test: opzioni tutte di 4° livello (Agile Hand, Shining Arms presenti, Smoldering Explosion no); i due talenti concessi restano dopo cambio livello.
Limiti: "fino a due" è reso come due scelte; il prerequisito "ability to cast X" non è controllato; non si impedisce di scegliere lo stesso talento due volte. Prompt italiani aggiunti in `en.ts`/`it.ts` e mappati in `featPlanChoices.ts`.

## 4. Boundless Reprisals (liv 20): whitelist
Frase: "At the start of each enemy's turn, you gain a reaction you can use only during that turn for any reaction from a fighter feat or class feature." Reazione extra usata al tavolo, nessuna scelta permanente.

## Da ricontrollare nel browser
- Scheda con Summoner Dedication + Signature Synergy a L14 (1440 e 375 px): lo slot mostra "Scegli un talento di evoluzione" con 4 opzioni.
- Scheda con Spell Trickster Dedication a L2: due scelte, i due talenti compaiono tra i talenti concessi.
