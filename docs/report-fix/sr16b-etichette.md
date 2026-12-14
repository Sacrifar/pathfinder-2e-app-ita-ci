# SR16b: etichette dell'arma mentale (Mind Smith)

Esito: entrambi i difetti della revisione di SR16 corretti.

## Modifiche
1. **Titoli dei due ChoiceSet** (media): `choicePrompt()` ([featPlanChoices.ts](../../src/utils/featPlanChoices.ts)) ora mappa «Mind weapon shape» e «Mind weapon damage type (daily)» su `featChoice.mindWeaponShape` / `featChoice.mindWeaponDamage`, aggiunte in [en.ts](../../src/i18n/en.ts) e [it.ts](../../src/i18n/it.ts) («Forma dell'arma mentale», «Tipo di danno dell'arma mentale (giornaliero)»).
2. **Etichette EN spezzate** (bassa): `localizeFoundryOptionLabel` ([featChoiceLabels.ts](../../src/utils/featChoiceLabels.ts)) ha una tabella EN `foundryOptionLabelEn` speculare a quella IT: «One hand, 1d4, agile, finesse», «One hand, 1d6, finesse», «One hand, 1d8», «Two hands, 1d10, reach», «Bludgeoning (club group)», «Piercing (spear group)», «Slashing (sword group)». `getChoiceDisplayValue` e `featSupplementRules.ts` non sono stati toccati.

## Test
`featPlanChoices.stringsIt.test.ts`, nuovo describe «SR16b»: titoli IT/EN, etichette EN complete (4 forme + 3 tipi di danno), etichette IT invariate.

## Comandi
- `npx vitest run featPlanChoices.stringsIt mindSmithWeapon archetypeLabels`: 48/48 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: vedi messaggio di consegna.

## Non verificato
Nessun controllo nel browser (richiesto: niente browser). Suite completa non lanciata (compito del coordinatore).
