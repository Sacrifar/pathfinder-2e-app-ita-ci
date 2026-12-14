# Fix QA n264: testi delle condizioni e dei modificatori

Branch `claude/fix-qa-n264-testi` da `origin/lavoro/migliorie-6` (83dc09f3f). Commit dei fix: `9db3affba`.

## Esito

Fatti i sei punti, più un controllo nuovo sulle condizioni rimaste in inglese. Del punto 2 resta fuori il connettivo misto («A o B, più il pericolo»): il coordinatore ha deciso di lasciarlo com'è.

### Dopo la revisione (secondo commit)

- M1: il selettore `mutagen-lore` si legge «Conoscenza» (EN «Lore»), come la scelta dello stesso effetto (`effectChoiceLabels.ts`), non più «Conoscenza (mutageno)» (decisione del coordinatore).
- B1: il titolo del danno ha la stessa forma con e senza spunte («1d4+6», «1d4+8»).
- B2: `lantern-implement-bonus` e `check:statistic:perception` della regola di `Effect: Lantern` **non arrivano a schermo**, quindi restano nell'elenco noto. La scheda non legge quella regola: `AURA_SELF_COVERED_ELSEWHERE` (`auraSelfEffects.ts`) la esclude dall'aura, l'effetto non è in `effect-library.json` e la lanterna ha regole scritte a mano (`classFeatureChoices.ts`, `initiate-benefit-lantern`) con `implement:lantern:equipped` e `self:effect:lantern-aura`. Sul Taumaturgo con lanterna e aura accesa le righe opzionali e il pannello portano solo `implement:lantern:equipped` e `action:recall-knowledge` (test).

### Riga fra le abilità (terzo commit)

La riga che il Mutageno Cognitivo aggiunge con «Conoscenza» ora si legge «Conoscenza (Mutageno)» (EN «Lore (Mutagen)»), non «Conoscenza (mutageno)» / «Mutagen Lore». L'app non chiede l'argomento della Conoscenza (la scelta dell'effetto è solo `mutagen-lore`), quindi vale il caso «senza scelta» indicato dal coordinatore; forma del glossario «Conoscenza (Argomento)» (`docs/GLOSSARIO-IT.md:40`).

Il nome interno resta `Mutagen Lore` (selettori del tiro e bonus lo usano): cambia solo ciò che si scrive. `translations.ts` ha la voce italiana in `skillTranslations` e `getSkillNameEn` per l'inglese, usata da: colonna delle abilità e nome del tiro (`CombatColumn.tsx`), scheda del telefono (`MobileCharacterSheet.tsx`), finestra dell'abilità (`SkillActionsModal.tsx`), stampa (`printSheet.ts`), etichetta dell'iniziativa (`initiativeSkill.ts`) e `getLoreSpellings`, da cui il client del GM toglie il nome dell'abilità dai tiri di iniziativa pubblici (senza, «Lore (Mutagen)» sarebbe arrivato ai giocatori).

Non cambiato: `ItemActivationsSection.tsx` scrive il nome di un'abilità solo per le prove chieste da un oggetto, che non nominano questa Conoscenza.

### Seconda revisione (Gemini, sulla punta `11708333b`)

| # | Punto | Reale? | Cosa è cambiato |
|---|---|---|---|
| 1 | `weapon-implement:equipped` restava «Equipped» | Sì nel formattatore. L'atomo sta in due regole `RollOption` di `class-features/weapon.json`; una schermata che lo mostri non l'ho trovata | La regex vale per ogni `<x>-implement:equipped`: «Implemento impugnato: Arma» / «Scudo». Test in `fixQaN264Testi.test.tsx` |
| 2 | Spunta di soli dadi lasciava «1d4 + 6+2d6» | Sulla punta `11708333b` sì; già corretto da B1 | Aggiunto il test: «1d4+2d6+6» |
| 3 | Incantesimi, impulsi ed extra del critico senza somma | Sì | `sumFlatTerms` compatta la parte di dadi e numeri all'inizio (quello che segue resta com'è) e tiene il segno degli extra; la usano `formatMultipliedTitle` (critici di armi, incantesimi, impulsi), `spellDamageTitle`, `spellHealingTitle` e `formatImpulseDamageTitle`. «1d8+8+1» → «1d8+9». Il tiro non cambia |
| 4 | Guardia con falsi positivi | Sì | Un numero o una parola di `SAME_WORDS` dopo un'etichetta italiana non conta; un numero rimasto da solo («1», «17») conta ancora. Tolti 14 atomi dall'elenco noto e la lista di atomi «uguali», sostituita da un elenco di parole |
| 5 | Le forme negate non erano provate | Sì | Gli atomi che una regola scrive negati si provano anche con «not:». Nessun atomo nuovo in inglese |
| 6 | L'elenco noto in `src/utils` farebbe diventare rossa la CI | No | `unregisteredKnownFiles` (`scripts/obsidian/fonti.mjs`, `KNOWN_LISTS`) cerca i `*.known.ts` solo in `src/audit`. `elenchiNoti.audit.test.ts` lanciato da solo: 2/2 verdi. Aggiungerlo a `EXCLUDED_KNOWN` lo avrebbe fatto diventare rosso («esclusione senza file») |

Voci tolte dall'elenco noto (14): `action:perform:opera`, `angel-form:balisse`, `angel-form:tennin`, `check:roll:total:natural:19`, `self:trait:monitor`, `slayers-stone:monitor`, `target:trait:monitor`, `target:trait:hryngar`, `target:trait:strix`, `terrain:arena` e, parole aggiunte da me oltre a quelle chieste, `dragon-form:magma` (glossario «di Magma»), `dragon-form:requiem` («Requiem» nelle tabelle tradotte), `item:base:bola` (`equipment.it.json`: «Bola»), `self:heritage:xyloshi` (`translations.ts`: «Xyloshi»).

Sulla somma del punto 3: con un tipo di danno nel testo si compatta solo il primo blocco senza spazi (quello che riceve i bonus delle spunte), così nessun numero passa da un tipo a un altro («2d6+4+1 + 1d6 fire» → «2d6+5 + 1d6 fire»).

Test riscritto sulla regola: `weaponCriticalDamage.test.ts` si aspettava il titolo «(1d8+4+1)×2 + 1d10», ora «(1d8+5)×2 + 1d10»; la formula tirata che controlla resta «1d8+4+1+1d10».

Rossi visti prima della correzione: `GlobalDiceDisplay.titoloSomma.dom.test.tsx` › «danno, critico e cura di un incantesimo», «danno di un impulso», «gli extra del critico» (il caso dei soli dadi era già verde); `rollAtomEnglish.test.ts` › «numeri, parole uguali e nomi…» (rosso sul primo scritto della regola, per `fully-flighted:2`). Non visto rosso: il test di `weapon-implement`, scritto dopo la regex.

## File cambiati e comportamento

| # | Punto | Prima | Dopo | File |
|---|---|---|---|---|
| 1 | T FL-2, implemento | «solo se: Equipped» (EN «Equipped») | «solo se: Implemento impugnato: Lanterna» (EN «Implement held: Lantern»); vale per gli undici implementi di `THAUMATURGE_IMPLEMENTS`, scudo compreso | `rollAtomLabel.ts`, `useRollAtomFormatter.ts`, `it.ts`, `en.ts` |
| 1 | `parent:equipped`, stesso buco | «Equipped» | «Oggetto equipaggiato» (EN «Item equipped») | `it.ts`, `en.ts` |
| 2 | W F1, Kanchil | «… To Avoid Danger» | «… per evitare un pericolo o una punizione» | `rollAtomWordsIt.ts` |
| 3 | V, Energetico | «non: Effetto con tratto: Senz'armi» | «non è un attacco senz'armi» (EN «not an unarmed attack»). Le altre negazioni di un tratto dell'effetto: «Effetto senza tratto: X» (EN «Effect without trait: X») | `rollAtomLabel.ts`, `it.ts`, `en.ts` |
| 4 | W F2, titolo del danno | «1d4 + 6+2» | «1d4+8» con la spunta e «1d4+6» senza, nei tasti Danno, Critico e Triplo. La formula tirata non cambia | `diceFormula.ts` (`sumFlatTerms`), `GlobalDiceDisplay.tsx` |
| 5 | V1, Mutageno Cognitivo | «Competenza Mutagen Lore» | «Competenza Conoscenza» (EN «Lore») | `effectDescribe.ts`, `it.ts`, `en.ts` |
| 6 | V3, dato | «Curare Condizione» | «Curare una Condizione» | `data/i18n/feats.it.json` |

Controllo nuovo: `src/utils/rollAtomEnglish.test.ts` raccoglie le condizioni delle regole (dati di gioco, predicati scritti a mano in `src/utils` e `src/data`, implementi del Taumaturgo), le formatta in italiano e trova quelle che ricadono sul nome inglese ricavato dallo slug. L'elenco chiuso sta in `rollAtomEnglish.known.ts` (282 atomi): un atomo nuovo in inglese, o una riga dell'elenco ormai tradotta, fa diventare rosso il test. Numeri, parole uguali nelle due lingue e nomi lasciati in originale (`SAME_WORDS`) non contano; le forme negate si provano anche con «not:». È in `scripts/test-guardie.mjs`. In `docs/MAPPA-APP.md` §2.6 c'è la nota.

Limite noto del controllo: nel codice legge solo i file direttamente in `src/utils` e `src/data` (non scende nelle sottocartelle, non legge `hooks` né `components`) e solo le stringhe scritte dentro `predicate: [ … ]` (un predicato passato in una variabile non lo vede). Nei dati guarda solo i tipi di regola che il pannello legge.

### Frasi della fonte

- Punto 2, `heritages/sprite/kanchil.json`: «+1 circumstance bonus to Deception checks to Lie when specifically attempting to avoid danger or punishment». Le parole italiane sono quelle della descrizione già tradotta del retaggio.
- Punto 3, Mutageno Energetico: «Whenever you score a hit with a melee weapon, add … damage of the attuned energy type.»
- Punto 5, Mutageno Cognitivo: «You become trained in one Intelligence-based skill [Arcana, Crafting, Lore, Occultism, Society], chosen at creation.»
- Punto 6: nome approvato in `feats.it.json:3625` (`"Treat Condition": "Curare una Condizione"`).
- Punti 1 e 4: solo etichette, nessuna regola cambiata.

### Altri lettori controllati

- Formattatore delle condizioni: lo usano `SituationalEffectsPanel`, `OptionalModifierTicks`, `PersistentStrikeButtons` e `BattleFormTab`, tutti attraverso `useRollAtomFormatter`: la correzione li copre.
- `formatSelector` (pannello, RollTwice) e `selectorLabel` di `effectDescribe` (righe delle carte): coperti dalle stesse chiavi `situational.selector.*`.
- `previewArmedToFormula` è usato anche da `impulseDamageTitle.ts`: dalla seconda revisione anche i titoli degli impulsi passano da `sumFlatTerms`.
- Gli audit `k9Impulses`, `k9Spells` e `k9Strikes` leggono i titoli del danno e ne confrontano le somme, non le stringhe: con i fissi compattati il totale è lo stesso (letti, non eseguiti).

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npx vitest run` sui 177 file di test dell'area, in 4 gruppi, `maxForks=2` | 177 file passati (33 + 35 + 52 + 57), 2571 test verdi, nessun rosso |
| `npm run lint` | 0 errori, 60 avvisi (già presenti) |
| `npx tsc -b` | pulito |
| Dopo la revisione: `npx vitest run` su 105 file (dadi, `sumFlatTerms`, Mutageno, spunte, lanterna, i18n), in 3 gruppi | 1363 test verdi su 1364; il rosso era un import mancante nel test nuovo, corretto e rilanciato (12/12). `tsc -b` pulito, `eslint` 0 errori |
| Dopo la seconda revisione e la riga fra le abilità: `npx vitest run` sull'area, in 7 gruppi, `maxForks=2` | 264 file passati, 4302 test verdi |
| `npx vitest run --config vitest.isolated.config.ts` su `i18n/index.test.ts` e `monsterRowsItScan.test.ts` | 2 file, 9 test verdi |
| `npx vitest run --config vitest.audit.config.ts src/audit/elenchiNoti.audit.test.ts` (un solo file, per il punto 6) | 2 test verdi |
| Dopo le ultime modifiche (somma per tipo di danno, tipo nella prova mobile): 53 file sui titoli e sulla scheda mobile | 825 test verdi |
| `npx tsc -b` (un errore di tipo nella prova mobile nuova, corretto) e `eslint` | `tsc` pulito; lint 0 errori, 60 avvisi già presenti |

test:guardie: non eseguito (il brief lo vieta in locale); nemmeno suite completa, audit, `check:delegato` e build, che fa la CI. In `src/audit/testoIt.known.ts` e `testoItEn.known.ts` ho cercato con grep le stringhe cambiate: nessuna riga.

## Checklist

1. Test rosso prima del fix: sì, per i sei punti (elenco sotto).
2. Stringhe in entrambe le lingue: sì, ogni chiave nuova è in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: sì per i punti del lotto; le altre condizioni ancora in inglese sono nell'elenco chiuso.
4. Slug e `_id`: n.a., nessun rilevatore di talenti o oggetti.
5. Livello: n.a., solo testi e somma nel titolo.
6. Righe inerti nel pannello situazionale: n.a., nessuna riga aggiunta.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, i componenti cambiati sono condivisi; ricette sotto a 1440 e 375.
9. Doppia applicazione: n.a., nessun numero cambia (il titolo somma, la formula tirata è la stessa).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola cambiata; frasi delle descrizioni sopra.
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: sì, due. `implement:<id>:equipped` vale per tutti gli undici implementi (il controllo nuovo li percorre). La forma «Effetto senza tratto: X» vale per ogni tratto dell'effetto negato: nei dati cercati sono 18 oltre a `unarmed` (consumable, composite, cantrip, reach, agile e altri); la copre `fixQaN264Testi.test.tsx` › «gli altri tratti negati di un effetto». Nessun numero cambia.
14. Test di tutta l'area: sì, 177 file.
15. Tutte le strade dello stesso dato: sì per le etichette (lettori sopra) e per i titoli del danno (armi, incantesimi, impulsi, extra del critico).
16. Collisioni e doppioni: nessuna chiave React, di salvataggio o di traduzione dei contenuti toccata.

## Test visti rossi prima del fix

- `src/utils/fixQaN264Testi.test.tsx`: punti 1, 2, 3, 5 e 6 (9 rossi su 11; i 2 verdi controllano che l'inglese resti com'era).
- `src/components/common/GlobalDiceDisplay.titoloSomma.dom.test.tsx`: punto 4 (1 rosso su 3: «1d4 + 6+2»; i 2 verdi sono i casi di contorno).
- `src/utils/rollAtomEnglish.test.ts`: nato insieme all'elenco chiuso, non è stato rosso prima.
- Dopo la revisione, B1: `GlobalDiceDisplay.titoloSomma.dom.test.tsx` › «senza spunta il titolo ha la stessa forma» (rosso: «1d4 + 6»).
- Dopo la revisione, M1 (attese aggiornate in `fixQaN264Testi.test.tsx`) e B2 («non arrivano gli atomi della regola di Effect: Lantern»): non visti rossi; il primo cambia solo le parole attese, il secondo documenta che il difetto non c'è.
- Riga fra le abilità: `CombatColumn.conoscenzaMutageno.dom.test.tsx`, tutti gli 8 casi rossi prima della correzione. La prova in `MobileCharacterSheet.test.tsx` è stata scritta dopo la correzione (non vista rossa); l'attesa di `mutagens.test.ts` è riscritta sul nome nuovo.

## Misure CSS

Nessun CSS toccato.

## Cosa NON è verificato

- Niente nel browser (lo fa il QA).
- `test:guardie`, suite completa, audit, isolati e build.
- La somma del titolo vale per i dadi e i numeri all'inizio della formula; quello che viene dopo il primo tipo di danno resta come scritto.

## Da ricontrollare nel browser

Ogni ricetta a 1440 e 375.

1. Taumaturgo 9° con l'implemento lanterna (il PG della riga 15 del QA T). Accendere «Impugni un implemento» e «Nell'aura della tua lanterna», aprire «Modificatori opzionali per un tiro». IT: la condizione dice «Implemento impugnato: Lanterna» insieme a «Azione: Ricordare Conoscenza»; nessun «Equipped». EN: «Implement held: Lantern». Controllare anche che nelle righe opzionali, nel pannello situazionale e nel titolo dei tiri di Percezione e Ricordare Conoscenza non compaiano «Lantern Implement Bonus», «Perception» in inglese nella scheda italiana o altri pezzi di slug: non devono esserci.
2. Spiritello con retaggio Kanchil, Guerriero 1°. Difesa → «Modificatori opzionali per un tiro». IT: «+1 Circostanza – Inganno (… solo se: Azione: Mentire, Azione: Intuire le Intenzioni, per evitare un pericolo o una punizione)». EN: la voce finisce con «To Avoid Danger», come prima.
3. `Q17a-alchimista-bombe-L12` portata al 17°, Mutageno Energetico (Maggiore), Spada Lunga +1. Pannello Effetti situazionali e spunte del danno. IT: «+2d6 – Danni in mischia (Mutageno Energetico (Maggiore); solo se: non è un attacco senz'armi)». EN: la condizione finisce con «only if: not an unarmed attack)».
4. `I7a-kholo-evaso-L8`, «Zerk (Stadio 1)», pannello dadi del Pugno. Senza la spunta della dipendenza: titolo «Tiro del danno: 1d4+6 contundente», critico «(1d4+6)×2», triplo «(1d4+6)×3». Con la spunta: «1d4+8», «(1d4+8)×2», «(1d4+8)×3»; il tiro somma +8. EN: stesse formule.
5. `Q27-guerriero-corsaro-sottomarino-L5`: +Bonus → Effetti → «Mutageno Cognitivo (Maggiore)», abilità «Conoscenza». IT: anteprima e carta «+7 Competenza Conoscenza». EN: «… Lore». Con la carta accesa, fra le abilità c'è «Conoscenza (Mutageno)» (EN «Lore (Mutagen)»): controllare la riga a 1440 e 375, il nome del tiro («Prova di Conoscenza (Mutageno)» / «Lore (Mutagen) Check»), il titolo della finestra che si apre toccando la riga e la vista di stampa.
6. Solo nei dati, come diceva il rilievo: lo copre il test (nessuna occorrenza di «Curare Condizione» in `feats.it.json`). Se la descrizione di «Cura Olistica» (Holistic Care, `_id` 1WfvvjjObPKeZyid) compare a schermo, deve dire «Curare una Condizione»; non ho verificato che sia questo il testo mostrato.

7. Stregone con Guarigione lanciata da uno slot (non ho una fixture indicata): aprire il tiro a due azioni e accendere la spunta «Potenza Stregonesca». Il titolo del tasto della cura ha un solo numero fisso dopo il dado (grado 1: «1d8+9», non «1d8+8+1»). Lo stesso per un incantesimo di danno con un fisso più una spunta, anche sul critico.
8. Un impulso con un numero fisso nel danno e una spunta al danno: un solo numero fisso nel titolo, sul normale e sul critico.

## Visto di passaggio

- Condizioni miste «e/o»: il Kanchil resta un elenco a virgole, mentre la regola è «(Mentire o Intuire le Intenzioni) più il pericolo». `r6SoloSeOr.test.ts` si aspetta apposta l'elenco semplice per i misti: per cambiarlo serve una decisione.
- 282 condizioni si leggono ancora col nome inglese dello slug (`UNTRANSLATED_ATOMS` in `rollAtomEnglish.known.ts`): serve un lotto di nomi.
- Refusi nei dati di Foundry: `target:trait:contruct`, `item:trait:posion`. Non corretti.
- QA V, fuori lista 2 (Mutageno Cognitivo, grado mostrato «non addestrata»): non è tra i punti di questo lotto.
- `docs/report/fix-compagni-testi.md`, riga 4, si aspettava «Curare Condizione»: ora il nome è «Curare una Condizione».
- Nel worktree c'era `docs/report/qa-n264-T.md` non tracciato, non mio: lasciato dov'era.

## Decisioni

- «Implemento impugnato: <nome>» / «Implement held: <name>».
- «per evitare un pericolo o una punizione» per `to-avoid-danger`.
- «non è un attacco senz'armi»; negli altri casi «Effetto senza tratto: X».
- «Oggetto equipaggiato» per `parent:equipped`.
- Si sommano solo i titoli, non la formula tirata. I titoli sono compatti anche senza spunte («1d4+6»), dopo la revisione (B1).
- Treat Condition = «Curare una Condizione».
- Le condizioni fuori dal lotto vanno in un elenco chiuso invece di essere tradotte qui.

## Advisor

Tre consultazioni. La terza (seconda revisione) ha fatto restringere la somma quando c'è un tipo di danno, controllare `Bola`, `Magma` e `Requiem` e leggere gli audit che usano i titoli. La prima ha portato a: tradurre solo i casi del QA e chiudere il resto in un elenco; includere gli atomi degli implementi nella scansione; una voce intera per «non è un attacco senz'armi» invece di cambiare il «non:» generico; lasciare i misti «e/o» tra le cose viste. La seconda ha fatto ricontrollare le occorrenze di «Curare Condizione» e le vecchie frasi negli elenchi noti (nessuna), correggere il conteggio degli implementi, dichiarare l'estensione ai tratti negati e rendere esatte le ricette 3, 5 e 6.

## Candidato hook

`npx vitest run <177 percorsi>` → su Windows «La riga di comando è troppo lunga», nessun test eseguito: lanciare a lotti (lezione già in `docs/lezioni/test-tipi-lint.md`).

`npx vitest run --config vitest.isolated.config.ts <file> --poolOptions.forks.maxForks=2` senza `minForks=1` → «options.minThreads and options.maxThreads must not conflict», nessun test: aggiungere `--poolOptions.forks.minForks=1` (lezione già in `docs/lezioni/test-tipi-lint.md`).
