# Banco delle classi · Mago e Ranger

## Difetti dell’app in ordine di gravità

Casi minimi sui lettori reali, più i riscontri dei due PG. Nessuna correzione dell’app. Gravità e probabilità qualitative secondo [DECISIONI-UTENTE](../DECISIONI-UTENTE.md). Le quantità riguardano il catalogo locale. Per i casi 1, 2, 6, 7 e 9 le altre 28 classi hanno **zero** curriculum di scuola arcana e zero libri alimentati da `initializeSpellbookWithCurriculum`. Una Dedizione può condividere un lettore.

1. **Grave, frequente col Mago specialista.** Livello 1, libro vuoto, School of Battle Magic. [Player Core pp. 195 e 198](https://2e.aonprd.com/ArcaneSchools.aspx) e `wizard-spellcasting.json` danno, in aggiunta alle scelte libere, un trucchetto e due magie di 1° a scelta. `initializeSpellbookWithCurriculum`, chiamata da `classSpellExtras`, inserisce 20 voci automatiche, tutte salvate con rango 1, fra cui Fireball e Falling Stars. Dei 17 curricula ordinari con tag, 16 danno più di tre voci. Cambiando in Mentalism sullo stesso input ne restano 40. Il libro alimenta le offerte di preparazione, che hanno anche il filtro del rango reale. Con wizard-01 al 1° getBookSpellEntries restituisce 12 trucchetti e 23 incantesimi, contro 11 e 7. Non ho provato che si possa lanciare Fireball al 1°.

2. **Grave, frequente per chi sceglie Teoria Magica Unificata.** Al 1° la scuola dà Hand of the Apprentice e col talento Advanced School Spell all’8° Interdisciplinary Incantation ([PC p. 200](https://2e.aonprd.com/ArcaneSchools.aspx), `school-of-unified-magical-theory.json`). Entrambi gli ID sono stringhe vuote in `getAllArcaneSchools`. Il parser cerca prima l’intestazione Curriculum che qui manca. Una scuola fra le 18 con tag escluse le rune.

3. **Grave, frequente dal livello 8 per chi prende Advanced School Spell.** Mago 8, Battle Magic, solo il talento di 8°. [Player Core pp. 198, 203 e 298](https://2e.aonprd.com/Classes.aspx?ID=39), `advanced-school-spell.json` e la regola di un punto per magia focalizzata fino a 3 richiedono 2. `getAdvancedSchoolSpell` trova Energy Absorption ma `calculateMaxFocusPoints` resta a 1 sia con `advanced-school-spell` sia con `5hUj7glY8YnO5sBI`. Confermato anche con wizard-01 dal livello 8, scheda, stampa, pagina 4 e controprova senza talento. Il calcolo della classe in `focusCalculator.ts` non aggiunge il secondo punto e la via di `archetypeSpellFeats.ts` legge la scuola dalla Dedizione. Tra gli analoghi diretti delle altre classi (Advanced Bloodline, Advanced Revelation, Advanced Domain) zero privi del conteggio dedicato. Il dato vale per questi tre lettori, senza estenderlo agli altri talenti di focus.

4. **Grave per i due percorsi, occasionale fra tutti i Maghi.** Mago senza archetipo, aprire la scelta di scuola e scegliere Elemental School o School of Thassilonian Rune Magic. Il selettore offre 21 scuole, fra cui entrambe. Perfino all’8°, eseguendo la scelta e `ensureClassArchetypeDedication`, si ottengono zero Dedizioni e si possono scegliere cinque tesi. Rage of Elements p. 58, Rival Academies (`runelord.json` e `school-of-thassilonian-rune-magic.json`) richiedono rispettivamente Elementalist o Runelord, con Dedizione nel posto di 2°. Runelord sostituisce la tesi con una runa e richiede il peccato. `getClassArchetypeDedications` elenca quattro archetipi non selezionabili. Oltre ai due ci sono Flexible Spell Preparation e Wellspring Magic, nessuno con la stessa offerta di scuola nelle altre classi. La lacuna della progressione degli archetipi opzionali nel piano non esclude questa verifica sulle scuole.

5. **Medio, frequente con un libro compilato.** Mago 1, Battle Magic. Aggiungere i dieci trucchetti liberi del libro e le magie di partenza con il selettore. PC pp. 195, 198 e `wizard-spellcasting.json` distinguono dieci noti più uno di curriculum da cinque preparati più uno vincolato. Il banco ottiene **10/6** a pagina 4, dove si aspettano sei preparati. `getBookSpellIds` unisce entrambe le fonti, mentre `printSpells` stampa i trucchetti di `knownSpells` contro il limite giornaliero. Verificato con il gesto del banco e senza prova di lancio. Tre altre classi condividono la preparazione da libro (Magus, Strega, Necromante). Sono candidati per la stessa confusione fra liste, zero altre riproduzioni confermate.

6. **Medio, sistematico con Magical Technologies, raro nel complesso.** Al 1° si dovrebbe poter riservare lo slot a Mending, Runic Weapon o Summon Construct (Pathfinder #215, `school-of-magical-technologies.json`). Il lettore restituisce zero voci su 20. L’ultimo slot che richiede il curriculum non ha candidati. Una lista interamente persa su 17.

7. **Medio, occasionale.** Corentyn Armada al 5° e Shadow Veils al 9°. I testi di Cheliax, Infernal Inheritance nei due JSON includono rispettivamente Aquatic Arsenal di 3° e Slither di 5°. Il confronto per nome sul catalogo delle scuole restituisce 19/20 e 18/19, mancano precisamente le due voci senza collegamento UUID. Slither esiste nel catalogo degli incantesimi, Aquatic Arsenal manca anche lì. Due liste parziali su 17.

8. **Medio, occasionale con Favored Prey.** Ranger 4, aggiungere il talento. [PC pp. 158–161](https://2e.aonprd.com/Classes.aspx?ID=36) e `favored-prey.json` richiedono di fissare alla presa una delle quattro categorie (animali, bestie, draghi, oppure funghi e piante). `parseFeatChoices` restituisce zero scelte. `rangerSimpleFeats` rileva soltanto il talento. Per confronto Favored Terrain genera la casella `terrain`. La scelta della preda non è la decisione al tavolo di usare l’azione gratuita. Zero altri talenti di classe con lo stesso elenco nel catalogo. Non ho verificato il DOM.

9. **Medio, raro al 19°–20°.** Teoria Magica Unificata, senza Superior Bond, con lo slot di 10°. [PC pp. 197–200](https://2e.aonprd.com/Classes.aspx?ID=39) e `archwizards-spellcraft.json` escludono gli usi senza consumo di slot al 10°. Nove ranghi richiamabili. `getDrainBondedItemUses` restituisce 10 perché prende il massimo senza tetto. Una scuola soltanto. Misurato il contatore, non il lancio.

10. **Minore, sistematico dal 13°, nessuna perdita di grado osservata.** Ranger 13, senza talenti. PC p. 155 e `classes/ranger.json` collegano “Weapon Mastery” a Martial Weapon Mastery (`i6563IU7x4L9oRgC`). `getReachedClassFeatures` risolve il nome prima dello UUID, restituisce Weapon Mastery (`ejP4jVQkS48uKRFz`) e quindi anche `feature:weapon-mastery`. Gli otto scarti di ranger-01 sono lo stesso errore 13–20. Le due description danno maestro nelle stesse armi. **Tre altre classi** hanno lo stesso riferimento e lo stesso risultato riprodotto al 13° in isolamento, Campione, Investigatore e Spadaccino.

## Esito

**A conclusa prima di aggiungere i PG**, ramo `claude/codex-banco-mago-ranger`, base `08a126f01`. Scritte le due tabelle 1–20 e 179 voci nuove in cinque file. Confronto separato sui lettori, nessuna modifica dell’app. La sonda sui libri non costruisce PG interi ed è stata rimossa.

**B e C concluse per il piano e la ricetta.** 24 nuovi percorsi e prove del piano verdi. Il campione locale ha tre strati rossi su otto, elencati sotto. Nessun commit. Secondo la soglia del 29 dicembre segnalo al coordinatore i casi 1–9 come gravi o medi che possono presentarsi giocando. Il caso 10 è minore. L'impatto effettivo delle offerte sulla UI richiede una verifica a schermo.

### Fonti e interpretazioni

- [Mago](https://2e.aonprd.com/Classes.aspx?ID=39), PC pp. 192–205. Slot base separati da curriculum e trucchetto vincolato. Libro ordinario 10+5 al 1°, altre due magie per livello. Le aggiunte della scuola seguono i ranghi 1–9. Teoria Unificata ha un’altra magia di 1° e un talento di 1° al posto del curriculum. [Tesi](https://2e.aonprd.com/ArcaneThesis.aspx) e `staff-nexus.json` confermano la fusione quotidiana del bastone dove il txt p. 196 descrive ancora la fabbricazione. Vincolo una volta al giorno, incantesimo preparato e già lanciato, nello stesso turno, anche tramite famiglio con la tesi pertinente.
- [Ranger](https://2e.aonprd.com/Classes.aspx?ID=36), PC pp. 152–163, 206 ss. e 383 ss. Gradi del custode 1/2/3 ai livelli 1/9/17 solo conoscendo una magia del custode. Focus massimo 3. Compagno giovane al 1°, maturo dal 6°, agile o feroce dal 10°, specializzazione dal 16°, vantaggio migliorato con Masterful Companion dal 18°. [Monster Warden](https://2e.aonprd.com/Feats.aspx?ID=4868) dà +2 alla prima difesa applicabile, il txt ha ancora +1 a entrambe. [Legendary Shot](https://2e.aonprd.com/Feats.aspx?ID=4912) non richiede espressamente Masterful Hunter come il JSON, per il Ranger al 20° il privilegio è automatico.
- Archetipi e aggiuntivi da War of Immortals (Vindicator, righe 2966–2985), Rival Academies (Runelord, righe 7654–7815), Rage of Elements p. 58, Secrets of Magic e description complete. Impossible Magic p. 108 include Breathtaking Influence anche senza tag. Per i supplementi e le avventure privi di txt consultabile la fonte è il JSON. Non ho copiato testi dei manuali.

## File e comportamento

- `src/certificazione/atteso`, schema e relative prove. Libro, slot riservati, ranghi di Vincolo e competenza del custode sono dati distinti. Le offerte di scuola e le righe numeriche leggono la stessa tabella. Il livello del personaggio resta l'indice, anche quando si scende.
- `classi.json`, `banco/assi.ts`, `inventario.ts`, `piano.ts`, `piano.test.ts`, `scelteTesto.ts`. Inseriti in coda **12 Maghi e 12 Ranger**, 111 PG totali. Indici da zero 87–98 e 99–110. Le competenze fisse delle varianti non si riprendono con le origini. Un prerequisito come Snare Crafting può richiedere scelte anche quando il riempimento ordinario le esclude.
- Mago. Il catalogo ha 72 talenti col tratto. 69 sono nei percorsi attuali. I tre che richiedono letteralmente il necromante pre-Remaster (Necromancer’s Visage, Undying Conviction e Sepulchral Sublimation) restano misurati col Chierico. Nessuna scuola moderna dichiara di essere il necromante. L'inventario verifica anche queste tre identità sui dati grezzi. Tesi indipendenti dalla scuola, esclusa la sostituzione del Runelord. Percorsi completi per Battle Magic, Rooted Wisdom con tutti e cinque i rami, Unified Magical Theory e Runelord. Le altre 16 scuole passano per il selettore sullo stesso stato iniziale. Si verificano scrittura e lettura della scelta, senza simulare 16 progressioni complete.
- I 16 talenti del Mago di 20° includono le dieci maschere di Shadows of the Ancients. Druid Dedication apre la via al Mago. Per i talenti finali con requisiti identici e senza proprie scelte o concessioni il banco prova anche le prese alternative prima di confermare quella definitiva. L'esecuzione di una prova alternativa non occupa il posto. La stampa e K3 seguono la presa definitiva. Il test negativo toglie la Dedizione e richiede il rifiuto delle alternative.
- Ranger. Tutti i 106 talenti, tre vantaggi e Vindicator, entrambe le chiavi. Il cavallo è imposto per i due talenti di Nidal. I quattro gruppi di incantesimi del custode passano per `wardenSpell`. Il percorso che richiede Animal Strength sceglie Animal Feature. La scelta di avanzamento del compagno usa il privilegio della classe.
- `banco/azioni.ts`, `sessione.ts`, `strati` e `contratti/tipiDiVoce.ts`. Gesti, confronto con i lettori, controllo delle copie. I talenti bonus esplicitamente selezionati nella tesi e nella scuola unificata sono risposte del giocatore. La loro stessa voce conserva la scelta. Le prove della riapertura mantengono distinzione fra perdita reale e impossibilità di ricostruire una risposta cancellata artificialmente. Le date del libro e della preparazione giornaliera si confrontano al giorno UTC con controllo ISO.
- `eccezioni.json` e relativa prova. Rimossi Twin Takedown, Second Sting e Bespell Strikes. Aggiunte 24 lacune di piano per i rami opzionali di Elementalist (11), Runelord (7) e Vindicator (6). In totale 52 senza copione, più le 5 di apertura preesistenti. La prova 25 sorveglia sia aggiunte sia rimozioni. Nessuna voce copre scarti dell'app.
- `scripts/giro-banco/finale.test.mjs` calcola la consistenza e la dimensione della prima parte. Ricetta aggiornata in `docs/certificazione/aggiungere-una-classe.md`.

Altri lettori controllati: inventario grezzo, selettori scuola e tesi, scelte di talento, caricamento dei privilegi raggiunti, ricalcolo, riserva di focus, libro, uso del Vincolo, preparazione, stampa, pagina 4, salvataggio e riapertura. Il controllo dei testi della scheda e il confronto con le regole misurano cose diverse. Una scheda leggibile può riportare un numero sbagliato.

## Comandi eseguiti

- Vitest mirato con `run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism`. Verdi nei rispettivi ultimi passaggi 793 prove permanenti in sei file. Piano 254, eccezioni 170, atteso 114, schema 231, talenti 12, vari 12. Sonda di confronto puntuale rimossa. Seme 1, impronte Mago `b482222f`, Ranger `39dd2318`. Invariate Ladro `9e59ab16`, Bardo `eeda75c7`, Chierico `dae33ccf` e Guerriero `3d72dd99`.
- `node --test --test-concurrency=1 --test-name-pattern="il piano distribuisce tutti|verde solo con tutti|un solo artefatto estratto|piano assente|anche senza piano|la divisione fra" scripts/giro-banco/finale.test.mjs`, sei casi verdi.
- Vitest con gli stessi limiti, `--config vitest.cert.config.ts`, `CERT_PARTI=111`, `CERT_PARTE=87` poi `99`, filtro dei titoli per i soli quattro strati sui PG. Il primo tentativo senza configurazione dedicata non trovava test. Rieseguiti solo numeri e apertura del Mago dopo aver rivisto il confronto degli slot, il libro e la riapertura.
- ESLint mirato pulito sui TS. Il file `.mjs` è ignorato dalla configurazione. Diagnostica TypeScript in memoria sui 19 file interessati con libreria ES2023, senza errori. Con la libreria ES2020 mancano fra l'altro `Object.hasOwn`, `at` e `findLastIndex`. Nessun cambio al progetto. `git diff --check` pulito.
- test:guardie: verde in 583 s, una sola esecuzione. Corsa principale con 106 file verdi, 6.410 prove superate e 33 saltate. Isolati 3 file verdi e 15 prove superate. Variante `npm.cmd --ignore-scripts run test:guardie -- --skip-audit` per tenere fuori la rigenerazione dei dati e l'audit. Per i comandi che avviano Vitest internamente, un precaricamento temporaneo nello scratchpad impone i due limiti richiesti su fork e cache. Lettura delle righe di comando con CIM negata, controllo sui processi Node con `Get-Process` prima di avviare i comandi.
- `npm.cmd run check:delegato -- --base 08a126f01 --no-tsc --allow "src/certificazione/**,docs/certificazione/**,scripts/giro-banco/**,scripts/qa/certificazione.mjs,docs/report/banco-mago-ranger-codex.md"`. Area rispettata sui 35 file, dati intatti, zero errori e nessun nuovo avviso ESLint sui 20 file, fixture QA e cinque file di test verdi. Il comando esclude il controllo dei tipi completo e le prove pesanti di sessione, tipiDiVoce, numeri, proprietà, scelte e volatili. I risultati sui due campioni sotto vengono dai lanci mirati separati.

```text
ESITO: VERDE, NON lanciate: 6 del banco
```

| Strato | wizard-01 · Battle Magic | ranger-01 · Flurry |
| --- | --- | --- |
| Scelte | Rosso, 83 caselle, una scuola in più (n. 4) | Verde, 80 caselle |
| Numeri | Rosso, 120 scarti su 5.803, zero mancanti | Rosso, 8 su 4.634, zero mancanti |
| Situazioni | 45.712 confronti, zero scarti, 48 mancanti | 8.017 confronti, zero scarti, 44 mancanti |
| K3 | Verde, 476 passi e 20 minimi, nessun salto | Verde, 355 passi e 20 minimi, nessun salto |
| Scheda | Verde, 40 viste e 23.216 testi | Verde, 40 viste e 20.330 testi |

Per il Mago, 20 scarti per ciascuna delle due quantità nel libro, 20 per i trucchetti selezionati e 20 per quelli stampati. Il focus dà altri 39 scarti dall'8° su tre lettori e uno nella prova isolata del talento. Per il Ranger gli otto scarti riguardano il n. 10. La sonda ha trovato i tre gradi del custode ai livelli 1, 9 e 17 e la sequenza giovane, maturo, feroce del cavallo alle soglie 1, 6 e 10. Non basta per concludere che le specializzazioni del compagno funzionino.

## Checklist

1. **Test rosso prima del fix** · Sì per le correzioni del banco elencate sotto. I difetti dell'app restano aperti.
2. **Stringhe in entrambe le lingue** · N.a. Nessuna stringa dell'interfaccia.
3. **Nomi inglesi nell'interfaccia italiana** · N.a. I nomi delle fonti sono usati solo nelle prove.
4. **Slug e `_id`** · Sì. Verificate le due identità del talento di scuola e il riferimento del privilegio del Ranger.
5. **Livello** · Sì sui due PG ammessi, con confronti per livello e riapertura.
6. **Righe inerti nel pannello situazionale** · N.a. Nessun intervento sul pannello.
7. **Dati calcolati non salvati nell'inventario** · N.a. Nessuna modifica al salvataggio dell'app.
8. **Desktop e mobile** · No. QA a schermo fuori dal brief.
9. **Doppia applicazione** · Sì sui due campioni per le copie e le riaperture. Il cambio di scuola lascia voci nel libro (n. 1).
10. **Il report dice quello che fa il codice** · Sì. Conteggi del piano distinti da verifiche su PG interi e alternative.
11. **Regola dal manuale** · Sì. Fonti e soglie sopra. Due esempi dalle description sono “You gain the advanced school spell for your arcane school.” e “When you gain this feat, choose animals, beasts, dragons, or both fungi and plants as your favored prey.”
12. **Giro di critica** · Sì. Rimozione del prerequisito comune, varianti del Guerriero, date, bonus salvati e scarti numerici esaminati.
13. **Estensione ad altri oggetti** · N.a. Nessun cambio a talenti od oggetti dell'app.
14. **Test di tutta l'area, non solo i tuoi** · No. Ricontrollate tutte le classi nel piano. Prove pesanti limitate dal brief.
15. **Tutte le strade dello stesso dato** · No. Lettori elencati sopra, senza il flusso browser e i lanci.
16. **Collisioni e doppioni** · Sì per le impronte delle quattro classi precedenti, le identità condivise e il controllo del catalogo.

## Test visti rossi prima del fix

- `atteso.test.ts` e `talenti.test.ts` › inventario, rami del curriculum, prerequisiti con articolo e falso livello 10 di Avenging Runelord. Insieme al piano 17 rossi su 617 nel primo passaggio.
- `piano.test.ts` › inventario e piano del Mago. La lettura indiscriminata dei tag contava anche le tesi e richiedeva 31 PG. Nella verifica successiva è emerso anche il caso della chiave di Warrior of Legend. `eccezioni.test.ts` › consistenza del registro, prima 36. Verdi dopo la distinzione tra assi, l'eredità della chiave e il riscontro nominativo dei percorsi fuori piano.
- `scelte.cert.test.ts` › righe e offerte. Mancavano la specializzazione e le risposte degli incantesimi del custode. Rimane il difetto n. 4.
- `numeri.cert.test.ts` › livelli, copie e situazioni. Il confronto con i soli slot base segnalava anche gli slot legittimi del curriculum. Il nuovo confronto somma gli slot disponibili e misura il libro separatamente. Restano i rossi della tabella.
- `apertura.cert.test.ts` › riapertura attorno a ogni gesto. Experimental Spellshaping, data dell'ultima preparazione e rimozione di risposte manuali. Prima 455 passi e 21 salti, poi 476 senza salti.
- `finale.test.mjs` › distribuzione e verifica delle parti. Con il totale aggiornato contano anche i nomi a due cifre nell'ordinamento dei log.

## Da ricontrollare nel browser

Nessun fix grafico. Questi sono controlli proposti per i difetti trovati nei lettori. Non ho predisposto fixture browser, fuori dai file assegnati.

- Mago 1, aprire scuola, libro e preparazione. Provare Battle Magic, poi Mentalism. Verificare che restino le scelte libere, il solo curriculum scelto e sei trucchetti preparati anche in stampa.
- Mago 1 e 8, Teoria Unificata e Battle Magic con Advanced School Spell. Controllare nomi e secondo punto focus. Al 19° provare il contatore del Vincolo senza Superior Bond.
- Mago senza archetipo, provare le scuole vincolate. Controllare Dedizione, peccato e tesi. Verificare l'ultimo slot delle tre liste dei casi 6 e 7.
- Ranger 4, scegliere Favored Prey e cercare la categoria anche dopo la riapertura. Al 13° confrontare il collegamento al privilegio con la voce ottenuta.

## Non verificato

- Restano alla CI gli altri 22 nuovi PG, gli altri strati, suite, tipi completi, build, audit e giro d'insieme. Nessun commit. Nessuna prova del browser. I mancanti delle situazioni e i prerequisiti non giudicati (sei Dedizioni per entrambi, più i tre talenti del necromante per il Mago) non sono esiti positivi.
- Le dieci maschere hanno due percorsi con Dedizione del Druido e nove alternative prima della presa definitiva. Le alternative non hanno una propria storia di riapertura e stampa. Nessuna convalida completa dei percorsi multiclasse.
- Da completare le scelte autonome di divinità e santificazione del Vindicator, peccato e arma del Runelord, ramo di Favored Prey e progressioni opzionali degli archetipi. Per K7 manca la tabella completa dell'oracolo indipendente per le nuove classi. Le nuove caselle con modale richiedono anche gesti browser. I gruppi di classi future interessati sono nella ricetta.

## Decisioni richieste

Nessuna. I difetti sono segnalazioni per il coordinatore, senza modifiche dell'app.

## Lezione nuova / Candidato strumento

I test del piano possono controllare alternative esplicite a parità di requisiti senza moltiplicare i PG. È utile mostrare separatamente le alternative e i percorsi definitivi nei riepiloghi della CI. Per i comandi di chiusura sarebbe utile poter passare direttamente i limiti di Vitest.
