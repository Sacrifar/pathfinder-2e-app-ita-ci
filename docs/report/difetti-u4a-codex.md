# U4a · Zaino e definizioni mancanti

## Esito

Ramo `claude/codex-u4a`, base `4c40eef9d`, senza commit, push o PR. B1052–B1054 corretti. Nei quattro gruppi di regressione, contando una volta ogni file, **6.739 prove superate in 176 file**, 32 saltate da `qaFixtures`.

## File e comportamento

- B1052 e B1053. `characterUpdate.ts` usa la stessa migrazione di `types/character.ts` anche sulla copia completa che conserva i numeri salvati. Apertura e primo salvataggio dopo l’adozione fissano insieme copie, riferimenti, registro delle concessioni e vendita. `equipmentInstance.ts` mantiene gli id deterministici. Nessuna scrittura alla sola adozione.
- `containerCopies.ts` e `sellItems.ts` sommano le quantità ripetute e recuperano le righe sulle copie della stessa pila. Quote e id della transazione restano quelli concordati.
- B1054. `equippedDefense.ts` distingue la copia fisica dell’armatura dalle sue regole attive. `inventoryData.ts`, `defenseEquip.ts` e `sellItems.ts` seguono la prima anche quando il pacchetto manca. `GearPanel.tsx` passa dallo stesso percorso di rimozione per − e X. Tolta esplicitamente la copia senza definizione, la casella si libera senza equipaggiare altre copie. Resta il comportamento precedente per gli oggetti definiti. `encumbrance.ts` conta il Volume salvato nella capienza usata senza riattivare gli effetti sospesi.

Altri lettori controllati: `CharacterSheetPage`, `prepareStoredCharacter`, `characterStorage`, `firebaseSync`, `GearSellSection`, `sessionSale`, `sessionGiftDelivery`, `sessionGift`, `DefensePanel`, `grantedItems`, `grantedItemsActive`, `characterRecalculator`, `recalcDefenses`, `pf2e-math` e `printSheet`. Aggiornati `MAPPA-APP.md` e `BUG-REGISTRO.md`.

## Test visti rossi prima del fix

- `CharacterSheetPage.incastriZaino.dom` › B1052, vendita della prima, prima e terza, tutte e tre, doppione già su disco e quattro sequenze con due finestre. Con la conferma persa rimaneva la prima copia con la Corda. Aggiornata l’attesa del test sui tre Sacchi secondo il brief. Ora anche senza definizione sono cinque voci su disco, comprese Corda e Torcia.
- `containerCopies` › B1052 somma righe ripetute. Della pila da cinque restavano tre pezzi invece di due.
- `CharacterSheetPage.incastriZaino.dom` › B1053 modifica fra apertura e Riprova. Dopo aver dato alla vendita di prova un id valido per Firestore finto, riprodotti quattro Zaini invece di due.
- `CharacterSheetPage.incastriZaino.dom` › B1054. Armatura trascinata o spostata col selettore ancora in Difesa, «Togli» lasciava il vecchio segno di Indossato e la vendita lasciava la casella occupata. Lo scudo si spostava ma il Baule indicava 0/8. − e X lasciavano la casella occupata per entrambi. Già corretti «Togli» e vendita dello scudo. La verifica della casella vuota accetta anche la stringa vuota di `createEmptyCharacter`. Nella vendita si riprende un prezzo concordato prima della perdita della definizione.
- Giro di critica. In `containerCopies` con prima e seconda già scelte su una pila ancora intera veniva rimossa la terza. Ora la chiave di una copia singola prevale. I due casi di X del contenitore usano una voce precedente ancora marcata come contenitore.
- Secondo giro. `CharacterSheetPage.incastriZaino.dom` › B1053 una vendita adottata si fissa al primo dono. Il dono nuovo era verde. La riconsegna lasciava una sola voce da cinque pezzi. Ora `editedSnapshot` restituisce la copia normalizzata anche se la coda gli passa l’originale. Verificati 37/40 PF e nessun doppio accredito. In `containerCopies` › B1052 un doppione con suffisso di collisione restava la copia originale. La divisione ora registra tutte le chiavi effettivamente assegnate alla pila.

## Comandi eseguiti

Vitest con `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie e con limite per comando. Prima i rossi, poi 26 prove verdi per le vendite e 123 verdi su 8 file in 125 s, comprese le 29 della scheda e 9 di `importCycles` a baseline invariata. I gruppi si sovrappongono.

- Primo gruppo dei report, 35 file e 631 verdi in 235 s. Scheda con `archivi` e `stirpeZaino`, vendite divise anche senza rete e tra schede, doni, coda, Tesoro, Firebase, sessione GM, archivio, adozione, Risucchiato, istanze, stabilità sulle fixture con e senza id, listino, azioni, stampa e registro bug.
- Secondo gruppo, 120 file in 252 s, 5.585 verdi e 32 saltate nelle fixture. Compresi `CharacterSheetPage.incastriZaino.dom` (31), `containerCopies` (13), `importCycles` (9), editor, pacchetti, opzioni, acquisti, scudi, armature, pannelli, ingombro, talenti, PF, archivio dell’account, stampa, migrazione, avvio, scansioni delle scritture e delle letture dei talenti, dizionari e fixture QA. Le sequenze usano fast-check con semi da 1052 a 1055, due radici React, la stessa memoria locale, conferma persa dopo la scrittura, modifiche alle quantità, doni ripetuti, ricarica e variazioni del pacchetto. Dopo ogni passo si verificano chiavi, quantità, vendita e saldi.
- Terzo gruppo, 27 file in 181 s, 638 verdi. Ripetuti dopo il secondo giro di critica `CharacterSheetPage.archivi.dom`, `GearSellSection.divisa.dom`, `SessionQueue.doni.dom`, doni su schede vecchie, salvataggi e stabilità su tutte le fixture. Inclusi scheda mobile, rune, Colpi, difese e relativi lettori.
- Solo `gmSessionCoinGifts`, `gmItemLibraryCloud` e `gameDataModuleScan` con `--config vitest.isolated.config.ts`, 28 verdi in 28 s. Limiti per i quattro gruppi rispettivamente 540, 660, 420 e 180 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui 12 file TS/TSX modificati, dichiarazioni Vite e dadi 3D, dipendenze e lib ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js` sugli stessi 12 file, zero errori e avvisi. Limiti 240 e 180 s. `git diff --check` pulito.

## Checklist

1. Rosso prima del fix — sì, con i controlli supplementari indicati sopra.
2. Testi bilingui — n.a. Nessuna stringa nuova.
3. Nomi inglesi — n.a. Nessun cambio di etichette.
4. Slug e id — n.a. Nessun rilevatore di talenti. Provati catalogo, istanze e id mancanti.
5. Livello — n.a. Nessuna soglia modificata.
6. Situazionali — n.a.
7. Inventario — sì. Si salvano riferimenti, copie, quantità e PF dello scudo. Nessun nuovo bonus salvato.
8. Desktop e mobile — sì per i percorsi comuni. Verificati trascinamento e selettore nella pagina DOM.
9. Doppia applicazione — sì. Riprova dopo scrittura senza risposta, doppia ricezione di doni e riapertura.
10. Riscontro sul codice — verifiche e limiti elencati nel report.
11. Manuali — n.a. Sono difetti di persistenza e identificazione delle copie. Nessuna nuova regola di gioco.
12. Critica — sì, casi descritti sopra.
13. Estensione ad altri oggetti ufficiali — n.a.
14. Area — prove vicine elencate nei comandi.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, più copie, vendite con chiavi ripetute e due pagine React sullo stesso archivio.

## Da ricontrollare nel browser

Nessuna variazione grafica. Flussi verificati in happy-dom con Firestore finto.

## Non verificato

Niente browser reale, sito pubblicato, servizi remoti, certificazione, audit, build, suite completa o `tsc -b`. `test:guardie` non eseguito perché include il banco escluso dal brief. Controlli mirati al posto di `check:delegato` che usa opzioni diverse.

Il recupero di una pila già divisa si basa sulle chiavi generate per le copie. Se un vecchio salvataggio ha perso ogni legame con la pila originale, non si può dedurre quale altro acquisto dello stesso articolo fosse in vendita.

## Decisioni richieste

Nessuna.
