# Aggiungere una classe al banco

La prima coppia dopo il pilota è documentata in [atteso Chierico e Guerriero](atteso-chierico-guerriero.md).
I risultati delle prove locali sono nel [report](../report/banco-classi-codex.md).

## 1. Scrivi l'atteso prima di aprire la scheda

1. In `src/certificazione/atteso/<slug>.json` scrivi l'identità, le competenze, le scelte e i 20 livelli.
   In `gains` vanno le novità di quel livello, in `state` il totale raggiunto. Controlla il primo e l'ultimo livello di ogni intervallo.
2. Leggi la description **intera**, comprese frequenza, costo, bersagli, durata ed eccezioni. Confronta il manuale in sola lettura.
   Se il manuale diverge dai dati, verifica le errata su Archives of Nethys. Annota pagina e collegamento, senza ricopiare il manuale.
   In `interpretations` separa la lettura principale dall'alternativa, con il percorso preciso e la ragione.
3. Scrivi le sottoclassi in `subclasses` e gli archetipi in `classArchetypes`. Una soglia di `rankOverlay` vale fino alla successiva.
   Distingui concessioni automatiche, posti obbligati, privilegi sostituiti e opzioni aggiuntive. Una lista vuota è una previsione verificabile.
4. In `atteso/talenti/<slug>-<livelli>.json` aggiungi solo le voci nuove. Cerca prima per slug e ID Foundry in **tutti** i file.
   Distingui effetti numerici, abilità, concessioni, scelte condizionali e situazioni. Per una voce condivisa riprova anche le classi precedenti.
   Cerca anche i talenti concessi dalla dottrina e i figli delle Dedizioni senza il tratto di classe. In numeri controlla le righe
   «atteso mancante» anche a zero scarti. Verifica sia la copia isolata sia la perdita del figlio insieme alla fonte.

## 2. Definisci il piano

In `src/certificazione/classi.json` aggiungi la classe **in coda**. La chiave è lo slug. L'ordine determina gli indici globali.
Riporta lo slug anche in `ClasseScelta` in `oracolo/tipi.ts`. Il banco confronta il tipo con le chiavi del catalogo in `banco/piano.test.ts`.
L'oracolo deve restare indipendente anche negli import di tipi. Aggiungi la classe a `Classe` solo quando ha una tabella in `oracolo/classi.ts`.

- `nome` è il nome inglese. `chiave` è la caratteristica di partenza. In `varianti` elenca le sottoclassi e le chiavi fra cui si può scegliere.
  Per una classe senza sottoclasse usa una variante con il nome della classe. `partenza` è la specializzazione degli scenari K2, vuota se assente.
- Per le classi successive al pilota usa `rotazione`. Alterna `resto` fra 0 e 1 per cambiare le origini.
  Inserisci `abilitaDaScegliere` anche se vuota. Abilita `conGruppi`, `conDivinita` e `preparati` solo se servono.
- Il piano a seme 1 copre le varianti, concatena i prerequisiti e aggiunge PG finché copre nuove voci.
  Esegui `banco/piano.test.ts` e riporta il conteggio in `pg`. Non tagliare il piano per farlo rientrare in una stima.
- Controlla concretamente le scelte opposte, le sostituzioni quando si è già addestrati, i livelli prima/dopo ogni soglia,
  almeno un archetipo con posto imposto e il recupero dei talenti risalendo di livello. Diversifica stirpe e background.
- Le scelte che il JSON non dichiara si descrivono in `banco/scelteTesto.ts`. Un requisito non decidibile va contato e motivato.

## 3. Verifica prima di allargare

Dalla radice, un comando per volta. In locale usa sempre `--poolOptions.forks.maxForks=2`.

```text
npm test -- --run src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts --poolOptions.forks.maxForks=2
npm test -- --run src/certificazione/banco/piano.test.ts src/certificazione/banco/vari.test.ts --poolOptions.forks.maxForks=2
node scripts/giro-banco/matrice.mjs
```

Per una prova pesante imposta `CERT_PARTI` alla somma dei PG e `CERT_PARTE` all'indice da zero.
Con 87 PG, gli indici 65, 67 e 75 corrispondono a cleric-01, cleric-03 e fighter-01.
Scegli un solo file e il titolo della prova sui PG in `scripts/giro-banco/prove.json`. Esempio PowerShell per il primo Chierico

```powershell
$env:CERT_PARTI='87'
$env:CERT_PARTE='65'
npm run test:cert -- src/certificazione/strati/scelte.cert.test.ts -t "controlla righe e offerte" --poolOptions.forks.maxForks=2
Remove-Item Env:CERT_PARTE, Env:CERT_PARTI
```

Schema, riferimenti, inventario e piano partono dai dati. Il giro in CI usa il piano condiviso per numeri, situazioni, scelte,
proprietà, scheda, comandi, pannelli, salvataggio, browser e contratti sui PG.
Gli scenari K2, i casi sintetici e le sequenze dedicate hanno una copertura propria.
La matrice dimensiona le parti dal conteggio dichiarato. Il confronto finale pretende gli stessi PG in ogni strato.

### Prima di affidare i nuovi PG alla CI

1. Per ogni concessione condizionata annota cosa c'era **prima** del gesto. Prova il ramo senza il talento, il ramo con il talento già preso e quello con la copia futura. Verifica casella presente o assente, scelta realmente offerta, salvataggio, ripresa e registro RIDATE. In K6 riserva uno spazio legale sotto la soglia anche per le dedizioni di 2°. Un bonus di classe non occupa il posto manuale.
2. Ricostruisci i legami di ogni fonte. Una scelta può dare più fratelli obbligatori, una dottrina predefinita può apparire insieme alla classe, un posto temporaneo può dipendere da un talento. Per K4 confronta due sequenze eseguibili che arrivano alle stesse scelte. Verifica anche il ritorno del posto, i figli, le copie e le decisioni salvate.
3. Incrocia il valore al livello, la differenza togliendo il talento e la stessa misura con equipaggiamento. Includi i figli concessi, il Pugno, i tre attacchi, attacchi magici e CD separati, bonus alle sole abilità non addestrate, PF del retaggio, portata della stirpe, tratti e sostituzioni di privilegi. Controlla prima, alla soglia e dopo il cambio di gruppo.
4. Per ogni carta e spunta annota stato iniziale, condizione, bersaglio, equipaggiamento richiesto e chiavi che devono restare ferme. Prova anche lo spegnimento, il rifiuto senza requisito, le due alternative di un predicato e un bersaglio estraneo. In K1/K5 distingui i bonus scritti dal giocatore da quelli ricalcolati dopo una condizione.
5. Confronta il testo del privilegio sostitutivo nelle due lingue. Se il controllo linguistico individua un titolo, verifica il contesto nel glossario e conserva una prova negativa sul testo circostante. Nel riepilogo separa gli scarti dei PG costruiti, i rifiuti comuni a più strati e la copertura persa per interruzione di una parte. Un contatore incompleto richiede un nuovo passaggio in CI.

### Prima di estendere il giro

- Dopo ogni nuova prova del banco in `strati/` o `contratti/`, aggiorna `scripts/giro-banco/prove.json` e lancia `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs`.
- Prova le etichette delle somme in italiano e inglese, anche con una parte nulla, una negativa e una mancante. Per un’azione omonima di un talento confronta il testo con la fonte della riga. Prova il testo dell’altra fonte come caso negativo.
- Nelle sostituzioni verifica l’addestramento **prima** della concessione. Controlla l’offerta completa, compresa Conoscenza quando la scelta è libera. Confronta i benefici concreti anche se la seconda casella ha un’etichetta fissa, come l’arma della seconda divinità.
- Confronta ogni risposta di `choices` allo stesso indice. Ai fini della decisione un buco, `null` e la stringa vuota sono equivalenti. Lo schema di salvataggio continua a esigere stringhe. Prova anche la perdita e lo spostamento di una risposta reale.
- A ogni salto controlla separatamente decisione, genitore, figli e ordine. In K1 ricava dalla fonte le concessioni che restano salvate scendendo sotto soglia, anche sul PG speso. Verifica che ci sia una sola copia identica e che i derivati tornino quelli precedenti. Per un talento temporaneo che si spegne documenta il requisito perso e verifica il ritorno della proiezione dalla scelta originale.
- Per gli slot che cambiano rango verifica la tabella completa e gli usi al ritorno. Per un bonus a una singola copia leggi il nome della scelta nel JSON e prova il mancato cumulo e un secondo bersaglio. Usa lo stesso dado del retaggio a mani nude in numeri e K7.

## 4. Leggi i risultati

- Controlla prima i posti vuoti, le voci senza copione, le righe non giudicate e le fonti senza comando.
  La prova 25 di `numeri.cert.test.ts` confronta tutte le lacune con `eccezioni.json`. Togli una lacuna appena una classe copre la voce.
  Ogni nuova eccezione richiede motivo e prova positiva. Un difetto dell'app resta visibile.
- Se il risultato differisce, riduci il caso alla prima scelta o soglia, verifica la fonte e cerca gli altri casi nel catalogo.
  Scrivi gravità, quantità e riproduzione nel report. Distingui i limiti del banco dagli errori di gioco.
- Il giro completo, i tempi aggiornati e i casi non provati localmente spettano alla CI.

## Dove serve ancora codice

Un nuovo tipo di scelta richiede lettura indipendente, gesto in `azioni.ts`, esecuzione in `sessione.ts`, replica in `strati/proprieta.ts`
e gesto browser. Le frasi di prerequisito, i privilegi solo testuali, le risorse e i tipi di incantatore nuovi richiedono regole e prove.
Verifica la rimozione della fonte e le copie in K3/K4. Per K7 controlla il contatore «senza tabella di classe» e completa `oracolo/classi.ts`.
Le prove indipendenti di contenuto e quelle delle scelte peculiari restano da scrivere. Controlla anche le attese numeriche nelle prove della CI.
