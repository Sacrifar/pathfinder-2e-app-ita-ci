# Aggiungere una classe al banco

La prima coppia dopo il pilota è documentata in [atteso Chierico e Guerriero](atteso-chierico-guerriero.md).
Vedi anche i report di [Chierico e Guerriero](../report/banco-classi-codex.md) e [Mago e Ranger](../report/banco-mago-ranger-codex.md).

## 1. Scrivi l'atteso prima di aprire la scheda

1. In `src/certificazione/atteso/<slug>.json` scrivi l'identità, le competenze, le scelte e i 20 livelli.
   In `gains` vanno le novità di quel livello, in `state` il totale raggiunto. Controlla il primo e l'ultimo livello di ogni intervallo.
2. Leggi la description **intera**, comprese frequenza, costo, bersagli, durata ed eccezioni. Confronta il manuale in sola lettura.
   Se il manuale diverge dai dati, verifica le errata su Archives of Nethys. Annota pagina e collegamento, senza ricopiare il manuale.
   In `interpretations` separa la lettura principale dall'alternativa, con il percorso preciso e la ragione.
3. Scrivi le sottoclassi in `subclasses` e gli archetipi in `classArchetypes`. Una soglia di `rankOverlay` vale fino alla successiva.
   Un archetipo che occupa la stessa scelta di una sottoclasse va in `subclasses` con `classArchetype` (Vindicator, Runelord).
   Cerca anche le opzioni senza etichetta e i nomi scritti senza UUID. Confronta il nome completo dei prerequisiti.
   Per esempio “Avenging Runelord Dedication” non richiede “Runelord Dedication”.
   Distingui concessioni automatiche, posti obbligati, privilegi sostituiti e opzioni aggiuntive. Una lista vuota è una previsione verificabile.
4. In `atteso/talenti/<slug>-<livelli>.json` aggiungi solo le voci nuove. Cerca prima per slug e ID Foundry in **tutti** i file.
   Distingui effetti numerici, abilità, concessioni, scelte condizionali e situazioni. Per una voce condivisa riprova anche le classi precedenti.

## 2. Definisci il piano

In `src/certificazione/classi.json` aggiungi la classe **in coda**. La chiave è lo slug. L'ordine determina gli indici globali.

- `nome` è il nome inglese. `chiave` è la caratteristica di partenza. In `varianti` elenca le sottoclassi e le chiavi fra cui si può scegliere.
  Per una classe senza sottoclasse usa una variante con il nome della classe. `partenza` è la specializzazione degli scenari K2, vuota se assente.
- Per le classi successive al pilota usa `rotazione`. Alterna `resto` fra 0 e 1 per cambiare le origini.
  Inserisci `abilitaDaScegliere` anche se vuota e `conGruppi` anche se falso. `conDivinita` sta dentro `rotazione`.
  `preparati` sta sulla classe. Prima di abilitarlo controlla da dove si prepara e come si impara.
  `abilitaBase` e `sostituzioni` descrivono una competenza iniziale aggiuntiva che può cambiare per variante.
  Se la classe sceglie fra più caratteristiche, riporta tutte le chiavi per ciascuna variante che le conserva.
- Il piano a seme 1 copre le varianti, concatena i prerequisiti e aggiunge PG finché copre nuove voci.
  Esegui `banco/piano.test.ts` e riporta il conteggio in `pg`. Non tagliare il piano per farlo rientrare in una stima.
- Controlla concretamente le scelte opposte, le sostituzioni quando si è già addestrati, i livelli prima/dopo ogni soglia,
  almeno un archetipo con posto imposto e il recupero dei talenti risalendo di livello. Diversifica stirpe e background.
- `banco/scelteTesto.ts` classifica le frasi candidate, comprese quelle che rimandano a una ChoiceSet.
  Il rilevatore non trova ogni formulazione. Verifica a mano anche “your choice” e le liste fuori dalle regole.
  Un requisito non decidibile va contato e motivato. Un talento di abilità necessario resta candidabile anche se chiede una scelta.
- Scuola e tesi del Mago sono indipendenti. `rotazione.secondaria` identifica il tag delle tesi.
  `principali` indica le scuole seguite fino al 20°. Le altre vengono selezionate sullo stato iniziale a parte.
  La prova fallisce se per una di queste servono ulteriori scelte o concessioni. Le maschere con la stessa Dedizione
  e gli stessi requisiti si provano sul medesimo posto finale. Conta a parte queste prove, che verificano selezione e scrittura,
  senza attribuire loro la copertura di livelli, stampe e riaperture del percorso principale.

## 3. Verifica prima di allargare

Dalla radice, un comando per volta. In locale usa sempre `--poolOptions.forks.maxForks=2 --no-cache`. Per i PG usa un solo file e un solo processo.

```text
npm.cmd --ignore-scripts test -- --run src/certificazione/atteso.schema.test.ts src/certificazione/atteso.test.ts src/certificazione/talenti.test.ts --poolOptions.forks.maxForks=2 --no-cache
npm.cmd --ignore-scripts test -- --run src/certificazione/banco/piano.test.ts src/certificazione/banco/vari.test.ts --poolOptions.forks.maxForks=2 --no-cache
node scripts/giro-banco/matrice.mjs
```

Per una prova pesante imposta `CERT_PARTI` alla somma dei PG e `CERT_PARTE` all'indice da zero.
Con 111 PG, gli indici 65, 75, 87 e 99 corrispondono a cleric-01, fighter-01, wizard-01 e ranger-01.
Ricalcola il totale e le posizioni da `classi.json` a ogni coppia. In PowerShell, con i dati già generati,
`npm.cmd --ignore-scripts` evita che i pretest riscrivano file fuori dal banco.
Scegli un solo file e il titolo della prova sui PG in `scripts/giro-banco/prove.json`. Esempio PowerShell per il primo Chierico

```powershell
$classi = (Get-Content -Raw src/certificazione/classi.json | ConvertFrom-Json).PSObject.Properties.Value
$env:CERT_PARTI = [string](($classi | Measure-Object -Property pg -Sum).Sum)
$env:CERT_PARTE='65'
npm.cmd --ignore-scripts run test:cert -- src/certificazione/strati/scelte.cert.test.ts -t "controlla righe e offerte" --poolOptions.forks.maxForks=2 --no-cache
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
Per i controlli mirati della CI usa `node --test --test-concurrency=1 --test-name-pattern=... scripts/giro-banco/finale.test.mjs`.
La consistenza e la dimensione della prima parte provengono da `matrice.mjs`. Non fissarle nei test.
Quando aggiungi una data generata a ogni gesto, documentala in `strati/volatili.ts`, valida il formato in `volatiliJson.ts`
e prova sia il confronto fra due orari sia il cambio di giorno. Una scelta salvata nel talento stesso va distinta da una concessione automatica.

## Percorsi che richiedono ancora un adattamento

- **Strega e Magus** hanno un libro con regole proprie. La Strega ha il famiglio. Il Magus cambia la progressione degli slot.
  Per **Druido** e **Animista** separa preparazione, fonti aggiuntive e scelte giornaliere.
- **Druido, Campione e Comandante** richiedono anche la progressione e le specializzazioni del compagno.
  Il gesto per la specie è una casella della classe. Il compagno da Dedizione resta nel pannello dei pet.
- **Animista, Cineta e Necromante** usano più caselle al posto di una specializzazione unica.
  Il tag secondario del Mago non risolve da solo i vincoli fra liste. **Stregone, Oracolo e Psichico** richiedono le proprie regole del repertorio.
- **Monaco e Campione** hanno anche magia senza slot. Oltre al numero di punti controlla l'identità di ogni magia conosciuta.
  Per **Alchimista** e **Inventore** servono risorse e formule di classe.
- Il piano ancora non compone liberamente una seconda progressione di archetipo. È un limite anche per gli archetipi
  del **Barbaro, Druido e Stregone**. I 20 livelli di una variante principale non certificano le varianti provate solo al momento della scelta.
