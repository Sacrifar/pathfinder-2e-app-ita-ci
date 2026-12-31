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

## Correttivo

Corrette R1, R2 e osservazione 2 della revisione L7.10, B1544–B1549. Base `477f4e5d6`, stesso ramo. Nessun campo nuovo di Character. Nessuna modifica alle varianti, al formato dell’archivio o alle regole di gioco.

### Test visti rossi prima del fix

27 rossi e 5 verdi su 32 prove selezionate. In `characterUpdate.test.ts`, gruppo «due finestre sulla stessa scheda», mancava l’avviso in tutti gli otto incroci tra vendere e usare armatura o scudo, anche a ruoli invertiti, sia prima del gesto sia al timer. «Monaco e racket da Ladro» rosso prima del gesto, già verde al timer. Rossi gli otto casi «campi collegati» con le singole chiavi, inclusa la stirpe senza gli altri cambiamenti che nel flusso intero intercettavano già il conflitto.

Rossi «fine turno», «svuota iniziativa» e «ritiro alleato» già applicati, in entrambi gli ordini. Rossi anche turno e torcia nello stesso timer con + solo in B, prima o dopo il turno. Già verdi i due + uguali, con e senza turno. In `CharacterSheetPage.dueFinestre.dom.test.tsx` «Applica del bonus INT» perdeva Arcano al 5° e segnalava un conflitto sui PF di Valeros. «Dopo la fusione ricalcola Arcano» lasciava sul disco la competenza untrained.

### File e comportamento

- B1544 e B1545. `characterStorage.ts` confronta anche campi collegati, incluse chiavi aggiunte solo sul disco. Un conflitto conserva la riga intera e avvisa nella finestra perdente.
- B1546 e B1547. `CharacterSheetPage.tsx` identifica i soli aggiornamenti di useTurnEffects e useAllyEffectsReconcile come automatici. `characterUpdate.ts` passa l’origine al confronto immediato. Il timer ricorda i campi automatici per PG, così un + nella stessa attesa rimane un gesto. Se il risultato automatico è già presente lo adotta senza ripetere l’azione.
- B1548. La pagina usa come base della scelta INT la stessa copia verificata da IntBonusSkillModal e usata da applyIntBonusSkills. Rimane il controllo di ulteriori modifiche.
- B1549. Per una fusione effettiva nella cache, la scheda fornisce all’archivio una funzione di ricalcolo senza salvataggio. Si aggiorna anche la copia in coda per il cloud. Nessun nuovo import del ricalcolo all’avvio, nessun passaggio aggiuntivo per i salvataggi ordinari. Con definizioni personalizzate mancanti si conserva lo snapshot completo come all’apertura.

### Ricognizione di Character

Scorsi tutti i campi di primo livello di `src/types/character.ts`, inclusi quelli opzionali. Liste, mappe e oggetti rimangono indivisibili. Le dipendenze aggiuntive valgono per conflitti fra campi diversi. Il confronto riguarda solo i valori effettivamente cambiati, anche per la rimozione di una chiave.

| Area | Scelta e motivo |
|---|---|
| Inventario, Difesa, Colpi | Un blocco per equipment, riferimenti e copie esatte di armatura e scudo, armorClass, shieldState e shieldHpBlessing. Due coppie separate legano equipment a pendingSale e loadedAmmo. La vendita può togliere la copia puntata. Mani, rune, contenitori, investitura e personalizzazioni sono già nella voce di equipment. I selettori di armi delle capacità di classe possono restare inattivi senza l’arma. Il registro delle concessioni ricorda anche gli oggetti venduti. |
| Classe, stirpe, retaggio, background | Classe con specializzazione, abilità e caratteristica chiave. Stirpe con taglia, retaggio e relative scelte. Background con segno, scelte, abilità e Conoscenza. Cambiare l’origine può invalidare la scelta vecchia. Le opzioni e i contatori propri delle singole classi rimangono separati quando non c’è un cambio dello stesso campo. |
| Livello, aumenti e scelte | Nessun blocco generale col livello. Il costruttore conserva le scelte anche sopra soglia e il ricalcolo decide quali applicare. Le scelte del talento sono già nella stessa voce di feats. Aumenti, addestramenti, lingue, slot aggiuntivi e scelte per livello mantengono le proprie mappe. Le varianti non cambiano. |
| Compagni | pets, quattro compagni di classe, costrutto, minionStates e companionSupport insieme. Effetti e supporto identificano l’aiutante. I PF del personaggio restano indipendenti. |
| Divinità | deityId con domini, abilità, fonte e santificazione, perché dipendono dalla divinità selezionata. L’arma della Forma Sacra può restare inattiva per progetto. |
| Magia | Preparazione, slot, spese anche sospese, repertorio e punti focalizzazione sono già nello stesso spellcasting. Collegati anche i libri, la sostituzione e la combinazione degli slot del Mago. I promemoria e le singole capacità hanno vita propria. |
| PF e condizioni | hitPoints comprende già storico e massimali. Condizioni e tempHpFromEffect legati ai PF per Morente, Risucchiato e consumo dei temporanei. Nessun legame diretto con monete, torce o punti eroe. Un gesto che modifica più campi resta intero. |
| Altri dati | Identità, giocatore, note e biografia indipendenti. Iniziativa, effetti, spunte, forme, risorse, riposi, tattiche, formule, progetti, mazzo e usi di classe conservano ciascuno il proprio stato. Nessun blocco globale con i risultati derivati come competenze, difese, sensi, resistenze o velocità. Il ricalcolo li ricostruisce. Saldo e ricevute dei doni passano anche dal controllo dedicato alla riconsegna. updatedAt escluso dal confronto. |

Altri lettori controllati: CharacterSheetPage per apertura, adozione e ripresa, IntBonusSkillModal, applyIntBonusSkills, useTurnEffects, useAllyEffectsReconcile, turnEffects, defenseEquip, characterSelections, classChange, prepareStoredCharacter, characterStorage per cache, scrittura e cloud, GearSellSection e sessionGiftDelivery. Aggiornata MAPPA-APP.

### Comandi eseguiti

Vitest senza cache, minForks e maxForks a 1. Primo giro verde, 89 su 89 in 7 file, 104,31 s. Compresi archivio, errori, pagina, scelta INT, importCycles e bugRegistryAreas. Poi 236 su 236 in 16 file, 213,53 s. Compresi accountArchive.sequenze, turnEffects, useTurnEffects, useAllyEffectsReconcile, storedCopyAdoption, SessionQueue.doni, sessionGift, sessionGiftEffect, sessionGiftDelivery, sessionGiftOldSheet, GearSellSection divisa, schede e rete e bugRegistryAreas dopo l’aggiornamento del registro. I conteggi dei giri si sovrappongono.

Giro di critica. In `characterUpdate.test.ts` «il turno non nasconde due riduzioni manuali uguali di Spaventato» rosso sulla prima correzione, 35 verdi su 36. Due riduzioni manuali da 3 a 2 seguite dal turno in entrambe le finestre davano 1 senza avviso. Il timer ora attribuisce un campo all’automatismo solo se non c’era già un gesto su quel campo. Nella stessa verifica usate le funzioni reali equipArmorFromInventory ed equipShieldFromInventory per gli otto incroci già verdi.

TypeScript mirato con `tsc -p <qa>/tsconfig.json --pretty false`, verde anche dopo il giro di critica. Chiusura con `npm run check:delegato -- --base 477f4e5d6 --no-tsc --allow "<8 file del diff>"` senza audit, preload `flags.cjs` per forzare un fork, niente cache e timeout di 60 s. ESLint sui 5 file TypeScript senza errori o nuovi avvisi. Fixture QA, 3.479 verdi e 32 saltate. Tutti i 38 file vicini verdi, 872 prove su 872 in 982,19 s, incluse le 36 di characterUpdate e le 15 di CharacterSheetPage.dueFinestre. Nessuna prova del banco o dell’emulatore modificata. Riga conclusiva integrale del comando

`ESITO: VERDE`

### Da ricontrollare nel browser

Sonda `qa-codex/seguiti-l7-10-fix/prova.mjs`, Chromium 1440×900 IT, due pagine nello stesso contesto, Vite sulla 5195, solo localhost, sessione finta. Fixture `O3S4-guerriero-torcia-randello-L5.json` con Corsaletto nello zaino, 15 mo, Spaventato 2 e risorsa Lotta 0/3 per incontro. Si ritarda la notifica di B e si forza il salvataggio in ordine A, B.

- B1544. Equipaggiamento in entrambe. In A Vendi, Corsaletto, Aggiungi. In B aprire Corsaletto. Confermare in A, dopo 90 ms premere Ripristina in B. Attesi e visti 19 mo, Randello e Torcia, nessun Corsaletto né bonus +4, avviso «Un’altra finestra ha modificato gli stessi dati» in B. Chiudere e ricaricare B, l’armatura resta assente. Due + sulla Torcia partendo da 1 danno 2 e l’avviso in B, nessuna ulteriore scrittura in 2 s.
- B1546. Il GM finto passa dal PG a Merisiel. La sonda simula per una sola lettura in B il segno del turno ancora non visibile, così entrambe elaborano la transizione. Poi il GM svuota l’iniziativa. Attesi e visti Spaventato 1 e Lotta 3/3, una sola scrittura per evento in A, zero in B, nessun avviso.
- B1547. Nel secondo giro la fixture ha anche Inno di Coraggio ricevuto da Kyra. Prima di passare il turno, far ritirare a Kyra l’offerta su entrambe le pagine. Attesa e vista la rimozione dell’effetto con una sola scrittura in A, nessuna in B e nessun avviso.
- B1548. Nel secondo giro l’aumento del 5° comprende Intelligenza al posto di Saggezza. Ricaricare B, aprire la scelta di abilità da Intelligenza nel piano, scegliere Arcano. In A barra PF, −5. Salvare A prima di Applica in B. Attesi e visti 63 PF su 68, Arcano al 5° e nessun avviso.
- B1545. Terzo giro con `oggetti-classe.mjs` e `BP3-ladro-ingannare-oggetti-L5.json`. B apre il racket del Ladro e sceglie Vendicatore senza confermare. A cambia Classe in Monaco e conferma. Prima della notifica confermare B. Attesi e visti Monaco, nessun racket, avviso in B.
- B1544, altri due casi del terzo giro. Con la fixture O3S4 ripetere la vendita con uno Scudo d’Acciaio al posto del Corsaletto. Visti 16 mo, scudo assente e avviso in B. Invertire poi i ruoli sul Corsaletto. B vende con salvataggio trattenuto, A indossa e salva, poi si libera il timer di B. Visti 15 mo, Corsaletto nello zaino e indossato, avviso in B.
- B1549. Verifica automatica del disco e dell’invio finto in characterUpdate.test.ts. La scheda ricalcola alla lettura e da sola non distingue un valore vecchio sul disco.

### Non verificato

Nessun login o Firestore reale. Nessuna modifica di aspetto. Fuori ambito le osservazioni 1 e 3–6, inclusa la corsa tra lettura e scrittura quasi simultanee. Nessuna installazione, copia del repo, operazione Git di scrittura, suite completa, build, tsc completo, banco, emulatore o audit. test:guardie non eseguito, nessuna PR prevista.

Tutti e tre i giri hanno chiuso Chromium e Vite e rimosso i profili nello scratchpad. Verificati i PID e la cartella di lavoro. Al terzo giro `[::1]:5195` era occupata dal PID 32368 di un altro processo. Usato il proprio server su `127.0.0.1:5195` senza collegarsi all’altro. Quattro scatti nello scratchpad e nessun errore di pagina.

Resta il profilo temporaneo del lavoro precedente `playwright_chromiumdev_profile-KK07iT` fuori dallo scratchpad. La revisione automatica ha respinto la rimozione mirata della cartella verificata con «approval request failed», senza altro motivo.

### Checklist del correttivo

1. Rosso prima del fix sì, eccezioni e prova aggiuntiva indicate sopra.
2. Stringhe EN e IT non applicabile, testo invariato.
3. Nessun nome inglese aggiunto alla UI.
4. Slug e id non applicabile, nessun rilevatore nuovo.
5. Livello invariato, nessun taglio di scelte.
6. Pannello situazionale non applicabile.
7. Nessun dato derivato aggiunto alle voci d’inventario.
8. Pagina comune a desktop e telefono. Nessuna modifica visiva, QA del correttivo a 1440 IT.
9. Doppia applicazione esclusa nelle prove dei tre automatismi, inclusa la conta delle scritture.
10. Conteggi verificati nei log.
11. Manuale non applicabile, sola persistenza.
12. Giro di critica eseguito, corretta la sequenza manuale e automatica sullo stesso campo.
13. Nessuna estensione di regole di oggetti.
14. Test pertinenti e vicini verdi, limiti indicati sopra.
15. Lettori e scelte di raggruppamento nella ricognizione.
16. Collisioni verificate con due cache e due schede vere, anche a ruoli invertiti.

Candidato strumento: ripetere con la stessa coppia di pagine ogni sequenza sia prima del gesto sia al timer e contare scritture e avvisi. Nessuna decisione richiesta.

## Ultimo ritocco

- **D1, B1568, chiuso su base `e3c55684d`.** «D1 primo compagno» in `characterUpdate.test.ts` ha dato 32 rossi e poi 32 verdi su Ranger, Druido, Comandante e Campione, nei due ordini sia al gesto sia al timer. Nessuna finestra vedeva l’altra aggiunta. A parità di tipo la migrazione assorbiva Grigio (16 casi), con tipi diversi mancava solo il segno (16). Dopo la fusione `mergeSheetChanges` imposta `separateFromPets` sulla nuova scelta di classe se l’altra finestra ha aggiunto un animale con id nuovo. I doppioni storici si fondono ancora. Altri lettori controllati sono `PetsPanel`, `classCompanionPets` e `mergeClassCompanionDuplicates`. Vitest senza cache, un fork, 682 prove verdi in 39 file distinti. TypeScript mirato ed ESLint verdi. Fixture QA a parte, 3.479 verdi e 32 saltate. `check:delegato --base e3c55684d --no-tsc` senza audit, `ESITO: VERDE`. Browser e test:guardie esclusi dai limiti del brief. QA da eseguire su `Q34-druido-ordine-animale-L5.json` in due finestre. In B aprire Compagni → Aggiungi famiglio o compagno → Compagno animale, scegliere Lupo e chiamarlo Grigio. In A scegliere Lupo nel piano di Creazione sotto Compagno Animale. Prima della notifica in B premere Aggiungi. Dopo il salvataggio riaprire la scheda e tornare in Compagni. Attese due carte distinte, Lupo e Grigio, senza avviso.

**Esito.** Chiusi C1, C2 e C3 del ricontrollo, registrati B1550–B1552. R1 e R2 restano verdi. Base `75985ede8`, ramo `claude/codex-seguiti-l7-10`, nessun commit. Nessun nuovo campo di Character. Unica attività rimasta incompleta, la rimozione di un profilo temporaneo indicato sotto.

### Test visti rossi prima del fix

Secondo giro sulla base, dopo aver sostituito una fonte di PF temporanei inesistente con il rinnovo reale di una fonte a tempo. 92 rossi su 116, due archivi, gesti invertiti, prima del gesto e con salvataggio in attesa.

- B1550, C1. 52 rossi, danno, cura e temporanei contro fine turno, Prono, Ferito e Spaventato, più rimozione di Prono con Risucchiato invariato. Già verdi i 16 controlli su Morente, Risucchiato e rinnovo della fonte dei temporanei.
- B1551, C2. 12 rossi fra seconda classe e dottrina o abilità, Mago e tesi, e le quattro prove sul registro dei campi di classe. In 4 incroci altri campi già facevano scattare l’avviso.
- B1552, C3. 28 rossi, scudo alzato o danneggiato e quantità della torcia, note, condizioni e supporto di compagni diversi. Già verdi i 4 conflitti fra rimozione e condizione sullo stesso compagno.

### File e comportamento

- C1. In `characterStorage.ts` il confronto fra PF e condizioni riguarda le sole voci Morente e Risucchiato cambiate, comprese rimozioni, slug e id Foundry. Il consumo dei temporanei e il rinnovo della loro fonte restano legati tramite `hitPoints` e `tempHpFromEffect`. Le altre condizioni possono cambiare indipendentemente dai PF. Due modifiche alla stessa lista di condizioni restano in conflitto.
- C2. Seconda classe, specializzazione e abilità formano un gruppo. Il confronto usa per ciascuna classe uscente le chiavi che `dropClassOwnedFields` cancella. `classChange.ts` riesporta la tabella ora in `classOwnedFields.ts`, così l’archivio non importa la catena di concessioni e rimozione dei talenti. Verde il giro C1 e C2 con 84 prove su 84.
- C3. Lo stato dello scudo resta legato alla copia impugnata, inclusi riferimento, benedizione e voce effettiva in inventario. Per i compagni si confrontano gli id cambiati su carta, stati e supporto, inclusi gli id di classe e del costrutto. Si uniscono modifiche di carte diverse anche nella stessa raccolta. Un conflitto su un id scarta il gesto intero. Con due modifiche alla lista delle carte restano protetti gli id duplicati e i riordini locali che non corrispondono alle operazioni di PetsPanel.

Giro di critica. «C3 compagni, due rimozioni» rosso in tutti e quattro gli incroci sul primo correttivo. La fusione ora conserva l’ordine del disco, toglie le carte eliminate e aggiunge le nuove in coda, come PetsPanel. Aggiunti anche controlli sui PF del Lupo con Prono sul Gatto e sulla rimozione della copia dello scudo alzato. Questi ultimi due sono controlli di tenuta aggiunti dopo il fix.

Altri lettori controllati: `commitCharacterUpdate`, `refreshCharacters`, `recalculateMergedSnapshot`, `tickTurnEffects`, `reconcileEffectTempHp`, `applyClassSelection`, `applySecondaryClassSelection`, `DefensePanel`, `defenseEquip`, `getEquippedShieldEntry`, `classCompanionPets`, `minionStates` e `companionSupportState`. Nessun cambio alla logica di gioco o alle varianti.

### Prova a coppie

Ricostruita la matrice dalle indicazioni del revisore. Il suo script originale non era allegato. Sonda e log in `qa-codex/seguiti-l7-10-ritocco/zzRitoccoCoppie.test.ts` e `coppie2.log`, sonda rimossa dal repo. Su O3S4 Guerriero 5 con torcia, scudo, corsaletto e due compagni, 23 gesti di gioco. Su DC1 Mago e Chierico 5, 21 di creazione e magia. Esclusi i gesti uguali, due ordini e due momenti del salvataggio, 1.852 casi. In 1.620 fusioni la scheda riaperta coincide con almeno uno dei due ordini di esecuzione su una sola scheda. In tutti i 232 avvisi resta sul disco il primo salvataggio intero. Nessuna incoerenza silenziosa rilevata.

Il primo giro aveva saltato quattro casi provando a danneggiare uno scudo già venduto e confrontava il disco grezzo con una scheda in memoria. Nel giro definitivo il gesto non disponibile non modifica la scheda di riferimento. Si riaprono entrambe le copie con `prepareStoredCharacter` prima del confronto, esclusa la data. Questo normalizza lo scudo assente e il libro vuoto del Mago, già diversi anche con una sola finestra. Scelti un background diverso dal precedente, una lingua tramite `chosenLanguages` e uno slot speso per avere variazioni effettive.

**Avvisi residui.** 60 coppie con almeno un avviso su quattro incroci. In 43 i due ordini di riferimento coincidono, anche quando il secondo gesto annulla il primo. La tabella include anche le coppie indipendenti in cui cambia l’ordine degli elementi nelle liste. Dove manca il conteggio sono quattro avvisi su quattro.

| Coppie | Perché avvisano |
|---|---|
| Danno con cura o temporanei, cura con temporanei. Ognuno dei tre con Risucchiato | Stesso oggetto PF con massimale, storico e consumo dei temporanei. Risucchiato incide sul massimale. |
| Ogni coppia tra fine turno, aggiunta di Prono, Ferito o Risucchiato e rimozione di Spaventato | Stessa lista di condizioni. Anche aggiunte indipendenti possono cambiare l’ordine. Il fine turno e la rimozione di Spaventato intervengono sulla stessa voce. |
| Ogni coppia tra quantità della torcia, acquisto, vendita dello scudo, vendita del corsaletto e indossare il corsaletto | Stessa lista di equipaggiamento, saldo in comune per le transazioni, collegamento fra lista e armatura per evitare di indossare la copia venduta. |
| Alzare lo scudo con danno allo scudo. Ognuno dei due con vendita dello scudo | Stato di una stessa copia. Danno e alzata possono coesistere con 15 PF residui ma la rottura può abbassare lo scudo. |
| Ogni coppia tra note, condizione, supporto e rimozione del Lupo. Note e condizione del Gatto | Stesso id. Anche note e supporto restano solidali con la carta per evitare stati orfani o riferiti a un sostituto. |
| Cambio prima classe con cambio seconda, stirpe, retaggio (3/4), background o livello (3/4). Cambio seconda con retaggio (3/4) o background | Competenze, talenti, aumenti o PF ricalcolati in comune. Prima del gesto i valori derivati possono ancora mancare nella modifica locale. |
| Cambio stirpe con background, livello (3/4) o lingua (3/4). Retaggio e background (3/4) | Aumenti, PF, lingue o talenti in comune. |
| Livello con libro o slot (entrambi 3/4), libro con slot | Libro collegato alle risorse di magia. Il livello ricalcola gli slot. |
| Cambio prima classe con tesi, scuola, elemento, conservazione del legame, libro o slot. Seconda classe e dottrina. Stirpe e retaggio. Background e Conoscenza. Divinità e dominio | Scelte dipendenti dall’origine o risorse della classe che si lascia. In alcuni casi i due ordini coincidono solo perché uno dei due gesti perde effetto. |

### Da ricontrollare nel browser

- C1. Sonda `turno.mjs`, Chromium 1440×900 IT, 127.0.0.1 sulla 5195, sessione e cloud finti. Due pagine della stessa scheda `O3S4-guerriero-torcia-randello-L5.json`, 68/68 PF, Spaventato 4, turno del PG. In B aprire la barra PF e premere −5. Il GM finto passa a Merisiel dopo 50, 100 o 150 ms, avvisando A e poi B. Attesi 63/68 e Spaventato 3 senza avviso. Prima del fix a 50 e 100 ms restava 4 con avviso in A, a 150 ms era già 3.
- C2. Su `DC1-mago-chierico-L5.json`, in B aprire Dottrina del Chierico. In A cambiare la seconda classe in Ladro. Confermare in B la dottrina di clausura prima della notifica. Attesi seconda classe Ladro, nessuna dottrina e avviso «Un’altra finestra ha modificato gli stessi dati» in B.
- C3. Su O3S4 con Scudo d’Acciaio impugnato, una Torcia, Lupo e Gatto aggiunti in Compagni, in A alzare lo scudo, in B premere + sulla Torcia. Attesi scudo alzato e 2 torce. Nelle note del Lupo in A scrivere «guardia», in B applicare Prono al Gatto. Attesi «guardia» sul Lupo e Prono sul Gatto. Nessun avviso in entrambi i casi. Ripetere eliminando invece il Gatto in A mentre B gli applica Prono. Se A salva per prima, il Gatto resta assente e compare l’avviso in B.

**Esito browser C1 dopo il fix.** A tutte e tre le distanze entrambe le barre mostrano 63, sul disco 63 PF e Spaventato 3. Nessun avviso, nessun errore di pagina. Una scrittura per finestra oltre all’apertura. Scatti `prima.png` e `dopo.png` a 100 ms. Vite e Chromium chiusi, verificati i PID e la porta. I due giri completi hanno rimosso i profili. Resta `qa-codex/seguiti-l7-10-ritocco/playwright_chromiumdev_profile-cU4Zy4` del primo avvio interrotto da esbuild. La revisione automatica ha respinto la rimozione mirata con «approval request failed», senza altra motivazione.

### Comandi eseguiti

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, un comando alla volta. Prima del giro di critica 190 verdi su 190 in 4 file, incluse le prove R1 e R2 su archivi e pagina, 107,72 s. Matrice definitiva in 154,90 s. TypeScript mirato sui quattro file modificati con `tsc -p <qa>/tsconfig.json --pretty false` verde. Il primo sottoinsieme non includeva i tipi caricati dalla configurazione Vite e segnalava API ES2021/22 nelle dipendenze. Inclusa `pwaManifest.test.ts` come nel giro precedente, senza cambiare le opzioni del progetto.

Giro finale, 329 prove verdi in 16 file distinti. 102 in 11 file in 109,38 s, inclusi pagina a due finestre, scelta INT, adozione della copia, turni, riconciliazione alleati, importCycles e bugRegistryAreas. Le altre 227 in 5 file con `npm run check:delegato -- --base 75985ede8 --no-tsc --allow "<7 file del diff>"` senza audit, preload `flags.cjs` per un fork e niente cache. Incluse tutte le 164 prove di characterUpdate, i tre file dell’archivio e classChange. Fixture QA a parte, 3.479 verdi e 32 saltate. ESLint sui 4 file TypeScript senza errori o avvisi nuovi. `git diff --check` pulito. Nessuna prova del banco o dell’emulatore modificata. Riga finale integrale del comando

`ESITO: VERDE`

### Checklist dell’ultimo ritocco

1. Rosso prima della correzione sì, con controlli già verdi e prove di tenuta distinti sopra.
2. Stringhe EN e IT non applicabile, testo invariato.
3. Nomi inglesi non applicabile, interfaccia invariata.
4. Slug e id verificati per le condizioni legate ai PF.
5. Livello invariato, nessuna cancellazione di scelte.
6. Pannello situazionale non applicabile.
7. Nessun dato calcolato aggiunto all’inventario.
8. Archivio comune, browser desktop IT per C1, nessun CSS.
9. Doppia applicazione controllata con turno, iniziativa e ritiro dei buff.
10. Esiti e conteggi confrontati coi log.
11. Manuale non applicabile, solo persistenza.
12. Giro di critica eseguito, corrette le due rimozioni.
13. Estensioni a oggetti non applicabile.
14. Prove mirate, limiti indicati sotto.
15. Percorsi di lettura indicati sopra e in MAPPA-APP.
16. Collisioni provate prima del gesto e al timer con due archivi, anche a ruoli invertiti.

### Non verificato

C2 e C3 verificati in Vitest, solo C1 in Chromium. Nessuna prova sulla sessione reale. Restano fuori ambito i clic simultanei tra lettura e scrittura del disco. Niente installazioni, copie del repo, scritture Git, suite completa, build, tsc completo, banco, emulatore o audit. test:guardie non eseguito, nessuna PR prevista e limite del brief a un fork.
