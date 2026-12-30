# Revisione #518: fix del codice dal QA n242 (claude/fix-qa-n242-codice)

Commit `120057a39`, sulla base `aad40d055`. Diff: 18 file, tra cui:
- `SkillActionsModal.tsx`, `versatilePerformance.ts`, `DesktopCharacterLayout.tsx` (FL1);
- `pf2eAnnotationParser.ts` (FL3, FL7), `richDescription.ts`, `pf2e-loader.ts` (FL7);
- `gm-creatures.css` (FL8);
- `classFeatureNamesIt.ts`, `classSpecializations.ts` (FL10);
- `en.ts` / `it.ts`, `equipment.it.json` (FL5);
- i test;
- `uniformazioni-notte.md` (KO 7b).

La revisione è in sola lettura: `git show` e `git grep` sul branch, lettura della description Foundry e dei dati delle stirpi. Ho lanciato test mirati, con `maxForks=2`, nel worktree del delegato (`nice-feynman-0c1ca2`, fermo su `120057a39`), senza cambiare file.

## Esito: 0 alte, 0 medie, 2 basse; più 2 preesistenti fuori dalla PR (1 media, 1 che rende rossa la base)

## Rilievi della PR

### B1: «Stirpe magica» è l'unico nome di privilegio con la seconda parola minuscola
- **Dove:** `classFeatureNamesIt.ts:389` e `classSpecializations.ts:1573`.
- **La convenzione:** in `classFeatureNamesIt.ts`, 313 nomi di due parole hanno tutte e due le iniziali maiuscole («Paragone della Stirpe», «Incantesimi della Stirpe», «Magia del Sangue»). «Stirpe magica» è l'unico con la minuscola. Nella barra laterale e nella scelta della specializzazione si legge accanto a nomi tutti maiuscoli.

**Correzione:**
- «**Stirpe Magica**» nei due file;
- nel report e nella ricetta FL10 del QA.
- Il termine è nuovo e serve una riga nel glossario: «Bloodline (privilegio dello Stregone) = **Stirpe Magica**; la stirpe del personaggio resta Stirpe».

### B2: FL3 corregge le parole brevi solo in italiano; in inglese resta «Make An Impression»
- **Dove:** `pf2eAnnotationParser.ts:922-928`. Con `language !== 'it'` la funzione restituisce `readable`, cioè «Make An Impression», «Create A Diversion», «Cast A Spell».
- **Perché è un problema:** è lo stesso difetto di FL3, visto nell'app in inglese. Il nome giusto dell'azione è «Make an Impression». Il difetto c'era già prima, ma la correzione è a una riga di distanza.

**Correzione:** calcolare `minorWords` prima del ramo della lingua e restituirlo anche in inglese: `if (language !== 'it') return minorWords;`. Il ramo italiano resta com'è.
- Effetti: cambiano solo le iniziali delle parole brevi dopo la prima, nella vista inglese. Nessun testo usa questa forma come chiave, perché le chiavi delle creature passano da `cleanAndParseDescription` / `cleanCreatureText`, dove `[[/act]]` produce lo stesso testo.
- Da verificare con il test del parser e con le scansioni delle descrizioni inglesi.

## Le domande del coordinatore

### 1. FL1, Versatile Performance: va bene
- **Regola:** la description Foundry (`feats/class/bard/level-1/versatile-performance.json`) dice: Performance al posto di Diplomacy per Make an Impression, al posto di Intimidation per Demoralize, e una Performance di recitazione al posto di Deception per Impersonate. `VERSATILE_PERFORMANCE_ACTIONS` ha esattamente queste tre coppie.
  - La seconda parte del talento (il grado di Intrattenere vale per i prerequisiti dei talenti di abilità) non passa da questa modale ed è fuori dal lotto.
- **Modificatori:**
  - `skillModifiersByName` prende da `calculateSkills` il modificatore totale della scheda (con penalità di condizione e d'armatura), indicizzato con il nome inglese in minuscolo (`performance`, `diplomacy`, `intimidation`, `deception`), cioè le chiavi che la modale legge;
  - se la scheda non li passa, la riga ricade sul testo senza numeri.
- **Doppioni: nessuno.**
  - La variante ha un id proprio (`…-via-performance`), quindi chiave React ed espansione non si scontrano con l'azione base.
  - Viene inserita subito dopo l'azione base. Aprendo Intrattenere si aggiungono le tre varianti in coda, una per azione.
  - Senza il talento non compare nulla (test).
- **Stringhe:** `skillAct.usingPerformanceMods` è in `en.ts` e in `it.ts`, con gli stessi segnaposto.

### 2. FL3, effetti su altri nomi: nessuno in italiano
- Il secondo tentativo (parole brevi in minuscolo, la prima parola esclusa) parte solo se il nome esatto non si trova. Un nome che prima si traduceva non cambia.
- Il nuovo tentativo può trovare solo un nome d'azione vero (`getContentNameIt('action', …)`): nel caso peggiore il testo resta inglese come prima.
- In inglese vedi B2.

### 3. FL7: nessun testo italiano perde il collegamento
- `labelEnglishFlatChecks` gira solo in due percorsi di visualizzazione inglese:
  - `cleanDescriptionForDisplay` con `language === 'en'`;
  - `parseDescriptionBlocks` con `language === 'en'`.
- **Il percorso delle chiavi non cambia:** le chiavi dei testi delle creature vengono da `cleanCreatureText` → `cleanAndParseDescription(source, 'en')` (`foundryCreatureToGMMonster.ts:45-49`), che non chiama la funzione nuova.
- **Nessuno usa l'uscita di `cleanDescriptionForDisplay` come chiave:** l'ho verificato su tutti i chiamanti (modali, artigianato, impulsi, `classSpecializations.ts:193`, che ne fa solo il testo descrittivo).
- `creatureTextKey.test` e `creatureTextGuards.test` sono verdi sul branch.

### 4. FL8, CSS: nessuna regressione attesa, ma non l'ho provato nel browser
- **La regola:** `.gm-adjust-from, .gm-adjust-to { display: inline-block; max-width: 100%; vertical-align: top; }`, in una cella con `overflow-wrap: anywhere` e una tabella `table-layout: fixed`.
- **Valori brevi** («+15 → +17»): stanno su una riga. Hanno lo stesso corpo di carattere, quindi `vertical-align: top` li allinea con la freccia.
- **Valori lunghi:**
  - un blocco più largo dello spazio rimasto va a capo intero, che è lo scopo della correzione;
  - con `overflow-wrap: anywhere` un blocco più largo della colonna prende la larghezza della cella (`max-width: 100%`) e va a capo dentro di sé, senza uscire.
  - Vale per 1440 e per 375.
- **Non verificato:** l'ho controllato solo leggendo il CSS. Il delegato ha iniettato la regola sul server del QA, ma non a 375. Da rivedere nel prossimo QA, ricetta 5 del report.

### 5. FL10: le stringhe ci sono in tutte e due le lingue
- In inglese il nome viene dai dati («Bloodline», campo `name`).
- In italiano: `classFeatureNamesIt` (barra laterale) e `nameIt` della specializzazione. Cambiano tutti e due nello stesso modo.
- La stirpe del personaggio resta «Stirpe» (`label.ancestry`, `builder.ancestry`…), e la scheda della modale resta «Stirpe (Elementale)» (`sorcerer.bloodline`): va bene, perché lì non c'è ambiguità.
- Resta solo la maiuscola (B1).

### 6. KO 7b, ricetta corretta invece del codice: ragionevole, con una riserva
- **Al tavolo** le quattro informazioni della descrizione lunga ci sono già, in forma più ordinata: tradizione e «Abilità della stirpe» nella Panoramica (`sorcerer.bloodlineSkills`), incantesimi nella scheda Incantesimi, Magia del Sangue nella Panoramica. Mostrare anche il testo lungo sarebbe un doppione.
- **La riserva:** la descrizione breve che il giocatore legge nella barra laterale e nella scheda «Stirpe (Elementale)» è sbagliata (vedi P1). La ricetta corretta è ragionevole solo se P1 si corregge: altrimenti l'unico testo sulla stirpe che si vede al tavolo promette una cosa che la regola non dà.

## Preesistenti, fuori dalla PR

### P1 (media): le descrizioni brevi delle stirpi dello Stregone sono inventate e in parte sbagliate
- **Dove:** `classSpecializations.ts:470-500` circa, `SORCERER_BLOODLINES`: `description` e `descriptionIt`. È il testo che la barra laterale mostra (`getChosenSpecializationDescription`) e che la scheda della modale ripete.
- **Esempi:**
  - Elemental: «Ottieni resistenze elementali». La description Foundry (`class-features/bloodline-elemental.json`) non dà nessuna resistenza. La Magia del Sangue (Elemental Fury) dà un bonus di stato di +2 a Intimidire per 1 round, oppure 1 danno per rango al bersaglio, del tipo dell'influenza elementale.
  - Draconic: «resistenze draconiche e arma a soffio», che non sono privilegi della stirpe.
  - Aberrant / Angelic / Demonic / Fey: frasi generiche («mutazioni fisiche», «potere distruttivo»).
  - Fonte «Player Core 2» per stirpi del Player Core.
- **Correzione consigliata** (lotto a parte, con i dati Foundry di ogni stirpe), per ogni stirpe una riga vera:
  - tradizione;
  - abilità della stirpe;
  - effetto della Magia del Sangue.
  - Esempio per Elementale: «Tradizione primordiale; abilità Intimidire e Natura. Magia del Sangue: +2 di stato a Intimidire per 1 round, o 1 danno per rango del tipo dell'influenza.»
- Ricontrollare la fonte delle stirpi sui manuali.

### P2: la base `aad40d055` è rossa su `formeTestiIt.test.ts`, per due testi della tranche 2 già uniti
`src/i18n/formeTestiIt.test.ts`, «nessuna forma vietata nei file *.it.json», fallisce sul branch e quindi sulla base. La PR non tocca quei file.

| File | Regola | Testo | Correzione |
|---|---|---|---|
| `creatures-tranche-texts/l55.it.json:56` (Black Spore Knives, Ziberae; #511) | colpo potente con preposizione | «pugnali +2 di Colpo Potente Maggiore» | «pugnali **+2 Colpo Potente (Superiore)**». La preposizione è vietata, e greater striking è «Superiore» (`Striking (Greater)`), non «Maggiore», che è la runa major |
| `creatures-tranche-texts/l65.it.json:91` (Draconic Exemplar (Green Dragon), Urok; #514) | salvezza senza «su» | «… Tipo di danno veleno Tiro salvezza Tempra» | «Tiro salvezza **su Tempra**» |

- **Errore mio:** queste due voci erano nelle mie revisioni #511 e #514 e non le ho viste, perché i miei script non applicano le regex di `formeTestiIt`. Da ora le faccio girare anche sui lotti delle tranche.
- `test:guardie` sullo stato unito lo farebbe vedere.

## Test eseguiti (nel worktree del delegato, `120057a39`, `maxForks=2`)
- `SkillActionsModal.versatilePerformance.dom.test.tsx`, `pf2eAnnotationParser.test.ts`, `scrollRankNamesIt.test.ts`, `GMMonsterStatBlock.qaN241.dom.test.tsx`: 4 file, **154 verdi**.
- `creatureTextKey.test`, `creatureTextGuards.test` e `src/i18n` (23 file): **22 file verdi, 1 rosso**, `formeTestiIt.test.ts`. È preesistente: vedi P2.

## Non verificato
- Nessuna prova nel browser: FL8 a 1440 e 375, FL1 con il Bardo, FL10 nella barra laterale.
- Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`.
- La fonte delle stirpi (P1) non l'ho controllata sui manuali: il file .txt del Player Core non ha reso la sezione con grep. Gli effetti li ho presi dalle description Foundry.

## Ricontrollo: `120057a39..b23af574b` (correzioni di R1)

Diff: 11 file, tra cui `pf2eAnnotationParser.ts` (+test), `pf2e-loader.ts`, `richDescription.ts`, `classSpecializations.ts`, `classFeatureNamesIt.ts`, il glossario, `sorcererBloodlineDescriptions.test.ts` (nuovo) e i due testi di P2 (`l55`, `l65`).

### Esito: 0 alte, 0 medie, 0 basse

### B1, «Stirpe Magica»: risolto
- È scritto così in `classFeatureNamesIt.ts:389` e in `classSpecializations.ts`.
- C'è una riga nuova nel glossario, sotto «Bloodline (Stregone) = Stirpe».

### B2, la strada di R1 è migliore della mia: le chiavi non cambiano
- **Avevo torto io.** `minorWords` in inglese avrebbe cambiato l'uscita di `cleanAndParseDescription`, cioè la chiave dei testi delle creature.
- **Le chiavi restano uguali per costruzione.**
  - In inglese `replaceInlineCommand` restituisce ancora `readable`. Il ramo italiano ha solo spostato `actionNameMinorWords` in una funzione, senza cambiare il comportamento.
  - `labelEnglishActionLinks` gira solo in `cleanDescriptionForDisplay` (`en`) e in `parseDescriptionBlocks` (`en`), gli stessi due percorsi di vista di FL7. Il percorso `cleanCreatureText` → `cleanAndParseDescription` non la chiama.
  - Il test lo fissa: `cleanAndParseDescription('[[/act make-an-impression]]','en')` = «Make An Impression». `creatureTextKey.test` e `creatureTextGuards.test` sono verdi.
- **I link funzionano.**
  - **Link alla stessa azione** (`@UUID[…Item.Make an Impression] [[/act make-an-impression]]`): `labelEnglishActionLinks` riconosce il link subito prima del comando, con lo stesso confronto `compact` di `cleanInlineCommands`, e non aggiunge l'etichetta. `cleanInlineCommands` poi toglie il comando come prima, e resta «Make an Impression» una volta sola (test).
  - **Link a un'altra voce** (`@UUID[…Item.Charming Liar] [[/act …]]`): l'etichetta viene aggiunta, e si legge «Charming Liar Make an Impression» (test).
  - **Comandi con un'etichetta propria** (`[[/act grab-an-edge]]{Grab}`): restano come sono, grazie a `(?!\{)`.
  - **Comandi con `=` nel primo token, e nomi senza parole brevi:** restano come sono.
- **Caso limite, senza effetto pratico:** un link alla stessa azione seguito da «(» senza la «)» di chiusura. `labelEnglishActionLinks` salta l'etichetta, ma `cleanInlineCommands` non toglie il comando, perché le parentesi non sono bilanciate. Resta «Make An Impression» come prima. Nei dati non l'ho cercato.
- **Resta, ed è voluto:** nella vista inglese del GM, i testi delle creature passano da `cleanCreatureText`. Lì restano «Make An Impression», «Create A Diversion», ecc. (le 42 creature citate da R1). È il prezzo delle chiavi stabili. Se un giorno serve, si corregge con la stessa etichetta al momento di mostrare il testo inglese, non nella chiave.

### P1, le 18 descrizioni delle stirpi: giuste
Ho confrontato **12 stirpi** con la description Foundry (`class-features/bloodline-*.json`, letta con node): Aberrant, Aesir, Angelic, Demonic, Diabolic, Draconic, Elemental, Fey, Genie, Hag, Imperial, Undead. Le altre 6 (Harrow, Nymph, Phoenix, Psychopomp, Shadow, Wyrmblessed) le ho confrontate solo sulla Magia del Sangue.
- **Tradizione e abilità della stirpe:** coincidono in tutte. Per Draconic sono «variabili, quelle dell'esemplare», e il testo lo dice.
- **Magia del Sangue:** effetti, valori (+1 / +2 / –1, 4 danni mentali per rango, Punti Ferita temporanei pari al rango) e durate coincidono, anche per Phoenix, Psychopomp (vuoto contro i viventi, vitalità contro i non morti), Shadow e Harrow (occultato, ma non per Nascondersi).
  - La frase «se l'incantesimo infligge già quel tipo di danno, si somma» manca in Elemental, Aesir, Diabolic e Undead. In una riga breve va bene.
- **Glossario e nomi in app:**
  - Magia del Sangue, «Abilità della stirpe» (come `sorcerer.bloodlineSkills`);
  - «su Volontà/Riflessi/Tempra», «tiro salvezza base su Volontà»;
  - danni da vuoto e da vitalità, rango dell'incantesimo;
  - Occultato (condizione concealed);
  - Pelle Squamosa (come `translations.ts:2370`), Lingua di Fiamma (come `creatures-summon.json:1316`), Aura Divina.
- **Una correzione al mio P1:** avevo scritto che la fonte «Player Core 2» era sbagliata. Le description Foundry delle stirpi base (Aberrant, Angelic, Demonic, Diabolic, Draconic, Elemental, Fey, Hag, Imperial, Undead) hanno `publication` = **Player Core 2**, quindi la fonte era giusta. Lo Stregone Remaster è nel Player Core 2.
- **Note facoltative, non rilievi:**
  - «diventi occultato» è minuscolo. Nei testi in app ci sono tutte e due le forme (Occultato 16, occultato 12 tra talenti e incantesimi), quindi va bene così.
  - Retributive Spite = «Rancore Vendicativo»: nome nuovo, ma non c'è una regola che lo vincoli. Il glossario ha sia Colpo Punitivo sia Focalizzazione Retributiva.

### P2: risolto
- `l55` dice ora «+2 Colpo Potente (Superiore)», `l65` «Tiro salvezza su Tempra».
- `formeTestiIt.test.ts` è verde.

### Test (`nice-feynman-0c1ca2`, fermo su `b23af574b`, `maxForks=2`)
`pf2eAnnotationParser.test.ts`, `sorcererBloodlineDescriptions.test.ts`, `creatureTextKey.test.ts`, `creatureTextGuards.test.ts`, `formeTestiIt.test.ts`, `SkillActionsModal.versatilePerformance.dom.test.tsx`: 6 file, **209 verdi**.

### Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie`.
- `bestiaryTexts.orphans` e `monsterRowsItScan` (suite isolata): li ho sostituiti con il ragionamento sulle chiavi e con `creatureTextKey.test`.
- Nessuna prova nel browser (barra laterale con «Stirpe Magica», vista inglese con «Make an Impression»).
