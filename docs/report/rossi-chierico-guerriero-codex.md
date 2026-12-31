# Rossi Chierico e Guerriero · 52696300962

## Difetti dell’app in ordine di gravità

Base `08a126f01`. C e G indicano cleric e fighter. Le quantità contano scarti distinti del giro, comprese ripetizioni per lingua, larghezza e livello. Probabilità qualitative condizionate alla presenza della voce, senza dati di utilizzo. Nessuna perdita di PG dimostrata.

1. **Medio, frequente con bonus agli attacchi magici**. C01, Warpriest sacro L16 con Eternal Blessing. In Incantesimi il totale +26 è giusto, le parti sommano +25. Venti pannelli L16–20, due lingue e due viste. PC pp. 119–120 e [Bless](https://2e.aonprd.com/Spells.aspx?ID=1451), «+1 status bonus to attack rolls». In `SpellsPanel.tsx` 905–913 compaiono solo caratteristica, grado, livello e oggetto fisso a zero. Stessa riga per qualsiasi incantatore con bonus esterni, incluso Bless. Distinguere il bonus al tiro dalla CD. I 17 numeri, 3 situazioni e 21 oggetti di C01 sono invece attese del banco.
2. **Medio per la duplicazione della fonte, frequente quando si usa la carta**. G06/G11/G12, Guerriero con Dueling Parry, attivare Effect: Dueling Parry. PC p. 142 e `dueling-parry.json`, «+2 circumstance bonus to AC until the start of your next turn», un’arma da mischia a una mano e altra mano libera. Trovati due contributi per lo stesso beneficio, `feat:dueling-parry:ac` e `effect:…:ac:circumstance`, 9 situazioni. Il predicato `self:effect:dueling-parry` del supplemento si accende con la carta. Una coppia confermata. Controllare anche Dueling Dance che mantiene lo stesso beneficio. Nessuna prova di +4 alla CA. Verificare anche senza arma, come nel giro. Il banco continua a controllare la duplicazione.
3. **Minore, raro al tavolo**. C08, Claustrale, Domain Initiate da dottrina e Expanded Domain Initiate al 4°, poi Advanced Domain. Riaprire il salvataggio minimo senza la concessione oppure cambiare dottrina e ripristinarla. K3 richiede la stessa sequenza a parità di scelte. Cambiano i primi due indici già al 4°, tre nel confronto finale, anche dopo riapertura. 2 proprietà e 2 apertura, una sola delle tre dottrine ordinarie del piano con questa combinazione. PC pp. 112–114 e Divine Mysteries, i due talenti danno ciascuno un incantesimo di dominio. L’ordine è un vincolo di stabilità della scheda, non una regola di gioco. Nessuna prova di perdita di incantesimi. Verificare anche l’ordine di ricostruzione delle fonti di dominio in `recalcSpells.ts`.
4. **Minori, ricorrenti nelle viste indicate**. Fonte italiana per nomi e testi in `translations.ts`, dizionari IT, glossario e regola di localizzazione del repo. Aprire il piano in italiano, salvo diversa indicazione. Le voci seguenti non giustificano deroghe al rilevatore.
   - C09, Syncretism L12, scelta seconda divinità. 88 opzioni con nomi inglesi rilevati in due viste (176), da Atheists and Free Agents a Whispering Way, più 47 «Favored weapon» fra scheda e talento. Usare il nome localizzato dove esiste e «Arma preferita» secondo il dizionario. Verificare il catalogo di divinità e pantheon, non tradurre indiscriminatamente i nomi propri. C08 da L1, divinità con Jaws, «Jaws, Mazza Leggera» (40) e area del focalizzato «9 m cone» (42), attesi Fauci e cono. Lettori comuni delle armi delle divinità e delle aree a cono.
   - G12, Strong Oak L1, aprire la selezione dei talenti di stirpe. Il requisito di Flexible Form è correttamente negativo, ma «tranne Strong oak» deve usare Quercia Forte (46). Un requisito con quel nome. G07 dal 5°, Prodigious Climber, «Stickytoe Tripkee» anziché Tripkee Dita Appiccicose (3 comandi, 16 scheda). G10 ai livelli 5 e 17, due Cerimonie citano Sunlight Healing anziché Guarigione alla Luce del Sole (6 comandi, 20 scheda).
   - C02 dal 2°, False Faith «focus divino», 3 comandi e 19 scheda. Rivedere il termine con chi cura il glossario, il testo parla di un simbolo religioso. G08 L1 Exacting Strike «follow-up» (5), G04 L1 Scholar of the Sky Key «Silver Mount» (2). Una descrizione per voce, da verificare editorialmente prima di sostituire toponimi.
   - C08 L4 e C09 L10 in inglese, aprire Ignite Ambition dai domini. In `ignite-ambition.json` manca lo spazio in «ambitions.The target», ripreso a video (6 comandi). Un incantesimo, due percorsi. È un refuso della fonte visibile, non una chiave Foundry.

**Già assegnati, senza riaprire l’indagine.** B1807, gravità minore e combinazione rara, cambio classe con Risucchiato e PF dormienti in K1, 18 rimozioni su tutti i PG nuovi costruiti (PC p. 443). Gauntlight C01, background Ruin Delver 2, Class feature C01/06/09 sui TS 39, Di default G01/02/06–12 nella scelta del gruppo 54, minori ricorrenti nei rispettivi testi. Arma specifica come favorita, Aura Enhancement ed etichetta generalFeat restano alla stessa sessione. Nessuno scarto autonomo attribuibile con certezza a questi ultimi tre. «Non offerta» riguarda il copione.

## Esito

Smistati i 1.154 scarti di strato e due asserzioni aggiuntive sui dati del giro 52696300962. 577 scarti attribuiti all’app (incluse le voci editoriali da verificare), 577 al banco. Correzioni solo nel banco, nessuna nuova eccezione, nessuna modifica a generali o dati di gioco. Ramo `claude/codex-rossi-cg`, base `08a126f01`, nessun commit. Consegnato anche l’elenco iniziale `qa-codex/rossi-cg-difetti-app.md`.

| Strato | PG sul totale di 87 | DIFETTO DELL’APP | LIMITE DEL BANCO |
|---|---:|---:|---:|
| Comandi | 83 | 471 | 60 |
| Pannelli | 83 | 20 | 0 |
| Proprietà | 77 | 2 | 6 |
| Numeri | 87 | 0 | 254 |
| Situazioni | 87 | 9 | 118 |
| Scheda | 29 | 55 | 0 |
| Rimozione K1 | 83 | 18 | 3 |
| Salvataggio | 87 | 0 | 4 |
| Stato K5 | 83 | 0 | 28 |
| Apertura K3 | 83 | 2 | 3 |
| Copie K4 | 83 | 0 | 9 |
| Oggetti K7 | 83 | 0 | 92 |

Il riepilogo conta anche i PG conclusi con errore. Numeri e situazioni condividono la stessa costruzione, quindi uno stesso arresto produce due scarti. Scelte e offerta a 77/87 senza scarti per PG, browser a 0/87, 405 prove distinte superate. Le parti interrotte lasciano fuori anche PG successivi. La scheda a 29/87 non dimostra che gli altri 58 abbiano un difetto. Nessuno scarto registrato sui Ladri o Bardi. Origine dei conteggi in `cibancocg1-ci.txt`, dettagli cercati per asserzione e per causa in `bancocg1-log.txt`. Il totale non comprende le due asserzioni K6 e RIDATE indipendenti dai PG.

## File e comportamento

### Limiti del banco per causa

| Caso minimo, fonte e correzione | PG e scarti |
|---|---|
| Credo di Battaglia L2 senza Robustezza. La Dedizione la concede. Solo chi la possiede già sceglie un altro talento generale. [Divine Mysteries p. 274](https://2e.aonprd.com/Archetypes.aspx?ID=304), «If you already have this feat». `banco/inventario.ts` e `piano.ts` riconoscono il predicato sulla concessione e lo valutano prima di aggiungere i figli. In `contratti/offerta.ts` il posto manuale L1 rimane disponibile accanto a una voce bonus. `tipiDiVoce.ts` richiede che Robustezza torni al ricalcolo, come verificato dal censimento RIDATE. | C03/04/07/10, 4 numeri + 4 situazioni + 4 salvataggio, copertura a cascata. A parte, K6 non costruiva il positivo a L2 e RIDATE trovava 69 coppie contro 68. |
| Togliere una concessione della maledizione del Guerriero Leggendario rimuove anche la sorella. [War of Immortals pp. 66–67](https://2e.aonprd.com/Archetypes.aspx?ID=286), Diehard al 1° e Dedizione al 2°. `strati/proprieta.ts` ammette l’uscita insieme di queste due voci della stessa fonte e continua a richiederne il ritorno. | G03/04, 4 proprietà. G03/04/05, 3 K3 e 3 K5. |
| Ultimate Flexibility al 20° dà un terzo posto. Togliere la fonte spegne la proiezione, la scelta temporanea deve restare. La copia manuale di Vicious Swing allo stesso livello chiude l’offerta. Verificare che ricompaia dopo rimozione. PC p. 153 e contratto di unicità del selettore. | G04, 2 proprietà. |
| Dottrina predefinita e Domain Initiate già al gesto Classe. Prima di scegliere la classe manca il menu. `contratti/copie.ts` confronta copia poi cambio dottrina con cambio dottrina poi copia, per ogni livello. PC pp. 112–114 e K4. | C02/05/08, 3 momenti a testa, 9 K4. |
| Spendere e applicare una condizione può generare bonus di talento. K1/K5 tutelano lo stato giocato. `spendi.ts`, `stato.ts`, `rimozione.ts` distinguono gli identificativi e la fonte scritti da `recalcModifiers.ts`. Dopo la ripresa tornano i controlli anche sul contributo. | C02/G06/G12, 3 K1. C02 3, G06 e G12 8 ciascuno, G09 6 al cambio classe con Shield Block e abilità non addestrate, 25 K5. |
| I privilegi sostitutivi fissano i gruppi e limitano le armature. In `strati/mostrato.ts` verificare i testi effettivi di Fighter Weapon Mastery, Weapon Legend, Armor Expertise e Armor Mastery contro le quattro chiavi EN/IT, come da War of Immortals pp. 66–67. | G03/04/05, 4 privilegi × 2 lingue × 2 viste, 48 comandi. |
| Il glossario IT conserva i titoli di prodotti. In `strati/scheda.ts` analizzare il resto della frase anche in presenza di una citazione bibliografica con pagina o del nome della campagna organizzata. Il nome dell’organizzazione resta sotto controllo. | C02/05/06/08/09, Monster Core 359 in Forma Demoniaca, 10 comandi. G06 Pathfinder Society, 2 comandi. |

### Limiti del banco nelle misure

`strati/regoleClasse.ts`, `numeri.ts`, `situazioni.ts`, `tiriSituazioni.ts` e `contratti/oggetti.ts` applicano le attese ai valori effettivamente letti. PC indica Player Core. Le citazioni brevi sono dalle descrizioni JSON. Le righe indicate sono quelle dei manuali locali.

| Caso minimo, atteso e osservato | PG e scarti |
|---|---|
| Eternal Blessing L16 parte attiva. [Bless](https://2e.aonprd.com/Spells.aspx?ID=1451), «+1 status bonus to attack rolls». Il totale di 26 invece di 25 vale anche per la magia, la CD resta ferma. Sospendere richiede −1 su tutti i tiri interessati. | C01, 15 letture a L16–20 e 2 differenze togliendo il talento, 3 situazioni, 21 K7. Pannello trattato sopra. |
| [Guerriero](https://2e.aonprd.com/Classes.aspx?ID=35), PC pp. 138–140. Scegliere brawling a Weapon Legend porta anche il Pugno a leggendario. Al 13° attacco 26 e danno fisso 9 contro 24 e 8, fino al grado comune al 19°. | G02, 12 numeri. |
| Root Leshy, PC riga 5623, «10 Hit Points from your ancestry instead of 8». Al 1° 22 anziché 20. Cryptomnesia, Tian Xia Character Guide riga 3753, +1 di circostanza alle prove non addestrate, es. Acrobazia 5 anziché 4. Grado invariato. | G03, 20 numeri. G09, 194 numeri. |
| Agile Grace, PC riga 11558. Secondo e terzo attacco agile a −3/−6 anziché −4/−8, anche sul Pugno. Armi prive del tratto a −5/−10. | G05 dal 16°, 5 livelli e 2 differenze togliendo il talento, 7 numeri. 8 K7 su pugno, main-gauche, spiked-gauntlet e throwing-knife. |
| War of Immortals pp. 66–67. Dedizione, gruppi lance e armi ad asta, senza scudo o armatura pesante. Il tratto parry va incluso. Dragonet, `ancestries/dragonet.json` ha `reach: 0`. La portata è zero in mischia, 5 con il tratto reach, nessun’aggiunta a distanza. | G03 4, G04 5, G05 7, totale 16 K7. G06, 44 armi senza reach e 3 con reach, 47 K7. |
| Death’s Drums, Advanced Player’s Guide, `deaths-drums.json`, «persistent damage or your Wounded value is 1 or greater». Un unico FlatModifier associato a due gruppi. Se il pannello consuma il predicato, servono regola univoca, stesso selettore, valore e tipo, e le due alternative nello stesso OR. Tempra 29→31. Undying Conviction, Book of the Dead p. 33 e JSON aggiornato, +2 a Volontà contro controllo. Il predicato è `inflicts:controlled`, il parser usava «being». | C02, 69 segnalazioni di duplicato e 2 Tempra, più 1 Volontà, 72 situazioni. |
| Emblazon Armament, PC riga 9121. Un solo oggetto. Scudo +1 Durezza oppure +1 di status ai danni con l’arma scelta. Controllare l’istanza, il pugno e gli incantesimi estranei, oltre al ramo scudo. | C06, 29 situazioni. |
| Paragon’s Guard, PC riga 11687, richiede lo scudo. Il rifiuto a mani vuote è corretto. Verificare anche la CA con scudo d’acciaio. Strength of the Eight Legions, Tian Xia Character Guide riga 5859, +1 PF per livello (308→328). Enlarge, `spell-effect-enlarge.json`, «clumsy 1». Applicare −1 alle grandezze di Destrezza e mantenere il controllo sui danni. | G01 1, G08 1, G11 8, totale 10 situazioni. |

Aggiornata la ricetta `docs/certificazione/aggiungere-una-classe.md` con i rami della concessione, i percorsi a confronto, i bersagli delle carte, le misure incrociate e la lettura delle parti interrotte.

## Test visti rossi prima del fix

- `banco/piano.test.ts` sul ramo Battle Harbinger senza Robustezza. Visto rosso localmente con la casella indebita. Dopo la correzione, 211 prove superate.
- `strati/numeri.cert.test.ts` › «misura tutti i livelli, le copie dei talenti e le situazioni della parte», C03. Dopo lo sblocco del copione il confronto togliendo la Dedizione prevedeva 26 PF invece dei 28 letti. PC p. 263, Toughness, «Increase your maximum Hit Points by your level». A L2 sono due PF del figlio. Corretto il calcolo quando scompare l’ultima copia. La ripetizione passa.
- Per gli altri scarti il rosso di partenza è la CI sulla base, nelle prove di strato e nelle asserzioni di K6 e RIDATE. Le prove ridotte in `strati/regoleClasse.test.ts` nascono insieme alla correzione, senza un passaggio rosso indipendente su ogni caso. Comprendono controprove con MAP errata, riga doppia nel medesimo gruppo, bonus a Tempra assente, attacco magico immutato e testo estraneo al titolo.

## Checklist

1. **Test rosso prima del fix** — No per tutti i nuovi test. Due riproduzioni locali e registri della CI per il resto, come sopra.
2. **Stringhe in entrambe le lingue** — Non applicabile alle aggiunte nel banco. Per il privilegio sostitutivo sono usate le chiavi già presenti in entrambe le lingue.
3. **Nomi inglesi nell’interfaccia italiana** — Sì per la distinzione tra citazione e organizzazione. Rilievi sui testi dell’app conservati.
4. **Slug e identificativi Foundry** — Parziale. Ricerca via `getFeatById`, apostrofo del loader per Death’s Drums, identificativo grezzo nel predicato. Non ripetuta ogni combinazione con entrambe le forme.
5. **Livello** — Sì per le soglie del Pugno, Agile Grace, Benedizione e la costruzione L1–20 di C03. Discese complete del catalogo in CI.
6. **Righe inerti nel pannello situazionale** — Nessuna aggiunta all’app. Verifiche di valore e unicità mantenute. Dueling Parry resta segnalato.
7. **Dati calcolati non salvati nell’inventario** — Non applicabile. Nessun campo salvato aggiunto.
8. **Desktop e mobile** — Non applicabile al codice UI. I due formati nel registro sono distinti. Browser non eseguito.
9. **Doppia applicazione** — Sì per la distinzione fra alternativa e duplicato. Nessuna deduplicazione della coppia talento/carta.
10. **Corrispondenza fra report e codice** — Sì, conteggi incrociati per strato e causa. Il riepilogo è del giro iniziale.
11. **Regola dal manuale** — Parziale. Fonti e casi minimi nelle tabelle. Nessuna nuova regola del motore. Non è stato esercitato ogni caso limite.
12. **Giro di critica** — Sì. Il primo sblocco di C03 ha scoperto il contributo di Robustezza. Rivisto anche il confronto fra i due percorsi di K4 per renderli indipendenti.
13. **Estensione ad altri oggetti** — Nessuna eccezione per oggetto. Gruppo, tratti, portata e competenze seguono la stessa regola su ogni arma del campione.
14. **Test di tutta l’area** — No. Solo i controlli pertinenti autorizzati. Restano alla CI gli altri PG e gli strati completi.
15. **Lettori dello stesso dato** — Parziale. Altri lettori controllati includono inventario e piano, concessioni, selettore di flessibilità, K1/K3/K4/K5/K6/K7, `readSheet`, `getStrikeRows`, `misuraSituazione`, `recalcModifiers`, modificatori opzionali e pannello incantesimi.
16. **Collisioni e doppioni** — Sì per gli identificativi delle fonti, i due gruppi del predicato e le copie delle armi. Nessun intervento sulle chiavi React o su localStorage.

## Da ricontrollare nel browser

A 1440 e 375, Dedizione al 2° con e senza Robustezza, suggerimento del tiro magico con Benedizione, ordine dei domini di C08, testi segnalati in cima, stili con e senza scudo e terzo posto temporaneo al 20°. Nessun CSS toccato.

## Non verificato

Resta da ripetere in CI il giro a 87 PG con le parti prima interrotte, incluse le regressioni Ladro e Bardo, la riapertura minima, K4 e le viste. Nessuna attestazione di giro verde. Non eseguiti suite completa, build, audit, `tsc -b`, intero banco o browser. I rilievi editoriali sui singoli nomi richiedono revisione. Restano separati gli interventi sull’app già assegnati.

## Decisioni richieste

Nessuna per questo intervento sul banco.

## Comandi eseguiti

- Verificati ramo, base, stato iniziale e scrittura con una riga vuota rimossa subito. Consultati riepilogo, sole corrispondenze del registro, descrizioni JSON, manuali locali, Archives of Nethys e lettori interessati. `git diff --check` pulito.
- Vitest diretto, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism`. `banco/piano.test.ts` 211 verdi. `strati/regoleClasse.test.ts` 11 verdi. Le due prove finali su scudo e simbolo hanno mostrato un generato locale precedente e una selezione errata nel test. Il catalogo attuale unifica entrambe le categorie sotto il flag `weapon` (`errataSystem.ts`). Verificata la Durezza dello scudo selezionato e il danno della singola arma.
- `vitest.cert.config.ts`, solo «misura tutti i livelli» di `strati/numeri.cert.test.ts`, 87 parti, una per volta. Parte 67 C03 prima rossa, poi 5.891 confronti numerici e 18.178 situazionali, zero scarti, 3 e 47 attese mancanti. Parte 70 C06, 5.696 e 36.215, zero scarti, 0 e 46 attese mancanti. I mancanti comprendono anche condizioni e cambi di iniziativa privi di delta dichiarato. Per C03 il contatore segnala ancora Toughness, il figlio della Dedizione e Reactive Strike fuori tabella. Non vengono occultati.
- Il generato locale ignorato da Git è privo di 9 effetti del catalogo, tra cui Paragon’s Guard. La prima verifica C03 e la prima prova del piano usavano quel file. Per le 11 prove finali, C06 e la chiusura, configurazioni originali con un caricatore temporaneo che esegue in memoria `generate-pf2e-data.mjs` fino alla creazione del contenuto, senza pubblicare il file. Generati 545 effetti. Pretest npm di scrittura escluso. Modulo temporaneo per imporre a Vitest massimo due fork e nessuna cache anche negli script. La sandbox ha impedito la lettura della cartella superiore dello scratchpad da esbuild. Usata per la configurazione temporanea la cartella ammessa `scripts/giro-banco`. Nessun dato dell’app riscritto.
- Diagnostica TypeScript mirata ai 18 file TS del diff, in memoria con librerie ES2022 per i metodi già in uso nel banco. Nessun errore dopo aver esplicitato i campi del modificatore. Non equivale alla verifica del progetto. Il controllo dei processi con CIM e l’avvio della configurazione esterna con privilegi elevati non sono stati autorizzati dall’ambiente. Per la verifica del carico è bastato `Get-Process`.
- **test:guardie: verde** in 559 s, una sola esecuzione di `npm.cmd --ignore-scripts run test:guardie -- --skip-audit`. Principale 106 file, 6.367 test superati e 33 saltati. Isolati 3 file e 15 test superati.
- `npm.cmd run check:delegato -- --base 08a126f01 --no-tsc --allow "src/certificazione/**,docs/certificazione/**,scripts/giro-banco/**,docs/report/rossi-chierico-guerriero-codex.md"`, senza audit. 21 file al controllo incluso il caricatore temporaneo, 20 alla consegna. ESLint senza errori o nuovi avvisi su 18 file, fixture QA e 5 file della configurazione principale verdi. Il controllo finale non esegue le prove pesanti di copie, offerta, oggetti, rimozione, stato, tipiDiVoce, numeri, proprietà, scheda e situazioni. Le due riproduzioni numeriche sono state lanciate separatamente. Rimossi configurazione e script temporanei. Nessuna cache di risultati creata.

`ESITO: VERDE, NON lanciate: 10 del banco`

## Guardie della CI

Seguito del giro 52704158855 su `5814c7629`. Riprodotte entrambe le prove rosse prima della correzione sul ramo `claude/codex-rossi-cg` a `a9476feef`, che include il lotto precedente in `19a641998`. Entrambe verdi dopo le modifiche. Guardie ed eccezioni invariate.

- **Cecità dell’oracolo**. `oracolo/cecita.test.ts` › «nessun file importa da fuori della cartella» rilevava `tipi.ts: tipo ../atteso.schema`. In `oracolo/tipi.ts` il tipo locale `ClasseScelta` comprende le classi con tabella e quelle accettate senza tabella, Chierico e Guerriero. In `banco/piano.test.ts` un confronto statico con le chiavi di `classi.json` segnala eventuali divergenze. Aggiornata la ricetta per le prossime classi.
- **Tipi di danno**. `src/audit/tipiDanno.audit.test.ts` › «nessun elenco con una voce che non è un tipo di danno del Remaster» trovava `assi.ts#FRASI|holy` e `assi.ts#FRASI|unholy`. Il lettore riconosce un array con almeno due parole spia anche dentro una funzione. `FRASI` interpreta prerequisiti di classe. I due valori sono tratti di santificazione. `banco/assi.ts` ora distingue un tratto preciso, qualsiasi santificazione e requisito assente. Solo l’ultimo ammette il profilo senza santificazione. Adeguata la lettura indipendente del piano. La nuova prova sui tre profili e quattro frasi passava già prima del cambio di rappresentazione e continua a passare.

Verifiche locali in sequenza, con `--poolOptions.forks.maxForks=2`, `--no-cache` e senza parallelismo tra file. Passati i 14 test di `tipiDanno.audit.test.ts` con `vitest.audit.config.ts` e i 386 test ordinari negli 8 file di `oracolo/` e `banco/`, inclusi i 6 di `cecita.test.ts`. Diagnostica TypeScript in memoria sui 3 sorgenti modificati e 4 lettori, con librerie ES2022, senza errori. Nessuna suite completa, build, `tsc -b`, audit completo o giro dei PG. Nessun commit.

`check:delegato --base a9476feef --no-tsc` senza audit, limitato ai cinque file del seguito. ESLint senza errori o nuovi avvisi sui tre file TypeScript, fixture QA e test associati verdi. Rimossi i due script temporanei dello scratchpad.

`ESITO: VERDE`

## Secondo giro

### Difetti dell’app

1. **Battle Harbinger Dedication, due valori null nel salvataggio**. Gravità media, probabilità bassa (occorrono entrambe le abilità già addestrate). C04 al 2°, Acrobazia e Atletica già addestrate, scegliere Arcana come sostituta. In `CharacterFeat.choices?: string[]` e nello schema del salvataggio ogni posizione deve essere una stringa. Il JSON contiene `[null,null,"Arcana"]`, dopo l’apertura `["","","Arcana"]`. La mappa conserva Arcana. Sono 1 salvataggio, 14 aperture K3 e 65 riaperture K7 (25 armature, 40 armi). In `featPlanChoices.ts` la scrittura in `choices[index]` può lasciare buchi. Monk Dedication e Fighter Dedication condividono la condizione in `featSkillGrants.ts` e vanno controllate se la risposta cade oltre posizioni mai valorizzate. Nessun altro caso osservato nel giro.
2. **Colpo Reattivo cancellato scendendo sotto il 9° e riaccodato**. Gravità bassa per la partita, alta riproducibilità in costruzione con Credo di Battaglia. [Battle Harbinger, Moderate Creed](https://2e.aonprd.com/Archetypes.aspx?ID=304) al 9° e invariante del builder in AGENTS.md. Scendendo deve spegnersi l’effetto e restare la voce. Con almeno un talento successivo, 20 → 1 → 20, `clericDomainSystem.ts` elimina e ricrea la concessione. In C04 passa da indice 15 a 33, a parità di contenuto e di derivati al ritorno. Il test esistente in `clericDomainSystem.test.ts` (9 → 8) chiede invece l’assenza sotto soglia. Conservo il rosso per l’invariante. C03/04/07/10, 96 stato K5 (22 + 22 + 22 + 30) e 8 proprietà (salti e ritorno). Robustezza e il suo collegamento restano invariati. Stesso percorso per tutti i Credo di Battaglia.

Testi già nei seguiti, solo elenco (26). C02 Falsa Fede 3 comandi e 19 scheda, G04 Silver Mount 2 comandi, G06 background della Loggia delle Ombre 2 comandi.

### Limiti del banco corretti

Giro 52711477824, `a9476feef`. Lo smistamento riguarda gli scarti registrati in CI prima delle correzioni. Su 5.960 scarti, 5.750 dipendono dal banco e 210 sono rimasti a carico dell’app, inclusi i testi. In più è caduta la prova aggregata delle scelte. Nessuna eccezione aggiunta, nessuna modifica all’app.

| Causa e caso minimo | PG, strati e scarti | Regola e verifica |
| --- | --- | --- |
| B1817, ultima parte dell’attacco magico | Pannelli, 38 Ladri (2.664), 24 Bardi (1.920), 10 Chierici (800), 8 Guerrieri (304). Totale 5.688 | In `SpellsPanel.tsx` il residuo vale attacco meno caratteristica e competenza comprensiva del livello. `mostrato.ts` legge Altri (tiro) e Other (attack), richiede tutte le parti una sola volta e ne confronta la somma col totale atteso. Provati zero, valore negativo, omissione e totale sbagliato. |
| Pugno di un Warrior Jotunborn | C07, numeri L1–20 (20), oggetti K7 (1) | Battlecry!, retaggio Warrior Jotunborn e relativa description. Il pugno passa da d4 a d6 anche quando l’arma preferita è la falce. `regoleClasse.ts`, `numeri.ts` e `oggetti.ts` leggono il retaggio dal copione e conservano i controlli sulla penalità e sul dado. |
| Dedizione obbligatoria e figlio al 2° | C03/04/07/10, rimozione K1 (8), C04 domanda condizionale (2) | [Divine Mysteries, Battle Harbinger](https://2e.aonprd.com/Archetypes.aspx?ID=304), description della Dedizione e regola del builder. Tornando a L1 restano Dedizione e Robustezza. In `decisioni.ts` le voci devono rimanere identiche e uniche, i derivati sono confrontati con L1. Se sparisce la domanda sostitutiva, `rimozione.ts` richiede sul genitore e sul figlio preesistenti il medesimo legame attribuito alla prima risposta. Provato anche sul lato del salvataggio, senza normalizzare K3 o K7. |
| Slot speso di rango 1, poi salita al 20° | C03/04/07/10, stato K5 (4) | La tabella Battle Harbinger Spells Per Day elimina il primo rango al 5° e termina con 8° e 9°. `stato.ts` verifica i massimi dei ranghi 1–9, mantiene il controllo degli usi dei ranghi comuni e il confronto di ritorno al livello basso. |
| Fonte del testo di Colpo Reattivo | C03/04/07/10, comandi L9 (16 fra IT/EN e 1440/375) | Moderate Creed concede un talento da Chierico. Le description del talento e dell’azione omonima differiscono. `mostrato.ts` identifica la fonte della riga tramite `getCharacterActions` e risale al talento nei dati. La prova in entrambe le lingue rifiuta il testo dell’altra voce. |
| Atletica e Acrobazia apprese prima della Dedizione | C04, scelte (1) | Divine Mysteries e description della Dedizione, Player Core p. 225. Il menu con entrambe già addestrate offre le altre abilità libere, inclusa Lore. `scelte.ts` controlla la scheda precedente alla presa, l’elenco, la risposta e le ripetizioni. |
| Sincretismo, beneficio della seconda divinità | C09 Warpriest e C10 Battle Creed, prova aggregata di `scelte.cert.test.ts` fuori dai conteggi | Gods & Magic, Syncretism e description. Il sacerdote ottiene la seconda arma preferita. Per le altre dottrine si applica il beneficio appropriato, qui il ramo marziale. `scelte.ts` controlla menu e risposta fissa e confronta le armi delle seconde divinità. Due volte la stessa arma non soddisfano la prova. |
| Ondata dell’Arma, attacco da 30 a 31 | C10, situazioni (1) | Player Core p. 381, Weapon Surge e regole dell’effetto. Il prossimo Colpo con l’arma scelta ha +1 di status. `situazioni.ts` e `tiriSituazioni.ts` leggono `spellEffectWeaponSurge`, verificano il bonus senza cumulo e richiedono invariati gli altri tiri. |
| Ripresa di Parare con lo Scudo tramite cambio di classe | G02, proprietà (1) | [Guerriero, caratteristica chiave](https://2e.aonprd.com/Classes.aspx?ID=35) e `characterSelections.ts`. Dopo il passaggio al Ladro, Destrezza è ancora legale. `proprieta.ts` ripete la scelta iniziale di Forza al ritorno, conservando gli altri aumenti. |
| Sparisce la copia attiva di Slam Down o Disarming Stance togliendo la maledizione | G04 e G03, proprietà (4 fra Diehard e Dedizione), stato K5 (2), apertura K3 (2) | [Warrior of Legend](https://2e.aonprd.com/Archetypes.aspx?ID=286), Player Core, Combat Flexibility e requisiti dei due talenti. Perdere l’addestramento in Atletica sospende il talento. `proprieta.ts` verifica il requisito perso e i posti salvati immutati. Al ritorno confronta talenti, risposte e derivati. G04 ha conservato i tre posti e ha recuperato tutte e tre le copie, senza differenze per posto o di scheda. |

### Verifiche e limiti

Base locale `416a2e31c`, ramo `claude/codex-rossi-cg`. Riproduzioni separate di C04 e G04, limitate alle cause sopra. Riferimento rosso per le altre prove nel riepilogo e nei confronti del registro di CI. Aggiunte prove sintetiche in `mostrato.test.ts` e `regoleClasse.test.ts`, incluse alterazioni di importi, etichette, origine dei testi, requisiti e concessioni. Aggiornata la ricetta in `aggiungere-una-classe.md`. Elenco per la sessione dell’app consegnato in `qa-codex/rossi-cg3-difetti-app.md`.

Diagnostica TypeScript in memoria sui 13 file TS modificati, senza errori. Dati del gioco rigenerati in memoria per i test, perché la copia locale generata era indietro rispetto ai JSON. Nessun CSS o componente modificato. Nessun commit. Nessuna ripetizione di `test:guardie`, suite completa, build, `tsc -b`, audit o giro. Il riepilogo originale registra 87/87 negli strati eseguiti e 0/87 nel browser. Il residuo dopo le correzioni e le viste reali a 1440 e 375 restano da verificare in CI.

`check:delegato --base 416a2e31c --no-tsc` senza audit, verde. ESLint sui 13 file senza errori o avvisi nuovi, fixture QA e tre file ordinari verdi (`mostrato`, `regoleClasse`, `situazioni`). Vitest con `--poolOptions.forks.maxForks=2`, `--no-cache` e un file per volta. Restano alla CI i sette file pesanti di oggetti, rimozione, stato, numeri, proprietà, scelte e situazioni. Rimossi la sonda e gli strumenti temporanei.

`ESITO: VERDE sui controlli locali. Giro completo da verificare in CI.`

## Ultimo passo

Base `3af03178f`, ramo `claude/codex-rossi-cg`. Correzioni dell’app B1831–B1835, poi chiusura di B1836 su `09fb000c6`. Le correzioni coprono le cause dei 210 scarti precedenti. Il conteggio effettivo resta da verificare al giro successivo.

### File e comportamento

- **B1831–B1832, Sorgente Divina.** In `itDictionaryEnglishScan.test.ts` la sola chiave `cleric.fontVersatile` ha il motivo della coincidenza. In `it.ts` rimane la seconda frase di `cleric.healingSlots`.
- **B1833, salvataggio.** C04 aveva già Acrobazia e Atletica quando ha scelto Arcana al 2°. In `featPlanChoices.ts`, dopo aver scritto la scelta e svuotato le eventuali risposte dipendenti, `Array.from` visita anche gli indici mancanti e scrive stringhe vuote. La risposta conserva il proprio indice e la propria chiave. Il lettore esistente apre correttamente i vecchi valori null. In `featSkillGrantWalk.test.ts` le tre Dedizioni scelgono Furtività. Si verificano il JSON, la caratteristica già scelta quando presente, la mappa, il menu e il grado dopo due aperture. Copre la causa di 1 salvataggio, 14 aperture e 65 riaperture con oggetti.
- **B1834, Credo di Battaglia.** In `clericDomainSystem.ts` il livello governa la prima concessione. La perdita della dottrina continua a rimuovere la voce. In `printLevels.ts` la sola concessione dormiente resta fuori dalla tabella, le scelte future del giocatore restano stampabili. `clericDomainSystem.test.ts` verifica 8 prima della concessione e 9 → 8 → riapertura → 9 con un altro talento dopo Colpo Reattivo. Confronta la sequenza, i talenti effettivi, azioni, reazioni e stampa. `FeatsPanel.seguiti.test.tsx` controlla il contatore visibile. Tolta da `sweep.known.ts` la deroga per la perdita e aggiornato `sweepScelte.audit.test.ts` per richiedere conservazione e inattività. Causa comune a 96 scarti di stato e 8 di proprietà.
- **B1835, Falsa Fede.** Il lettore segnalava «focus». In `feats.it.json`, `6thEFvU7aMPmLrly`, il simbolo religioso funge da componente di focalizzazione divina, secondo la voce «focus component» del glossario. C02, 19 scarti di scheda e 3 di comandi.
- **Loggia delle Ombre.** Il nome è già conforme. Il lettore considerava inglese l’aggettivo italiano «remote». In `backgrounds.it.json`, `HEd2Lxgvl080nRxx`, «nelle logge più distanti» rende «the far-flung lodges». G06, 2 comandi. Falso positivo, senza modifica al lessico globale. `mostrato.test.ts` controlla entrambi i testi resi in italiano.
- **B1836 chiuso, Silver Mount = Monte Argento.** Il coordinatore ha approvato il nome italiano non ufficiale per il luogo di Numeria. Aggiornati il glossario e l’unica occorrenza nei testi italiani, in `Scholar of the Sky Key` (`UyddtAwqDGjQ1SZK`, G04, due scarti di comandi a 1440 e 375). La guardia dei luoghi e la lettura del dettaglio verificano la correzione senza eccezioni.

### Fonti e prove viste rosse prima del fix

Player Core p. 219, Player Core 2 p. 179 e Divine Mysteries, Battle Harbinger, pp. 273–274. Le description delle tre Dedizioni concordano sulla sostituzione quando entrambe le abilità sono già addestrate («if you are already trained in both skills», Battle Harbinger Dedication). Moderate Creed concede «Reactive Strike as a cleric feat» al 9°. Per la discesa governa l’invariante del builder. Letti anche i testi originali di False Faith e dei due background.

- `itDictionaryEnglishScan.test.ts` segnalava solo `cleric.fontVersatile`. La frase ridondante emergeva dal confronto tra dizionari.
- `featSkillGrantWalk.test.ts` › «la risposta sostitutiva riempie le posizioni vuote» falliva per tutte e tre le Dedizioni. Due null per Battle Harbinger, uno per Monk e Fighter.
- `clericDomainSystem.test.ts` › «9 → 8 → 9» rilevava la cancellazione e il nuovo ordine. La prova della voce dormiente già salvata trovava anche Colpo Reattivo tra le voci gratuite della stampa.
- Per i testi, prima e dopo, lettura dei nodi italiani resi da `RichDescription`. La prima versione della prova univa paragrafi distinti generando falsi identificativi come «libero.Sei». La prova definitiva legge i nodi separati come il banco.

### Checklist e verifiche

- 1–3 e 11. Verificati testi, glossario e regole, compreso il toponimo di Numeria. Nessuna nuova chiave UI.
- 4–7, 9 e 12. Coperti slug e identificativi Foundry sulle Dedizioni, vuoti e scelte esistenti, riapertura, discesa, risalita, cambio dottrina, posizione e unicità. Nessuna modifica a bonus situazionali o inventario.
- 8 e 10. Nessun CSS toccato. Da ricontrollare nel browser a 1440 e 375 la Sorgente, il piano, i dettagli dei testi e le reazioni. Nessun giro, suite completa, build, `tsc -b` o audit. La nuova attesa della prova di sweep e la rimozione della deroga restano da eseguire in CI.
- Vitest con `--poolOptions.forks.maxForks=2` e `--no-cache`. Le riproduzioni prima rosse sono verdi. Nei 12 file pertinenti individuati dagli import e dai lettori, 510 test verdi in 11 file e 31 verdi in `mostrato.test.ts` alla ripetizione. Diagnostica TypeScript in memoria sugli 11 file TS e TSX modificati, senza errori. Catalogo generato locale confrontato con i sorgenti, identico.
- **test:guardie: verde** in 590 s. Una sola esecuzione di `npm.cmd --ignore-scripts run test:guardie -- --skip-audit`. Principale 106 file, 6.368 test verdi e 33 saltati. Isolati 3 file e 15 test verdi.
- `check:delegato --base 3af03178f --no-tsc` senza audit, verde sui 15 file del lotto. ESLint senza errori o nuovi avvisi sugli 11 file TypeScript, fixture QA verde e 27 file di test associati verdi. Rimossi la sonda dei testi e i due script temporanei. Nessun commit.

Chiusura B1836 su `09fb000c6`. Verdi le 122 prove selezionate (31 di `mostrato.test.ts`, 80 sui luoghi di Golarion, 5 sui testi dei background e 6 in `certificazione/generali`) e `check:delegato` senza audit. Nessun PG pesante o giro completo in locale.

## Giro 52724601809 su 3af03178f

Copertura 87/87. Nel registro ripulito ho contato 610 scarti in 21 prove fallite. Le due forme nuove sono entrambe limiti del banco nello strato comandi. Nessun nuovo difetto dell’app.

| Causa | PG e riproduzione | Scarti |
|---|---|---:|
| Fonte di Battaglia | C03, C04, C07 e C10 dal 1° al 20°, italiano e inglese, 1440 e 375 | 320 |
| Sorgente Versatile | C01 dal 2° al 20°, stesse lingue e larghezze | 76 |
| Sangue della Vita | G09 al 9°, due testi per due larghezze | 4 |
| B1833, risposte vuote | C04, salvataggio 1, apertura 14, oggetti 65 | 80 |
| B1834, Colpo Reattivo | C03, C04, C07 e C10, proprietà 8 e stato 96 | 104 |
| Falsa Fede, Monte Argento e Loggia delle Ombre | C02, G04 e G06, scheda 19 e comandi 7 | 26 |

Le ultime tre righe esauriscono i 210 scarti già in elenco. Il giro precede le correzioni dell’app.

**Fonte Divina.** Il confronto si fermava al dono della divinità e attendeva Guarigione anche dopo la sostituzione. Ora il banco ricava l’etichetta dalla dottrina (Divine Mysteries, p. 273, Divine Font Adjustment), poi da Sorgente Versatile attiva (Player Core, Versatile Font), infine dal dono. La scelta del PG decide solo se la divinità consente entrambe le fonti. La linguetta fornisce soltanto il valore osservato.

**Sangue della Vita.** Il confronto nuovo individuava il talento giusto ma pretendeva anche la frase di crescita dopo il totale già calcolato. Tian Xia Character Guide, pp. 57–58, e la descrizione di `bebyS7XJ1Z3S4Ud1` concordano su 3d6 più 1d6 ogni due livelli oltre il 10°. Il banco riconosce insieme formula e frase equivalente nella fonte, calcola i dadi dalla regola e confronta l’intero testo dell’azione. La resa di `getCharacterActions` e `RichDescription` conserva la perdita di PF, il divieto di ridurla, la cura e le 24 ore di immunità.

**Verifiche su 08dc3c25e.** Riprodotto lo scarto di G09. Verdi 46 prove in `mostrato.test.ts`, `ClericModal.domains.dom.test.tsx` e `clericDivineFont.test.ts`. Verificati 9°, 11°, 12° e 20° in entrambe le lingue, compresi casi negativi con dadi errati, un incremento duplicato e immunità alterata. Nessun errore nella diagnostica TypeScript mirata sui tre file. Nessun PG pesante o giro completo in locale.

`check:delegato --base 08dc3c25e --no-tsc` senza audit verde sui quattro file. ESLint, fixture QA e prova associata verdi. Resta alla CI la verifica di `comandi.cert.test.ts` sui PG completi.

## B1834 dopo la revisione

Su `7e113d225` la concessione gratuita conservata dopo il 9° risultava posseduta anche all’8°. Il menu offriva Colpo Reattivo con prerequisiti soddisfatti, ma lo nascondeva tra i disponibili e ne impediva la selezione. Il piano mostrava la concessione in entrambi gli ordini delle classi. La stampa la mostrava con il Chierico secondario.

**Test visti rossi prima del fix.** Cinque prove fallite sul codice originale. Riprodotti il posto del Barbaro al 6° con Chierico secondario, quello del Marshal all’8° con Archetipo Gratuito e la rimozione e nuova scelta al 6° con Barbaro secondario dopo il 20°. La prima prova rilevava anche la voce in `freeFeats` e `plannedFreeFeats` dopo discesa e riapertura. Le altre due prove sul piano trovavano la riga gratuita del 9° in entrambi gli ordini. Confermate le soglie in Player Core 2 (Barbaro e Marshal), Divine Mysteries (Moderate Creed) e nei dati di Reactive Strike e della dottrina.

**Correzione.** In `featSlotUsage.ts` la sola concessione di Colpo Reattivo del Credo sopra il livello corrente è sospesa, anche con prefisso `second-class:`. Il tag condiviso vive in `grantTags.ts`. Il selettore la esclude tramite `getOwnedFeatEntries`. Piano e stampa usano lo stesso controllo sulla concessione dormiente perché devono continuare a mostrare le voci inattive per altre ragioni. Rimosso il confronto speciale in `printLevels.ts`.

**Checklist.** Le cinque prove sono verdi. Il passaggio 8° → 9° → 8° → riapertura → 9° conserva la voce al suo indice e ripristina una sola reazione. Come su `7e113d225`, con una copia scelta al 6° al 9° restano due voci salvate e una sola reazione, anche dopo il riaddestramento. Le scelte future e le altre concessioni future restano prenotate e stampabili.

Verdi 258 prove mirate in 16 file individuati dagli import e dai lettori, incluse le verifiche del contatore e del background sospeso. Nessun errore nella diagnostica TypeScript sui sette file modificati. Nessun giro, suite completa, build, `tsc -b`, audit o `test:guardie`.

`check:delegato --base 7e113d225 --no-tsc` senza audit verde sui nove file. ESLint senza errori o nuovi avvisi, fixture QA e sei file di prove associati verdi.

## Sorgente Divina dopo la CI di 2fa5cf39a

**Test visti rossi prima del fix.** Riprodotto il rosso di `lotto2jDettaglio.dom.test.tsx`. La prova cercava la frase introduttiva rimossa in `1d5e78045`. Il sottotitolo mostra già «Sorgente Divina». Nella frase breve di `cleric.healingSlots` ho ripristinato «in questi slot» perché il vincolo di preparare solo Guarire vale per gli slot aggiuntivi (Player Core, p. 111, e `divine-font.json`).

**Checklist.** La prova verifica il nome italiano e la regola e continua a escludere «Font» e «(Heal)». Verdi le quattro prove mirate, comprese le due lingue in `ClericModal.domains.dom.test.tsx` e la lettura di Falsa Fede e Loggia delle Ombre in `mostrato.test.ts`. Nessun’altra prova trovata con le vecchie frasi. `test:guardie` escluso dal brief.

## Bancocg4 su 7e113d225

Il registro del giro 52732773620 mostra nove scarti dovuti a due limiti del banco. Nessun nuovo difetto dell’app. Correzioni e prove locali su `16e4c4903`, senza eccezioni.

| Causa | PG e strati | Scarti |
|---|---|---:|
| Confronto di una posizione non compilata al 2° | C04, numeri 1, situazioni 1 e salvataggio 1 | 3 |
| Concessione del Credo conservata scendendo dal 9° | C03, C07 e C10, rimozione al passo e sul PG speso | 6 |

**Test visti rossi prima del fix.** Riprodotto il rifiuto di C04 al 2° in salvataggio e in una prova della proiezione delle scelte. La prova minima 8° → 9° → 8° ha riprodotto sia `togli livello feats[reactive-strike]` sia `speso togli feats[reactive-strike]`.

**Risposte.** C04 ha già entrambe le abilità della Dedizione di Battle Harbinger e sceglie una sostitutiva (Divine Mysteries p. 274, descrizione `K7YK5ESDoreohCe8`). B1833 scrive stringhe vuote nelle posizioni precedenti. In `campiSalvati` un indice mai compilato, `null` e `''` equivalgono a nessuna decisione. L’indice di ogni risposta effettiva resta vincolante. Il controllo della mappa e lo schema dei salvataggi restano invariati. Le undici interruzioni con lo stesso messaggio e la quarta prova di rimozione caduta derivano da questo rifiuto. Sono rimasti incompleti anche i gruppi che includevano C04, tra cui la scheda (58/87), e mancavano i pacchetti del browser.

**Rimozione.** Al 9° Moderate Creed concede Colpo Reattivo (Divine Mysteries p. 273). B1834 richiede di conservarlo all’8° senza effetto. K1 confrontava il salvataggio con quello di chi non era mai salito. Ora la tabella delle concessioni del banco determina quale voce deve restare, con livello, fonte e posto. Il confronto richiede una sola copia identica e verifica i derivati rispetto al PG prima della salita, anche dopo riapertura. Le prove negative rilevano la copia doppia o alterata.

**Atteso mancante.** Le tre segnalazioni di numeri erano indipendenti dalla costruzione e dai sei scarti di rimozione. Mancavano le voci di Robustezza e Colpo Reattivo nella tabella per talento, compresa la lettura di Robustezza come figlia della Dedizione. Aggiunte le due voci e il controllo di copertura nei copioni. Il bonus ai PF vale il livello del PG una sola volta (Player Core p. 263). Controprova su Ladro e Bardo con due fonti e con un bonus errato.

**Checklist locale.** Un solo PG per volta con `CERT_PARTI=87`, `--poolOptions.forks.maxForks=2` e `--no-cache`.

- C04, parte 68, costruzione e salvataggio dal 1° al 20° verdi. Zero scarti su 6.225 confronti numerici e 17.946 situazionali. Sparite le tre segnalazioni sui talenti. Restano 164 attese mancanti per abilità fuori tabella e 46 per condizioni, stati, effetti e iniziative. Sono limiti di copertura distinti dagli scarti.
- Rimozione verde su C04 (3.078 verifiche al passo e 684 per ciascuno dei tre semi) e su C03, parte 67 (3.072 e 672 per seme). In entrambi i casi il contatore segnala una voce di origine o classe senza comando di rimozione.
- Verdi 344 prove su schema, tabelle e regole di classe, le cinque prove mirate di sessione e rimozione e le sei di numeri, compreso C04. Diagnostica TypeScript mirata senza errori. C07, C10, browser e copertura completa degli 87 PG restano da confermare in CI. Nessun giro, suite completa, build, `tsc -b`, audit o `test:guardie`.
- `check:delegato --base 16e4c4903 --no-tsc` senza audit verde sugli undici file. ESLint senza errori o nuovi avvisi, fixture QA e test associato verdi. I tre file `*.cert.test.ts` esclusi dal comando sono stati provati separatamente con i filtri indicati sopra.

## Bancoint7 su 1c86e252a

### Difetti dell’app

**B1940, scuole del Mago.** In inglese la scelta della Dedizione mostrava l’introduzione della scuola corretta, poi si fermava prima di «Curriculum». Il controllo «descrizione di un’altra voce» confronta il primo frammento del catalogo, che qui comprende anche il resto. Dodici opzioni rosse nel catalogo. Su rogue-30 e rogue-31, per ciascuno dei due ordini, dodici opzioni e la prima anteprima rossa, 52 scarti di comandi in totale.

Con B1869 (`d1143b66c`) il filtro delle scuole della Dedizione è passato alla fonte usata dal Mago. Quella fonte conservava in inglese solo l’introduzione per le scuole con curriculum, mentre in italiano aveva il testo completo. Ora `wizardArcaneSchool.ts` pulisce tutta la descrizione corretta di Foundry per la vista. L’estrazione degli incantesimi, le restrizioni di accesso e le scelte salvate restano separate. La stessa descrizione serve la finestra del piano per Dedizione, prima e seconda classe e le carte del modale del Mago. Il JSON di Wizard Dedication e Player Core, Wizard Multiclass, richiedono la scuola per i prerequisiti. La scelta da sola non ne concede i benefici. Verificati curriculum e focalizzati della Magia Bellica sul JSON e su Player Core, School of Battle Magic.

**B1941, salvataggio di fighter-09.** Un solo scarto nel browser a L8. La resistenza mentale valeva 4 da entrambe le parti, come prevede la descrizione completa di Pain Tolerance e la regola Resistance nel JSON di Pathfinder #178. Quel volume non è fra i manuali locali. Nel browser inglese senza background personalizzato l’avvio salta i dizionari italiani. Il copione li carica. Il ricalcolo salvava quindi `source.nameIt` soltanto nel secondo caso. L’attesa di una nuova scrittura non poteva correggere questa differenza.

Per talenti, background e oggetti il nome da dizionario si risolve ora quando si mostra la fonte, anche nel confronto delle guarigioni rapide di Rubare la Morte. Restano leggibili i nomi espliciti. Nessun campo aggiunto al filtro del confronto profondo. Con una prova locale temporanea ho costruito fighter-09 due volte con `certifica`, prima con le mappe complete e poi svuotando le mappe caricate su richiesta. Identici tutti i venti comandi Salva con i relativi attesi e l’archivio finale dopo riapertura. La prova controlla esplicitamente anche nome e valore a L8.

### Limite del banco nella quarta pagina

I 120 scarti di numeri e i 400 di scheda dipendevano dalla doppia intestazione introdotta per distinguere il libro dai trucchetti pronti. La stampa mostrava già entrambe le liste. Numeri leggeva solo la prima intestazione, scheda sommava le due liste nella stessa sezione. Anche la prova sintetica sulla voce di classe vuota leggeva il limite del libro.

| PG | Fonte | Noti | Pronti | Numeri | Scheda |
| --- | --- | ---: | ---: | ---: | ---: |
| rogue-15 e 16 | Magus Dedication, Impossible Magic | 4 | 2 | 40 | 160 |
| rogue-28 e 29 | Witch Dedication, Player Core | 2 | 1 | 40 | 80 |
| rogue-30 e 31 | Wizard Dedication, Player Core | 4 | 2 | 40 | 160 |

Verificate le tre descrizioni complete nei JSON. Il copione registra i nomi scelti prima della scrittura. Numeri controlla entrambe le intestazioni, i limiti dell’atteso e i nomi sotto ciascuna a partire dalle scelte. Senza gesti di preparazione, i primi trucchetti in ordine di scelta sono pronti fino al limite giornaliero. Il Necromante mantiene i posti inizialmente vuoti. Scheda separa le righe per gruppo nelle due lingue e legge anche le eventuali preparazioni esplicite. Una sostituzione a conteggi invariati resta rossa anche se modello e stampa subiscono lo stesso guasto.

### Test visti rossi prima del fix

- `dedicationCantrips.test.ts` riproduce il taglio sulla Mantide Rossa. La prova negativa di catalogo ripete il taglio sulla Magia Bellica e richiede il rilievo solo in inglese.
- `recalcDefenses.test.ts` riproduce la perdita del solo `nameIt` togliendo il nome italiano dalla mappa prima della riapertura. Controlla ora anche entrambe le etichette a video.

### Checklist locale

- 148 prove verdi in 11 file dell’app, inclusa la resa del modale di scelta nelle due lingue e nei tre percorsi. Verdi la parte 0 di 2 del catalogo sulle descrizioni e la controprova sul curriculum.
- Rogue-15 dal 1° al 20° con zero scarti in numeri, situazioni e scheda (40 viste). Verdi le tre prove mirate di numeri. Aggiunte le due nuove prove del banco in `prove.json` fra i difetti sintetici.
- Fighter-09 verificato come sopra. Restano alla CI Chromium sulla nuova build e gli altri PG. Nessuna suite completa, build, `tsc -b`, audit o giro degli 87 PG in locale.
- Verdi 181 prove su 181 di `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs`. Diagnostica TypeScript in memoria sui 14 file TS e TSX modificati senza errori.
- `test:guardie -- --skip-audit` eseguito una volta. Verdi i 3 file isolati e 105 dei 106 principali. Le sole 22 prove rosse di `qaFixtures.test.ts` confrontavano i nomi italiani derivati di 13 fonti in 11 JSON. Allineati solo quei campi alla serializzazione di B1941. Alla ripetizione mirata, 3.498 prove di fixture verdi, 33 saltate e due prove verdi sulle aree del registro. Il registro contiene 1.710 numeri distinti.
- `check:delegato --base 1c86e252a --no-tsc` senza audit, 28 file nel perimetro, nessun errore o avviso nuovo di ESLint, fixture QA e 9 file associati verdi. Esito del comando `ESITO: VERDE, NON lanciate: 4 del banco`. Provati separatamente i casi pertinenti di catalogo, numeri e scheda. Il copione usa Sessione, il file completo `sessione.cert.test.ts` resta alla CI. Rimossi la prova temporanea su fighter-09 e lo script per passare ai processi Vitest interni i limiti di fork e cache.

## B1941 e le fonti personali

**Test visti rossi prima del fix.** Su `e36da57f5` la prova B1070 mostrava «Agile» tre volte per il talento personale Fleet senza traduzione. La nuova prova in `customEffects.test.ts` trovava indistinguibili le fonti personali e ufficiali di Pain Tolerance ed Energy Robe of Fire.

`customEffects.ts` assegna a `source.nameIt` di resistenze, debolezze e immunità personali il nome italiano dell’autore o, in sua assenza, il nome originale. Il lettore dà già la precedenza a quel campo. Le fonti ufficiali continuano a usare il catalogo a video.

**Checklist.** Entrambi i casi B1070 verdi a prova invariata. Il nuovo test confronta le fonti ricalcolate con e senza le traduzioni interessate, comprese stirpe e background personali, e verifica i nomi nelle due lingue. La prima simulazione svuotava l’intero dizionario degli oggetti e lasciava gli scudi in cache senza traduzione. Limitata la simulazione ai nomi interessati, verdi i 18 file riprovati insieme, incluse le fixture QA e le prove che importano `recalcDefenses` e `defenseTypeLabel` (3.839 superate, 33 saltate). Diagnostica TypeScript mirata senza errori. `test:guardie` escluso dal brief.

`check:delegato --base e36da57f5 --no-tsc` senza audit verde sui quattro file. ESLint senza errori o nuovi avvisi, fixture QA e prove di `customEffects.test.ts` verdi.
