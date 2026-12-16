# L9 — Scheda, nomi e comandi

## Correttivo 1 della PR #808 su d28d8759b

La guardia delle scritture è passata da 23/24 a 24/24 (22,06 s). Il test usa due Storage temporanei di happy-dom e ripristina gli originali con Vitest. Nessuna deroga in storageWritesScan.

**Cricchetto +2 per L9, da 4 a 6.** Una voce in coda per la firma della magia della musa in stampa e nella scheda React, una per la concessione della Strega in italiano. Le prove positive sono indicate nel registro. L'assenza di uno scarto previsto viene segnalata come eccezione superata. Al coordinatore resta da sommare questo delta a quelli degli altri lotti. Nessun dato atteso mancante.

Il piano del seme 1 assegna Viking Shieldbearer anche a Ladri diversi da rogue-01 e a due Bardi. Il test richiede entrambe le alternative nel piano intero. Le quattro voci storiche restano immutate per il vincolo di sola aggiunta. L9 le riconduce alle due cause, verificando a ogni vista il riferimento preciso di Viking se il talento è attivo e le coppie azione/tratto calcolate per le abilità visitate. Le coordinate e il digest nella descrizione iniziale sono storici.

Parte 12/14 scelta per includere bard-06 (Polymath, Unusual Composition, Ultimate Polymath) e bard-20 (Zoophonia e Beastmaster Dedication). La prima esecuzione della stampa ha segnalato quattro differenze per la firma del Servitore Fantasmatico e diciannove occorrenze del nome proprio Bear. Quest'ultimo è il nome del compagno salvato da `banco/sessione.ts:518–520` e va confrontato alla lettera.

**Difetto dell'app, firma dell'incantesimo della musa.** Player Core pp. 97–98 e 107. La musa aggiunge un incantesimo al repertorio. La description di Polymath assegna «Muse Spell … Phantasmal Minion» e quella di Ultimate Polymath dice «All of the spells in your repertoire are signature spells for you». `spellListData.ts:38–45` include la magia della musa anche se manca in knownSpells. `spellHeightening.ts:266–267` per Ultimate Polymath cerca solo in knownSpells. Lettori `printSpells.ts:205,233` e `SpellRow.tsx:165,258`. Sulla scheda del Bardo Polymath al 20° il distintivo sulla singola magia di rango 1 manca anche con il riepilogo generale attivo. Nessuna modifica all'app.

**Difetto dell'app, concessione della Strega.** Su rogue-27 al 1° in italiano, dal piano o dalla lista dei talenti, aprire Dedizione della Strega. Nelle concessioni si legge «Familiar (Witch)», tradotto in `classFeatureNamesIt.ts:476` come «Famiglio (Strega)». Player Core p. 222 e `witch-dedication.json` («you gain a familiar with two common cantrips») concordano. Il GrantItem indica un privilegio. `FeatBrowser.tsx:875–885` cerca un talento o un'azione e ripiega sull'ultimo segmento del riferimento. Una voce per questa causa.

Il primo giro di rogue-27 al livello 11 ha anche riprodotto un errore dell'ambiente. Il getter list di happy-dom incorpora un id di React contenente due punti in un selettore CSS senza escape. Lo stub limitato al test risolve la datalist per id e si ripristina dopo ogni prova. La prova R9 include l'id con due punti. Nella verifica delle carte è emerso che la modifica tramite pulsante è riservata ai famigli, come indicato in PetsPanel.tsx:620. Per il compagno animale si controllano nome e tipo.

### Classificazione dei rilievi della revisione

I rilievi sono tutti veri e riguardano il banco. La colonna prova indica lo scenario che il controllo precedente lasciava passare, oppure il caso legittimo che rifiutava. I numeri da R1 a R24 identificano le prove in `comandi.cert.test.ts` e `scheda.cert.test.ts`.

| R | Gravità | Esito | Prova e motivo |
|---|---|---|---|
| 1 | media | vero | Melodious Spell attendeva una modale per 15 s. La barra usa aria-pressed, si provano attivazione, eventuale testo espanso e disattivazione. |
| 2 | media | vero | Polymath con Inganno non addestrato ha 33 coppie. Alle 19 di base si sommano 14 varianti, fra abilità di origine e Intrattenere. L'addestramento o Eclectic Skill abilita anche Fintare. |
| 3 | media | vero | Entrambe le scelte su un altro Ladro e controllo dell'insieme delle scelte nel piano. Il riferimento rimane identico indipendentemente da chi prende il talento. |
| 4 | bassa | vero | Arcano dopo Assured Knowledge veniva aperto una volta sola. La chiave comprende grado, varianti e risultato garantito. Si verifica il testo espanso, compreso 18 per addestrato al 6°. |
| 5 | bassa | vero | Solo Costruzione sul telefono passava. Elenco minimo atteso per larghezza, fonti del PG e pannello Talenti obbligatorio. |
| 6 | bassa | vero | Pugno disabilitato e magia senza comando saltavano il ciclo. Si confrontano carte, righe e disponibilità del comando prima della deduplica. |
| 7 | bassa | vero | Aggiungi condizione apriva i benefici nella prova alterata. Si confronta il titolo con quello previsto per il comando nelle due lingue. |
| 8 | bassa | vero | Il dettaglio senza Modifica passava a 375. Per ogni posto modificabile si raggiunge il selettore del livello. |
| 9 | bassa | vero | Input sbagliato o scelta sparita passavano con stringa vuota. Si controllano valore testuale, opzione e riga selezionata. |
| 10 | bassa | vero | La rimozione del Ladro dal selettore eliminava anche l'atteso. Finestre attese dalla classe e dalle dedizioni, righe e totale dai talenti di classe col tratto Ladro. |
| 11 | bassa | vero | Arcano al posto di Natura lasciava 1/1. Confronto delle selezioni e del contrassegno di sospeso sulla singola riga. |
| 12 | bassa | vero | Pugno con bonus +99 e Paura con rango arbitrario passavano. Si leggono bonus, due penalità, danno e titolo localizzato esatto al rango di lancio. |
| 13 | bassa | vero | Il clic su Progetti avveniva con details chiuso. Si apre e richiude dal summary anche nel giro delle sottoschede. |
| 14 | bassa | vero | Firma indebita in stampa e caso reale Ultimate Polymath. Si controllano presenza e assenza dei distintivi per riga in entrambe le viste. |
| 15 | bassa | vero | Togliere i gruppi focus dal produttore di stampa toglieva anche gli attesi. Focus e innati arrivano dalle liste della scheda e dalle loro fonti. |
| 16 | bassa | vero | Il rango 1 rinominato 8 passava. Si leggono intestazioni in ordine, fonte, gruppo, statistiche e rango, conservando le molteplicità. |
| 17 | bassa | vero | Pagina 5 nulla con compagno animale passava. Confronto degli id e nomi dei compagni, delle carte e dei comandi di modifica. |
| 18 | bassa | vero | Volontà assente passava. Tre salvezze e sei attributi attesi, livello dal campo mobile, Percezione e CD da Offesa. |
| 19 | bassa | vero | La rimozione di Undead Lore passava. Le abilità calcolate includono anche le Sapienze personali. |
| 20 | bassa | vero | Aumento omesso e scambio dei nomi tra posto di classe e abilità passavano. Confronto su livello, tipo di posto, identità e nome. |
| 21 | bassa | vero | Rinominare un'azione in italiano passava. Confronto di id, nome e costo con le azioni acquisite, escluse le azioni base e di abilità come previsto per pagina 3. |
| 22 | bassa | vero | Tolto nameIt a Fast Recovery, il lessico ricostruito accettava l'inglese. Solo traduzioni presenti entrano nell'insieme italiano. |
| 23 | bassa | vero | Indice 55 su 56 con 55 PG passava. Il filtro comune ora rifiuta la parte vuota. |
| 24 | bassa | vero | Dopo il ripristino rimaneva fr sul documento. Si conserva anche l'assenza dell'attributo e si ricarica il modulo storage a fine file per la nuova finestra. |

Fonti verificate nelle description complete e nei manuali. Player Core pp. 97–98, 101, 103, 105, 107 e 237–238 per musa, «instead of Diplomacy ... instead of Intimidation», Fintare addestrato, plasmaggi sull'incantesimo successivo e «10 + your proficiency bonus». Lost Omens Character Guide p. 13 per le due scelte di Viking. Book of the Dead p. 17 per «You're trained in the Undead Lore skill». Howl of the Wild p. 65 e Player Core 2, Beastmaster Dedication, per la distinzione tra musa Zoophonia e «You gain the service of a young animal companion». Nessun conflitto di regole nei casi esaminati. I restanti controlli riguardano il contratto di presentazione del banco.

### Test visti rossi prima del fix

La scansione delle scritture ha rilevato setItem nel ripristino. Le prove dei comandi hanno riprodotto R1 (timeout di 15 s), R4–R13 e R24 con i casi della tabella. Per R2 ho ripetuto il confronto con verificaTratti di d28d8759b e 33 coppie esplicite. Vitest ne attendeva 20, inclusa Fintare. La prova adesso accetta le 33 e respinge la perdita del tratto fear di Demoralize tramite Performance. Per R3 il vecchio confronto rifiutava il secondo Ladro. Per R14–R21 le alterazioni delle pagine non producevano lo scarto richiesto. Per R22 ho ripetuto la prova ricostruendo il lessico dopo aver tolto la traduzione, ottenendo 0 invece di 1. Per R23 mancava l'errore sulla parte vuota. I test sintetici usano il DOM o una singola pagina alterata, senza modifiche all'app.

### Misure del correttivo

Seme 1, parti 0 e 12 su 14, quattro personaggi ciascuna. Durate in ms dai log per personaggio. Costruzione somma il tempo del file di stampa e quello del percorso principale React, perché il secondo percorso riusa i livelli. Nelle ripetizioni separate ho contato una sola volta ciascun percorso riuscito. I rossi contano le segnalazioni distinte in ogni vista prima di applicare il registro.

| PG | Costruzione | Stampa | Comandi | Pannelli | Totale | Testi | Rossi | Comandi provati |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| rogue-01 | 24.594 | 4.920 | 339.933 | 59.820 | 429.267 | 1.638.360 | 172 | 8.408 |
| rogue-15 | 19.250 | 4.782 | 321.382 | 54.694 | 400.108 | 1.611.963 | 148 | 8.916 |
| rogue-29 | 20.581 | 4.772 | 334.549 | 53.109 | 413.011 | 1.618.984 | 220 | 9.000 |
| bard-08 | 16.517 | 3.802 | 298.442 | 80.874 | 399.635 | 1.502.524 | 140 | 9.012 |
| rogue-13 | 22.623 | 4.577 | 292.215 | 66.858 | 386.273 | 1.345.836 | 220 | 8.140 |
| rogue-27 | 28.613 | 5.887 | 303.522 | 67.007 | 405.029 | 1.609.412 | 107 | 9.124 |
| bard-06 | 18.323 | 4.014 | 338.941 | 147.112 | 508.390 | 1.507.948 | 406 | 10.424 |
| bard-20 | 13.578 | 3.724 | 316.903 | 87.053 | 421.258 | 1.265.644 | 156 | 8.328 |

In tutto 160 livelli, 320 viste di stampa, 640 montaggi per ciascuno dei due percorsi React, 12.100.671 testi e 71.352 comandi. Tutte le 1.569 segnalazioni corrispondono alle quattro cause note. Nessuno scarto residuo. Media 420,4 s per personaggio. La proiezione sui 55 è di circa 385 minuti locali e 617 sul runner con il fattore 1,6 del §2.8, esclusi i costi fissi. Per L11 confermo la proposta di 55 parti, una per personaggio, circa 13 minuti medi per parte inclusi 1,5 minuti di avvio.

### Verifiche del correttivo

- Con vitest.cert.config.ts e al massimo due fork, parte 0 completa 25/25 in 1.622,05 s. Parte 12 cumulativa 25/25. Dopo il problema del getter sono verdi 8 prove di stampa già eseguite, 16 prove con il percorso principale in 1.328,58 s e 3 con i pannelli in 444,23 s. Dadi e ripristino contano una volta sola. Ultima ripetizione mirata di regressioni, dadi e ripristino dopo il rafforzamento di R2, 15/15 in 26,45 s.

- Test ordinari 368/368 in 65,72 s, di cui 24 storageWritesScan, 165 eccezioni, 171 piano e 8 importCycles. Il controllo statico delle prove positive rifiutava il riferimento passato a beforeEach. Ho reso esplicita la funzione senza modificare la guardia e ripetuto le 15 prove mirate della parte 0, verdi in 26,88 s. ESLint verde sui cinque file TypeScript.
- Il conteggio di 418/418 comprende le 25 prove di ciascuna delle due parti e i 368 test ordinari. Esclude tentativi interrotti, ripetizioni, check:delegato e test:guardie.
- `npm run check:delegato -- --no-tsc --allow …` verde sul diff locale dei sette file, incluse le fixture QA. Nessun commit, perciò il controllo ha esaminato il worktree senza `--base`. Tipi controllati separatamente con `npx tsc -b --noEmit`, verde in 53 s.
- Il sandbox non ha consentito la lettura delle righe di comando con Get-CimInstance. Ho atteso con Get-Process la fine di tutti i processi Node diversi dal runtime Codex prima dei tipi e di nuovo prima delle guardie.

- test:guardie: verde in 526 s secondo lo script, 542 s compresa la rigenerazione dei dati. Corsa principale 6.047 verdi e 32 saltati, audit 195 verdi e 3 saltati, isolati 14 verdi. Nessuna opzione di esclusione.

### Checklist del correttivo

- Solo i due controlli di L9, i loro test, il registro, il cricchetto e questo report. Nessuna modifica ad app, dati, guardie o importazioni del banco verso gli audit.
- Altri lettori controllati per la stessa informazione in stampa, desktop e telefono. In particolare pagine 1–5, DesktopCharacterLayout, MobileCharacterSheet, FeatBrowser, PlanChoiceModal, SkillActionsModal, SpellshapeBars, SpellRow e PetsPanel. Le prove delle finestre leggono il contenuto dopo l'interazione e prima della chiusura.
- Prove su entrambe le lingue a 1440 e 375, in due ordini, con controlli di ripristino del DOM, della lingua, dei globali, dei moduli e del getter di happy-dom. Nessun salvataggio reale.
- Per riprodurre in browser i due difetti nuovi, verificare la riga della magia di Polymath al 20° e la concessione della Strega al 1° a entrambe le larghezze. Per la prima confrontare anche pagina 4 della stampa.
- Non verificati gli altri 47 personaggi, gli altri semi, il browser, la visibilità CSS, la suite generale, la build e la CI. Le proiezioni sono stime su una macchina condivisa. Nessuna richiesta di modifica di file esterni al lotto.

<details>
<summary>Consegna iniziale, precedente al correttivo (risultati storici)</summary>

## Esito

Su `claude/cert-l9`, base locale `c14484101`. Nessun commit. Parte 0/14 del seme 1. I quattro personaggi hanno raggiunto il 20° livello. I 7 test L9 sono verdi con 344 rilievi dichiarati su due difetti dell'app. Il cricchetto è aggiornato alle quattro eccezioni L9 e i 165 test di `eccezioni.test.ts` sono verdi.

## Tempi e copertura

Secondi per personaggio, da un'esecuzione verde di ciascun file. La costruzione somma le tre esecuzioni del copione, una per prova. Le altre colonne dei tempi misurano il controllo dopo la costruzione.

| Personaggio | Costruzione | Stampa e piano | Scheda e comandi | Pannelli e tiri | Totale | Testi | Rossi | Comandi |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| rogue-01 | 41,0 | 5,0 | 316,3 | 46,7 | 409,0 | 1.475.064 | 104 | 7.184 |
| rogue-15 | 31,6 | 4,5 | 331,7 | 54,4 | 422,2 | 1.450.551 | 80 | 7.708 |
| rogue-29 | 33,2 | 5,4 | 324,9 | 52,4 | 415,9 | 1.455.748 | 80 | 7.688 |
| bard-08 | 28,5 | 4,2 | 344,5 | 94,0 | 471,2 | 1.391.556 | 80 | 8.216 |
| Totale | 134,3 | 19,0 | 1.317,5 | 247,4 | 1.718,2 | 5.772.919 | 344 | 30.796 |

80 livelli personaggio, 160 viste di stampa e piano, 320 combinazioni livello/lingua/larghezza montate due volte, 640 montaggi in tutto. I 344 rossi sono 24 in stampa e 320 nei dettagli delle azioni. Il giro dei comandi comprende 27.932 comandi nel primo percorso e 2.864 nel secondo. Tempi Vitest inclusi avvio e piano, 94,38 s e 1.696,51 s.

Media di 429,6 s a personaggio. Proiezione lineare sui 55, circa 394 minuti in locale e 630 sul runner con il fattore 1,6 del §2.8, prima dei costi fissi. Le finestre e le liste dei posti futuri pesano molto più della sola vista iniziale di L0. Per L11 propongo 55 parti per L9, un personaggio per parte, circa 13 minuti medi incluso il costo fisso stimato di 1,5 minuti. Con 12 parti la più popolata avrebbe cinque personaggi, circa 59 minuti. Stima basata su tre Ladri e un Bardo su macchina condivisa, da ricalibrare in CI.

## File e comportamento

`strati/scheda.ts` e `scheda.cert.test.ts` costruiscono il piano intero e filtrano prima di eseguire le azioni. A ogni salvataggio di fine livello confrontano le cinque pagine disponibili, il piano, il copione e la lettura delle statistiche in IT ed EN. I tratti di pagina 3 passano da localizeTrait come in PrintPage3.tsx:72.

`strati/comandi.ts` e `comandi.cert.test.ts` montano App in happy-dom con MemoryRouter, LanguageProvider e il personaggio nello storage. Controllano piano, classe, schede, sottoschede, dettagli, contatori, valori numerici e azioni espandibili. Il secondo percorso apre le finestre dei tiri senza lanciare i dadi e controlla anche progetti, compagni e repertorio quando presenti. La prova finale rilegge i valori dei globali, il DOM, i due storage e il modulo dei dadi dopo il ripristino.

Altri lettori controllati sono buildLevelSections, getFeatPlanChoicesCached, getFeaturePlanChoices, printLevels, printLayout, PrintSheet, readSheet, LevelSidebar, MobileCharacterSheet, ClassModalHost, FeatsPanel, SkillActionsModal e SpellsPanel.

## Difetti dell’app ed eccezioni

**Stampa, competenza non risolta.** rogue-01 dal 9° al 20° in IT e EN. `src/data/pf2e/feats/ancestry/human/level-1/viking-shieldbearer.json`, description di Viking Shieldbearer «are trained in your choice of the battle axe or longsword». La regola alla riga 51 usa un riferimento alla scelta. `src/utils/featProficiencies.ts:141–147` prende il tratto del percorso alla lettera. `src/utils/printSheet.ts:335` restituisce la categoria grezza, letta da `printLayout.ts:147` e `src/components/print/PrintSheet.tsx:113,246`. Nessuna correzione all’app. Registro +2 per scheda, una voce per lingua con livelli esatti.

**Dettagli delle azioni di abilità, chiavi di traduzione a schermo.** Tutti e quattro i personaggi al primo livello, IT ed EN, a entrambe le larghezze. Aprire Inganno e poi Mentire. `src/components/desktop/SkillActionsModal.tsx:361–373,570–575` mostra per ogni tratto il risultato di `t` con prefisso `traits.`. Per i cinque tratti sotto la chiave manca in entrambi i dizionari. `src/hooks/useLanguage.tsx:250–251` restituisce la chiave. Le traduzioni sono disponibili in `src/utils/traitLabel.ts:39–40`. La description di Lie in `src/data/pf2e/actions/skill/lie.json:15` inizia con «You try to fool someone with an untruth». Le chiavi provengono da `system.traits.value`, non dal testo della description.

| File in `src/data/pf2e/actions/skill/` | Azione | Tratti grezzi, prefisso `traits.` |
|---|---|---|
| create-a-diversion.json | Creare un Diversivo | mental |
| feint.json | Fintare | mental |
| lie.json | Mentire | auditory, linguistic, mental |
| make-an-impression.json | Fare Buona Impressione | auditory, linguistic, mental |
| request.json | Richiedere | auditory, linguistic, mental |
| coerce.json | Costringere | auditory, emotion, linguistic, mental |
| demoralize.json | Demoralizzare | auditory, emotion, fear, mental |
| command-an-animal.json | Comandare un Animale | auditory |

Registro **+2 per comandi**, una voce per classe. Le otto azioni sono comuni. Per ciascun personaggio la prova positiva richiede l'elenco esatto delle 20 coppie in ognuna delle quattro viste al primo livello e verifica che la traduzione italiana esista nel lettore dei tratti. L'impronta di 80 occorrenze ordinate comprende anche le coordinate della vista. Una variazione di lingua, voce, livello o larghezza riapre il rilievo. In totale il delta L9 è **+4**.

## Come si legge la misura

Ogni personaggio si costruisce con `Sessione.esegui` fino a ciascuno dei venti salvataggi del copione. Il filtro è sul numero progressivo del personaggio, a partire da zero, nella concatenazione Ladro e Bardo. La stampa e il piano si provano in 40 combinazioni livello/lingua per personaggio. Ciascun giro React ne prova 80 aggiungendo le larghezze di 1440 e 375. Nessun livello escluso.

Un testo è un campo stampabile, una stringa del piano, un nodo di testo o un attributo letto dopo il montaggio o un'interazione. Le ripetizioni contano. Ogni difetto distinto per vista conta una volta. Il confronto con le eccezioni include personaggio, lingua, eventuale larghezza, rilievo e lista esatta dei livelli. La prova in happy-dom importa il JSON perché l'URL del modulo nello schema è HTTP. Il test ordinario ne valida schema, duplicati e titoli delle prove.

La lingua si controlla con un lessico di etichette IT/EN, nomi tradotti, parole inglesi frequenti e forme grezze. Un titolo bibliografico in `.detail-source` corrispondente al titolo originale del loader è un nome proprio. Identità e collisioni sono per tipo di voce e lingua. Il confronto con il nome del loader riporta al medesimo nome nelle diverse viste. I numeri di riferimento sono quelli di `readSheet`, condivisi con l'app. Il controllo è sulla coerenza di visualizzazione. La verifica indipendente delle regole compete agli altri strati.

I due ordini invertono pagine, sottoschede, righe e pulsanti. La navigazione di pagina e di classe viene ripetuta a ogni livello. I comandi per voce vengono esercitati alla prima comparsa per personaggio, lingua, larghezza e direzione. La risposta di una riga di piano fa parte della chiave, quindi il posto vuoto e il posto compilato fanno due giri ciascuno. Un'apertura con ritorno vale un comando, una linguetta attivata vale un comando. Il conteggio esclude i clic ausiliari per tornare alla schermata iniziale. Il Ladro ha la finestra del racket. Il Bardo senza dedizioni con finestra propria ha il selettore vuoto previsto da `ClassModalHost.tsx:119–132`.

## Comandi eseguiti

Test iniziali con `CERT_PARTI=14 CERT_PARTE=0`, un comando alla volta, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

- `npx vitest run --config vitest.cert.config.ts src/certificazione/strati/scheda.cert.test.ts`
- `npx vitest run --config vitest.cert.config.ts src/certificazione/strati/comandi.cert.test.ts`
- Dopo aver raggruppato per classe le otto azioni comuni, ripetuti i tre test di stampa e piano e il file dei comandi con `-t "controlla tiri|ripristina i valori|usa i dadi"`. Verdi 3/3 e 3/3 selezionati, in 110,67 s e 354,73 s. Il percorso principale era già verde nel giro completo del file. I conteggi coincidono. Le ripetizioni non sono sommate nella tabella.
- Prima del riallineamento, `npx vitest run src/certificazione/eccezioni.test.ts src/certificazione/banco/piano.test.ts src/utils/importCycles.test.ts --silent` con 343/344 verdi. Unico rosso il numero fisso di voci a zero in `eccezioni.test.ts:329`. Schema e prove positive verdi.
- Dopo l’aggiornamento di `NUMERO_VOCI` da 0 a 4, `npx vitest run src/certificazione/eccezioni.test.ts --poolOptions.forks.maxForks=2` ha superato 165/165 test in 15,89 s.
- `npx tsc -b --noEmit` e `npx eslint` sui quattro file TS verdi.
- `test:guardie` e `check:delegato` non eseguiti. Il brief limita le prove ai file indicati e a due fork, senza PR.

## Test visti rossi prima del fix

`src/certificazione/eccezioni.test.ts:329` attendeva zero voci e ne trovava quattro.

`scheda.cert.test.ts`, verifica della scelta di Viking Shieldbearer e delle competenze. Prima raccolta senza modulo scheda, poi mancavano lo storage in Node e l’URL file dello schema in happy-dom. Il primo confronto ha segnalato 428 casi, inclusi tratti non ancora tradotti e un composto inglese nel corpo di una frase. Il segnaposto di Viking Shieldbearer è rimasto rosso prima delle due eccezioni. La prova positiva verifica la scelta registrata, la comparsa del segnaposto e la sua assenza sotto soglia.

`comandi.cert.test.ts`, apertura e chiusura in due ordini. Prime prove diagnostiche interrotte dopo aver visto i casi di titoli delle fonti e cambi di posizione dei talenti. Il test di tiri, progetti, compagni, repertorio e tratti è stato visto rosso sulle 320 occorrenze nelle azioni prima di aggiungere le eccezioni. Il lettore delle prove positive ha segnalato una variabile locale omonima della funzione it di Vitest, ora rinominata nomeIt. Le prove sintetiche del rilevatore e del partizionamento e la prova di ripristino sono nate con il banco, senza una correzione dell'app da provare.

## Checklist

1. Prove viste rosse elencate sopra.
2. IT ed EN esercitati, nessun testo nuovo dell'app.
3. Controllo automatico di lingua e segnaposto con i limiti indicati sotto.
4. Risoluzione dei talenti tramite getFeatById e delle magie con getSpellByStoredId. Nessun registro di regole nuovo.
5. Tutti i livelli in salita. La prova dell'eccezione copre anche il livello precedente.
6. Nessuna modifica alle condizioni situazionali.
7. Nessuna modifica al salvataggio dei dati derivati.
8. Stessi copioni a 1440 e a 375.
9. Nessuna modifica al calcolo di effetti.
10. Conteggi dai risultati dei test. Limiti in «Non verificato».
11. Nessuna regola di gioco implementata. Per il difetto di presentazione si veda la description sopra.
12. Advisor non disponibile.
13. Nessuna estensione a oggetti o talenti.
14. File mirati del brief e guardie su piano, eccezioni e dipendenze. Nessuna PR.
15. Lettori e passaggi elencati in «File e comportamento».
16. Controlli di unicità, ripristino di storage, DOM, globali e moduli finti.

## Advisor

Nessuna consultazione, strumento assente.

## Da ricontrollare nel browser

Nessuna modifica all'app. Per riprodurre i difetti, aprire la stampa di rogue-01 al 9° e leggere le competenze di pagina 1 in entrambe le lingue. Aprire anche Inganno e poi Mentire a 1440 e 375.

## Non verificato

Giro intero, altri semi, CI, build, suite generale, browser, impaginazione e dadi 3D esclusi dal brief. Happy-dom non misura la visibilità CSS. Il rilevatore linguistico è euristico. Le etichette e le parole non comprese nel lessico possono sfuggire. Nella prosa inglese un composto può coincidere con uno slug, come call-and-response. Il test cerca gli slug isolati e quelli incorporati in etichette.

Il giro opera per selettori sulle voci presentate dalle schede costruite. Non dimostra automaticamente che un nuovo pulsante introdotto nell'app sia censito. Il contenuto si confronta con il nome, il livello o i contatori quando la voce ha un riferimento nel piano o nella scheda. Per le finestre generiche senza riferimento si controllano apertura, presenza di contenuto, testi e chiusura. Non si effettuano acquisti, conferme di cambi, attivazioni di risorse o tiri. Eventuali nuovi casi nelle altre 13 parti restano da classificare.

## Decisioni richieste

Il coordinatore riallineerà `NUMERO_VOCI` all’unione con L7 e L8. Nessun intervento sull'app in questo lotto.

ESITO: personaggi 4, livelli montati 80, testi controllati 5.772.919 (rossi 344: difetti app 2), comandi 30.796, test 351/351 verdi (risultati cumulativi dopo la verifica mirata).

</details>

ESITO: 24 corretti, 0 falsi, 0 fuori ambito, atteso mancante 0, eccezioni +2, test 418/418 verdi, guardie verdi.
