# Verifica a elenco chiuso — PR #775 (punta `a9563c3ed`)

- Branch `claude/fix-concessioni-preesistenti` → `lavoro/migliorie-6`. Diff esaminato: `git diff 218318a5f a9563c3ed` (12 file, +285 −91).
- Elenco: Gemini G1-G12 (`gemini-775-finale.txt`) e il mio report `docs/report/revisione-775.md` (R1-R8), con la tabella del delegato `elenco-775.md`.
- Revisore in sola lettura. Prove in una copia temporanea: worktree staccato su `a9563c3ed` nello scratchpad, dati rigenerati, rimosso alla fine.

## Esito

**Tutte le voci di classe A sono chiuse.** Per ognuna ho reintrodotto il difetto nella copia: 13 guasti su 13 fanno fallire almeno un test nuovo o aggiornato. Le voci dichiarate false o volute reggono. Nelle righe cambiate non trovo difetti di codice: c'è solo una riga del report del delegato rimasta non vera (cosmetica).

## Comandi eseguiti

| Comando | Esito |
| --- | --- |
| `git fetch origin` + `git diff 218318a5f a9563c3ed` | letto tutto il diff (codice, test, report) |
| `npm run generate:pf2e-data` (copia) | ok |
| `vitest run concessioniPreesistenti.test.ts featPlanCache.test.ts OracleModal.test.tsx --poolOptions.forks.maxForks=2` | 192/192 verdi |
| 13 guasti, uno alla volta, stessi tre file (script `mutanti775.mjs` nello scratchpad) | 13/13 presi |

Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`, browser. Spettano alla CI e al coordinatore.

## Voci di classe A

| Voce | Guasto messo nella copia | Test che lo prende | Esito |
| --- | --- | --- | --- |
| G2 | prompt della casella torna a `builder.exemplar` | «G2: la casella dell'esemplare parla solo del drago…» (chiave + testi EN/IT) | **chiusa** |
| G3 | `featChoiceDisplay.ts` riportato alla punta `218318a5f` | 6 casi «G3» (en, it, `warfare lore`, `Lore`, spazi, `()`) | **chiusa** |
| G3 (italiano) | etichetta senza `getLoreNameIt` | i 2 casi «G3 (it)» | **chiusa** |
| G4 | guardia di `featPlanChoices.ts:552` riportata a `choice.options?.length === 0` | «G4 … casella 0» e «… casella 1» | **chiusa** |
| G5 | `featPlanCache.ts` riportato alla punta | `isSameFeatEntry` «tells apart a pick saved only in choiceMap» | **chiusa** |
| G6 | `OracleModal.tsx` riportato alla punta | «elenca la Conoscenza scelta, col nome della scheda» | **chiusa** |
| G6 (altro mistero) | Lore mostrata anche senza `loreOfChoice` | «con un altro mistero il nome rimasto salvato non si vede» | **chiusa** |
| G10 | etichette del talento senza la stirpe | «etichette del talento: stirpe ed esemplare, e nient'altro» (e il test 13) | **chiusa**: ora si confronta l'elenco intero |
| G11 | — (caso di conferma, verde anche prima) | «G11: … War Mage, Ulfen Guard» | **chiusa per la parte Lore**. Il test non è vuoto: verifica che la Dedizione dia davvero una Lore e che la Lore di classe da sola la addestri. La parte Investigatore è G1 (classe B) |
| G12 | — | lettura dei titoli | **chiusa** sulle righe elencate da Gemini (nessun «Intimidazione», «Arcana» o «Lore» rimasto nei titoli di quelle righe) |
| R3 (Stregone) | rimessa la cancellazione dell'esemplare al cambio di stirpe | «cambio di stirpe: … resta salvato e torna» e «R3: con ogni altra stirpe…» | **chiusa** |
| R3 (Oracolo, Dedizione) | cancellata `mysteryLore` al cambio di mistero | «cambiato mistero: … tornando alla Conoscenza si ritrova» | **chiusa** |
| R3 (Oracolo, classe) | rimesso l'azzeramento al cambio di mistero | «R3: con ogni altro mistero…» | **chiusa** |
| R3 (Oracolo, seconda classe) | rimesso l'azzeramento sulla seconda classe | «seconda classe Oracolo: casella sotto la seconda classe…» | **chiusa** |
| R4 | tolto `delete next.oracleMysteryLore` | «R4: la casella vuotata non lascia il campo vuoto» | **chiusa** (parte `''`; il campo conservato è la decisione R3) |

Per R3 ho riletto anche tutti i lettori dei valori conservati. `getDedicationExemplar` è letto solo con la stirpe draconica: `featPlanChoices.ts:591`, `dedicationSpellcasting.ts:216`, `bloodlineSkills.ts:89` attraverso la chiave della stirpe, `bespellStrikes.ts:47` attraverso `getSorcererTraditionForBloodline`. `oracleMysteryLore` e `choiceMap.mysteryLore` sono letti solo con `loreOfChoice`: `specializationSkills.ts:67`, `featSkillGrantWalk.ts:236`, `OracleModal.tsx:79`, `featurePlanChoices.ts:134`. Il test R3 lo prova su tutte le altre stirpi e su tutti gli altri misteri: abilità, tradizione, Colpi Incantati, caselle ed etichette restano uguali a quelle di una scheda pulita.

## Voci dichiarate false o volute

| Voce | Tesi del delegato | Verifica | Esito |
| --- | --- | --- | --- |
| G8 | falsa in scheda: `migrateFeatPlanChoices` copia la scelta in `choices` a ogni ricalcolo | `characterRecalculator.ts:126` la chiama dentro `recalculateCharacter`; la scheda mostrata passa sempre dal ricalcolo (`CharacterSheetPage.tsx:144`). Il test «G8, G9», con `choices: []` e la scelta solo in `choiceMap`, dà `[['Library Lore']]` | **confermata falsa** |
| G9 | falsa: stessa migrazione | stesso test con la forma prefissata `sorcerer-dedication_bloodline_0`: dopo il ricalcolo `choices[0] === 'draconic'` e `getBespellTradition` dà `occult` | **confermata falsa** |
| R1 | voluta: piano e scheda coerenti nei due ordini | test «R1» nei due ordini: una sola casella sostitutiva, sulla Dedizione giudicata dopo, e la scelta conta. Il dubbio del mio report (piano e scheda divergenti) è escluso | **confermata voluta** |
| R2 | voluta: caselle per posizione | il test «Bard con una sola delle due» e la tabella del delegato: casella vuota, abilità assente, talento «non attiva». Il comportamento è coerente; resta una scelta di design (contare per casella o per valore), già spiegata | **confermata voluta** |
| R5 | voluta, documentata | `docs/report/fix-concessioni-preesistenti.md:282`, «Decisioni», con la description | **confermata** |
| R7 | falsa nel percorso normale | test «R7»: `checkPrerequisites` rifiuta la Dedizione a chi ha la seconda classe Stregone e la accetta senza. `FeatBrowser.tsx:513` nasconde i talenti con prerequisiti non soddisfatti | **confermata** (si arriva al caso solo forzando, come già detto nel mio report) |

## Righe cambiate: difetti nuovi

Nessun difetto di codice. Controlli fatti:
- `featPlanChoices.ts:30`: `getDedicationBloodlineKey` è ancora usato (riga 591), quindi nessun import morto dopo la rimozione di riga 85.
- `featPlanChoices.ts:552`, guardia nuova: nasconde una casella `grantPick_` di menu chiuso solo se non ha opzioni e non ha un valore salvato. Una scelta salvata resta visibile, e la casella torna quando l'altra si vuota (test G4).
- `featPlanCache.ts:48`: `sameData` tratta `{}` e `undefined` come uguali (test), quindi le voci senza `choiceMap` non cambiano. Nel caso peggiore, durante il ricalcolo l'etichetta resta vuota per un momento.
- `featChoiceDisplay.ts:144-147` e `OracleModal.tsx:79,99-100`: stessa resa di `loreDisplayName` del piano (`levelSections.ts:887`). Una Lore senza argomento non compare.
- `OracleModal.tsx:76-81`: le dipendenze di `useMemo` comprendono `character.oracleMysteryLore`.

| # | Gravità | File:riga | Difetto |
| --- | --- | --- | --- |
| N1 | cosmetica | `docs/report/fix-concessioni-preesistenti.md:222` | Dice ancora «Nessun testo nuovo: le caselle usano chiavi che esistono…», ma questo diff aggiunge `builder.draconicExemplar` a `en.ts:116` e `it.ts:116`. Il report del delegato non è più esatto. |

Fuori elenco e fuori conteggio (riga non toccata dal diff, non segnalata da Gemini): il titolo `concessioniPreesistenti.test.ts:505` dice ancora «casella e Lore».

## Non verificato

Suite completa, `tsc -b`, lint, `test:guardie`, build, browser.

ELENCO COMPLETO: 1
