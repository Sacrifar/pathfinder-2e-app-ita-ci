# Correttivo del lotto coda

## Esito
Corretti i due rossi CI e i sei rilievi della revisione su claude/codex-seguiti-coda-fix, punta 6c7c8a00a. Nessuna operazione Git di scrittura. Nessun campo nuovo in Character.

Chiuse A1, A2 e le voci 1–6, registrate in B1484–B1491. Nessuna voce non riprodotta o rinviata. Resta chiudibile la parte Fede Frammentata della riga 168 di seguiti-in-attesa, lasciata al coordinatore. Il nome del ramo attivo ha il suffisso -fix rispetto al brief. Il commit di partenza coincide.

## File e comportamento
- A1. La prova copieCatalogo costruiva un Guerriero senza divinità. In quel caso splinterOptions non offre domini e isPlanChoiceRequired non considera le caselle obbligatorie. Il salvataggio respinge correttamente il valore inventato dalla prova. Il caso ora usa Sarenrae sia per leggere il menù sia per selezionare la prima risposta. Restano il talento nel catalogo e i confronti delle due copie.
- A2. sheetInteractions verifica sia la pressione sia il rilascio, prima con Invio e poi con Spazio. La ricerca degli altri gestori ha trovato i test di Condizioni e Polimata esoterico, che usano comandi locali indipendenti. Le carte del piano, classe, PF, talenti, slot e righe degli incantesimi hanno anch'esse un gestore proprio. Nessuno richiede un clic anticipato di selectionRow.

## Test visti rossi prima del fix
- copieCatalogo.test.ts, un solo scarto su 385 talenti, «splinter-faith selezione senza risposta».
- sheetInteractions.dom.test.tsx, Stirpe ancora selezionata dopo la sola pressione di Spazio.
- Chromium locale con sessione finta, porta 5194, italiano e inglese. A 1440 e 375 il cambio 10→9 svuotava focusSpells. A 1440 Lignaggio selezionava Umano Ambizioso appena aperto. A 375 il pulsante nativo apriva correttamente al rilascio. Tab e Maiusc+Tab uscivano da tutte le finestre disponibili e Esc dall'ultimo comando non chiudeva. Nuovo progetto non riceveva neanche il fuoco all'apertura.
- domainSpellSources.test.ts, 108 rossi su 212. Perdita dopo la modifica per entrambe le dottrine, concessioni filtrate anche all'apertura e Verità non più attivo. Cinque controlli aggiunti nel giro di critica riguardano le due fonti della stessa magia e le concessioni iniziale e avanzata di Potenza sui quattro personaggi. Provati a posteriori contro i moduli originali di 6c7c8a00a con prior.mjs, tutti e cinque rossi. Sul codice corretto sono verdi tutte le 217 prove del file.
- effectPickerRank.test.ts, 10 rossi su 14, tutti con 6 invece di 5. MyAllyOffersSection.test.tsx, stesso scarto per Nubifragio offerto agli alleati.
- sheetInteractions.dom.test.tsx, quattro rossi aggiuntivi. Rilascio su una riga nuova o diversa e chiusura con Esc delle tre finestre.

## Correzioni della revisione
1. B1486. Dopo recalculateCharacter, prepareCharacterUpdate aggiorna gli slot anche se cambia solo il nome. Nel secondo passaggio classSpellExtras preserva gli ID che archetypeFocusSpells, devotionFocusSpells e customFocusSpells attribuiscono ad altre fonti. Quelle fonti restano responsabili della rimozione. Il Chierico ricostruisce le proprie concessioni. La prova copre anche due fonti della stessa magia e la discesa sotto il livello della Dedizione.
2. B1487. Il riconoscimento delle copie di Iniziato al Dominio con un elenco proprio è in domainInitiateSources per evitare un ciclo fra archetypeDomainFeats e clericDomainSystem. Il filtro dei primari vale per le scelte dipendenti dalla divinità. Le copie concesse seguono ancora il dominio scelto dal talento di origine.
3. B1488. keepsDeityDomain è comune al piano e al calcolo. Una scelta salvata di Iniziato del Dominio Esteso resta valida anche se il dominio diventa primario. Per le nuove scelte restano disponibili soltanto gli alternativi.
4. B1489. effectPickerRank risolve la magia che concede l'effetto. selfHeighteningEffectRank usa splinterSpellRank come la riga di lancio. Lo usa anche MyAllyOffersSection per il valore iniziale dell'offerta. Restano i limiti del selettore e la possibilità di cambiare il grado a mano.
5. B1490. selectionRow ricorda l'elemento che riceve la prima pressione di Spazio. Il rilascio consuma la pressione. Perdere il fuoco la annulla e la ripetizione del tasto non ne crea una nuova. Invio continua a scattare alla pressione.
6. B1491. TopBar e CraftingPanel registrano i tre veli e i comandi di annullamento nella pila di useEscapeToClose. La modifica del nome non intercetta più Esc nel campo. La ricerca di altri veli, finestre a posizione fissa e dialoghi ha trovato anche Menu e testo integrale del promemoria GM, che gestiscono già Tab ed Esc, il caricamento transitorio e avvisi e collegamenti non modali. Nessun'altra finestra analoga individuata.

Altri lettori controllati: prepareStoredCharacter, prepareCharacterUpdate, updateSpellSlotsForLevel, processDevotionSpells, archetypeSpellFeats, focusCalculator, ClericModal, featChoiceOptions, featPlanChoices, getFocusSpellList, hellknightOrderBenefits, stampa e tiro via splinterFaith.test, effectSuggestions, MyAllyOffersSection, LevelSidebar, MobileCharacterSheet, AncestryBrowser, HeritageBrowser, useEscapeToClose e useBackToClose.

## Regole e casi
Divine Mysteries p. 9, Splinter Faith. Le quattro scelte sostituiscono i domini della divinità per i benefici che dipendono da essa. Il dominio esterno riduce il grado di uno, rispettando il minimo della magia. Una scelta precedente ancora inclusa resta valida. Expanded Domain Initiate concede la magia iniziale dell'alternativo. Verificate le description integrali, qui parafrasate secondo il vincolo sui testi.

- Blessing of the Sun Gods concede la magia iniziale di uno fra Ambition, Cities, Darkness, Dreams, Family, Fire, Freedom, Healing, Moon, Passion e Sun. Holy Bloom dà quella di Freedom o Zeal. La matrice controlla le tredici alternative.
- Time Mage Dedication dà Delay Consequence e Shadowcaster Dedication dà Cloak of Shadow. Domain Acumen dà una magia iniziale del mistero, provata con Fire. Godling Dedication dà la magia iniziale del dominio rivendicato, provata con Might.
- Dedication to the Five, Hellfire Dispatches p. 28, dà Iniziato al Dominio per Duty, Might, Perfection o Protection. Provati tutti e quattro esclusi dalla fede. Le altre cinque concessioni hanno elenchi propri. Provati Listener's Boon con Travel, Diabolic Usurpation con Tyranny, Liberty's Promise con Zeal, Unholy Pact con Trickery e Seeker of Truths con Word of Truth.
- Grado al livello 12 con Change, Duty, Fate, Introspection, Lightning, Metal, Might, Protection, Water e Zeal. Per Downpour, Player Core p. 381, il grado 5 anziché 6 corrisponde a resistenza al fuoco 12 anziché 14. Verificato il grado iniziale nei due selettori. Durata, tiri e formule di resistenza invariati.

## Comandi eseguiti
TypeScript mirato sui 15 file modificati, zero errori anche dopo l'aggiunta delle quattro prove su Potenza. ESLint ripetuto su domainSpellSources.test.ts, zero segnalazioni.

Vitest sempre con --no-cache, minForks e maxForks a 1. Prima verifica verde di sei file, 268 prove incluse importCycles e le prove delle due finestre di fabbricazione. La sonda base.mjs in qa-codex/seguiti-coda-fix carica in memoria con git show i moduli della base 9f2b28a76 cambiati dal lotto, usando gli stessi dati di gioco. Due passaggi da 108 prove ciascuno. Confrontati gli array completi di ID, nello stesso ordine, per 26 fonti o scelte × 4 personaggi senza Fede Frammentata × 5 passaggi, 520 confronti coincidenti. Le quattro prove di Verità controllano anche la scelta nel piano.

npm.cmd run check:delegato -- --no-tsc --base 6c7c8a00a --allow con l'elenco dei 18 file in check.log. Il preload limit.cjs nella cartella delle sonde impone un solo fork e disattiva la cache. ESLint sui 15 file TS e TSX, zero errori e quattro avvisi già presenti. Fixture QA, 3.479 prove superate e 32 saltate dalla configurazione delle fixture. Nei 31 file vicini sono passate 605 prove su 605, comprese copieCatalogo e sheetInteractions. Riga finale del comando `ESITO: VERDE`.

La sonda extra.mjs ha eseguito 46 file con 1.215 prove verdi, inclusi bugRegistryAreas, importCycles e cinque controlli delle fixture esterne in memoria. I due gruppi si sovrappongono su domainSpellSources. Il worktree non contiene fast-check. Per i test aggiuntivi che lo importano la sonda usa un alias alla versione 5.0.1 presente in ../doppio-1-codex/node_modules, corrispondente al lockfile. Nessuna installazione e nessuna modifica alle dipendenze. La diagnostica TypeScript mirata usa types.mjs con il tsconfig del progetto. git diff --check pulito.

Chromium è stato chiuso in finally, senza profili persistenti. Server Vite fermato per PID. Nelle cartelle delle sonde restano immagini, fixture, script, log e cache di Vite.

test:guardie non eseguito. Il brief prescrive un solo fork e nessuna PR, lo script imposta due fork.

## Checklist
1. Sì, rossi elencati sopra. Le cinque prove supplementari sono state verificate contro la versione precedente dopo il fix.
2. Non applicabile, riutilizzate chiavi già presenti in entrambe le lingue.
3. Sì, nomi localizzati verificati in Chromium.
4. Sì, matrice con slug e ID, inclusi i nomi con apostrofo.
5. Sì, livello 10→9→10 e 10→5→10.
6. Non applicabile, nessuna nuova voce situazionale.
7. Non applicabile, nessuna modifica all'inventario.
8. Sì, percorsi desktop e mobile distinti sotto.
9. Sì, due fonti della stessa magia, nessun doppione.
10. Sì, conteggi dai log e diff controllato.
11. Sì, regole e fonti sopra. Nessun tiro o grado di successo modificato.
12. Sì, caduta e ripristino della fonte e offerta agli alleati. Il secondo selettore ha richiesto la stessa correzione.
13. Sì, concessioni e domini verificati nella matrice.
14. Sì, test mirati e controlli locali elencati sopra, suite completa riservata alla CI.
15. Sì, lettori elencati sopra.
16. Sì, verifica delle copie e rimozione dell'ultima fonte. Nessuna nuova chiave di persistenza.

## Misure CSS
Nessun CSS modificato. Letta la lista di CSS-MAPPA. Dimensioni del riquadro in pixel prima e dopo, arrotondate, uguali nelle due lingue. Chromium con sessione finta su localhost, porta 5194. Scheda mobile attuale a 375×812 e desktop a 1440×900.

| Finestra | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Nome | 400×202 | 400×202 | campo diretto | campo diretto |
| Aggiungi formula | 600×720 | 600×720 | 338×650 | 338×650 |
| Nuovo progetto | 500×327 | 500×327 | 338×334 | 338×334 |

## Da ricontrollare nel browser
Sonde, fixture e scatti nella cartella SP/qa-codex/seguiti-coda-fix. Sessione finta, nessun accesso al cloud. A 375 selezionare la versione attuale della scheda. Usare italiano o inglese. A1 e A2 sono correzioni delle prove. Per il comportamento di A1 usare anche la ricetta 6 del report seguiti-coda-codex con Sarenrae e le quattro caselle. Per A2 usare la ricetta 5 qui sotto.

1. coda.json, Chierico di Sarenrae (Sacerdote guerriero nel brief, Soldato della Fede nella scheda), livello 10, Dedizione del Mago del Tempo e Fabbricare Oggetti Alchemici. Cambiare Coda in Ezren con la matita e Invio, su mobile nel campo Nome di Creazione. Premere − nel piano e aprire Incantesimi → Incantesimi di focalizzazione. Al livello 9 compare Ritardare le Conseguenze (Delay Consequence). Tornare al piano e premere +. A 10 resta la stessa magia. Verificato nelle quattro combinazioni, compreso l'ID salvato dopo ogni passaggio. Con questa fixture la linguetta restava visibile anche prima del fix, la magia spariva.
2. cinque.json, stesso Chierico al 10° con Ordine dell'Artiglio Divino, Addestramento dell'Ordine e Dedizione ai Cinque su Potenza. Fede Frammentata ha Fuoco, Guarigione, Riposo e Fulmine. Aprire Incantesimi → Incantesimi di focalizzazione. Deve esserci Scatto Atletico (Athletic Rush). Ripetere con cinque-avanzato.json, che aggiunge Dominio Avanzato su Potenza. Devono esserci anche Resistenza Duratura (Enduring Might) e una sola copia di Scatto Atletico. La revisione citava la magia avanzata per la sola Dedizione. Hellfire Dispatches p. 28 e Player Core pp. 113–114 e 377 distinguono Iniziato al Dominio dalla concessione avanzata. Anche il test esistente hellknightOrderBenefits.test.ts distingue i due casi.
3. verita.json, livello 10, Iniziato del Dominio Esteso su Verità e Verità fra i quattro primari. Nel piano controllare che la risposta sia Verità. Premere − e + e aprire Incantesimi → Incantesimi di focalizzazione. Parola di Verità (Word of Truth) presente una volta.
4. potenza.json, livello 12, Potenza esterno con Iniziato al Dominio e Dominio Avanzato. +Bonus → Effetti → Resistenza Duratura. Sul telefono Difesa → Aggiungi bonus personalizzato → Effetti. Atteso Grado 5. Con acqua.json stesso percorso per Nubifragio. In sessione finta, Effetti situazionali → Offri agli alleati → Nubifragio, grado iniziale 5.
5. coda.json, piano di livello 1, voce Lignaggio (Heritage), la lista senza ricerca indicata come Stirpe nella revisione. Raggiungerla con Tab, premere e rilasciare Spazio. Nessuna riga scelta. Mettere il fuoco su Umano Ambizioso, tenere Spazio e rilasciare. Zero selezioni alla pressione e una al rilascio. Verificato in entrambe le lingue a 1440 e 375. Anche Stirpe (Ancestry) con ricerca conserva la scelta del PG all'apertura. Invio e il cambio riga con Tab sono coperti dalla prova DOM.
6. coda.json. Aprire la matita del nome con Invio a 1440. Per le altre due finestre aprire Creazione su desktop o Equipaggiamento → Creazione su mobile. Provare + Aggiungi formula, poi Progetti di creazione → + Nuovo progetto. In ciascun caso il fuoco entra, Tab dall'ultimo comando e Maiusc+Tab dal primo restano dentro, Esc dall'ultimo chiude senza salvare e riporta il fuoco al pulsante usato per aprire. Dieci aperture verificate nelle combinazioni disponibili. Il nome a 375 si modifica direttamente nel piano.

## Non verificato
Nessuna suite completa, build, tsc -b completo, audit, banco, emulatore, CI, login, dispositivo fisico o sessione reale. Le ricette 2–4 sono coperte dai test, non eseguite nel browser. Nessuna modifica alle varianti o alle osservazioni fuori brief.

## Candidato strumento
Controllare le magie anche dopo prepareCharacterUpdate, confrontandole con quelle all'apertura. Per le righe azionabili verificare il rilascio di Spazio su un elemento diverso dal comando di apertura.

Candidato hook già documentato in lezioni/shell-comandi.md. In PowerShell usare npm.cmd quando npm.ps1 non è firmato.

## Decisioni richieste
Nessuna. Osservazioni fuori incarico lasciate invariate.
