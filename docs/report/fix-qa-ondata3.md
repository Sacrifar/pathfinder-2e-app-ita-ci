# Fix del QA con login, ondata 3 (DIF-1, DIF-2, FL-1…FL-5)

Base: `lavoro/migliorie-6` (`f7fc8b71e`; sul remoto è avanzato di un commit solo di documenti, `00e218cbb`). Branch: `claude/fix-qa-ondata3-cc6917`. Fonte: `docs/report/qa-ondata3.md` del branch `claude/qa-ondata3` (PR #429).

## Esito

Fatti tutti e sette i punti. Un punto è cresciuto: **DIF-2 non era solo la formula**, mancava proprio il tiro (vedi sotto). FL-1 e FL-2 sono CSS e **non sono misurati** (nessun browser nel brief): le ricette sono in «Da ricontrollare nel browser».

| Punto | Esito |
|---|---|
| DIF-1 etichetta del tiro del GM | corretto: la finestra dei dadi dice «Anguilla Elettrica: Fauci - …»; alla sessione va sempre il nome salvato |
| DIF-2 Sputare la Magia Ambientale | corretto: dadi calcolati dal livello nel testo, carta nuova con i tre tiri |
| FL-3 avviso «troppo debole» | corretto: nome mostrato |
| FL-4 nomi inglesi sulle righe delle bombe | corretto per tutte le 171 bombe del catalogo |
| FL-5 Shade (Astral Plane) | testo della capacità tradotto + Conoscenza (Piano Astrale) (e altre 4 già nominate) |
| FL-1 pulsanti a 44 px | regola CSS (non misurata) |
| FL-2 testata del GM | copia codice/link a icona da 44 px (non misurata) |

## File e comportamento

**DIF-1.** [GMMonsterStatBlock.tsx](../../src/components/desktop/GMMonsterStatBlock.tsx) `roll()`: calcola `displayLabel` passando le parti dell'etichetta per `localizeMonsterRoll` (la stessa funzione che il registro di sessione usa per chi legge) e lo mette sul tiro come marchio (come `damage`/`deckAttack`); [types/dice.ts](../../src/types/dice.ts) ha il campo nuovo; [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx) lo legge nel titolo e nella cronologia (`displayLabel ?? label`). `displayLabel` NON è in `SESSION_ROLL_FIELDS`: alla sessione vanno `label`/`labelParts` col nome salvato, invariati (il test «tiri mandati alla sessione sono identici» resta verde). Un mostro creato a mano non si traduce (veto con `isArchiveCopy`, ora esportata da [summonLocalization.ts](../../src/utils/summonLocalization.ts)); in inglese nessun `displayLabel`.

**DIF-2.** Tre cose:
1. [featInlineDamage.ts](../../src/utils/featInlineDamage.ts) `actionWithLevelDamage`: un conteggio di dadi che dipende solo dal livello (`LEVEL_ONLY_FORMULA`) in un `@Damage` senza `{label}` si scrive già calcolato; [characterActions.ts](../../src/utils/characterActions.ts) la applica a **Spit Ambient Magic** soltanto, prima della scelta del tipo (`actionWithPickedDamageType`). Il testo del dettaglio dice «2d6 perforanti», non «(1 + un quarto di (il tuo livello - 2)…)d6».
2. Carta nuova [SpitAmbientMagicCard.tsx](../../src/components/desktop/SpitAmbientMagicCard.tsx) sotto la riga dell'azione (come le Schegge Mentali): dadi del livello, tipo scelto, gittata 9 m, TS Riflessi base, CD e tre tiri (fallito, critico ×2, dimezzato). Util [ostilliSpit.ts](../../src/utils/ostilliSpit.ts); montata in [ActionsPanel.tsx](../../src/components/desktop/ActionsPanel.tsx) (condiviso con il mobile). Chiavi `spitAmbient.*` in `en.ts`/`it.ts` (le altre parole riusano `dragonet.*`).
3. Fixture nuova `Q20b-surki-ostilli-L6` ([qaFixturesF.ts](../../src/utils/__fixtures__/qaFixturesF.ts), `scripts/qa/fixtures/`), e la carta registrata in [testoItComponenti.ts](../../src/audit/testoItComponenti.ts) (come `CryHavocCard`).

*Domanda del brief: «dipende dalla scelta del tipo non salvata?».* **No.** Il tipo cambia solo `[piercing]` nel tiro; la formula dei dadi non c'entra. Provato: i dadi sono giusti con e senza scelta (`fix3dActions.test.ts` «il tipo scelto e i dadi del livello stanno nello stesso tiro»; `ostilliSpit.test.ts`; carta con scelta «contundente»). La mancanza del tiro dipendeva da due cose: la formula con `@actor.level` non veniva calcolata (le parole al posto dei dadi) e **nessun componente dà un tasto di tiro alle azioni**: le azioni con danno e tiro hanno una carta dedicata (Schegge Mentali, Cry Havoc!, Dragonet), questa non l'aveva.

**FL-3.** [GMEncounterDifficulty.tsx](../../src/components/desktop/GMEncounterDifficulty.tsx): prop `shownName`, usata solo per gli avvisi (`creaturesFromTable` riceve il nome mostrato); [GMSessionManager.tsx](../../src/components/desktop/GMSessionManager.tsx) la passa con `shownEntryName(entry, language, handMadeMonsterIds)`.

**FL-4.** [bombOwnDamage.ts](../../src/utils/bombOwnDamage.ts): `sourceIt` del persistente e dello schizzo usa `weapon.nameIt` («Fuoco dell'Alchimista (Inferiore): persistente»); `source` resta l'inglese. Vale per ogni bomba (`group: bomb`), come chiede la riga 13 della checklist: sotto.

**FL-5.** [translations.ts](../../src/data/translations.ts) `loreSubtypeTranslations`: `Astral Plane` → «Piano Astrale» e, con lo stesso criterio (nomi già usati nei titoli «Incarnazione Planare - …»), `Creation's Forge` → «Fucina della Creazione», `Elysium` → «Elisio», `Ethereal Plane` → «Piano Etereo», `Heaven` → «Cielo». Nuovo file [x02.it.json](../../src/data/i18n/creatures-extra-texts/x02.it.json) con il testo della capacità «Incarnazione Planare - Piano Astrale (Gli Slegati)» (chiave = testo inglese appiattito; il nome della capacità era già in `creatures-bestiary-texts/lotto-2.it.json`).

**FL-1.** [custom-pack-modal.css](../../src/styles/custom-pack-modal.css), nel blocco `@media (max-width: 767px)` che già dava 44 px a `.cpm-footer`, `.cpm-row-actions`…: aggiunti `.cpm-editor-actions` (Annulla/Salva) e `.cpm-add-effect` (Aggiungi effetto). Vale per tutti gli editor del pacchetto con quel piè (talenti, incantesimi, compagni, materiali, stirpi, classi, buff), non solo arma/armatura/scudo: sono gli stessi controlli.

**FL-2.** [GMSessionManager.tsx](../../src/components/desktop/GMSessionManager.tsx) (testo dei due pulsanti di copia dentro `<span class="gm-ctl-label">`, `data-done` a copia fatta) e [gm-monsters.css](../../src/styles/gm-monsters.css) (blocco `max-width: 767px` che già dava 44 px a `.gm-session-ctl-btn`): nella testata del GM «Copia codice» e «Copia link invito» sono icone da 44 px (come «Aggiungi condizione» e «Imposta turno» nel tracker: etichetta visivamente nascosta, nome accessibile intatto), e per i 2 secondi della conferma («Codice copiato!») il testo riappare. Fuori dalla testata (scheda compatta della pagina Sessione) non cambia nulla.

## Altri lettori controllati

- `displayLabel`: unico scrittore `GMMonsterStatBlock.roll`; lettori `GlobalDiceDisplay` (titolo e cronologia); `sessionRollPayload` non lo pubblica (lista chiusa) e `prepareMonsterRoll`/`addRoll` lo conservano (spread). MAPPA-APP.md aggiornata (riga L0a/L0c e D7).
- `getBombOwnModifiers`: lettori `persistentStrikeButtons` → `PersistentStrikeButtons` (bottoni nella carta del Colpo e nella finestra dadi); la richiesta di test dell'area (h1, h5, h7, i1, fixQaIIris, persistentDamageBonus, persistentStrikeRolls) è verde.
- Dardo dell'Ostilli: lettori del testo dell'azione (`getCharacterActions` → dettaglio in `DetailModal`) e della carta; stessa funzione `pickedActionDamageType` per il tipo; `getDragonetBreathDC` per la CD (la stessa del Dragonet e delle Schegge Mentali).
- Conoscenze: `getLoreNameIt` (Archivio GM, abilità della scheda, creature): nessun test o lista nota nominava le cinque Conoscenze.
- `GMEncounterDifficulty`: chiamata unica da `GMSessionManager`.

## Comandi eseguiti (con risultato)

- Test dei punti (verdi): `GMMonsterStatBlock.etichettaFinestra.dom.test.tsx` (nuovo), `GlobalDiceDisplay.displayLabel.dom.test.tsx` (nuovo), `fix3dActions.test.ts` (+2), `ostilliSpit.test.ts` (nuovo), `SpitAmbientMagicCard.test.tsx` (nuovo), `GMEncounterDifficulty.test.tsx` (+1), `bombOwnDamage.test.ts` (+1), `creatureShadeAstral.test.ts` (nuovo), `qaFixtures.test.ts` (1783 verdi, fixture nuova assestata).
- Test dell'area (verdi): 38 file (ActionsPanel, CustomGear/CustomPack, tutti `GMMonsterStatBlock*`, tutti `GlobalDiceDisplay*`, `GMSessionManager*`, `GMEncounter*`); `creatureD1`, `creatureTextGuards`, `creatureChunks`; i 7 file dei Colpi/persistenti.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori (4 avvisi `react-refresh` già presenti).
- `test:guardie`: vedi riga in fondo.

## Checklist

1. Test rosso prima del fix: sì per DIF-1, DIF-2 (testo), FL-4, FL-5; **no** per FL-3, la carta, `ostilliSpit` e `GlobalDiceDisplay.displayLabel` (vedi sotto).
2. Stringhe in due lingue: `spitAmbient.title/range/frequency` in `en.ts` e `it.ts`; provata l'etichetta in italiano (DIF-1, FL-4) e in inglese (nessun `displayLabel`).
3. Nomi inglesi nell'interfaccia italiana: tolti quelli di FL-3/4/5; restano quelli elencati in «Non verificato».
4. Slug e `_id`: n.a. (nessun rilevatore di talento nuovo; il dardo usa l'azione già concessa).
5. Livello: il dardo è provato a 2, 4, 5, 6, 9, 10, 13, 14, 17, 18, 20; sotto il 2° e senza Dedizione non c'è.
6. Pannello situazionale: nessuna riga nuova.
7. Dati calcolati non salvati: `displayLabel` non si salva in sessione; nessun dato nuovo in `customization`.
8. Desktop e mobile: la carta sta in `ActionsPanel` (comune); FL-1/FL-2 sono mobile; da guardare a 1440 e 375 (sotto).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: conteggi da test (171 bombe, 5 Conoscenze).
11. Regola dal manuale: Howl of the Wild, archetipo Ostilli Host, Spit Ambient Magic (testo del manuale, righe 4747-4752 del .txt; senza numero di pagina nel .txt): «This magical dart deals 1d6 piercing damage (basic Reflex save against the higher of your class DC or spell DC). This damage increases by 1d6 at 6th level and every 4 levels thereafter.» Frequenza «once per round»; gittata 30 piedi. Versatile Mutation: «you can choose to have the ostilli deal bludgeoning or slashing damage instead of piercing damage». Casi limite con test: 4°/5° → 1d6, 6°-9° → 2d6, 10° → 3d6, 14° → 4d6, 18° → 5d6; tipo scelto; senza Dedizione.
12. Advisor: consultato una volta, a lavoro quasi fatto (sotto).
13. Estensione ad altri oggetti — FL-4: **171 bombe** (`group: bomb`, tutte con `nameIt`) con lo stesso meccanismo (`getBombOwnModifiers`); la frase della regola che le giustifica è quella di Player Core 2 «Splash Trait» già nel commento di `bombOwnDamage.ts` (il persistente raddoppia/triplica come il danno, lo schizzo non si moltiplica): il fix non cambia il comportamento, solo il nome italiano dell'oggetto. Il test le percorre tutte (persistente e schizzo, nome italiano esatto, `source` inglese invariato). FL-5: cinque Conoscenze (`Astral Plane`→Piano Astrale, `Creation's Forge`→Fucina della Creazione, `Elysium`→Elisio, `Ethereal Plane`→Piano Etereo, `Heaven`→Cielo): ognuna con il nome già nel titolo della propria capacità planare (`lotto-2` e `creatures-summon-abilities.json`); test una per una. DIF-2: **solo** Spit Ambient Magic; le altre 18 azioni con `@actor.level` nel `@Damage` (Administer Ambient Magic compresa) NON sono toccate (non lette una a una): in «Non verificato».
14. Test di tutta l'area: eseguiti (vedi sopra); nessun test ha dovuto cambiare aspettativa.
15. Tutte le strade dello stesso dato: dadi del dardo — testo (en/it), tiro della carta, tipo scelto, mobile (ActionsPanel comune); etichetta del tiro — finestra, cronologia, sessione (invariata); nome bomba — pulsanti della carta e della finestra, aria-label, titolo.
16. Collisioni: la fixture `Q20b-` ha un prefisso proprio perché `testoItComponenti` cerca le schede per prefisso (`Q20-` ne avrebbe preso due); `x02.it.json` ha chiave per testo inglese, nessuna capacità già nel lotto-2 con quel testo; nessuna chiave React nuova.

## Test visti rossi prima del fix

- `GMMonsterStatBlock.etichettaFinestra.dom.test.tsx` › copia dell'archivio in italiano: `displayLabel` indefinito.
- `fix3dActions.test.ts` › «il dardo ha i dadi del livello della scheda…» e «il tipo scelto e i dadi del livello stanno nello stesso tiro»: `@Damage[1d6[piercing]]` assente (formula grezza).
- `bombOwnDamage.test.ts` › «in italiano le righe del persistente e dello schizzo portano il nome italiano…»: «Acid Flask (Greater): persistente» al posto di «Fiala di Acido (Superiore): persistente».
- `creatureShadeAstral.test.ts` › entrambi i test: «Conoscenza (Astral Plane)» e testo italiano assente.
- **Mai visti rossi:** `GMEncounterDifficulty.test.tsx` › «l'avviso 'troppo debole' usa il nome mostrato» (scritto insieme alla prop, non l'ho rilanciato senza); `ostilliSpit.test.ts` e `SpitAmbientMagicCard.test.tsx` (nati con il codice: il modulo non esisteva); `GlobalDiceDisplay.displayLabel.dom.test.tsx` (scritto dopo il codice per provare l'anello tra roll e finestra: non ho tolto la lettura per vederlo rosso).

## Termini italiani (inglese → proposta)

Nessun nome davvero nuovo di creatura, oggetto o Colpo. Sono nuovi, e **da confermare**, questi pezzi di testo scritti nel file `x02.it.json`:

| Inglese | Proposta | Dove |
|---|---|---|
| silver cord | cordone d'argento | `x02.it.json`, testo di «Incarnazione Planare - Piano Astrale» |
| Language (voce della scheda planare) | Linguaggio | idem (la voce «Linguaggi» dello statblock è già `gm.languages`) |
| Additional Ability | Capacità aggiuntiva | idem |
| Melee (voce) | Mischia | idem (già usato in altri testi) |
| shades (nel testo) | «gli shade» | idem: «Shade» resta il nome della creatura (`creatures-summon.json`) |

Nomi già in uso e riusati (non nuovi): Piano Astrale, Piano Etereo, Fucina della Creazione, Elisio, Cielo (titoli «Incarnazione Planare - …»).

**Restano in inglese e non decisi:** Conoscenza «Outer Rifts» e «Planar» (nessun nome nei dati); la descrizione di creatura (il racconto lungo di ogni Shade) e i testi di incarnazione degli altri 21 Shade.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. FL-1 in `custom-pack-modal.css` perché è il file del modale (`.custom-pack-modal`) e contiene già la regola dei 44 px nel blocco ≤767px (senza `.mobile-sheet-host`: la finestra si apre anche dalla Home). FL-2 in `gm-monsters.css` perché lì sta la testata del GM e la regola `.gm-header .gm-session-ctl-btn { min-height: 44px }` nello stesso blocco ≤767px; la regola `.btn { min-height: 44px }` più generica non è toccata. Niente `!important`, niente `style={{}}`.
- Elementi toccati: `.custom-pack-modal .cpm-editor-actions > button` (Annulla/Salva dei modali Arma/Armatura/Scudo personalizzata), `.custom-pack-modal .cpm-add-effect > button` («Aggiungi effetto»), `.gm-header .gm-ctl-copy` (copia codice/link, testata del GM).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.cpm-editor-actions > button` | non misurato: nessun browser (atteso ≈ invariato, regola solo ≤767px) | invariato | 29 di altezza (QA) | non misurato: nessun browser (atteso ≥ 44) |
| `.cpm-add-effect > button` | non misurato (invariato) | invariato | 27 di altezza (QA) | non misurato (atteso ≥ 44) |
| `.gm-header .gm-ctl-copy` | non misurato (invariato: nessuna regola sopra 767px) | invariato | ≈ 130-165 × 44 (due righe) | non misurato (atteso 44 × 44 su una riga con il codice) |
| testata del GM, righe sopra il tracker | non misurato (invariato) | invariato | 7 (QA) | non misurato (atteso 4-5: linguette, mazzo, codice con le due icone, «Chiudi sessione»/«Esci»; le ultime due su una riga se stanno in ~343 px, altrimenti su due) |

## Da ricontrollare nel browser

Ricette (fixture, passi dalla UI, atteso esatto). Larghezze 1440 e 375 dove indicato.

1. **DIF-2, carta del dardo.** Fixture `scripts/qa/fixtures/Q20b-surki-ostilli-L6.json` (Guerriero Surki 6°). Italiano. Scheda → Azioni → sotto la riga «Sputare la Magia Ambientale» c'è la carta con titolo «Sputare la Magia Ambientale», «2d6 Perforante · gittata 9 m · TS Riflessi base CD 22». Premi «Danno (TS fallito) (2d6)»: la finestra dei dadi ha l'etichetta «Sputare la Magia Ambientale — Danno (TS fallito)», formula 2d6 perforante. «Fallimento critico (doppio) (2d6 ×2)»: tiro doppio. «Successo (dimezzato)»: dimezzato. Clic sulla riga: il dettaglio dice esattamente «Frequenza una volta per round Effetto Il tuo ostilli lampeggia di rosso mentre rigurgita un dardo di magia contro un bersaglio entro 9 m. Questo dardo magico infligge 2d6 danni perforanti (Tiro Salvezza Riflessi base contro la più alta tra la tua CD di classe o la CD dell'incantesimo). Questi danni aumentano di 1d6 al 6° livello e ogni 4 livelli successivi.» e **non** «un quarto di (il tuo livello - 2)». Scelte giornaliere: a 1440 il riquadro «Effetti situazionali» sta sopra le linguette della scheda (aperto di partenza), gruppo «Scelte giornaliere», riga «Versatile Mutation» con menu «— nessuna —, Contundente, Perforante, Tagliente»; a 375 sta nella linguetta «Difesa». Scegli «Tagliente»: la carta dice «Tagliente» (titolo del tipo al posto di «Perforante»), il tiro è tagliente e il dettaglio dice «2d6 danni taglienti». Poi porta la scheda dal 6° al 10° livello: a 1440 premi 4 volte «Sali di livello» (pulsante «+» della barra in alto, `TopBar`); a 375 linguetta «Creazione» → campo «Livello» → «Aumenta: Livello» 4 volte (oppure scrivi 10 nel campo). La carta dice «3d6» e il tiro è 3d6. 1440 e 375.
2. **DIF-1, etichetta in finestra.** Italiano, `/gm/monsters?tab=archive` (non serve sessione). Cerca «anguilla elettrica», apri la riga, nello statblock premi il tasto del bonus d'attacco del Colpo «Fauci» (primo attacco): titolo della finestra e riga della cronologia «Anguilla Elettrica: Fauci - Tira colpire (1° attacco)». Cambia la lingua in inglese e ripeti: «Electric Eel: Jaws - Roll attack (1st attack)» (da `en.ts`: `gm.rollAttack` «Roll attack», `gm.attackNth1` «1st attack»). **Parte registro del giocatore (due dispositivi, QA con login):** (a) dispositivo GM, italiano: pagina `/gm/monsters`, linguetta «Tavolo di Gioco & Combattimento» → «Crea sessione» (annota il codice); (b) dispositivo giocatore, italiano: fixture `Q20b-surki-ostilli-L6.json` seminata, apri `/join`, inserisci il codice («Entra nella sessione»), scegli la scheda; (c) GM: linguetta «Archivio creature» → cerca «anguilla elettrica» → «Copia nel mio bestiario»; linguetta «Tavolo di Gioco & Combattimento» → pulsante «Creatura» → «Cerca nel Bestiario» «anguilla» → aggiungi; (d) GM: tocca la riga «Anguilla Elettrica» del tracker per aprire lo statblock, spegni «Tiro Segreto GM» e premi il bonus d'attacco di «Fauci». Atteso: la finestra del GM dice «Anguilla Elettrica: Fauci - Tira colpire (1° attacco)»; in «Tiri della sessione» del giocatore (italiano) la riga è «Anguilla Elettrica: Fauci - Tira colpire (1° attacco)»; il giocatore passa a inglese e la stessa riga diventa «Electric Eel: Jaws - Roll attack (1st attack)» (nessun cambio dal lato GM).
3. **FL-3.** Italiano, sessione GM attiva (come ai passi (a)-(c) della riga 2; non serve nessun PG collegato: il livello del gruppo si digita). `/gm/monsters`, linguetta «Archivio creature» → «anguilla elettrica» → «Copia nel mio bestiario»; linguetta «Tavolo di Gioco & Combattimento» → pulsante «Creatura» → «Cerca nel Bestiario» «anguilla» → aggiungila due volte. Apri la striscia «Difficoltà» (a 375: vista «Sessione»): riquadro «Difficoltà dell'incontro»; nel campo «Livello del gruppo» scrivi 8. Atteso, per ogni copia, esattamente: «Anguilla Elettrica 1 (livello 1) è più di 4 livelli sotto il gruppo: non dà PE. Non entra nel conteggio.» e la stessa per «Anguilla Elettrica 2» (mai «Electric Eel 1»). Passa la lingua a inglese: «Electric Eel 1 (level 1) is more than 4 levels below the party: …».
4. **FL-4.** Fixture `Q17a-alchimista-bombe-L12.json`. Italiano. Linguetta «Armi» (375: «Attacco») → «+ Aggiungi arma» → cerca «Fuoco» → «Fuoco dell'Alchimista (Inferiore)» → «Aggiungi gratis» (le bombe si aggiungono da qui: il browser di «Equipaggiamento → + Aggiungi equip.» non le elenca; corretto dopo il QA giro 2, `qa-ondata3-g2-G.md`); poi carta del Colpo e sua finestra dadi: i pulsanti finiscono con «- Fuoco dell'Alchimista (Inferiore): persistente» (normale, critico (×2), triplo (×3)) e «- Fuoco dell'Alchimista (Inferiore): schizzo». Ripeti con «Fiala di Acido (Inferiore)» (stesso percorso, ricerca «Fiala»): «- Fiala di Acido (Inferiore): persistente». Nessun «Alchemist's Fire» a schermo.
5. **FL-5.** Italiano, `/gm/monsters?tab=archive`, cerca «shade» e apri «Shade (Astral Plane)»: abilità «…Conoscenza (Piano Astrale) +7»; capacità «Incarnazione Planare - Piano Astrale (Gli Slegati)» con il testo che inizia «Tutti gli shade sono formati dalla natura del piano in cui si manifestano…» e finisce «Mischia 1 pugno +7, Danno 1d8+2 contundente», «Velocità di volo 6 m». Nessuna parola inglese nella capacità.
6. **FL-1, 375.** Home → «Pacchetto personalizzato» → «+ Arma personalizzata» (poi «+ Armatura…», «+ Scudo…»): scorri in fondo al modulo; «Annulla» e «Salva» alti ≥ 44 px; nello scudo (e dove c'è l'elenco effetti) «Aggiungi effetto» alto ≥ 44 px; nessuno sbordamento orizzontale. 1440: i pulsanti come prima.
7. **FL-2, 375.** `/gm/monsters`, linguetta «Tavolo di Gioco & Combattimento», vista «Sessione» (barra in basso), sessione attiva (come riga 2, passo (a)), «Mazzo dei critici» acceso, «Carte rimaste» chiuso. **Prima misura: il QA annota il numero reale di righe** tra le linguette («Tavolo di Gioco & Combattimento», …) e l'inizio del tracker, **senza esito OK/KO** su quel numero (prima del fix erano 7; la stima del fix è 4-5). Esito OK/KO su questi tre punti: il codice e i due pulsanti di copia stanno sulla stessa riga; i due pulsanti di copia sono 44 × 44 senza testo visibile; tocca quello del codice: per ~2 secondi dice «Codice copiato!», poi torna icona (quello del link: «Link copiato!»). 1440: la testata come prima, con i pulsanti a parole («Copia codice», «Copia link invito»).

## Non verificato

- Browser, stampa e `qa:*`: non lanciati (nessun browser nel brief). FL-1 e FL-2 sono CSS non misurati: il numero di righe della testata è una stima dalle regole, non una misura (le due ultime azioni «Chiudi sessione» / «Esci (resta aperta)» potrebbero non stare insieme a 375 px).
- DIF-2: le altre 18 azioni con `@actor.level` nel `@Damage` (acrid-barrage, energy-emanation, wicked-thorns, raise-slabs, barbed-quills, lantern-beam, toxic-skin, drain-realm, blazing-conflagration, goblin-jubilee, mobbing-assault, **administer-ambient-magic**, dragon-breath, bite-and-sting, fated-not-to-die, inflict-punishment, restorative-teleportation, destructive-vengeance, iron-command…) mostrano ancora le parole della formula nel dettaglio, se non hanno già una carta o un modulo. Non le ho lette una a una. Administer Ambient Magic è l'altra azione dell'Ostilli (cura, `healing`, che `descriptionWithLevelDamage` salta di proposito).
- DIF-1: copre i Colpi e i tiri della scheda del mostro; le etichette di capacità e di manovre con nomi di capacità restano inglesi nella finestra del GM (solo i Colpi passano da `strikeTableNameIt`), e il tiro dell'iniziativa (`GMSessionManager`, `GMMonstersPage`) non imposta `displayLabel`.
- FL-5: non ho tradotto la descrizione lunga della creatura né gli altri 21 Shade; «Outer Rifts» e «Planar» senza nome italiano.
- Il dettaglio dell'azione resta testo (nessun tasto nel dettaglio): il tiro sta nella carta sotto la riga.
- La CD 22 della carta viene dal codice (`getDragonetBreathDC`, lo stesso del Dragonet e delle Schegge Mentali), non da un calcolo indipendente.
- La suite completa, `test:isolated`, `audit:effects` e la build: del coordinatore.

## Advisor

Una consultazione, a lavoro quasi finito: ha confermato la carta (modello Schegge Mentali) e chiesto cose che ho fatto — `tsc -b` mai lanciato prima (ora 0 errori), registrare la carta in `testoItComponenti.ts` (fatto, con il rinomino della fixture in `Q20b-` per non collidere con `Q20-esemplare`), leggere le regole ≤640px del GM (lette: la riga del codice è già a larghezza piena, quindi il guadagno viene dalle due icone), un test della finestra dadi che legga `displayLabel` (aggiunto), le liste note (nessuna riga da togliere), la riga 13 e l'elenco «inglese → proposta».

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: i tasti di tiro delle azioni con danno stanno solo nelle carte dedicate (Dragonet, Schegge Mentali, Cry Havoc!, ora Spit Ambient Magic): un controllo che elenchi le azioni con `@Damage` senza carta né tasto (18 oggi) li vedrebbe tutti insieme, invece di scoprirli uno alla volta nel QA.
- Candidato strumento: `displayLabel` e `label` possono divergere; un test che confronti il rendering in italiano di ogni etichetta di tiro del mostro (`GMMonsterStatBlock`) con quella del registro eviterebbe il caso DIF-1.
- Lezione nuova: nessuna (ho solo incontrato un `sed` bloccato dall'hook, già scritto in LEZIONI-AGENTI).

test:guardie: esito verde in 218 s (principale 63 file / 3722 test, audit 12 file / 160, isolati 1 file / 2). Girato mentre un'altra sessione lanciava un solo `vitest` a un fork su un altro worktree.
