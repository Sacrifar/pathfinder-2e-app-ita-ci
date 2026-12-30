# Rimozione dell'import da Pathbuilder

## Inventario (src/docs/scripts, escluso reference/)
- (a) rimosso: `src/utils/pathbuilderImport.ts`, `pathbuilderImportReport.ts`, i 6 test `pathbuilderImport*.test.ts` + `pathbuilderMythicRunes.test.ts`, `src/utils/__pathbuilder_compare__/` (harness di confronto che usava l'importer), ramo di rilevamento in `useCharacterMenuActions.ts`, 43 chiavi `menu.pathbuilder*`, 7 fixture `pathbuilder-*.json`.
- (b) restano (solo nome/confronto): commenti "Pathbuilder style/Custom/override" in tipi e util `custom*`, `weaponCustomOptions*`, `types/character.ts`; classe CSS `spells-panel pathbuilder-style` (SpellsPanel, desktop.css) e commenti CSS/SpellRow; commenti in `prereqValidator`, `archetypeDedication`, `classArchetypeDedication`, `ancestryBoosts`, `levelUpBoosts`, `languagePicker`, `levelSections*`, `dedicationRule.test`, `scoutTerrainLore.test`; `data/languages.ts` (alias di nomi, commento), `translations.ts` ("One Terrain": segnaposto del background Scout); `docs/` storici e di confronto. Nessuno è un import.
- Nota: restano commenti che parlano di "Pathbuilder import" in `ancestryBoosts.ts`, `levelUpBoosts.ts`, `archetypeDedication.ts`, `classArchetypeDedication.ts`, `dedicationRule.test.ts` (descrivono codice che gestisce anche personaggi senza slot, nato dall'import): il codice resta, i commenti sono da ripulire in un passaggio a parte (non toccati: fuori dai file assegnati).

## Modifiche
- `src/hooks/useCharacterMenuActions.ts`: tolto il ramo Pathbuilder e la variabile `language`. Un file non nostro cade in `importCharacterFromJSON` → `isCharacterLike` falso → 'Not a valid character file' → alert `menu.importError`. `MainMenu.tsx`: solo un commento.
- i18n: 43 chiavi `menu.pathbuilder*` (Imported, Unmatched, Notes, UnmatchedMore, 39× Kind.*) tolte da en.ts e it.ts (grep: nessun altro uso). Tolte con script Node di filtro righe, non con Edit (43 righe contigue).
- `docs/OBIETTIVI.md`: 3 righe (oracolo, "meglio di", fase 2 barrata). AGENTS.md e QA-PLAYBOOK non citavano l'import.
- Test nuovo: `characterExport.test.ts` → un JSON in formato Pathbuilder è rifiutato ('Not a valid character file'); un JSON nostro viene reimportato.

## Fixture convertite (opzione B)
Importer eseguito una sola volta (test temporaneo, poi cancellato) e `Character` salvati in `src/utils/__fixtures__/`: `char-barbarian-L20`, `char-kineticist-L5`, `char-kineticist-L20`, `char-bard-L20`, `char-investigator-L20`, `char-fighter-L20`, `char-rogue-L20`, `char-swashbuckler-L4` (quest'ultima era una build sintetica nel test). Nessuna stringa "pathbuilder" dentro i JSON (verificato con grep). I test le caricano con `migrateCharacter(structuredClone(...))`. Asserzioni invariate tranne quanto sotto. I nomi dei PG (Horatio, ErTigre…) restano nei titoli/`name`: sono nomi di personaggi, non riferimenti a Pathbuilder.

## Asserzioni cadute perché testavano l'importer (non adattate)
- `mythicDestiny.test.ts`: tolti 2 test: "the importer reports two destinies as a bilingual notice…" (diagnostica `mythic-destiny` dell'importer) e "the importer stays silent with a single destiny…" (diagnostiche + feat importati). Il comportamento sulla scheda (`findExtraMythicDestinies`, `findIrregularDedications`) resta coperto dagli altri test del file.
- `swashbucklerStylishTricks.test.ts`: tolta solo `expect(imported.unmatched.filter(kind==='skill')).toEqual([])` (diagnostica); le asserzioni sulla scelta (Acrobatics/Intimidation) e sui gradi restano, sul personaggio salvato; titolo del test riformulato.
- `shareLink.test.ts`: solo il titolo ("the fixture character…").

## Verifiche
- Prima (con import): i 6 test dipendenti 6 file / 78 test verdi. Dopo (fixture): 6 file / 76 test verdi (-2 = i due di mythicDestiny).
- `characterExport.test.ts` 4/4.
- `npx tsc -b`: 0 errori. eslint sui file toccati: 0 errori, 0 warning (tolto un eslint-disable ora inutile).
- `grep -rni "pathbuilderImport|importPathbuilder|__fixtures__/pathbuilder" src scripts`: vuoto. `check:delegato`: vedi messaggio finale.
- NON eseguita la suite completa né il browser.

## Da ricontrollare nel browser
- Home/elenco personaggi e menu della scheda (desktop e mobile), voce "Importa JSON" (e il campo per incollare il JSON, se presente): importare un JSON esportato dalla nostra app → nuovo personaggio, avviso `menu.importedAsNew`. Importare un export di Pathbuilder (`{success, build:{…}}`) → alert "Importazione del personaggio non riuscita", nessun personaggio creato. Non c'è più nessun messaggio "Personaggio di Pathbuilder importato" né elenco "Da aggiungere a mano".
