# Copertura dei test: fotografia del 24/12/2026

## Esito

Fatto. Suite, isolati e audit eseguono **64.694 righe eseguibili su 71.868 (90,0%)** e **85.276 rami su 102.787 (83,0%)** del codice dell'app. I calcoli sono coperti bene. Restano scoperti soprattutto i **gesti**: pulsanti, sessione condivisa del GM, accesso e uscita dall'account.

- Giro: [51483670835](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51483670835), verde, 12 minuti, tutte le 11 parti unite. Misurato il commit `1d3558479` del ramo `claude/copertura-test`, nato da `origin/lavoro/migliorie-6` (`a6e461b9c`). Dopo è cambiato solo questo report.
- Prove: **35.974 passate, 0 rosse**, le stesse della CI normale [51480560145](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51480560145), confrontate titolo per titolo. Nessuna prova diventa rossa per colpa della misura.
- Il primo giro, [51475819015](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51475819015), con lo stesso codice dell'app, dava una riga in più. Il numero balla di poco: vedi §4.
- Nessun file dell'app toccato, nessun test aggiunto, nessuna PR.

| Gruppo | Prove passate | CI normale | Saltate |
|---|---|---|---|
| suite | 35.131 | 35.131 | 38 |
| audit | 708 | 708 | 5 |
| isolati | 135 | 135 | 0 |

## 1. Copertura per area

«Righe» sono le righe eseguibili, cioè quelle in cui comincia un'istruzione, non le righe del file. Le ultime due colonne dicono quanto resta togliendo gli audit.

| Area | File | Righe | Rami | Righe senza audit | Rami senza audit |
|---|---|---|---|---|---|
| `utils` | 823 | 94,7% (42.725/45.104) | 88,0% (55.018/62.508) | 93,9% (42.351) | 86,8% (54.263) |
| `components` | 315 | 77,6% (12.953/16.690) | 72,1% (21.141/29.302) | 71,6% (11.955) | 61,6% (18.039) |
| `data` (solo codice) | 157 | 89,3% (4.667/5.228) | 84,0% (4.756/5.659) | 89,2% (4.664) | 83,8% (4.744) |
| `hooks` | 27 | 92,7% (904/975) | 83,5% (772/924) | 91,9% (896) | 82,4% (761) |
| `services` | 32 | 94,4% (2.199/2.330) | 87,8% (2.169/2.469) | 94,2% (2.194) | 87,6% (2.162) |
| resto (`pages`, `contexts`, `i18n`, `icons`, avvio) | 36 | 80,9% (1.246/1.541) | 73,8% (1.420/1.925) | 77,1% (1.188) | 70,2% (1.352) |
| **Totale** | **1.390** | **90,0% (64.694/71.868)** | **83,0% (85.276/102.787)** | **88,0% (63.248)** | **79,1% (81.321)** |

**Audit.** Da soli aggiungono 1.446 righe (+2,0 punti) e 3.955 rami (+3,9 punti). Quasi tutto il guadagno è nei componenti: 998 righe e 3.102 rami.

**Banco di certificazione: escluso.** Costruisce 57 PG interi con i comandi dell'app ed esegue molto codice che qui risulta scoperto, soprattutto rami di regole e di classe in `utils`. Scoperto qui non vuol dire mai provato. Il banco però chiama le funzioni e legge la scheda, ma quasi mai preme i pulsanti dei componenti.

**QA nel browser: escluso.** I percorsi di `scripts/qa` si lanciano a mano e non girano in CI.

**Che cosa non è contato** (elenco in [aree.mjs](../../scripts/copertura/aree.mjs)):

- dati di gioco e testi generati: `src/data/pf2e`, `src/data/generated`, tutti i JSON;
- codice Foundry vecchio, fuori anche da `tsconfig.json`: `src/data/module`, `scripts`, `util`;
- test, audit, banco e i loro file di appoggio;
- 15 file di funzioni usate solo da guardie e script, che nessun file dell'app importa;
- 13 file contati ma senza istruzioni (solo tipi o riesportazioni): non spostano le percentuali.

I file che nessuna prova importa **sono contati**, con tutte le loro righe a zero.

**Perché Istanbul e non V8.** Istanbul numera righe, rami e funzioni di ogni file prima di eseguirlo. Così 11 parti si uniscono senza stime e un file mai importato mostra quanti rami ha davvero. Con Vitest 2.1.9 V8 segna i rami solo dove il codice è passato: il totale cambierebbe da una parte all'altra e i file mai importati avrebbero un ramo finto. Il prezzo è un giro più lento.

**Trappola trovata.** Il raccoglitore Istanbul di serie azzera i contatori dopo ogni file di test. Con `isolate: false` i moduli restano in memoria e continuano a contare sull'oggetto buttato via: dal secondo file in poi si perderebbe quasi tutto. Per questo c'è un raccoglitore nostro, [fornitore.mjs](../../scripts/copertura/fornitore.mjs), che tiene i contatori per tutta la vita del processo.

## 2. Le 20 zone meno provate che contano

Ordinate per danno possibile e quantità scoperta, non per percentuale. I numeri sono righe eseguibili scoperte sul totale del file. Di ognuna ho letto il codice scoperto. «Altrove» dice se un percorso del QA o il banco ci passa: l'ho ricavato leggendo quei file, non misurandolo.

**Quarto gruppo fatto il 26/12/2026:** le zone 5, 11 e 20, lo zaino della 14 e il menu iniziale. Le voci segnate «Fatta» rimandano al report con le prove. I numeri restano quelli della fotografia: la copertura non è stata rimisurata.

### Sessione, account e salvataggi

1. **Scritture della sessione** — `services/gmSession.ts`, 62/578.
   - *Scoperto*: `setSessionCombatantNpc`, `showSessionMonsterRoll`, `updateSessionPlayerInitiative`, `clearSessionRolls`; l'ingresso del giocatore in `joinSession`; `watchSessionGifts`; l'unione dei tiri pubblici con i segreti; il ripiego quando Firestore rifiuta i PF dei mostri; il controllo «sei stato tolto dalla sessione» (985-991); `heartbeatSession`.
   - *Danno*: un tiro segreto mostrato ai giocatori, un'iniziativa persa, un giocatore che resta in una sessione che non lo ha più.
   - *Test*: con Firestore finto, una prova per funzione su che cosa scrive e su rifiuto e assenza di rete.
   - *Altrove*: no. Il percorso `gm` del QA usa una sessione finta che sostituisce proprio queste scritture.
2. **Accesso, uscita e sincronizzazione** — `contexts/AuthContext.tsx`, 39/109.
   - *Scoperto*: registrazione del salvataggio automatico, sincronizzazione all'accesso, al ritorno in primo piano e al ritorno della rete; all'uscita, cancellazione di personaggi e raccolte del GM dal dispositivo.
   - *Danno*: personaggi non salvati nel cloud, oppure cancellati o lasciati all'account sbagliato.
   - *Test*: montare `AuthProvider` con una `firebaseSync` finta. Accesso, uscita da un'altra scheda, cambio di account, rete che torna.
   - *Altrove*: le funzioni chiamate sono provate (`firebaseSync.test.ts`), il loro ordine no.
3. **Pannello di sessione del GM** — `GMSessionManager.tsx`, 107/247.
   - *Scoperto*: aggiungere e togliere creature, iniziativa a mano e di gruppo, rinomina, PNG, visibilità dei PF, tiri segreti, chiusura e abbandono, azzeramento dell'iniziativa, monete e oggetti ai giocatori.
   - *Danno*: il comando giusto collegato alla riga o al giocatore sbagliato, al tavolo.
   - *Test*: DOM con `gmSession` finto. Un clic per comando, e si controllano gli argomenti.
   - *Altrove*: il percorso `gm` prova creature, iniziativa a mano, turni, condizioni e PF. Non prova «Tira iniziativa», tiri segreti, chiusura e doni.
4. **Ricezione dei doni** — `SessionQueue.tsx`, 31/103.
   - *Scoperto*: consegna di oggetti, monete ed effetti, conferma al server, nuovo tentativo dopo un errore, avviso al giocatore.
   - *Danno*: dono perso, o ricevuto due volte se la conferma fallisce.
   - *Test*: DOM con due doni in coda e la conferma che fallisce la prima volta: una sola consegna e avviso giusto.
   - *Altrove*: `receiveSessionGift` è provata da sola. Il giro completo no.
5. **Mazzo dei critici del tavolo** — `services/tableDeck.ts`, 37/37.
   - *Scoperto*: tutto il file, cioè pesca, rimescolata, ascolto, tavolo chiuso, tempo scaduto.
   - *Danno*: due giocatori con la stessa carta, o una pesca registrata dopo l'avviso di errore.
   - *Test*: esiste già, `tableDeck.emulator.test.ts`, e **ora gira in CI**: lo lancia sull'emulatore di Firestore il lavoro `emulatore` di `ci.yml`. La misura qui sopra non lo conta.
   - *Altrove*: niente.
   - **Fatta**: [test-zone-4b.md](test-zone-4b.md).
6. **Raccolta incontri del GM e suo backup** — `GMEncounterLibrary.tsx`, 106/145, e `GMEncounterLibraryBackup.tsx`, 47/61.
   - *Scoperto*: creare, modificare, duplicare, rinominare, cancellare e avviare un incontro; esportare e importare la raccolta, anche sovrascrivendo.
   - *Danno*: un'importazione che cancella il bestiario del GM, un avvio che aggiunge creature due volte.
   - *Test*: DOM su salvataggio, avvio con creature mancanti, importazione con e senza sovrascrittura, archivio pieno.
   - *Altrove*: le funzioni pure sono provate. Il QA apre le schermate, per lingua e impaginazione.
7. **Iniziativa vista dal giocatore** — `SheetInitiativePanel.tsx`, 35/107, e `hooks/useInitiativeRoll.ts`, 10/28.
   - *Scoperto*: passare il turno, cambiare round, riordinare; registrare un'iniziativa tirata con dadi veri o sostituita da un talento.
   - *Danno*: turno o round sbagliato per tutto il tavolo, condizioni che scalano al momento sbagliato, modificatore contato due volte.
   - *Test*: DOM su turno successivo e fine round; hook con dado manuale, sostituzione e modificatori attivi.
   - *Altrove*: il QA prova i turni dal lato del GM.
8. **Bestiario del GM** — `pages/GMMonstersPage.tsx`, 72/189, e `GMMonsterEditor.tsx`, 42/136.
   - *Scoperto*: salvare e copiare un mostro, seguire il turno in sessione, tirare dalla scheda; aggiungere e togliere attacchi, danni secondari e azioni.
   - *Danno*: mostro perso o attacco sbagliato, tiro finito nella sessione sbagliata.
   - *Test*: DOM che modifica un mostro, salva, ricarica e confronta; «segui il turno» con due copie della stessa creatura.
   - *Altrove*: il QA apre l'editor, senza modificare.

### Numeri e scelte della scheda

9. **Cambio di classe di un incantatore** — `utils/spellcastingInitializer.ts`, 31/150.
   - *Scoperto*: `stripClassSpellcasting` (94-121), cioè il passaggio da incantatore a classe senza incantesimi: la parte che tiene incantesimi focalizzati, innati, rituali e quelli dati dagli oggetti, **anche in un PG senza Dedizione**, e quella che ricostruisce gli slot della Dedizione. Poi `rebaseForNewClass` quando il PG ha anche una Dedizione da incantatore e i rami di `initializeArchetypeSpellcasting` e `addDevotionSpellsToCharacter`.
   - *Danno*: incantesimi innati, rituali o focalizzati persi cambiando classe; slot o incantesimi della Dedizione persi o raddoppiati.
   - *Test*: mago con un incantesimo innato e un rituale, senza Dedizione, che diventa guerriero: restano tutti e due e spariscono gli slot da mago. Poi mago con Dedizione da chierico che diventa guerriero, stregone e di nuovo mago: la voce dell'archetipo deve restare identica.
   - *Altrove*: il banco cambia classe (`contratti/decisioni.ts`). Se passi da questi rami non l'ho misurato.
10. **Danni e cure dalla finestra dei PF** — `HPManageModal.tsx`, 31/95.
    - *Scoperto*: il righello (applica danno o cura) e il valore scritto a mano con Invio, positivo e negativo.
    - *Danno*: PF sbagliati nel gesto più usato al tavolo.
    - *Test*: DOM con −7, +7, 0 e testo non valido, con e senza PF temporanei.
    - *Altrove*: il QA apre la finestra. I danni con i pulsanti sono provati.
11. **Scelte principali della scheda** — `pages/CharacterSheetPage.tsx`, 49/213.
    - *Scoperto*: conferma di stirpe, background, classe e seconda classe; abilità da Intelligenza; svuotare una casella di talento; regole varianti; tattiche del Comandante; la scheda aperta che adotta la copia arrivata dalla sincronizzazione (84-94).
    - *Danno*: scelta non salvata, oppure la copia vecchia che sovrascrive quella appena scaricata.
    - *Test*: DOM della pagina per ogni conferma; evento di sincronizzazione con una copia più nuova e una più vecchia.
    - *Altrove*: il percorso `livelli` crea un PG con questi gesti. L'adozione della copia no.
    - **Fatta**: [test-zone-4b.md](test-zone-4b.md), prove in `CharacterSheetPage.scelte.dom.test.tsx`.
12. **Comandi comuni della scheda** — `DesktopCharacterLayout.tsx`, 74/220, e `BuffBrowser.tsx`, 41/64.
    - *Scoperto*: nel primo togliere o cambiare condizioni, aggiungere e togliere effetti e la loro durata, PF temporanei degli alleati, tattiche preparate, comprare o aggiungere dal catalogo. Nel secondo, la finestra dei bonus: mettere un bonus pronto, scriverne uno a mano (valore, tipo, a che cosa si applica, resistenza, durata), salvarlo come modello, applicarlo dalla raccolta, toglierlo.
    - *Danno*: le funzioni sotto sono quasi tutte provate, il collegamento no: un effetto che non si toglie o un bonus applicato alla voce sbagliata falsa ogni numero.
    - *Test*: DOM con un effetto e una condizione attivi. Si cambiano e si tolgono, e si leggono CA e tiri. Per i bonus: uno pronto, uno scritto a mano con ogni campo, uno dalla raccolta, e si controlla che cosa arriva alla scheda.
    - *Altrove*: in parte dal percorso `inventario`. La finestra dei bonus il QA la apre soltanto.
13. **Armi: comprare rune e opzioni** — `WeaponsPanel.tsx`, 64/250, e `WeaponOptionsModal.tsx`, 46/196.
    - *Scoperto*: `handleBuyRunes` (monete, nome, ricalcolo), salvataggio delle opzioni, arma tolta, danno e bonus aggiunti a mano, livello e competenza forzati, Colpi Incantati e altre spunte dell'arma.
    - *Danno*: monete scalate senza la runa, bonus sbagliato a colpire o ai danni.
    - *Test*: DOM che compra la runa poderosa e una runa di proprietà e legge monete, dadi e nome; una prova per ogni campo manuale.
    - *Altrove*: il percorso `rune` prova armature e scudi, **non le armi**.
14. **Zaino e vendita** — `GearPanel.tsx`, 61/263, e `GearSellSection.tsx`, 48/138.
    - *Scoperto*: quantità, uscita da un contenitore, contenitore cancellato, oggetto rimesso addosso; vendita con quantità parziali e **divisione del ricavo fra i giocatori della sessione**, con il nuovo tentativo dopo un errore.
    - *Danno*: monete create o perse. Se l'invio fallisce a metà, oggetti spariti o ricavo doppio.
    - *Test*: vendita al fondo comune con invio che fallisce e poi riesce: stesso identificativo, oggetti tolti una volta sola.
    - *Altrove*: il percorso `inventario` prova Compra, Riponi e Scambia. La vendita no.
    - **Fatta**: lo zaino in [test-zone-4b.md](test-zone-4b.md), prove in `CharacterSheetPage.zaino.dom.test.tsx`; la vendita era già in [test-zone-1.md](test-zone-1.md).
15. **Difesa: scudo e resistenze** — `DefensePanel.tsx`, 54/253.
    - *Scoperto*: alzare lo scudo, ripararlo, togliere l'armatura; aggiungere e togliere resistenze e immunità a mano; scelta di resistenza del background; rifiuto per monete insufficienti.
    - *Danno*: CA o resistenze sbagliate.
    - *Test*: DOM che alza lo scudo (anche rotto), ripara oltre il massimo e aggiunge e toglie una resistenza.
    - *Altrove*: PF dello scudo e barriera di Luce Solida nel percorso `inventario`.
16. **Risorse e fabbricazione** — `ResourcesPanel.tsx`, 27/67, e `CraftingPanel.tsx`, 50/200.
    - *Scoperto*: nel primo quasi tutti i gesti, cioè spendere, recuperare, aggiungere, azzerare al giorno o all'incontro. Nel secondo progetti, giorni di lavoro, formule e oggetti giornalieri tolti.
    - *Danno*: usi giornalieri sbagliati, progetto che non avanza.
    - *Test*: DOM su limiti (0 e massimo) e azzeramenti; progetto dall'inizio alla fine.
    - *Altrove*: il banco prova le risorse spese attraverso i livelli (contratto K5), non questi pulsanti.
17. **Cultore dell'Esoterismo del Bardo** — `utils/esotericPolymath.ts`, 122/158, e `EsotericPolymathModal.tsx`, 40/88.
    - *Scoperto*: aggiungere e togliere incantesimi dal libro, incantesimi manuali, preparazione giornaliera e le versioni intensificate che aggiunge al repertorio. È il file di regole meno provato in uso.
    - *Danno*: incantesimi del repertorio cancellati per sbaglio togliendoli dal libro.
    - *Test*: unitari su aggiungi, togli e prepara, con un incantesimo già conosciuto per altra via.
    - *Altrove*: il QA apre solo la finestra. 27 delle 122 righe sembrano morte (§3).
18. **Compagni, famigli ed eidolon** — `PetsPanel.tsx`, 51/219.
    - *Scoperto*: PF del compagno animale e del famiglio, aumenti dell'eidolon, creazione di famiglio ed eidolon, cancellazione, evocazioni.
    - *Danno*: PF o caratteristiche sbagliati; il compagno sbagliato cancellato.
    - *Test*: DOM con due compagni. Danno e cura sul secondo, aumento dell'eidolon messo e tolto oltre il limite, cancellazione.
    - *Altrove*: i calcoli sono provati e il banco toglie PF con le funzioni.
19. **Provocazione del Guardiano** — `utils/guardianTaunt.ts`, 53/86, e `GuardianModal.tsx`, 34/82.
    - *Scoperto*: aggiungere e togliere un bersaglio, scegliere il protetto, entrare e uscire da una posizione.
    - *Danno*: penalità o posizione che resta attiva.
    - *Test*: unitari con uno e tre bersagli, stesso bersaglio due volte, oggetto di partenza invariato.
    - *Altrove*: no. 17 delle 53 righe sembrano morte (§3): quelle in uso da provare sono 36. I due difetti di `addTaunt` descritti sotto sono corretti.
20. **Editor dei contenuti personalizzati** — `CustomPackModal.tsx` 108/146, `CustomPetEditor.tsx` 79/156, `CustomEffectEditor.tsx` 63/198, `CustomClassEditor.tsx` 61/106, `CustomItemModal.tsx` 59/119, `CustomMaterialEditor.tsx` 45/99, `CustomGearModal.tsx` 36/66: 451 righe scoperte.
    - *Scoperto*: quasi tutti i campi, la riapertura di una voce salvata e il suo salvataggio.
    - *Danno*: un campo che non si salva o cambia riaprendo: bonus sbagliati su tutti i PG che usano la voce.
    - *Test*: per ogni editor, compila tutti i campi, salva, riapri e confronta.
    - *Altrove*: le funzioni di pulizia dei dati sono provate. Esempi di QA creano pacchetti, a mano.
    - **Fatta**: [test-zone-4a.md](test-zone-4a.md), 81 prove in sette file, con le voci usate sulla scheda.

**Appena fuori dalle 20**, sempre codice in uso:

- `useCharacterMenuActions.ts` 43/65 e `characterExport.ts` 23/65: copia del blocco statistiche, link breve e QR. L'esportazione JSON è nel percorso `json`.
- `main.tsx` e `bootstrap.tsx` 24/24, `chunkRecoveryRuntime.ts` 10/19: avvio e recupero dopo un aggiornamento.
- `data/classFeatures.ts`, `extractSkillsFromClassFeature`, `parseSkillFromDescription` e `getClassFeatureSkills`: 46 righe, abilità date da ordine, mistero o linea di sangue scelti con una Dedizione.
- `FeatBrowser.tsx` 43/243: filtri «solo disponibili» e per abilità.
- `MainMenu.tsx` 90/139, due parti da distinguere dal resto: l'**ingresso in una sessione con il codice** (92-114: accesso, controllo del codice, errore mostrato), che nessun percorso del QA prova, e l'**importazione di un PG da JSON** (133-142 da file, 610 da testo incollato), che il percorso `json` prova da file. Il resto è aspetto e comandi semplici, danno basso. **Fatte** tutte e due: [test-zone-4b.md](test-zone-4b.md), prove in `MainMenu.ingresso.dom.test.tsx`.
- `GMCheatSheet.tsx` 116/283, `GMQuickLookup.tsx` 48/82: tanto scoperto, danno basso.
- `services/firebaseSync.ts` 12/200 e `cloudSyncEngine.ts` 6/79: il cuore della sincronizzazione è provato bene.

**Due difetti in `addTaunt`** (`guardianTaunt.ts`), trovati alla lettura e poi **corretti** (`6ddd55e4c`, `7351eaea9`). Le prove stanno in `guardianTaunt.test.ts` e in `CharacterSheetPage.provocazione.dom.test.tsx`.

- Cambiava l'elenco dentro il personaggio di partenza invece di copiarlo.
- Toglieva il bersaglio più vecchio prima di controllare se quello nuovo era già provocato. Con tre bersagli, provocare di nuovo il secondo o il terzo faceva cadere il primo.

## 3. Codice che sembra morto

Solo segnalato: niente è stato tolto. La ricerca è [morto.mjs](../../scripts/copertura/morto.mjs). Parte da `src/main.tsx`, segue import statici, dinamici e riesportazioni fino alla singola dichiarazione e incrocia il risultato con la copertura. È prudente: nel dubbio dà il codice per vivo. Non vede i nomi costruiti a stringa.

```bash
node scripts/copertura/morto.mjs <cartella>/copertura.json --tutte
```

**File che l'app non importa mai:**

| File | Righe del file | Chi lo importa |
|---|---|---|
| `components/desktop/KineticistJunctionBrowser.tsx` | 420 | nessuno |
| `components/desktop/ClassSpecializationBrowser.tsx` | 311 | nessuno |
| `components/desktop/KineticistImpulseBrowser.tsx` | 296 | nessuno |
| `components/desktop/MagicalItemsPanel.tsx` | 262 | nessuno |
| `data/classProgressionsBuilder.ts` | 121 | nessuno |
| `utils/lazyDataLoader.ts` | 106 | nessuno |
| `utils/kineticistJunctionSelection.ts` | 159 | `kineticistPlanChoices.ts`, solo un tipo |
| `icons/names.ts` | 451 | 16 file dell'app, solo i tipi (`IconName`). I valori li usano prove e script: **non va tolto** |
| `utils/bardSimpleFeats.ts` | 352 | solo prove e banco |
| `utils/studiousCapacity.ts`, `multifariousMuse.ts`, `versatileSignature.ts`, `trueHypercognition.ts` | 687 | `bardSimpleFeats.ts` e prove |
| `utils/enigmasKnowledge.ts`, `bardicLore.ts`, `rangerVindicator.ts` | 182 | solo prove o banco |

**Finestre importate ma mai mostrate:** `HeritageSpellModal.tsx` (235 righe), `ZodiacSignModal.tsx` (135), `BackgroundBoostModal.tsx` (123), `SkillOverlapBonusModal.tsx` (91). Le espone `lazyComponents.ts`, ma `git grep "<Nome"` non trova nessun componente che le disegni. Lo dicono già `NON_MONTATI` in `scripts/qa/lingua-layout-schermate.mjs` e `src/audit/testoItComponenti.ts`.

**Funzioni dentro file vivi:** 1.639 dichiarazioni che nessun punto dell'app usa. Di queste, **404 funzioni in 125 file, 1.240 righe, non le eseguono né l'app né suite, isolati e audit**. Le altre 1.235 sono costanti, oppure funzioni tenute in vita solo dai test.

**Nove delle 404 (17 righe) servono a qualcun altro**, e toglierle lo rompe. Lo script le segna con un asterisco e dice chi le importa:

- `getArchetypePsiCantrips` (`utils/psychicArchetype.ts`), `getTacticsByTier` (`utils/commanderTactics.ts`) e `removeHeritageFeat` (`utils/heritageFeatChoices.ts`): le chiama il **banco di certificazione**, che qui non è misurato;
- `hasInitialDeed`, `hasAdvancedDeed`, `hasGreaterDeed`, `hasSlingersPrecision`, `hasGunslingerExpertise`, `hasGunslingingLegend` (`utils/gunslingerWay.ts`): `gunslingerWay.featId.test.ts` ne controlla i nomi senza chiamarle.

Le altre 395 (1.223 righe) non risultano importate da prove, banco o script. Lo script vede solo gli import diretti, e due di queste vanno trattate a parte:

- `hasAdvancedWeaponProficiency` (`utils/fighterWeaponSpecialization.ts`) serve a un test in modo indiretto: la chiama `weaponQualifiesForSpecialization`, che `weaponSpecialization.dualClass.test.ts` importa. Toglierla da sola non compila;
- `removePsychicArchetype` (`utils/psychicArchetype.ts`) sembra **da collegare più che da togliere**: cambiando racket la Dedizione del Sensitivo se ne va ma `psychicArchetype` resta, e nessuno chiama la funzione che lo toglie. È un difetto già annotato in `src/certificazione/eccezioni.json` (`k1-sensitivo-mente-residua`).

I file con più righe:

| File | Righe | Funzioni |
|---|---|---|
| `utils/alchemistResearchField.ts` | 48 | 11: `getFieldBenefit`, `getFieldFormulas`, `getResearchFieldProgression`… |
| `data/classFeatures.ts` | 46 | `getFeatureType`, `getAllKineticistJunctionGrantedFeats` |
| `data/errataSystem.ts` | 46 | 10: l'API delle patch, già nota come non collegata (AGENTS.md) |
| `data/classSpecializationRules.ts` | 40 | 5: tutto il codice del file |
| `utils/featChoiceOptions.ts` | 40 | `getPendingFeatChoices`, `hasPendingFeatChoices` |
| `utils/clericDivineFont.ts` | 39 | 9: `canUseHealFont`, `isFontSpell`… |
| `utils/versatilePerformance.ts` | 39 | 7: `getPerformanceSubstitution`… |
| `utils/wizardSpellbook.ts` | 38 | 12: `initializeWizardSpellbook`, `getPreparableSpells`… |
| `utils/monkKiPool.ts` | 37 | 14: `spendKi`, `castQiSpell`… |
| `utils/damageBreakdown.ts` | 32 | `parseDamageFormula`, `calculateTotalDamageWithConditional`… |
| `utils/monkWeapons.ts` | 31 | 5: `isMonkWeapon` (quella viva è un'altra, in `monkStrikeAlterations.ts`)… |
| `utils/spellHeightening.ts` | 31 | `canCastAtLevel`, `getEffectiveCastLevel` |
| `utils/esotericPolymath.ts` | 27 | 5: `syncEsotericPolymathSpellbook`… |
| `utils/gunslingerArchetype.ts` | 26 | 11: `initializeGunslingerArchetype`… |
| `utils/thaumaturgeSimpleFeats.ts` | 25 | 4: `getDailyScrollCrafting`… |

L'elenco intero lo stampa lo script. Controllo su tutte le 395: ho cercato ogni nome come parola in prove, audit, banco e script, compresi i loro JSON e file di appoggio. Ne compaiono 19: 16 sono omonimi di funzioni di altri file; `applyFeatInnateSpellSelection` (`grantedFeatLevels.audit.test.ts`) e `hasElementalRunes` (`tipiDanno.known.ts`) stanno scritti a stringa in un elenco di audit, da aggiornare se si tolgono; `removePsychicArchetype` è citata nell'eccezione del banco detta sopra. Per i sei file senza importatori `git grep` non trova nessun import.

`data/translationChecker.ts` (66 righe, 0%) non è morto: lo carica l'avvio, solo in sviluppo.

## 4. Limiti

- Misura le righe **eseguite**, non se una prova ne controlla il risultato. Un test che monta un pannello senza leggerne i numeri lo colora di verde.
- Non dice niente sulle combinazioni, cioè talento con archetipo con livello. Su quelle lavora il banco.
- Banco e QA nel browser non sono contati (§1), e nemmeno i test con l'emulatore di Firestore.
- Le 20 zone sono un giudizio: ho letto il codice, non ho provato i difetti temuti.
- I tempi massimi delle prove sono alzati a 180 secondi, perché con i contatori tutto è più lento. 50 prove hanno superato il limite normale della loro configurazione (8 della suite, 42 degli audit): qui passano, e nella CI normale passano con i loro tempi.
- Due giri sullo stesso codice non danno numeri identici: fra il primo e il secondo cambiano 5 file su 1.390, una riga in meno e quattro rami (due in più, due in meno). La spiegazione più probabile, letta nel codice: con `isolate: false` alcuni rami dipendono da ciò che un altro test ha lasciato nello stesso processo (la raccolta già in memoria di `customPets.ts`, il `localStorage` presente o assente di `gmTrackerColumns.ts`), e la divisione dei file fra i processi cambia ogni volta. Per `GlobalDiceDisplay.tsx` (riga 357) la causa è un'altra: il ramo cambia solo in `k10`, un file di prova solo in un processo solo, e dipende dai tempi di avvio dei dadi 3D, cioè se a quel punto c'è già un tiro in attesa. Differenze di poche unità non significano niente.
- L'unione controlla che ogni parte abbia letto tutti i file e le istruzioni che dichiara, che l'elenco dei file sia quello del repo e che al massimo il 5% dei moduli strumentati sia senza contatori (in questo giro: 1 su 620 negli isolati, 0 altrove). **Non vede** contatori persi in parte, se nella stessa parte qualcosa risulta comunque eseguito: basta che i moduli siano registrati, anche con i contatori a zero. La revisione ha azzerato il 90% dei file di `suite-1` e l'unione è rimasta verde, con le righe all'87,7% invece del 90,0%. Un calo così fra due giri vicini va quindi guardato, anche se il giro è verde. Fra i due giri di oggi la revisione ha confrontato tutti i contatori e non ne manca nessuno.
- La memoria è al limite in `suite-4`: 384 MB liberi al minimo, 151 nel primo giro. Se la suite cresce, il prossimo giro può spegnersi. Il rimedio da provare è un processo in meno per macchina.

## 5. Durata, memoria e comando

Il giro dura 12 minuti (il primo 14 e mezzo). Le macchine hanno 4 processori e 16 GB.

| Parte | Durata | Memoria libera al minimo | Processo più grande |
|---|---|---|---|
| suite-1 | 378 s | 766 MB | 4.910 MB |
| suite-2 | 256 s | 2.469 MB | 5.407 MB |
| suite-3 | 334 s | 734 MB | 5.039 MB |
| suite-4 | 311 s | **384 MB** | 4.871 MB |
| audit-1 | 560 s | 6.965 MB | 4.877 MB |
| audit-2 | 354 s | 7.429 MB | 4.076 MB |
| audit-3 | 198 s | 6.437 MB | 4.110 MB |
| audit-4 | 523 s | 5.696 MB | 4.741 MB |
| isolati | 197 s | 971 MB | 5.339 MB |
| k9 | 138 s | 8.733 MB | 3.980 MB |
| k10 | 115 s | 8.594 MB | 3.838 MB |

Per rifarlo, da Git Bash, dopo un giro verde della CI normale sullo stesso codice:

```bash
GIRO=copertura RIFERIMENTO=<numero del run verde> ATTENDI=1 bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 lavoro
gh run download <run> -R Sacrifar/pathfinder-2e-app-ita-ci -n esito-copertura -D <cartella>
```

Finché il ramo non è unito serve anche `CI_BASE=claude/copertura-test` davanti. Dettagli in [COMANDI.md](../COMANDI.md#copertura-dei-test).

## File e comportamento

- `.github/workflows/copertura.yml`: giro a mano sui rami `copertura/**` (intero) e `copertura-prova/<parte>` (una parte sola). CI e banco non cambiano.
- `vitest.copertura.config.ts` e `scripts/copertura/`: misura, unione, confronto con la CI normale e ricerca del codice morto.
- `scripts/ci-pubblica.sh`: accetta `GIRO=copertura` e `RIFERIMENTO`.
- `docs/COMANDI.md`, `docs/lezioni/test-tipi-lint.md` e questo report.

## Comandi eseguiti (con risultato)

- Giri interi 51475819015 e, dopo le correzioni della revisione, 51483670835: verdi. Giri di prova su una parte sola: [51474383484](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51474383484) (`suite-2`) e [51482808927](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/51482808927) (`isolati`, con i controlli nuovi): verdi.
- `node --test scripts/copertura/confronto.test.mjs`: 12 su 12. `node --test scripts/ci-matrice/pubblicazione.test.mjs`: 3 su 3.
- Unione del primo giro rifatta con un secondo programma, scritto a parte, sugli 11 artefatti: 0 file diversi su 1.390, stessi totali.
- Nove guasti messi apposta sugli artefatti del primo giro. Cinque con l'unione di allora: parte mancante, copertura non scritta, copertura vuota, una prova in meno, una prova rossa. Quattro con l'unione corretta: contatori a zero in `suite-1`, 10 file su 1.278 in `suite-1`, rapporto corto già alla fonte, un file mancante dall'elenco completo. L'unione diventa rossa tutte e nove le volte, e resta verde sugli artefatti intatti.
- `test:guardie`, `tsc -b`, `check:delegato`: **non lanciati**. Il brief ammette sul PC solo gli script della misura, e nessun file di `src/` è cambiato.

## Checklist

Non applicabile: riguarda le modifiche a `src/`, e qui non ce ne sono.

## Test visti rossi prima del fix

Quattro, in `scripts/copertura/confronto.test.mjs`, contro il controllo com'era prima della revisione: contatori tutti a zero, meno file o istruzioni di quante la parte ne dichiara, rapporto corto già alla fonte, parte che non dichiara i conteggi.

## Non verificato

- Se il banco esegue davvero le righe che nelle 20 zone gli attribuisco: è letto nel codice, non misurato.
- Un giro con meno processi, per la memoria di `suite-4`.
- Il giro lanciato dal ramo di integrazione: finora solo da `claude/copertura-test`.

## Lezione nuova / Candidato strumento

- Lezione nuova: `test-tipi-lint.md` — copertura con `isolate: false`: il raccoglitore Istanbul di serie perde quasi tutto dal secondo file.
- Candidato strumento, fatto: i test con l'emulatore di Firestore (`tableDeck`, `gmSessionDelete`) non giravano in nessuna CI → ora li lancia il lavoro `emulatore` di `ci.yml` (zona 5).
