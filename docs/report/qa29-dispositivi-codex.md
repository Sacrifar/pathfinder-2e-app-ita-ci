# QA29 · Due dispositivi sulla stessa scheda

## Esito

Parziale. Ramo `claude/codex-qa29-dispositivi`, base `a271be31d`. Nessun commit, push o PR. Riferimento QA 29-4, «Fuori lista» 1 e nota E5. Chiusi i casi misurati della voce 1 e i due gemelli della voce 2, con i limiti indicati sotto. Voce 3 riprodotta, fuori perimetro il chiamante necessario. Nessuna voce tolta da seguiti-in-attesa.

## File e comportamento

- B1605. La sincronizzazione in firebaseSync sceglieva una scheda intera. Ora confronta le modifiche con la copia confermata, usando mergeSheetChanges di characterStorage e recalculateMergedSnapshot di characterUpdate. Una modifica di un dispositivo può comprendere più gesti. Dove entrambi cambiano lo stesso dato prevale la versione più recente e si mantengono gli altri campi indipendenti. L’avviso di StorageErrorNotice offre l’altra copia con l’esportazione JSON ordinaria, finché resta aperto. Testi in it.ts ed en.ts. A parità di data senza base resta il confronto delle viste preparate e il blocco se divergono.
- B1606. Il salvataggio automatico sostituiva direttamente il documento, anche dopo una cancellazione successiva. Ora controlla il documento sul server prima di inviare e avvisa anche la scheda aperta. Restano valide le regole sulle lapidi, inclusa la modifica esplicita più recente della cancellazione.
- B1607 e B1608. In gmMonsterSync e gmEncounterLibrarySync il confronto per id perdeva PF o note. gmMonstersCloud e gmEncounterLibrary usano gmSyncFields con mergeGMFields sulle coppie vive. Una lista resta un campo unico. Conferma solo a raccolta invariata dopo gli invii.
- syncBases conserva una generazione locale per id e proprietario. Limiti in caratteri JSON di 256 mila per le schede, 96 mila per il bestiario e 48 mila per gli incontri. Se manca spazio si scarta la cache. Senza base non si può dimostrare quale copia sia stata modificata, quindi in caso di differenza si avvisa anche nel dubbio. Nessun campo nuovo in Character o Firestore. Nessuna modifica alle regole.

Altri lettori controllati: CharacterSheetPage, AuthContext, sessionGiftDelivery, characterExport, gmArchiveEditor, GMSessionPage, MainMenu e GMSessionManager.

Le consegne si confrontano con le ricevute già comprese nella base. Per doni distinti si sommano le differenze di monete per taglio, le ricevute si uniscono e restano al massimo 30 impronte. Se una parte contiene già i doni dell’altra, il credito comune non si somma di nuovo. Le copie con la stessa ricevuta seguono il confronto ordinario del saldo. Un conflitto irrisolvibile offre l’altra copia. L’esportazione standard omette le ricevute locali e la vendita in corso, conserva le impronte e il saldo.

## Test visti rossi prima del fix

- firebaseSync.twoDevices.test.ts › QA29 automatico, manuale, conflitto sulla nota, senza base, lapide successiva, doni distinti. Sei rossi sul servizio originale, poi dodici verdi nel file. Ripetuto il rosso dopo aver corretto la fixture del compagno e verificato il documento di A prima della modifica di B.
- gmMonstersCloud.test.ts › QA29 nome e PF. Restava 1 PF invece di 18.
- gmEncounterLibrary.test.ts › QA29 nome e note. Restava Ponte senza agguato.
- E5. Chromium su /join, nelle quattro combinazioni di lingua e larghezza, ha mostrato «Operazione fallita» o «Session operation failed» dopo il rifiuto della registrazione. B1609 resta aperto.
- Giro di critica. L’uscita senza rete proponeva lo scarto di una modifica in coda, perché il controllo preliminare terminava subito senza connessione. Ora resta in attesa fino al controllo del server. AuthContext.app.dom.test.tsx › senza rete non si esce, rosso e poi verde. Nella prova «due aggiunte su scheda storica senza pets e date uguali» rimaneva solo lupo. Il confronto ora parte da una lista vuota. Cambio account e rifiuto seguito da nuovo tentativo sono prove aggiuntive, già verdi alla prima esecuzione.

## Comandi eseguiti

Vitest mirato con --no-cache e un fork. test:guardie non lanciato, imposta due fork e non è prevista PR.

- firebaseSync.test.ts e characterStorage.test.ts verdi, rispettivamente 68 e 14. gmMonstersCloud.test.ts in configurazione isolata, 15 verdi. gmEncounterLibrary, gmMonsterSync, gmEncounterLibrarySync, importCycles, storageWritesScan e storageFailureText, 72 verdi. Nessun aggiornamento della baseline dei cicli.
- AuthContext.app.dom, CharacterSheetPage.archivi.dom, accountArchive.sequenze, sessionGiftDelivery, bugRegistryAreas e qaFixtures, 3702 verdi e 33 saltate nelle fixture.
- `npm run check:delegato -- --no-tsc --allow "<18 file del diff>"` senza audit, con preload qa29-one.cjs nello scratchpad per imporre un fork e nessuna cache. Tutti i 18 file in area, parità EN/IT, ESLint su 16 file, zero errori e sei avvisi preesistenti. Fixture, 11 file principali e uno isolato verdi. Riga finale integrale del comando `ESITO: VERDE`. Nessun test del banco o dell’emulatore modificato.
- TypeScript mirato verde con `tsc -p <qa-codex>/qa29-tsconfig.json --pretty false` sui 16 file TS/TSX, dichiarazioni e pwaManifest.test.ts per i tipi della configurazione Vite. Senza questi ultimi il primo controllo non riconosceva Error.cause già usato sulla base. Nessun tsc -b completo. Ultimo giro di firebaseSync.twoDevices, importCycles, storageWritesScan e bugRegistryAreas verde, 52 prove incluse tutte e 15 quelle dei due dispositivi. `git diff --check` pulito.
- Chromium tramite Playwright con `QA_PORT=5195`, `qa-codex/qa29.mjs` nello scratchpad e firestoreFintoTestUtils del repo. La sandbox ha negato l’ascolto, quindi le richieste su localhost:5195 sono servite in memoria da Vite. Rete esterna bloccata. Avvisi della connessione di sviluppo e risorse virtuali non servite nel primo giro. Verificati IT ed EN, a 375 e 1440. In entrambe le lingue il contenuto dell’avviso misura 339 e 444 px rispettivamente, senza scorrimento orizzontale. In tutti e quattro i casi, 8 mr, due ricevute e nota ponte, nessun invio o ricezione al giro dopo, conflitto risolto a B e download dell’altra copia con nota A.

Nel giro finale, risolte le risorse virtuali del banco in memoria, resta il WebSocket di sviluppo disconnesso. A 1440 IT sulla scheda aperta i punti eroe passano da 1 a 3 dopo la fusione, poi un clic sul primo punto li porta a 0 e il server finto conserva nota «terza» e 8 mr. Nello stesso Chromium, prova dei servizi GM su archivi e server finto, Orco a 18 PF e Ponte con nota agguato. Zero nuovi invii al giro successivo. Niente login o rete Firebase. Browser e Vite chiusi in finally.

## Checklist

1. Sì, rossi elencati sopra, distinte le prove di non regressione.
2. Sì, due testi nuovi nei due dizionari e letti in Chromium.
3. Sì, nome della scheda e testi localizzati.
4. N.a., nessun identificatore di talento.
5. N.a., nessuna soglia.
6. N.a., nessuna voce situazionale.
7. N.a., inventario invariato.
8. Sì, avviso comune alle due viste, misure sopra. Nessun CSS toccato.
9. Sì, consegna ripetuta e sincronizzazioni successive.
10. Sì, conteggi ricavati dagli esiti dei comandi.
11. N.a., persistenza senza modifiche alle regole di gioco.
12. Sì, rifiuto, nuova prova, account diverso, vecchia scheda e uscita offline.
13. N.a., nessuna estensione a oggetti.
14. Sì, prove dei servizi e dei lettori interessati.
15. Sì, lettori indicati sopra.
16. Sì, verificati id dei compagni, ricevute, separazione per proprietario e cicli.

## Da ricontrollare nel browser

Sessione finta su 5195, Q18-ranger-gittata-L8.json, due archivi separati con lo stesso account simulato e sincronizzazione iniziale.

1. Scheda aperta in B senza rete. In A, Compagni → Aggiungi famiglio o compagno → Compagno animale → Lupo, chiamarlo Grigio e aggiungerlo. In B scrivere «ponte» nelle Note e ripristinare la rete. Attendere il salvataggio, poi Elenco → Sincronizza su entrambi due volte. Attesi un Grigio e «ponte» su entrambe le schede.
2. Ripartire dalla scheda con 0 mr e nessuna ricevuta. Dal tavolo finto inviare ad A prima 3 poi 5 mr. B ancora senza rete scrive «ponte». Ricollegarlo, sincronizzare e riconsegnare gli stessi doni con gli stessi id. Attesi ancora 8 mr, due ricevute e «ponte». In A scrivere «A», in B senza aver scaricato A scrivere «B» più tardi. Attesi «B» su entrambi, avviso e «Scarica l’altra copia» con nota «A». Ripetere senza base comune, stessa scelta per data e stessa possibilità di recupero.
3. Eliminare la scheda da A dopo l’ultima modifica di B offline. Al ritorno in rete e alla seconda sincronizzazione l’elenco non deve contenere il Ranger.
4. GM, Bestiario, salvare un mostro a 1 PF e sincronizzare. A imposta 18 PF e salva. B offline lo rinomina Orco e salva. Ricollegare e sincronizzare. Atteso Orco a 18 PF. In Incontri salvare un incontro, sincronizzare, aggiungere in B offline la nota «agguato» e successivamente rinominare in A «Ponte». Ricollegare B. Atteso Ponte con nota agguato. Ripetere la sincronizzazione, una riga in ciascuna raccolta.
5. E5, account finto io già fra i membri disconnessi di ABCD1234. In /join selezionare il Ranger, sospendere sul server finto la prossima scrittura del membro e premere «Entra nella sessione». Rimuovere il membro dal tavolo e liberare la scrittura prima dei 10 secondi, senza cambiare pagina. Atteso una volta «Ingresso nella sessione non riuscito.» o «Could not join the session.». Ora compare il messaggio generico.

## Non verificato

Firebase reale, login, build, suite completa e banco esclusi dal brief.

Il confronto copre due modifiche separate senza sincronizzazione intermedia. Le scritture continuano a usare setDoc, quindi resta una finestra di concorrenza se il server cambia esattamente tra lettura e scrittura. Non sono ricostruibili gli importi di ogni singolo dono da due lotti con sovrapposizione parziale, per esempio A+B e B+C, avendo solo saldo e id. In quel caso prevale la copia recente con avviso. Nessun nuovo metadato inviato al server. La libreria degli oggetti GM è fuori dalla voce bestiario e incontri.

## Decisioni richieste

Per E5 `GMSessionPage.tsx` passa a `sessionErrorKey` solo l’errore. Anche creazione e altre operazioni restituiscono permission-denied. Il file della pagina è fuori dal perimetro del brief. Serve passare l’azione dal solo handlePlayerJoin al gestore run, quindi scegliere gm.sessionJoinFailed per quel diniego in sessionFeedback, lasciando intatti timeout, codice mancante e altre azioni.

## Candidato strumento

Una prova comune con due archivi locali e un server finto per ogni raccolta rileverebbe la perdita di una modifica indipendente, sia al salvataggio automatico sia al ritorno della rete.
