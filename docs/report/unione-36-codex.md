# Unione 36 dello Spadaccino

Genitori `273704a84` ed `e34ac3570`, base comune `5a3bc9d98`.

## Scelte di fusione

- Registro — Un solo riepilogo al 30 dicembre, con 1.797 righe distinte e conteggi per fonte, area, audit e classe. B1970–B1989 precedono B2000–B2009. Le righe dei due rami coincidono dove il numero è comune.
- Mappa — Conservati Viaggio Senza Tracce e i due paragrafi dello Spadaccino. Descrivono rispettivamente la scelta del Giustiziere, i posti e la Dedizione, gli effetti in gioco.
- Dizionari — Conservati entrambi gli import in ogni lingua. Le voci del Barbaro usano il dizionario della lingua e quelle dello Spadaccino leggono la lingua dalla singola etichetta.
- `activeRules.ts` — La scelta dell’istinto resta in `buildSheetFacts`. Le concessioni dello Spadaccino passano dopo i privilegi di classe, con precedenza della classe e valore fisso per Precisione Finale.
- `featPlanChoices.ts` — Il vincolo di Stylish Tricks vale per le opzioni e per la scrittura. Rimangono le risposte separate di Mutazione del Lignaggio e la scelta di terreno del Giustiziere.
- `featOffers.ts` e `FeatBrowser.tsx` — Solo il ramo dello Spadaccino li cambia. Il filtro e la preselezione condividono il vincolo del posto e distinguono la copia di Garanzia in modifica.
- `classFeatureStrikes.ts` e `optionalRoll*` — Le alternative di Colpo Preciso sono legate all’arma. La cancellazione a fine tiro di Furious Finish riguarda il suo identificatore. I file `optionalRoll*` coincidono col ramo di integrazione.
- `situationalEffects.ts` — Restano la gestione della parata e della mano occupata, la spunta per arma di Dual Finisher, l’ira bestiale e la resistenza del Barbaro.
- `recalcMovementSenses.ts` — Panache estende il bonus alle Velocità. Il controllo del lignaggio per Soulsight resta nel calcolo dei sensi.

## Checklist

- Ricostruite sulla base comune le 31 modifiche dei cinque moduli uniti automaticamente. Il risultato coincide con i file di lavoro.
- Verificate tutte le righe del registro e della mappa e i valori delle 8.172 chiavi per lingua. Nessuna chiave doppia o mancante.
- Verdi 1.457 prove in 99 file, compresi i cicli di importazione. Diagnostica TypeScript su 40 file senza errori o import duplicati.
- `test:guardie` con `--skip-audit` eseguito una volta sui dati già generati. Verdi 6.454 prove principali e 15 isolate, 33 saltate dalla configurazione principale.

## Test visti rossi prima del fix

Nessuna prova eseguita sui file con segnaposto. I quattro conflitti impedivano di leggere entrambi i dizionari e lasciavano il registro fuori ordine.

## Fusione del Guardiano

Genitori `52f152b5d` e `24e358ec5`, base comune `5a3bc9d98`.

- Registro e mappa — Inserite B1950–B1969 prima di B1970. Ricalcolati i quattro conteggi su 1.817 righe uniche. Verificato il testo di ogni riga rispetto ai genitori e conservati tutti i paragrafi della mappa.
- `prereqValidator.ts` — Entrambe le classi passano il testo originale, l’identificativo del talento e i tratti della concessione. Restano distinti il compagno e il talento omonimo, le alternative di lignaggio e il caso multiclasse «Guardian or Sentinel Dedication».
- `situationalDuration.ts` — `raise-haft` e `self:effect:extravagant-parry` scadono all’inizio del turno. I quattro effetti di Intensificare compaiono una volta sola.
- `characterStorage.ts` — Identico a `52f152b5d`. Restano la migrazione locale per copia e i [limiti fra dispositivi B1965 e B1968](difetti-guardiano-codex.md#limite-noto-fra-dispositivi).
- Fusioni automatiche — I 12 file coincidono con le modifiche dei due genitori riapplicate alla base. Scudo alzato e parate competono per il bonus di circostanza alla CA. La sostituzione del bonus ai Riflessi resta separata dalla gestione dei Colpi facoltativi.

### Prove del Guardiano

- Tre prove di `tempHpFromEffect` ed `EffectLibraryPickerDuration` erano rosse perché i dati generati non includevano Coraggio Corazzato e Osso Duro. Rigenerati i dati dai sorgenti uniti, senza modificare quelle prove.
- B373 in `SituationalBattleForm.test.tsx` contava due spunte anziché tre. L’armatura completa ha Baluardo anche per il Guerriero (Player Core, p. 271). Ora la prova verifica il nome nelle due lingue, il totale esatto e ancora l’assenza di Forma da battaglia.
- Verdi 2.547 prove in 137 file, inclusi i cicli di importazione. Diagnostica TypeScript mirata su 42 file senza errori o import duplicati.
- `test:guardie` con `--skip-audit` eseguito una volta per il Guardiano. Verdi 6.454 prove principali e 15 isolate, 33 saltate dalla configurazione principale.

## Composizione finale

Genitori `b0c103883` e `57f3bfddd`. Riportato a mano il secondo ritocco del Pistolero (`47a397600`), compresa B2037. Il registro contiene le 1.871 voci distinte dei due genitori, con i totali ricalcolati. Nella mappa resta una sola spiegazione dei posti extra e del consumo di Finale Furioso.

- `pf2e-math.ts` conserva l’aumento del dado di danno di Guerra di Scudi e la gestione del rinculo con Mira del Cecchino. Per Baluardo il calcolo dei Riflessi passa già da `armorReflex`.
- `situationalEffects.ts` distingue la sostituzione del bonus di oggetto ai Riflessi dall’aumento del bonus di circostanza dell’Investigatore. Le spunte di un Colpo condividono il consumo fra attacco e danno, anche quando si sceglie Finale Furioso dopo il d20.
- `situationalToggles.ts` applica la stessa esclusione fra alternative a Fortificazione Vivente, forme e Intensificare. Resta la pulizia delle vecchie spunte del Guardiano.
- `situationalToggleCoverage.audit.test.ts` prepara l’armatura per Clobber e la balestra per Crossbow Crack Shot, senza esenzioni.
- `turnEffects` gestisce le scadenze sia al tavolo sia in locale. Solo Colpo Fulminante usa `expiresAtTurnEnd`. Il cambio di turno conserva la ricarica nella finestra aperta. Guardiano, Energy Ward e Stratagemma scadono a inizio turno.
- `rollDie` serve sia il tiratore di dadi sia il promemoria dell’Investigatore. `skillFeatRestrictions` unisce le abilità ammesse nello stesso posto extra. Le sei prove B1989 ora verificano anche che il posto ordinario vuoto resti al suo indice.

Verdi 1.815 prove in 100 file, inclusi cicli di importazione, Spelldrinker e nome al tavolo, più 16 isolate. Un solo `test:guardie -- --skip-audit` con 6.454 prove principali e 15 isolate verdi, 33 saltate dalla configurazione. Diagnostica TypeScript mirata pulita su 72 file. Verdi `check:delegato -- --no-tsc` e `git diff --check`.
