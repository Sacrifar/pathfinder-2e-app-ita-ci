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

## Quattro rossi della CI 52833196412

Verifica sulla punta `2506904bf`.

- **B1989 e B2012.** Le sei prove erano già verdi dopo `cfc25cf04`. Il piano usa `getFeatSlotRows` e assegna l’etichetta Custom in base al posto. Con la vecchia attesa avrebbe mostrato Titan Wrestler nel posto ordinario e il posto acquistato vuoto. Tre nuove prove in `levelSections.test.ts` aprono la riga Custom al 3°, 7° e 15°, scelgono il talento e confrontano etichette e valori prima e dopo la riapertura. Il posto 0 resta vuoto e il posto 1 conserva Titan Wrestler. Confermata la correzione della prova, senza modifiche al piano.
- **B2008.** Riprodotti i due errori di `gmSessionDeleted`. Rileggere la coda aggiungeva un nome vuoto anche ai tiri di un altro tavolo. Ora un tiro nuovo o ritentato conserva la firma GM oppure prende il nome del PG originale. In assenza di entrambi si omette `rollerName`. Quattro prove aggiuntive, rosse prima della correzione e verdi dopo, controllano il contenuto inviato a Firestore simulato.
- **Q60.** Il Guerriero ha anche `finishing-precision`. Le descrizioni di quel talento e di `precise-strike` concordano con Player Core 2, pp. 160 e 182. Il pugno è agile e accurato, quindi al Colpo ordinario spetta +1 di precisione, fisso anche al 12°. Il d6 lo sostituisce solo con un finalizzatore. Aggiornata la voce del pugno da 1d4+7 a 1d4+8 con la precisione distinta.
- **Suggerimenti.** Il confronto di `effect-library.json` con la 35 individua Coraggio Corazzato e Osso Duro. I JSON e Battlecry! confermano entrambi. Il primo concede PF temporanei pari al livello e riduce Spaventato di 1 con armatura media o pesante. Il secondo concede metà dei PF massimi temporanei quando i PF attuali sono al massimo la metà. Entrambi durano un minuto. `tempHpFromEffect.test.ts` verifica anche i requisiti. Il conteggio dei talenti passa da 121 a 123.

Verdi 678 prove in 18 file e 50 isolate. Nessun errore nella diagnostica TypeScript mirata su 22 file. Verdi `check:delegato -- --no-tsc` e `git diff --check`.

**Alla chiusura di questo passo restava rossa una prova su quattro in `strikeDamageCaratterizzazione.test.ts`.** Il secondo confronto confermava la correzione di Q60. Le due differenze assenti dal registro CI sono chiuse nel primo ritocco qui sotto.

- Mancano DA1 e DA2, aggiunte in `c203fcadf`. Per DA1 la specializzazione dà +2 al pugno e al falcione. La competenza del Conrasu estende al falcione il grado esperto. Per DA2 il pugno ha +1 di Forza e +2 di specializzazione.
- Le due pistole di QLV-06 e quella di QLV-13 hanno un d4 aggiuntivo di precisione. B2023, `slingers-precision.json` e Guns & Gears Remastered, p. 106, confermano la categoria. Resta perforante il solo dado base.

## Primo ritocco dopo la revisione della 36

Base `d8a5dd96e`. I quattro bloccanti sono stati riprodotti in rosso. Resta in lista **Crossbow Crack Shot**. Nella stessa finestra il secondo attacco torna correttamente a 60 piedi e 2d6+2, ma un clic può riattivare il +2 senza ricaricare (Guns & Gears Remastered, p. 111).

| Caso | Esito e fonte |
|---|---|
| A1 · Stratagemma Certo | App corretta. La spunta scade con Int a inizio turno, fine incontro e riposo. Riarmando solo Int e Colpo Strategico, senza CA, resta 1d6+4+3d6. Player Core 2 pp. 103, 107 e `certain-stratagem.json`. |
| A2 · Sapienza Aggiuntiva | App corretta. La nuova Sapienza dipende da Int, anche se il talento non richiede una competenza. Ammessa per Skillful Lessons, esclusa per Stylish Tricks. Verificati anche i posti Custom e i requisiti indiretti. Player Core pp. 240–241, 251 e `additional-lore.json`. |
| A3 e A4 · Dedizione | App corretta. Stratagemma dell’Investigatore dà l’azione dal 4°. Resta vietato sostituire la caratteristica, anche per Stratega Atletico. Funzionano Stratagemma di Abilità e il +1 condizionale di Debolezze Note anche senza dadi di precisione. Player Core 2 pp. 103, 106 e talenti Investigator’s Stratagem, Athletic Strategist, Known Weaknesses. Verificato anche dopo riapertura. |
| B · danno | Aggiornate solo DA1, DA2 e le tre pistole descritte sopra. Verdi tutte e quattro le prove dell’istantanea. |

### Banco 36b

**354 righe di abilità, 156 talenti.** Limite del banco. L’atteso legge livelli e vincoli nelle descrizioni di Skillful Lessons e Stylish Tricks (Player Core 2 pp. 105, 161), l’addestramento nella descrizione della sottoclasse e la caratteristica nei dati delle abilità. I 354 casi sono stati ricontrollati anche con un posto libero dal vincolo. Nessuna esenzione per personaggio.

Campione di 15 talenti, letti per intero nei JSON e confrontati con la tabella di Player Core pp. 250–251. In ciascun caso il rifiuto è corretto.

| Sottoclasse | Talenti e abilità escluse dal posto |
|---|---|
| Interrogation, Alchemical Sciences | Cat Fall e Pickpocket (Acrobazia, Furto) per la prima. Steady Balance ed Experienced Smuggler (Acrobazia, Furtività) per la seconda. |
| Esoterica, Empiricism | Cloud Jump per la prima, Titan Wrestler e Combat Climber per la seconda. Tutti di Atletica. Esoterica dà Occultismo o Religione (Divine Mysteries pp. 288–289). |
| Fencer, Gymnast | Battle Medicine e Intimidating Glare (Medicina, Intimidazione) per Fencer. Arcane Sense (Arcano) per Gymnast. |
| Battledancer, Rascal, Braggart | Rispettivamente Quick Repair (Artigianato), Group Impression (Diplomazia) e Alchemical Crafting (Artigianato). |
| Wit | Battle Cry e Continual Recovery (Intimidazione, Medicina). |

**13 righe di classe.** L’app offre correttamente le otto voci. Il banco verifica la via alternativa anche nel verso opposto, togliendo il talento dall’offerta per prova.

| Voce e righe | Via ammessa e fonte |
|---|---|
| Dual-Weapon Reload · 5 | Pistolero, compresa la scheda su misura e le vie Pistolero, Sniper, Vanguard, Drifter. Il tratto e il testo del requisito danno la classe in alternativa a Dual-Weapon Warrior Dedication. Guns & Gears Remastered pp. 111–112. |
| Phalanx Formation · 2, Mighty Bulwark · 1 | Guardiano, rispettivamente dal 2° e dall’8°. Knight Vigilant e Sentinel sono vie alternative. Battlecry! pp. 42, 45 e prerequisiti dei due JSON. |
| Basic Arcana · 1, Basic Wizard Spellcasting · 1 | Spellshot dal 4°. Guns & Gears Remastered pp. 140–141. Per il secondo lo dice anche Spellshot Dedication. |
| Field Artillery · 1, Master Siege Engineer · 1 | Munitions Master al 6° e al 16° (Battlecry! p. 64). Rimane il grado esperto in Artigianato per Field Artillery. |
| Cast Out · 1 | Palatine Detective al 6° (Divine Mysteries pp. 288–289). Senza questa via il banco continua a chiedere Exorcist Dedication. |

Per le liste aggiuntive vale la lettura di B2033 di *Additional Feats* (Player Core p. 215). La lista sostituisce la sola Dedizione di ingresso dell’archetipo originario. Il testo generale non esplicita la sostituzione. Rimangono livello, gradi e altri talenti richiesti.

| Altre righe | Esito e fonte |
|---|---|
| Energy Ward · 1 | Banco corretto. Per le scelte all’uso legge anche il menu del talento nel pannello situazionale e confronta le opzioni con l’elenco indipendente delle otto energie (Player Core 2 p. 154). `sorcerer-06` verde, 127 caselle. Il verbale separa otto prerequisiti non leggibili dagli scarti. |
| Thassilonian Delver · 2 | Testo dell’app corretto. Il lettore segnalava proprio «eldritch» e «First». Usati «magia arcana» (GLOSSARIO-IT, Eldritch) e «scenari di Prima Edizione» come negli altri nove background della campagna. Nessuna eccezione. `barbarian-16` verde in tutte le 80 viste. |

Verdi 980 prove mirate in 30 file, compresi i cicli di importazione. Aggiornato `prove.json` e superate le 187 prove degli script di preparazione. Verdi `check:delegato -- --no-tsc` e `git diff --check`. Diagnostica TypeScript mirata senza errori sui nove file. Il controllo delegato esclude i file pesanti del banco. Ho eseguito separatamente le nove prove sintetiche di offerta, tre prove mirate delle scelte e il controllo dei comandi, tutte verdi. Nessun giro completo.

## Secondo ritocco della CI intera

1. **Riapertura** — DA1 e DA2 senza `createdAt` ricevevano una data diversa a ogni lettura dell’originale. Ora la data ignota resta vuota. `prepareStoredCharacter` completa alla prima apertura gli elenchi di incantesimi creati dopo la migrazione (intensificati e distintivi, anche focus e rituali per DA2). Restano invariati il ricalcolo ordinario e le fixture.
2. **Crossbow Crack Shot** — La prova ora impugna e ricarica la balestra. Il JSON e Guns & Gears Remastered p. 111 legano il bonus alla prima ricarica del round e al prossimo Colpo con quella copia. Verificati anche prima della ricarica, altra copia e spada.
3. **Munitions Crafter** — `crafting.formulaSlot` vale «Formula» in entrambe le lingue. Aggiunte a `SAME` solo le quattro domande numerate.
4. **Tipi** — `crackShotInstanceId` è il bersaglio della spunta e resta nel confronto dello stato. In `DifettiAnteriori` il comando verifica `instanceof HTMLElement` prima del clic.
5. **Famiglio** — In `KNOWN_CONSTANT_SLUG_GAPS` solo le quattro capacità di Divine Emissary, una volta ciascuna. Verificati i file erudite, luminous, medic e radiant in `pf2e/familiar-abilities` e il prefisso `fam-` di `getFamiliarCatalog`.
6. **Prerequisiti** — Rigenerata la baseline con il solo audit dedicato. Il diff elimina le 16 stringhe riconosciute indicate dalla CI. Audit verde anche in lettura.

- **Banco dopo int36e** — Riprodotti gli elenchi assenti dopo cambio e ripristino di classe o Dedizione, ma vuoti alla riapertura. Il ricalcolo comune ora completa le liste come la migrazione, conservando i dati salvati. In Q10r cambia solo l’ordine delle chiavi JSON.
- **Verifica** — Verdi i due casi prima rossi, le liste valorizzate e la riapertura di DA1 e DA2. Rimozione e copie verdi su `bard-19` e `barbarian-16`, a banco invariato.
