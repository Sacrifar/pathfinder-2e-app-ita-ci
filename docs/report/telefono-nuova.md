# Scheda da telefono per il tavolo

## Proposta prima del prototipo

Base fb791c402. Conteggi da lettura del codice, partendo da Attacco aperto, senza finestre. Conto un tocco per selezione, escludo lo scorrimento e la conferma nella finestra. Con un’altra sezione già aperta si risparmia il relativo tocco. Al primo accesso si parte da Creazione e poi si ricorda la sezione per personaggio (`MobileCharacterSheet.tsx:103-113,175-185`).

| Operazione | Oggi | Proposta |
|---|---|---|
| Leggere PF e CA, aprire gestione PF | 1 per leggere, 2 per aprire Difesa → barra (`MobileCharacterSheet.tsx:429-436`) | 0 e 1 da tutte le viste |
| Tirare Tempra, Riflessi o Volontà | 2, passando da Difesa, con dettaglio del calcolo fra i pulsanti (437-446) | 1 |
| Tirare Percezione | 1, oppure 2 da Difesa (476). La riga in CombatColumn viene nascosta da `mobile-character-sheet.css:509` | 1 |
| Colpo o danni | 1 per aprire i dadi, 1 per la scelta nella finestra (`WeaponsPanel.tsx:197-232,813-835`). Prima delle armi si passa per iniziativa, CD e punti eroe (`DesktopCharacterLayout.tsx:494-508`) | Stessi tocchi, armi per prime all’apertura |
| Azione, inizio o fine turno | 2 per leggere un’azione, 2 per un comando di turno. I due gruppi sono in sezioni diverse (`DesktopCharacterLayout.tsx:476-478,528-534`) | 2, insieme in Azioni |
| Leggere slot e aprire incantesimo | 1 e 2 per la fonte già selezionata, più eventuale scelta della fonte. Il ripristino precede il libro (`MobileCharacterSheet.tsx:478`, `SpellsPanel.tsx:798-815`) | 1 e 2, recupero separato dal lancio |
| Condizioni ed effetti | 1 per Difesa, 2 per aggiungere. Le voci attive arrivano dopo statistiche, bonus e riposo (447-454) | 1 per Stato, 2 per aggiungere |
| Abilità, inventario, talenti, note | 1 per sezione, poi 1 per tiro, voce o editor (456-485,497). Spesso occorre cercare la linguetta | 2 per sezione tramite Altro, poi la voce |

La barra in alto ha da 9 a 12 destinazioni (`MobileCharacterSheet.tsx:58,111,190,511-524`). Ne entrano circa tre e mezzo a 375 px secondo il commento del componente. Per arrivare ad Azioni o Profilo si trascina, si sfoglia o si toccano anche le frecce. Il titolo lungo si tronca (`mobile-character-sheet.css:35-44`). Propongo di tenere fermi i numeri a cui si reagisce durante il turno altrui e lasciare al pollice cinque mete sempre visibili. Senza magia si liberano spazio e una scelta. Niente gesto laterale richiesto.

```
Menu    Nome e livello                  Dadi
PF attuali / massimi (+temporanei)   CA   Velocità
Tempra      Riflessi      Volontà      Percezione
-------------------------------------------------
          Un solo pannello scorrevole
-------------------------------------------------
Colpi      Azioni      Magia      Stato      Altro
```

- Colpi apre le armi e gli eventuali impulsi. Azioni riunisce i comandi di turno e le azioni del personaggio. Magia conserva fonti, ranghi, slot e lancio del pannello esistente.
- Stato raccoglie condizioni, effetti, modificatori e difesa. Altro è un indice per le consultazioni meno frequenti, classe, livello e riposo. Si torna a Colpi da qualsiasi profondità in un tocco.
- Riutilizzo i pannelli passati dal controller, la finestra PF, le funzioni dei tiri e i gestori esistenti. Mantengo l’host perché modali e browser condivisi si adattano già al telefono (`mobile-character-sheet.css:368-433`, `mobile-item-browsers.css:121-211`). La barra lascia spazio agli avvisi con le variabili di `bottom-notices.css:9-41`.
- Limiti scelti per la prova di gioco. Nessuna nuova gestione delle regole o del turno. Le sezioni secondarie possono usare elenchi semplici e pannelli condivisi. Restano alla scheda attuale la creazione guidata completa, il riordino manuale e le personalizzazioni avanzate. Il confronto deve restare reversibile senza toccare il salvataggio del PG.

## Esito

Sul ramo `claude/telefono-nuova` sono presenti il prototipo `64e4e0c5e` e le rifiniture `18f5932c4`. «Predefinita» e «Correttivo 1» sono nel worktree. Sotto 768 px si apre la nuova, salvo scelta della classica. Al computer il menu non mostra la scelta e il parametro non cambia la preferenza. Test, misure e checklist delle tappe precedenti documentano le rispettive versioni.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/components/desktop/DesktopCharacterLayout.tsx` | Nel ramo mobile sceglie il componente e passa i gestori esistenti. Nella nuova i comandi di turno sono nelle Azioni e la colonna delle abilità in Abilità. ActiveConditions riceve `buffs: []`, i bonus passano dalle carte mobili. |
| `src/components/desktop/MainMenu.tsx` | Gruppo «Interfaccia telefono» con due pulsanti e stato premuto, solo su telefono. |
| `src/components/mobile-nuova/usePhoneInterface.ts` | Preferenza del dispositivo `pf2e-mobile-ui`. Valore assente o non valido → nuova. `attuale` mantiene la classica. `tel=nuova` e `tel=attuale` impostano la scelta e vengono tolti dall’URL con sostituzione nella cronologia, mantenendo gli altri parametri e il frammento. Questo evita di annullare una scelta successiva al ricaricamento. Se la scrittura fallisce, la scelta vale nella vista aperta. |
| `src/components/mobile-nuova/PhoneSheet.tsx` | Navigazione con pulsanti in un `nav` e `aria-current`, pannello centrale con caricamento ed errore locali. Altro raccoglie Creazione e livelli, Abilità (CombatColumn, anche punti eroe e CD), Iniziativa, Equipaggiamento, Talenti, Profilo con note, Riposo, classe, livello, lingua e, quando pertinenti, Forma e Compagni. |
| `src/components/mobile-nuova/PhoneVitals.tsx` | PF con temporanei e finestra condivisa, CA con spunte, velocità a terra, tiri con i modificatori armati e i gradi di successo della scheda. |
| `src/components/mobile-nuova/phone-sheet.css` | Aspetto della variante e della scelta nel menu, sotto 768 px. |
| `src/i18n/en.ts`, `src/i18n/it.ts` | Menu, destinazioni, suggerimenti, iniziativa manuale e condizioni del bonus ai TS. |
| `src/components/mobile-nuova/PhoneSheet.dom.test.tsx` | Prove di integrazione in italiano e inglese sul controller e sui pannelli veri, con utente scollegato simulato. |
| `src/audit/testoItScenari.ts` | Il campione apre la nuova senza parametro e verifica le pagine raggiunte, incluse Stato e Altro. Nessuna eccezione aggiunta. |

Altri lettori controllati: `CharacterSheetPage` per la soglia e il cambio del PG, `MobileCharacterSheet` e `SurvivalHeader` per PF, CA e salvezze, `CombatColumn` per Percezione e abilità, `ActiveConditions` per gli effetti e i bonus, `WeaponsPanel` e `SpellsPanel` per i tiri e gli slot. Chiave nuova separata da `pf2e-mobile-sheet-tabs`. Nessun nuovo lettore di regole Foundry.

## Copertura e limiti

Il giocatore può usare i Colpi, i danni e gli impulsi disponibili, le azioni e le tattiche, lanciare incantesimi con le fonti e gli slot del pannello comune, cambiare PF, condizioni, effetti e spunte, riposare e cambiare livello. Per raggiungere la libreria degli effetti usare Stato → Aggiungi bonus personalizzato → Effetti. Il turno usa i comandi già previsti fuori dal conteggio automatico della sessione.

Senza pagina ricordata la nuova apre Creazione per un PG vuoto e Colpi negli altri casi. Include piano, PF massimi di base, pausa dei bonus personalizzati, riordino dell’inventario, taglia, sensi e ripristino dei soli slot in Magia. Il riposo completo si raggiunge da Altro. Si cambia sezione con pulsanti.

## Test visti rossi prima del fix

Prima del prototipo `PhoneSheet.dom.test.tsx` ha dato cinque rossi su sei. Mancavano la scelta nel menu, il riconoscimento di entrambi i parametri, i valori della nuova testata e la finestra PF dalla nuova vista. Il controllo desktop era verde fin dall’inizio. Dopo aver collegato i pannelli ho esteso le verifiche di danni, condizione, menu desktop e Colpo e aggiunto il giro delle sezioni secondarie e la prova con il Druido. Queste estensioni sono state viste direttamente verdi.

## Misure CSS

Letto docs/CSS-MAPPA.md, inclusa la lista «Prima di toccare un CSS». Regole in `src/components/mobile-nuova/phone-sheet.css` importato da PhoneSheet, perché la prova deve poter convivere con entrambi i layout esistenti. Dock in una riga di 64 px più area sicura, collegato a `--bottom-bar-h`. Il contenitore centrale mantiene `.mobile-sheet-content` per lo spazio degli avvisi. Sono scelte di progetto, da misurare nel browser del coordinatore.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Menu `.phone-ui-choice` | assente | assente previsto | assente | non misurato: nessun browser |
| `.phone-header`, `.phone-vitals`, `.phone-checks` | assenti | assenti previsti | assenti | non misurato: nessun browser |
| `.phone-sheet > .mobile-sheet-content` e pannelli | assenti | assenti previsti | assenti | non misurato: nessun browser |
| `.phone-dock` e avvisi | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser

Partire da una copia pulita di `scripts/qa/fixtures/Q22-stregone-bastone-del-fuoco-L5.json`, in italiano, fuori sessione. Ripartire dai valori iniziali per i casi che modificano la scheda. Usare 375×812 e replicare a 360 e 390 px, poi verificare a 768 e 1440 px che resti la scheda desktop. A 375 e 1440 confrontare anche con la base fb791c402 usando il kit del coordinatore. Per la scheda attuale a menu chiuso usare `scripts/qa/confronta-html.mjs`.

| Vista | Passi dalla scheda aperta | Atteso |
|---|---|---|
| Scelta | Senza preferenza aprire Menu → Interfaccia telefono → Classica, ricaricare. Poi Menu → Nuova e ricaricare | Prima Colpi con cinque pulsanti in basso, poi la barra orizzontale classica, infine Colpi. Menu chiuso dopo ciascuna scelta. |
| Link | Aggiungere `?tel=nuova` all’URL della scheda e poi provare `?tel=attuale` | La scelta corrisponde al parametro anche dopo ricarica. Il parametro consumato scompare. A 768 e 1440 px aprire il menu, verificare che manchi «Interfaccia telefono» e che il parametro non cambi la preferenza. |
| Testata | Entrare con `?tel=nuova`. Toccare PF, poi −5 e chiudere. Aprire Magia | «Gestisci punti ferita», 48/48 → 43/48 anche in Magia. CA 20. |
| Salvezze e Percezione | Toccare in sequenza Tempra, Riflessi, Volontà e Percezione chiudendo i dadi dopo ciascun tiro | +11, +10, +11, +9. Ogni tocco apre il tiro corrispondente. Il d20 accanto al nome apre invece la scelta libera d4–d20. |
| Colpi | Colpi → dado accanto a Pugno → tiro dei danni | Attacco +10, danno 1d4. Anche il pulsante di attacco del bastone deve rimanere raggiungibile. |
| Azioni | Azioni → prima riga della lista → chiudere il dettaglio → Fine incontro → Annulla | Titolo uguale all’azione selezionata. Un solo gruppo con «Inizio turno», «Fine turno», «Fine incontro». Annulla ripristina i tre pulsanti. |
| Magia | Magia → prima fonte di classe, scorrere fino ai ranghi 1, 2 e 3 | Slot 4/4, 4/4, 3/3. Le fonti vanno a capo e il pulsante di Riposo è in Altro. |
| Stato | Stato → Aggiungi condizione → Spaventato → valore 1 → Aggiungi condizione. Rimuoverlo con la × | Una riga «Spaventato», CA 20 → 19 → 20. La testata resta leggibile sopra la lista. |
| Effetti | Stato → Aggiungi bonus personalizzato → Effetti | Finestra «Aggiungi bonus», scheda Effetti selezionabile, nessuna barra davanti al fondo della finestra. |
| Abilità | Altro → Abilità → dado di Atletica, chiudere → nome Atletica | Dadi e poi azioni dell’abilità. La Percezione resta una sola volta nella testata. |
| Iniziativa | Altro → Iniziativa → Inserisci iniziativa (dado fisico) | Campo del d20 disponibile. Tornare con la freccia verso Altro. |
| Equipaggiamento | Altro → Equipaggiamento → + Aggiungi equip. | Browser oggetti con elenco e dettagli scorrevoli. Chiudendo si torna all’inventario. |
| Talenti | Altro → Talenti → toccare il talento della fixture | Dettaglio con «Modifica». Chiudere e tornare direttamente a Colpi. |
| Profilo e note | Altro → Profilo · Note → scorrere all’editor e scrivere «Prova», tornare a Colpi e riaprire | Il testo rimane. Con tastiera aperta si deve poter raggiungere l’ultima riga. |
| Riposo e livello | Altro → Riposo → chiudere → + accanto a Livello → − | «Riposo e recupero», Livello 5 → 6 → 5. L’avviso temporaneo non copre la barra. «Privilegi e scelte di classe» apre lo Stregone. |
| Forma e Compagni | Aprire `O3S1-druido-forma-L12.json` in prova. Altro → Forma, poi Altro → Compagni | «Forma da battaglia» e «Famigli & Compagni» nei rispettivi pannelli. |
| Lingua | Q22, Altro → Cambia lingua | Strikes, Actions, Magic, Status, More. More → cambio lingua per ripristinare l’italiano. |
| Ingombri | Percorrere le viste sopra, controllare larghezza pagina, nomi e rettangoli di tocco. Nel giro «avvisi» del kit QA ripetere su Magia e Stato, aprire anche PF | Nessuno scorrimento orizzontale della pagina, testi interi, bersagli almeno 44×44 px. Avvisi persistenti sopra la barra, ultima riga e fondo delle finestre raggiungibili. |

## Checklist

1. **Test rosso prima del fix** — Sì per i cinque casi iniziali, eccezioni sopra.
2. **Stringhe in entrambe le lingue** — Sì, sei coppie nuove. Test DOM in italiano.
3. **Nomi inglesi in italiano** — Riutilizzati nomi e unità dei pannelli, localizzazione delle fonti e `formatDistance`.
4. **Slug e ID** — Non applicabile, nessun rilevatore nuovo.
5. **Livello** — Stesso `changeLevel`. I test dei comandi esistenti passano, i nuovi ± sono nel QA.
6. **Pannello situazionale** — Nessuna nuova voce.
7. **Dati calcolati in inventario** — Non applicabile, nessun salvataggio nuovo del PG.
8. **Desktop e mobile** — Interruttore limitato al telefono, verifica DOM desktop e percorsi QA sopra.
9. **Doppia applicazione** — Una sola lista di condizioni e bonus, un solo gruppo di comandi di turno. Nessun modificatore nuovo.
10. **Corrispondenza report/codice** — Verificati file e comportamenti con diff e prove.
11. **Regola dal manuale** — Non applicabile, questo intervento riguarda la presentazione.
12. **Advisor** — Non disponibile.
13. **Estensione ad altri oggetti** — Non applicabile.
14. **Test dell’area** — Eseguiti i test della cartella mobile, del controller e i controlli correlati elencati sotto.
15. **Lettori** — Vedi «File e comportamento». Nessuna variazione al percorso dei dati di gioco.
16. **Collisioni e doppioni** — Preferenza separata, un solo componente della scheda montato, chiavi delle destinazioni univoche.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Decisioni richieste

Nessuna per provare il prototipo. Il confronto d’uso è lasciato al tavolo.

## Comandi eseguiti

- `npm.cmd test -- --run src/components/mobile-nuova/PhoneSheet.dom.test.tsx --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` prima del codice, 5 rossi attesi. Dopo il collegamento 6/6 verdi.
- `node node_modules/vitest/vitest.mjs run --silent` con gli stessi limiti e i percorsi `src/components/mobile-nuova/PhoneSheet.dom.test.tsx`, `src/components/mobile/`, `src/components/desktop/DesktopCharacterLayout`, `src/styles/{mobileSheetTrack.css,mobileCarryPositionFocus.css,hpDialog.css,soglieMedia}.test.ts`, `src/utils/{mobileSheetUpdates,mobileBuffCards,qaFixtures}.test.ts`, `src/components/common/ActionNotice.dom.test.tsx`, `src/components/desktop/SpellSlotIcons.test.tsx`. Verdi 20 file, 3.694 prove passate, 32 escluse da qaFixtures, 77,19 s.
- `npm.cmd run test:guardie`, primo giro rosso in 550 s. Un solo errore in `featSlugConstants.audit.test.ts`, che considerava i 14 valori di navigazione di `extras` come identificatori di talenti per via di `getFeatById` nel filtro. Separata la verifica dei compagni dalla scelta delle destinazioni. Nessuna modifica alla guardia o agli elenchi di eccezioni.
- Ripetuto il file DOM dopo la correzione con la prova aggiuntiva sulle voci condizionali del Druido. Otto su otto verdi in 31,53 s.

- test:guardie: verde al secondo giro, 668 s. Con `npm.cmd run test:guardie` superati 96 file principali, 14 del gruppo di controlli sulle regole e i testi, 3 isolati. Totale 6.257 prove passate, 35 escluse. Verde anche il campione italiano con la nuova schermata.
- `npx.cmd eslint` sui nove file TS/TSX toccati, uscita 0. Un avviso `react-refresh/only-export-components` in `DesktopCharacterLayout.tsx:121` sulla funzione `characterHasImpulses` già esportata nella base.
- `npx.cmd tsc --noEmit -p tsconfig.json` e `git diff --check` con uscita 0.

## Non verificato

QA visivo, misure reali dei bersagli, scorrimento, tastiera, aree sicure, sovrapposizioni degli avvisi, sessione GM collegata e confronto HTML prima/dopo restano al coordinatore. La compatibilità della vista attuale è verificata dai test e dalla conservazione del ramo di rendering, senza confronto HTML a schermo. Nessun server avviato. Come da brief, niente suite completa, build, audit autonomi o `tsc -b`. Non eseguito `check:delegato` perché il suo comando per i test vicini imposta `maxForks=3`, oltre il limite di due del brief. Eseguiti a parte test mirati, fixture, guardie, lint e tipi.

## Note operative

- Candidato hook: in PowerShell `npm.ps1` bloccato dalla firma → suggerire `npm.cmd` e `npx.cmd`. Lettura CIM negata e richiesta di autorizzazione non riuscita → usate letture ripetute di `Get-Process` come da `docs/lezioni/shell-comandi.md`.
- Candidato strumento: la scansione delle costanti prendeva per talenti le coppie sezione/icona di Altro → limitare la ricerca al corpo dell’iteratore e verificare se l’ID passato alla funzione deriva davvero dalla raccolta.

ESITO: proposta scritta sì, prototipo dietro interruttore sì, interfaccia attuale invariata sì, guardie verdi sì

## Rifinitura 1

Base `64e4e0c5e`, branch `claude/telefono-nuova`. Questa sezione aggiorna i limiti e i percorsi del prototipo.

### File e comportamento

I percorsi dei componenti sono relativi a `src/components/`. L’aggancio resta nel ramo mobile di `desktop/DesktopCharacterLayout.tsx:446-545`. Le due nuove coppie di stringhe sono in `src/i18n/{en,it}.ts:175-176`. Mappa dei lettori aggiornata in `docs/MAPPA-APP.md` §2.6 e §2.12.

1. **Doppione preesistente, sì per l’intestazione.** La prova su Attuale trova due volte «Modificatori opzionali per un tiro» in Difesa. In Q22 la fonte è la stessa, i bersagli sono diversi. `src/utils/sorcererBloodMagic.ts:31-34,55-63` produce due ID separati per CA e salvezze. Il primo blocco di Attuale viene da OptionalModifierTicks, il secondo da SituationalEffectsPanel. ActiveConditions non genera nessuno dei due. Nella variante nuova `desktop/SituationalEffectsPanel.tsx:41-55,118-124,417-448` unisce le liste per ID e presenta fonte e condizione una volta sola. I due bersagli restano distinti. Il Correttivo 1 li rende alternativi anche nella classica e sul desktop.
2. **Stato.** `mobile-nuova/PhoneSheet.tsx:49-66,138` mostra per prime condizioni ed effetti, carte dei bonus e pulsanti di aggiunta. Seguono le eventuali note sulle salvezze richiudibili, Effetti situazionali e infine Difesa (`desktop/DesktopCharacterLayout.tsx:449-461,499-504`). Ho lasciato la spunta «Tutti i tiri salvezza» in Stato. Da lì il giocatore può toccare subito il tiro nella testata fissa. Con la sola CA selezionata, CA 21 e Tempra 1d20+11. Passando alle salvezze la CA torna a 20 e Riflessi sale da 1d20+10 a 1d20+11.
3. **Azioni.** `desktop/ActionsPanel.tsx:35-54,115-122,227`, attivato dal controller alla riga 545. Filtri nella testata apre e richiude ricerca, costi e categorie, contando i criteri rimasti attivi. Ho usato un pulsante con `aria-expanded` e stato React perché il checkbox di BrowserFiltersToggle nasconde via CSS i fratelli successivi nelle finestre dei browser. Qui la lista deve restare sempre visibile.
4. **Colpi.** `desktop/WeaponsPanel.tsx:93-104,458-461,635-678`, controller alla riga 518. Modifica / Fine governa le frecce, le opzioni, Riponi ed Elimina. Presa 1H/2H e dadi restano disponibili. Uscendo dalla sezione si chiude la modifica.
5. **Autonomia.** Altro → Creazione e livelli usa lo stesso piano, campo livello, caratteristiche, scelte e dettagli di Attuale (`mobile/MobileCharacterSheet.tsx:89-230,253-255`, `mobile-nuova/PhoneSheet.tsx:135,174`). Colpi rimane nel menu inferiore. Le due viste condividono anche PF massimi nella finestra PF (`mobile-nuova/PhoneVitals.tsx:76`), pausa e ripresa dei bonus in Stato, riordino sotto Equipaggiamento, taglia e sensi in Profilo (`mobile/MobileSheetControls.tsx:27,40,67,97`, `mobile-nuova/PhoneSheet.tsx:57,136-137`). Il ripristino dei soli slot è in fondo a Magia (`mobile/renderRestoreSlots.tsx:10`, `mobile-nuova/PhoneSheet.tsx:162`), lontano dai comandi di lancio.
6. **Scelte pendenti.** In cima ad Altro `MobilePendingChoices` mostra lo stesso conteggio del piano e lo apre. Al suo interno l’avviso porta alla prima scelta (`mobile/MobileSheetControls.tsx:86-95`, `mobile-nuova/PhoneSheet.tsx:143`, `mobile/MobileCharacterSheet.tsx:148`).
7. **Prima apertura e memoria.** `mobile-nuova/PhoneSheet.tsx:46,92-110` usa `isBlankCharacter` (nessuna stirpe, classe o background) per aprire Creazione. Altrimenti parte da Colpi. Ha precedenza la sezione ricordata, se disponibile per il PG. `src/utils/mobileSheetTab.ts:15-40` riusa validazione, limite di 30 PG e gestione degli errori. Chiave `pf2e-phone-sheet-pages`, separata da `pf2e-mobile-sheet-tabs`.

Altri lettori controllati: `MobileCharacterSheet`, `SurvivalHeader`, `PhoneVitals`, `ActiveConditions`, `generalPanelModifiers`, `optionalRollStore`, `levelSections`, `recalculateHP`, `getInventoryEntryOptions`, `mobileSheetUpdates`, `SpellsPanel` e `CharacterSheetPage` (rimontaggio per ID). Nessuna modifica alle regole o ai dati salvati del PG.

### Test visti rossi prima del fix

In `PhoneSheet.dom.test.tsx` 12 nuovi casi rossi sul prototipo, 9 verdi incluso il confronto del DOM di Attuale. Il primo tentativo sugli slot cercava un comando su un indicatore non interattivo. Ripetuto con il primo rango già a 3/4, rosso sul pulsante di ripristino assente. Nello stesso giro verdi Azioni, Colpi e Attuale.

| Rilievo | Prove DOM in `mobile-nuova/PhoneSheet.dom.test.tsx` | Esito |
|---|---|---|
| 1 e 2 | 223 e 245, conteggio, bersagli, due formule, CA e ordine con una condizione | Verdi |
| 3 e 4 | 253 e 271, apertura, chiusura, conteggio dei filtri, cinque controlli sul bastone, cambio presa | Verdi |
| 5 | 285, 297, 306, 317, 330, 344, piano e livello futuro, PF, bonus, inventario, profilo, recupero slot con PF invariati | Verdi |
| 6 e 7 | 358 e 365, avviso di 13 scelte, PG vuoto, due PG riaperti e memoria separata | Verdi |
| Compatibilità | 202, confronto DOM alla prima apertura e al ritorno ad Attuale, normalizzati gli ID di React. Controlli anche su Difesa, Attacco e Azioni. Desktop alla riga 118 | Verdi già sul prototipo |

Durante l’estrazione tre prove esistenti di `MobileCharacterSheet.test.tsx` non trovavano più i gestori nell’albero React diretto. Ho conservato il rendering diretto del piano e del pulsante slot. I test esistenti sono immutati. Nelle nuove prove ho corretto due aspettative dopo aver letto i rispettivi helper. I PF pieni seguono il massimo (49/49), e il numero delle copie identiche segue l’ordine, quindi ho dato un nome alla seconda per distinguerla.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, inclusa la lista «Prima di toccare un CSS». Regole in `src/components/mobile-nuova/phone-sheet.css:173-208` per limitare la modifica alla radice `.phone-sheet` sotto 768 px. Le etichette possono andare a capo, il gruppo di spunte può restringersi, i filtri e i pulsanti hanno un minimo di 44 px. A 1440 px la variante è esclusa. Le dimensioni effettive richiedono il browser del coordinatore.

| Elementi | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Stato, `.active-effects-list`, `.phone-tools`, `.phone-roll-source`, `.mobile-buff` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Azioni e Colpi, `.header-btn`, `.search-input`, `.filter-btn`, `.weapon-title-section` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Altro e Creazione, `.phone-links`, `.mobile-pending-choices`, `.mobile-build-choice` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| PF, Magia, Equipaggiamento e Profilo, `.mobile-number-field`, `.mobile-wide-button`, `.mobile-inventory-order`, `.mobile-profile-stats` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

### Da ricontrollare nel browser

Usare il server del coordinatore alla porta 5199. Partire in italiano con `?tel=nuova`, fuori sessione. Q22 indica `scripts/qa/fixtures/Q22-stregone-bastone-del-fuoco-L5.json`. Per ogni riga ripartire dalla scheda pulita, tranne quando è richiesto di ricaricare. Provare a 375×812, 360 e 390 px. A 375 e 1440 confrontare Attuale e desktop con la base `64e4e0c5e` tramite `scripts/qa/confronta-html.mjs`, menu chiuso. Misurare i contenitori e i controlli indicati nella tabella. Verificare assenza di scorrimento orizzontale, pulsanti e aree delle etichette almeno 44×44 px, nessuna parola tagliata.

| PG | Passi | Atteso |
|---|---|---|
| Q22 | Stato → Effetti situazionali → Magia del Sangue. Selezionare CA, tirare Tempra e chiudere. Selezionare Tutti i tiri salvezza e tirare Riflessi. Chiudere, riselezionare le salvezze, poi CA e tirare di nuovo Riflessi. | Una legenda. CA 20 → 21 con Tempra 1d20+11. Passando ai TS, CA 20 e Riflessi 1d20+11. Tornando a CA, la spunta dei TS si spegne, CA 21 e Riflessi 1d20+10. |
| Q22 | Stato → Aggiungi condizione → Spaventato 1 → Aggiungi condizione | CA 19. Spaventato in cima, poi i due pulsanti, Effetti situazionali, Difesa in fondo. Rimuovere con × per tornare a 20. |
| Q22 | Azioni → Filtri → Base → Filtri, riaprire e scegliere Tutti nella categoria | La lista è visibile subito. Ricerca e due gruppi solo da aperto. «Filtri (1)» da chiuso, poi «Filtri». |
| Q22 | Colpi → Modifica → Fine → 1H → dado del Bastone del Fuoco (Superiore) | Cinque comandi accanto al nome solo in modifica, frecce disabilitate con una sola arma. 1H passa a 2H e si apre il tiro dell’arma. |
| Q22 | Altro → 13 scelte da fare → premere lo stesso avviso nel piano → scorrere fino a Livello 6 → Colpi | Primo tocco apre Creazione e livelli, secondo raggiunge la prima scelta pendente. Livello 6 attenuato e selezionabile. Ritorno diretto alle armi. |
| Q22 | Altro → Creazione e livelli → + del livello → − | Livello 5 → 6 → 5. Il nome rimane «Stregone Bastone QA L5». |
| Q22 | PF → + di «PF massimi prima delle condizioni» → Usa i PF massimi calcolati | 48/48 → 49/49 → 48/48. |
| Q22 | Stato → Aggiungi bonus personalizzato → Bonus personalizzato. Nome «Scudo prova», valore 2, tipo Stato, Classe armatura (CA) → Aggiungi bonus. Togliere e rimettere la spunta della carta | Una carta, CA 22 → 20 → 22. |
| Q22 | PF → −5 → chiudere. Magia → rango 1 → Lancia accanto a Sbarramento di Forza → in fondo Ripristina tutti gli slot incantesimo | 4/4 → 3/4 → 4/4, avviso «Slot ripristinati», PF sempre 43/48 dopo il danno. |
| `O3S4-guerriero-torcia-randello-L5.json` | Altro → Equipaggiamento → Riordina inventario → freccia su della Torcia. Uscire e riaprire la sezione | Torcia passa sopra Randello e resta prima. |
| `Q10m-automa-energy-beam-L5.json` | Altro → Profilo · Note → Taglia → Piccolo. Tornare a Colpi e riaprire il profilo | Taglia da Medio a Piccolo, Sensi «Visione crepuscolare». |
| Q22 e Automa della riga precedente | Q22 → Azioni, aprire Automa → Stato. Riaprire entrambi. In Q22 scegliere Menu → Classica → Difesa, ricaricare, poi Menu → Nuova | Q22 riapre Azioni, Automa Stato. Classica ricorda Difesa, con le due intestazioni originali. Nuova riapre ancora Azioni. |
| Nuovo PG da elenco | Con Nuova selezionata, Personaggi → Nuovo personaggio, senza scegliere stirpe, classe o background | Creazione e livelli visibile subito. Un Q22 senza sezione ricordata si apre invece su Colpi. |
| Q22 | Attuale → Attacco, Azioni, Difesa, Creazione, Incantesimi. Ripetere confronto su desktop nelle sezioni corrispondenti | Frecce mobili e comandi di gestione come nella base, filtri aperti senza nuovo pulsante, nessuna barra della variante, nessun interruttore telefono a 1440 px. |

### Checklist

1. **Test rosso prima del fix** — Sì per le 12 prove funzionali, con le precisazioni sopra. Compatibilità verde dall’inizio.
2. **Stringhe in entrambe le lingue** — Sì, `phone.build` e `phone.finishEditing`, DOM in italiano.
3. **Nomi inglesi in italiano** — Riutilizzate localizzazione di fonti, nomi, misure e selettori.
4. **Slug e ID** — Non applicabile, nessun nuovo rilevatore.
5. **Livello** — Sì per incremento e righe future, restano i gestori della scheda e i test di regressione sul livello.
6. **Pannello situazionale** — Sì, ciascun ID è presente una volta nel gruppo. CA e salvezze provate sui numeri.
7. **Dati calcolati in inventario** — Non applicabile, riordino per posizione tramite `moveInventoryItem`.
8. **Desktop e mobile** — Solo la variante attiva le nuove opzioni. Test di compatibilità e percorsi QA sopra.
9. **Doppia applicazione** — `getBloodMagicSelfModifiers` continua a produrre due effetti. La prova verifica che la sola CA non alteri Tempra e la spunta dei TS aggiunga esattamente 1 a Riflessi.
10. **Corrispondenza report/codice** — Controllati righe, diff ed esiti.
11. **Regola dal manuale** — Non applicabile. Modificata solo la presentazione dei dati esistenti.
12. **Advisor** — Non disponibile, nessuna consultazione.
13. **Estensioni ad altri oggetti** — Non applicabile.
14. **Test dell’area** — Sì, test mobili, dei pannelli, del controller e degli helper.
15. **Lettori** — Elencati in File e comportamento. Aggiornata la mappa.
16. **Collisioni e doppioni** — Chiavi separate, filtri sulle destinazioni disponibili, fonte comune e spunte distinte per ID.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `src/components/mobile-nuova/PhoneSheet.dom.test.tsx` e `src/components/mobile/`, più i percorsi desktop `DesktopCharacterLayout`, `ActionsPanel`, `WeaponsPanel`, `SituationalEffectsPanel`, `SituationalOnlyIfText`, `SpellSlotIcons.test.tsx`, `common/ActionNotice.dom.test.tsx`, i quattro test CSS del prototipo, `mobileSheetUpdates`, `mobileBuffCards`, `blankCharacter`, `qaFixtures`. 47 file verdi in 111,24 s, 3.845 prove passate, 32 escluse dalle fixture.
- Dopo aver separato il pulsante slot e spostato l’avviso fra i controlli condivisi, ripetuto il giro mobile. 6 file, 115/115 in 60,12 s, di cui 21/21 nella nuova vista.
- `npx.cmd eslint` sui 13 file TS/TSX, uscita 0. Solo due avvisi preesistenti `react-refresh/only-export-components` per `characterHasImpulses` in DesktopCharacterLayout e `pendingAllyOffers` in SituationalEffectsPanel.
- test:guardie: verde con `npm.cmd run test:guardie` in 497 s. 96 file principali, 14 nella seconda parte inclusa nel comando e 3 isolati. 6.257 prove passate, 35 escluse. Verde anche il campione italiano.
- `npx.cmd tsc --noEmit -p tsconfig.json` uscita 0, anche nella ripetizione sullo stato finale dopo le guardie.
- `git diff --check` pulito.

### Non verificato

Il brief richiede prove DOM. Nessun browser aperto, nessuna misura visiva o confronto HTML fra due basi. Restano da verificare ingombri, tastiera e tocchi reali a 360/375/390 e il confronto a 1440. Server del coordinatore lasciato in esecuzione. Nessuna suite completa, build, audit autonomo, `tsc -b`, operazione Git di scrittura o PR. Come nel prototipo, `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` usa tre fork. Verifiche del brief eseguite singolarmente.

### Note operative e decisioni richieste

Nessuna decisione richiesta. Candidato hook: CIM negato nella sandbox e richiesta di autorizzazione non riuscita → due letture di Get-Process come da `docs/lezioni/shell-comandi.md`, con gli stessi tre PID inattivi e CPU invariata prima delle guardie. Candidato strumento: un controllo sulle intestazioni ripetute dovrebbe distinguere spunte con lo stesso ID e spunte con la stessa fonte ma bersagli diversi.

ESITO: rilievi chiusi 7 su 7, doppione preesistente sì, interfaccia attuale invariata sì, guardie verdi sì

## Rifinitura 2 — inventario richiudibile

### File e comportamento

- `src/components/desktop/GearPanel.tsx:63-80,125-128,184-220,345-353,534-687`. Tutte le schede usano lo stesso pannello. Il cambio di PG rimonta il contenuto. I pulsanti delle tre posizioni e dei contenitori conservano i titoli esistenti, in italiano «Indossato», «Pronto» e «Riposto». Quest’ultimo continua a contare i contenitori. Gli oggetti di una sezione chiusa escono dal DOM.
- `src/components/desktop/gear/GearSectionHeader.tsx:1-41`. Titolo con pulsante, chevron, conteggio descritto al lettore di schermo, `aria-expanded` e `aria-controls` verso il corpo presente anche da chiuso. Stringhe in `src/i18n/en.ts:5023-5026` e `src/i18n/it.ts:5051-5054`.
- `src/components/desktop/gear/useGearSections.ts:1-48`. La chiave locale `pf2e-gear-collapsed` contiene per ID del personaggio due elenchi, sezioni chiuse e chiavi dei contenitori aperti. Se mancano o sono illeggibili si parte con sezioni aperte e contenitori chiusi. Scrittura con `setItemNoRetry` al comando del giocatore. Nessun aggiornamento del personaggio, del JSON esportato o del cloud per la sola apertura.
- `src/components/desktop/ItemActivationsSection.tsx:41-68,190-225`. Anche le attivazioni si possono chiudere. Ogni oggetto può mostrare più effetti, requisiti e tiri. Il contatore indica quanti oggetti hanno attivazioni. Vendita conserva la sua apertura indipendente e parte chiusa.
- Altri lettori controllati: `DesktopCharacterLayout.tsx:523` e `SheetTabContent.tsx:92`, `MobileCharacterSheet.tsx:464` e `PhoneSheet.tsx:136` per il riordino separato, `CarryPositionSelect`, `inventoryData` e `GearSellSection`. La nuova preferenza ha un solo lettore in `useGearSections`.

### Decisioni

- Dopo il trascinamento o la scelta in «Posizione» la destinazione conserva lo stato scelto. Così una lista lunga resta compatta mentre si spostano più oggetti. Il conteggio delle posizioni si aggiorna anche da chiuse. Su «Riposto» con un solo contenitore valido il rilascio sposta direttamente. Con più destinazioni appare «Seleziona contenitore» con i nomi e «Annulla». La testata di un singolo contenitore accetta a sua volta il rilascio. Il selettore e il trascinamento escludono l’oggetto stesso e i suoi contenitori direttamente contenuti.
- «Chiudi tutto» a fianco del conteggio degli oggetti investiti evita di scorrere tutte le liste per raggiungere le intestazioni successive. Compare con almeno due posizioni aperte, altrimenti si legge «Apri tutto». Entrambi includono le attivazioni e mantengono le scelte sui singoli contenitori. Vendita ha comandi propri e resta indipendente.

### Test visti rossi prima del fix

`src/components/desktop/GearPanelSections.dom.test.tsx` ha dato 10 rossi su 10 prima della modifica. Mancavano i pulsanti con i nomi richiesti. Casi coperti dai test a partire dalla riga 62.

- Chiusura, conteggio, corpo collegato e riapertura senza aggiornare il PG.
- Rimontaggio, cambio di personaggio sul posto e contenitore ricordato sia aperto sia chiuso.
- In inglese, chiave assente, JSON rotto e struttura errata, con nuova scrittura e rimontaggio in tutti e tre i casi.
- Attivazioni richiudibili, comandi collettivi, vendita e contenitori indipendenti.
- Trascinamento sul titolo chiuso di Indossato, su Riposto con un contenitore e con due.
- Selettore touch verso un contenitore chiuso dentro Riposto chiuso.

Dopo l’implementazione tre prove hanno rivelato che happy-dom non passava `dataTransfer`. Corretto solo il montaggio degli eventi. Ripetizione mirata verde, 10/10 in 19,18 s.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, inclusa la lista «Prima di toccare un CSS». Regole in `src/styles/desktop.css:4014-4073,4136-4145,11929-11943` accanto agli stili condivisi dell’inventario, con minimo 44 px a 767,98 px o meno e con puntatore grossolano. In `src/styles/item-activations.css:3` il nuovo corpo mantiene lo spazio fra i gruppi. Le misure reali restano al QA del coordinatore.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.inventory-section`, `.gear-section-toggle`, `.gear-section-title` | non misurato: nessun browser | idem | idem | idem |
| `.invested-tracker`, `.gear-toggle-all` | non misurato: nessun browser | idem | idem | idem |
| `.container-header`, `.container-info`, `.gear-stow-choice` | non misurato: nessun browser | idem | idem | idem |
| `.item-activation-groups`, `.gear-sell-toggle` | non misurato: nessun browser | idem | idem | idem |

### Da ricontrollare nel browser

Provare a 1440 px dal PC in Equipaggiamento, a 375 px in Attuale → Equipaggiamento e in Nuova → Altro → Equipaggiamento. Ripetere le verifiche di tocco a 768 px con puntatore grossolano. Usare le fixture di `scripts/qa/fixtures` in italiano. Iniziare su un profilo senza preferenze per questi PG e ripartire dalla fixture originale per ogni spostamento.

| PG | Passi | Atteso |
|---|---|---|
| `O3S4-guerriero-torcia-randello-L5.json` | In Equipaggiamento chiudere «Pronto». Cambiare linguetta, tornare, ricaricare e aprire «Pronto» con Invio o tocco. | Da chiusa resta la testata «Pronto» con 1, freccia a destra e nessuna Torcia. Alla riapertura freccia in giù e Torcia visibile. Su touch la testata è alta almeno 44 px. |
| Stesso guerriero | A 1440 px chiudere «Indossato» e trascinare la Torcia da «Pronto» sul titolo chiuso. Riaprire «Indossato». | Indossato passa da 0 a 1 e rimane chiuso, Pronto da 1 a 0. Alla riapertura c’è una sola Torcia. |
| Stesso guerriero | Sul telefono chiudere «Indossato». Toccare la Torcia, in «Posizione» scegliere «Indossato», chiudere il dettaglio e riaprire «Indossato». | Stessi conteggi e stessa destinazione del trascinamento. «Riordina inventario» resta indipendente. |
| `utente-taren-voss-kineticist-L5.json` | Aprire «Riposto» se necessario, poi «Zaino». Chiudere «Pronto». Passare al guerriero della prima riga lasciato con «Pronto» aperto, quindi tornare a Taren. Sul telefono passare fra Attuale e Nuova dallo stesso dispositivo. | Il guerriero mantiene «Pronto» aperto. Taren mantiene «Pronto» chiuso e «Riposto» con 1 e Zaino aperto. Torcia e Corda visibili dentro. |
| Taren | Con Zaino aperto premere «Apri tutto» se presente, poi «Chiudi tutto» e «Apri tutto». Controllare anche Vendita. | Spariscono le righe delle posizioni e delle eventuali attivazioni, rimangono i titoli con conteggi. Alla riapertura Zaino è ancora aperto. Vendita resta chiusa. Nessun titolo tagliato a 375 px. |
| Taren | A 1440 px con Zaino aperto trascinare la Torcia su «Pronto», chiudere «Riposto», trascinare la Torcia di «Pronto» su «Riposto». Riaprire «Riposto». | Riposto resta chiuso con conteggio 1 fino al clic. Torcia torna nello Zaino, aperto, e scompare da Pronto. |
| `H-guerriero-oggetti-con-modalita-L16.json` | Chiudere «Attivazioni degli oggetti», passare ad Azioni e tornare. Riaprire le attivazioni, poi provare «Chiudi tutto» e «Apri tutto». | Da chiusa resta l’intestazione con 2. Alla riapertura appaiono Visiera Pharasmina e Scialle delle Stagioni, con il tiro 12d6 della visiera. Nessuna variazione al conteggio degli investiti. |

### Checklist

1. **Test rosso prima del fix** — Sì, 10 casi rossi prima dell’implementazione e poi verdi.
2. **Stringhe in entrambe le lingue** — Sì, quattro chiavi in entrambi i dizionari, DOM in IT ed EN.
3. **Nomi inglesi in italiano** — Riutilizzati i nomi localizzati di sezioni, oggetti e contenitori.
4. **Slug e ID** — Non applicabile ai rilevatori. Per i contenitori vale `itemKey`, che preferisce la singola copia.
5. **Livello** — Non applicabile.
6. **Pannello situazionale** — Non applicabile.
7. **Dati calcolati nell’inventario** — Preferenza separata. Il test esclude chiamate a `onCharacterUpdate` per aprire o chiudere.
8. **Desktop e mobile** — Sì, pannello comune, prove con e senza `touchControls`, QA sopra.
9. **Doppia applicazione** — La prova di trascinamento verifica un solo aggiornamento.
10. **Corrispondenza report/codice** — Controllati i lettori, le fixture e i risultati delle prove.
11. **Regola dal manuale** — Non applicabile, nessuna modifica alle regole di gioco.
12. **Advisor** — Non disponibile.
13. **Estensioni ad altri oggetti** — Non applicabile.
14. **Test dell’area** — Sì, GearPanel, attivazioni, vendita, menu, inventario, entrambe le schede mobili e fixture.
15. **Lettori** — Elencati in File e comportamento.
16. **Collisioni e doppioni** — Chiave nuova per dispositivo, mappa per PG, ID DOM generati con `useId`, opzioni omonime numerate tramite `getInventoryEntryOptions`.

### Advisor

Nessuna consultazione, strumento assente.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `src/components/desktop/` per i filtri `GearPanel`, `GearSell`, `CarryPositionSelect`, `ItemActivationsSection`, `ArmorCarriedBulk`, `ShieldHpOnSlotChange`, `lotto2lTesti`, `qaN259Items`, `gear/`, poi `src/components/mobile/` e `src/components/mobile-nuova/`, i test di `equipmentOrder`, `gearCarryRules`, `itemActivations`, `mobileSheetUpdates`, `printInventory`, `weaponInventory`, `qaFixtures` e i due test CSS `mobileCarryPositionFocus` e `layoutQaFix`. 35 file verdi in 70,70 s, 3.799 prove superate e 32 escluse dalle fixture.
- Primo `npm.cmd run test:guardie` rosso in 514 s. In `testoIt.audit.test.ts` due controlli fallivano perché i quattro clic registrati sugli oggetti venivano attribuiti al componente che avvolgeva tutta la sezione. Separata la sola intestazione in `GearSectionHeader`, lasciando le righe a `GearPanel`. Nessun cambio ai percorsi registrati, ai test esistenti o alle eccezioni.
- Dopo la correzione, `npx.cmd eslint` sui sette file TS/TSX modificati in questa rifinitura e `npx.cmd tsc --noEmit -p tsconfig.json` hanno entrambi dato uscita 0 senza diagnostica. Ripetuti anche i 35 file mirati, verdi in 70,77 s con 3.799 prove superate e 32 escluse.
- test:guardie: verde sullo stato finale in 518 s. Superati tutti i 96 file principali, i 14 della seconda fase inclusa nel comando e i 3 isolati. In totale 6.257 prove superate e 35 escluse. Verdi i quattro percorsi italiani e il controllo dei componenti raggiunti.
- `git diff --check` pulito. Branch `claude/telefono-nuova`, nessun commit.

### Non verificato

Nessun browser aperto come da delega. Misure, trascinamento reale, tastiera e tocco restano al QA sopra. Nessun intervento sul server 5199. Esclusi suite completa, build, audit autonomi e `tsc -b`. Il comando `check:delegato` usa tre fork in `scripts/check-delegato.mjs:202`, oltre il limite di due del brief. Eseguiti singolarmente i controlli richiesti, incluse le fixture QA.

### Note operative e decisioni richieste

Nessuna decisione richiesta. Lezione nuova: `docs/lezioni/test-tipi-lint.md:158` — in happy-dom assegnare esplicitamente lo stesso `DataTransfer` agli eventi di trascinamento. Candidato hook: CIM negato e autorizzazione non riuscita → confrontare i processi Node con due letture di `Get-Process` come da `docs/lezioni/shell-comandi.md:24`. Prima di entrambi i giri delle guardie i tre processi esistenti avevano CPU invariata fra le letture. Candidato strumento: un controllo mirato dei clic registrati per il singolo pannello potrebbe segnalare subito un cambio del componente che contiene le righe.

ESITO: sezioni richiudibili sì, stato ricordato per personaggio sì, trascinamento su sezione chiusa sì, guardie verdi sì

## Predefinita

Base `18f5932c4`, branch `claude/telefono-nuova`. I riferimenti ad «Attuale» nelle prove precedenti indicano la voce ora chiamata «Classica».

### File e comportamento

- `src/components/mobile-nuova/usePhoneInterface.ts:5-15` mantiene la chiave e il valore `attuale` per la classica. Preferenza assente, illeggibile o non valida → nuova. Nessuna migrazione e nessuna scrittura alla sola apertura.
- `src/components/desktop/DesktopCharacterLayout.tsx:447-545` cambia solo il nome della variabile interna. `MainMenu.tsx:338-346` presenta Nuova e Classica in quest’ordine. `src/i18n/{it,en}.ts:169-171` mostra le etichette anche in inglese (New e Classic).
- Altri lettori controllati: `CharacterSheetPage`, `MainMenu`, `DesktopCharacterLayout`, `PhoneSheet` e `MobileCharacterSheet`. Restano separate le memorie delle sezioni per PG. A 768 px e oltre il desktop ignora ancora la preferenza e il parametro. Aggiornata la mappa in `docs/MAPPA-APP.md:411,653-675`.

### Test visti rossi prima del fix

`src/components/mobile-nuova/PhoneSheet.dom.test.tsx:90-154,229-250`. Cinque rossi prima della modifica su preferenza assente, valore rotto, menu inglese, ritorno dalla scorciatoia `tel=nuova` e confronto DOM (vecchie etichette). Già verde `tel=attuale`. Dopo la modifica, 23/23 in 31,61 s, incluso il desktop.

### Controlli fissati sulla classica

Conto una volta ciascun file di prova o percorso QA indipendente. I controlli che provano entrambe le interfacce figurano soltanto fra gli estesi. Questi 11 restano sulla classica.

| Percorso | Motivo |
|---|---|
| `src/components/mobile/MobileCharacterSheet.test.tsx:57-60` | Componente classico montato direttamente, preferenza esplicita nello stub dello storage. |
| `src/components/mobile/MobileCharacterSheet.nav.dom.test.tsx:61-63` | Linguette, gesti e memoria della classica. |
| `src/components/mobile/MobileCharacterSheet.chunk.dom.test.tsx:51-53` | Recupero dei pannelli caricati fra le linguette. |
| `src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx:63-65` | Il piano deve essere aperto al montaggio. Sulla nuova il test di PhoneSheet prova il piano da Altro, senza ripetere tutte le sequenze di tastiera e mouse. |
| `src/audit/k9Stats.audit.test.ts:179-181` | Confronta statistiche e tiri leggendo la scomposizione nelle righe classiche. |
| `src/certificazione/strati/comandi.ts:87-89` | Piano iniziale e linguette richiesti dai copioni comandi e pannelli. |
| `src/certificazione/misuraScheda.cert.test.ts:118-120` | Misura confrontabile sul piano di creazione iniziale. |
| `scripts/qa/confronta-html.mjs:155-157` | Stesso layout di riferimento per entrambe le origini sotto 768 px. |
| `scripts/qa/flussi/motore.mjs:66-70` | I flussi a 375 usano gli ID dei tab, compreso il confronto dopo importazione. |
| `scripts/qa/b556-check.mjs:190-192` | Misura l’ultimo elemento dei singoli tabpanel. La guardia avvisi copre anche la nuova. |
| `scripts/qa/helpers-8.7.0.mjs:8-10` | Le ricette storiche di `mtab` usano la navigazione a linguette. |

`volatili.cert.test.ts:41,44` usa 375 come millisecondi di una data ISO. Nessuna scheda montata. `scripts/qa/certificazione.mjs:317` usa 1440 px. La stampa verifica che l’host mobile sia assente. I test che aggiungono soltanto un contenitore `.mobile-sheet-host` per simulare una finestra non leggono la preferenza.

### Controlli estesi alla nuova

| Percorso | Copertura |
|---|---|
| `src/components/mobile-nuova/PhoneSheet.dom.test.tsx:90-154,229-250` | Apertura, preferenze, menu IT/EN, collegamenti e desktop. Confronto della classica prima e dopo il passaggio alla nuova, con le stesse asserzioni su DOM, Difesa, Attacco e Azioni. |
| `src/components/desktop/DesktopCharacterLayout.dualClass.dom.test.tsx:73-96` | Ira e Tattiche in Azioni in entrambe le versioni. |
| `src/components/desktop/DesktopCharacterLayout.spellsTab.dom.test.tsx:54-66` | Incantesimi nella classica e Magia nella nuova con le tre fixture di oggetti. |
| `src/components/desktop/DesktopCharacterLayout.turnControls.dom.test.tsx:59-82` | Difesa nella classica, un solo gruppo in Azioni nella nuova. |
| `src/audit/testoIt.audit.test.ts:106-107` e `testoItEn.audit.test.ts:59-60` | Due controlli. Gruppi separati per le sei fixture in ciascuna interfaccia, con gli stessi limiti. In `testoItScenari.ts:75-85,104` i nomi registrati restano alla classica e il campione Q22 apre la nuova senza parametro. |
| `scripts/qa/layout-schermate.mjs:48-80,111,261` | Due comandi, `layout.mjs` e `scatti.mjs`. Ai percorsi esistenti si aggiungono 13 viste della nuova a 375 e 360 px, incluse Forma e Compagni del Druido. |
| `scripts/qa/lingua-layout-schermate.mjs:234-236` e `lingua.mjs:17,56,135-141` | Due comandi, lingua e lingua-layout. Entrambi includono le 13 viste a 375 px e aspettano il contenuto della sezione. |
| `scripts/qa/avvisi-matrice.mjs:6-13` e `avvisi.mjs:78-106,134-213` | Un controllo. Quattro blocchi nuovi per IT/EN a 375×812 e 375×667. Selettori, riposo, condizioni, scorrimento delle pagine principali e di quelle sotto Altro. Identificatori originali della classica conservati. |
| `scripts/qa/lib.mjs:275,344,475-510` | Un percorso di confronto testi, `dumpTabs`, ora visita anche la barra e Altro. Adattati anche cambio livello e apertura del modale di classe. |

Totale 12. Il primo giro dei test desktop estesi ha dato sei errori perché Colpi monta subito `SheetInitiativePanel`, che richiede il contesto utente. `src/components/desktop/sheetPanelTestUtils.ts:4-10` condivide la simulazione dell’utente scollegato di PhoneSheet e la rimuove a fine prova. Nessuna modifica alle asserzioni storiche della classica né agli elenchi di eccezioni.

### Da ricontrollare nel browser

1. A 375×812 aprire `Q22-stregone-bastone-del-fuoco-L5.json` senza preferenze. Attesi Colpi, Azioni, Magia, Stato e Altro. In Menu → Interfaccia telefono verificare Nuova attiva, scegliere Classica, ricaricare e verificare la barra a linguette. Tornare a Nuova, poi Altro → Cambia lingua → Menu. In Phone interface verificare New attiva e Classic selezionabile.
2. Sulla stessa fixture provare `?tel=attuale` e `?tel=nuova` a 375 px. Dopo ogni ricarica deve restare la scelta e sparire il parametro. A 768 e 1440 px il menu non propone la scelta e il parametro non cambia la preferenza del telefono.
3. A 375 e 1440 px confrontare la scheda a menu chiuso con la base `18f5932c4` tramite `confronta-html.mjs`, stessa fixture e selettori `.mobile-character-sheet` e `.desktop-layout` rispettivamente. Atteso nessuno scarto. Ripetere i percorsi `telefono-*` e `avvisi` del kit QA a 375 px dopo la build in CI.

### Comandi eseguiti

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Dopo la correzione del contesto, cartelle mobile e mobile-nuova, DesktopCharacterLayout, ActionNotice, StorageErrorNotice e qaFixtures verdi in 76,13 s. 14 file, 3.697 prove superate e 32 escluse. Poi qaN253Scheda, secondClassPanels, printCss, mobileSheetTrack, hpDialog, mobileCarryPositionFocus, layoutQaFix e soglieMedia, 103/103 in 39,67 s.
- Con `vitest.cert.config.ts`, comandi, misuraScheda e volatili, 40 verdi in 42,31 s. Filtro sui titoli per escludere soltanto i due giri integrali comandi/pannelli e la misura su tutti i livelli. Eseguito il montaggio del Comandante anche a 375 px.
- `node --test --test-concurrency=1 scripts/qa/certificazione.test.mjs`, 20/20 in 39,63 s. `node --check` sui dieci file QA modificati. Verifica nello scratchpad degli import di catalogo, libreria, avvisi, motore e helper, delle 13 fixture associate alle viste, dei cambi di preferenza e dei 12 blocchi di avvisi, tutti con nome distinto.
- test:guardie: verde con `npm.cmd run test:guardie` in 522 s. 96 + 14 + 3 file, 6.257 prove superate, 35 escluse. Compreso il campione italiano con i percorsi classici registrati e la nuova apertura di Q22.
- `npx.cmd eslint` sui file di codice, zero errori e il solo avviso preesistente su `characterHasImpulses` in `DesktopCharacterLayout.tsx:121` per i file TS/TSX. I dieci script sono esclusi dalla configurazione, ripetuti con `--no-ignore` senza diagnostica. `npx.cmd tsc --noEmit -p tsconfig.json` e `git diff --check` verdi.

### Checklist

1. **Test rosso prima del fix** — Sì per i cinque casi descritti sopra. Gli allargamenti del QA non sono stati eseguiti nel browser.
2. **Stringhe in entrambe le lingue** — Sì, menu IT ed EN verificato nel DOM.
3. **Nomi inglesi in italiano** — Sì, classica e nuova localizzate. Campione verde.
4. **Slug e ID** — Non applicabile, nessun rilevatore.
5. **Livello** — Nessun cambio di regola. Verdi le prove del piano classico e l’incremento in Altro → Creazione e livelli.
6. **Pannello situazionale** — Nessuna nuova riga.
7. **Dati calcolati nell’inventario** — Non applicabile.
8. **Desktop e mobile** — Sì, due interfacce mobili e interruttore assente dal desktop.
9. **Doppia applicazione** — Una sola interfaccia montata, gruppo comandi di turno verificato in entrambe.
10. **Corrispondenza report/codice** — Sì, riesaminati diff, percorsi e risultati.
11. **Regola dal manuale** — Non applicabile.
12. **Advisor** — Nessuna consultazione, strumento non disponibile.
13. **Estensioni ad altri oggetti** — Non applicabile.
14. **Test dell’area** — Sì per le prove locali consentite. Limiti sotto.
15. **Lettori** — Elencati sopra, compresi banco e QA.
16. **Collisioni e doppioni** — Preferenza invariata, memorie indipendenti, identificativi QA distinti per la nuova.

### Non verificato e note operative

Nessun browser aperto. Il confronto DOM al cambio di interfaccia è verde, il confronto HTML fra basi e le misure degli avvisi restano da eseguire. Le nuove viste QA coprono le sezioni, senza replicare ogni apertura di modale o flusso della classica. Nessuna modifica CSS. Nessun intervento sul server 5199. Esclusi suite completa, build, banco completo, audit autonomi (inclusi K9, IT esteso ed EN), `tsc -b` e operazioni Git di scrittura. Come nelle rifiniture precedenti, `check:delegato` imposta tre fork a `scripts/check-delegato.mjs:202` e supera il limite del brief. Eseguiti separatamente i controlli richiesti.

Candidato hook: lettura CIM negata nella sandbox e richiesta di autorizzazione non riuscita. Prima delle guardie, due letture di `Get-Process` hanno confermato gli stessi tre processi Node con CPU invariata secondo `docs/lezioni/shell-comandi.md:24`. Nessuna decisione richiesta.

ESITO: nuova predefinita sì, classica selezionabile sì, controlli fissati 11, controlli estesi 12, guardie verdi sì

## Correttivo 1

| Rilievo | Esito | Prova |
|---|---|---|
| R1 | Corretto | `inventoryData.ts:61`, `GearPanel.tsx:128,222,355`. La visita dei figli con chiavi già incontrate esclude ogni discendente anche con ID legacy. `moveItem` rifiuta in silenzio Riposto senza destinazione valida per tutti i chiamanti. `GearPanelSections.dom.test.tsx:151` prima salvava due cicli, ora zero, anche il selettore esclude C. La prova a riga 219 verifica il cambio di discendenti mentre la scelta è aperta. |
| R2 | Corretto, condiviso | Su `fb791c402`, `sheetStats.ts:231-233` aggiungeva lo scudo solo in locale. `SurvivalHeader.tsx:69` e `MobileCharacterSheet.tsx:430` passavano solo i buff. Ora `sheetStats.ts:180-192,241-260` fornisce le fonti della CA alle tre viste tramite `DesktopCharacterLayout.tsx:235,470,639`. Prova telefono riga 342, con scudo CA 15 anziché 16, a scudo abbassato Outwit aggiunge 1. Prova a riga 608 anche per classica e desktop. |
| R3 | Corretto, condiviso | Su `fb791c402`, `pf2e-math.ts:760-774` confrontava la runa fuori dai buff. `SurvivalHeader.tsx:77` e `MobileCharacterSheet.tsx:293` la perdevano al tiro. Ora `getSaveItemBonus` in `pf2e-math.ts:720,762` serve anche `sheetStats.ts:187`. Prova riga 356, con runa 1d20+13, con progressione al 14° 1d20+22, senza runa o in Corpo d’Aria il bonus speciale aumenta il totale di 1. Prova a riga 608 anche per classica e desktop. |
| R4 | Corretto, condiviso | Su `fb791c402`, `sorcererBloodMagic.ts:31-34,55-64` forniva due ID senza gruppo. Ora riga 59 usa `exclusiveGroup` già gestito da `optionalRollStore.ts:161-164`. Prova riga 377 e ricetta Q22 sopra aggiornate sulla scelta esclusiva, verificata nei due versi. |
| R5 | Corretto | `storage-error-notice.css:40-41` e `bottom-notices.css:73-74` usano la sezione esterna per la nuova, dopo l’ultimo pulsante di `PhoneSheet.tsx:161`. Prova dei selettori in `bottomNotices.test.ts:58-61`. Aggiunta misura del punto di tocco in `scripts/qa/avvisi.mjs:208-235`. Misure reali da eseguire. |
| R6 | Corretto | `sheetStats.ts:365` calcola Assicurazione per le due viste da telefono. La nuova la mostra in `CombatColumn.tsx:92-93` su richiesta di `PhoneSheet.tsx:71`. Prova riga 236, Diplomazia ordinaria +9, fissa 17 anche con Carisma +4 e Spaventato 2. |
| R7 | Corretto, condiviso | `CombatColumn.tsx:82-105` usa un pulsante nativo per il nome e mantiene la riga cliccabile. Sulla base righe 83-90 il nome era uno span anche al computer. Prova riga 250, focus su Atletica, apertura e chiusura con Esc, nessun dado. |
| R8 | Corretto, condiviso | Su `fb791c402`, `sorcererBloodMagic.ts:32-33,63` aveva solo la fonte in italiano e sigle italiane nel nome inglese. Ora righe 32-33,58 con nomi completi. Prova righe 396-400, etichetta e registro italiano. `sorcererCrossblood.test.ts:52-53` verifica AC/saves in inglese e CA/TS in italiano. |
| R9 | Corretto, condiviso | Su `fb791c402`, `MobileCharacterSheet.tsx:441` e `DesktopCharacterLayout.tsx:635-637` usavano il solo nome con il valore. Ora `activeFeatBonuses.ts:10-13` specifica tipo e cinque tratti per Stato (`PhoneSheet.tsx:51`), classica (riga 432) e suggerimenti di `SurvivalHeader.tsx:174,196,218`. Prova riga 408, tre salvezze, IT ed EN, slug e ID Foundry. |
| R10 | Corretto, condiviso | Letterali già su `fb791c402` in `CombatColumn.tsx:333,373`. Ora righe 340,380, chiavi `gm.manualInitiativeHint` e `actions.cancel`. Prova riga 268, istruzioni in inglese e chiusura con Cancel. |
| R11 | Corretto | `testoItScenari.ts:104-121` monta le 13 pagine, senza dipendere dai clic. Q22 per 11 pagine, O3S1 druido per Forma e Compagni. Ogni scenario controlla la classe della sezione dopo l’attesa di `testoItHarness.ts:268-288`. |
| R12 | Corretto | `PhoneSheet.dom.test.tsx:62,579` azzera l’avviso dopo lo smontaggio. Prima la prova di Altro riceveva «Slot ripristinati». |
| R13 | Corretto | `GearPanelSections.dom.test.tsx:113-133` apre attivazioni, vendita e Sacco prima di Chiudi tutto. Test rafforzato, verde subito. |
| R14 | Corretto | Prova righe 299-340, confronto di ritorno più controlli indipendenti su piano, scelte, riordino, ripristino degli slot e riferimenti reciproci di scheda e pannello. |
| R15 | Corretto | Prova righe 427-474, Muoversi rimane e Demoralizzare sparisce nel filtro Base, anche richiuso. Costo, ricerca, conteggio 3 e ripristino dell’elenco originale. |
| R16 | Corretto | Prova righe 141-155, `useLocation` osserva percorso, `?altro=1` e `#note` sia dopo il consumo di tel sia dopo la scelta dal menu. |
| R17 | Corretto | `gear/useGearSections.ts:36-45` filtra i contenitori al clic. Test DOM riga 136 prima conservava Venduto. |
| R18 | Corretto | `phone-sheet.css:244` limita opacità 1 ai pulsanti abilitati. Per gli altri vale `mobile-character-sheet.css:154` con 0,4. Prove righe 476-502, arma unica e due armi, estremi disabilitati e selettore CSS. |
| R19 | Corretto | `PhoneSheet.tsx:142` passa `phone.pendingHint` a `MobileSheetControls.tsx:86-93`. Prova righe 577-585 sui due suggerimenti e sulle 13 scelte mantenute. |
| B1 | Corretto insieme a R17 | Stesso test, 31 PG con riuso di pg0, esce pg1. Limite di 30 condiviso con `mobileSheetTab.ts:11`. |
| B2 | Corretto | `GearPanel.tsx:105,128,355,542,681` numera prima del filtro per titoli, selettore e scelta differita. Test DOM riga 163 prima sceglieva C al posto di B. |
| C1 | Corretto | Esito e copertura aggiornati alle righe 35-59. Oltre al rifiuto in R1, `desktop.css:11941-11946` aumenta Vendi da 40 a 44 px anche nella classica e sul computer touch. |
| C2 | Corretto | `CSS-MAPPA.md:18`, `DesktopCharacterLayout.tsx:38,464`, `mobile/MobileSheet.tsx:1-9`. Un solo import dinamico per entrambe le viste, che condividono piano, finestra e CSS. Il desktop non richiede questo modulo nel render. Il precache offline di Workbox può scaricarlo comunque (`vite.config.ts:63-75`). Nessun cambio alla politica offline. |

**Provider dei dettagli.** `PhoneSheet.tsx:160` passa `setDetail` a `SheetDetailContext.Provider`. `FeatsPanel.tsx:194-203,353` usa la finestra della scheda. `PhoneSheet.dom.test.tsx:279-287` verifica Modifica fuori dal pannello e chiusura. Nella tabella «prova riga» senza file indica questo stesso file di test.

**Altri lettori controllati:** `getAC` per stampa e pannelli continua a restituire la CA base. `PhoneVitals.tsx:32,60`, `MobileCharacterSheet.tsx:402,421` e `SurvivalHeader.tsx:69,77` confrontano i bonus già inclusi prima delle spunte. `getFeatModifiers` resta informativo. `optionalRollStore` gestisce l'esclusione anche fra pannelli diversi. Il riepilogo di Well-Versed non concede un altro bonus. `getContainerContents` e `CarryPositionSelect` mantengono le chiavi delle copie. I quattro test DOM del controller e `k9Stats.audit.test.ts:181-184` attendono il caricamento mobile. La mappa dei lettori è aggiornata nelle sezioni 2.6, 2.8 e 2.12.

### Regole verificate

Lettura parziale dei manuali locali e integrale delle descrizioni JSON. Per gli effetti corretti non sono emerse divergenze che richiedessero AoN.

| Manuale e decisione | Frase della description Foundry |
|---|---|
| Player Core pp. 154, 274, 400, 419. A parità di tipo conta il bonus più alto. Contro la preda il +1 di circostanza compete con il +2 dello scudo d'acciaio alzato e integro. La durata dello scudo resta quella esistente, fino all'inizio del prossimo turno. | `outwit.json` «a +1 circumstance bonus to AC against your prey's attacks». `raise-a-shield.json` «you gain its listed circumstance bonus to AC». `steel-shield.json` «Hardness … HP … BT», 5, 20, 10. |
| GM Core pp. 83, 226, Player Core p. 400, Treasure Vault Remastered p. 60. Runa superiore +2. Nel minuto del mutageno inferiore, +1 ordinario a Tempra e Riflessi che diventa +2 contro malattia, veleno o Affaticato. Con la variante, a livello 14 la potenza è +2. Il confronto delle spunte segue il calcolo già in uso per la progressione automatica. Nessuna modifica generale alle regole della variante. | `resilient-greater.json` «This grants the wearer a +2 item bonus to saving throws.» `sanguine-mutagen-lesser.json` «You gain a +1 item bonus to Fortitude and Reflex saves. This bonus improves to +2». |
| Player Core 2 p. 152. Una scelta per attivazione, fino all'inizio del prossimo turno. Il giocatore seleziona l'alternativa per il tiro come nelle altre spunte. Nessun nuovo timer. | `bloodline-imperial.json` e `effect-imperial-blood-magic.json` «your choice of either a +1 status bonus to AC or a +1 status bonus to saving throws». |
| Player Core p. 252. Assicurazione usa solo dieci più la competenza, anche quando il modificatore ordinario include penalità. | `assurance.json` «10 + your proficiency bonus (do not apply any other bonuses, penalties, or modifiers)». |
| Player Core p. 101. Well-Versed è condizionale e di circostanza. | `well-versed.json` «a +1 circumstance bonus to saving throws against effects with the auditory, illusion, linguistic, sonic, or visual traits». |

### Test visti rossi prima del fix

- `GearPanelSections.dom.test.tsx` ha riprodotto i due salvataggi ciclici, la scelta della copia C e l'ID Venduto. Tutti e tre i casi sono verdi dopo la modifica.
- `PhoneSheet.dom.test.tsx` ha dato 11 casi rossi su 35 prima della modifica. Mancavano Assicurazione, pulsante nativo, iniziativa in inglese, dettaglio esterno e condizioni dei TS in entrambe le lingue. La CA saliva a 16 con lo scudo. Tempra dava +14 con la runa e +23 con la progressione. Il test imperiale ha rilevato sia il cumulo sia il suffisso inglese. In Altro comparivano l'avviso precedente e il suggerimento errato. Ora sono verdi.
- R13–R16 rafforzano prove di comportamento già funzionante, verdi subito. R5 e R18 verificati sui selettori dopo la modifica, R18 anche sul DOM. Per R11 l'errore è nella copertura del giro, la prova è il controllo della destinazione durante il giro stesso. C1 e C2 non hanno un rosso precedente.

### Misure CSS

Letta la lista finale di `docs/CSS-MAPPA.md`. Le regole di Magia restano nei due fogli che decidono dove inserire lo spazio. Lo stile della riga Abilità è accanto a `.skill-item` nel foglio condiviso. Le due regole esclusive della nuova sono in `phone-sheet.css`.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.mobile-tab-spells::after` e `.spells-tab-content::after` | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser |
| `.skill-item > button.skill-name` e `.mobile-assurance` | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser |
| `.weapon-title-section > button:enabled` | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser | non misurato, nessun browser |

### Da ricontrollare nel browser

Usare le fixture in `scripts/qa/fixtures`. Q22 indica `Q22-stregone-bastone-del-fuoco-L5.json`. A 375 px partire da Nuova. A 1440 px verificare i lettori condivisi nelle sezioni corrispondenti. Per il cambio di difesa usare la ricetta Q22 della Rifinitura 1 aggiornata sopra.

| PG | Percorso | Atteso |
|---|---|---|
| Q22 | A 375×667 e 375×812, passo avvisi della QA lingua e layout, Magia in fondo con errore di salvataggio, con avviso di aggiornamento e con entrambi. A 1440 px scorrere Incantesimi. | Il centro di «Ripristina tutti gli slot incantesimo» è raggiungibile sul telefono. Nessun doppio spazio prima del pulsante. Sul desktop l’ultima riga resta raggiungibile. |
| Q22 | Altro → Talenti → talento preso → Modifica. Sul desktop aprire lo stesso talento. | Sul telefono un solo dettaglio sopra la barra, Modifica apre la selezione. Sul desktop si apre direttamente la selezione. |
| Q22 | Altro → Abilità, Tab fino ad Atletica, Invio, Esc. Ripetere dalla colonna del computer. In inglese premere la matita dell’iniziativa e Cancel. | Si apre e chiude la finestra di Atletica senza tiro. Il dado è separato. Istruzioni in inglese e chiusura con Cancel. |
| `Q49-guerriero-due-assurance-L4.json` | Altro → Abilità → Furtività. Ripetere sulla classica nella linguetta Abilità. | Assicurazione 16 in entrambe. Il computer mantiene il modificatore ordinario. |
| `QFA-10-goblin-bardo-effetti-L5.json` | Stato → espandere le note dei tiri salvezza. Nella classica aprire Difesa e al computer passare sui distintivi dei TS. | +1 di circostanza, tratti uditivo, illusione, linguistico, sonoro o visivo. |
| Q22 e `O3S1-guerriero-armi-L8.json` | Colpi → Modifica. Al computer confrontare le carte senza il comando Modifica. | Sul telefono le due frecce del Bastone sono attenuate. Sul guerriero sono attenuate solo la salita della prima arma e la discesa della seconda. |
| `H-guerriero-oggetti-con-modalita-L16.json` | Equipaggiamento → aprire Vendita e Attivazioni degli oggetti, Chiudi tutto e Apri tutto. Ripetere su Classica e al computer. | Vendita sempre aperta, Visiera e Scialle spariscono e ricompaiono. Il pulsante di vendita è alto almeno 44 px su touch. |

### Checklist

1. Rosso prima del fix — sì per i difetti funzionali sopra elencati, eccezioni dichiarate.
2. IT ed EN — sì, tre chiavi per lingua e nomi dei due effetti.
3. Nomi italiani — sì, verificati tiro, registro e note.
4. Slug e ID — sì per Well-Versed. Assicurazione usa i gradi già risolti.
5. Livello — sì, prove dei rilevatori e del controller. Nessuna cancellazione di scelte.
6. Situazioni — sì, le alternative modificano bersagli diversi.
7. Inventario — sì, nessun dato calcolato salvato. Preferenze locali.
8. Desktop e telefono — sì per i test mirati, misure da eseguire.
9. Doppia applicazione — sì, confrontati scudo e runa con le spunte.
10. Report — sì, esito e copertura iniziali aggiornati.
11. Manuali e dati — sì, fonti e casi sopra.
12. Advisor — non applicabile, strumento assente.
13. Estensione ad altri oggetti — non applicabile.
14. Area — sì, file mirati, nessuna suite intera.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, omonimi, chiavi delle copie, esclusione delle alternative e isolamento degli avvisi.

### Verifiche e limiti

- Vitest con minimo un fork e massimo due, un comando per volta. Inventario 47 prove su 9 file in 39,76 s. Scheda e regole 827 prove su 49 file in 76,76 s, comprese 36 prove di PhoneSheet. Il giro intermedio di 51 prove si sovrappone al secondo.
- Dopo il primo giro delle guardie, Vitest su 27 file in 63,49 s, 328/328 incluse le nuove prove sulla scelta differita e sul cumulo in tutte e tre le viste. I conteggi finali sono 38 prove in `PhoneSheet.dom.test.tsx` e 14 in `GearPanelSections.dom.test.tsx`.
- Primo `test:guardie` rosso in 485 s su due controlli di `testoIt.audit.test.ts:292,297`. Il cambio della riga intera in pulsante aveva interrotto il percorso di Acrobazia in `testoIt.percorsi.ts:28` e impediva il montaggio di SkillActionsModal. Ho mantenuto la riga e reso pulsante il nome, con il clic che risale alla riga. Nessuna modifica dei percorsi generati e nessuna nuova eccezione.
- Secondo `test:guardie` verde in 633 s su 113 file, con 6.257 prove superate e 35 saltate. Passano entrambi i controlli sul percorso di Acrobazia e tutti i 13 scenari di testo della scheda nuova.
- `npx.cmd tsc --noEmit -p tsconfig.json` verde, ripetuto a fine modifiche. `npx.cmd eslint --no-ignore` su tutti i TS, TSX e MJS del diff e sul nuovo `MobileSheet.tsx` ha dato zero errori e il solo avviso preesistente Fast Refresh su `DesktopCharacterLayout.tsx:120`. `node --check scripts/qa/avvisi.mjs` e `git diff --check` verdi.
- Nessun browser autorizzato dal brief. Non eseguiti confronto HTML fra basi, misure, build, suite completa, audit autonomi, banco, `tsc -b` o operazioni Git di scrittura. Il server 5199 è rimasto attivo. `check:delegato` imposta tre fork a `scripts/check-delegato.mjs:202`, oltre il limite di due. Verifiche del brief eseguite separatamente.
- Candidato hook — l’accesso CIM è stato negato e la richiesta di autorizzazione non è riuscita. Prima delle guardie ho controllato due volte i tre processi Node con CPU invariata come in `docs/lezioni/shell-comandi.md:24`.
- Candidato strumento — verificare che una pagina aggiunta alla barra mobile abbia uno scenario di testo che la raggiunge davvero, anche con il limite minimo di clic.
- Advisor — nessuna consultazione, strumento assente. Nessuna decisione richiesta.

ESITO: rilievi chiusi 23 su 23 (rifiutati con prova 0, seguiti 0), Provider dei dettagli sì, guardie verdi sì

## Cinetista in Colpi

Sul branch `claude/telefono-nuova`, sopra Predefinita e Correttivo 1, senza commit. I sei casi DOM e i test dell’area sono verdi.

### File e comportamento

- `src/components/desktop/DesktopCharacterLayout.tsx:447-449,470,525` usa il controllo esistente `characterHasImpulses`. Passa alla nuova scheda il pannello Impulsi separato. Nella classica resta dopo le armi e l’iniziativa. Sul computer il percorso resta quello di CharacterTabs.
- `src/components/mobile-nuova/PhoneSheet.tsx:29,47-78,193-195` aggiunge `PhoneStrikes` solo se c’è il pannello. Impulsi è il valore iniziale anche per chi ha accesso tramite dedizione. Armi contiene l’elenco consueto e l’iniziativa di sessione. Le frecce, Home e Fine spostano la selezione. La chiave `pf2e-phone-sheet-pages-strikes` usa la validazione di `mobileSheetTab`, con le sole scelte `impulses` e `weapons`. Nessun dato scritto nel personaggio.
- `src/components/desktop/ImpulsePanel.tsx:46,54-59,262-351` aggiunge la prop facoltativa `blastsFirst`. Un solo blocco costruisce le `BlastCard`. L’interfaccia originale elencava una coppia per elemento, senza selettore comune. Sulla nuova scheda un solo menu sceglie fra gli elementi disponibili e si nasconde se ce n’è uno solo. La scelta iniziale è il primo elemento valido. Le opzioni di mischia, tipo di danno e infusione restano indipendenti per elemento e costo. Cambiando scheda interna si smonta il pannello e le sue opzioni temporanee si azzerano.
- `src/components/mobile-nuova/PhoneSheet.dom.test.tsx:76-82,94-96,115-196` copre le tre viste, la memoria per PG, l’opzione non valida, lo stregone senza impulsi, Taren Voss e una variante di test con Aria e Terra. `docs/MAPPA-APP.md:324` registra il percorso.
- Le voci `tabs.impulses`, `tabs.weapons`, `print.strikes`, `builder.element` e `traits.*` esistono già in entrambi i dizionari. Il nome della carta viene dalla traduzione dell’azione.

Altri lettori controllati: `getImpulseElements`, `ImpulseProficiencyHeader`, `BlastCard`, `computeBlastDamage`, `buildBlastRollData`, `useDiceRoller.openDiceBoxWithImpulse`, `GlobalDiceDisplay`, `MobileCharacterSheet` e `CharacterTabs`.

### Regola e carte

Fonte verificata in *Rage of Elements*, p. 16, e nella descrizione completa di `src/data/pf2e/actions/class/kineticist/elemental-blast.json`. «Add your Strength modifier to the damage roll for a melee Elemental Blast. If you make a 2-action Elemental Blast, you gain a status bonus to the damage roll equal to your Constitution modifier.»

L’attacco è lo stesso contro la CA di una creatura. La seconda carta aggiunge al danno il bonus di stato di Costituzione, soggetto al normale cumulo per tipo. In mischia entrambe includono la Forza. Restano il dado aggiuntivo ogni quattro livelli e i danni doppi sul critico. Il pulsante di ciascuna carta apre la finestra comune con attacco e danno. Nessuna nuova formula.

### Test visti rossi prima del fix

In `PhoneSheet.dom.test.tsx` prima della modifica fallivano «Colpi di Taren», «un solo selettore» e «ricorda Armi». I controlli senza impulsi, sulla classica e sul computer proteggono il comportamento preesistente. Per contare le Esplosioni ho ristretto il selettore a `.blast-card-header` perché la classe `.blast-card` comprende anche altri impulsi con danno. Al primo caricamento il test attende anche il pannello richiesto dalla scheda mobile asincrona.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, compresa la lista finale. Le regole sono in `src/components/mobile-nuova/phone-sheet.css:174-192` sotto 768 px perché riguardano solo la nuova scheda. Riutilizzano la griglia di `.phone-tools` e i colori della barra. Altezza minima dichiarata di 44 px per schede, selettore e pulsanti dei dadi.

| Elemento | 1440 prima e dopo | 375 prima | 375 dopo |
|---|---|---|---|
| `.phone-strike-tabs button` | Assente | Assente | Non misurato, nessun browser |
| `.phone-blast-element select` | Assente | Assente | Non misurato, nessun browser |
| `.blast-dice-btn` sulle Esplosioni | Non misurato, nessun browser | Non misurato, nessun browser | Non misurato, nessun browser |

### Da ricontrollare nel browser

1. A 375 px aprire `scripts/qa/fixtures/utente-taren-voss-kineticist-L5.json` nella nuova scheda italiana con preferenze iniziali. In Colpi verificare Impulsi selezionata e Armi accanto. Prima di «Attacco impulso» devono apparire due carte «Esplosione Elementale», da 1 e 2 azioni. Taren ha solo Aria. Toccare i dadi della prima carta e poi della seconda, chiudendo la finestra tra le due prove. Attesi +12 e 2d6, poi +12 e 2d6+4. Spuntare «Corpo a corpo» su ogni carta e ripetere. Attesi +12 e 2d6+2, poi +12 e 2d6+6. Sotto la competenza verificare «Azioni base» e «Impulsi appresi».
2. Con Taren a 375 px scegliere Armi, passare ad Azioni, tornare in Colpi e ricaricare. Deve restare Armi. Aprire `scripts/qa/fixtures/Q22-stregone-bastone-del-fuoco-L5.json` e toccare Colpi. Atteso Pugno +10 senza sottoschede. Riaprire Taren e verificare Armi.
3. Con Taren a 375 px scegliere Menu → Interfaccia telefono → Classica → Attacco. Attese armi e impulsi insieme con competenza prima delle Esplosioni. A 1440 px aprire Impulsi nella barra del computer. Attese competenza e azioni base prima della coppia di Aria, senza il nuovo selettore. Controllare scorrimento e assenza di tagli alle due larghezze.

### Checklist

1. Rosso iniziale — sì per i nuovi comportamenti, regressioni distinte sopra.
2. Stringhe bilingui — sì, riuso di chiavi IT e EN, entrambe le lingue provate.
3. Nomi italiani — sì, verificato «Esplosione Elementale».
4. Slug e ID — nessun rilevatore nuovo, prove della dedizione incluse.
5. Livello — nessun filtro nuovo, prove delle soglie e dei dadi incluse.
6. Situazionali — non applicabile, nessuna nuova riga.
7. Inventario — non applicabile, scelta locale.
8. Desktop e mobile — sì, DOM delle tre viste, misure da fare.
9. Doppia applicazione — esclusa sulle formule provate per Taren, calcolo comune.
10. Report — file, righe e limiti esplicitati.
11. Manuale — verificati p. 16 e JSON. Nessuna modifica alle regole di danno.
12. Advisor — non disponibile, nessuna consultazione.
13. Estensioni — non applicabile, nessun altro oggetto corretto.
14. Area — sì, 45 file di test.
15. Lettori — controllati fino ai dati della finestra dadi.
16. Collisioni — chiavi per elemento e costo, memoria per PG separata dalla pagina e dalla classica.

### Verifiche e limiti

- Vitest con minimo un fork e massimo due. Sei prove mirate superate in 32,97 s. Giro di area su 45 file in 93,64 s, 781 prove superate e 3 saltate, incluse nel giro le 44 prove di PhoneSheet.
- `npm.cmd run test:guardie` verde in 603 s su 113 file, 6.257 prove superate e 35 saltate. Passano i tre gruppi, incluse le fixture QA e la parità delle traduzioni.
- `npx.cmd tsc --noEmit -p tsconfig.json` e `git diff --check` verdi. `npx.cmd eslint --no-ignore` sui quattro TSX del lotto ha dato zero errori e tre avvisi preesistenti. Fast Refresh in `DesktopCharacterLayout.tsx:120` e dipendenze di `useMemo` in `ImpulsePanel.tsx:116,149`.
- Prove DOM con happy-dom. Il brief richiede prove DOM e non autorizza il browser. Nessuna misura reale, confronto HTML fra basi o tiro grafico 3D. Nessun avvio o arresto del server 5199.
- `check:delegato` impone tre fork in `scripts/check-delegato.mjs:202`. Per rispettare il limite di due i controlli del brief sono separati. Esclusi suite completa, build, audit autonomi, banco e `tsc -b`.
- Candidato hook — se CIM restituisce accesso negato, confrontare due letture della CPU dei processi Node. Prima delle guardie i tre processi avevano CPU invariata. Candidato strumento — rendere configurabile il massimo di due fork in `check:delegato`.
- Nessuna decisione richiesta.

ESITO: scheda Impulsi sì, Esplosioni in cima sì, classica e computer invariati sì, guardie verdi sì

## Correttivo 2

Base `4b0f75524` su `claude/telefono-nuova`. Nessun commit.

- **CI, corretto.** Il QA «i» in `docs/report/fix-testi-regole-qa.md:22,96` sostituisce «WV» con il nome tradotto. R9 in `registro-817.json` richiede tipo e condizioni per evitare di presentare il +1 come universale. Il titolo di `SurvivalHeader.tsx:174,196,218` soddisfa entrambi tramite `saveModifierLabel`. In `qaTestiRicontrollo.test.tsx:96-102` verifico nel solo titolo del distintivo il nome IT/EN e l'assenza di WV. Nessun altro test su `save-modifier-badge`. La prova R9 in `PhoneSheet.dom.test.tsx:621-632` verifica il tipo e i cinque tratti sulle tre salvezze in entrambe le lingue. Rosso riprodotto alla riga 97, poi verdi le tre prove mirate.

- **R20, corretto.** `PhoneSheet.tsx:72-80` lascia la barra fuori dal ripiego e isola il pannello attivo con ChunkBoundary e Suspense. `MobileCharacterSheet.chunk.dom.test.tsx:75-99` rifiuta il caricamento di Armi, visita Azioni, torna a Colpi e riapre Impulsi. Rosso sul ripiego locale mancante, poi verde.

- **R21, corretto.** `scripts/qa/avvisi.mjs:214-236` imposta la dimensione di Q22 e verifica `viewportSize()` prima di ogni registrazione. Un valore diverso interrompe il blocco con le dimensioni attese e ottenute. Prova temporanea su `provaAvvisi` con pagina simulata, inizialmente 375×812. Prima restava 812, poi ha misurato 667 e segnalato un errore simulando una misura di 812.

- **R22, corretto.** `scripts/qa/lib.mjs:478-502` visita Impulsi e Armi quando esiste la barra, attende il rispettivo pannello e ripristina la scelta in `finally`. Il percorso è comune a `dumpTabs` e agli avvisi. Prova temporanea con `dumpTabs` sul DOM di Taren tramite un adattatore per i comandi Playwright. Prima c'era solo «Colpi», dopo compaiono «Colpi · Impulsi» con Esplosione Elementale e «Colpi · Armi» con Pugno. Tornando a Colpi da entrambe le selezioni iniziali la scelta è rimasta quella di partenza. Le tre prove temporanee sono state rimosse dopo il riscontro.

- **N1, corretto.** `ImpulsePanel.tsx:53-62,204-208,267-278` recupera l'elemento, ripiega sul primo disponibile se manca e ritrova il precedente quando torna disponibile. La nuova scheda resta l'unica a filtrare le carte per elemento.

- **N2, corretto.** `CombatColumn.tsx:88-92` e `PhoneSheet.tsx:107` riservano il pulsante nativo alla pagina Abilità della nuova scheda. Sul computer il nome torna uno span, fuori dagli effetti dei pulsanti e dall'ordine di Tab. La riga resta cliccabile. `PhoneSheet.dom.test.tsx:368-373` prima trovava un pulsante, ora apre le azioni dal testo. Nessuna modifica CSS.

- **N3, corretto.** `DesktopCharacterLayout.tsx:467,558` usa lo stesso alias di ChunkSuspense degli altri moduli e ripristina il confine al cambio di PG. In `MobileCharacterSheet.chunk.dom.test.tsx:101-116` il caricamento rifiutato dentro MobileSheet prima sostituiva il controller con il ripiego della rotta. Ora il controller resta montato. Il ripiego è silenzioso, con avviso globale come gli altri ChunkSuspense.

- **Memoria richiesta, corretta.** `desktop/impulses/useBlastPreferences.ts:9-81` valida e salva `pf2e-blast-preferences`, un elenco ordinato di coppie ID e preferenze. Solo un gesto del giocatore aggiorna la voce e la porta in fondo, fino a 30 PG. Una carta per elemento e versione conserva mischia, tipo di danno e opzioni di infusione, compresi passo di Vigorosa e spunta situazionale. Posture ed effetti restano sui percorsi esistenti. `ImpulsePanel.tsx:207-261` usa un solo tipo di danno per il selettore e ne ricava l'eventuale infusione. Il livello e i talenti limitano l'uso senza cancellare la preferenza. Nessuna modifica al salvataggio o al cloud. `PhoneSheet.dom.test.tsx:114-225` ha riprodotto il ritorno ad Aria, il passaggio di Terra al secondo PG e il mancato ricambio dei 30 PG. Tutte e tre le prove sono diventate verdi.

**Altri lettori controllati:** `getFeatModifiers` e `saveModifierLabel` alimentano SurvivalHeader, MobileCharacterSheet e Stato. `sheetPanels.tsx` carica Armi e Impulsi separatamente. `getImpulseElements`, `getBlastFeatAccess` e `resolveBlastInfusion` determinano le scelte applicabili. `BlastCard`, `computeBlastDamage` e `buildBlastRollData` usano la stessa scelta valida per carta e tiro. Il percorso della preferenza è in `docs/MAPPA-APP.md` §2.3. L'unico cambiamento funzionale richiesto sul computer è ricordare le opzioni delle Esplosioni.

### Test visti rossi prima del fix

- `qaTestiRicontrollo.test.tsx` — «il distintivo porta il nome del talento nella lingua scelta, non la sigla». Il codice del distintivo non cambia.
- `MobileCharacterSheet.chunk.dom.test.tsx` — «Armi non disponibile» e «se manca MobileSheet». Per il secondo caso il primo tentativo produceva un errore del mock Vitest. Con un modulo lazy rifiutato dentro la scheda il rosso effettivo è la scomparsa di `.mobile-sheet-host`.
- `PhoneSheet.dom.test.tsx` — «sul computer il nome resta testo», «mantiene elemento, versioni e tiro», «separa i PG» e «ignora dati corrotti». Nella variante di Taren con Terra e Infusione acquisita al 4°, al livello 3 la carta da un'azione in mischia invia 1d8+2 contundente. Tornando al livello 5 ritrova Tagliente e Vigorosa al terzo attacco, 2d8+6. La prova verifica anche che la lettura al livello basso lasci intatto lo storage.
- R21 e R22 — riscontri temporanei descritti sopra, prima rossi e poi verdi. Nessuna sonda rimasta nel worktree.

### Da ricontrollare nel browser

Usare un profilo QA pulito, la lingua italiana e le fixture in `scripts/qa/fixtures/`. Fare le modifiche di portale solo su una copia di prova, perché il costruttore sostituisce le scelte incompatibili.

1. A 375 px aprire `utente-taren-voss-kineticist-L5.json` nella nuova scheda, Colpi → Impulsi. Sulla prima Esplosione scegliere Tipo di danno → Perforante, attivare Corpo a corpo e scegliere Infusione (mischia) → Agile. Sulla seconda scegliere Tagliente, lasciare Corpo a corpo spento e scegliere l'opzione Da lancio in Infusione (distanza). Passare ad Armi, poi Impulsi, Azioni, Colpi e ricaricare. Devono rimanere le due combinazioni. I dadi delle due carte devono indicare rispettivamente +12 e 2d6+2, +12 e 2d6+6.
2. Nello stesso profilo aprire `E-cineta-weapon-infusion-L5.json` → Colpi → Impulsi. Entrambe le carte di Aria partono con Elettricità, Corpo a corpo spento e Nessuna. Riaprire Taren e verificare le due scelte del passo 1. Menu → Interfaccia telefono → Classica → Attacco, poi a 1440 px Impulsi. Le carte conservano i valori del passo 1 anche dopo la ricarica. Al computer togliere Corpo a corpo sulla prima carta e ritornare alla nuova scheda a 375 px. La prima resta Perforante a distanza, la seconda resta Tagliente con Da lancio.
3. Sulla copia di Taren, a 375 px nella nuova scheda, Altro → Creazione e livelli → livello 1 → Portale cinetico → Doppio portale → Accetta. Lasciare Aria come primo elemento. Elemento 2 → Terra → Accetta. Tornare a Colpi → Impulsi, scegliere Terra e sulla prima carta scegliere Tagliente, Corpo a corpo, Agile. Dopo Armi → Impulsi e ricarica devono restare Terra e le due carte da 1 e 2 azioni. La prima indica 2d8+2, la seconda 2d8+4. Tornando ad Aria si ritrovano le opzioni del passo 2.
4. A 1440 px su `Q22-stregone-bastone-del-fuoco-L5.json` passare col mouse su Acrobazia. Il testo resta fermo e il clic apre le azioni dell'abilità. A 375 px Altro → Abilità → Atletica deve aprire le azioni anche da tastiera. Nel giro avvisi di Q22 controllare a 375×667 e 375×812 che il centro del pulsante di ripristino degli slot in fondo a Magia resti raggiungibile.

### Checklist

1. Sì, rossi elencati sopra.
2. Sì, distintivo IT/EN. Nessuna nuova stringa UI.
3. Sì, le scelte salvate usano i selettori localizzati esistenti.
4. Nessun rilevatore nuovo. R9 copre slug e ID, i test di kineticistBlast coprono i talenti.
5. Sì, Infusione a 5 → 3 → 5 e perdita temporanea del secondo elemento.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, le preferenze non entrano nel personaggio o nell'inventario.
8. Sì, tre interfacce nel DOM. Misure reali da ricontrollare.
9. Sì, gli effetti restano calcolati una volta con resolveBlastInfusion e computeBlastDamage.
10. Sì, esiti confrontati con le prove e i file del diff.
11. Non applicabile, nessuna regola modificata. La fonte di Well-Versed resta quella riportata nel correttivo precedente.
12. Non applicabile. Advisor non disponibile, nessuna consultazione.
13. Non applicabile, nessuna estensione ad altri oggetti.
14. Sì, prove di area e prova della CI incluse.
15. Sì, lettori e tiro controllati come indicato sopra.
16. Sì, chiave dedicata, ID distinti e limite di 30 PG per ultima modifica. Le chiavi delle carte distinguono elemento e numero di azioni.

### Comandi e limiti

- Vitest con minimo un fork e massimo due, 64 file superati in 130,99 s, 4.529 prove superate e 35 saltate. Inclusi `qaTestiRicontrollo.test.tsx` (7), `PhoneSheet.dom.test.tsx` (48), `MobileCharacterSheet.chunk.dom.test.tsx` (4) e `qaFixtures.test.ts`.
- `npm.cmd run test:guardie` verde in 639 s, 113 file, 6.257 prove superate e 35 saltate. Gruppo principale 96/96, controlli integrati 14/14, isolati 3/3. Dati generati invariati.
- `npx.cmd tsc --noEmit -p tsconfig.json` verde. `npx.cmd eslint --no-ignore` sui dieci file TS, TSX e MJS dà zero errori e i tre avvisi preesistenti di Fast Refresh in `DesktopCharacterLayout.tsx:120` e dipendenze di useMemo in `ImpulsePanel.tsx:111,134`. `node --check` sui due MJS e `git diff --check` verdi.
- Nessun CSS modificato. Letta la lista in CSS-MAPPA. Prove DOM con happy-dom, senza browser, misure reali o interventi sul server 5199. Il giro Playwright degli avvisi richiede la build QA. Nessun rilancio della CI remota, suite completa, build, banco, audit autonomo o `tsc -b`. Il comando `check:delegato` impone tre fork a `scripts/check-delegato.mjs:202`. Per rispettare il limite del brief ho eseguito separatamente i controlli richiesti.
- Candidato hook — se CIM è negato, confrontare due letture della CPU dei processi Node. Prima delle guardie la CPU dei tre processi era invariata. Candidato strumento — consentire un massimo di due fork in `check:delegato`.
- Nessuna decisione richiesta.

ESITO: punti chiusi 8 su 8 (rifiutati con prova 0), test della CI verde sì, memoria delle Esplosioni sì, guardie verdi sì

## Correttivo 3

Sul ramo `claude/telefono-nuova`, base `76604321f`, senza commit.

**N4 chiuso.** In `useBlastPreferences.ts` il passo di Vigorosa e la spunta situazionale restano in React per carta fino allo smontaggio del pannello. La lettura ignora entrambi i campi delle vecchie preferenze. Cambiarli da soli non scrive sul dispositivo. Restano elemento, tipo di danno, corpo a corpo e infusione. Per decisione del coordinatore questo sostituisce l'attesa del correttivo 2 sul terzo attacco.

**R23 chiuso.** `useBlastPreferences.ts` applica la stessa modifica alla vista locale e alle preferenze appena rilette. La scelta dell'elemento conserva le carte. Cambiare un campo della carta conserva gli altri campi, le altre versioni e l'elemento scelto nell'altra scheda. Nessun cambio automatico di elemento nella scheda già aperta.

**Altre chiavi.** In `useGearSections.ts` la stessa correzione per `pf2e-gear-collapsed` conserva le altre sezioni e i contenitori. Conta il comando mostrato, quindi due «Chiudi» lasciano chiuso. «Chiudi tutto» e «Apri tutto» riguardano tutte le sezioni. La pulizia al clic scarta i contenitori scomparsi tra quelli già noti alla scheda. `pf2e-phone-sheet-pages` e `pf2e-phone-sheet-pages-strikes` contengono ciascuna un solo valore per PG. In `mobileSheetTab.ts` la funzione `rememberTab` rilegge la chiave e sostituisce solo la coppia del PG. Nessuna modifica necessaria.

Altri lettori controllati: `ImpulsePanel` e `BlastCard` su desktop, classica e nuova, `resolveBlastInfusion`, `computeBlastDamage` e `buildBlastRollData` fino a `pendingImpulseData`. `GearPanel` legge sezioni e contenitori. `PhoneSheet` e `PhoneStrikes` leggono le due chiavi delle pagine.

### Test visti rossi prima del fix

- `PhoneSheet.dom.test.tsx` — «separa i PG», «al rimontaggio conserva Backswing» e «ignora passo e spunta già presenti». Prima tornavano passo 2 e spunta attiva. Dopo, Terra in mischia con Tagliente e Vigorosa passa da 2d8+6 sul terzo attacco a 2d8+2 al rimontaggio. Backswing perde il +1 e la vecchia spunta di Volley resta spenta. Gruppo memoria verde, 5/5.
- `PhoneSheet.dom.test.tsx` — «due schede conservano le modifiche a versioni, elementi e campi diversi». Due pannelli montati insieme sullo stesso PG. Prima tornava Aria invece di Terra. Dopo restano Terra con Perforante e le due scelte di Aria, Tagliente in mischia e Da lancio.
- `GearPanelSections.dom.test.tsx` — «due schede conservano le modifiche a sezioni e contenitori diversi» e «una scheda con inventario precedente». Prima riappariva Mantello o spariva Libro dopo la scrittura dell'altra scheda simulata nello storage.

### Checklist

1. Sì, sei casi rossi prima delle rispettive correzioni, poi verdi.
2. Non applicabile, nessuna nuova stringa.
3. Sì, selettori e controlli esistenti provati in italiano.
4. Non applicabile, nessun rilevatore di talenti o oggetti modificato.
5. Sì, provato il ritorno dell'infusione dopo il passaggio 5 → 3 → 5.
6. Sì, nessuna riga aggiunta. La spunta cambia il tiro solo quando è attiva.
7. Sì, nessuna scrittura sul PG o sugli oggetti.
8. Sì, test DOM di desktop e delle due viste telefono. Nessun CSS o layout modificato.
9. Sì, i calcoli restano in `resolveBlastInfusion` e `computeBlastDamage`. Verificati i dati del tiro.
10. Sì, verificati il diff e i risultati delle prove.
11. Non applicabile, cambia solo la durata della memoria dell'interfaccia. Le regole di gioco restano invariate.
12. Non applicabile. Advisor non disponibile, nessuna consultazione.
13. Non applicabile, nessuna estensione a oggetti o talenti.
14. Sì, test di Impulsi, inventario, navigazione e lettori collegati.
15. Sì, lettori elencati sopra.
16. Sì, provati due stati distinti sullo stesso storage, più PG, limite di 30 e vecchie preferenze.

### Da ricontrollare nel browser

Con `scripts/qa/fixtures/utente-taren-voss-kineticist-L5.json` in italiano, in due schede dello stesso profilo pulito, a 375 px in Colpi → Impulsi oppure a 1440 px in Impulsi, aprire entrambe prima del primo clic.

1. Nella prima scegliere Tagliente per una azione. Nella seconda scegliere Da lancio per due azioni. Ricaricare e verificare entrambe le scelte. Attivare Corpo a corpo per entrambe, scegliere Vigorosa e 3°+ attacco sulla prima, Colpo di ritorno e «dopo un mancato» sulla seconda. Ricaricare. Devono restare Tagliente, Corpo a corpo e i due tratti. Sulla prima si legge 1° attacco con 2d6+2, sulla seconda la spunta è spenta e l'attacco vale +12.
2. Aprire Altro → Equipaggiamento a 375 px o Equipaggiamento a 1440 px in entrambe le schede. Nella prima aprire Zaino sotto Riposto, nella seconda chiudere Pronto. Ricaricare. Pronto resta chiuso, Torcia e Corda sono visibili nello Zaino aperto.

### Comandi e limiti

- Vitest con minimo un fork e massimo due, 47 file verdi in 147,43 s, 4.245 prove superate e 35 saltate. Incluse le 51 di `PhoneSheet.dom.test.tsx`, le 16 di `GearPanelSections.dom.test.tsx` e le fixture QA.
- `npx.cmd eslint` sui quattro file TS e TSX modificati e `npx.cmd tsc --noEmit -p tsconfig.json` verdi.
- test:guardie: verde in 768 s, 113 file, 6.257 prove superate e 35 saltate. Gruppo principale 96/96, controlli integrati 14/14 e isolati 3/3. Avvisi su `@weapon.system.damage.dice` in `testoIt.audit.test.ts`, senza fallimenti. Dati generati invariati. `git diff --check` verde.
- Nessun browser reale. Le prove DOM simulano scritture successive da stati iniziali diversi. La rilettura di localStorage non rende atomiche due scritture esattamente simultanee. Per lo stesso campo vale l'ultima scrittura.
- Nessuna suite completa, build, CI, audit separato o `tsc -b`. Il comando `check:delegato` fissa tre fork in `scripts/check-delegato.mjs:202`. Per rispettare il limite di due ho eseguito i controlli del brief separatamente. Nessun intervento sul server 5199.
- Candidato hook — se CIM è negato, confrontare due letture della CPU dei processi Node. Prima delle guardie i tre processi erano invariati. Candidato strumento — prova con due istanze per chiavi di preferenze strutturate condivise tra schede.
- Nessuna decisione richiesta.

ESITO: N4 chiuso sì, R23 chiuso sì, altre chiavi sistemate 1, guardie verdi sì

## Correttivo 4

R17 sulla base `9a558419d` del ramo `claude/telefono-nuova`, senza commit.

In `src/components/desktop/gear/useGearSections.ts` ogni pannello tiene in memoria le chiavi dei contenitori comparsi nell'inventario del PG, anche se chiusi. L'insieme parte dalle aperture caricate al montaggio per ripulire anche preferenze obsolete come «Venduto» (B1). Al clic, le chiavi note e ora assenti vengono tolte sia dallo stato locale sia dalle preferenze rilette dal dispositivo. Si conservano le chiavi sconosciute comparse nel frattempo nell'altra scheda (R23). Nessuna scrittura al solo cambio d'inventario.

Altri lettori controllati: `GearPanel.tsx` crea un nuovo `CharacterGear` al cambio di PG, passa le chiavi da `getInventoryContainers` e `itemKey` e legge `expandedContainers` per mostrare il contenuto. Il pannello è condiviso da desktop e telefono. La chiave `pf2e-gear-collapsed` ha un solo lettore in produzione.

### Test visti rossi prima del fix

`src/components/desktop/GearPanelSections.dom.test.tsx` › «al clic scarta il Sacco eliminato nella seconda scheda anche se aperto solo nella prima». Due pannelli React montati insieme sullo stesso PG e sullo stesso storage. Il primo apre il Sacco e il secondo lo elimina con «Elimina contenitore». Prima della correzione, dopo «Chiudi Pronto» e di nuovo dopo «Chiudi Indossato», restava `["Sacco"]`. Rimontando il pannello con l'inventario iniziale mancava il pulsante «Apri Sacco». Le altre 16 prove passavano. Dopo la correzione la preferenza resta intatta fino al primo clic, poi è vuota a entrambi i controlli e il Sacco ricompare chiuso. File verde, 17/17.

### Checklist

1. Sì, la nuova prova è fallita sui due clic e al rimontaggio prima del fix.
2. Non applicabile, nessuna nuova stringa nell'interfaccia.
3. Sì, comandi verificati in italiano.
4. Non applicabile, invariata l'identificazione degli oggetti.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, pannello situazionale invariato.
7. Sì, il nuovo insieme resta in memoria nel pannello e non entra nel PG.
8. Sì, pannello condiviso e test DOM di desktop e delle due viste telefono. Nessuna modifica di aspetto.
9. Non applicabile, nessun effetto di gioco.
10. Sì, controllati il diff e i risultati delle prove.
11. Non applicabile, cambia solo la memoria dell'interfaccia.
12. Non applicabile. Advisor non disponibile, nessuna consultazione.
13. Non applicabile, nessuna estensione a regole di altri oggetti.
14. Sì, verificati i test di inventario, preferenze, navigazione e lettori collegati.
15. Sì, lettori elencati sopra.
16. Sì, due pannelli sullo stesso PG, contenitore nuovo nell'altra scheda, fusioni su sezioni distinte e limite degli ultimi 30 PG.

### Comandi e limiti

- Vitest con minimo un fork e massimo due, 40 file verdi in 120,58 s, 3.951 prove superate e 32 saltate nelle fixture QA. Incluse le 17 prove di `GearPanelSections.dom.test.tsx` (R17, R23 e B1) e le 51 di `PhoneSheet.dom.test.tsx` (incluse le Esplosioni di R23).
- test:guardie: verde in 686 s con `npm.cmd run test:guardie`. Gruppo principale 96/96, audit integrato 14/14, isolati 3/3. In totale 6.257 prove superate e 35 saltate. Dati generati invariati.
- `npx.cmd eslint` sul hook e sul test DOM, `npx.cmd tsc --noEmit -p tsconfig.json` e `git diff --check` verdi.
- Nessun browser reale. La prova in happy-dom copre clic successivi con storage condiviso. Due scritture esattamente contemporanee restano fuori dalla prova.
- Nessuna suite completa, build, CI, audit separato o `tsc -b`. Eseguiti separatamente i controlli del brief perché `scripts/check-delegato.mjs:202` imposta tre fork.
- Candidato hook — se CIM è negato, confrontare due letture della CPU di Node. Prima delle guardie i tre processi avevano valori invariati.
- Nessuna decisione richiesta.

ESITO: R17 chiuso sì, guardie verdi sì
