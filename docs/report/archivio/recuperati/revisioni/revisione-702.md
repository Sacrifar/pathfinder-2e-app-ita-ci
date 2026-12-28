# Revisione PR #702 — `claude/fix-true-shapeshifter` (8d0297b8d)

## Ricontrollo del delta (27108e8fd)

La base cad54a4fd è unita: `merge-tree` con `lavoro/migliorie-6` è pulito. Ho rivisto il diff da cad54a4fd: 45 file, solo i commit di U.

L'unione 078978c46 ha un conflitto in `battleFormFeatCoverage.test.ts`, che si vede con `--remerge-diff`. È risolto bene:
- tolte le 11 voci `GRUPPO_4`, già tolte dalla base dopo la #698;
- tolto True Shapeshifter.

**Verdetto: da correggere, 0 alte, 0 medie, 1 bassa (B2, solo formattazione).**

### Bassi
**B2 — Due righe sistemate male dal commit f42cf43c4 (solo formattazione, nessun effetto).**
- `DesktopCharacterLayout.tsx:184`: le dichiarazioni di `hasBarbarian` e `hasCommander` sono finite sulla stessa riga, separate da quattro spazi (prima erano su due righe). Va ripristinato l'a capo.
- `useTurnEffects.ts:4`: nell'import manca lo spazio in `isInitiativeResetTransition,endedTurnKey`.

### B1: risolto
- `useDraftNumber` salva solo il valore finale: su Invio, quando il campo perde il focus, o quando la finestra si chiude (pulizia all'unmount, perché Esc e il tasto indietro non fanno blur).
- Non salva se il valore non è cambiato.
- Il riferimento `draftRef` evita il doppio salvataggio con Invio seguito da blur.
- Un campo svuotato vale 0 nei PF temporanei; per i PF massimi torna al valore salvato.
- «Cancella» e i pulsanti −/+ del telefono scartano la bozza prima di scrivere.
- Così passa un solo valore: scrivere 17 su una Furia da 22 lascia i PF della Furia (`tempHpLeft` 17) e la Furia li toglie. Lo prova `HPManageModal.rageTempHp.dom.test.tsx`.
- Il campo «PF massimi» del telefono ha la stessa correzione: un valore intermedio sotto i PF attuali li avrebbe tagliati.

### Funzioni mancanti aggiunte — giuste
Le regole sono verificate sul Player Core 2 txt:
- Rage, riga 4555: «Requirements You aren't fatigued or raging»; «Rage lasts for 1 minute, until you fall unconscious, or until the encounter ends»; «can't gain temporary Hit Points from using the Rage action again for 1 minute».
- Revitalizing Rage, riga 4640: «you need only to spend at least one full turn not in a Rage».
- Second Wind, righe 4840-4854: «gain temporary HP from the Rage even if 1 minute hasn't passed … once this Rage ends you become fatigued until you rest for 10 minutes».

Come le implementa la PR:
- **L'attesa** (`rageTempHpLock`):
  - parte da 10 round a ogni `stopRaging`;
  - si conta alla fine dei propri turni (`tickRageTempHpLock`, prima di `tickRage`), quindi una Furia che finisce in questo turno conta dal turno dopo;
  - si toglie con il pulsante «È passato 1 minuto», con il riposo lungo e quando si azzera l'iniziativa;
  - `startRaging` durante l'attesa dà 0 PF temporanei, e l'avviso spiega perché.
- **Revitalizing Rage** (Barbaro di 17°, prima classe o Classe Doppia):
  - la Furia fermata nel proprio turno lascia 2 fini turno di attesa;
  - quella che scade con il turno (`tickRage`) ne lascia 1;
  - in tutti e due i casi l'attesa è esattamente un turno intero senza Furia.
- **Second Wind:** c'è solo durante l'attesa, come pulsante a parte. Dà i PF e alla fine della Furia aggiunge Affaticato. Affaticato blocca la Furia successiva, come dice il requisito.
- **Privo di sensi o Morente** (che fa perdere i sensi): `recalculateCharacterInner` chiama `stopRaging` prima di ogni regola, e il pulsante resta spento con il motivo.
- **Affaticato:** blocca solo l'inizio della Furia, non una Furia già accesa. Il blocco vale nel pulsante, nella finestra del Barbaro e nella spunta del pannello situazionale.
- **Fine dell'incontro:**
  - `isEncounterEndTransition` legge `initiativeClearedAt`, il campo che «Svuota iniziativa» già scrive (`gmSession.ts:734`, ed è nelle regole di Firestore);
  - funziona solo nella sessione GM e con la scheda aperta, come gli altri effetti dei turni;
  - nello stesso aggiornamento, la fine del turno parte dalla scheda già azzerata (`current = reset`): è il caso della Furia che si riaccendeva al round 1.
- **Dedizione del Barbaro:** la Furia resta nel pannello situazionale. Nelle Azioni c'è solo l'avviso (`ArchetypeRageNotice`), senza un secondo pulsante. Revitalizing Rage non vale per la dedizione: giusto, è un privilegio di classe.
- **descriptionIt inventata di True Shapeshifter:** tolta, resta solo `nameIt`.

### True Shapeshift — giusto
- **Regola** (Player Core txt, riga 10686 circa): «Requirements You're under the effects of untamed form; Effect You change into any other shape on your untamed form list. If the duration of that shape is different from the one you were previously in, use the shorter duration to determine your duration remaining».
- **`canTrueShapeshift`** richiede True Shapeshifter, Forma Selvaggia accesa e una forma presa da Forma Selvaggia.
- **`trueShapeshiftDuration`:** prende la più breve delle due durate e toglie i round già passati. Se il risultato è 0 o meno, il cambio è bloccato con il motivo. Una durata senza scadenza vale -1.
- **Cose che restano invariate nel cambio:** lo stesso rango (anche con Form Control), il momento d'inizio e la resistenza di Dragon Shape scelta al lancio.

### Decisioni da giudicare
- **(a) Con Vera Metamorfosi i PF temporanei restano quelli che si hanno: d'accordo.**
  - True Shapeshift non lancia un incantesimo nuovo: «you change into any other shape». I PF temporanei sono un effetto del lancio di Forma Selvaggia, quindi la forma nuova non ne dà.
  - `tempHpGranted` della forma precedente viene conservato, così alla fine la forma toglie quello che resta, come prima del cambio.
  - La riga della linguetta dice «rimasti da prima».
- **(b) La Furia chiusa a fine incontro non lascia l'attesa di 1 minuto: accettabile come scelta da tavolo.**
  - Il testo lega l'attesa al tempo («for 1 minute»), non all'incontro, quindi alla lettera l'attesa dovrebbe restare.
  - La scheda però conta il tempo solo in iniziativa. Finito l'incontro, si passa all'esplorazione, che di solito va a passi di 10 minuti (Treat Wounds, Refocus). In quasi tutti i casi il minuto è già passato quando arriva l'incontro successivo.
  - Lasciare l'attesa obbligherebbe a premere «È passato 1 minuto» dopo ogni scontro. Se il giocatore se ne dimentica, la Furia successiva non dà PF: un errore più frequente di quello che si evita.
  - Resta sbagliato solo il caso raro di due incontri a meno di un minuto l'uno dall'altro. Vale lo stesso per l'azzeramento dell'iniziativa a round 1, che già toglieva l'attesa.
  - Va bene, ma lo scriverei tra le scelte nel report e nella mappa.

### Da ricontrollare nel browser (in più)
- **Campo PF temporanei:**
  - Furia 22, scrivi 17 e premi Invio → 17; «Termina Furia» → 0;
  - scrivi 40 e premi Esc → 40 salvato.
- **Attesa:** dopo «Termina Furia» compare «round rimasti: 10». «Entra in Furia» dà 0 PF, con l'avviso. Con Secondo Respiro arrivano i PF, e alla fine c'è Affaticato con il pulsante spento.
- **Fine dell'incontro:** in sessione GM, «Svuota iniziativa» chiude la Furia del giocatore e la Furia non si riaccende.
- **FT9:** Vera Metamorfosi da Kaiju a un'altra forma: i round rimasti sono quelli della durata più breve, e i PF temporanei sono «rimasti da prima».

### Comandi eseguiti (ricontrollo)
- `git fetch`, `git log --first-parent` e `git diff` da cad54a4fd.
- `--remerge-diff` di 078978c46 e `merge-tree` con la base.
- Lettura di `barbarianRage.ts`, `rageTempHp.ts`, `turnEffects.ts`, `useTurnEffects.ts`, `characterRecalculator.ts`, `RestModal.tsx`, `useDraftNumber.ts`, `HPManageModal.tsx`, `MobileDraftNumberField.tsx`, `RageTempHpLockNotice.tsx`, `TrueShapeshiftPicker.tsx`, `druidWildShapeBattleForm.ts`, `BattleFormTab.tsx` e dei testi IT.
- Grep su `initiativeClearedAt` e `dragonResistance`.
- Player Core 2 txt: Rage, Revitalizing Rage, Second Wind. Player Core txt: True Shapeshifter.
- Nessun test lanciato.

---

Ho rivisto solo i commit dopo 8266bcc1f (#701): 1ebd9d970, 7256b4513, c51ac9be4, 8d0297b8d, più l'unione d75010d82.

- L'unione di d75010d82 non ha conflitti risolti a mano: `--remerge-diff` è vuoto.
- `merge-tree` è pulito con `lavoro/migliorie-6` (418d094b0), con la #700 e con la #699.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa (B1).**

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi

**B1 — Se il giocatore scrive a mano un valore più basso nel campo «PF temporanei» durante la Furia, i PF della Furia restano a fine Furia (e con Dragon Transformation la forma non toglie più i suoi).**

Perché proprio «a due cifre»:
- il campo di `HPManageModal.tsx` (riga 279) chiama `handleSetTempHP` → `onHPChange` a **ogni tasto**;
- sia su desktop (`applyHpChange` → `onCharacterUpdate`) sia su mobile, `handleCharacterUpdate` di `CharacterSheetPage` (riga 145) esegue `recalculateCharacter`, e quindi `reconcileRageTempHp`, su ogni valore intermedio;
- per scrivere un numero a due cifre si passa sempre da un valore di una cifra (o da 0, se il campo viene svuotato), che è più basso. `tempHpLeft` cala a quel valore; la seconda cifra fa poi salire la riserva sopra `tempHpLeft`, e `reconcileRageTempHp` la tratta come «un'altra fonte che ha alzato la riserva»: `tempHpLeft = 0`.

Esempi concreti (FT8, Furia 22):
- **Il giocatore segna a mano 5 danni sui temporanei:** scrive 17 al posto di 22. Passa da «1» (`tempHpLeft` 1), poi da «17» (17 > 1, `tempHpLeft` 0). «Termina Furia» lascia 17 PF temporanei; la regola li toglie tutti (Player Core 2, Rage: «When you stop raging, you lose any remaining temporary Hit Points from Rage»).
- **Stesso giro con Dragon Transformation accesa** (22 + 10 = 32, scritto 27): alla seconda cifra scatta anche `formTempHpReplaced`, perché la forma ha i PF sommati. «Termina forma» non toglie più i suoi 10 e «Termina Furia» non toglie niente: restano 27, mentre il risultato giusto è 0.
- **Con una sola cifra** (scrivere 7) il conto torna: questo è il limite che U dichiara.

È un difetto, non solo un limite.
- Correggere a mano il campo dei temporanei è un modo normale di segnare i danni al tavolo, e il risultato è sbagliato senza nessun avviso.
- La causa non è la regola di `reconcileRageTempHp`, che va bene per gli scrittori «atomici» (pulsanti, campo del danno, effetti, alleati). La causa è che il campo scrive ogni valore intermedio.
- Correzione consigliata: il campo «PF temporanei» salva solo il valore finale. Tiene una bozza locale e la conferma su blur o Invio, come già fa il campo del danno (`customHPValue`). Così passa un solo valore:
  - 17 < 22 resta della Furia e si perde a fine Furia;
  - 40 > 22 è «un'altra fonte» e resta, come vuole la decisione di U.
- Il campo è lo stesso su desktop e mobile, quindi un solo fix copre tutti e due. Servono un test DOM che scriva «17» tasto per tasto e controlli che a fine Furia il valore sia 0, e la ricetta 3 del report da ripassare.

## Controllato

### Fine della Furia — giusta, a parte B1
- **Regola:** Player Core 2 txt, riga 4555: «When you stop raging, you lose any remaining temporary Hit Points from Rage». Si perdono i PF che restano della Furia, non quelli di un'altra fonte.
- **`tempHpLeft` e `reconcileRageTempHp`:** sono un modulo foglia, chiamato alla fine del ricalcolo e all'inizio di `stopRaging`.
  - Se la riserva cala, la parte della Furia cala.
  - Se un'altra fonte la supera (i PF temporanei non si sommano: la riserva più alta sostituisce), la parte della Furia va a 0.
  - Una Furia salvata prima del campo non viene toccata.
- **`startRaging`:** la parte è 0 se la riserva c'era già ed era uguale o più alta (la Furia non ha messo niente). È giusto.
- **`stopRaging`** toglie `rageLeft` dalla riserva attuale.
  - Per le Furie salvate senza il campo tiene la vecchia euristica (riserva ≤ PF concessi → tutta della Furia).
  - Con una forma di Furia: prima termina la forma, poi rientra con la riconciliazione.
- **Le strade che chiudono la Furia** passano tutte da `stopRaging`:
  - `RageToggle`, `BarbarianModal`, il pannello situazionale e `tickRage` (`turnEffects.ts:80`);
  - Furious Finish (`barbarianFeatEffects.ts:74`);
  - **`RestModal`**, che ora chiama `stopRaging` prima del ricalcolo. Prima azzerava `activeRage` e lasciava i PF temporanei; la riga a parte per la forma ora è inutile ed è stata tolta.
  - L'unico `activeRage: undefined` rimasto è il valore iniziale di `createEmptyCharacter`.
- **Renewed Vigor:** «durano fino alla fine della Furia», quindi sono della Furia: `tempHpLeft = value`. Insieme a `formTempHpReplaced` è giusto.
- **Dragon Transformation:** i PF della forma sommati a quelli della Furia diventano della Furia. Sommati alla riserva di un'altra fonte restano separati.
- **Ricetta 5** (22 → forma 32 → −5 → fine forma 17 → fine Furia 0): torna con il codice.
- **Forma accesa prima della Furia** con PF più bassi (8d0297b8d): la Furia la sostituisce con `formTempHpReplaced`, così chiudere la forma non porta via i PF della Furia. È giusto e c'è il test.

### True Shapeshifter — giusto
- **Player Core txt, riga 10680 circa:** «Once per day you can cast nature incarnate, even if you don't have it prepared, to transform into a kaiju. If you have Plant Shape, you can choose to transform into a green man instead».
- **`FEAT_BATTLE_FORMS`:** due concessioni di rango 10.
  - Il kaiju c'è sempre.
  - Il green man c'è solo con `withFeat: 'Plant Shape'`, un campo che esiste già.
- **`choiceOptions`:** filtra le opzioni solo per la fonte «talento». Se l'incantesimo è anche preparato o noto, nella linguetta c'è una sola voce con tutte e due le incarnazioni: giusto, perché l'incantesimo le dà entrambe.
- **Frequenza «una volta al giorno»:** la prende da `FEAT_FREQUENCY_FROM_TEXT`, come per Rampaging Form.
- **«Uomo Verde»:** è il nome di `spells.it.json`. Nella linguetta prima compariva in inglese anche con l'incantesimo: ora non più.
- **La guardia:** il talento non è più in `ESCLUSI`, quindi da ora la guardia lo controlla.
- **«True Shapeshift»:** l'attività che cambia forma restando in Forma Selvaggia manca. U l'ha segnalata fuori lista.

## Fuori lista (funzioni mancanti: da assegnare)
Le prime tre le segnala anche U.
- **F1 — Furia, «can't gain temporary Hit Points from using the Rage action again for 1 minute»** (stessa frase del Player Core 2). «Entra in Furia» ridà sempre i PF.
- **F2 — Furia, «until you fall unconscious»:** cadere privi di sensi non chiude la Furia.
- **F3 — True Shapeshift:** è un'attività del talento; la linguetta fa terminare e riattivare la forma, con durata piena.
- **F4 — `translations.ts`, voce True Shapeshifter:** la `descriptionIt` è inventata. A schermo vince `feats.it.json`, quindi va solo pulita.

## Da ricontrollare nel browser
- Le ricette 1-10 del report di U.
- Dopo il fix di B1:
  - FT8, Furia 22: scrivi 17 nel campo «PF temporanei», poi «Termina Furia» → 0;
  - FT8 con forma, 32: scrivi 27, poi «Termina forma» → 17 e «Termina Furia» → 0;
  - FT8, Furia 22: scrivi 40, poi «Termina Furia» → 40.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` da 8266bcc1f.
- `git show --remerge-diff` dell'unione.
- `merge-tree` con la base, la #700 e la #699.
- Lettura di `rageTempHp.ts`, `barbarianRage.ts`, `barbarianFeatEffects.ts`, `battleFormState.ts`, `RestModal.tsx`, `featBattleForms.ts`, `battleFormTab.ts`, `HPManageModal.tsx`, `DesktopCharacterLayout.tsx`, `MobileCharacterSheet.tsx` e `CharacterSheetPage.tsx` (`handleCharacterUpdate`).
- `git grep` sugli scrittori di `activeRage` e sui chiamanti di `stopRaging`.
- Player Core 2 txt (Rage) e Player Core txt (True Shapeshifter).
- Nessun test lanciato.
