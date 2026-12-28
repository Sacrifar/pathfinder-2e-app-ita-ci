# Fix: incantesimi innati, quarto giro

## Esito

Fatto: tutti gli 8 punti del «Visto di passaggio» della #708. Branch `claude/fix-innati-4` (base `origin/lavoro/migliorie-6`, 6565b367f; base riunita una volta, dopo la #707). Base riunita di nuovo a 71febcc7f (con la #712), senza conflitti; `check:delegato` e `test:guardie` verdi sullo stato unito.

| # | Punto | Esito | Commit |
|---|---|---|---|
| 1 | Attivazioni orarie di oggetti e materiali del giocatore | Hanno «Disponibile di nuovo» e il riposo le ricarica | f6d935dac |
| 2 | `StatsHeader` morto | Tolto, con `StatTooltip` (lo usava solo lui) | c455fdcfc |
| 3 | Trance e vortice di maledizione | Daydream Trance, Enter Spirit Trance e Curse Maelstrom State nella libreria effetti | 167150528 |
| 4 | Soul Vessel Mount | Bottone «Consuma l'anima» sulla carta del compagno; Seize Soul costa 1 Punto Mitico | d46aff066 |
| 5 | Forme a solo testo | Form of the Dragon offre solo l'esemplare, allargato dai talenti di stirpe; Pest Form era già giusta | d3d2c8a66 |
| 6 | Kirakor con Fey Cantrips | La riga della Parvenza perde «solo suoni» | 4b3c51a73 |
| 7 | Commandeer Hellmouth | Seconda riga (Teletrasporto Interplanare) con l'uso condiviso | 116204df2 |
| 8 | Kitsune Spell Familiarity | Offre Parvenza (Figment) al posto di Suono Spettrale (Ghost Sound) | ea309de3f |

## File e comportamento

1. `utils/customItems.ts`, `utils/customMaterials.ts`: il riposo tiene solo gli usi settimanali (e solo se la settimana non è passata). `gear/CustomItemMechanics.tsx`, `gear/CustomMaterialBlock.tsx`: sugli usi orari (attivazioni e incantesimi dell'oggetto) il bottone dice «Disponibile di nuovo». `customItem.spellsHint` aggiornato in EN e IT.
2. Rimossi `StatsHeader.tsx`, `StatTooltip.tsx`, l'export e le voci negli elenchi dell'audit del testo e di `scripts/qa/lingua-layout-schermate.mjs`.
3. `data/effect-library.json` (3 voci), `effectNamesIt.ts`, `errataSystem.ts` (regole e note), `recalcEffects.ts` e `strikeDamageSources.ts` (il +1 spirituale è un danno a parte sui Colpi in mischia, non sul lancio), `initiativeSkill.ts` (il -1 che nomina Percezione e iniziativa conta una volta; correggeva anche il Mutageno del Colosso, che contava doppio), `effectDescribe.ts` (riga del danno extra; «Tiri danno in mischia» al posto dello slug `melee-damage`, visibile anche su Ingrandire), `innateSpellConditions.ts` (Dream Magic aspetta l'effetto Trance, non più una spunta sua).
4. `utils/soulVesselMount.ts` (nuovo), `pets/SoulVesselControl.tsx` (nuovo), `companionStats.ts`, `data/pets.ts`, `animalCompanion.ts`, `types/character.ts` (`soulConsumed`), `innateSpellSourcesFeats.ts` (`castCost: 'mythicPoint'`), `RestModal.tsx` (il riposo lungo chiude il minuto, `endSoulSurgesOnRest`).
5. `battleFormTab.ts`, `dragonbloodRef.ts`, `innateRows.ts` (`EXEMPLAR_DRAGON_FORM`), `innateSpellSourcesAncestry.ts`.
6. `innateSpellConditions.ts` (`liftedByFeat`), `innateSpellSources.ts` (`withoutLiftedCondition`).
7. `innateSpellSourcesArchetype2.ts` (`sharedUse`), `innateSpellConditions.ts`, `en.ts`/`it.ts`.
8. `innateSpellSources.ts` (`renamedPicks`), `featPlanChoices.ts`, `errataSystem.ts` e `feats.it.json` (testo del talento).

Fuori dai punti: istantanea `__snapshots__/strikeDamage.json` aggiornata con le 4 fixture della #708 che mancavano (il test era già rosso sulla base; diff di sole aggiunte) e con le 5 di questo giro. Fixture QA nuove `scripts/qa/fixtures/I4a`…`I4e` (`utils/__fixtures__/qaFixturesInnati4.ts`, `no` 927-931).

## Regole (libro e frase della `description`)

- Daydream Trance (Sleepwalker Dedication, Dark Archive Remastered): +1 di stato su Volontà, +2 contro gli effetti mentali, +3 con Occultismo leggendario; «–1 penalty to Perception checks and initiative rolls». Per Congedarla serve un successo a un TS su Volontà contro la propria CD; poi 1 minuto di attesa.
- Enter Spirit Trance (Rivethun Invoker Dedication, Divine Mysteries): PF temporanei = livello + Costituzione, +1 di stato su Tempra e Volontà, «melee Strikes deal 1 additional spirit damage».
- Curse Maelstrom (Curse Maelstrom Dedication, Dark Archive Remastered): le creature diverse da chi è nello stato, entro 10 piedi, hanno -1 di stato a tiri salvezza e prove di abilità.
- Soul Vessel Mount (War of Immortals): Seize Soul «gains a cost of 1 Mythic Point»; la cavalcatura recupera il doppio del livello in PF e «for the next minute, it also gains a +20-foot status bonus to its Speed and its unarmed attack Strikes are made at mythic proficiency» (10 + livello).
- Form of the Dragon (Player Core 2): ci si trasforma nel proprio esemplare; il talento di stirpe di una tradizione permette qualunque drago di quella tradizione.
- Kitsune Spell Familiarity (Ancestry Guide): Ghost Sound; il Remaster lo chiama Figment.
- Juggernaut Mutagen (Player Core 2): «You take a -2 penalty to Will saves, Perception checks and initiative rolls.» Una penalità sola: sull'iniziativa conta una volta.
- Il manuale di ogni voce è quello di `system.publication` del JSON; le pagine non sono riportate (letti la `description` e, per la cavalcatura, il .txt di War of Immortals).

## Altri lettori controllati

- Buff degli effetti: `getStrikeDamageSources` (carta, finestra del tiro, stampa), lancio di un'arma da mischia (escluso), `getInitiativeCheck` con Percezione e con un'abilità, suggerimenti degli effetti (il Vortice, ricevuto, non si suggerisce).
- Compagno: `calculateCompanionStats` è l'unica fonte dei numeri (scheda Compagni, tiri del compagno, finestre di classe); compagno di classe salvato nel suo campo, mai in `pets[]`.
- Desktop e mobile usano gli stessi pannelli (`PetsPanel`, `SpellsPanel`, inventario).

## Comandi eseguiti

- Vitest sui file dell'area, `--poolOptions.forks.maxForks=2`: 179 file, 1957 test verdi (iniziativa, Colpi, danno, forme, ricalcolo, oggetti personalizzati, innati, regole attive, situazionale, incantesimi e inventario); compagni 27 file, 331 verdi; `qaFixtures.test.ts` 3028 verdi, 32 saltati. Dopo le ultime modifiche (trance, riposo, effetti, i18n): 46 file, 429 verdi.
- `npx tsc -b`: pulito (ripetuto sullo stato finale).
- `npx eslint` sui file `.ts`/`.tsx` toccati: 0 errori, 1 avviso già presente (`errataSystem.ts`, `bonus` non usato).
- Audit `loader.fidelity` e `testoIt` (`--config vitest.audit.config.ts`): `loader.fidelity` verde; `testoIt` ha 2 test rossi (vedi «Visto di passaggio»).
- Controlli col via del coordinatore, base 71febcc7f unita: dati rigenerati, `tsc -b` pulito.
- check:delegato (`--base origin/lavoro/migliorie-6`): VERDE (49 file per eslint, 47 file di test). Avvisi: tre `style={{…}}` in `SoulVesselControl.tsx`.
- test:guardie: esito verde in 398 s (94 file principali, 13 audit, 3 isolati). La prima corsa era rossa (audit, 511 s) su `ruleCoverage` e `ruleFields`: le regole grezze di Curse Maelstrom State e Daydream Trance entrano nei dati con la libreria. Registrate le tre occorrenze in `ruleCoverage.json` col motivo e alzati i conteggi di `Aura.radius` (134) e `hideIfDisabled` (128) in `ruleFields.known.ts`; poi `check:delegato` e `test:guardie` rilanciati per intero.
- `loader.fidelity` e `testoIt` dopo l'ultima modifica: il primo verde, `testoIt` 2 test rossi (vedi «Visto di passaggio»).

## Checklist

1. Test rosso prima del fix: sì, con due precisazioni scritte sotto (punto 4 e Pest Form).
2. Stringhe in EN e IT: sì.
3. Nomi inglesi nell'interfaccia italiana: sì per le stringhe nuove; distanze in metri (6 m, 3 m).
4. Slug e `_id`: sì (talento della cavalcatura per `_id` e slug in `companionStage`; talenti di stirpe di drago in entrambe le forme).
5. Livello: sì (Soul Vessel Mount al 17°, talento di stirpe sopra il livello, Fey Cantrips sopra il livello).
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nuova lì (Daydream +2/+3 è la spunta sul tiro di Volontà).
7. Dati calcolati non salvati: sì (danno extra derivato a ogni lettura; il compagno salva solo `soulConsumed` e i PF).
8. Desktop e mobile: sì, stessi pannelli; ricette a 1440 e 375.
9. Doppia applicazione: sì (il +1 spirituale non è anche un buff; il +20 di stato non si somma al Corridore).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sezione «Regole».
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: il conteggio unico Percezione/iniziativa tocca nella libreria solo Daydream Trance e Juggernaut Mutagen (Lesser e Moderate), le sole regole che nominano iniziativa insieme ad altro; test sul Lesser. La riga «Tiri danno in mischia» vale per Ingrandire.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì, «Altri lettori controllati».
16. Collisioni e doppioni: sì (Dream Magic ha un interruttore solo; Parvenza del Kirakor fusa in una riga nella lista).

## Test visti rossi prima del fix

- Punto 1: `utils/customItemMechanics.test.ts` (2), `utils/customMaterials.test.ts` (1), `gear/customHourlyUses.dom.test.tsx` (2). I test di `customItemMechanics` e `customMaterials` chiedevano il comportamento vecchio («l'orario non torna col riposo»): riscritti.
- Punto 2: nessun test, è la rimozione di codice che nessuno monta.
- Punto 3: `utils/tranceEffects.test.ts` (12 su 12 rossi prima del codice); `innateSpellConditions.test.ts` aggiornato per Dream Magic (effetto al posto della spunta). Mutageno del Colosso: rosso (-4) spegnendo il conteggio unico. Il caso «il lancio non ha il +1» è stato aggiunto dopo e non è stato visto rosso.
- Punto 4: `utils/soulVesselMount.test.ts` scritto prima, ma il modulo non esisteva ancora; per provare che i numeri dipendono dalla regola ho invertito la condizione sul talento (4 rossi su 7) e l'ho rimessa. Il test dom del bottone non è stato visto rosso. Riposo: `soulVesselMount.test.ts` e `RestModal.soulVessel.dom.test.tsx` rossi prima del codice.
- Punto 5: `utils/battleFormInnateExemplar.test.ts`, 7 rossi per Form of the Dragon. I casi di Pest Form erano già verdi: il comportamento era giusto.
- Punto 6: `data/innateFourthRound.test.ts` › Sprite Kirakor (4 rossi).
- Punto 7: `data/innateFourthRound.test.ts` › Hellmouth (3 rossi).
- Punto 8: `data/innateFourthRound.test.ts` › Kitsune (4 su 4 rossi).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; solo rimozione di regole morte, nessuna regola aggiunta.
- Elementi toccati: `.stats-header` e `.stats-header-right` (`desktop.css`), il selettore `.stats-header` nel blocco di stampa (`index.css`). Li usava solo `StatsHeader`, mai montato: grep su tutto il repo (esclusi `docs` e `reference`), restano solo le classi diverse `.spell-stats-header`.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.stats-header` | nessun elemento a schermo | nessun elemento a schermo | nessun elemento a schermo | nessun elemento a schermo |
| `.stats-header-right` | nessun elemento a schermo | nessun elemento a schermo | nessun elemento a schermo | nessun elemento a schermo |

Non misurato nel browser: non c'è nessun elemento con queste classi.

## Da ricontrollare nel browser

Ogni riga a 1440 e a 375, in italiano e in inglese. Le fixture stanno in `scripts/qa/fixtures`.

1. **I4a**, scheda → Effetti → aggiungi: «Trance dei Sogni a Occhi Aperti» ed «Entrare in Trance Spirituale» sono tra i suggeriti; «Vortice della Maledizione (Stato)» no (si trova cercandolo).
2. **I4a**, accendi la Trance dei Sogni: Percezione 19 → 18, iniziativa 19 → 18 (non 17), Volontà +1, Riflessi invariati. Le righe dell'effetto finiscono col promemoria «Per Congedarla serve un successo…». Tira Volontà: c'è una sola spunta contro gli effetti mentali, +2.
3. **I4a**, linguetta Incantesimi → innati: Sonno senza la trance non si lancia («solo in Trance dei Sogni a Occhi Aperti»), senza spunta sulla riga; accesa la trance si lancia.
4. **I4a**, accendi Trance Spirituale: PF temporanei 13, Tempra e Volontà +1; Pugnale «1d4+7 perforante +1 spirituale», Pugno «1d4+7 contundente +1 spirituale», Arco Lungo «1d8+2 perforante» invariato. Tira il danno del Pugnale: il +1 è spirituale e a parte; il lancio del Pugnale non ce l'ha. Righe dell'effetto: «+1 ai danni dei Colpi in mischia (spirituale)».
5. **I4a**, accendi il Vortice: i tre TS -1, tutte le abilità -1, nota «entro 3 m da lei (4,5 m se lo ha ampliato)». Percezione invariata.
6. **I4b**, linguetta Compagni: bottone «Consuma l'anima (+36 PF)»; Velocità 12 m (40 ft), PF 10/188, Zoccolo +25. Premi: PF 46/188, Velocità 18 m (60 ft), Zoccolo +33, riga «Anima consumata, per 1 minuto: Velocità +6 m, Colpi con competenza mitica.». «Il minuto è finito»: tornano 12 m e +25, i PF restano 46. Premi di nuovo «Consuma l'anima», poi Riposo → riposo lungo: Velocità 12 m, Zoccolo +25, il bottone torna «Consuma l'anima». A 375 riga e bottone vanno a capo senza uscire dalla carta. (Numeri di PF e Zoccolo cambiati con la #715: la cavalcatura di chi ha la Dedizione è agile o selvaggia, qui agile.)
7. **I4b**, Incantesimi → innati: Afferrare l'Anima mostra il costo di 1 Punto Mitico.
8. **I4c**, innati: Parvenza (a volontà), Teletrasporto e Teletrasporto Interplanare con «uso condiviso»; lancia uno dei due, anche l'altro è speso; il riposo li ridà. La riga di Teletrasporto Interplanare dice «in alternativa a Teletrasporto, dopo 8 ore sui contratti; solo verso l'Inferno, senza ritorno». Nel Piano, la scelta di Kitsune Spell Familiarity offre Parvenza e non Suono Spettrale.
9. **I4d**, innati: una sola riga di Parvenza, senza «solo suoni».
10. **I4e**, linguetta Forma → Forma di Drago: tra i draghi c'è solo il drago delle nuvole. Aggiungi il talento Sangue di Drago Primordiale (Primal Dragonblood): compaiono i draghi della tradizione primeva.
11. Inventario, oggetto personalizzato nuovo con un'attivazione «una volta all'ora» e una «al giorno»: usale; sull'oraria il bottone è «Disponibile di nuovo», sulla giornaliera no; il riposo le ricarica tutte e due. Ripeti con un materiale personalizzato (contenuti personalizzati → «Materiali») con le stesse due attivazioni, applicato a un'arma.

Pest Form non ha ricetta: il codice non è cambiato.

## Decisioni

- Kitsune: Ghost Sound salvato in una scelta vale come Parvenza (`renamedPicks`), senza riscrivere il salvataggio.
- Kirakor: il limite cade solo con Fey Cantrips attivo al livello attuale.
- Hellmouth: Teletrasporto Interplanare di rango 7 con uso condiviso; la condizione delle 8 ore sta sulla sua riga.
- Oggetti: anche gli incantesimi orari dati dall'oggetto hanno «Disponibile di nuovo».
- Form of the Dragon senza esemplare scelto: restano tutti i draghi; il talento di stirpe aggiunge i draghi della sua tradizione all'esemplare.
- Trance: le due trance sono suggerite a chi ha la Dedizione; il Vortice è un effetto **ricevuto** (il -1 colpisce gli altri), il personaggio che lo genera tiene la sua spunta su Accursed Magic.
- Daydream +3 contro i mentali: una sola spunta, +2 o +3 secondo il grado in Occultismo.
- Soul Vessel Mount: bottone sulla carta di ogni compagno animale (la scheda non sa quale è la cavalcatura apocalittica); cura una volta alla pressione, il minuto si chiude a mano o col riposo lungo. «Its Speed» = solo Velocità sul terreno.
- Nessun nome italiano nuovo: «Trance dei Sogni a Occhi Aperti» ed «Entrare in Trance Spirituale» sono i nomi già usati per le azioni (`actions.it.json`), «Vortice della Maledizione (Stato)», «Cavalcatura del Vaso dell'Anima» e «Afferrare l'Anima» c'erano già.
- Nota inglese del Vortice: «another creature’s curse», senza «maelstrom», perché la parola in `en.ts` faceva segnare come inglese «Maelstrom Resurgente» all'audit.
- La nota dice anche 4,5 m: Unnerving Expansion (Dark Archive Remastered): «The radius of the emanation of your curse maelstrom state increases by 5 feet».

## Non verificato

- Nessuna verifica nel browser (come da brief): valgono le ricette sopra.
- Suite completa, audit completo (comprese le baseline che potrebbero fissare la vecchia iniziativa del Mutageno del Colosso), build, `test:guardie`, `check:delegato`.
- Kitsune Spell Familiarity non ha una ristampa Remaster (cercata in Tian Xia Character Guide): la sostituzione si basa sul nome Remaster dell'incantesimo.
- Le forme di battaglia non leggono il +1 spirituale della Trance Spirituale (come già il +2 di Ingrandire).

## Visto di passaggio

- **Apocalypse Rider Dedication non dà la cavalcatura**: il talento dice che è un compagno animale maturo, agile o selvaggio; la scheda lo lascia «giovane» senza altri talenti. Funzione mancante, da assegnare.
- `testoIt.audit`, 2 test rossi: testo segnato inglese «Vedi Stat Block» (2) e «Kyonin Elves»; componenti non montati `RageTempHpLockNotice`, `TrueShapeshiftPicker`, `SpellheartAffixSelect`, `MobileDraftNumberField`. I quattro componenti sono già sulla base 6565b367f e il mio diff non li tocca; per le tre righe di testo, il mio diff non aggiunge «Stat», «Block» né «Elves» a `en.ts`/`it.ts`. L'audit non è stato rilanciato sulla base: l'attribuzione è per esclusione.
- Dopo l'unione della #712 `testoIt` segna anche «Wayfinder del Cronista» e il componente non montato `gear/WayfinderStoneSelect.tsx`: vengono dalla base, il mio diff non tocca nulla dei Wayfinder.
- Un talento (non un effetto) che nomina Percezione e iniziativa con una penalità o un bonus senza tipo si sommerebbe ancora due volte.
- `RollableStatBox.tsx` non è importato da nessuno (già così sulla base); con lui sono forse morte le varianti `.stat-box.hp`/`.ac`/`.save-box`/`.ability-box` e `.stat-box-label`/`-value` di `desktop.css` (non controllate una a una). `.stat-box` semplice è usato da `EquipmentBrowser`.
- La riga del Kirakor Sprite si chiama «Grig» nel registro degli innati.
- Expel Maelstrom (effetti Successo/Fallimento), Invoke..., One with the Spirits e Trance of Celerity non sono in libreria.

## Advisor

Due consulti. Prima di scrivere: ordine dei punti e rischi. Prima di chiudere: attribuzione dei rossi di `testoIt` (due erano miei, corretti), `tsc`/lint da ripetere, nomi italiani, test mancanti su lancio e Mutageno, riposo della cavalcatura: tutto applicato.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: fixture QA nuova senza `strikeDamageCaratterizzazione.test.ts -u` (lezione già in `test-tipi-lint.md`, ripetuta dalla #708) → aggiungere il test a `test:guardie`.
