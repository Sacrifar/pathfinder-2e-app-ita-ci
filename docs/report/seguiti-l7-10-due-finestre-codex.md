# Seguiti L7.10 · Stesso personaggio in due finestre

## Esito

Corrette B1540–B1543 su `claude/codex-seguiti-l7-10`, base `06517a657`. Verifiche finali verdi. Resta il profilo temporaneo indicato in «Non verificato». Nessun commit, push o PR. Nessun campo nuovo di Character, nessuna modifica al formato dell’archivio o alle regole Firestore.

## File e comportamento

- B1540. Voce «Due finestre sullo stesso personaggio» di seguiti-in-attesa. La pagina confrontava le copie soltanto alla notifica. Il timer sceglieva un’intera riga per data. CharacterSheetPage tiene la versione letta, characterUpdate controlla prima del gesto e characterStorage rifà il confronto alla notifica e alla scrittura. Il confronto canonico ignora updatedAt. La ripresa usa anche pageshow e visibilitychange.
- B1541. Rilievo 1 del ricontrollo di L7. La stessa fusione protegge la ricevuta e il saldo prima di receiveSessionGift. Nessuna seconda applicazione del dono.
- B1542. Osservazione 1. sessionGiftDelivery accodava impronte senza limite. A ogni nuovo accredito conserva le 30 più recenti. Le ricevute locali restano tutte. Una copia priva delle ricevute locali non riconosce le quote uscite dalla finestra di 30.
- B1543. Osservazione 2. Il blocco può appartenere anche alla stessa pagina. In en.ts e it.ts l’avviso di vendita invita ad attendere o ricaricare. Aggiornata solo la frase attesa in GearSellSection.schede.dom.test.tsx, secondo il brief.

Altri lettori controllati: `shouldAdoptStoredCopy` in useTurnEffects, apertura e ripresa in CharacterSheetPage, cache e coda cloud di characterStorage, lettura e conferma in sessionGiftDelivery, sessionSale e SessionQueue, sostituzione in ShareLinkImport, link e file tramite shareLink e characterExport, avvisi in StorageErrorNotice e GearSellSection. Aggiornata MAPPA-APP.

### Quando compare un avviso

Ogni campo di primo livello è indivisibile, anche una lista come equipment o un oggetto come hitPoints. Se due gesti toccano lo stesso campo, anche due incrementi uguali, resta la versione già scritta. Si scarta l’intero gruppo locale ancora in attesa, per non separare spesa e acquisto, riposo e risorse o rimozione e accredito. L’avviso globale indica il personaggio e invita a controllare e ripetere le modifiche mancanti. Se il PG è stato eliminato mentre c’era una modifica, lo segnala e la scheda si chiude sullo stato di personaggio assente. I gesti indipendenti non vengono eseguiti di nuovo. Si copiano i soli campi cambiati e si aggiorna l’eventuale invio in coda. Nessun avviso per una finestra ferma che adotta la versione altrui. L’apertura, il salvataggio a 400 ms e la conferma immediata dei doni conservano i tempi esistenti.

## Test visti rossi prima del fix

Vitest, 3 file, 12 rossi e 32 verdi su 44. In CharacterSheetPage.dueFinestre.dom.test.tsx fallivano 10 prove su 11. Con + fra accredito e riconsegna il saldo era 0 mr e mancava la ricevuta. Con + prima dell’accredito restava una torcia. Con + dopo la riconsegna la prova esatta era già verde sulla base, come nella tabella. Rossa anche in quest’ordine la variante con un’altra modifica di A prima del +. Rossi PF e monete, PF e torcia con e senza evento, conflitto sullo stesso campo con e senza evento, eliminazione prima del clic, risveglio con data vecchia. In sessionGiftDelivery.test.ts rimanevano 32 impronte. In GearSellSection.schede.dom.test.tsx «B conclude con Riprova» mostrava ancora il riferimento all’altra scheda.

## Comandi eseguiti

Chiusura finale con `npm run check:delegato -- --base 06517a657 --no-tsc --allow "<14 file del lotto>"`, senza audit né --shared. Il preload flags.cjs nella cartella QA limita Vitest a un fork senza cache, con timeout dei test e degli hook a 60 s. TypeScript mirato eseguito separatamente. Area, residui, parità EN/IT e dati verdi. ESLint su 11 file con 0 errori e nessun nuovo avviso, 6 già sulla base. Fixture QA, 3.479 superate e 32 saltate. Tutti i 43 file vicini verdi, 898 prove superate su 898 in 1.143,99 s. Riga conclusiva integrale del comando

`ESITO: VERDE`

### Passaggi precedenti

- Vitest senza cache, minForks e maxForks a 1. Primo giro dopo la correzione, 100 verdi su 8 file in 172,15 s. Compresi accountArchive.sequenze, characterStorage e saveError, characterUpdate, storedCopyAdoption e i tre file del rosso. Aggiunte poi verifiche di regressione per sostituzione da link compresso, quota piena e finestra ferma alla riconsegna.
- Secondo giro di Vitest, 57 verdi su 6 file in 222,67 s. Comprende le 14 prove di CharacterSheetPage.dueFinestre, 20 di SessionQueue.doni, 11 di sessionGiftOldSheet, 9 di importCycles, 2 di bugRegistryAreas e la riapertura di tutte le fixture con e senza id di copia di prepareStoredCharacter.stability. I conteggi dei due giri si sovrappongono.
- TypeScript mirato con `tsc -p <qa>/tsconfig.json --pretty false`, uscita 0. Al primo tentativo mancavano le dichiarazioni per replaceAll, Object.hasOwn, at ed Error con cause in dipendenze invariate. Come nel controllo L7, incluso pwaManifest.test.ts che importa la configurazione Vite del progetto. Nessuna modifica alle impostazioni del repo.
- Primo `check:delegato` su 14 file. Area, dizionari, ESLint e fixture verdi. Nei 43 file vicini 655 verdi e 243 rossi. Due rossi in CharacterSheetPage.iniziativa.dom.test.tsx, «al risveglio con turno» vuoto o di Kyra, durata 100 invece di 99. Il listener di turno usava già il download, ma il confronto con la base ancora a schermo lo scambiava per una modifica contemporanea. Ora la pagina usa la stessa base di useTurnEffects. In seguito è scaduta l’attesa di 2 s di «chiusa A senza risposta» e nei test successivi nello stesso processo mancavano i pannelli. Nessuna modifica alle attese di quella prova o ai risultati attesi.
- Secondo giro completo dei 14 file, 893 verdi su 898. Superati tutti i test dell’iniziativa e della vendita e tutti i successivi percorsi della scheda. In StorageErrorNotice.test.tsx cinque chiamate dirette al componente fuori da React fallivano su useState. La notifica ora usa lo stesso store esterno degli altri errori del componente. Il conflitto resta disponibile fino a Chiudi o al cambio archivio. Il test delle due finestre controlla anche il nome del PG, la distinzione tra eliminazione e modifica e la chiusura dell’avviso.
- Dopo la modifica, TypeScript mirato verde. Verifica intermedia con `check:delegato --shared` limitata ai tre file modificati nell’ultimo passaggio e al report, 93 test verdi su 6 file, compresi i 17 di StorageErrorNotice. Ripetuto il giro Chromium completo con il nuovo avviso, quattro combinazioni verdi. Vite e Chromium chiusi, nessun profilo rimasto nella cartella QA.
- test:guardie non eseguito, nessuna PR prevista.
- Chromium e Vite avviati nella stessa sonda con il plugin sessione-finta. Porta 5195, solo localhost. Le quattro combinazioni IT/EN a 1440×900 e 375×812 hanno superato le verifiche di alternanza senza eco, tre consegne, conflitto e vendita occupata. Dodici scatti finali, suffissi doni, conflitto e vendita. `errore.png` è uno scatto diagnostico intermedio. Nella sonda si è selezionata la Torcia vendibile al posto del Randello, si è aumentata l’attesa di lettura del DOM e si è chiuso l’avviso dei regali che copriva + su telefono. Nessun errore di pagina nei passaggi conclusivi.

## Checklist

1. Rosso prima del fix sì, eccezioni dichiarate sopra.
2. IT ed EN sì, messaggi di vendita e conflitto nelle due lingue.
3. Nessuno slug o nome inglese aggiunto in italiano.
4. Slug e id non applicabile, nessun rilevatore nuovo.
5. Livello, nessun filtro o taglio di talenti e scelte salvate.
6. Pannello situazionale non applicabile.
7. Inventario, nessun dato calcolato aggiunto.
8. Desktop e telefono sì, 1440 e 375. Letta CSS-MAPPA, riusati gli stili di storage-error-notice.css senza modifiche.
9. Doppia applicazione verificata su saldo, torcia, ricevuta e invio cloud. Nessun richiamo alle azioni di gioco durante la fusione.
10. Conteggi e limiti riportati dai test.
11. Manuale non applicabile, nessuna regola di gioco modificata.
12. Giro di critica sì, inclusi un secondo gesto di A tra riconsegna e clic, riapertura, notifica mancata, errore del disco e ripresa da una data vecchia.
13. Estensione ad altri oggetti non applicabile.
14. Test dell’area indicati nei comandi.
15. Lettori elencati sopra.
16. Collisioni provate con due cache e lo stesso localStorage, poi con due pagine Chromium dello stesso contesto.

## Da ricontrollare nel browser

Chromium locale sulla 5195, sessione finta, senza login. Fixture `scripts/qa/fixtures/O3S4-guerriero-torcia-randello-L5.json`, due schede A e B. Sul telefono si entra da Altro. Sonda e screenshot nella cartella richiesta `qa-codex/seguiti-l7-10`.

- B1540. Equipaggiamento, Pronto, Torcia. Premere + in A e aspettare 2 in B. Premere + in B e aspettare 3 in A. Nessuna riscrittura nella scheda ferma. Dopo la prova doni con 6 torce, trattenere notifica e timer in B. Premere + in B, poi due volte in A. Salvare A e poi B. Attesi 8 su entrambe, avviso in B, Chiudi, poi + in B porta entrambe a 9.
- B1541. Con 3 torce e 15 mo, il tavolo di prova invia 4 mr a entrambe le finestre, prima ad A. Premere + in B dopo la riconsegna. Con una nuova quota da 4 premere + fra A e B. Con la terza, + prima di A. Ritardare la notifica in B fino a dopo la riconsegna. Attesi in sequenza 4, 5 e 6 torce, 4, 8 e 12 mr oltre alle 15 mo e una sola ricevuta per ciascuna quota.
- B1542. Con la stessa fixture iniziale far inviare al GM finto 32 quote distinte da 1 mr. Esportare dal menu. Nel JSON 30 impronte e 32 ricevute. Alla riconsegna della prima quota il saldo resta a 15 mo e 32 mr. Verifica automatizzata del limite in sessionGiftDelivery.test.ts.
- B1543. Dopo la prova B1540, tenere occupata la vendita del PG in A. In B aprire Vendita, selezionare Torcia, Aggiungi, Tutti, Cassa comune e Vendi. Atteso «Un'altra vendita è ancora in corso: attendi o ricarica la pagina» o «Another sale is still in progress. Wait or reload the page».

## Non verificato

Pulizia incompleta. Nella prima esecuzione esbuild si è interrotto prima della chiusura automatica del profilo temporaneo `C:\Users\sacri\AppData\Local\Temp\playwright_chromiumdev_profile-KK07iT`. Il controllo automatico ha respinto sia la rimozione sia lo spostamento recuperabile nel Cestino con «approval request failed», senza indicare altro. I profili delle esecuzioni successive sono stati rimossi.

Nessuna connessione a Firestore reale, login, build, suite completa, tsc completo, banco, emulatore o audit. Escluse le altre osservazioni del ricontrollo. La lettura e la scrittura di localStorage restano due operazioni distinte. Le prove governano l’ordine dei gesti e delle notifiche e non garantiscono atomicità fra l’ultimo getItem e setItem di processi diversi.

## Candidato hook

Vite lanciato con directory corrente esterna ed esbuild bloccato sulla cartella superiore. Come da lezioni/dev-server-browser, usare la radice del worktree come directory del processo e la cartella QA per sonda, cache e profilo temporaneo.

## Decisioni richieste

Nessuna.
