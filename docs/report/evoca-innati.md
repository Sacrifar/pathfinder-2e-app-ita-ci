# Evoca… dagli incantesimi innati e tab Pet

Branch `claude/evoca-innati` (base `origin/lavoro/aura-copertura` 796b7af47). Coordinatore: Coord-A (`local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`). Tipo: implementazione.

## Esito
Finito. Taren-like (Silfo, liv. 13, talento Summon Air Elemental `569SxRBvTCDiHlbW`): la tab Pet compare e la riga innata di Summon Elemental ha «Summon…» che apre il selettore con rango 5 e solo elementali dell'aria.

## Regola implementata (frase della description del talento)
«Once per day, you can cast Summon Elemental as a 5th-rank primal innate spell, but the elemental summoned must be an air elemental.» Stessa frase (elemento diverso) per Earth, Fire, Water, Metal, Wood: registro `innateSpellSourcesAncestry.ts`, tutti con `heightenedRank: 5`.

## Modifiche
- `src/utils/summonRules.ts`: `getInnateSummonLaunch({ spell, heightenedRank, source })` -> `{ rule, rank, rankFixed, element? }`. Il rango e' `heightenedRank` della riga (altrimenti il rango dell'incantesimo, almeno `minRank`); l'elemento si ricava dal nome della fonte salvato nella riga («Summon Air Elemental (Evocare ...)») solo per le regole con `elementChoice`.
- `src/components/desktop/SummonPickerModal.tsx`: tre prop nuove (modale e contenuto): `fixedElement` (parte scelto e il menu e' disabilitato), `lockRank`, `lockSpell` (menu disabilitati). Senza le prop il comportamento non cambia (SpellRow resta com'era).
- `src/components/desktop/SpellsPanel.tsx`: la riga innata mostra «Summon…» (stesse chiavi `summon.cast` / `summon.castTitle` di SpellRow, nessuna stringa nuova) quando `getInnateSummonLaunch` riconosce l'incantesimo; un solo selettore a livello di pannello (`innateSummon`). Il pulsante apre il selettore e non consuma l'uso (come in SpellRow: «Cast» resta separato). L'evocazione confermata passa dallo stesso `confirmSummonIfOpen` / `addSummon` e finisce nella tab Pet.
- `src/utils/sheetTabs.ts`: `hasSummonSpell(character, spellLookup?)` e `hasCompanionSource(character, lookup?, spellLookup?)`. Pet visibile se ha almeno un incantesimo di evocazione lanciabile ora tra: righe innate (spazio per `getInnateSummonLaunch`), repertorio e `heightenedSpells` dei soli spontanei, slot preparati, focus. Le righe innate gia' escludono i talenti sopra il livello (ricalcolo); la lista `knownSpells` di un preparatore (libro/spellbook) NON conta, solo cio' che e' preparato. Il lookup spell e' iniettabile; il predefinito usa `getSpells()` con `buildSpellSlugIndex`.
- La scheda mobile usa `hasCompanionSource` (MobileCharacterSheet.tsx:80) e il pannello incantesimi desktop: nessuna modifica separata.

## Prove (test scritti insieme al codice)
- `sheetTabs.test.ts` (nuovi 5): registro -> Summon Elemental innato rango 5; Silfo con talento -> true, senza -> false; mago con Summon Animal preparato -> true (slot vuoto / Fireball -> false); repertorio spontaneo e focus true, `knownSpells` di preparatore false; lookup iniettabile e slug del nome.
- `summonRules.test.ts` (nuovi): da riga Silfo -> slug `summon-elemental`, rango 5 fisso, elemento `air`; i 6 elementi; fonte senza elemento e Summon Animal -> nessun elemento; senza rango fisso -> rango dell'incantesimo (almeno il minimo) e non bloccato; Fireball -> undefined.
- `SummonPickerModal.test.tsx` (nuovo): con `fixedElement: 'air'`, `lockRank`, `lockSpell` a rango 5: le righe sono i candidati `filterSummonCandidates(..., 5, {element:'air'})`, livello max 5, 3 select disabilitati, opzione `air` selezionata.
- `SpellsPanel.innateSummon.test.tsx` (nuovo): Silfo -> la riga innata ha un solo `spell-summon-btn` accanto a «Cast»; PG con talento innato non-evocazione -> nessun pulsante.

## Comandi
- Test mirati (sheetTabs, summonRules, SummonPickerModal, SpellsPanel.innateSummon, importCycles): verdi.
- `npx tsc -b`: 0 errori. `npm run check:delegato -- --base origin/lavoro/aura-copertura`: VERDE (residui, !important, i18n, dati, tsc, eslint 0 problemi su 8 file; «area» saltata: manca `--allow`).

## NON verificato / limiti
- Browser non lanciato: il clic reale su «Summon…» -> selettore -> conferma -> Pet non e' provato end-to-end (la logica e' coperta da test; il flusso di conferma e' lo stesso gia' usato da SpellRow).
- Righe degli incantesimi dati da oggetti investiti (`itemSpellRows`) e voci di archetipo (`archetypeEntries`) NON hanno «Summon…» e non contano per la tab Pet: fuori dal brief.
- Se la stessa Summon Elemental arriva da due fonti non-oggetto, `getInnateSpellList` tiene solo la prima riga (comportamento preesistente): l'elemento fissato e' quello della prima.

## Da ricontrollare nel browser
- Scheda del Silfo liv. 13 con Summon Air Elemental, 1440 e 375 px: tab Pet presente; Incantesimi > Innati: riga Summon Elemental (5) con «Cast» e «Summon…» entrambi visibili nella cella (nel CSS `.spell-row-cast` della riga innata ha `gridColumn: 8 / span 3`); «Summon…» apre il selettore con Spell = Summon Elemental, Rango = 5, Elemento = Air tutti disabilitati; scegliere una creatura e confermare aggiunge l'evocazione nella tab Pet.
- Mago con Summon Animal preparato: tab Pet compare.
