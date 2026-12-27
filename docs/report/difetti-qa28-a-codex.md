# QA 28, gruppo A

## Esito
Corretti i 18 punti sul branch `claude/codex-qa28-a`, senza commit. Registro B1101–B1121. Tre punti comprendevano due difetti ciascuno. Restano le misure visive elencate sotto.

## File e comportamento
1. B1101. Il selettore usava solo il conteggio per la regola dei due talenti. In `featAvailability` e `featOffers` anche le Dedizioni automatiche presenti nel piano aprono le offerte ordinarie e aggiuntive dal livello della concessione. Il conteggio resta invariato. Provati i nove archetipi selezionabili ai livelli 1–20 nei posti ordinari e gratuiti.

11. B1102. `getActionsByClass` trattava il percorso del file come prova di possesso. Ora distingue le azioni di base della classe. `featGrantedActions` legge i privilegi raggiunti e le scelte, compresa la seconda classe. Il Ladro riceve «You gain the … Debilitating Strike … free action» al 9° e Master Strike al 19° (Player Core, progressione della Canaglia). «Using the … Inspired Stratagem … reaction» richiede il talento di 8°. Il problema c'era anche per le scelte di causa, via, mente, studio, implemento, icona, eidolon, costrutto e per azioni concesse dai talenti. Mighty Rage del Remaster è passivo. Nudging Whisper è dell'eredità Palace Echoes Kitsune.

2. B1103. `druidGaps` risolve i talenti attivi del Druido col loader prima di cercare i sette promemoria. L'elenco analogo del Chierico confronta già entrambi gli identificatori.

3. B1104. `FEAT_DESCRIPTION_FIXES` corregge «the target takes @Damage[1d6[bleed]] damage» aggiungendo persistent. Player Core, Pristine Weapon, talento del 10°, critico su un bersaglio debole a ferro freddo o argento. Nessuna modifica ai dadi.

4. B1105–B1106. La ricerca di `EsotericPolymathModal` era un pannello interno privo di gestione della tastiera. Ora l'input prende il fuoco, Freccia giù raggiunge il primo risultato, Tab passa tra le voci e Invio o Spazio aggiungono. Il primo Esc chiude la ricerca e riporta il fuoco su Aggiungi, il secondo chiude il libro. `useEscapeToClose` riconosce l'overlay interno. Tra i selettori cercati non ho trovato un'altra ricerca con la stessa struttura. Sulla riga della pergamena ho portato la spaziatura verticale già presente da 8 a 10 px per lato, partendo dai 40 px misurati dal QA.

5. B1107. `customPackLoaded` risolve prima gli identificatori, poi i nomi EN e IT. `CustomPackModal` attende i nomi e mostra un avviso bilingue non bloccante in caso di refuso. `gameDataLoader` richiede il file dei talenti anche all'avvio EN se nel pacchetto salvato c'è un background con talento. `data/i18n/index` ne usa solo i nomi. `backgroundItemFeats` recupera la copia bonus salvata con il nome italiano. In `customEffects.test.ts` Robustezza dà 10 PF in più al 10° anche al secondo ricalcolo, come Toughness e l'ID Foundry.

6. B1108. `printLevels` ometteva le copie bonus prive di posto e di grantedBy. Ora riconosce la copia del background con `isBackgroundOwnEntry` nello stesso filtro delle altre righe. `customEffects.test.ts` conta una sola Robustezza e un solo Student of the Canon per Acolyte.

7. B1109. `SkillActionsModal` accettava solo nomi prefissati. Player Core p. 227, tabella delle abilità, ammette Ricordare Conoscenze senza addestramento per Arcano, Artigianato, Medicina, Natura, Occultismo, Religione, Sapienza e Società. Aggiunti Medicina e il suffisso Lore, conservati gli alias già supportati. Il nome libero resta un valore letterale anche con `$&` e graffe.

8. B1110. In `CustomPackModal` e nei cinque editor dedicati (stirpe, classe, compagni, materiali, incantesimi) l'errore scorreva fuori dalla vista. Il motivo che disabilita Salva, conflitto fra schede compreso, è ora un avviso nella stessa barra fissa.

9. B1111. In `CustomPetEditor` la classe `cpe-editor` avvolge solo i campi. Così la regola di `custom-pet-editor.css` con spaziatura laterale zero non raggiunge la barra. Vale quella comune di `custom-pack-modal.css` con 1 rem per lato.

10. B1112. Riprodotto il suffisso italiano «Attacco Furtivo (spell)» nel percorso di `applyArmedModifiers`. `rogueSneakAttack` traduceva solo la fonte del modificatore, ora traduce anche il nome usato dal titolo.

12. B1113. `DegreeOfSuccessText` riconosceva «.Successo Il» e perdeva «. Successo Il» dopo la pulizia del markup. Il riconoscimento del titolo ammette anche spazi orizzontali. In Mentire i due esiti hanno etichetta e due punti.

13. B1114. In `SpellRow` la condizione sulla musa nascondeva anche Lancia. Player Core p. 97, la musa aggiunge al repertorio un incantesimo, da lanciare con i normali slot. Enigma indica «Muse Spell … Sure Strike». Il test in `SpellsPanel.offerte.dom.test.tsx` esegue il lancio, verifica uno slot usato e l'assenza del tasto di rimozione.

14. B1115. `EquipmentBrowser` trasmetteva solo il modello. In Difesa, se ci sono più copie attive, si può scegliere per numero, nome e PF registrati. `DefensePanel` passa la chiave della copia all'equipaggiamento. La prova imbraccia la seconda copia con 15 PF anziché la prima con 10.

15. B1116–B1117. `WeaponsPanel` ricostruiva il nome senza rune. Ora usa `strikeDisplayName` in `strikeData` come la carta, comprese le rune oltre quelle intrinseche. `GlobalDiceDisplay` omette i suggerimenti di danno senza formula, preservando l'eventuale danno sul fallimento. Provati pugnale +1 poderoso e bomba senza danni.

16. B1118–B1119. `CharacterListPage` sceglie la nuova chiave singolare per una sola scheda. `HeritageBrowser` usa la classe esistente `badge-nocase` per conservare la grafia del tratto già tradotto («Sangue di Drago»). Traduzioni UI in `en.ts` e `it.ts`.

17. B1120. In `GMMonstersPage` la bozza aperta poteva essere senza nome mentre l'elenco aveva già ricevuto «Orco» da un'altra scheda. La conferma usa la voce aggiornata individuata per ID.

18. B1121. La Dedizione del Duellante Aldori propone Acrobazia o Atletica e il grado dipende dalla competenza precedente. `generalFeatEffects` valutava anche `@item.flags.system.rulesSelections.skill.rank` senza quella scelta. Ora calcola solo le formule delle statistiche che gestisce. Il grado resta a `featSkillEffects`. Provata la scelta ancora aperta e mantenute le verifiche sulle opzioni.

### Verifica incrociata delle azioni

Il controllo ha confrontato le cartelle delle azioni con le progressioni delle classi e i GrantItem, poi ha verificato i casi in cui il testo è la sola fonte. Per la Canaglia, Player Core pp. 168–169 e 173. Per Arma Incontaminata, Player Core p. 133. Per il Taumaturgo resta il controllo dell'implemento posseduto, come in `getSwingTheCenserInfo`. Il beneficio iniziale è collegato all'Incensiere anche se il file isolato riporta livello 7. La prova della seconda classe al 5° resta invariata.

| Fonte | Concessione che determina la presenza in Azioni | Prova |
|---|---|---|
| Demolition Charge | «Fire in the Hole», reazione della carica | printActions |
| Primal Howl | «It gains the … Primal Howl … advanced maneuver» | printActions |
| Patron's Claim | «Your familiar gains the … Patron's Claim … activity» | printActions |
| Patron's Presence | «Your familiar gains the … Patron's Presence … activity» | printActions |
| Spirit Familiar (Witch) | «Your familiar gains the … Shed Spirit … activity» | printActions, secondClassPanels |
| Stitched Familiar | «Stitching Strike», attacco del famiglio | printActions |
| Palace Echoes Kitsune | «You gain the … Nudging Whisper … action» | secondClassPanels |
| Puppeteer | «You gain the … Consume Thrall … action» | printActions |
| Swarm Form | «When condensed … Haunting Visage», «While dispersed … Swarming Assault» | printActions |
| Sudden Shift | «your eidolon gains the … Redistribute … reaction» al 7° | printActions |
| Sickening Form | «your eidolon gains the … Sickening Assault … action» al 17° | printActions |
| Safe Elements | «you gain the … Pacifying Infusion … action» | printActions |
| Extract Element | «You gain the … Extract Element … action», Rage of Elements p. 17, dal 3° | printActions |
| Double Spellstrike | «You gain the … Double Spellstrike … activity», Impossible Magic p. 16, dal 19° | printActions |

Due esempi della vecchia matrice `secondClassPanels.dom.test.tsx` davano Nudging Whisper a ogni Oracolo e Shed Spirit a ogni Strega del 5°. Entrambi sono risultati rossi al primo giro. Ora verificano assenza e presenza a parità di classe primaria e secondaria, fornendo rispettivamente l'eredità e il talento di 8° indicati nelle descrizioni. La terza regressione rilevata in quel giro era l'Incensiere. Ho corretto il lettore.

Altri lettori controllati: `getSlotFeats`, prerequisiti e tracciamento delle Dedizioni, promemoria del Chierico, `getCharacterActions` e `getPrintActions`, `isBackgroundOwnEntry`, `getFeatsByLevel`, caricamento dei pacchetti, gestione del fuoco nelle finestre, `applyArmedModifiers`, carte e stampa dei Colpi, tiri persistenti, lettore dei gradi e calcolo delle statistiche generali. Percorsi aggiunti a `MAPPA-APP.md`.

## Test visti rossi prima del fix
- `printActions.test.ts` › azioni e stampa della Canaglia, più 15 casi di altre classi. `druidGaps.test.ts` › tutti i promemoria e Pristine Weapon. Tutti rossi prima della modifica. Ora verdi anche le concessioni e i cicli di importazione (103 prove).
- `classArchetypeDedication.test.ts` › offre i talenti di ogni Dedizione automatica (prima mancava Twin Takedown al 4°).
- `qa28Modals.dom.test.tsx` › libro, tastiera e fuoco, avviso per talento ignoto, Ricordare Conoscenze in entrambe le lingue, Mentire, titolo del danno di Combustione, seconda copia dello scudo e classe del tratto. Per l'altezza della pergamena, il conflitto da evento storage e la barra dei compagni ho anche ripristinato temporaneamente la struttura precedente e osservato i fallimenti. Sono prove del DOM. Non misurano il rettangolo nel browser.
- `customEffects.test.ts` › Robustezza e Accolito. Per isolare i 10 PF del talento il confronto usa lo stesso background senza talento. `gameDataTranslationsStart.test.ts` › avvio EN con archivio salvato. Il caso con archivio corrotto protegge l'avvio.
- `SpellsPanel.offerte.dom.test.tsx` › Colpo Sicuro della musa. `WeaponsPanel.zerkDamageTick.dom.test.tsx` › nome con rune. `GlobalDiceDisplay.triplo.dom.test.tsx` › bomba senza danni.
- `CharacterListPage.deleteName.dom.test.tsx` › singolare. `GMMonstersPage.bestiario.dom.test.tsx` › conferma con bozza aperta. `featPlanChoices.aldoriRanks.test.ts` › scelta ancora aperta, in origine la traccia dell'avviso risaliva a `computeGeneralFeatStats`.
- Le verifiche positive aggiuntive per le altre classi sono nate nella revisione del filtro. Il Burattinaio e le tre fasi dello Sciame sono risultati rossi in revisione. Per le altre voci già verdi sono prove di conservazione.

## Comandi eseguiti
Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --testTimeout=30000 --hookTimeout=60000`. Un gruppo alla volta. I conteggi dei giri si sovrappongono.

- Dedizioni, disponibilità e offerte, 122 prove iniziali superate. Il giro finale comprende anche identificatori Foundry, seconda classe spenta e posti abilità.
- Modali, editor, pagine GM ed elenco, lanci e statistiche, 161 prove su 11 file. Dadi, armi, difese e finestre, 549 prove su 62 file.
- Lettori e componenti collegati, 179 file verdi su 180. Un solo file rosso, `printActions`, per Extract Element offerto già al 1° e Double Spellstrike assente al 19°. Corretto l'elenco dei privilegi e ripetuti i test interessati, 461 prove verdi su 30 file, compresi i 56 casi di `printActions`, i 100 di `classArchetypeDedication`, `importCycles` e la seconda classe.
- `qaFixtures.test.ts` ha superato 3479 prove, con 32 saltate dal file stesso. `git diff --check` pulito.
- Avvio con modulo nuovo, solo `data/i18n/index.test.ts`, `gameDataModuleScan.test.ts` e `gameDataStore.loader.test.ts`, 6 prove verdi. Ultimo giro su loader, pacchetti, promemoria, stampa e ricalcolo, 127 prove verdi in 11 file.
- TypeScript tramite API del compilatore, con il tsconfig del progetto e diagnostica sintattica e semantica limitata ai 48 file TS/TSX modificati, zero errori. ESLint sugli stessi file, zero errori e sette avvisi su righe preesistenti (tre di Fast Refresh in GlobalDiceDisplay, un parametro inutilizzato in errataSystem e tre any in pf2e-loader).
- Controlli statici di `check-delegato-lib` per residui, aspetto e sezioni di consegna superati. Nessun file CSS, dato Foundry o file di certificazione nel diff.
- test:guardie: selezione delle guardie sui testi, parità, import e avvio, 443 prove verdi su 37 file in 134 s. Lo script completo con audit non è stato eseguito. Ho eseguito separatamente i controlli pertinenti di `check:delegato` perché lo script imposta tre fork e non disabilita la cache.

## Da ricontrollare nel browser
Q16-druido-forme-ordini-L12 → al 10° Arma Verdeggiante, al 12° Arma Incontaminata → Druido → Talenti, verificare Arma Incontaminata prima della ricarica. Nel dettaglio EN «1d6 persistent bleed damage».

QLV-18-ladro-magical-trickster-L3 al 4° → Azioni e Stampa, assenti Colpo Debilitante, Colpo Magistrale e Stratagemma Ispirato.
A 1440 e 375, Q19b-investigatore-L9 → posto di classe del 4° → Tutti → cercare Lancio Esoterico di Incantesimi. Deve comparire.

Su entrambe le larghezze (1440 e 375 px), in IT e EN, ripetere anche questi percorsi.

- Bardo → Libro → Aggiungi. Misurare la riga della pergamena (almeno 44 px), controllare fuoco, Freccia giù, Tab, Invio, Spazio e due Esc. Nel repertorio lanciare l'incantesimo della musa e controllare il contatore.
- Pacchetto → editor di talenti, background, incantesimi, stirpi, classi, materiali e compagni. Con la stessa voce aperta in due schede, salvare la seconda. Nella prima il motivo del blocco deve restare leggibile accanto a Salva senza scorrere. Nei compagni controllare il margine destro con il modulo valido.
- Background → Robustezza, refuso e Accolito. Controllare avviso, PF e una sola riga attiva in stampa, anche dopo la riapertura in inglese.
- Abilità → Medicina e Sapienza (A $& {B}). Aprire Ricordare Conoscenze e controllare il nome. In Inganno → Mentire leggere i due esiti.
- Ladro → danni di Combustione con il modificatore di Attacco Furtivo, controllare il suffisso in italiano.
- Difesa → Equipaggia scudo, scegliere la seconda copia con PF diversi. Armi → Colpo con rune e bomba senza danni, confrontare carta, titolo e suggerimenti.
- Elenco con una sola scheda, poi lignaggio Sangue di Drago. Verificare singolare e minuscole.
- Bestiario del GM con bozza aperta in due schede, aggiornare il nome nell'altra e controllare la conferma prima di annullare.
- Piano → Dedizione del Duellante Aldori, lasciare aperta la scelta e verificare la console.

## Checklist

1. **Test rosso prima del fix**. Sì per le riproduzioni, con le eccezioni e le controprove indicate sopra.
2. **Stringhe in entrambe le lingue**. Sì, chiavi allineate e casi DOM IT ed EN.
3. **Nomi inglesi nell'interfaccia italiana**. Sì, verificati il suffisso e il tratto segnalati.
4. **Slug e ID**. Sì per i rilevatori di talenti interessati, comprese le voci con apostrofo.
5. **Livello**. Sì, piano 1–20 e saliscendi della Canaglia.
6. **Righe inerti nel pannello situazionale**. Non applicabile, nessuna aggiunta.
7. **Dati calcolati nell'inventario**. Sì, il titolo delle rune è calcolato in lettura.
8. **Desktop e mobile**. Parziale, componenti comuni e prove DOM. Restano le misure alle due larghezze.
9. **Doppia applicazione**. Sì, ricalcolo ripetuto e conteggio in stampa, azioni presenti una volta.
10. **Corrispondenza del report**. Sì, verificati diff e nomi dei test.
11. **Regola dal manuale**. Sì per le regole discusse, citazioni brevi e rimandi sopra. Il sanguinamento è una correzione del testo.
12. **Giro di critica**. Sì, riapertura EN, seconda classe, privilegi avanzati e forme dello Sciame.
13. **Estensioni**. Sì, tabella delle concessioni testuali e verifica delle progressioni.
14. **Test di tutta l'area**. Parziale, file e lettori pertinenti. Suite completa riservata alla CI.
15. **Lettori dello stesso dato**. Sì per i percorsi indicati nella verifica incrociata.
16. **Collisioni e doppioni**. Sì, copie dello scudo, ricalcolo, cambio in altra scheda e singola riga di stampa.

## Non verificato

Nessun browser, misura grafica o prova sul sito pubblicato. Nessun CSS toccato. Nessun giro del banco, build, audit, suite completa o tsc -b. La verifica delle altre classi copre il catalogo delle azioni di classe, le progressioni e una selezione di scelte positive e negative. Non costituisce una certificazione di ogni combinazione di talenti, archetipi e varianti.

## Decisioni richieste

Nessuna. Il brief esclude modifiche al banco e operazioni di pubblicazione.
