# SR21: innati per tradizione + strisce focus duplicate

Esito: punti 1 e 2 corretti con test; punto 3 analizzato (nessun difetto dell'app, vedi sotto). Branch di base `lavoro/seguiti-registro` (91acc66a).

## Punto 1: strisce innati per tradizione (Guerriero 10, Perfect Ki Expert)
- Causa: `innateStatsMatchHeader(character)` confrontava il grado dell'intestazione (neutra, addestrata Car) col grado innato SENZA tradizione, quindi restava `true` anche quando l'innato occulto era esperto per Perfect Ki; `showInnateStrip` restava falso e si vedeva solo l'intestazione generica.
- Fix: `innateStatsMatchHeader(character, entries?)` ([innateSpellStats.ts](../../src/utils/innateSpellStats.ts)) accetta le voci innate: l'intestazione coincide solo se OGNI voce con Carisma ha il grado dell'intestazione (le voci con altra caratteristica sono saltate). [SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx) (`showInnateStrip`) passa `innateSpells`. `getInnateStripRows` già raggruppava per grado: nessuna modifica.
- Regola (Player Core p.298/403): grado per fonte; Perfect Ki alza solo l'occulto.
- Prove: `innateSpellStats.test.ts` (describe «SR21»): PG con retaggio Felino Liminale (occulto) + background zodiac-bound (divino) + Perfect Ki Adept/Expert al 10°: occulto esperto, divino addestrato; `innateStatsMatchHeader` false con le voci, true senza (comportamento di prima); solo-divino true; voci Int ignorate. `spellPanelStats.test.ts`: due righe (occulta esperta `Car+14`/CD `10+Car+14`, divina addestrata `Car+12`). Il test Monaco 10 esistente (Qi Spells, gradi uguali) resta con UNA riga. Striscia e finestra dadi usano `getSpellcastingStats({kind:'innate',tradition})`: stessi numeri.

## Punto 2: strisce focus duplicate
- Causa: `getFocusStatsGroups` raggruppava per id fonte (`focus-feat:Perfect Ki Adept` ed `Expert` = due gruppi identici).
- Fix ([spellPanelStats.ts](../../src/utils/spellPanelStats.ts)): fonti con stessa firma (tradizione + caratteristica + grado) condividono il gruppo; la chiave resta quella della prima fonte; niente incantesimi doppi.
- Prova: test «SR21 punto 2»: Guerriero 10 con Blessed One + Student of Perfection + Perfect Ki Adept/Expert → un solo gruppo occulto (Sag, esperto); nessuna coppia di gruppi con la stessa firma. Blessed One (Car) + Holy Bloom (Sag) restano due righe.

## Punto 3: Awakened Jewel (analisi)
- Conclusione: NON è un difetto dell'app. Sonda temporanea (poi cancellata) + test fisso `innateSpellStats.test.ts`: `recalculateCharacter` produce l'innato occulto da `choiceMap.spell` e da `choices[0]`, con `featId` sia `_id` sia slug. La UI salva con `getSpellSelections(...).key` (`featPlanChoices.ts`, chiave sintetica `spell` = `SINGLE_SPELL_KEY`), la stessa che `getAllInnateSpellsForCharacter` legge.
- Ipotesi per l'osservazione del QA (seed): innato duplicato dal retaggio Felino Liminale (stesso Detect Magic, i duplicati si fondono per `spellId` nel ricalcolo e la riga è una) oppure seed senza `source`/slot; non verificabile senza il JSON del QA.

## File cambiati
`src/utils/innateSpellStats.ts`, `src/utils/innateSpellStats.test.ts`, `src/utils/spellPanelStats.ts`, `src/utils/spellPanelStats.test.ts`, `src/components/desktop/SpellsPanel.tsx` (una riga), questo report.

## Comandi
- `npx vitest run src/utils/innateSpellStats.test.ts src/utils/spellPanelStats.test.ts`: 38 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: vedi messaggio finale.

## NON verificato
Suite completa; browser; il JSON QA originale del Guerriero 10 (ricostruito con retaggio+background nei test).

## Da ricontrollare nel browser
- Guerriero 10 (Blessed One + Student of Perfection + Perfect Ki Adept/Expert, retaggio Felino Liminale, background Legato allo Zodiaco / Drago del Sottosuolo), tab Incantesimi → Innati: due strisce «Incantesimi innati (Occulto)» esperta +18/CD 28 e «(Divino)» addestrata +16/CD 26 (valori con Car del PG); a 1440 e 375 px.
- Stesso PG, tab Focus: una sola striscia «(Occulto) Sag … Esperto» (non due identiche).
- Monaco 10 con Qi Spells + Perfect Ki: Innati una sola striscia.
