# Più spazio nella nuova scheda da telefono

## Esito

Completati testata, inventario, verifica di classica e desktop e mappa CSS. La nuova scheda guadagna 100 px durante lo scorrimento. Il primo oggetto sale di 360 px. Ramo `claude/telefono-spazio`, base `beedc8066`. Nessun commit. Durante il lavoro `lavoro/migliorie-6` è avanzato a `17da11fc4`, senza sovrapposizioni sui file del lotto.

## File e comportamento

- In `PhoneSheet.tsx` conta lo scorrimento della sezione corrente. Dopo 12 px in discesa si chiudono nome e tiri. In salita o in cima si riaprono. Una nuova pagina parte con la testata intera. A fondo lista il browser può ridurre da solo la posizione di scorrimento durante l’animazione. Questo movimento non deve riaprire la testata.
- In `PhoneVitals.tsx` i PF aprono la gestione esistente. La CA era un testo senza azione. Ho scelto Stato come destinazione del pulsante perché contiene le spunte per la CA e Difesa. Se si è già lì, si torna all’inizio di Stato.
- `DesktopCharacterLayout.tsx` attiva `compactTools` in `GearPanel.tsx` solo per la nuova scheda. Un solo `details` contiene Valuta, Investiti con il comando collettivo e le frecce di `MobileInventoryOrder` da `MobileSheetControls.tsx`. Ingombro e oggetti restano fuori. `phone.gearTools` è in entrambi i dizionari. La classica mantiene il riordino separato.
- Aggiornata la riga della nuova scheda in `docs/CSS-MAPPA.md` con le altezze e i cinque fogli condivisi.

Altri lettori controllati: `MobileCharacterSheet`, `SurvivalHeader`, `SituationalEffectsPanel`, `DefensePanel`, `CurrencyEditor`, `BulkTracker`, `useGearSections` e la sezione desktop di Equipaggiamento. Nessuna modifica alle statistiche o al salvataggio del PG.

## Test visti rossi prima del fix

In `src/components/mobile-nuova/PhoneSheet.dom.test.tsx` fallivano «compatta la testata in discesa», «dalla riga compatta apre i PF» e «raggruppa valuta, investiti e riordino». Per simulare il fondo in happy-dom ho specificato le dimensioni, che il DOM di test non calcola. Nel test esistente «riordina anche oggetti non impugnati» cambia il clic iniziale, perché ora si aprono i tre comandi insieme. Restano le stesse attese sull’ordine del Bastone e di Riserva.

## Misure CSS

Letto `docs/CSS-MAPPA.md`, compresa la lista «Prima di toccare un CSS». Regole in `src/components/mobile-nuova/phone-sheet.css` perché la testata e le distanze ridotte fra i blocchi di Equipaggiamento riguardano solo la nuova interfaccia sotto 768 px. Misure con Chromium e `getBoundingClientRect()` su `BP3-ladro-ingannare-oggetti-L5.json`, IT ed EN, a 375×812. Dimensioni in px.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.phone-header` in cima / scorrendo | assente | assente | 375×159 / 375×159 | 375×159 / 375×59 |
| `.phone-hp` e `.phone-ac` | assenti | assenti | 181×50 e 72×50 | 181×50 e 72×50 |
| `.mobile-sheet-content` in cima / scorrendo | assente | assente | 375×589 / 375×589 | 375×589 / 375×689 |
| `.phone-dock` | assente | assente | 375×64 | 375×64 |
| `.phone-gear-tools` chiuso / aperto | assente | assente | assente | 355×44 / 355×489 |
| `.gear-panel` all’ingresso | solo confronto visivo | 932×881 | 355×908 | 355×578 |
| Prima `.gear-item` | fuori campo | 854×38 a y=1012 | 335×57 a y=946 | 335×57 a y=586 |

La barra inferiore comincia a y=748. Le due righe di Pronto sono ora interamente visibili. La descrizione di Afferrare si apre in una finestra di 375×812. Il testo scorre separatamente in 375×739, fino a 61 px in italiano e 39 in inglese, prima e dopo.

Nel passaggio al fondo di Colpi, altezze campionate sui fotogrammi 159 → 151 → 133 → 112 → 95 → 83 → 74 → 67 → 63 → 61 → 59 px. La posizione del fondo passa da 339 a 239 px senza inversioni. Con la stessa lista a 375×1100, che entra tutta dopo la riduzione, `::before` lascia 16 px di scorrimento per tornare su. Verificato il ritorno a 159 px. Il selettore dei dadi liberi si apre interamente.

Per la classica su BP3 il brief riporta 111 px in alto e 701 px al centro. La replica in Chromium dopo la modifica misura rispettivamente 112 e 700 px. Il confronto visivo prima/dopo su classica e desktop è quello del kit con `A-guerriero-rune-incorporate-L5.json`. Attacchi, Equipaggiamento e dettaglio oggetto sono identici a 375 e 1440. Invariati anche Colpi e Azioni della nuova in cima. Solo `telefono-gear@375` differisce (39,402% dei pixel), nella fascia tra il pulsante di ritorno e la barra. Nessun overflow orizzontale. A 1440 e sulla classica le misure numeriche del DOM sono state prese solo dopo.

## Comandi eseguiti

- `npm.cmd run generate:pf2e-data` riuscito. Vite sulla porta 5196 riavviato dopo le modifiche, poi chiuso con `q`. Contesti Chromium senza login chiusi in `finally`.
- `scripts/qa/scatti.mjs salva` prima e dopo, 9 scatti per giro. `confronta` ha restituito 1 per la sola differenza prevista, controllata nell’immagine. Usato il modulo PNG di pngjs già incluso in Playwright mediante una riesportazione nello scratchpad, dopo il diniego del download separato. Nessuna dipendenza aggiunta al progetto.
- Script Playwright nello scratchpad con `lib.mjs`, misure e tocchi BP3 in IT ed EN, nessun errore di pagina. Conferma misure desktop e classica con `eseguiGiro`.
- ESLint sugli otto file TS/TSX, zero errori e l’avviso Fast Refresh già presente in `DesktopCharacterLayout.tsx:120`.
- `node node_modules/vitest/vitest.mjs run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file di scheda, controller, inventario, avvisi e stili collegati, incluse le fixture QA. Verdi 40 file in 102,29 s, 3.907 prove superate e 32 saltate nelle fixture. Compresi i nuovi controlli sul fondo della lista e sulla riapertura di Pronto dopo «Chiudi tutto».
- test:guardie: verde in 656 s con `npm.cmd run test:guardie`. Gruppo principale 96/96, audit integrato 14/14 e isolati 3/3. Totale 6.257 prove superate e 35 saltate. Avvisi su variabili di formula mancanti, tra cui `@weapon.system.damage.dice`, senza fallimenti.
- Controllo di consegna verde con `node …/spazio/check-delegato-2.mjs --base lavoro/migliorie-6 --no-tsc --allow …` sugli 11 file del lotto. Copia di `scripts/check-delegato.mjs` nello scratchpad con percorsi adattati al worktree e Vitest limitato a due fork sia per le fixture che per i test vicini. L’originale imposta tre fork. Verdi area, residui, stili, report, parità EN/IT, dati, lint, fixture e 6 file di test vicini.
- Controllo mirato con l’API TypeScript, opzioni da `tsconfig.json`, zero diagnostiche sintattiche e semantiche sugli otto file TS/TSX modificati. `git diff --check` pulito.

## Da ricontrollare nel browser

Tutti i casi usano `scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json`, profilo senza preferenze. Sul telefono impostare 375×812. Per ripetere in inglese scegliere Altro → Cambia lingua e tornare a Strikes.

1. Colpi → scorrere fino al Bastone del Fuoco (Superiore). Restano PF 58/58, CA 21 e Velocità 7,5 m (25 ft). Toccare PF, chiudere. Risalire di almeno 12 px. Ritornano Tempra +9, Riflessi +13, Volontà +11 e Percezione +11. Scendere e toccare CA → Stato.
2. Altro → Equipaggiamento. Prima di scorrere si leggono per intero la Bacchetta e la Pergamena sotto Pronto (2). Aprire «Valuta · Investiti · Riordina». Si vedono 15 MO, 0 / 10 e le frecce di riordino. Richiudere. In inglese la riga è «Currency · Invested · Reorder».
3. Azioni → scorrere fino ad Afferrare → aprire e scorrere la descrizione fino in fondo → chiudere. Il corpo della finestra scorre indipendentemente da Azioni. Il titolo inglese è Grapple.
4. A 375 px in Classica → Equipaggiamento e a 1440×900 in Equipaggiamento, Valuta e Investiti sono direttamente nel pannello. Solo sulla classica è presente Riordina inventario separato.

## Checklist

1. Sì, tre rossi funzionali prima delle modifiche. I due controlli di compatibilità sono prove di regressione.
2. Sì, etichetta IT ed EN verificata in Chromium.
3. Sì, etichette italiane e velocità in metri.
4. Non applicabile, nessun rilevatore di talenti od oggetti.
5. Non applicabile, livelli e scelte invariati.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, lo stato della testata e del gruppo resta locale.
8. Sì, confronto delle tre interfacce alle larghezze richieste.
9. Non applicabile, nessuna nuova applicazione di effetti.
10. Sì, misure e percorsi verificati sugli scatti e sul codice.
11. Non applicabile, nessuna regola di gioco modificata.
12. Non applicabile, strumento Advisor assente.
13. Non applicabile, nessuna estensione ad altri oggetti.
14. Sì, ricerca per componenti e selettori e prove mirate dell’area.
15. Sì, lettori indicati sopra.
16. Sì, un solo gruppo di comandi e nessuna nuova chiave di memoria.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Non verificato

Nessuna suite completa, build, CI, verifica globale `tsc -b`, audit autonomo o banco. Il QA usa Chromium con emulazione touch, senza telefono fisico, sessione GM o tastiera virtuale. Per il confronto visivo della classica e del desktop vale il campione di tre viste del kit. Nessun confronto HTML fra due basi.

## Decisioni richieste

Nessuna.

## Note operative

- Candidato hook — se CIM restituisce accesso negato, confrontare più letture di `Get-Process node` prima delle guardie. In caso di CSS vecchio nel worktree, riavviare Vite e verificare il selettore servito.
- Candidato strumento — aggiungere a `check:delegato` il limite di due fork anche per i test vicini.

ESITO: punti fatti 4 su 4, guardie verdi sì

## Correttivo 1

Ramo `claude/telefono-spazio`, punta iniziale `986c2f975`, base della PR `beedc8066`. Nessun commit. I percorsi dei componenti sono relativi a `src/components/`.

### Test visti rossi prima del fix

- `mobile-nuova/PhoneSheet.dom.test.tsx` ha dato cinque rossi. La testata si chiudeva con i dadi aperti e restava chiusa al fuoco sui tiri. La CA era priva di nome esplicito. «Raggruppa valuta» e «riordina anche oggetti non impugnati» cercavano il nuovo pulsante. Ho aggiornato i passi di queste due prove perché il comando collettivo ora è autonomo e per spostare un oggetto si apre anche il riordino. Restano le attese sull’ordine di Bastone e Riserva e sulla riapertura di Pronto.
- `desktop/GearPanelSections.dom.test.tsx` ha dato tre rossi. Con 40 oggetti mancava il riordino richiudibile. Con zero o un oggetto restava «Riordina».
- `mobile/MobileCharacterSheet.nav.dom.test.tsx` ha superato sulla punta iniziale «nella classica il riordino resta autonomo anche con un solo oggetto». Per verificarne la sensibilità ho attivato temporaneamente `inline` di default in `MobileSheetControls.tsx`. La prova è fallita per l’assenza del `details`. Ho poi rimosso la variante inline. Il rosso della classica è una regressione simulata.

### Interventi e prove

- **B1.** In `mobile-nuova/PhoneSheet.tsx` la testata resta intera mentre è aperto il pannello dei dadi liberi. Il giocatore può ancora scegliere il dado e il componente condiviso non cambia. La prova DOM scorre con il pannello aperto, lo chiude e verifica che al successivo scorrimento la testata torni a ridursi.
- **B4.** In `mobile-nuova/PhoneSheet.tsx` e `mobile-nuova/phone-sheet.css` le righe compresse rimangono nell’ordine di Tab e nell’albero accessibile. L’opacità e il blocco dei clic evitano bersagli invisibili. Il fuoco nelle righe le riapre e, finché è visibile da tastiera, impedisce di comprimerle. Prova DOM su Tempra e Menu.
- **C1.** In `mobile-nuova/phone-sheet.css` l’opacità segue la riduzione della griglia per 180 ms. La riapertura da tastiera e la modalità di movimento ridotto sono immediate.
- **C3.** In `mobile-nuova/PhoneVitals.tsx` il nome della CA usa lo stesso valore mostrato e include la destinazione Stato. In `mobile-nuova/phone-sheet.css` i pulsanti dei parametri vitali hanno lo stesso stato premuto dei tiri. Il test DOM verifica «CA 20 · Stato» e l’apertura di Difesa. Come richiesto, nessun intervento su Safari e nessuna verifica su iOS.
- **B2.** In `desktop/GearPanel.tsx` e `mobile/MobileSheetControls.tsx` il riordino riusa il `details` della classica. Si richiude quando si chiudono gli strumenti. La prova DOM apre Valuta, poi tutte le 40 righe e di nuovo Valuta da sola.
- **B3.** In `desktop/GearPanel.tsx`, `mobile-nuova/phone-sheet.css` e `src/i18n/{it,en}.ts` il pulsante degli strumenti mostra monete per taglio e limite degli investiti. Il comando collettivo gli sta accanto, sempre raggiungibile. La prova DOM chiude e riapre le sezioni direttamente, poi aggiunge 1 MO e controlla che il riepilogo passi da 15 a 16 mo.
- **C2.** In `desktop/GearPanel.tsx` la nuova scheda mostra il riordino e lo nomina solo da due voci in su. Prove DOM con zero e un oggetto e confronto sulla classica con un oggetto.

Altri lettori controllati: `DesktopCharacterLayout`, `MobileCharacterSheet`, `FreeDiceRoller`, `CurrencyEditor`, `useGearSections`, `formatCurrency`, `PhoneVitals` e la linguetta desktop. Nessuna modifica al salvataggio o al calcolo delle statistiche.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, compresa la lista «Prima di toccare un CSS». Regole in `src/components/mobile-nuova/phone-sheet.css` perché sia le righe comprimibili sia il gruppo compatto di Equipaggiamento appartengono solo alla nuova interfaccia sotto i 768 px. Misure in px con Chromium e `getBoundingClientRect()` sulla fixture `BP3-ladro-ingannare-oggetti-L5.json`, a 375×812 in italiano e inglese. A 1440×900 è attivo il desktop.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.phone-header` in cima / scorrendo | assente | assente | 375×159 / 375×59 | 375×159 / 375×59 |
| `.mobile-sheet-content` in cima / scorrendo | assente | assente | 375×589 / 375×689 | 375×589 / 375×689 |
| `.phone-hp` e `.phone-ac` | assenti | assenti | 181×50 e 72×50 | 181×50 e 72×50 |
| `.phone-dock` | assente | assente | 375×64 | 375×64 |
| `.phone-gear-tools` chiuso / Valuta aperta | assente | assente | 355×44 / 355×489 | 355×44 / 355×251 |
| `.phone-gear-tools` con riordino aperto | assente | assente | 355×489 | 355×446 |
| `.gear-panel` all’ingresso | 932×881 | 932×881 | 355×578 | 355×578 |
| Prima `.gear-item` all’ingresso | 854×38 a y=1012 | 854×38 a y=1012 | 335×57 a y=586 | 335×57 a y=586 |
| Prima `.gear-item` con Valuta aperta | 854×38 a y=1012 | 854×38 a y=1012 | 335×57 a y=1031 | 335×57 a y=792 |
| Classica, `.gear-panel` / prima `.gear-item` | assente | assente | 351×908 / 331×57 a y=849 | 351×908 / 331×57 a y=849 |

Sulla classica il contenuto resta 375×700 a y=112. Le misure iniziali degli strumenti e del pannello della nuova riprendono il rilievo della PR, confermato dalle coordinate del primo oggetto e dall’altezza del contenuto. I pulsanti della nuova in italiano misurano 261×44 e 86×44. Per valori lunghi la riga può crescere per mostrare tutti i tagli.

In cima le due righe di Pronto restano interamente visibili. Il fondo di Colpi passa da 339 a 239 px senza inversioni. Nei fotogrammi a 159, 133, 112, 95 e 74 px di altezza, la riga del nome è visibile con opacità 1, 0,74, 0,53, 0,36 e 0,15. A 375×1100 restano i 16 px per risalire. In Azioni la descrizione di Afferrare / Grapple mantiene 375×739 dentro la finestra 375×812. Prima e dopo, scorre di 61 px in IT e 39 in EN. Nessuno scorrimento orizzontale.

### Da ricontrollare nel browser

Prove eseguite su Chromium locale, senza login. Per ripeterle aprire BP3 a 375×812 con preferenze vuote.

1. Colpi → dado accanto al nome → rotella sulla sezione, poi Pagina giù con il fuoco su Colpi. Restano visibili i sei dadi in 162×112 e la testata a 159 px. Esc, risalire e scendere di nuovo. La testata si ferma a 59 px.
2. Dalla sezione Colpi scorsa, Maiusc+Tab riapre la testata su Percezione +11. Proseguire fino a Menu passando per Volontà +11, Riflessi +13, Tempra +9, CA 21, PF e dadi. Tornare a Tempra con Tab e scorrere con la rotella. Tempra resta visibile e la testata misura 159 px.
3. Scorrere Colpi col fuoco nella sezione e tenere premuta CA. Il fondo passa da RGB(25,57,88) a RGB(202,169,57). Al rilascio si apre Stato. Nomi accessibili «CA 21 · Stato» e «AC 21 · Status».
4. Altro → Equipaggiamento → Chiudi tutto → Apri tutto. Si ritrovano Bacchetta e Pergamena. Toccare «Valuta · Riordina», poi «Riordina inventario» per vedere le frecce. In inglese i comandi sono «Currency · Reorder» e «Reorder inventory». Chiudere e riaprire Valuta lascia chiuso il riordino.

Verifica aggiuntiva con copie locali di BP3 predisposte in memoria nello scratchpad. Con 40 voci Valuta occupa ancora 251 px. Modifica → Aggiungi 1 MO → Conferma aggiorna il riepilogo a 16 mo. Il riordino aperto misura 355×2646 e si richiude alla chiusura del gruppo. Con zero o una voce gli strumenti aperti misurano 355×205 e riportano solo «Valuta» e «15 mo · Investiti 0 / 10». Nessuna modifica alle fixture del repo.

### Checklist

1. Sì, otto rossi sulla punta iniziale e uno per regressione temporanea sulla classica.
2. Sì, riepilogo e nome accessibile della CA verificati in IT ed EN.
3. Sì, monete localizzate, velocità in metri nella scheda italiana.
4. Non applicabile, nessun identificatore di gioco modificato.
5. Non applicabile, livelli invariati.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, apertura degli strumenti locale, nessun nuovo campo nel PG.
8. Sì, confronti su desktop e sulle due interfacce mobili.
9. Non applicabile, nessun effetto di gioco aggiunto.
10. Sì, verificati diff, risultati delle prove e scatti.
11. Non applicabile, nessuna regola di gioco modificata.
12. Non applicabile, Advisor non disponibile. Nessuna consultazione.
13. Non applicabile, nessuna estensione a oggetti.
14. Sì, ricerca per componenti e selettori e test dell’area.
15. Sì, lettori elencati sopra.
16. Sì, un solo gruppo di comandi per pannello, ID legato al pannello, nessuna nuova chiave di memoria.

### Comandi e limiti

- Vitest con minimo un fork e massimo due sui test pertinenti. Verdi 41 file in 129,04 s, 3.904 prove superate e 32 saltate nelle fixture. Compresi `PhoneSheet.dom` 58/58, `MobileCharacterSheet.nav.dom` 51/51 e `GearPanelSections.dom` 20/20.
- `npx.cmd eslint` sui nove file TS/TSX del correttivo e `npx.cmd tsc --noEmit -p tsconfig.json` con uscita 0. `git diff --check` pulito.
- Vite sulla porta 5196 riavviato dopo le modifiche e chiuso con `q`. Script Playwright dello scratchpad con `lib.mjs`, contesti locali chiusi in `finally`, nessun errore di pagina. `scatti.mjs salva` prima e dopo, poi `confronta` con la stessa libreria PNG del primo giro. Otto scatti uguali su nove. La sola differenza prevista, verificata nell’immagine, interessa il riepilogo e il pulsante collettivo in `telefono-gear@375` (1,037% dei pixel). Nessun overflow. Identici Attacchi, Equipaggiamento e dettaglio oggetto della classica a 375 e del desktop a 1440, Colpi e Azioni della nuova a 375.
- Nessun dispositivo fisico, lettore di schermo reale, iOS o Safari. Nessun confronto HTML fra basi. Suite completa, build, CI, banco, audit autonomo e `tsc -b` esclusi. Nessuna decisione richiesta.

- test:guardie: verde con `npm.cmd run test:guardie` in 671 s. Gruppo principale 96/96, audit integrato 14/14, isolati 3/3. Totale 6.257 prove superate e 35 saltate. Dati generati invariati. Avvisi su variabili di formula mancanti e su `localStorage` assente in Node, senza fallimenti.
- Controllo di consegna verde sui 13 file della PR con `node …/spazio/check-delegato-2.mjs --base beedc8066 --no-tsc --allow …`. Copia nello scratchpad con percorsi adattati al worktree e limite di due fork per le fixture e i test vicini. Verdi area, residui, stili, report, parità EN/IT, dati, lint, fixture e otto file di test vicini. Tipi verificati separatamente con il comando del brief.
- Candidato hook — in caso di accesso negato a CIM, prima delle guardie confrontare due letture di `Get-Process node`. Qui i tre processi già presenti avevano CPU invariata. Candidato strumento — includere nel QA della nuova scheda il ritorno da Colpi a Menu con Maiusc+Tab a testata compressa.

ESITO: rilievi corretti 7 su 7, guardie verdi sì
