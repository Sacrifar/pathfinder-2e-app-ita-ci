# sf2-attivi-mobile: lettori di `character.feats` in mobile e stampa (lotto 6)

## Esito
Fatto (solo censimento). Branch `lavoro/sf2-attivi-mobile` (da `lavoro/seguiti-finali-2`). **Nessun lettore da migrare** in `src/components/mobile` e `src/utils/print*`: i due accessi diretti devono restare sul grezzo; tutto il resto passa da util condivise fuori ambito. Nessun codice cambiato, quindi nessun test nuovo (la «prova FA spento/acceso» non ha un lettore migrato a cui agganciarsi).

Cercato con `\bfeats\b`, `featId`, `CharacterFeat`, `characterHasFeat`, `hasFeat` in `src/components/mobile`, `src/utils/print*.ts` e, per completezza, `src/components/print`.

## File e comportamento (censimento)
| file:riga | accesso | decisione | perché |
|---|---|---|---|
| `src/components/mobile/MobileCharacterSheet.tsx:289` | `character.feats?.[choice.featEntryIndex]?.featId` | **lasciato** | `featEntryIndex` è l'indice nell'array grezzo (lo produce `levelSections.ts` con `feats.indexOf(f)` su `character.feats`). `getActiveFeats` filtra e sposta gli indici: aprirebbe il talento sbagliato. Serve il grezzo. |
| `src/utils/printLevels.ts:55` (usato a :83 per i «talenti gratuiti» di livello) | `character.feats \|\| []` | **lasciato** | La tabella livelli deve restare identica alla barra livelli desktop (commento in testa al file, `printLevels.test.ts` confronta gli slot con `buildLevelSections`). La barra (`levelSections.ts:194` e :622) legge `character.feats` grezzo per le righe `freeFeat-…` e mostra di proposito anche gli inattivi; la stampa fa lo stesso. Filtrare solo in stampa farebbe divergere carta e schermo. |
| `printLevels.ts:69` (`getFeatSlotRows`), `:59` `getInvalidAncestryFeats`, `:60` `getUnmetDedicationFeats` | via util condivise | fuori ambito | `featSlotRows.ts:62` legge `character.feats` grezzo (slot e talento nello slot: mostra anche gli inattivi, come la sidebar). `getUnmetDedicationFeats` ha già il filtro (`unmetFeatPrereqs.ts`). |
| `printActions.ts`, `printStrikes.ts`, `printSpells.ts`, `printSheet.ts`, `printInventory.ts`, `printPages.ts`, `printLayout*.ts`, `src/components/print/*` | nessun accesso a `feats` | n/a | Leggono solo i risultati di util condivise (`getCharacterActions`, `getStrikeRows`, spell/stat helpers…): se sbagliate, vanno corrette lì (lotti 1-4), la stampa le eredita. `printActions.test.ts:105-139` ha già i test FA spento/acceso su `getCharacterActions`. |
| `MobileCharacterSheet.tsx:91` `hasCompanionSource`, `:93` `hasBattleFormTab` | via util | fuori ambito (vedi sotto) | Decidono la visibilità delle tab «Compagni» / «Forma» su `character.feats` grezzo. (`characterHasAnySpells`, riga 89, non verificato.) |
| `MobileInitiativePanel.tsx`, `useSessionConnection.ts` | nessun accesso | n/a | |

### Lettori indiretti del mobile che NON rispettano FA spento (fuori ambito, da assegnare)
Tutti in `src/utils` non-print, condivisi col desktop (altri delegati). Li segnalo perché influenzano cosa mostra il mobile:
1. `src/utils/sheetTabs.ts:41` `featNames()` legge `character.feats` grezzo → `hasCompanionSource` (tab Compagni, `COMPANION_FEAT_RE`) e `hasCraftingTab` (Crafting alternativo): un talento compagno/crafting preso in slot d'archetipo inattivo fa comparire la tab. Nessun test FA in `sheetTabs.test.ts` (da verificare).
2. `src/utils/battleFormTab.ts:63` `knownNames()` legge `character.feats` grezzo → opzioni di famiglia delle forme da battaglia (ed eventuale elenco).
3. `src/utils/inventorArmor.ts:104` `hasBattleFormSource()` legge `character.feats` grezzo → `hasBattleFormTab` (tab Forma, mobile e desktop) e `showManualBattleFormToggle` (riga del pannello situazionale).
Migrazione consigliata: `getActiveFeats(character)` in tutti e tre; prova = talento che concede compagno / forma in slot `archetype` con FA spento (assente) e acceso (presente).

### Nota di funzione (non è una migrazione)
Il mobile non segnala che un talento è inattivo: `FeatsPanel.tsx:286` lo mostra barrato con una nota; il dettaglio mobile (`MobileCharacterSheet.tsx:289-291`) mostra solo le note «ancestria sbagliata» / «Dedizione mancante». Non decide possesso/effetto, quindi fuori dal brief; se si vuole la parità serve un flag `inactive` sulla riga di `levelSections.ts` (desktop, altro delegato).

## Seconda tornata: migrazione dei 3 lettori indiretti (brief «notte»)
Merge di `lavoro/seguiti-finali-2` fatto prima. Tutti e tre ora passano da `getActiveFeats(character)` (parametro `Character` intero: nessun tipo da allargare).
| file | modifica | test (FA spento → assente; `freeArchetype:true` → presente) |
|---|---|---|
| `src/utils/sheetTabs.ts` `featNames()` | `getActiveFeats` al posto di `character.feats` → `hasCompanionSource` e `hasCraftingTab` (talenti con nome) | `sheetTabs.test.ts`: Beastmaster Dedication (tab Compagni), Herbalist Dedication + Natura addestrata (tab Crafting) |
| `src/utils/sheetTabs.ts` `hasCraftingTab` | **Correttivo (reviewer, MEDIA):** dopo il merge di `lavoro/sf2-attivi-sistemi-b` (lotto 4b: `getAlchemicalCraftingFeatIndex` salta le voci inattive, regole solo dagli attivi) `hasCraftingTab` torna a `getAlchemicalCraftingFeatIndex(character) >= 0`; tolta la copia `ALCHEMICAL_CRAFTING_IDS` | `sheetTabs.test.ts`: Alchemical Crafting in slot archetype (tab); `CraftingPanel.test.tsx`: stesso talento con Artigianato addestrato, FA spento → indice -1, tab aperta ma nessuno slot formule (`alchemical-crafting-formula-`); FA acceso → indice 0 e slot presenti |
| `src/utils/battleFormTab.ts` `knownNames()` | `getActiveFeats` → `getBattleFormFamilyOptions` (fonte `feat`) e, via `hasBattleFormSource`, `hasBattleFormTab` | `battleFormTab.test.ts`: Rat Form (tab); un talento dal nome di una famiglia del catalogo (opzioni: spento = `fallbackAll`, acceso = solo quella famiglia con fonte `feat`) |
| `src/utils/inventorArmor.ts` `hasBattleFormSource()` | `getActiveFeats` → `hasBattleFormTab`, `showManualBattleFormToggle` (riga del pannello situazionale) | `inventorArmor.test.ts`: Rat Form in slot archetype, spento/acceso, più la stessa in slot normale (sempre fonte) |
Nota sui test: l'archetype-ness sta nell'ENTRATA (`slotType:'archetype'`), non nel talento; per forma di battaglia ho usato talenti reali (Rat Form, e il primo talento omonimo di una famiglia), non una Dedizione (nessuna Dedizione concede una forma di battaglia nei dati).
Mutazione correttivo: con `getAlchemicalCraftingFeatIndex` rimesso sul grezzo i due test (sheetTabs e CraftingPanel) diventano rossi; ripristinato, verdi (137/137 sui 5 file toccati/collegati).
Prova di sensibilità: con i tre `getActiveFeats` rimessi sul grezzo i 6 test nuovi diventano rossi; con la migrazione sono verdi.
Deps dei `useMemo`: i chiamanti (`BattleFormTab.tsx:42`, `[character]`) dipendono dall'intero `character`, quindi `variantRules` è già coperto; `DesktopCharacterLayout`, `SituationalEffectsPanel` e il mobile chiamano le funzioni a ogni render senza memo.

## Comandi eseguiti (con risultato)
- `npx vitest run sheetTabs battleFormTab inventorArmor featSlotUsage`: 103/103 verdi. `npx tsc -b`: 0 errori. `npx eslint` sui 6 file toccati: pulito.
- `git checkout -B lavoro/sf2-attivi-mobile lavoro/seguiti-finali-2`: ok. `npm install` + `npm run generate:pf2e-data`: eseguiti.
- Grep di censimento (sopra). Nessun test/tsc/lint rilevante: nessun codice toccato.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "docs/report/sf2-attivi-mobile.md"`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Mobile 375 px e desktop 1440 px: PG con Archetipo Gratuito spento e Beastmaster Dedication in uno slot archetipo → nessuna tab «Compagni»; con FA acceso la tab compare. Idem Herbalist Dedication + Natura addestrata / Alchemical Crafting → tab «Crafting»; Rat Form in slot archetipo → tab «Forma» e riga «forma di battaglia» del pannello situazionale solo con FA acceso. (Accendere/spegnere FA dalle regole varianti del PG.)

## Non verificato
- Non ho provato nel browser che oggi le tab compaiano con FA spento (lettura del codice, non riproduzione).
- Non ho aperto `sheetTabs.test.ts` per confermare l'assenza di test FA.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: la lista dei «lettori grezzi di `character.feats`» si ricava con un lint/test che fa grep di `character.feats`/`.feats ??`/`.feats ||` fuori da un elenco ammesso (levelSections, featSlotRows, FeatsPanel, recalculator, featSlotUsage) → segnalerebbe i nuovi lettori nati dopo il lotto.
