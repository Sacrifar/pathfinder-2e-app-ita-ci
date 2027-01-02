# Seguiti coda

## Esito
Corrette le voci 1–6, applicata la modifica di tipo 7 sul ramo claude/codex-seguiti-coda, base 9f2b28a76. Nessun commit, push o PR. Il coordinatore può chiudere la parte Splinter Faith della riga 168 di seguiti-in-attesa e il residuo L3.8. Nessun nuovo campo Character.

Nessuna voce non riprodotta o lasciata da implementare. Il punto 7 era solo di tipo. Restano al tavolo gli anatemi che richiedono interpretazione. Tutti i 110 file di test del controllo di chiusura sono passati in due gruppi, 2.200 prove in totale. Il comando standard resta rosso per una dipendenza locale mancante, come descritto sotto.

## File e comportamento
- B1480. Il listener di DiceBox era già scollegato ma il fotogramma prenotato poteva accedere alla scena distrutta. Il plugin Vite controlla disposed anche all'inizio del resize del mondo. Nessuna modifica in GlobalDiceDisplay.
- B1482. selectionRow annulla lo scorrimento alla pressione di Spazio e invia il clic al rilascio. Invio continua a scattare alla prima pressione.
- B1483. Nel ramo pending di joinSession, a ricevuta respinta si controlla sul server se manca il tavolo. Un errore di lettura conserva il rifiuto originale.
- B1372. featPlanChoices passa la scheda a getSpellSelections. Guns & Gears Remastered pp. 42–43, Core Attunement e Greater Augmentation. Le caselle di 5° e 6° richiedono il potenziamento attivo. Le risposte restano al cambio del potenziamento e al passaggio 17→16→17.
- CharacterSheetPage adotta IntBonusSkillEdit per il parametro di handleApplyIntBonusSkills. Solo tipo.
- B1481. Quattro finestre con stile proprio entrano nella pila di useEscapeToClose. Per l'aggiunta del compagno il gestore separato in PetsPanel poteva chiudere anche la finestra sottostante. Per le varianti torna il fuoco su Menu, perché la voce di configurazione si smonta.
- B1406. Fede Frammentata, Divine Mysteries p. 9. Le quattro risposte sostituiscono i primari, gli esclusi passano fra gli alternativi. Un solo esterno. La scheda non cancella le risposte incompatibili. Il grado ridotto di uno vale per entrambe le magie del dominio esterno e non scende sotto il grado base.
- Le quattro scelte devono essere valide e distinte prima di sostituire la lista. Fino ad allora restano le liste originali. Gli anatemi sono testo libero, senza una tabella di domini vietati. Per i domini esterni si escludono Non Morti quando è vietato creare non morti e Inganno quando è vietato mentire esplicitamente. Per gli altri casi l'anteprima chiede al giocatore di verificare la compatibilità con l'anatema della divinità prima di accettare. La verifica interpretativa spetta al tavolo. Nessun cambio a editti o anatemi.
- Il Chierico ricostruisce le magie di dominio a ogni ricalcolo. Il Campione verifica il dominio anche per la magia avanzata. Gli altri accessi tramite Iniziato al Dominio seguono la stessa scelta. Le magie di una seconda divinità tramite Sincretismo restano indipendenti. La scheda conserva gli ID e la vista di lancio applica il grado calcolato da splinterSpellRank. Dedizione ai Cinque, Lost Omens Hellfire Dispatches p. 28, dà per un round PF temporanei pari al doppio di quel grado. Restano le normali regole di attribuzione senza cumulo.

Altri lettori controllati: classSpellExtras, archetypeSpellFeats, focusCalculator, ClericModal, featChoiceOptions, featPlanChoices, getFocusSpellList, SpellRow, SpellsPanel, spellHeightening, getSpellDamageRank, getVariantCastRank, buildSpellRollData, printSpells, printSpellPage, hellknightOrderBenefits. Le righe di catalogo delle divinità mostrano le liste originali. Per la tastiera ho verificato anche le altre righe di selectionRow, MainMenu e la pila dei dadi. Per /join ho controllato la conferma tardiva e il reinvito. Aggiornata MAPPA-APP.

## Test visti rossi prima del fix
- diceBoxLifecycle.test.ts, resize già in coda accede ai riferimenti del mondo dopo dispose.
- selectionRow.dom.test.tsx, Spazio, Tattiche e Difesa 0 registravano già un clic prima di keyup.
- GMSessionPage.tavolo.dom.test.tsx, tavolo eliminato dopo la scadenza con e senza cambio PG. Mancava il messaggio specifico su /join.
- featPlanChoices.coreAttunement.test.ts, L3.8 mostrava quattro caselle invece di due in cinque passaggi.
- Chromium, sessione finta sul dev server 5194. Regole varianti, aggiunta di un compagno, capacità del famiglio e aggiunta risorsa lasciavano uscire Tab in entrambe le direzioni. Solo aggiunta compagno rispondeva a Esc.
- splinterFaith.test.ts, 8 prove rosse su 10. Nessuna casella, Sole ancora concesso, mancava Sole nelle opzioni alternative. Giavellotto al 10° mostrava e tirava 5d6 con 5 persistenti, stampa di grado 5. Controlli sul grado minimo e sugli import illegali già verdi in assenza dell'intero effetto.
- Giro di critica. Dopo il primo fix il passaggio 10→5→10 lasciava la magia iniziale di Sole sulla scheda. Due prove rosse con slug e ID, poi verdi. In hellknightOrderBenefits.test.ts la prova per Dedizione ai Cinque restituiva 12 PF invece di 10 al livello 12, poi verde. Il controllo aggiuntivo della pila con velo personalizzato è stato scritto dopo il rosso nel browser.

## Comandi eseguiti
Vitest con --no-cache, minForks e maxForks a 1. Primo gruppo mirato, 7 prove rosse e controllo Invio verde, poi 39 verdi su 7 file. Secondo gruppo, 240 verdi e 2 rosse su 15 file al primo controllo. Dopo il giro di critica, 84 verdi su 6 file, compresi importCycles e bugRegistryAreas. test:guardie non eseguito, lo script imposta due fork e il brief non prevede PR.

Giro finale mirato, 139 prove verdi su 10 file. Comprende innateSpellSources.seguiti, featPlanChoices.coreAttunement, splinterFaith, hellknightOrderBenefits, suspendedGrants, diceBoxLifecycle, selectionRow.dom, useEscapeToClose.dom, importCycles e bugRegistryAreas.

TypeScript con types.mjs, diagnostica sintattica e semantica dei 32 file TS e TSX modificati nel contesto del progetto. Zero errori. La sonda preliminare con le sole dichiarazioni e i file modificati segnalava otto errori su righe preesistenti di gmSession e GMSessionPage.tavolo.dom. ESLint sui 32 file, zero errori e cinque avvisi già presenti sulla base.

check:delegato --no-tsc --base 9f2b28a76 --allow con i 35 file del lotto. Il preload limit.cjs nello scratchpad porta a uno i fork di Vitest e disabilita la cache senza cambiare lo script del repo. Primo esito rosso sul gruppo di 110 file, con dettaglio troncato ai messaggi di avvio. Fixture QA, area e altri controlli verdi. Ripetizione con --silent, 60 s per test e hook e log completo in vicini.log.

Secondo giro di check:delegato, «ESITO: ROSSO (1 controlli falliti)». 107 file verdi e 2.090 test superati su 2.090 eseguiti. I soli tre file rimasti si fermano all'import di fast-check, assente in node_modules di questo worktree. Sono CharacterSheetPage.archivi.dom, CharacterSheetPage.incastriZaino.dom e ResourcesPanel.usiRicordati.dom. Per ripeterli la sonda test-existing.mjs usa l'API di Vitest con la configurazione del progetto e un alias per fast-check 5.0.1 già presente in ../doppio-1-codex/node_modules, con pure-rand 8.4.2. Entrambe le versioni corrispondono al lockfile. Nessuna installazione o modifica a node_modules.

Ripetizione separata, 110 prove verdi su 110. Archivi 58, incastri dello zaino 38, usi ricordati delle risorse 14. Sonda eseguita dalla radice di questo worktree con node e gli stessi tre percorsi dei test come argomenti, un solo fork senza cache. Il server Vite della sessione finta è stato fermato. git diff --check pulito.

## Misure CSS
Letta la lista finale di CSS-MAPPA. Nessun CSS o classe di aspetto modificati. Misure dei riquadri Chromium in pixel, identiche prima e dopo, con larghezze 1440 e 375. Scatti e sonde in qa-codex/seguiti-coda.

| Finestra | 1440 IT | 1440 EN | 375 IT | 375 EN |
|---|---|---|---|---|
| Regole varianti | 700×720 | 700×720 | 335×649,59 | 335×649,59 |
| Aggiunta compagno | 500×438 | 500×410 | 337,5×522 | 337,5×476 |
| Capacità del famiglio | 500×485 | 500×485 | 337,5×488 | 337,5×488 |
| Aggiunta risorsa | 400×436 | 400×406 | 337,5×446 | 337,5×416 |

## Da ricontrollare nel browser
Usare la sessione finta, a 1440 e 375, in italiano e inglese. I nomi delle fixture sono relativi a scripts/qa/fixtures oppure, dove indicato, allo scratchpad.

1. qf/QF-guerriero-L5.json. Aprire un attacco da Armi e chiudere subito durante il caricamento. Riaprire, premere Attacco nel pannello e aspettare il risultato. Nessun errore getUniqueId, un totale visibile. In Chromium IT la sonda race.mjs ha differito il fotogramma del resize e chiuso la scena prima di eseguirlo. Zero errori di pagina, secondo tiro completato a 1440 e 375. La prima versione della sonda attendeva il totale senza premere Attacco.
2. D-strega-famiglio-L5.json. Aprire Menu → Configura regole varianti, poi Compagni → Aggiungi, poi modifica del famiglio, poi Risorse → Aggiungi (sul telefono in Equipaggiamento). Per ogni apertura il fuoco entra, Tab dall'ultimo torna al primo e Maiusc+Tab fa il contrario. Esc chiude solo la cima e riporta il fuoco al comando iniziale, Menu per le varianti. Verificate tutte e 16 le combinazioni.
3. qf/QF-guerriero-L5.json. In Difesa tenere Spazio su armatura e poi scudo per mezzo secondo. Catalogo assente fino al rilascio, poi una sola apertura con ricerca vuota. Chromium IT a 1440 e 375, zero elementi prima e 222 e 126 rispettivamente dopo il rilascio, ricerca vuota in tutti i casi. Invio apre alla pressione, verificato nel test DOM.
4. La sessione finta del browser non simula ricevute pendenti. In GMSessionPage.tavolo.dom.test.tsx usare la rete finta e le fixture PG ed Ezren. Su /join entrare con PG, far scadere la ricevuta, eliminare membro e tavolo, ripetere Entra prima con PG e in una seconda prova con Ezren. Atteso «Non c'è nessuna sessione con questo codice.» senza ingresso né ricreazione del membro.
5. Scratchpad qa-codex/seguiti-l3-fix/L3-fix.json. Al 17° scorrere fino a Sintonia del Nucleo al 9°. Quattro caselle, poi due scendendo al 16°, di nuovo quattro al 17° con Fireball e Wall of Stone conservati. Verificato in Chromium IT e EN a 1440.
6. Scratchpad qa-codex/seguiti-l5/L5-splinter-prima.json. Chierico di Sarenrae 10, selezionare Fulmine nella quarta casella di Fede Frammentata, poi Fuoco, Guarigione, Riposo nelle prime tre. Scegliere Fulmine in Iniziato al Dominio. Incantesimi → Incantesimi di focalizzazione → Giavellotto Carico. Riga e dettaglio 4d6 più 4 persistenti, dettaglio e dadi di grado 4, grado 4 in stampa. Iniziato del Dominio Esteso può scegliere Sole o Verità. Provati nel browser scelta, riga, dettaglio e finestra dadi. Stampa controllata sui dati della pagina 4.
7. Solo annotazione TypeScript, nessuna variazione di comportamento.

## Checklist
1. Sì, prove rosse dettagliate sopra. Eccezioni dichiarate.
2. Sì, testi in en.ts e it.ts.
3. Sì, domini localizzati e nomi dei contenuti della scheda.
4. Sì, Fede Frammentata con slug e ID Foundry, talenti del Campione con apostrofo.
5. Sì, livelli 17→16→17 e 10→5→10.
6. Non applicabile, nessuna voce situazionale.
7. Non applicabile, nessun dato di inventario.
8. Sì, prove Chromium a entrambe le larghezze.
9. Sì, nessuna doppia riduzione. Il grado è fissato sulla copia per il lancio.
10. Sì, diff e risultati verificati.
11. Sì, manuali e description complete. Regole parafrasate secondo il brief.
12. Sì, riapertura, cambio e ripristino delle risposte, fonti diverse e PF temporanei.
13. Sì, Dedizione ai Cinque descritta sopra con la prova corrispondente.
14. Sì, test pertinenti e tutti i 110 file di chiusura nei due gruppi descritti sopra. Esclusi controlli pesanti di CI.
15. Sì, lettori elencati sopra.
16. Sì, quattro flag distinti, niente secondo esterno e niente doppioni fra gli incantesimi.

## Non verificato
Nessun login, Firestore reale, build, suite completa, audit, banco o tsc -b completo. Nessun controllo su dispositivo fisico. Il comportamento di ogni possibile anatema testuale richiede valutazione al tavolo.

## Decisioni richieste
Nessuna. Il limite degli anatemi testuali è descritto sopra.

## Candidato strumento
All'apertura di una finestra da tastiera verificare automaticamente ingresso, due estremi del Tab, Esc e ritorno al comando precedente. Coprire anche i veli privi della classe modal-overlay.
