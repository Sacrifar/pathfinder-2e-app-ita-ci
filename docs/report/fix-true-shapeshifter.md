# True Shapeshifter e fine della Furia (branch `claude/fix-true-shapeshifter`)

## Esito

Fatti tutti e due i punti del brief, poi i rilievi della revisione (`docs/report/revisione-702.md`): B1, le tre funzioni mancanti e la pulizia.

- Commit: `1ebd9d970` (Furia), `7256b4513` (True Shapeshifter), poi l'unione di `origin/claude/fix-forme-talenti-2` (#701, fino a `8266bcc1f`). Dopo la revisione: `1aa1c917a` (B1), `ef62420cc` (minuto di attesa e privi di sensi), `6a6cfd049` (Vera Metamorfosi e `descriptionIt`), `308f8914b` (controlli per la Dedizione del Barbaro, resistenza e riga dei PF temporanei).
- #701 unita: `078978c46` unisce `origin/lavoro/migliorie-6` (un conflitto in `battleFormFeatCoverage.test.ts`: tolte sia le voci «gruppo 4», ormai coperte nella base, sia quella di True Shapeshifter). Dopo l'unione: `tsc -b` 0 errori; test di Furia, PF, linguetta, forme, i18n e `importCycles`: 104 file, 1795 verdi.
- PR in bozza verso `lavoro/migliorie-6`.
- Revisione: approvata con una bassa di formattazione (B2), corretta.
- Controlli col via del coordinatore, sul codice di `508c68a22`: `check:delegato --base origin/lavoro/migliorie-6` **VERDE** (45 file, `tsc -b` 0 errori, eslint 0 problemi, 51 file di test); `test:guardie` completo, audit compreso, **tutto verde** (93 + 12 + 3 file, 475 s).
- Al primo giro erano rossi tutti e due, e sono stati corretti: «Misure CSS» incompleta (compilata come prevede `DELEGA.md` senza browser) e la guardia `featLevelReaders.audit` (`hasSecondWind` leggeva i talenti senza `getEffectiveFeats`; il comportamento non cambia).

## File e comportamento

### Fine della Furia

Player Core 2, p. 72 (Rage): «When you stop raging, you lose any remaining temporary Hit Points from Rage».

- `activeRage.tempHpLeft` (nuovo, opzionale) dice quanti dei PF temporanei attuali sono della Furia. `activeRage.tempHP` resta il valore concesso.
- `src/utils/rageTempHp.ts` (nuovo): `reconcileRageTempHp`, chiamata alla fine di ogni ricalcolo e da `stopRaging`. Se la riserva cala, cala anche la parte della Furia. Se un'altra fonte la alza, la parte della Furia va a 0: i PF temporanei non si sommano.
- `startRaging`: la parte della Furia è 0 se c'era già una riserva uguale o più alta.
- `applyRenewedVigor`: i suoi PF contano come della Furia («durano fino alla fine della Furia»).
- Quando la Furia (o Renewed Vigor) sostituisce i PF temporanei di una forma già accesa, la forma non li considera più suoi: prima, terminandola, si portava via quelli della Furia mentre la Furia continuava.
- `activateBattleForm` con PF sommati (Dragon Transformation): se la riserva era della Furia, la somma è tutta della Furia; se era di un'altra fonte, resta separata.
- `stopRaging`: toglie quello che resta della Furia e lascia il resto. Per una Furia salvata prima del campo: se i PF attuali non superano quelli concessi, vanno a 0.
- `RestModal`: il riposo lungo chiude la Furia con `stopRaging` (prima azzerava `activeRage` a mano e i PF temporanei restavano). La riga a parte per la forma di furia non serve più.

### True Shapeshifter

Player Core p. 135 e description: «Once per day you can cast nature incarnate, even if you don't have it prepared, to transform into a kaiju. If you have Plant Shape, you can choose to transform into a green man instead».

- `data/featBattleForms.ts`: Natura Incarnata al 10° rango; Kaiju sempre, Uomo Verde solo con Plant Shape (campo nuovo `choiceOptions`, letto da `getBattleFormChoices` per la sola fonte «Talento o retaggio»).
- `battleFormTab.ts`: frequenza «una volta al giorno» (nei dati Foundry manca) e nome italiano «Uomo Verde» per l'opzione, che prima compariva in inglese anche con l'incantesimo.
- Tolto da `ESCLUSI` della guardia `battleFormFeatCoverage.test.ts`.
- Con l'incantesimo anche preparato o noto c'è una sola voce «Natura Incarnata», con entrambe le incarnazioni (le dà l'incantesimo).
- Fixture QA `FT9-druido-true-shapeshifter-L20`.

`docs/MAPPA-APP.md`: aggiunta la riga sui PF temporanei della Furia.

**Altri lettori controllati:** `activeRage` / `stopRaging` → `RageToggle`, `BarbarianModal`, pannello situazionale, `tickRage`, Furious Finish, Renewed Vigor, riposo lungo, `deactivateBattleForm`; `activeRage.tempHP` → `stopRaging` (Furie salvate prima del campo) e il lettore della fixture di test `maxState.ts` (la finestra del Barbaro mostra `getRageTempHP`, non il valore salvato); chi concede PF temporanei (effetti, alleati, privilegi, campo della finestra PF, mobile) passa dal ricalcolo, quindi non va toccato; `FEAT_BATTLE_FORMS` → linguetta, vista, attivazione, guardia.

## Dopo la revisione

### B1: campi che salvavano a ogni tasto

- `hooks/useDraftNumber.ts` (nuovo): il campo tiene una bozza e salva su Invio, uscita dal campo o chiusura della finestra (Esc, tasto indietro).
- Finestra dei PF, campo «PF temporanei»: usa la bozza.
- Stessa finestra, sul telefono: anche «PF massimi di base» aveva il difetto (con 4 PF su 50, il «4» di «45» faceva risultare la scheda a PF pieni, poi curata a 45). Ora usa la bozza (`mobile/MobileDraftNumberField.tsx`).
- Il campo del danno aveva già la sua bozza; il righello non scrive finché non premi «Applica».
- Il limite «numero a due cifre» che avevo dichiarato era un difetto: non c'è più.

### Minuto di attesa (Player Core 2, Rage)

«…can't gain temporary Hit Points from using the Rage action again for 1 minute»: si blocca solo il guadagno di PF temporanei, la Furia si può rifare.

- `Character.rageTempHpLock` (nuovo): lo mette `stopRaging`; 10 round, scalati a fine turno (`turnEffects.ts`).
- Revitalizing Rage (Barbaro 17°): un turno intero senza Furia.
- Second Wind (talento 2°): «Furia con Secondo Respiro» ridà i PF; alla fine di quella Furia, Affaticato.
- `RageTempHpLockNotice.tsx` (nuovo), sulla scheda e nella finestra del Barbaro: quanto manca, «È passato 1 minuto» / «È passato un turno intero», il pulsante del Secondo Respiro; in una Furia senza PF temporanei dice perché.
- Dedizione del Barbaro: entra in Furia dal pannello situazionale (riga «Furia», che un Barbaro senza talenti legati alla Furia non ha). Nelle Azioni compare solo l'avviso, con «È passato 1 minuto» e il Secondo Respiro, senza un secondo tasto Furia (`ArchetypeRageNotice`, desktop e telefono). Prima l'attesa le sarebbe rimasta senza avviso né pulsante.
- L'attesa finisce anche col riposo lungo e con l'azzeramento dell'iniziativa.

### Privi di sensi

Morente o Privo di Sensi terminano la Furia al ricalcolo (`characterRecalculator.ts`), con tutto quello che comporta `stopRaging`. Da privi di sensi «Entra in Furia» e la spunta «Furia» del pannello situazionale sono spenti, con il motivo.

### Vera Metamorfosi (Player Core p. 135)

- Nella linguetta Forma, solo con True Shapeshifter e una forma presa con Forma Selvaggia (`TrueShapeshiftPicker.tsx`; regola in `druidWildShapeBattleForm.ts`).
- Cambiano insieme `druidWildShape` e `battleForm`; stesso rango del lancio (anche con Form Control).
- Durata: la più breve delle due meno il tempo passato. `druidWildShape.durationTotal` (nuovo) la ricorda, così tornare alla forma lunga non ridà tempo.
- Resistenza di Dragon Shape: resta quella scelta al lancio (letta dalla voce di Dragon Shape, perché anche Plant Shape dà resistenza al veleno).
- Riga «PF temporanei» della linguetta dopo il cambio (`battleForm.shapeshifted`): mostra i PF rimasti e «rimasti da prima: il cambio di forma non ne dà», non il numero della nuova forma.

### Pulizia

`translations.ts`: tolta la `descriptionIt` inventata di True Shapeshifter (resta `nameIt`).

### Verifiche di questo giro

- Alla fine, tutti i test (fuori da `src/audit`) che citano Furia, finestra PF, `SheetTabContent`, linguetta Forma o Vera Metamorfosi: 53 file, 989 verdi; poi `TrueShapeshiftPicker.dom.test.tsx` con un caso in più, 3 su 3. A ogni commit prima: stato massimo, i18n, `importCycles` e forme, verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori (un avviso `react-refresh` già presente in `DesktopCharacterLayout.tsx`).
- Test visti rossi: `HPManageModal.rageTempHp.dom.test.tsx` (4 su 5 senza la bozza); `barbarianRageEnd.test.ts` (10 su 15 spegnendo l'attesa in `stopRaging` e la chiusura da privi di sensi).
- Test **non** visti rossi (nati col codice o dopo): il caso Dragon Transformation e quello dei PF massimi nel test della finestra PF (quest'ultimo riproduce anche il vecchio salvataggio a ogni tasto, che cura a 45), l'avviso della Furia, il riposo lungo e poi Furia, Secondo Respiro per `_id`, tutti quelli di Vera Metamorfosi.
- Dedizione del Barbaro: provati pannello, attesa e avviso senza tasto; non il montaggio nella scheda (ricetta 23).

## Fine dell'incontro e Affaticato (chiesti dal coordinatore dopo il primo giro)

Player Core 2, Rage: «Requirements You aren't fatigued or raging» e «Rage lasts for 1 minute, until you fall unconscious, or until the encounter ends».

### La Furia finisce con l'incontro

- Evento usato: «Svuota iniziativa» della sessione (`initiativeClearedAt`). `isEncounterEndTransition` e `applyEncounterEndEffects` in `turnEffects.ts`, collegati in `useTurnEffects.ts`: Furia finita con i suoi PF temporanei e le forme di furia, nessuna attesa per l'incontro dopo.
- Non uso solo «turno vuoto al round 1» (già usato per Sempre Pronto): scatta anche quando esce il giocatore di turno, e non scatta se i turni non sono mai partiti.
- Corretto insieme: svuotando l'iniziativa al round 1 durante il proprio turno, il conto di fine turno ripartiva dalla scheda di prima e rimetteva la Furia (provato dal test; da lettura del codice, annullava allo stesso modo l'azzeramento di Sempre Pronto).
- Senza sessione, o a scheda chiusa, l'azione resta «Termina Furia».

### Da Affaticato non si entra in Furia

- `getRageBlocker` (`barbarianRage.ts`): Affaticato, Morente o Privo di Sensi. `startRaging` non fa niente; «Entra in Furia» (scheda e finestra del Barbaro) è spento col motivo; «Furia con Secondo Respiro» non compare.
- Pannello situazionale: la spunta «Furia» è spenta, col motivo sotto la riga (è il tasto Furia della Dedizione). Chiude anche il caso «Privo di Sensi, senza messaggio» scritto sopra.
- Diventare Affaticati durante la Furia non la chiude.

### Verifiche

- Test che citano Furia, turni, pannello situazionale, `SheetTabContent` e finestra del Barbaro, più stato massimo, i18n e `importCycles`: 215 file, 3416 verdi, 3 saltati. `tsc -b` 0 errori, eslint sui file toccati 0 errori.
- Visti rossi: `useTurnEffects.encounterEnd.dom.test.tsx` (3 su 5 prima del fix; il caso del proprio turno anche togliendo solo la riga che lo protegge); quattro casi dell'Affaticato.
- Il test dell'hook usa `vi.spyOn` (non `vi.mock`) perché la suite gira con `isolate: false`; con le pagine che caricano l'hook vero, in un solo processo e con due ordini (semi 7 e 99): 8 file, 74 verdi.
- Verdi da subito (non visti rossi): riposo lungo con Secondo Respiro (il riposo toglie già l'Affaticato), spunta di un effetto «in Furia» da Affaticati (non resta accesa).

## Comandi eseguiti

Tutti i vitest con `--poolOptions.forks.maxForks=2`.

- `npm run generate:pf2e-data`: ok.
- Tutti i test che citano `activeRage`, `startRaging`, `stopRaging`, `RestModal`, Renewed Vigor, `tickTurnEffects`, forme e True Shapeshifter (esclusi quelli di `src/audit`): 58 file, 1326 verdi, 2 saltati.
- Dopo l'unione con la #701: linguetta, forme, fixture QA: 25 file, 3164 verdi, 30 saltati.
- Dopo la guardia sulla forma accesa prima della Furia: test di Furia, riposo, turni e forme più `importCycles`: 57 file, 1086 verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE.
- test:guardie: esito **tutto verde** (principale 93 file, audit 12, isolati 3).

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: sì; chiavi nuove `barbarian.rageLock*`, `barbarian.secondWind*`, `barbarian.rageNoTempHp`, `barbarian.rageKnockedOut`, `barbarian.rageFatigued`, `battleForm.trueShapeshift*`, `battleForm.tempHpKept` in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: corretto «Green man»; nessun altro nella riga nuova.
4. Slug e `_id`: sì, `true-shapeshifter` e `mGzPR7M9H733j2wN`.
5. Livello: sì, 19° senza linguetta, 20° con.
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nuova.
7. Dati calcolati nell'inventario: n.a. (`tempHpLeft` è stato della Furia, non un valore ricalcolato).
8. Desktop e mobile: la linguetta e il ricalcolo sono comuni; non guardati a schermo.
9. Doppia applicazione: sì, il riposo lungo non chiude più la forma due volte.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, pagine e frasi sopra; casi limite nei test.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori».
16. Collisioni e doppioni: sì, una sola voce con incantesimo e talento insieme.

## Test visti rossi prima del fix

- `src/utils/barbarianRageTempHp.test.ts`: 9 rossi su 16 prima del fix (fine a mano, 10 round, Furious Finish, Renewed Vigor, stesso valore già presente, Furia salvata prima del campo, tre casi di Dragon Transformation). Gli altri 7 erano già verdi e fissano che i PF di altre fonti non si perdono.
- `barbarianRageTempHp.test.ts` › «una forma con PF propri, più bassi, accesa prima della Furia…»: rosso prima della sua guardia (0 invece di 11).
- `RestModal.rageForm.dom.test.tsx` › «PF della Furia intaccati: vanno a 0»: rosso con il fix spento.
- `BattleFormTab.featSources.test.tsx` › i due primi test di True Shapeshifter: rossi prima dei dati del talento. Il terzo (attivazione e descrizione) è nato dopo il codice.

## Misure CSS

- Letta la lista «Prima di toccare un CSS» di `docs/CSS-MAPPA.md`: sì. `.rage-hp-lock` sta in `rage-toggle.css` (area della Furia, importato dall'avviso stesso, quindi caricato anche nella finestra del Barbaro e con la Dedizione); `.battle-form-true-shapeshift` sta in `battle-form-tab.css` (linguetta Forma). Niente `!important`.
- Sono elementi nuovi: non c'è un «prima». Misure non prese perché il brief non autorizza il browser per la verifica.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.rage-hp-lock` (Azioni, finestra del Barbaro) | nuovo | non misurato: nessun browser | nuovo | non misurato: nessun browser |
| `.battle-form-true-shapeshift` (linguetta Forma) | nuovo | non misurato: nessun browser | nuovo | non misurato: nessun browser |

Da ricontrollare a 1440 e 375 px: ricette 15-17 e 23 (avviso e pulsanti vanno a capo senza uscire dal riquadro) e 19-21 (riquadro di Vera Metamorfosi). Stessa cosa per la riga del motivo sotto la spunta «Furia» (ricetta 27, classe esistente `.situational-hint`).

## Da ricontrollare nel browser

Ricette a 1440 e 375 px. Fixture in `scripts/qa/fixtures/`.

**FT8 (Barbaro del drago L18), PF temporanei.** Per ogni riga si riparte dalla fixture.

1. Premi «Entra in Furia»: PF temporanei 22. Apri la finestra dei PF e premi −5: 17. Premi «Termina Furia»: PF temporanei 0.
2. Nella finestra dei PF scrivi 30 nel campo «PF temporanei», poi «Entra in Furia»: restano 30. Premi −10: 20. «Termina Furia»: restano 20.
3. «Entra in Furia» (22). Nel campo «PF temporanei» seleziona tutto, scrivi 40 e premi Invio. Premi −10, −10, −5: 15. «Termina Furia»: restano 15.
4. «Entra in Furia», −5 (17). Riposo, «Riposo lungo», «Esegui Riposo Lungo (8 ore)»: niente Furia, PF temporanei 0.
5. «Entra in Furia» (22). Linguetta Forma, «Attiva forma»: 32. −5: 27. «Termina forma»: 17. «Termina Furia»: 0.

**FT9 (Druido L20, True Shapeshifter e Plant Shape).** Linguetta Forma.

6. Selettore «Forma»: scegli «Natura Incarnata». Rango 10 (spento). Il secondo selettore «Forma» offre «Uomo Verde» e «Kaiju». Riga «Da: Vero Mutaforma · Frequenza: una volta al giorno». In EN: «From: True Shapeshifter · Frequency: once per day», «Green man».
7. Nel secondo selettore (parte da Uomo Verde) scegli «Kaiju»: CA 45, PF temporanei 30, Taglia «Mastodontica», Velocità «Terrestre 15 m», Sensi «Scurovisione», Tratti «Bestia», Resistenze «Fisico 5», Immunità «Immobilizzato», «Atletica +36». Attacchi: Artiglio +34 6d8+8, Piede +34 6d6+10, Fauci +34 6d10+10.
8. Scegli «Uomo Verde»: CA 45, Taglia «Media», Velocità «Terrestre 12 m, Scalare 12 m», Tratti «Pianta». Attacchi: Spine +34 6d6+6 (gittata 30 m), Liana +34 6d8+12.
9. Con «Kaiju», «Attiva forma»: PF temporanei «30 concessi · attuali 30», «Rango 10 · Durata: 10 round (1 min) · Vero Mutaforma», «Frequenza: una volta al giorno». «Termina forma»: PF temporanei 0.
10. Dal piano togli Plant Shape: nella linguetta, per Natura Incarnata, resta solo «Kaiju».

**Campi scritti a mano (FT8).** Si riparte ogni volta dalla fixture.

11. «Entra in Furia» (22). Nel campo «PF temporanei» seleziona tutto, scrivi 17, tocca fuori dal campo. «Termina Furia»: 0.
12. «Entra in Furia», linguetta Forma «Attiva forma» (32). Nel campo scrivi 27 ed esci dal campo. «Termina forma»: 17. «Termina Furia»: 0.
13. «Entra in Furia» (22), scrivi 40, Invio. «Termina Furia»: 40.
14. Solo 375 px: finestra dei PF, −5 e −10 fino a PF attuali bassi (annota il numero). Nel campo «PF massimi prima delle condizioni» seleziona tutto e scrivi 300, poi esci dal campo: i PF attuali restano quelli annotati.

**Attesa dopo la Furia (FT8, 18°: ha Furia Rivitalizzante).**

15. «Entra in Furia» (22), «Termina Furia». Sotto il tasto: «Niente PF temporanei dalla Furia: serve un turno intero senza Furia.» e «È passato un turno intero». «Entra in Furia»: Furia attiva, PF temporanei 0 e «Questa Furia non dà PF temporanei: non era passato abbastanza tempo dall'ultima.». «Termina Furia», «È passato un turno intero», «Entra in Furia»: 22.
16. Porta il livello a 16: «Entra in Furia» (20), «Termina Furia»: «…deve passare 1 minuto dall'ultima (round rimasti: 10).» e «È passato 1 minuto». Riposo lungo: l'avviso sparisce e la Furia dà di nuovo 20. Stesse righe nella finestra del Barbaro, linguetta Furia.
17. Aggiungi dal piano il talento «Secondo Respiro» (talento di classe di 2°). «Entra in Furia», «Termina Furia», poi «Furia con Secondo Respiro»: PF temporanei 22 e la riga «Secondo Respiro: alla fine di questa Furia sei Affaticato…». «Termina Furia»: 0 e condizione «Affaticato».
18. «Entra in Furia», aggiungi la condizione «Morente»: la Furia si chiude da sola, PF temporanei 0. Con la condizione addosso, «Entra in Furia» è spento e sotto c'è «Sei Privo di Sensi: non puoi entrare in Furia.».

**Vera Metamorfosi (FT9).**

19. Finestra del Druido, linguetta della Forma Selvaggia: in «Forma Animale» premi «Assumi la forma» (Scimmia). Linguetta Forma: riga PF temporanei «20», «concessi · attuali 20», durata 10 round, riquadro «Vera Metamorfosi (2 azioni)», «Nuova forma» e «Round rimasti dopo il cambio: 10».
20. In «Nuova forma» scegli «Forma di Drago», «Cambia forma»: statistiche del drago, durata ancora 10 round, riga PF temporanei «20», «rimasti da prima: il cambio di forma non ne dà». «Termina forma»: 0.
21. Assumi «Forma di Parassita» (10 minuti, 100 round) dalla finestra del Druido; in «Nuova forma» scegli «Forma Animale (Orso)»: «Round rimasti dopo il cambio: 10»; «Cambia forma»: durata 10 round, riga PF temporanei «0», «rimasti da prima: il cambio di forma non ne dà». Scegli di nuovo «Forma di Parassita»: il cambio resta a 10 round.
22. Con la forma di Natura Incarnata attiva (riga 9) il riquadro «Vera Metamorfosi» non c'è.

**Dedizione del Barbaro.**

23. Su un personaggio non Barbaro aggiungi dal piano «Dedizione del Barbaro» (talento di classe, dal 2°) e scegli l'istinto. Nelle Azioni non c'è «Entra in Furia». Nel pannello situazionale accendi «Furia», poi spegnilo: nelle Azioni compaiono «…deve passare 1 minuto dall'ultima (round rimasti: 10).» e «È passato 1 minuto», senza «Entra in Furia». Riaccendi «Furia»: «Questa Furia non dà PF temporanei…». Spegni, premi «È passato 1 minuto»: l'avviso sparisce.

**Affaticato (FT8).** Si riparte ogni volta dalla fixture.

24. Aggiungi la condizione «Affaticato»: nelle Azioni «Entra in Furia» è spento e sotto c'è «Sei Affaticato: non puoi entrare in Furia.»; lo stesso nella finestra del Barbaro, linguetta Furia. Togli la condizione: si riaccende.
25. «Entra in Furia», poi aggiungi «Affaticato»: la Furia resta, con i suoi PF temporanei.
26. Come la riga 17: dopo «Termina Furia» della Furia con Secondo Respiro, «Entra in Furia» è spento col motivo.
27. Sul personaggio della riga 23, aggiungi «Affaticato»: nel pannello situazionale la spunta «Furia» è spenta e sotto c'è «Sei Affaticato: non puoi entrare in Furia.».

**Fine dell'incontro (serve una sessione: GM e giocatore, server con login).** Giocatore con FT8, scheda aperta.

28. Il GM avvia i turni fino al round 2. Il giocatore preme «Entra in Furia» (22). Il GM preme «Svuota iniziativa» e conferma: sulla scheda del giocatore la Furia è finita, PF temporanei 0, nessun avviso «Niente PF temporanei».
29. Turni mai avviati (solo i tiri di iniziativa): il giocatore entra in Furia, il GM svuota l'iniziativa: la Furia finisce.
30. Round 1, turno del giocatore: entra in Furia, il GM svuota l'iniziativa: la Furia finisce e non ricompare.

## Non verificato

- Niente nel browser.
- «Svuota iniziativa» con una sessione vera (righe 28-30): coperto solo dal test dell'hook con la sessione finta.
- Audit degli effetti (`audit:effects` intero) e suite completa.
- La fine dopo 10 round e il conto dell'attesa si provano solo con i turni di una sessione GM: coperti dai test, non da una ricetta.
- Le ricette 11-30 non sono state eseguite: numeri e testi vengono dal codice e dai test.

## Decisioni

- **Come si distinguono le fonti.** La Furia tiene il conto della sua parte. Così restano anche i PF di una fonte arrivata durante la Furia e poi intaccata, o arrivata dopo che quelli della Furia erano finiti.
- **Campo «PF temporanei».** Salva il valore finale: più basso di quello attuale resta della Furia, più alto vale come un'altra fonte e resta a fine Furia.
- **Come si chiude l'attesa.** I round si contano solo a iniziativa, che al tavolo senza sessione GM non c'è: per questo il pulsante a mano, più riposo lungo e azzeramento dell'iniziativa.
- **Furia Rivitalizzante.** Furia terminata durante il proprio turno: si contano due fine turno (questo e uno intero). Scaduta a fine turno: uno. Chiusa da privi di sensi nel turno di un altro: due, un turno in più del dovuto (c'è il pulsante).
- **Attesa alla fine dell'incontro.** La Furia chiusa da «Svuota iniziativa» non lascia l'attesa di 1 minuto: fuori dai turni il tempo non si conta, e tra due incontri di solito passa; è lo stesso criterio dell'azzeramento. Accettata in revisione come scelta da tavolo: resta sbagliato solo il caso di due incontri a meno di un minuto l'uno dall'altro.
- **«Svuota iniziativa» premuto a metà scontro** (per rifare l'ordine) termina comunque ogni Furia: per l'app è la fine dell'incontro. Il comando chiede già conferma («…e azzerare il combattimento?»).
- **Affaticato del Secondo Respiro.** Si toglie a mano (dopo 10 minuti) o col riposo lungo.
- **Motivo sotto la spunta «Furia»** del pannello situazionale: è la spiegazione dell'interruttore spento, non una riga informativa in più; compare solo da Affaticati o privi di sensi.
- **Fine da privi di sensi.** Conta la condizione (Morente o Privo di Sensi), non i PF a 0: Ferocia Orchesca e simili tengono in piedi chi toccherebbe lo 0, e l'app non mette Morente da sola.
- **Vera Metamorfosi, durata.** «use the shorter duration to determine your duration remaining» letto come durata più breve meno il tempo passato; se non resta niente, quella forma non si può prendere.
- **Vera Metamorfosi, PF temporanei (da confermare).** Restano quelli che hai, anche passando da una forma senza PF temporanei a una che ne dà. True Shapeshift non dice di ridarli, mentre l'incantesimo Metamorphosis (Player Core, 9° rango), quando cambiando forma li ripristina, lo scrive. Il cambio non ha limiti di frequenza. L'altra lettura (Untamed Form: «you gain all the effects of the shape») darebbe quelli della nuova forma se più alti.
- **Nomi** (già nei dati): «Vera Metamorfosi» (`actions.it.json`), «Secondo Respiro» (`feats.it.json`), «Furia Rivitalizzante» (`classFeatureNamesIt.ts`).
- **Frequenza di True Shapeshifter.** È un promemoria senza contatore, come per Rampaging Form.
- **Con Plant Shape** il selettore parte da Uomo Verde (ordine dei dati dell'incantesimo).
- **Nomi:** «Uomo Verde» (come nel testo italiano dell'incantesimo in `spells.it.json`); «Kaiju» resta invariato. Nessun termine nuovo.

## Visto di passaggio (non toccato)

- Quando il giocatore di turno esce dalla sessione al round 1, gli altri lo leggono come un'iniziativa azzerata (Sempre Pronto torna e l'attesa della Furia si chiude). Preesistente, di poco conto; la Furia non ne risente.

## Advisor

1. Prima del codice: la Furia deve registrare quanto ha davvero messo (non `Math.max`), il riposo lungo va fatto passare da `stopRaging`, Kaiju/Uomo Verde sono opzioni e non varianti.
2. A chiusura del primo giro: il caso della forma con PF propri accesa prima della Furia (confermato dal test e corretto), pagina della Furia, ricette in italiano e lettori di `activeRage.tempHP`.
3. Dopo la revisione: controlli della Furia per la Dedizione del Barbaro, tasto spento col motivo, resistenza di Dragon Shape confusa con Plant Shape, riga dei PF temporanei dopo il cambio, test mancanti (tutto fatto).

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: i PF temporanei sono un numero solo, scritto da una decina di moduli senza dire la fonte; ogni «alla fine di X si perdono» va indovinato (forme, Furia, mutageni, Custom Pack). Una fonte salvata accanto al numero, con un test che scorre tutti gli scrittori, eviterebbe la famiglia di difetti.
