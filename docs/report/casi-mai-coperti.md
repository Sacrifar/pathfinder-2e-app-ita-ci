# Casi mai coperti prima del deploy

Branch `claude/casi-mai-coperti`, base `lavoro/migliorie-6` a `20131314f` (ref locale: `origin` era indietro, a `5fbb8be2f`).

## Esito in breve

| Caso | Esito | Correzioni |
|---|---|---|
| 1. Regola del livello del mazzo, lato GM | Élite/Debole e PG disconnesso: comportamento giusto, ora coperto da test. **Difetto:** le carte dei compagni non avevano CD | CD difficile del livello del PG per compagno, eidolon e costrutto |
| 2. Bordi del grado con la CA | **Decisione utente 2026-12-03:** con l'1 naturale la carta del fallimento esce anche quando il grado è solo «fallimento» | regola, testi del pannello e MAPPA-APP |
| 3. Trick Magic Item | **Difetto:** sotto il livello del talento un successo salvato faceva ancora lanciare dal bastone. Riposo, JSON e Firestore OK, ora coperti | `hasTrickMagicItem` guarda il livello |
| 4. Versioni miste al tavolo | Lettura del codice: nessun blocco; tre rischi minori elencati | nessuna (fuori area o solo build vecchie) |

## Caso 1: regola del livello del mazzo, lato GM

**Cosa ho letto:**
- `deckCardForRoll` (`criticalDeck.ts`);
- `GmCriticalDeckToggle` e `GMMonstersPage`, da cui arrivano i livelli dei PG;
- `GMMonsterStatBlock`, da cui arriva l'attaccante;
- `monsterAdjustments.ts`, per Élite e Debole;
- `PetAttackRolls` e i suoi tre chiamanti.

**Regole:**
- Monster Core, «Elite Adjustments»: «Increase the creature's level by 1; if the creature is level –1 or 0, instead increase its level by 2».
- Player Core, compagno animale: «Your animal companion's level is equal to yours».
- Carta «The Rules» (descritta in `mazzo-naturali.md`): il GM pesca per un mostro solo se il suo livello è almeno quello del bersaglio; per le creature vale la CD difficile del loro livello.

**Élite e Debole: OK.**
- L'aggiustamento salva il livello nuovo sul mostro (`applyAdjustment`), e lo statblock passa `monster.level` al tiro.
- Quindi la regola del livello e la CD difficile usano il livello aggiustato. Esempi: Élite 4° → 5° → CD 22; Debole 1° → −1° → CD 16 (riga 0).
- Test: `src/utils/gmCriticalDeck.test.ts` › «mostro Élite e Debole». Sono guardie: erano verdi anche prima.

**PG disconnesso: conta (scelta dichiarata).**
- Perché conta: chi perde la connessione resta nel roster e nell'iniziativa, per decisione utente («giocatore disconnesso resta in roster e iniziativa, voluto»). È ancora al tavolo e può essere il bersaglio. Non conta solo chi ha lasciato la sessione (`left`).
- Costo: un giocatore che chiude l'app senza uscire dalla sessione continua a bloccare la carta proposta di un mostro di livello più basso. La pesca a mano resta sempre.
- `hiddenPlayers` riguarda solo chi vede i tiri, non la presenza: non entra nella regola.
- Il filtro stava scritto in linea in `GMMonstersPage.tsx`. Ora è la funzione `tablePcLevels` (`gmCriticalDeck.ts`), con un test. In più tratta come ignoto anche un livello non numerico (`NaN`, stringa). Prima `NaN` passava e la regola rispondeva comunque «niente carta», quindi il comportamento non cambia.

**Compagni, eidolon, evocazioni dei giocatori: chi pesca e quale CD.**
- **Chi pesca:** il giocatore, dalla sua scheda. Il mazzo è quello della scheda o, in sessione, quello del tavolo. Sulla scheda non c'è l'elenco dei bersagli, quindi la regola del livello non vale (test esistente «sulla scheda… la regola del livello non vale»).
- **Evocazioni** (statblock con `ownerRoll`): CD difficile del livello della creatura (test esistente).
- **DIFETTO corretto: compagno animale, eidolon, compagno di classe e costrutto dell'Inventore.**
  - Prima: il tiro portava `deckAttacker: {}`, quindi nessuna CD sulla carta. Il motivo scritto era «livello non noto lì» (`mazzo-naturali.md`), un limite tecnico e non una regola.
  - Ora: CD difficile del livello del PG, che è il livello del compagno. `PetAttackRolls` riceve `level` dai tre chiamanti (`PetsPanel`, `ClassCompanionPanel`, `InventorModal`). Le statistiche dei compagni si calcolano già dal livello del padrone (`petStats.ts`).
  - La formula è in comune con i mostri: `src/utils/creatureDeckAttacker.ts`, spostata da `GMMonsterStatBlock`.
  - Questa correzione supera la scelta documentata «Restano senza CD i compagni».
  - Test rossi prima della correzione (`PetAttackRolls.mazzoTavolo.dom.test.tsx`): compagno 5° → 22, eidolon 7° → 25, Ranger 5° → 22, costrutto 3° → 20.

## Caso 2: bordi del grado con la CA

- **Prima, già coperto da test unitari** (`criticalDeckNaturale.test.ts`):
  - 20 naturale che con la CA resta un successo: nessuna carta;
  - 1 naturale che resta un fallimento: nessuna carta.
- **Decisione utente 2026-12-03** (in questa sessione): «l'1 naturale non credo possa essere soltanto un fallimento, deve uscire la carta».
- **Regola ufficiale** (Player Core, «Natural 1 and Natural 20»): l'1 naturale abbassa il grado di un passo. Di solito dà un fallimento critico, ma contro una CD bassa può restare un fallimento, o perfino un successo («you can succeed even if you roll a natural 1»). La carta su un fallimento semplice quindi **non** viene dalla regola del grado: è una regola del tavolo, scelta dall'utente.
- **Cosa fa ora** (`deckCardForRoll`):
  - l'1 naturale tenuto propone la carta del fallimento quando il grado è «fallimento critico», «fallimento» o non c'è (nessuna CA);
  - il grado e il banner restano quelli delle regole: «Fallimento», non «Fallimento critico»;
  - la regola del livello del GM vale anche qui;
  - un 1 che colpisce comunque (successo) non propone la carta: confermato dall'utente il 2026-12-03 («No, solo se non colpisce»).
- **Seconda decisione utente 2026-12-03** (dal coordinatore): «20 non critico» → «Sì, ogni 20 naturale».
  - La carta del colpo critico esce con **ogni** 20 naturale tenuto, anche quando con la CA scritta il grado finale è solo successo, fallimento o fallimento critico.
  - Il banner e il grado restano quelli veri: «Successo», non «Successo critico», e niente ×2.
  - Il 19 con soglia allargata (Affilata, Brio Acuto…) propone la carta solo se è davvero critico, come prima.
  - Lato GM resta la regola del livello.
  - Test:
    - `criticalDeckNaturale.test.ts`: riscritto il caso «20 che resta un successo: nessuna carta», che ora vale per successo, fallimento e fallimento critico; aggiunti «20 di un mostro che resta un successo: regola del livello» e la Variante mortale. Visti rossi prima della correzione.
    - `GlobalDiceDisplay.mazzoCritici.dom.test.tsx`: riscritto «un 20 che resta un successo no», che ora dice «anche un 20 che resta un successo», con il grado non critico. Visto rosso dopo la correzione della regola, prima della riscrittura.
- **Test:**
  - `criticalDeckNaturale.test.ts`: il caso «1 che resta un fallimento: nessuna carta» è **riscritto** per la decisione dell'utente (dichiarato). Aggiunti «1 che colpisce comunque: niente» e «1 con fallimento semplice di un mostro: regola del livello». Erano rossi prima della correzione.
  - `GlobalDiceDisplay.mazzoCritici.dom.test.tsx`: aggiunto il caso nella finestra dei dadi. È scritto **dopo** la correzione, quindi non è stato visto rosso.
- **Testi:**
  - `criticalDeck.optionDescription` (en/it), nella ricetta 2 qui sotto;
  - `docs/MAPPA-APP.md`, area del mazzo;
  - `docs/report/mazzo-naturali.md`: riquadro «Aggiornamento 2026-12-03» in cima, che sostituisce i suoi punti 1 e 2 e segnala le ricette superate.
- **Ricette QA già scritte:**
  - MC2 di `ricette-qa-ondata3.md` resta valida: con CA 46 l'1 è un fallimento critico e il 20 con CA 46 non è fra gli attesi.
  - La ricetta 1 di `mazzo-naturali.md` usa CA 1: l'1 colpisce e resta senza carta, ancora valida.
  - La ricetta 2 di `mazzo-naturali.md` («Con il 20 naturale e CA 46: nessun pulsante») è superata: ora il pulsante c'è.
  - In `scripts/qa` non c'è nessun controllo su `critical-deck-suggest`.

## Caso 3: Trick Magic Item e oggetti

**Cosa ho letto:**
- `trickMagicItem.ts`, `staves.ts` (`getStaffViews`), `itemSpellAccess.ts`;
- `spellsTabVisibility.ts`;
- `StaffSection` e `InnateSpellsTab` («Fine turno»);
- `resetItemGrantedSpellsOnRest` (chiamato solo da `RestModal`, unico percorso del riposo lungo);
- `cleanTrick` e `cleanStaff` in `migrateCharacter`;
- `characterExport.ts`;
- `firebaseSync.ts` (`sanitizeForFirestore` = JSON);
- `sessionRollPayload`.

**DIFETTO corretto: scendere sotto il livello del talento.**
- Prima: `hasTrickMagicItem` usava `getActiveFeats`, che non filtra per livello. Con il talento preso al 2° e la scheda portata al 1°, un successo salvato (`trick.ready`) lasciava lanciabili **tutte e 6** le righe del bastone con le cariche di un altro (fixture BP3).
- Ora usa `getEffectiveFeats`, cioè i talenti in gioco al livello attuale, come vuole l'invariante del costruttore.
- Test rosso prima della correzione: `StaffSection.dom.test.tsx` › «Trick Magic Item sotto il livello del talento». Al 1°:
  - nessuna prova e nessun lancio con l'inganno su bastone e bacchetta;
  - talento, `staff.external` e `trick` restano salvati;
  - risalendo al 5° tutto torna (il bastone si lancia, la bacchetta chiede la prova).
- **Linguetta Incantesimi: resta, ed è voluto.** Il brief si aspettava che sparisse, ma DIF-1 (`spellsTabVisibility.ts`) dice «vale con o senza Trick Magic Item: senza il talento le righe compaiono spente con il motivo». Ho messo una guardia nel test (desktop e telefono) e non ho cambiato nulla. Se la si vuole nascosta è una decisione nuova.
- **«Fine turno» sul bastone:** compare finché c'è uno stato del turno salvato, anche senza talento (`trickTurnActive`). Lasciato così: con un fallimento del turno salvato è l'unico modo di sbloccare l'oggetto senza riposare. Con un successo salvato toglie solo il successo. La bacchetta lo mostra solo con il talento.

**Riposo e preparativi giornalieri: OK, già coperti.**
- `resetItemGrantedSpellsOnRest` toglie il blocco del fallimento critico e le cariche messe da un altro.
- Test esistenti: `staves.test.ts` «fallimento critico… il riposo sì», `itemSpellAccess.test.ts` «il riposo lungo le toglie», `RestModal.staff.dom.test.tsx`.

**Esporta → importa: OK, ora coperto per il percorso vero.**
- `characterExport.campiNuovi.dom.test.ts` (nuovo, guardia) fa `withUsedCustomDefinitions` + `JSON.stringify`, poi `importCharacterFromJSON` con un File e `prepareImportedCharacter`. Tornano uguali:
  - `trick` (ready, failed, locked);
  - `staff.external`;
  - `variantRules.criticalDeck` e `criticalDeckDeadly`;
  - il mazzo e il talento.
- Un file modificato a mano perde solo i valori non validi.
- Nota: `migrateCharacter` mette chiavi `undefined` sugli oggetti (`magical`, `runes`, `customization`). Non arrivano mai a un file né a Firestore, perché tutti e due passano da JSON.

**Firestore: OK.**
- `firebaseSync.test.ts` (nuovo caso, guardia): il documento salvato non ha nessun `undefined`, anche partendo da `trick: { failed: undefined }`, `staff.bonus: undefined` e `criticalDeck.last.column: undefined`. I campi nuovi restano e la rilettura li conserva.
- `sessionRollPayload.test.ts` (nuovo caso, guardia): `deckAttack` con `hit: undefined` (arma a energia), `deckAttacker: {}` e `critOnNatural` non entrano nel documento del tiro (lista chiusa `SESSION_ROLL_FIELDS`). Nessun `undefined`.

## Caso 4: versioni miste al tavolo (solo lettura del codice)

**Base del confronto:** la build #403 è il merge `5f7de8c77` (deploy dell'ondata 2, 2026-12-01).

**Cosa ha già la #403:**
- pubblica il livello del PG (`SessionCharacterStats.level` esiste già);
- non ha il mazzo dei critici: non esistono `criticalDeck.ts` né `tableDeck.ts`.

**Cosa succede:**

1. **Livello mancante.** Capita solo con build più vecchie della #403. Il GM nuovo:
   - carta di un mostro: si pesca solo a mano (`tablePcLevels` → `undefined`, test);
   - livello del gruppo: `deriveParty` ignora i livelli mancanti nella media ma conta il membro nel numero dei PG (`size`). Ripiego corretto.
2. **Nome vuoto.**
   - I client nuovi pubblicano `''` per una scheda senza nome. La #403 scriveva «Avventuriero» o «Player».
   - **GM nuovo:** ogni lettore ha il ripiego `t('character.unnamed')` (tracker, roster, bersagli di «Applica a…», tesoro, vendita, doni, registro dei tiri).
   - **Client #403 che legge un client nuovo:** ripiega su `rollerName` o «Avventuriero» quasi ovunque (roster, tracker, registro, bersagli, offerte degli alleati validate da chi legge).
   - **Rischio concreto, solo estetico:** l'avviso dei doni ricevuti di un client #403 (`SessionQueue`, «… (Da → A)») stampa `fromName` senza ripiego. Un dono da una scheda senza nome, mandato da un client nuovo, mostra «( → Nome)».
3. **Campi del mazzo.**
   - Un giocatore con la #403 (cache della PWA) non vede il mazzo e non pesca dal tavolo. Il GM e i giocatori aggiornati pescano dal documento `decks/critical`, che la #403 non legge né scrive: nessun conflitto.
   - I documenti dei membri e dei tiri non hanno campi del mazzo (`deckAttack` e `deckAttacker` restano locali).
4. **Regole Firestore.** Dalla #403 a oggi `firestore.rules` ha solo un blocco **aggiunto** (`decks/{id}`). Nessun vincolo nuovo sulle scritture vecchie, quindi un client #403 non viene rifiutato.
5. **Stesso account su due dispositivi** (uno nuovo, uno #403), da lettura:
   - la migrazione della #403 parte da `{ ...defaults, ...data }` e conserva gli oggetti con `...rest`: `trick`, `staff.external`, `variantRules.criticalDeckDeadly` e `criticalDeck` sopravvivono a un salvataggio dal dispositivo vecchio;
   - la #403 non li usa: niente mazzo, trucco senza `external`;
   - non provato eseguendo la build vecchia.

**Rischi da tenere a mente al deploy:**
- **Regole Firestore:** vanno pubblicate con `npm run deploy` (Hosting + regole), non con `deploy:hosting`. Senza le regole del mazzo, ogni pesca dal tavolo viene rifiutata: la carta arriva dal mazzo del dispositivo con l'avviso «Il mazzo del tavolo non risponde…». Il gioco non si blocca, ma il mazzo non è unico.
- **Doni da schede senza nome** verso client #403: nome vuoto nell'avviso. Estetico; sparisce quando il client si aggiorna.
- **Client più vecchi della #403**, senza livello: solo pesca a mano per i mostri del GM.

## Checklist
1. Test rosso prima del fix: sì per i tre difetti (vedi sotto). Il resto sono guardie: verdi già prima, dichiarato caso per caso.
2. Stringhe in entrambe le lingue: sì, `criticalDeck.optionDescription` cambiato in en e it.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: `hasTrickMagicItem` usa ancora `featIdMatches` (slug e `_id`); è cambiato solo l'elenco dei talenti, ora quelli in gioco al livello.
5. Livello: sì. Trick Magic Item sotto e sopra il livello del talento; CD per livello dei compagni (3°, 5°, 7°); Élite e Debole dal −1 al 6°.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati non salvati: sì. `deckAttacker` e la CD restano sul tiro locale (provato in `sessionRollPayload`); nulla di nuovo sulla scheda.
8. Desktop e mobile: la finestra dei dadi e i pannelli dei compagni sono condivisi. Linguetta Incantesimi provata con `showSpellsTab` per tutti e due.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì. Player Core «Natural 1 and Natural 20» e livello del compagno animale; Monster Core «Elite Adjustments»; carta «The Rules» da `mazzo-naturali.md`.
12. Advisor: due consultazioni (sotto).
13. Estensione ad altri oggetti: la CD dei compagni copre i tre chiamanti di `PetAttackRolls` (compagno animale ed eidolon, compagno di classe, costrutto). Trick Magic Item copre bastone e bacchetta; la pergamena passa dallo stesso `getItemSpellAccess`.
14. Test di tutta l'area: sì. Ho lanciato i file del mazzo (grep `deckCardForRoll`, `deckAttacker`, `critical-deck-suggest`) e quelli del trucco (grep `trick`, `hasTrickMagicItem`, `staff.external`).
15. Tutte le strade dello stesso dato: la regola del livello passa da `tablePcLevels`, il solo punto che la pagina del GM usa. La CD delle creature ha una formula sola (`creatureDeckAttacker`) per statblock, evocazioni e compagni.
16. Collisioni e doppioni: nessuna chiave nuova; `creatureDeckAttacker` sostituisce la funzione locale di `GMMonsterStatBlock`, senza copie.

## Test visti rossi prima del fix
- `src/utils/criticalDeckNaturale.test.ts`:
  - «1 naturale che contro la CA resta un fallimento (non critico): carta del fallimento critico (decisione utente 2026-12-03)» (rosso: nessuna carta);
  - «1 naturale con il fallimento semplice di un mostro: vale ancora la regola del livello del GM» (rosso).
  - «20 naturale con la CA digitata che resta un successo, un fallimento o un fallimento critico…» (rosso: nessuna carta);
  - «20 naturale di un mostro che resta un successo: vale ancora la regola del livello del GM» (rosso);
  - Variante mortale, «accesa: … il 20 naturale che è solo un successo propone la carta…» (rosso).
- `src/components/common/GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «con la CA digitata: … anche un 20 che resta un successo»: rosso con la versione vecchia del test dopo la correzione della regola, poi riscritto.
- `src/components/desktop/PetAttackRolls.mazzoTavolo.dom.test.tsx`:
  - «CD delle carte: il Colpo del compagno porta il livello del PG…» (rosso: `{}`);
  - «CD delle carte anche nella finestra di classe… e per il costrutto» (rosso: `{}`).
- `src/components/desktop/spells/StaffSection.dom.test.tsx` › «al 1°: nessuna prova né lancio con l'inganno…» (rosso: 6 righe del bastone lanciabili).
- `src/utils/itemSpellAccess.test.ts` › «talento sopra il livello della scheda (Arcana addestrata, successo salvato)…» (rosso con la versione vecchia di `hasTrickMagicItem`, rimessa per un attimo: la bacchetta si lanciava).
- Scritti dopo il fix e non visti rossi: `GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «1 naturale che contro la CA è solo un fallimento…»; «1 naturale che colpisce comunque: nessuna carta» (era già il comportamento).

## Advisor
- **Prima consultazione**, prima dei casi 1 e 3. Ha fatto:
  - correggere la descrizione della regola dell'1 naturale: non viene dal grado, è una regola del tavolo;
  - aggiungere le «Decisioni richieste»;
  - usare per i compagni il livello da cui escono i loro numeri, con una formula comune;
  - estrarre `tablePcLevels`;
  - provare nel DOM il caso sotto il livello del talento: è lì che è uscito il difetto;
  - controllare `sessionRollPayload` e il giro JSON per il percorso vero.
- **Seconda consultazione**, prima di chiudere. Ha fatto:
  - aggiungere il test della bacchetta (`itemSpellAccess.test.ts` › «talento sopra il livello della scheda…»): la prova DOM non lo dimostrava. Visto rosso rimettendo per un attimo la versione vecchia;
  - aggiungere le ricette per il browser, la nota sulla ricetta 5 superata e i seguiti;
  - mettere per prima, nel messaggio, la decisione sull'1 naturale.

## PR

In bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/458

## Comandi eseguiti

- File di test toccati, `--poolOptions.forks.maxForks=2`, tutti verdi:
  - `criticalDeckNaturale`, `criticalDeck`;
  - `GlobalDiceDisplay.mazzoCritici`, `mazzoTiri`, `mazzoTavolo`;
  - `VariantRulesPanel.mazzoCritici`, `PetAttackRolls.mazzoTavolo`, `GmCriticalDeck.mazzoTavolo`, `gmCriticalDeck`;
  - `staves`, `itemSpellAccess`, `StaffSection.dom`, `ItemSpellAccess.dom`, `RestModal.staff`;
  - `spellsTabVisibility`, `itemGrantedSpellList`;
  - `firebaseSync`, `sessionRollPayload`, `characterExport.campiNuovi`.
- `npx tsc -b`: 0 errori.
- test:guardie: esito VERDE (exit 0). Tre giri: 63 file e 4276 test passati (30 saltati); 12 file e 160 test; 1 file e 2 test.
- `npm run check:delegato -- --base lavoro/migliorie-6`: eslint 0 problemi su 21 file, 22 file di test vicini verdi, tsc 0 errori, fixture QA verdi; esito nel messaggio al coordinatore.
- `npx eslint` sui file toccati: 0 errori. Un avviso c'era già (`GMMonsterStatBlock.tsx:184`, fast refresh).

## Da ricontrollare nel browser

1. **1 naturale con un fallimento semplice (1440 e 375).**
   - Fixture `O3S1-guerriero-armi-L8.json` (Spada Lunga +16, nessuna runa).
   - Passi:
     1. Importa la fixture.
     2. Menu → «Configura regole varianti» → accendi «Mazzo dei critici».
     3. Apri la linguetta «Armi» (375: «Attacco») → «Tira attacco: Spada Lunga +16» → «Attacco».
     4. Quando i dadi si fermano, digita **15** nel campo «CA». Ripeti «Attacco» finché il banner dice «NATURALE 1!».
   - Atteso sull'1 naturale con CA 15: «Esito: Fallimento» (17 contro 15, abbassato di un grado; **non** «Fallimento critico») e il pulsante evidenziato «Pesca la carta del fallimento critico».
   - Poi digita **7**: «Esito: Successo» (17 ≥ 7 + 10, abbassato) e **nessun** pulsante evidenziato. «Mazzo dei critici, pesca: Colpo Fallimento» resta.
   - Con CA da 8 a 17 l'1 dà sempre «Fallimento» con la carta; con CA da 18 in su «Fallimento critico» con la carta, come prima.
   - **20 naturale che resta un successo.** Stessa finestra, digita **40** nel campo «CA». Ripeti «Attacco» finché il dado dice 20.
     - Atteso: 36 contro 40 è un fallimento, che il 20 alza a «Esito: Successo» (**non** «Successo critico»). Nessun banner critico, niente ×2.
     - Il pulsante evidenziato «Pesca la carta del colpo critico» c'è.
     - Con CA fino a 36 il 20 è un successo critico, con la carta come prima. Da 37 a 45 dà «Successo» con la carta. Da 46 in su (36 ≤ CA − 10: fallimento critico alzato a fallimento) dà «Fallimento» con la carta, come il `degreeFromRoll(20+16, 46, 20) === 1` della ricetta MC2.
   - **Il 19 con la runa Affilata resta com'era:** ricetta 4 di `mazzo-naturali.md` (19 che colpisce: carta; 18: niente).
2. **Testo del pannello delle regole varianti.** Sostituisce la ricetta 5 di `mazzo-naturali.md`, che cita il testo vecchio.
   - Menu → «Configura regole varianti», sotto «Mazzo dei critici».
   - Atteso in italiano: «…quando un tiro per colpire fa 20 naturale (anche se contro la CA non è un critico; anche 19 naturale che è un colpo critico se l'attacco rende critico il 19, per esempio con la runa Affilata) o fa 1 naturale e non colpisce (anche se è solo un fallimento), la finestra dei dadi propone una carta…».
   - In inglese: «…with a natural 20 (even if against the AC it is not a critical hit; also a natural 19 that is a critical hit when the attack makes a 19 critical, such as the Keen rune) or a natural 1 that misses (even if it is only a failure)…».
   - A 375 il testo va a capo dentro il riquadro.
3. **CD sulla carta del compagno (1440 e 375).**
   - Fixture `O3S2-ranger-compagno-L16.json` (Ranger 16°, lupo).
   - Passi:
     1. Accendi «Mazzo dei critici».
     2. Apri la linguetta «Compagni» → carta del lupo → primo pulsante di «Fauci».
     3. Nella finestra dei dadi premi «Fallimento» di «Mazzo dei critici, pesca:» finché esce una carta con un tiro salvezza senza CD propria (per esempio «Hand it Over»).
   - Atteso: la carta dice **CD 37** (CD difficile del 16°: 35 + 2), non la CD di classe del Ranger.
   - Lo stesso dalla finestra di classe del Ranger (pulsante del compagno).
4. **Trick Magic Item sotto il livello del talento (1440 e 375).**
   - Fixture `BP3-ladro-ingannare-oggetti-L5.json` (Trick Magic Item al 2°, bastone con 3 cariche di un altro).
   - Passi:
     1. Apri la linguetta «Incantesimi» → «Innati». Sulla riga «Palla di Fuoco» premi la prova e poi «Riuscita»: la riga si lancia.
     2. Porta il livello della scheda a **1**.
   - Atteso al 1°:
     - la linguetta «Incantesimi» c'è ancora (DIF-1);
     - tutte e sei le righe del bastone hanno «Lancia» spento;
     - nessun pulsante di prova su bastone e bacchetta;
     - il campo delle cariche dice ancora 3.
   - Riporta il livello a **5**: «Palla di Fuoco» si lancia di nuovo senza nuova prova; «Fine turno» la richiude.

## Non verificato

- Nel browser non ho provato nulla: le righe sopra sono per il QA.
- Versioni miste: solo lettura del codice della #403. Non ho eseguito la build vecchia contro una sessione nuova.
- Regole Firestore: non provate con l'emulatore in questo giro; esiste `tableDeck.emulator.test.ts`, che non ho lanciato.

## Seguiti (fuori da questo compito)

- **Stessa classe di buco di `hasTrickMagicItem`.** Circa 60 moduli usano `getActiveFeats(...)` per rilevare un talento, per esempio `wizardBond.ts`, `treatWounds.ts`, `initiativeTiebreak.ts`, `strikeReach.ts`. `getActiveFeats` non filtra per livello. Alcuni lo fanno apposta (elenchi che mostrano i talenti futuri), altri potrebbero dare un effetto sotto il livello del talento. Da passare uno per uno, o con un audit che porti la scheda sotto il livello di ogni talento.
- **Base della PR:** `origin/lavoro/migliorie-6` era indietro di 2 commit del ref locale (`0c91d7b67` e il merge `75057738e`, documenti del QA finale). La PR #458 li mostra finché non vengono spinti.

## Decisioni richieste

Nessuna aperta. Tutte e tre decise dall'utente il 2026-12-03, attraverso il coordinatore:
1. **1 naturale con un fallimento semplice → carta.** Regola del tavolo, non del grado.
2. **1 naturale che colpisce comunque → nessuna carta** («No, solo se non colpisce»).
3. **Ogni 20 naturale → carta del colpo critico**, anche quando con la CA il grado è solo successo o peggio («Sì, ogni 20 naturale»). Il 19 con soglia allargata resta legato al critico.
