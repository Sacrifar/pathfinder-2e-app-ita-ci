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

## 2. Definisci il piano

In `src/certificazione/classi.json` aggiungi la classe **in coda**. La chiave è lo slug. L'ordine determina gli indici globali.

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
