# Revisione PR #781 (giro finale) — claude/fix-qa265-c @ f4ed8e22f, base 19f08b2a3

Esito: **1 media, 6 basse, 2 cosmetiche** (più 2 preesistenti segnalate). Nessuna alta.
Test eseguiti (maxForks=2): `importCycles`, `verdantSeed`, `printLayout`, `choiceMenuLabels`, `PrintSheet.critSpec.dom`: 5 file, 62/62 verdi.

## Media

**M1. Ripiego delle schede vecchie letto su competenze non ancora ricalcolate.** `characterRecalculator.ts:178` chiama `ensureDruidGrants` → `ensureVerdantWeapon` → `getVerdantSeedWeaponId` → `getVerdantWeaponOptions` → `getWeaponProficiencyRankForWeapon` → `categoryRank` (`weaponFamiliarity.ts:104`), che legge `character.weaponProficiencies` dell'INPUT; le competenze si ricalcolano dopo (righe 204, 210, 211). Prima della PR `ensureVerdantWeapon` leggeva solo `druidVerdantWeapon`. Schede:
- JSON importato senza `weaponProficiencies` con `choices: ['existing','','staff']`: al primo ricalcolo nessun seme, compare al secondo.
- Scheda vecchia con arma marziale (Doppia Classe Guerriero / Weapon Proficiency al 3°): passando 2→3 il seme arriva un ricalcolo dopo; 3→2 resta un ricalcolo di troppo.
- Rompe la garanzia di `planRecalc.ts` (DERIVED_KEYS: `weaponProficiencies` mai letto come input); il memo del piano può restituire un risultato calcolato con competenze diverse.
I test non lo vedono: `sheet()` di `verdantSeed.test.ts:32` ricalcola due volte e il caso «aperta una volta sola» parte da competenze già calcolate. Rimedio: risolvere l'arma delle risposte vecchie dopo le competenze (o migrare una volta in `druidVerdantWeapon` senza filtro di addestramento) e un test con un solo ricalcolo da `weaponProficiencies: []`.

## Basse

**B1. Scheda vecchia «oggetto che hai già»: ora due copie.** Prima l'arma posseduta era il seme (nella risposta Foundry); ora il ripiego crea una voce `druid:verdant-weapon` nuova e l'arma dello zaino resta: due Bastoni, rune dell'arma posseduta non spostate. Il test «una sola arma in tutto» usa un inventario vuoto. Basta una riga nel report/changelog o non applicare il ripiego al ramo `existing` se l'arma è già nello zaino.

**B2. Ripiego cercato solo tra i talenti attivi** (`druidGaps.ts:233`, `getActiveFeats`), mentre piano ed etichette scorrono anche le voci inattive: con Archetipo Libero o Doppia Classe spenti la scheda vecchia perde il nome dell'arma accanto al talento (la scelta nuova no). (Anche Gemini #5.)

**B3. Stampa: una riga con specializzazione critica lunga supera il minimo riservato ai Colpi.** `strikesMinMm` = 2 × 7 mm; una riga con testo critico di 3 righe misura 17,7 mm. Con abilità/Sapienze che saturano `skillBudget`, `fitStrikes` non stampa nemmeno il primo Colpo (solo «+N altri»), contro la promessa del commento a `printLayout.ts:84`. Personaggi molto pieni di Sapienze; verificato sul codice, non sul PDF. (Anche Gemini #4.)

**B4. Chiavi `choiceMap` vecchie senza indice** (`verdant-weapon_existingVerdantWeapon`) non sono lette da `saved()` (`druidGaps.ts:236`), e `migrateFeatPlanChoices` non le normalizza più perché `parseFeatChoices` restituisce `[]`. Raro: le schede ricalcolate prima della PR hanno già `choices` posizionali. (Gemini #6.)

**B5. Test debole** `choiceMenuLabels.test.ts:92`: niente ricalcolo, `getVerdantWeaponOptions` è vuoto e la casella contiene solo la voce `kept`: non verifica i nomi italiani dell'elenco. (Gemini #7.)

**B6. Nessun modo di svuotare la casella del seme** (nessuna opzione vuota): chi la sceglie per errore deve togliere il talento. Era così anche nella riga di classe.

## Preesistenti (non introdotte, segnalate)

**P1. Rune del seme perse abbassando e rialzando il livello** (il delegato lo cita): viola l'invariante del builder; ora vale anche per archetipo e Doppia Classe.
**P2. Pristine Weapon**: «Arma Purificata» (`translations.ts:3506`) contro «Arma Incontaminata» (`druidGaps.ts:290`); la `descriptionIt` toccata dalla PR inventa «+1 al danno». Il promemoria di Metamorfosi Verdeggiante cita «Verdant Rest» in inglese (`actions.it.json`: «Riposo Verdeggiante").

## Cosmetiche

**C1. Etichetta doppia** nella barra dei livelli: `levelSections.ts:731` compone `label — prompt` = «Arma Verdeggiante — Arma Verdeggiante (seme)» (EN uguale). Serve un prompt proprio («Arma del seme» / «Seed weapon»). (Gemini #9.)
**C2. `l62.it.json` Verdant Scythe**: «arma verdeggiante» e poi «falce rigogliosa» nello stesso paragrafo. (Gemini #10.)

## Schede che reggono

- Druido prima classe, `_id` Foundry, Doppia Classe (Druido seconda), archetipo libero: una casella, scelta → seme nell'equipaggiamento (test verdi).
- Vecchia risposta «nuova» (`granted`): prima della PR il `GrantItem` riceveva lo slug, `resolveGrantedEquipment` vuole un uuid `Compendium.pf2e.equipment-srd…` → nessuna copia concessa da rimuovere: niente doppioni né rune perse.
- `druidVerdantWeapon` già scelto nella vecchia riga di classe: vince sulle risposte vecchie.
- Livello sotto il talento: seme tolto, scelta conservata, torna risalendo.
- Stampa IT/EN: testo nella lingua della stampa (`getStrikeLine` con `language`), etichetta 26/25 caratteri coerente con `CRIT_LABEL_CHARS`; riga assente senza spunta.
- Cicli di import (`featChoiceDisplay`/`featPlanChoices` → `druidGaps` → `featChoiceParsing`): `importCycles.test` verde.
- Id casella `feat-N-seed`: nessun flag `seed` tra le scelte, nessuna collisione.
- Nomi: nessun «Verdeante» rimasto in `src/`.

## Confronto con il report del delegato

- Dichiara «una sola arma in tutto» per le schede vecchie: vero solo con zaino vuoto (B1).
- Non dice che il ripiego dipende dalle competenze dell'input (M1).
- Il resto corrisponde al codice. Da togliere dalle liste QA la ricetta `fix-menu-2.md:118` (menu «oggetto che hai già» non esiste più), come dice il report.

## Gemini (gemini-781-finale.txt)

Nessun rilievo falso. #1, #2, #4, #5, #6, #7, #9, #10 veri (sopra). #8 vero ma preesistente (P2). **#3 gravità sbagliata**: un'arma scelta che poi perde l'addestramento resta seme, come prima della PR e come vuole l'invariante del builder (non si cancellano scelte): al massimo bassa/preesistente, non media.
