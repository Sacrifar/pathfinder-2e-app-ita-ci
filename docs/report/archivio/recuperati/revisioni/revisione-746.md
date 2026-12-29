# Revisione PR #746: fix del QA n264, testi (2026-12-13)

PR https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/746, punta `11708333b`, base `83dc09f3f` (`lavoro/migliorie-6`). Report del delegato: `docs/report/fix-qa-n264-testi.md`.

## Esito

**Da correggere prima dell'unione:** 0 alte, 1 media (il nome «Conoscenza (mutageno)»), 2 basse. Gli altri cinque punti e la guardia nuova vanno bene.

## Nomi (GLOSSARIO-IT, translations)

| Punto | Testo nuovo | Esito |
| --- | --- | --- |
| 6 | «Curare una Condizione» | **Giusto.** È il nome approvato del talento in `feats.it.json:3625` (`"Treat Condition": "Curare una Condizione"`), già usato in altre descrizioni (`feats.it.json:9294`). «Curare Condizione» non compare più in `src`, tranne che nel test che ne controlla l'assenza. Il glossario non ha una voce propria, quindi vale il nome del talento. |
| 5 | «Conoscenza (mutageno)» | **Non segue la forma.** Vedi M1. |
| 1 | «Implemento impugnato: Lanterna», «Oggetto equipaggiato» | Coerenti (implemento è il termine usato per il Taumaturgo; il nome viene da `getImplementName`). |
| 2 | «per evitare un pericolo o una punizione» | Prese dalla descrizione italiana del retaggio, ok. |
| 3 | «non è un attacco senz'armi», «Effetto senza tratto: X» | Ok, la forma «Effetto senza tratto» è la simmetrica di «Effetto con tratto». |

## Titolo del danno (`sumFlatTerms`, `diceFormula.ts:49-64`)

- **Quando agisce.** La regex accetta solo formule fatte di dadi `NdM` e numeri interi con `+`/`-`. Qualunque altro testo (tipo di danno, parentesi, `@`) lascia la formula com'è.
- **Dadi.** I dadi restano tutti, nell'ordine in cui compaiono: `1d4+6+2` dà `1d4+8`, `4d8+6+2d6+2` dà `4d8+2d6+8`. Restare primo conta per il tratto fatale, perché `withFirstDiceFaces` cambia le facce del primo termine di dadi.
- **Numeri fissi.** Si sommano solo se sono almeno due; con somma 0 resta solo il dado.
- **Uso.** Agisce solo sul `title` dei tre tasti. `handleWeaponDamageRoll` tira la formula di prima, quindi il tiro non cambia.

Corretto. Il risultato non perde mai i dadi. Unico effetto collaterale: la forma del titolo cambia a seconda delle spunte (B1).

## Guardia `rollAtomEnglish.test.ts`

- **Due direzioni.** Il confronto è un'uguaglianza esatta: `found` deve essere uguale a `SAME_IN_ITALIAN` più `UNTRANSLATED_ATOMS`. Un atomo nuovo in inglese fa rosso, e anche una voce tradotta ma ancora nell'elenco fa rosso. Non è un cricchetto falso: l'elenco può solo accorciarsi e non nasconde gli atomi di questo lotto (`to-avoid-danger`, `parent:equipped`, `implement:*:equipped`, `item:trait:unarmed` non ci sono).
- **Copertura.** Legge le regole del blob dei dati con le chiavi lette dal pannello (`RULE_KEYS`), i `predicate: [...]` scritti a mano in `src/utils` e `src/data` e gli undici implementi. Il controllo «la scansione legge i dati e il codice» richiede più di 1500 atomi e quattro atomi noti, così un'eventuale scansione vuota non passa per verde.
- **Limiti (note, non rilievi).** `fromCode` non scende nelle sottocartelle e non legge `src/hooks` né `src/components`. Una regola con predicato scritta lì non sarebbe vista. Oggi le regole a mano stanno in `src/utils` e `src/data`, ma va scritto nella nota della MAPPA o reso ricorsivo. Il riconoscimento dell'inglese è solo «testo uguale al ripiego dello slug»: un nome inglese preso da un dizionario non tradotto non viene visto. È una scelta dichiarata.
- **Dimensione.** L'elenco noto è lungo (~295 atomi da tradurre). Il delegato lo segnala già come lotto di nomi da fare.

## Rilievi

### Alte
Nessuna.

### Medie

**M1. «Conoscenza (mutageno)» non segue la forma delle Conoscenze, ed è un termine nuovo.** `src/i18n/it.ts:5867-5868`
- **La regola del glossario.** `GLOSSARIO-IT.md:40` e `:141-142` (lotti di uniformazione B e D) vogliono «Conoscenza (X)», dove X è l'**argomento** con la maiuscola, preso da `loreSubtypeTranslations` (Conoscenza (Scrittura), (Navigazione), (Guerra), (Melme)…).
- **Il problema.** `mutagen-lore` non è una Conoscenza sul «mutageno». È la Conoscenza che il giocatore sceglie con il Mutageno Cognitivo (`errataSystem.ts:581`). La scelta dello stesso effetto la chiama già «Conoscenza» (`effectChoiceLabels.ts:72-73`).
- **Scenario.** La carta dice «+7 Competenza Conoscenza (mutageno)», che si legge come «Conoscenza sull'argomento mutageno», con l'argomento in minuscolo. La scelta, nella stessa finestra, dice «Conoscenza».
- **Fix consigliato.** «Conoscenza», uguale alla scelta (EN «Lore»). In alternativa una forma estesa approvata, per esempio «Conoscenza scelta col mutageno».
- **Approvazione.** È comunque un testo italiano nuovo, quindi va approvato.

### Basse

**B1. Il titolo del danno cambia forma con o senza spunte.** `GlobalDiceDisplay.tsx:963-977`
- Senza spunte resta «1d4 + 6», con gli spazi, perché c'è un solo numero fisso e `sumFlatTerms` restituisce la formula com'è. Con una spunta diventa «1d4+8», senza spazi.
- Fix consigliato: `sumFlatTerms` normalizza sempre la formula senza spazi, anche con un solo numero fisso.
- È solo aspetto, la decisione del delegato è dichiarata. Si può anche accettare.

**B2. Da verificare: nella stessa scheda del Taumaturgo con la lanterna restano due condizioni in inglese.** `rollAtomEnglish.known.ts:48`
- L'elenco noto contiene `lantern-implement-bonus` e `check:statistic:perception`. Tutti e due vengono dalla regola di `Effect: Lantern` (`feat-effects/effect-lantern.json`: `FlatModifier perception/skill-check +1` con predicato `lantern-implement-bonus`, `action:recall-knowledge`, `or: [check:statistic:perception, item:trait:visual]`).
- È l'effetto dell'aura che la ricetta 1 accende («Nell'aura della tua lanterna»).
- Se quella riga compare fra i «Modificatori opzionali per un tiro», può mostrare «Lantern Implement Bonus» o «Statistic Perception» accanto alla condizione appena corretta.
- Fix consigliato: aggiungere alla ricetta 1 del QA di controllare anche quella riga e, se l'inglese si vede, tradurre questi due atomi in questo lotto. È la stessa schermata del rilievo T FL-2.

### Preesistenti fuori ambito (già nel report del delegato)

- Condizioni miste «e/o» del Kanchil mostrate come elenco a virgole: serve una decisione, oggi `r6SoloSeOr.test.ts` vuole l'elenco semplice.
- Circa 295 atomi in inglese: lotto di nomi.
- Refusi Foundry `target:trait:contruct` e `item:trait:posion`: si possono correggere con un errata (`fixKnownRuleTypos`).
- Il titolo del danno degli impulsi (`impulseDamageTitle.ts`) non somma i numeri fissi.

## Cosa non ho fatto

Non ho lanciato test né suite e non ho aperto il browser. Ho controllato i nomi su `GLOSSARIO-IT.md`, `translations.ts` (`loreSubtypeTranslations`) e `feats.it.json`.

---

## Ricontrollo alla punta b5dab7cc3 (diff 11708333b..b5dab7cc3)

Il diff tocca 25 file, +377 −93. Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

### Esito

**Approvabile: 0 bloccanti, 0 alte, 0 medie, 0 basse.** M1, B1 e B2 sono chiusi, così come i cinque punti della seconda revisione. Restano due note cosmetiche (C1, C2), che non sono errori.

### I miei rilievi

- **M1, chiuso.**
  - Le etichette del selettore ora dicono «Conoscenza» / «Lore» (`it.ts`, `en.ts`).
  - La riga fra le abilità è «Conoscenza (Mutageno)», presa da `skillTranslations['Mutagen Lore']` tramite `getLoreNameIt`, secondo la decisione del coordinatore.
  - In inglese la riga dice «Lore (Mutagen)» grazie a `getSkillNameEn`, usato in colonna, telefono, finestra delle azioni, iniziativa, stampa e `getLoreSpellings`.
  - La forma «Conoscenza (Argomento)» con la maiuscola segue il glossario (riga 40 e lotto D).
- **B1, chiuso.** `sumFlatTerms` toglie gli spazi anche quando c'è un solo numero fisso («1d4 + 6» diventa «1d4+6»), così il titolo si legge allo stesso modo con e senza spunte. Il test DOM controlla il titolo con e senza la spunta di soli dadi.
- **B2, chiuso.** `rollAtomLabel.ts` riconosce `([a-z]+)-implement:equipped`. Nei dati esistono solo `shield-implement` e `weapon-implement`; il test controlla «Implemento impugnato: Arma/Scudo» e la forma EN.

### Punti chiesti

1. **`weaponCriticalDamage.test`, «(1d8+5)×2 + 1d10»: è una correzione vera, non un test riscritto per avere verde.**
   - Prima la somma la faceva chi chiamava la funzione: `GlobalDiceDisplay` applicava `sumFlatTerms` prima di `weaponCriticalDamage`. Ora la fa `formatMultipliedTitle`, e quella chiamata è stata tolta. Il titolo del pulsante quindi non cambia; cambia l'uscita della funzione, e lo stesso titolo vale ora anche per incantesimi e impulsi.
   - Il test continua a verificare il tiro vero: `rollFormula` resta `1d8+4+1+1d10` e coincide con il tiro che consuma la spunta. (1d8+5)×2 e (1d8+4+1)×2 danno lo stesso totale.
2. **La somma con un tipo di danno tocca solo il primo blocco: corretto.**
   - Senza tipo, se la formula è fatta solo di termini, viene sommata tutta. Altrimenti si prende solo il primo blocco senza spazi (`(?=\s|$)`) e il resto si accoda intatto.
   - Esempi coperti dai test: `2d6+4+1 + 1d6 fire` → `2d6+5 + 1d6 fire`; `2d6 fire + 2 persistent fire` resta uguale; `1d8+8+1 vitality` → `1d8+9 vitality`.
   - Un blocco che finisce attaccato a una parola (ad esempio `2fire`) non corrisponde e la formula resta com'è.
   - Il segno iniziale degli extra del critico si conserva (`+1d10+5+2` → `+1d10+7`, `-1` → ` - 1`). Il tiro non passa mai da `sumFlatTerms`.
   - Gli altri titoli toccati sono `spellDamageTitle` e `spellHealingTitle` senza fattore, `formatImpulseDamageTitle` (solo il termine iniziale con il suo tipo, prima di `typed()`) e gli extra del critico in `formatMultipliedTitle`.
3. **Atomi tolti dall'elenco noto: tutti davvero invariati.**
   - `dragon-form:magma` e `dragon-form:requiem`: la tabella di Forma di Drago in `spells.it.json` (voce `5c692cCcTDXjSEzk`) scrive «Magma» e «Requiem».
   - `item:base:bola`: `equipment.it.json:655` dà «Bola» = «Bola».
   - `self:heritage:xyloshi`: `translations.ts:428` dà Xyloshi = Xyloshi.
   - `angel-form:balisse` e `angel-form:tennin`: glossario riga 107, «invariati (utente 2026-11-20)».
   - `target:trait:hryngar`: Hryngar in originale (glossario righe 171 e 187).
   - `target:trait:strix`: stirpe in originale (riga 172).
   - `self:trait:monitor`, `target:trait:monitor`, `slayers-stone:monitor`: «Monitor resta» (righe 172 e 393, come `traitLabel.ts`).
   - `action:perform:opera` e `terrain:arena`: sono parole italiane.
   - `check:roll:total:natural:19`: «d20 naturale: 19».
   - `Agile` resta corretto: in `traitLabel.ts:66` agile = «Agile» (finesse = «Accurata»).
4. **La guardia resta un cricchetto vero.**
   - L'elenco noto è confrontato per uguaglianza esatta.
   - `SAME_WORDS` salva una parola solo se tutto ciò che la precede è già in italiano: c'è il controllo sui `prefixes`, e il test verifica che `fully-flighted:2` e `dance-of-intercession:1` restino segnalati.
   - Un numero da solo resta segnalato. Le forme negate vengono provate (`not:playing`).
   - Il limite già noto è che `fromCode` non è ricorsivo. Concordo con il delegato: il punto 6 (registro di elenchiNoti) non è un difetto, perché `rollAtomEnglish.known.ts` è letto solo dal suo test.

### Note cosmetiche (non sono rilievi)

- **C1:** `GlobalDiceDisplay.tsx:970` e `:977`, `withoutTypedDice(...),criticalExtra`: manca lo spazio dopo la virgola.
- **C2:** il commento d'intestazione di `weaponCriticalDamage.ts:8` mostra ancora il titolo `(1d8+4+1)×2 + 1d10`, mentre ora è `(1d8+5)×2 + 1d10`.

### Non verificato

Non ho lanciato test né suite e non ho aperto il browser. Non ho cercato altri punti dello schermo che scrivano in inglese il nome interno «Mutagen Lore» oltre ai sei corretti.
