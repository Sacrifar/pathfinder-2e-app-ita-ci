# Rilievi preesistenti di Codex del lotto L2 (1-23, 27-29)

## Esito

**Completo dal 2026-12-22.** Su 26 rilievi: 14 corretti qui, 1 già corretto prima (il 4) e 11 veri, rimandati a un secondo lotto e corretti tutti il 2026-12-22 (5, 6, 7, 8, 15, 16, 17, 20, 21, 22 e 23). Più sotto sono ordinati per gravità. Nessun rilievo è risultato falso.

Ramo `claude/rilievi-l2-74009f`, partito da `lavoro/migliorie-6` (`9074795c2`). Commit:
- `9475bd77d`: aumenti al 1° livello e successivi (1, 2, 9, 10);
- `ba71ad0f2`: anteprime delle due finestre degli aumenti (11, 12, 28);
- `3940c03cc`: addestramento e aumenti di abilità (3, 13, 14, 19, 27, 29);
- `31dd8e582`: prima stesura di questo report;
- il commit di chiusura: Studi Flessibili dopo gli aumenti (18), anteprima di un livello riaperto sotto quello del PG (12), scelta di classe conservata (13), MAPPA-APP e questo report.

Il testo originale dei rilievi è l'esito di Codex sulla punta `5f79840e0` della #799: file `codex-799-finale.txt` nello scratchpad del coordinatore (sessione `d9f974bb…`). Il report `cert-l2.md` riportava solo i numeri. Le righe citate qui sotto sono quelle del codice di oggi.

## Esito per rilievo

| # | Gravità (Codex) | Esito | Prova o motivo |
|---|---|---|---|
| 1 | Bloccante | **Corretto qui** | `boostActions.test.ts` › «rilievo L2-1» |
| 2 | Alta | **Corretto qui** | `boostActions.test.ts` › «rilievo L2-2»; `character.test.ts` (525 background, ordine inverso) |
| 3 | Alta | **Corretto qui** | `skillActions.test.ts` › «rilievo L2-3» |
| 4 | Alta | **Già corretto** in bug-banco-2 (`classKeyAbility.ts`, `boostActions.ts:99`, con racket e Dedizione) | `boostActions.test.ts` › «Ladro … offre … e la usa per la CD in stampa» (sei racket) |
| 5 | Media | **Corretto nel secondo lotto** (2026-12-22) | *The Hunted*: due aumenti diversi nella terna. `boostActions.test.ts` › «L2-5/6/7: aumenti del background», `LevelUpBoostModal.dom.test.tsx` › «The Hunted: …» |
| 6 | Media | **Corretto nel secondo lotto** (2026-12-22) | *Zodiac Bound*: un aumento segue il segno. `boostActions.test.ts` › «L2-5/6/7: aumenti del background», `planChoices.test.ts` › «Zodiac Bound: il segno completa e riapre il contatore del piano…» |
| 7 | Media | **Corretto nel secondo lotto** (2026-12-22) | *Raised by Belief*: un aumento segue la divinità, stessi test del 5. *Sign Bound*, *Harrow-Chosen* e *Harrow-Led*: scelte nel piano, aumento vincolato e incantesimi innati, `backgroundSigns.test.ts`. Con loro, *Zodiac Bound* dà l'incantesimo del segno con tutti e due gli id e il cambio di background svuota `backgroundChoice` |
| 8 | Media | **Corretto nel secondo lotto** (2026-12-22) | L'aumento di classe dello Psichico segue la mente subconscia: `boostActions.test.ts` |
| 9 | Media | **Corretto qui** | `boostActions.test.ts` › «rilievo L2-9»; `LevelUpBoostModal.dom.test.tsx` › «rilievo L2-28» (promemoria con la Destrezza del 5°) |
| 10 | Media | **Corretto qui** | `boostActions.test.ts` › «rilievo L2-10» |
| 11 | Media | **Corretto qui** | `LevelUpBoostModal.dom.test.tsx` › «rilievo L2-11» |
| 12 | Media | **Corretto qui** | `LevelUpBoostModal.dom.test.tsx` › «rilievo L2-12» (DC2) e «rilievo L2-12 … sopra il livello del personaggio» (Q19b, aumento del 9° riaperto al 5°) |
| 13 | Media | **Corretto qui** | `skillActions.test.ts` › «rilievo L2-13» (anche Animista → Mago: la scelta salvata resta) |
| 14 | Media | **Corretto qui** | `skillActions.test.ts` › «rilievo L2-14» |
| 15 | Media | **Corretto nel secondo lotto** (2026-12-22) | `skillTrainingSlots.test.ts` › «Guerriero Leggendario: addestramento al 1° livello» |
| 16 | Media | **Corretto nel secondo lotto** (2026-12-22) | Le cinque Conoscenze il cui grado viene solo dal loro talento (Bardic, Gossip, Folktales, Loremaster e Wild Mimic Lore) non si offrono negli aumenti e il ricalcolo non le alza: `fixedRankLores.test.ts`, `SkillIncreaseModal.dom.test.tsx` › «rilievo L2-16: …» |
| 17 | Media | **Corretto nel secondo lotto** (2026-12-22) | La finestra dell'aumento permette una Conoscenza nuova, dall'elenco o scritta: `loreIncreases.ts`, `SkillIncreaseModal.newLore.dom.test.tsx` |
| 18 | Media | **Corretto qui** | `skillActions.test.ts` › «rilievo L2-18» |
| 19 | Media | **Corretto qui** | `SkillIncreaseModal.dom.test.tsx` › «rilievo L2-19» |
| 20 | Media | **Corretto nel secondo lotto** (2026-12-22) | Col Guerriero Leggendario il piano non chiede i gruppi di armi: `secondClassPanels.dom.test.tsx` › «Guerriero Leggendario: nessuna scelta di gruppo nel piano», `choiceActions.test.ts`, `printSheet.banco.test.ts` |
| 21 | Media | **Corretto nel secondo lotto** (2026-12-22) | La scelta ABP non più valida vale come casella vuota e resta salvata: `choiceActions.test.ts` e `levelSections.test.ts` › «ABP: …», `CharacterSheetPage.statActions.dom.test.tsx` › «ABP: la finestra del 9° esclude la scelta scaduta» |
| 22 | Bassa | **Corretto nel secondo lotto** (2026-12-22) | `applyCharacterChoice` conserva le scelte di origine che la finestra non mostra: `choiceActions.test.ts`, `CharacterChoiceModal.saved.dom.test.tsx` |
| 23 | Bassa | **Corretto nel secondo lotto** (2026-12-22) | Non era latente: il difetto c'era anche nella finestra del piano (`applyLanguageSlot`). Una casella di lingua svuotata resta al suo posto e le altre non si spostano: `chosenLanguages.ts`, `chosenLanguages.test.ts` |
| 27 | Bassa | **Corretto qui** | `SkillIncreaseModal.dom.test.tsx` › «rilievo L2-27» |
| 28 | Bassa | **Corretto qui** | `LevelUpBoostModal.dom.test.tsx` › «rilievo L2-28» |
| 29 | Bassa | **Corretto qui** | `SkillIncreaseModal.dom.test.tsx` › «rilievo L2-29» |

Fuori elenco: il 24 (guardia di `toggleSkillPick` con maiuscole diverse, `skillActions.ts:100`) resta come in cert-l2. Il pulsante della finestra è già spento da `isSkillAlreadyTrained`. Non toccato.

### Secondo lotto, per gravità

1. **8** (corretto il 2026-12-22, prova 2 del confronto Opus/Codex, test in `boostActions.test.ts`; deciso dal coordinatore): l'aumento di classe dello Psichico segue la mente subconscia (*Dark Archive (Remastered)*, righe 390-400 del .txt). Motivo del rinvio nel «Correttivo 1».
2. **15** (corretto il 2026-12-22, prova 1 del confronto Opus/Codex, test in `skillTrainingSlots.test.ts`): `getTrainingGrants` deve contare le abilità del Guerriero Leggendario al posto della scelta di classe (`warrior-of-legend.json`: addestrato in Acrobazia e in Atletica, non nell'una o nell'altra).
3. **20** (corretto il 2026-12-22, prova 3 del confronto Opus/Codex, test in `secondClassPanels.dom.test.tsx`): col Guerriero Leggendario il piano non chiede i gruppi del 5° e del 13°, oppure mostra fisse Lance e Armi in Asta.
4. **21** (corretto il 2026-12-22, prova 4 del confronto Opus/Codex, test in `choiceActions.test.ts`): la scelta ABP non più valida resta in casella ma non fra le opzioni; la conferma e il piano la trattano come vuota.
5. **16** (corretto il 2026-12-22, prova 5 del confronto Opus/Codex, test in `fixedRankLores.test.ts`): Conoscenze speciali escluse dagli aumenti. **17** (corretto il 2026-12-22, prova 7, test in `SkillIncreaseModal.newLore.dom.test.tsx`): campo per una Conoscenza nuova.
6. **5**, **6** e parte del **7** (corretti il 2026-12-22, prova 6 del confronto Opus/Codex, test in `boostActions.test.ts`): background con vincoli (The Hunted: due caselle dalla stessa terna; Zodiac Bound; Raised by Belief). Una scelta che non rispetta più il vincolo non conta ma resta salvata. Resto del **7** (corretto il 2026-12-22, prova 9, test in `backgroundSigns.test.ts`): Sign Bound, Harrow-Chosen e Harrow-Led, con scelte nuove nel piano. Fuori: il potenziamento del trucchetto di Harrow-Chosen, che chiede l'allineamento, e il lancio in più nel periodo del segno; restano nella descrizione.
7. **22**, **23** (corretti il 2026-12-22, prova 8, test in `choiceActions.test.ts` e `chosenLanguages.test.ts`): scelte di origine conservate e caselle di lingua svuotate. Limite noto: con caselle svuotate e più cambi di stirpe una lingua può uscire dalla scheda se le caselle non bastano per tutte; resta salvata.

## Correttivo 1

Brief del coordinatore sulla punta `acfd2594f`: rilievi Codex R1-R13 (tre bloccanti di perdita dati sulle abilità di Intelligenza dormienti) e revisione di Claude B1-B3, C1. Commit: `d6fcd0fda` (bloccanti R1-R3) e il commit successivo (resto).

### Esito per rilievo

| # | Gravità | Esito | Correzione | Prova (vista rossa prima del fix) |
|---|---|---|---|---|
| R1 | Bloccante | **Corretto** | `getFreeSkills` (`skillTrainingSlots.ts`) conta il bonus della sovrapposizione come gratuito solo se la sovrapposizione c'è (`planOverlapCovers`, la stessa regola del ricalcolo): un Arcano scelto a mano col bonus dormiente non viene più tolto alla seconda conferma | `skillActions.test.ts` › «correttivo R1» (riapertura con `prepareStoredCharacter`, poi seconda conferma) |
| R2 | Bloccante | **Corretto** | Nuova `getKeptIntBonusSlots` (`recalcAbilitiesSkills.ts`): i posti di Intelligenza pagati con la variante graduale accesa **o** spenta. La usa `applyAbilityBoosts` al posto della vecchia guardia: confermare gli aumenti del 1° a variante spenta non pota più la scelta del 10° | `boostActions.test.ts` › «correttivo R2» (conferma, riapertura, riaccensione) |
| R3 | Bloccante | **Corretto** | `applyIntBonusSkills` conserva i posti di `getKeptIntBonusSlots`; `getIntBonusUnavailableSkills` riserva solo le scelte pagate adesso, così una scelta dormiente non occupa un'abilità | nuovo `intBonusSkills.test.ts` › «correttivo R3» |
| R4 | Media | **Corretto** | `getSkillTrainingOffer`: conta come «già addestrata» anche un'abilità che la scheda completa addestra per un talento reso attivo da un aumento successivo (sostitutiva della Dedizione del Mago); restano libere solo le abilità che gli aumenti stessi addestrano (anche quelli del Taumaturgo e dello Spadaccino), come chiede il rilievo L2-3 | `skillActions.test.ts` › «correttivo R4» |
| R5 | Media | **Corretto** | `characterWithoutEntry`: la scheda dei giudizi «già addestrata» toglie **sempre** Studi Flessibili e le abilità del Tomo (prima solo per Legame Quah). Regola: *Player Core 2*, riga 6609 del .txt (il grado non vale come prerequisito di un'opzione permanente) | nuovo `temporarySkillRanks.test.ts` › R5 (Studi Flessibili da Dedizione, anche con l'`_id` di Foundry) |
| R6 | Media | **Corretto in parte** | Nuova `withPermanentSkillRanks`: le abilità dei preparativi giornalieri tornano al grado permanente, il resto resta uguale (una vista per scheda, in una `WeakMap`: le cache dei prerequisiti, per identità, restano valide). La usa `getPrerequisiteCharacter` (`featOffers.ts`), quindi le offerte del selettore dei talenti. Stessa regola anche nell'addestramento del 1° (`getSkillTrainingOffer` calcola le abilità addestrate con `withoutTemporaryPreparations`). Non coperta: la validazione dei talenti già salvati, che legge ancora la scheda finale | `temporarySkillRanks.test.ts` › R6 (al 4° e al 9°; con un aumento vero il grado resta; stessa vista due volte) e «l'addestramento del 1° …» (Studi Flessibili e Tomo) |
| R7 | Media | **Corretto** | `getSkillProficienciesBeforeIncrease` calcola al livello del posto anche sopra quello del PG (il limite `Math.min` c'era dalla prima versione, `19805bd50`, senza motivo scritto): contano gli aumenti dei livelli in mezzo | `SkillIncreaseModal.dom.test.tsx` › «correttivo R7» |
| R8 | Media | **Corretto** | Nuovo predicato `canApplyLevelUpBoosts` (`boostActions.ts`): «Applica» spento se la selezione contiene una caratteristica già usata nel blocco graduale. Il doppione salvato resta selezionato e togliibile | `LevelUpBoostModal.dom.test.tsx` › «correttivo R8» |
| R9 | Media | **Corretto** | `getValidClassSkillChoice` ora esportata: il piano (`featurePlanChoices.ts`) mostra la scelta di classe solo se è fra le opzioni della classe attuale. Il dato resta salvato e torna con la classe. Il lettore del banco della casella `class-skill` (`sessione.ts`, `leggiPrivilegio`) usa la stessa regola, altrimenti confronterebbe la casella vuota con la scelta salvata | `skillActions.test.ts` › «correttivo R9» |
| R10 | Bassa | **Corretto** | Nuova `offeredSkillIncrease`: la finestra trova la riga senza badare alle maiuscole, la evidenzia e conferma col nome della riga | `SkillIncreaseModal.dom.test.tsx` › «correttivo R10» |
| R11 | Bassa | **Corretto (test)** | Il test L2-18 cambia la preparazione dopo l'aumento, controlla la scelta salvata e gira anche con l'`_id` `9bgl6qYWKHzqWZj0` | rosso visto guastando il ricalcolo (aumenti saltati sulle abilità non addestrate), poi ripristinato |
| R12 | Bassa | **Corretto (test)** | L2-10 verifica Artigianato non addestrato a variante spenta e addestrato riaccesa | rosso visto guastando la potatura, poi ripristinato |
| R13 | Bassa | **Corretto (test)** | Test DOM su `.boost-preview`: Intelligenza con aumento personalizzato, «18 → 20» | rosso visto con l'etichetta calcolata a mano (`18 → 19`), poi ripristinato |
| B1 | Bassa | **Rimandato** | Il piano conta ancora l'aumento salvato come compilato (`levelSections.ts:461`). Motivo: servirebbe un ricalcolo delle abilità per ogni aumento salvato a ogni costruzione del piano (fino a 10 per modifica), e cambierebbero gli attesi del banco che leggono il piano (`strati/scelte.ts`, `strati/comandi.ts`). Si apre la finestra e «Applica» è spento (19) | — |
| B2 | Bassa | **Corretto** | Guardia `beforeIncreasesOf === undefined` anche sui gradi del Tomo. Regola: *Dark Archive (Remastered)*, righe 2818-2819 del .txt | `temporarySkillRanks.test.ts` › B2 (Taumaturgo al 3°) |
| B3 | Bassa | **Corretto** | Banco: `bonusInt` (`sessione.ts`) usa le regole facoltative della conferma e `getKeptIntBonusSlots`; l'atteso della finestra di addestramento restituisce la scelta salvata (13), quindi il campo confrontato alla riga 771 segue l'app. Non toccati, perché fuori dai file ammessi (`strati/`), due attesi con la regola vecchia: `strati/scelte.ts:298-302` (`righeAggiuntive` conta i posti di Intelligenza come differenza del modificatore) e `strati/numeri.ts:332` (`gradiAbilita` conta addestrate tutte le scelte di Intelligenza salvate, anche quelle dormienti). Scattano solo con la variante graduale cambiata a metà, che il banco non usa: secondo lotto | banco non eseguito (in CI) |
| C1 | Cosmetica | **Fatto** | Già corretti: uno (il 4). 8 deciso; 9 tolto da «Non verificato» (AoN Rules.aspx?ID=1300); «Guerriero Leggendario»; precisazioni su 16 e sulla scelta 3 | — |

### L'8 (Psichico)

Deciso: l'aumento di classe segue la mente subconscia (*Dark Archive (Remastered)*, righe 390-400). Non è piccolo:
- `getBoostSources` dovrebbe offrire la sola caratteristica della mente;
- il ricalcolo dovrebbe leggere la mente e non l'aumento salvato;
- il banco sceglie la chiave negli «aumenti iniziali» (`azioni.ts`, `iniziali`) prima della mente, e `sessione.cert.test.ts` › A5 prova la chiave vuota dopo il cambio di classe.

Resta in testa al secondo lotto.

### Test adattati

Tre test fissavano il comportamento che R1 e R3 tolgono; li ho adattati nella premessa o nell'atteso, con un commento che rimanda al rilievo:
- `skillTrainingSlots.test.ts` (Friend of Greensteeples con Cinetista: bonus dormiente, atteso `['Survival']`);
- `intBonusSkillPicker.test.ts` (la premessa accende la variante graduale);
- `loreItalianNames.test.ts` (la premessa ha l'aumento di Intelligenza al 10°).

R4 ha cambiato l'atteso del proprio test, non uno preesistente: la Dedizione del Mago addestra comunque Arcano (regola del JSON), quindi la prova di L2-3 usa Furto dall'aumento del 5°.

### Il banco

R4, R7 e R9 cambiano funzioni che il banco legge (`getSkillTrainingOffer` e `isSkillAlreadyTrained` nell'azione «addestramento», `getSkillProficienciesBeforeIncrease` negli aumenti, il piano nelle caselle dei privilegi). Il banco ricava gli attesi dalle stesse funzioni, quindi non dovrebbe discordare; può però fermarsi con «non offerta» se un copione vuole al 1° un'abilità che ora risulta occupata (R4). Non eseguito qui: va in CI.

### Comandi del correttivo

- Test mirati: area dei bloccanti 21 file 530/530, poi 29 file; sullo stato finale 75 file 1440/1440 (aumenti, addestramento, piano dei talenti, prerequisiti, selettore dei talenti, finestre) più 7 file 347/347 (Tomo, Legame Quah, piano del banco).
- `npx tsc -b`: pulito. `npx eslint` sui 15 file toccati: 0 problemi.
- `npm run test:guardie` sullo stato finale: 96 file 6046/6048 (32 saltati), 14 file 195/195, 3 file 14/14. I due rossi erano miei:
  - `archetypeFixtureScan`: il test R5 metteva la Dedizione in un posto d'archetipo senza `freeArchetype` (ora la premessa la accende);
  - `featLevelReaders.audit`: una seconda chiamata a `getActiveFeats` in `withPermanentSkillRanks` (ora legge le voci grezze, con la nota `feats-grezzo`: un talento inattivo non ha alzato il grado).

  Corretti e riprovati da soli (i due file di guardia più `temporarySkillRanks`: 15/15, `tsc -b` pulito); le guardie intere non le ho ripetute.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (24 file del ramo, senza `--audit`): **VERDE** (area, residui, i18n, dati, tsc, eslint su 22 file, fixture QA, test dei 18 file cambiati).
- Nessuna prova nel browser; banco, suite completa e audit in CI.

## Correttivo 2

Brief del coordinatore sulla punta `c1be50703` (CI e banco verdi): rilievi Codex della verifica 1 (R4, R6, R14 medi; B1, B3, R15 bassi) e verifica di Claude (V1 = R6, V2 = R14).

| # | Gravità | Esito | Correzione | Prova (vista rossa prima del fix) |
|---|---|---|---|---|
| R4 | Media | **Corretto** | `getSkillTrainingOffer`: un'abilità che un aumento ha come bersaglio resta libera solo se, subito prima del suo **primo** aumento, era ancora non addestrata (`getSkillProficienciesBeforeIncrease` sulla scheda senza scelte manuali). La Medicina sostitutiva della Dedizione del Mago resta occupata anche se la si aumenta al 7°; Furto, addestrato dal solo aumento del 5°, resta libero | `skillActions.test.ts` › «correttivo R4» (parte nuova: Medicina aumentata al 7°) |
| R6 (V1) | Media | **Corretto** | Le opzioni-talento dei ChoiceSet nel piano (`featPlanChoices.ts`, Addestramento Generale e simili) leggono i prerequisiti su `withPermanentSkillRanks(planCharacterAtLevel(…))`. Restano sulla scheda finale tre lettori di soli talenti di classe, dove i prerequisiti di abilità sono rari: `fighterCombatFlexibility.ts` (talento scelto ai preparativi giornalieri), `kineticistPlanChoices.ts`, `rogueChoices.ts` (secondo lotto) | `temporarySkillRanks.test.ts` › «correttivo 2, R6» (Intimidating Glare con Intimidire solo da Studi Flessibili: non offerto; con Intimidire addestrata al 1°: offerto) |
| R14 (V2) | Media | **Corretto** | Una scelta di Intelligenza dormiente torna a **occupare** la sua abilità (`getIntBonusUnavailableSkills` usa i posti conservati, `getKeptIntBonusSlots`). Per i doppioni già salvati: nuova `getIntBonusPickCollisions`. Il piano segna la casella come da completare (`invalidDuplicate`, avviso) e la finestra spegne «Applica» finché non si sceglie un'altra abilità. Il dato resta salvato. Il test R3 ora si aspetta Arcano occupato al 10°, perché la decisione è cambiata (brief: «la scelta dormiente deve continuare a riservare la sua abilità») | `intBonusSkills.test.ts` › «correttivo 2, R14» (piano a variante accesa e spenta) e R3; `IntBonusSkillModal.test.tsx` › «doppione con un altro livello» |
| R15 | Bassa | **Corretto** | `applyIntBonusSkills` lavora su copie delle righe delle abilità: la scheda in ingresso non cambia più | `intBonusSkills.test.ts` › R3 con l'ingresso congelato (prima: `Cannot assign to read only property 'proficiency'`) |
| B3 | Bassa | **Corretto** | Banco, `bonusInt` per gli aumenti di un livello: pota solo se questa conferma riduce i posti del livello, come `applyLevelUpBoosts` | `sessione.cert.test.ts` › «correttivo 2 della #824, B3» (lo scenario di Codex: prima «decisione persa … intBonusSkills.10.0») |
| B1 | Bassa | **Rimandato (secondo lotto)** | Vedi sotto | — |

### B1, perché resta nel secondo lotto

Il difetto è riproducibile: un aumento salvato che la finestra non offre più conta come compilato nel piano. La correzione giusta è quella che propone Codex: il piano deve usare la stessa validità della finestra (`canApplySkillIncrease` sui gradi prima dell'aumento), anche per gli aumenti personalizzati, conservando il dato. Non l'ho fatta qui per due motivi:
- **Costo.** `buildLevelSections` si ricostruisce a ogni modifica della scheda; la validità chiede un `recalculateSkills` per ogni aumento salvato, fino a 10 più quelli personalizzati. Per farlo bene serve una memoria dei gradi per livello, condivisa con la finestra (per esempio una cache per identità della scheda, come quella dei prerequisiti), da misurare sul piano completo.
- **Banco.** Gli attesi del piano in `strati/scelte.ts` e `strati/comandi.ts` (`isChoicePending`) vanno aggiornati nello stesso lotto, e quei file non erano fra quelli ammessi.

Nel frattempo il danno è limitato: la finestra non conferma l'aumento illegale (rilievo 19) e il ricalcolo lo ignora.

### Comandi del correttivo 2

- Test mirati (`--poolOptions.forks.maxForks=2`): area aumenti, addestramento, Intelligenza, piano dei talenti, finestre e piano del banco, 44 file 1015/1015. `sessione.cert.test.ts` da solo (configurazione del banco, non il giro intero): 79/79.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 problemi.
- `npm run test:guardie` **intero** sullo stato finale: verde, 96 file 6048/6048 (32 saltati), 14 file 195/195 (3 saltati), 3 file 14/14.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (29 file del ramo, senza `--audit`): **VERDE** (eslint su 27 file, test dei 38 file cambiati).
- Nessuna prova nel browser. Il giro intero del banco va in CI: R4 (più abilità occupate al 1°) e R14 (scelte dormienti occupate) cambiano funzioni che il banco legge, ma il banco non usa la variante graduale.

## Correttivo 3

Brief del coordinatore sulla punta `125affd0d` (CI verde, Claude a 0 aperti): resta solo R4, medio, dalla verifica 2 di Codex.

| # | Gravità | Esito | Correzione | Prova (vista rossa prima del fix) |
|---|---|---|---|---|
| R4 | Media | **Corretto** | `getSkillTrainingOffer`: le concessioni rese attive dagli aumenti si leggono ora sulla scheda con le scelte a mano della finestra **e** gli aumenti insieme (prima solo con gli aumenti, senza scelte a mano). Una Dedizione che concede un'abilità a scelta solo se due abilità sono già addestrate, una da una scelta del 1° e l'altra da un aumento, occupa quindi quell'abilità. Restano libere le scelte a mano (escluse per nome) e le abilità addestrate solo da un aumento (non addestrate subito prima del loro primo aumento) | `skillActions.test.ts` › «correttivo 3, R4»: Mago, Acrobazia a mano, Atletica al 3°, Dedizione del Guerriero al 4° con Medicina sostitutiva. Medicina risulta occupata; Acrobazia resta deselezionabile; Atletica resta libera; togliendo Acrobazia nella finestra, Medicina torna libera |

I casi già coperti non cambiano: Dedizione del Mago con Arcano dal 3° (Medicina occupata, Furto dal 5° libero, Medicina aumentata al 7° ancora occupata) e scelta del 1° aumentata dopo (test L2-3: Furtività aumentata al 4° e all'8°, si toglie e si riprende) passano senza modifiche ai test.

### Comandi del correttivo 3

- Test mirati (`--poolOptions.forks.maxForks=2`): addestramento, slot, finestra, gradi temporanei, concessioni dei talenti, piano del banco: 14 file 639/639. `npx tsc -b` pulito; `npx eslint` sui 2 file toccati: 0 problemi.
- `npm run test:guardie` **intero** sullo stato finale: verde, 96 file 6048/6048 (32 saltati), 14 file 195/195 (3 saltati), 3 file 14/14.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (29 file del ramo, senza `--audit`): **VERDE**.
- Non eseguiti: prova nel browser e giro intero del banco (va in CI).

## Correttivo 4

Brief del coordinatore sulla punta `097c527ea` (CI e banco verdi, Claude a 0 aperti): R4 medio e R14 basso dalla verifica 3 di Codex.

| # | Gravità | Esito | Correzione | Prova (vista rossa prima del fix) |
|---|---|---|---|---|
| R4 | Media | **Corretto** | Chi addestra un'abilità lo dice ora il ricalcolo: `recalculateSkills` registra (`trainedByIncrease`, facoltativo) le abilità che un aumento **applicato** porta da non addestrate ad addestrate. `getSkillTrainingOffer` riserva tutto ciò che la scheda addestra in altro modo. Sparisce la ricostruzione degli aumenti (`firstIncrease`), che contava anche quelli dormienti, e con lei la vista senza aumenti | `skillActions.test.ts` › «correttivo 4, R4», tabella di 13 combinazioni: 9 rosse prima, 13 verdi dopo |
| R14 | Bassa | **Corretto** | Commento di `intBonusSkillPicker.test.ts` aggiornato: la scelta dormiente non dà il grado, ma la sua abilità resta riservata | Solo un commento |

La tabella copre: aumento attivo; aumento del 2° salvato da Ladro e poi Guerriero (classe singola); Doppia Classe spenta e accesa; aumento personalizzato con e senza casella; aumento e Dedizione sopra il livello; Dedizione senza aumenti; scelta a mano con aumento attivo, con aumento dormiente e con entrambi. Le schede sono congelate, quindi i dati dormienti non vengono toccati.

**Altro difetto della stessa famiglia, trovato dalla tabella e corretto.** Arcano scelto a mano al 1°, aumentato al 3°, con la Dedizione del Mago al 4°: tolto dalla finestra non si poteva più riprendere. La vista senza aumenti credeva che lo addestrasse la Dedizione, mentre sulla scheda lo addestra solo l'aumento.

**Cambio di comportamento da conoscere.** Un'abilità che un aumento addestra e che un'altra fonte darebbe **dopo** quell'aumento (una Dedizione, una scelta di Intelligenza di un livello successivo) ora è libera al 1°; prima era occupata. Se la fonte arriva prima dell'aumento, o allo stesso livello, resta occupata come prima.

### Comandi del correttivo 4

- Test mirati (`--poolOptions.forks.maxForks=2`): 40 file 1168/1168. `npx tsc -b` pulito; `npx eslint` sui 4 file toccati: 0 problemi.
- `npm run test:guardie` **intero** sullo stato finale: verde, 96 file 6048/6048 (32 saltati), 14 file 195/195 (3 saltati), 3 file 14/14.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (29 file del ramo, senza `--audit`): **VERDE**.
- Non eseguiti: prova nel browser e giro intero del banco (va in CI; il banco legge questa offerta in `sessione.ts` e `proprieta.ts`).

## Correttivo 5

Brief del coordinatore sulla punta `ebaa51a07` (CI e banco verdi; R4 e R14 chiusi): R15, R16, R17 medi di Codex e V4-1 basso di Claude.

### Causa unica di R15-R17

`recalculateCharacter` mette da parte le voci non valide prima di calcolare e le rimette al loro posto dopo; le viste della PR partivano dalla scheda salvata, dove quelle voci ci sono ancora. L'elenco ora sta in un solo punto, `getSetAsideFeats` (`ignoredFeats.ts`): talenti della stirpe di prima, voci di archetipo o di seconda classe a variante spenta, concessioni di una musa cambiata, copie in più. Lo usano `recalculateCharacter` e, tramite `withValidFeats`, tutte le viste toccate dalla PR. Nessun dato salvato cambia: la vista è una copia.

### Censimento: chi calcola gradi o caratteristiche fuori da `recalculateCharacter`

«Invalidi» = voci messe da parte; «livello» = talenti sopra il livello; «varianti» = voci di varianti spente; «Pack» = effetti del Custom Pack.

| Vista | Prima: applicava / saltava | Ora |
|---|---|---|
| `withPermanentSkillRanks` (prerequisiti dei talenti, opzioni-talento del piano) | livello, varianti, Pack / **invalidi** (R15) | **Chiusa**: tutti |
| `getSkillProficienciesBeforeIncrease` (finestra dell'aumento, banco) | livello, varianti / **invalidi** (R16), Pack | **Chiusa** per gli invalidi. Il Pack resta fuori di proposito: nel ricalcolo gli aumenti si spendono prima dei gradi del Pack |
| `sheetAbilityScores` (anteprime degli aumenti iniziali e di livello) | livello, varianti, Pack / **invalidi** (R17) | **Chiusa**: tutti |
| `getSkillTrainingOffer` (addestramento del 1°) | livello, varianti / **invalidi, Pack** | **Chiusa**: tutti |
| `getIntBonusUnavailableSkills` (abilità di Intelligenza) | livello, varianti / **invalidi, Pack** | **Chiusa**: tutti |
| `getIntBonusSkillSlots`, `getKeptIntBonusSlots`, `getSkillTrainingSlots` (numero di posti) | Calcolo delle sole caratteristiche di base: non legge talenti; varianti sì; Pack no | Invariate: i primi due sono usati così anche dal ricalcolo. Un modificatore di Intelligenza del Pack non dà posti in più, come sulla base |
| `sheetWithout` dentro `recalculateSkills` (scheda senza un talento) | Riceve i talenti già filtrati da chi chiama; Pack sì | Invariata; corretta ora anche quando la chiama una vista |
| `characterAtLevel`, `planCharacterAtLevel`, `recalculateForPlan`, `characterBeforeHeritage` nel piano | Passano da `recalculateCharacter`: tutti | Invariate |
| `abilityScoresBeforeGear` in `dedicationSpellcasting.ts`, `recalculateSpellcastingProficiency` in `secondaryClassSpellcasting.ts` | Passi interni del ricalcolo: ricevono la scheda già filtrata | Invariate |
| `getLanguageChoices` a un livello più basso (`recalcMovementSenses.ts`, grado di Società) | livello, varianti / invalidi, Pack | **Non toccata dalla PR, annotata** (secondo lotto): Società di un talento invalido può contare per Poliglotta nel piano |
| `getKineticistJunctionSkillTraining` chiamata dal piano (`kineticistPlanChoices.ts:221`) | livello, varianti / invalidi, Pack | **Non toccata dalla PR, annotata** (secondo lotto): la casella dell'abilità sostitutiva può comparire per un talento invalido |

Limite comune alle viste di un livello futuro: le concessioni che il ricalcolo aggiunge solo salendo di livello non ci sono ancora sulla scheda, quindi non contano.

### Rilievi

| # | Gravità | Esito | Prova (vista rossa prima del fix), in `vistePreparate.test.ts` |
|---|---|---|---|
| R15 | Media | **Corretto** | Taumaturgo del 4°, Natural Skill da Umano, poi Elfo: Continual Recovery non selezionabile; di nuovo Umano, selezionabile |
| R16 | Media | **Corretto** | Guerriero con Elven Lore, poi Umano, al 1°: l'aumento del 5° offre Arcano (Addestrato); di nuovo Elfo, no (Esperto) |
| R17 | Media | **Corretto** | Talento personalizzato elfico +1 Forza: entrambe le anteprime 16 da Elfo, 14 da Umano, 16 di nuovo da Elfo |
| Stessa causa | — | **Corretto** | Addestramento del 1° e scelte di Intelligenza: Elven Lore invalido non riserva più Arcano; un'abilità addestrata da un talento del Pack risulta occupata |
| V4-1 | Bassa | **Corretto** | Al 1° le scelte di Intelligenza salvate riservano la loro abilità (`keptPicksOfOtherLevels`, stesso criterio di R14). Nessun conflitto con la tabella delle 13 combinazioni, che passa senza modifiche. Una scelta a mano già salvata si può sempre togliere |

V4-1 restringe il cambio di comportamento del correttivo 4: torna occupata l'abilità di una scelta di Intelligenza; resta libera quella che, dopo l'aumento, darebbe solo una Dedizione.

### Comandi del correttivo 5

- Test mirati (`--poolOptions.forks.maxForks=2`): 53 file 1173/1173, compreso `importCycles.test.ts`. `npx eslint` sui file toccati: 0 problemi.
- `npm run test:guardie` **intero**, due giri. Il primo ha dato un rosso mio (`rawFeatsReads.audit`: mancava l'annotazione `feats-grezzo` su una riga di `ignoredFeats.ts`). Aggiunto il commento, il secondo giro intero è verde: 96 file 6048/6048 (32 saltati), 14 file 195/195 (3 saltati), 3 file 14/14.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (32 file del ramo, senza `--audit`): **VERDE**, eseguito prima di quel commento, unica modifica successiva al codice.
- Non eseguiti: prova nel browser e giro intero del banco (va in CI).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/utils/boostActions.ts` | `applyAbilityBoosts`: i posti di Intelligenza si contano sulla scheda con le regole facoltative di **questa** conferma (1). I livelli che la variante attiva non ha (graduali spenti) sono dormienti: le loro abilità restano salvate (10). `toggleBoostSource`, casella 0 del background: se coincide con la libera, svuota la libera (2). `getLevelUpBoostRules`: `usedInBlock` è tutto il blocco tranne il livello aperto (9). Nuova `sheetAbilityScores` (privata: aumenti + aumenti personalizzati + Custom Pack, come `characterRecalculator.ts:203`), usata da `previewBoostScores` (11) e dalla nuova `previewLevelUpBoostScores` (12), che calcola al livello più alto fra quello del PG e quello aperto |
| `src/components/desktop/LevelUpBoostModal.tsx` | Il prima/dopo e l'etichetta di ogni pulsante vengono da `previewLevelUpBoostScores`, non più dal calcolo inverso (12). Il promemoria «Aumenti Graduali delle Caratteristiche: in questo blocco…» sostituisce «Regola Gradual» (28) |
| `src/utils/skillActions.ts` | `getSkillTrainingOffer`: le abilità «già addestrate da altro» si calcolano senza gli aumenti di abilità dei livelli dal 1° in su (3); l'abilità in più della sovrapposizione vale solo se la sovrapposizione c'è (14). `isSkillAlreadyTrained` e la lista di `buildSkillTraining` usano la scelta di classe solo se è fra le opzioni della classe attuale; `buildSkillTraining` restituisce sempre quella salvata, che quindi resta anche con una classe senza opzioni (13). `getSavedSkillIncrease` riporta il nome alla forma dei dati (27). Nuova `canApplySkillIncrease` (19) |
| `src/components/desktop/SkillIncreaseModal.tsx` | «Applica» solo se la scelta è fra quelle offerte (19); «Grado massimo al livello N» (29) |
| `src/utils/recalcAbilitiesSkills.ts` | Studi Flessibili spostato dopo gli aumenti e i talenti, solo sulla scheda finale (guardia `beforeIncreasesOf === undefined`, come la sintonia dell'Animista in `dbb933b1b`) (18) |
| `src/utils/featSkillEffects.ts` | `TEMPORARY_RANK_FEATS`: la regola `ActiveEffectLike` di Studi Flessibili non passa più dalle regole generiche dei gradi, che la applicavano prima degli aumenti e nell'anteprima (18) |
| `docs/MAPPA-APP.md` | Due righe in «Se tocchi X»: la copia della catena dei punteggi in `sheetAbilityScores`; i gradi temporanei solo dopo gli aumenti |
| Test | `boostActions.test.ts` (4 casi), `skillActions.test.ts` (4), nuovi `LevelUpBoostModal.dom.test.tsx` (4) e `SkillIncreaseModal.dom.test.tsx` (3); aggiornati `character.test.ts` (ordine inverso) e un commento di `CharacterSheetPage.statActions.dom.test.tsx` |

Altri lettori controllati:
- `getIntBonusSkillSlots` e il ciclo di `recalculateSkills`, che già ignora le scelte oltre i posti: le abilità dormienti conservate non addestrano nulla finché il livello non torna attivo.
- `getAppliedLevelUpBoosts` e `hasAbilityBoostAtLevel`: stessa definizione di livello dormiente.
- Il banco (`certificazione/banco/sessione.ts:235-258, 1156`): usa `toggleBoostSource` casella per casella in ordine, `getLevelUpBoostRules`, `getSkillTrainingOffer` e `isSkillAlreadyTrained`, senza cambi di chiamata. Il banco non usa la variante graduale (nessun `gradual` in `src/certificazione/`): con la variante spenta `usedInBlock` è vuoto, quindi la regola del 9 non cambia la riga 1156.
- `migrateCharacter` per i doppioni importati (resta provato in `character.test.ts`).
- `previewBoostScores` la leggono `AbilityBoostModal` e il banco.
- Studi Flessibili: lo leggono anche `characterWithoutEntry` (Legame Quah, riga 153, che già lo toglie) ed `esoterica`/`featPlanChoices` (test verdi).

## Regole

- **2**: *Player Core* p. 19, «Attribute Boosts»: più aumenti ricevuti insieme vanno a modificatori diversi (riga 1875 del .txt).
- **9**: regola variante degli aumenti graduali, *Gamemastery Guide* p. 182 (AoN Rules.aspx?ID=1300, trovata dalla revisione di Claude): i quattro aumenti di un blocco sono un solo insieme e non danno due volte la stessa caratteristica. Blocchi 2-5, 7-10, 12-15, 17-20: contano anche i livelli dopo quello aperto, come fa ora la correzione.
- **3**: la finestra è l'addestramento del 1° livello e gli aumenti di abilità arrivano dal 2° in poi (stesso criterio di `characterWithoutEntry`: conta solo ciò che c'è al livello giudicato).
- **13**, **14**: il ricalcolo applica già le due regole (`recalcAbilitiesSkills.ts:217-218` per la scelta di classe, `:266` per la sovrapposizione); la finestra ora le legge allo stesso modo.
- **18**: *Player Core 2*, Flexible Studies (riga 6609 del .txt, uguale alla description del JSON). La competenza è temporanea, dura fino ai preparativi successivi e non vale come prerequisito di un'opzione permanente, per esempio un aumento di abilità o un talento.
- **8** (non corretto, deciso): *Dark Archive (Remastered)*, righe 390-400 del .txt: l'aumento di classe va a Intelligenza o Carisma secondo la mente subconscia scelta (anche riga 507); `subconscious-mind.json`; `wandering-reverie.json` (caratteristica chiave Carisma).

Casi limite provati:
- **1**: difetto volontario e aumento nella stessa conferma che si compensano (il posto resta).
- **10**: variante spenta (la scelta resta) e riaccesa (abilità di nuovo addestrata). Resta il caso «livello senza posti» del test preesistente (`intBonusSkills[2]` tolto: con la variante accesa il 2° è un livello di aumento).
- **2**: entrambi gli ordini di clic sui 525 background con opzioni; il doppione importato vale ancora un solo aumento.
- **9**: livello aperto al centro (4°) e all'inizio (2°) del blocco.
- **12**: caratteristica a 18 (Forza, +1) e sotto (Intelligenza, +2); livello riaperto sotto quello del PG (Q19b al 9°, riaperto il 5°: Intelligenza «19 → 20» con l'aumento del 7°, le altre come in scheda, `after` uguale a `applyLevelUpBoosts`).
- **13**: da Animista con Natura a Guerriero (la scelta non blocca) e a Mago (classe senza opzioni: la scelta resta salvata).
- **18**: senza aumento la scheda resta Addestrata grazie al talento. Nell'anteprima prima dell'aumento l'abilità è non addestrata; con l'aumento del 3° diventa Addestrata, non Esperta.

## Comandi eseguiti

- `npm ci` e `npm run generate:pf2e-data` (worktree nuovo): ok.
- Test mirati con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, uno alla volta:
  - durante il lavoro: area addestramento (`SkillTrainingModal.positions`, `skillTrainingOverLimit`, `skillTrainingSorcererDedication`, `statActions`, `classDeitySkill`, `featPlanChoices.banco`, `planChoices`, `classTrainedSkills`, `skillTrainingSlots`): 9 file, 199/199;
  - sullo stato finale: `skillActions`, `boostActions`, `LevelUpBoostModal.dom`, `SkillIncreaseModal.dom`, `CharacterSheetPage.statActions.dom`, `character`, `featSkillEffects`, `featSkillGrantWalk`, `featSkillGrantsArchetypeE2`, `skillIncreaseOrder`, `skillTrainingSlots`, `classTrainedSkills`, `characterRecalculatorInactiveOrder`: 13 file, 834/834; `esoterica`, `featPlanChoices`: verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 problemi.
- `npm run test:guardie` sullo stato finale: verde, 96 file 6048/6048 (32 saltati), 14 file 195/195 (3 saltati), 3 file 14/14; 619 s. Una prima esecuzione, partita prima delle ultime modifiche, è stata fermata.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow …` (14 file, senza `--audit`): **VERDE** (area, residui, i18n, dati, tsc, eslint su 12 file, fixture QA, test dei 7 file cambiati).

## Checklist

1. Test rosso prima del fix: **sì**, tutti i 14 (elenco sotto). Per 19, 27, 29, 18 e le due aggiunte di 12 e 13 il codice era già scritto: ho tolto le modifiche, visto i rossi e le ho rimesse.
2. Stringhe EN e IT: **sì**. I due testi cambiati sono scritti nelle finestre, in entrambe le lingue (28: anche l'inglese ora dice «Gradual Ability Boosts»).
3. Nomi inglesi nell'interfaccia italiana: **sì**, tolto «Regola Gradual» (provato a schermo in italiano).
4. Slug e `_id`: **sì** per il 18: Studi Flessibili si riconosce con `featId` o con lo slug della definizione (ricalcolo) e con lo slug di Foundry della fonte (`featSkillEffects`).
5. Livello: **sì**: 10 (livello dormiente e ritorno), 9 (livelli prima e dopo), 3 (aumenti dei livelli dopo il 1°), 12 (livello riaperto sotto quello del PG).
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati nell'inventario: **n.a.**
8. Desktop e mobile: **sì** per il codice, le finestre sono le stesse (le apre solo `CharacterSheetPage`). Non visto nel browser.
9. Doppia applicazione: **sì** per il 18: il grado di Studi Flessibili arrivava da due strade (ciclo dedicato e regola generica); ora ne resta una.
10. Il report dice quello che fa il codice: **sì**, tabelle riscontrate su diff e test.
11. Regola dal manuale: **sì** per 2, 8 e 18; il 9 l'ha trovato la revisione su AoN (*Gamemastery Guide* p. 182).
12. Advisor: **sì**, vedi sotto.
13. Estensione ad altri oggetti: **sì** dopo il correttivo 1: il Tomo del Taumaturgo ha la stessa guardia (B2).
14. Test di tutta l'area: **sì**, i file che usano le funzioni toccate (grep su `getSkillTrainingOffer`, `isSkillAlreadyTrained`, `SkillTrainingModal`, `buildSkillTraining`, `LevelUpBoostModal`, `AbilityBoostModal`, `previewBoostScores`, `flexible-studies`). Ho riscritto sulla regola un test che fissava il difetto 2 (`character.test.ts`, ordine inverso: ora `[opzione, '']`; il doppione importato resta provato a parte).
15. Tutte le strade dello stesso dato: **sì**: le anteprime al 1° e ai livelli successivi passano dalla stessa funzione; il banco usa le stesse funzioni.
16. Collisioni e doppioni: **n.a.**

## Test visti rossi prima del fix

- `src/utils/boostActions.test.ts`:
  - «rilievo L2-1…» (`{}` invece di `{ 5: ['Nature'] }`);
  - «rilievo L2-10…» (`{}`);
  - «rilievo L2-2…» (`['wis','wis']`);
  - «rilievo L2-9…» (`['con','str']`, senza `dex`).
- `src/components/desktop/LevelUpBoostModal.dom.test.tsx`:
  - «rilievo L2-12…» (`17 → 19`);
  - «rilievo L2-11…» (`19` invece di `21`);
  - «rilievo L2-28…» («Regola Gradual»).
- `src/utils/skillActions.test.ts`:
  - «rilievo L2-3…», «rilievo L2-13…», «rilievo L2-14…» (tutti `true` invece di `false`: abilità fissa);
  - «rilievo L2-18…» (`trained` invece di `untrained` nell'anteprima prima dell'aumento).
- `src/components/desktop/SkillIncreaseModal.dom.test.tsx`:
  - «rilievo L2-27…» (nessuna riga selezionata);
  - «rilievo L2-19…» (Applica attivo);
  - «rilievo L2-29…» («Max livello»).

Anche le due aggiunte dopo il secondo parere dell'advisor sono state viste rosse togliendo la modifica: «rilievo L2-12: su una scheda oltre il livello riaperto…» (Costituzione e Destrezza senza gli aumenti dei livelli dopo il 5°) e la parte Mago di «rilievo L2-13…» (`undefined` invece di `'nature'`).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375 px, in italiano.
1. `DC2-guerriero-mago-L5` → piano, livello 5, «Aumenti». Atteso: Intelligenza «16 → 18», Forza «18 → 19»; pulsante Intelligenza «16 → 18».
2. `E-cineta-weapon-infusion-L5` → piano, livello 4, aumento. Atteso: Destrezza, Costituzione e Forza spente; testo «Aumenti Graduali delle Caratteristiche: in questo blocco hai già usato: …» con Destrezza.
3. `Q19b-investigatore-L9` → «Aumenti di caratteristica», background: scegli Destrezza nella seconda casella, poi Destrezza nella prima. Atteso: nessun pulsante selezionato nella seconda casella, contatore del background 1/2.
4. `Q19b-investigatore-L9` → «Addestramento»: togli Furtività. Atteso: Furtività resta selezionabile (non fissa); rimettila e applica: Furtività Maestro in scheda.
5. `Q19b-investigatore-L9` → aumento di abilità del 7°. Atteso: «Scegli un'abilità da migliorare. Grado massimo al livello 7: Maestro».
6. `Q19b-investigatore-L9`, talento Studi Flessibili con Inganno → aumento del 3° su Inganno. Atteso: nella finestra Inganno «Non addestrato → Addestrato»; in scheda Addestrato, non Esperto.

## Non verificato

- Tomo del Taumaturgo e prerequisiti dei talenti: corretti nel «Correttivo 1» (B2, R6).
- Nessuna prova nel browser. Suite completa, build, audit e giro del banco (`sessione.cert.test.ts`, configurazione a parte) vanno in CI, li lancia il coordinatore. Il banco usa le funzioni toccate: un giro può mostrare differenze dove prima riproduceva i difetti 2, 3, 13, 14 e 18.

## Decisioni richieste

Scelte prese, da confermare:
- **2**: nella casella 0 del background, un'opzione uguale alla casella libera **svuota la libera**, invece di rifiutare il clic. Motivo: vince l'ultimo clic del giocatore e la casella libera resta da riscegliere (il contatore lo mostra).
- **10**: le abilità di Intelligenza dei livelli dormienti (aumenti graduali spenti) **restano salvate**, come gli aumenti di quei livelli (`levelUpBoosts.ts:5-8`). Il ricalcolo già non le applica.
- **3**: per l'addestramento del 1° contano solo gli aumenti di abilità. I talenti dei livelli successivi continuano a riservare la loro abilità come prima (fix stretto, consigliato dall'advisor), e così le abilità di Intelligenza dei livelli dopo (`intBonusSkills`): nessuna perdita di dati, una scelta da dichiarare. Dal correttivo R4 riserva la sua abilità anche la concessione di un talento che un aumento successivo rende attiva (l'abilità sostitutiva della Dedizione del Mago); resta libera solo l'abilità che l'aumento stesso addestra.
- **9**: il blocco graduale conta **anche i livelli sopra quello del personaggio** (il builder li conserva). Riaprendo un livello basso, una caratteristica già scelta più avanti nello stesso blocco è spenta.
- **13**: la scelta di abilità della classe precedente resta salvata (si ritrova tornando a quella classe) ma non blocca nulla.
- **19**: «Applica» è spento anche quando l'aumento salvato è su una Conoscenza che la finestra non offre più (per esempio una Conoscenza nuova salvata da un'altra strada). Si può comunque cambiare scelta.
- **28**, **29**: termini presi dal glossario e dal pannello delle varianti («Aumenti Graduali delle Caratteristiche», «grado»).

Deciso dal coordinatore:
- **8**: l'aumento di classe dello Psichico segue la mente subconscia (*Dark Archive (Remastered)*, righe 390-400). Da fare in testa al secondo lotto.

## Advisor

Due consultazioni.
- **Prima (dopo il triage)**: ha fissato l'ordine e il fix stretto del 3. Ha segnalato che il 14 aperto è quello del primo giro (quello chiuso nella #799 è del secondo). Ha chiesto di controllare i test che fissavano i difetti 2 e 9 e di provare il 18 con una sonda.
- **Seconda (prima della chiusura)**: livello dell'anteprima del 12 sopra quello del PG (fatto); il 13 che cancellava la scelta con una classe senza opzioni (fatto); il 18 da correggere ora, sul modello della sintonia (fatto: c'era una seconda strada nelle regole generiche); il banco con la regola del 9 (controllato, vedi sopra); citazioni testuali del manuale tolte dal report; nuove scelte da confermare (9, 19); la riga in MAPPA-APP.

## Candidato strumento

I rilievi di Codex restavano solo nello scratchpad del coordinatore (`codex-799-finale.txt`) e il report ne copiava solo i numeri: ricostruirli è stato il primo passo. Proposta: salvare il testo integrale dei rilievi rimandati in `docs/report/`, insieme al report. Controllo possibile: `check:delegato` potrebbe chiedere il file dei rilievi quando un report dice «rimandati».
