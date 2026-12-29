# Audit K16 per occorrenza (P2 dell'inventario della copertura)

## Esito

Fatto. Branch `claude/audit-k16-occorrenze` (base `lavoro/migliorie-6`). **Nessun file dell'app modificato**: solo `src/audit/` e questo report.

Per ogni regola dei privilegi di classe, dei privilegi di stirpe e delle forme di battaglia: un personaggio che ha la fonte, il ricalcolo, e la regola deve cambiare qualcosa che il giocatore vede oppure stare in un gruppo con il motivo.

**2.584 regole**: 377 con effetto verificato, 61 in 24 difetti (2 alti, 15 medi, 7 bassi), 492 eccezioni motivate, 1.654 **non verificate** (l'audit non sa osservarle: non sono né a posto né rotte), divise in **1.054 non osservabili** e **600 «niente da classificare»**.

| Categoria | Regole | Effetto verificato | Difetto | Eccezione | Non osservabile | Niente da classificare |
|---|---|---|---|---|---|---|
| class-features | 2.263 | 181 | 21 | 473 | 1.018 | 570 |
| ancestry-features | 69 | 14 | 19 | 2 | 18 | 16 |
| forme di battaglia | 252 | 182 | 21 | 17 | 18 | 14 |

- **Non osservabile** (1.054): nessun possessore (271), oppure la regola ha un predicato e non cambia niente (783). L'audit guarda solo se un predicato **esiste**, non se la scheda di prova lo soddisfa.
- **Niente da classificare** (600): il possessore c'è, la regola non ha predicato e niente la dimostra: non cambia niente (544), oppure il valore atteso c'è anche senza la scelta (56, sotto). Sono le righe da guardare (elenchi `daClassificare` e `ancheSenzaLaScelta` in `audit-out/k16-occorrenze.json` dopo un giro).

La copertura sui privilegi di classe resta bassa (181 su 2.263).

## Valori attesi presenti anche senza la scelta (56)

Gruppo a sé: `valore-atteso-anche-senza-la-scelta`. Il valore che la regola chiede è sulla scheda, ma c'è **anche sullo stesso PG senza la scelta**: o l'app lo dà qualunque sia la scelta, o il PG di prova lo ha già per altro. Non dimostra niente su quella regola.

- **La controprova** (`createCounterProof`), calcolata a ogni giro per ogni valore atteso nato da una scelta: stesso PG-tipo, stesso livello, senza `classSpecializationId` e senza i talenti concessi dalla scelta (tolti con l'etichetta dell'app, `specializationGrantTag`); per ikon ed epiteti, senza i campi dell'Esemplare. Vale solo se il PG «senza» non raggiunge più il privilegio (`getReachedClassFeatures`).
- **23 sui nuovi possessori dell'Esemplare:** 21 azioni degli ikon e i gradi di Atletica (`The Brave#0`) e Intimidazione (`The Proud#0`).
- **33 su altre scelte di classe:** 25 gradi (abilità di eidolon, ordini, misteri, racket e simili, e il grado di CD di Light Mortar) e 8 concessioni (5 azioni degli implementi del Taumaturgo, Thoughtful Reload, Consume Thrall, il talento Domain Initiate del Chierico del chiostro).
- Ho provato a parte anche l'ablazione su tutte le 56 (il valore atteso la saltava): nessuna cambia niente.
- La base non cambia (restano «atteso»): il contrassegno si calcola al cricchetto. Se un fix fa dipendere il valore dalla scelta, il conteggio scende e il cricchetto lo chiede.
- **Senza controprova restano 36 valori attesi** (PG-tipo, 2 di stirpe e Peerless Inventor, che il PG «senza» raggiunge comunque): lì il valore c'è, ma non ho modo di dire che venga da quella regola. Contano tra le verificate.
- **Errore mio corretto in questo giro:** il controllo delle azioni teneva in cache l'elenco con una chiave fatta di classe, scelta, livello, numero di talenti e stirpe: due ikon, o due talenti diversi, potevano condividerlo. Ora la chiave è l'oggetto del personaggio. Nessun esito è cambiato (la modalità normale riprova tutti i valori attesi, presenti e assenti).

## Prima e dopo le correzioni della revisione di #342

| | Prima | Dopo |
|---|---|---|
| Effetto verificato | 402 | 377 |
| Difetti (regole) | 51 | 61 |
| Eccezioni | 385 | 492 |
| Non verificate | 1.746 | 1.654 |
| di cui senza possessore | 603 | 271 |

Prima le non verificate non erano divise nei due secchi.

**Da 402 a 377 verificati:** +27 valori attesi sui nuovi possessori, +1 Blessed Swiftness, +8 visti solo a spunte accese, **−5 falsi effetti**, **−56 valori attesi presenti anche senza la scelta** (23 dei 27 nuovi e 33 che prima contavano già). Le sezioni «concessioni» e «scelte» copiate da #341 **non hanno aggiunto nessuna regola verificata**.

**Possessori nuovi:** 332 regole. Esiti: 27 con valore atteso (**solo 4 dipendono dalla scelta**), 1 con effetto, 7 con valore atteso assente (difetto), 297 senza effetto (finite nelle eccezioni per forma o nelle non verificate). I costruttori danno quindi 5 verifiche e 7 difetti. Per ikon ed epiteti l'ablazione è quasi cieca: `getReachedClassFeatures` non li legge.

**Eccezioni +107:** regole degli ikon passate da «senza possessore» ai gruppi per forma (testo aggiunto +56, etichette +32, dati Foundry +22), meno le 3 azioni diventate difetti.

## Come misura

- **Ablazione**: spegne in memoria la sola regola (la sua `key`), rifà lo scatto, la ripristina.
- **Scatto, solo ciò che si legge** (`visibleSheet.ts`): i campi visibili della scheda con le proiezioni dei sottocampi (equipaggiamento, incantesimi, CA, compagni; `generalStats` intero), azioni e concessioni, numeri di scheda, scelte del piano (per le chiavi che possono cambiarle), pannello situazionale con i filtri del componente più le voci che il tiro applica da solo, spunte sul tiro, Colpi concessi e, per le regole che possono toccarle, le righe dei Colpi (5 armi di prova più quelle del PG-tipo e il pugno). I campi che portano la regola stessa sono tolti.
- **`visibleSheet.ts`** nasce come copia delle definizioni di `backgroundHeritageLib.ts` di #341 (versione approvata `8974cb01e`). All'integrazione degli audit `VISIBLE_FIELDS` e `SHOWN_OF` sono rimasti solo lì e #341 li importa (`docs/report/integrazione-audit.md`). Differenza di forma: qui `visibleSheet` e le voci proiettate sono oggetti con i nomi, per leggere i percorsi.
- **Id senza posizione**: gli id delle righe del pannello e delle spunte finiscono con la posizione della regola tra quelle attive (`classFeature:X:FlatModifier:3`). Spegnerne una rinumera le successive. Ora la posizione è tolta dal confronto.
- **Spunte**: se con le spunte come stanno non cambia niente, l'audit riprova con tutte quelle offerte dal pannello accese (ricalcolate anche a regola spenta). La base ricorda gli effetti visti solo così (`conSpunte`).
- **Valore atteso**, dove l'ablazione è cieca: gradi di abilità, armi, difese, incantesimi, CD di classe e Punti Focalizzazione, limiti di Ingombro aggiunti (`getBulkLimitAddends`), talenti e azioni concessi (`GrantItem` con uuid fisso), resistenze, debolezze e immunità; solo per regole senza predicato. **Limite:** dice che il valore sulla scheda c'è, non che venga da quella regola; per i valori nati da una scelta c'è la controprova (sopra).
- **Forme**: si toglie dalla definizione letta da `data/battleForms` l'elemento nato dalla regola e si confronta `computeBattleFormView` a ogni rango, con tutte le combinazioni di scelte fino a 300. Un test sui sorgenti dei due lettori pretende che le chiavi nominate siano proprio le 5 analizzate; per 9 regole non lette si cerca il valore atteso sulla vista.
- **Possesso** dalle strade dell'app: classe e livello; scelta di classe con `applyClassSpecializationSelection`; modifiche dell'Inventore; stirpe che elenca il privilegio (la cartella intera solo per le difese); talento che lo concede. Per sapere quali privilegi una scelta raggiunge si usa il solo campo `classSpecializationId`. PG-tipo di `utils/__reference__`, al livello del privilegio e al 20°. I PG-tipo senza scelta provata restano come li costruisce `buildReference` (tranne Peerless Inventor); per i cinque difetti di concessione su un PG-tipo la funzione con la sua scelta, dove è una sola, non cambia l'esito (Campione, Taumaturgo; Guerriero, Alchimista e Guardiano non ne hanno una di quel tipo).
- **Campi propri della classe** (nuovi), ognuno con il possesso riletto da una funzione dell'app (se fallisce l'audit si ferma):
  - ikon dell'Esemplare: casella del piano `exemplar-ikon-0`, poi `shiftImmanence`;
  - epiteti: casella del piano `exemplar-epithet-<grado>`;
  - Blessed Swiftness: `championData.blessingSelections`, il campo che scrive il modale (non c'è una funzione).
- **Stabilità**: lo stesso scatto con l'orologio nel 2020 e nel 2031, nei due stati delle spunte, non deve avere differenze.
- Controlli: positivi (debolezza del Poppet, regola `BattleForm`), regole in memoria identiche prima e dopo, nessun gruppo-eccezione per forma contiene una forma che altrove ha un effetto.

### Ciò che le richieste della revisione non hanno sbloccato

- **Vocazioni mitiche (15 regole)**: non ho trovato nell'app né un campo né una funzione per sceglierle (cercato in `utils`, `components`, `types`; in `data` ci sono solo nomi e testi). Non ho inventato campi.
- **Rune del Runista**: tra le regole senza possessore non ce ne sono.
- **Porte del Cineticista**: le porte avevano già un possessore; restano solo le 3 regole di «Gate Junction».
- **Restano 258 regole di classe senza possessore** (deviazioni, maledizioni dell'Oracolo, credi del Chierico, archetipi di classe, peccati del Mago, Debilitating Strike, vocazioni mitiche e altro) e 13 di stirpe.

## Regole viste solo da «scheda»

Dal giro completo: **26 regole** cambiano soltanto la scheda salvata, e i campi sono due, entrambi mostrati.

| Campo | Regole |
|---|---|
| `fields.resistances[]` (16) | Seer#2, Armor Expertise#5, Guardian's Armor#0, Dense Plating#0, Energy Barrier#0, Harmonic Oscillator#0, Layered Mesh#0, Metallic Reactance#0, Otherworldly Protection#0 e #2, Perfect Fortification#0, Phlogistonic Regulator#0, Physical Protections#0, Tensile Absorption#0, undead/Advanced Undead Benefits#3, poppet/Flammable#0 (questa cambia `fields.weaknesses[]`) |
| `fields.speed.land` (10) | Furious Footfalls#0, Blessed Swiftness#0, Hyper Boosters#0, #1, #2, Speed Boosters#0, #1, Laughing Shadow#0, Vivacious Speed#0, #1 |

**Regole che scrivono solo in campi non visibili: 0.** Confrontando la scheda salvata intera, nel giro completo nessuna regola senza effetto visibile la cambia. I verificati di prima non erano quindi gonfiati da campi interni.

## I 5 falsi effetti: la posizione negli id

`anadi/Fangs#0` e `#1`, `Assured Evasion#0`, `Confident Evasion#0`, `Unyielding Resolve#0`. Provato: il pannello grezzo, le spunte e i Colpi concessi con e senza la regola sono diversi con la posizione negli id e identici senza.

- **I tre gradi di successo sui tiri salvezza**: l'app calcola i miglioramenti dei TS di classe in `utils/saveDegreeUpgrades.ts`, da tabelle scritte a mano; non ho confrontato i valori uno per uno. Ora sono «niente da classificare».
- **Anadi (Fangs)**: il Colpo vale solo in forma ibrida o di ragno e il pannello non offre come scegliere la forma: vedi «Per la fase dei fix» (gruppo a sé, tra le non osservabili).

## Spunte accese

8 regole si vedono solo con le spunte accese: Precise Strike#1 e #2, Hyper Boosters#1 e #2, Speed Boosters#1, Subtle Dampeners#1, Laughing Shadow#0, Vivacious Speed#0.

## Durata e campione

| Modalità | Cosa prova | Durata misurata |
|---|---|---|
| normale | inventario intero (2.584 id), tutte le 252 forme, tutte le 69 ancestry-features, **ogni** privilegio di classe con un effetto o un valore atteso, e un centesimo (per impronta) di quelli senza: **605 regole su 2.584** | 105 s (ablazione e controprove); **125 s** i due file con 2 fork |
| `AUDIT_FULL=1` | tutte le 2.584 regole (e la stabilità su tutti i possessori) | 1.423 s (1 fork) + 218 s |

In modalità normale un effetto verificato che sparisce è sempre visto. Non viene visto subito solo un cambiamento in una regola di classe oggi senza effetto e fuori dal centesimo: lo vede il giro completo. Una regola nuova o sparita è rossa subito (inventario). `AUDIT_UPDATE_BASELINE=1` rifà la base; i conteggi dei gruppi e dei due secchi si riportano a mano in `k16Occorrenze.known.ts`.

Il cricchetto confronta **ogni esito** con la base, **il numero di casi di ogni gruppo** (`KNOWN_CASES`) e **i due secchi** (`KNOWN_SPLIT`), con confronto esatto.

Troppo lento per `test:guardie`.

## Difetti

Righe in `k16OccorrenzeGruppi.ts` (gravità proposta), conteggi e `KNOWN_BUGS` in `k16Occorrenze.known.ts`.

### Alte (2)
- **Azarketi senza Velocità di nuoto** (privilegio «Swim», `BaseSpeed`): le ancestry-features si leggono solo per difese e Colpi.
- **Devouring Dark Form senza il Colpo** della regola `Strike` (tentacolo): `data/battleForms` non legge `Strike`.

### Medie (15)
- Concessioni che la scheda non ha, né tra i talenti né tra le azioni: Blocco con lo Scudo (Campione, Magus Sparkling Targe), azione Reactive Strike (Guerriero; il privilegio resta visibile nel piano), Fabbricazione Alchemica (Alchimista), Cat Fall (Magus Aloof Firmament), Dubious Knowledge (Taumaturgo).
- Forme, regole che `data/battleForms` non legge: bonus di stato al volo di Forma Aerea (4); bonus ai tiri salvezza e alla CA (8); danno extra di un Colpo in Dinosauro e Fata (2); Velocità di scavo, scalata e nuoto di Forma Draconica (3); taglia Grande del Kithangian; argento e tocco fantasma sui Colpi (2).
- Stirpe: bonus e penalità situazionali mai offerti (12 regole: Android, Poppet, Fleshwarp, Kashrishi, Samsaran, Tripkee, Halfling, Non Morti); grado di successo di Merfolk e Shoony (2); Colpi magici dello Sprite; Ingombro del Centauro (2).

### Basse (7)
- Talento Tenace del Custode assente dall'elenco (il «morente 5» c'è, da codice dedicato).
- Talenti delle pratiche dell'Animista assenti (4).
- Controllo del Respiro del Lizardfolk.
- **Azione assente dall'elenco delle Azioni, gestita solo dal modale** (decisione del coordinatore): Hunt Prey del Ladro Vendicatore (`RogueModal.tsx`), Shift Immanence dell'Esemplare (`ExemplarModal.tsx`), Energy Shot del Pistolero Spellshot (`GunslingerModal.tsx`, `gunslingerWay.ts`).
- **Nuovo:** talento Energized Spark concesso dagli epiteti di dominio (7 regole) assente tra i talenti. L'effetto lo gestiscono `exemplarSpark.ts` (`getEnergizedSparkTraits`) e il modale: stesso caso delle tre azioni, quindi stessa gravità.

### Quanto sono verificati
- **Concessioni**: sulla scheda ricalcolata, tra i talenti e tra le azioni (`getCharacterActions`); cercati slug e nome in `src/utils` e `src/components`; letto il testo di ogni privilegio per escludere le concessioni condizionate (per Energized Spark ho letto il codice che lo applica, non il testo di ogni epiteto). Non provate nel browser.
- **Forme**: la chiave non è analizzata dal lettore. La scheda Forma mostra il testo dell'effetto.
- **Stirpe**: ablazione senza effetto. Controllati anche i valori sulla scheda per Azarketi, Centauro e Sprite. Per i modificatori situazionali non ho cercato in ogni modulo un'applicazione sotto un altro nome.

## Eccezioni (492)

Testo aggiunto alla descrizione (200), etichette interne `other-tags` (83), dati `flags.*` di Foundry (186), solo tavolo virtuale (2), aure e azioni delle forme lette nel testo, per decisione scritta in `battleFormView` (17), quattro concessioni spiegate caso per caso (divinità, famiglio della Strega, Lanciare un Incantesimo).

Le eccezioni `dati-interni-di-foundry` e `etichette-interne` sono per forma: una singola regola che meritasse un effetto proprio resterebbe nascosta dentro.

## `ruleCoverage.json` (nota di P2)

La voce `ancestryfeatures` resta `partial-defensive`; è corretto il suo significato in `ruleCoverage.ts`: oltre alle difese contano come lette le `Strike` e le `ItemAlteration` `other-tags`. Con lo scatto nuovo restano verificate sull'effetto le `Strike` di Dragonet, Lizardfolk, Minotauro, Nagaji, Ratfolk, Sarangay e Tengu e le etichette di Lizardfolk e Sarangay (l'Anadi era un falso effetto). **Dopo l'integrazione** in `ruleCoverage.ts` vale solo `isPartiallyReadRule` di #343 (più stretta: l'etichetta conta letta solo nella voce che ha una Strike); la funzione di #342 è stata tolta.

## Prova che l'audit funziona (B288)

In `utils/activeRules.ts` ho tolto temporaneamente il blocco che mette nelle regole attive le difese dei privilegi di stirpe. L'audit è diventato rosso e ha nominato le tre regole:
- `poppet/Flammable#0:Weakness`: base effetto, ora niente;
- `undead/Advanced Undead Benefits#3:Resistance`: base effetto, ora atteso-assente;
- `undead/Basic Undead Benefits#2:Immunity`: base atteso, ora atteso-assente.

Rosso anche il cricchetto. Ripetuto sulla versione finale in modalità normale (2 test rossi, 4 verdi). Riga ripristinata con Edit; nessun file dell'app nel diff.

**B303 non è nel perimetro**: è il testo di un talento (Spirit's Wrath).

## Bug del registro che avrebbe visto

| Bug | Visto? |
|---|---|
| B288 (difese delle ancestry-features) | sì, provato |
| B303 (wisp di Spirit's Wrath) | no (fuori perimetro: talento) |
| B739 (campi di una regola che nessuno legge) | no: l'ablazione spegne la regola intera, non un campo (è P1) |

## Per la fase dei fix

Nessuna riga di codice dell'app è cambiata. Le gravità sono proposte; niente è provato nel browser. I primi due non sono contati tra i 61 difetti dell'audit.

### 1. L'elenco delle Azioni mostra le azioni di ogni scelta della classe (proposta: media)
- `src/utils/characterActions.ts:242-246` carica tutte le azioni della cartella `actions/class/<classe>/` e `src/utils/characterActions.ts:305-309` le include tutte; la funzione che le prende è `src/data/pf2e-loader.ts:2065` (`getActionsByClass`).
- Provato chiamando `getCharacterActions`:
  - un Esemplare **senza ikon** ha le stesse 101 azioni di uno con Barrow's Edge, comprese `Drink of my Foes` e `Raise the Walls` (di un altro ikon);
  - il Taumaturgo di prova ha `Ring Bell`, `Drink from the Chalice`, `Mirror's Reflection`, `Fling Magic` e `Implement's Interruption` pur non possedendo quegli implementi (nell'audit quei cinque benefici hanno ciascuno un possessore a parte).
- Stesso schema dalla controprova: `Thoughtful Reload` per il Pistolero senza scelta (nei dati la concede solo `class-features/way-of-the-spellshot.json`) e `Consume Thrall` per il Negromante senza Puppeteer (nei dati la concede solo `class-features/necromancer/puppeteer.json`; anche il testo di Puppeteer in *Impossible Magic* la dà come beneficio di quella scelta). Non sono azioni di tutta la classe.
- Chi corregge: le azioni legate a una scelta vanno date dalla scelta, senza togliere quelle di tutta la classe. Il cricchetto scenderà in `valore-atteso-anche-senza-la-scelta`.

### 2. Anadi: manca il modo di cambiare forma (proposta: media)
- La stirpe dichiara la scelta in `src/data/pf2e/ancestries/anadi.json:79-90` (`RollOption` `change-shape`, con `suboptions`, tra cui `spider`, e `toggleable`).
- Il Colpo la richiede in `src/data/pf2e/ancestry-features/anadi/fangs.json:44-45` (`change-shape:hybrid` o `change-shape:spider`).
- `src/utils/featDailyPicks.ts:187-189` (`listFeatDailyPicks`) legge le scelte con `suboptions` **solo dai talenti**: quella della stirpe non è offerta, e il pannello non ha nessuna spunta.
- Provato: con `activeToggles: ['change-shape:spider']` il Colpo con le zanne compare. La lettura funziona; manca solo il selettore. La forma ibrida non l'ho provata.

### 3. `setSelectedIkons` non sostituisce la lista (proposta: bassa)
- `src/utils/exemplarIkons.ts:531-541`: `selectedIkons: ikonIds` è scritto **prima** di `...character.exemplarIkons`, che su un PG con ikon rimette la lista vecchia.
- Provato: da `['vecchio']`, chiedendo `['nuovo']`, la lista resta `['vecchio']`. Nella ricerca in `utils` e `components` la funzione non risulta chiamata (le caselle del piano scrivono il campo da sole): da correggere o togliere.

## Trovato per strada

- Seguito a basso costo (non fatto): un valore atteso su `getSaveDegreeAdjustments` per i gradi di successo dei tiri salvezza di classe.

## File e comportamento

`src/audit/k16Occorrenze.audit.test.ts` (parte 1, con il cricchetto sul totale), `k16OccorrenzeParte2…4.audit.test.ts`, `k16OccorrenzeSuite.ts` (i controlli) e `k16OccorrenzeParti.ts` (quali possessori prova ogni parte; divisione del 2026-11-30, `audit-k16-diviso.md`), `k16OccorrenzeStabile.audit.test.ts`, `k16Occorrenze.known.ts`, `k16Occorrenze.baseline.json` (generato), `k16OccorrenzeGruppi.ts`, `k16OccorrenzeLib.ts` (scatto e ablazione), `k16OccorrenzeSources.ts` (occorrenze e possesso), `k16OccorrenzeAtteso.ts`, `k16OccorrenzeForme.ts`, `k16OccorrenzeRun.ts`, `visibleSheet.ts`; `ruleCoverage.ts` (significato di `partial-defensive`).

## Comandi eseguiti

Con 1 o 2 fork, un comando alla volta nella mia sessione.

**Ultimo delta** (da `b86322f85`: controprova dei valori attesi, cache delle azioni, report): ho rieseguito la modalità normale (8/8, 125 s), `tsc` sui miei file e `check:delegato`. **Non** ho ripetuto il giro completo, la stabilità completa, la prova B288 né le guardie: il delta non tocca l'app, né lo scatto, né l'ablazione, né i PG già costruiti, e la base non cambia. Gli esiti sotto per quei comandi sono della versione precedente.

| Comando | Esito |
|---|---|
| `AUDIT_UPDATE_BASELINE=1` (giro completo con lo scatto nuovo) | 1.423 s; rossi attesi: i conteggi e un'eccezione per forma troppo larga (l'etichetta dell'Anadi). Poi aggiornati i gruppi e i conteggi, senza toccare la base |
| `k16Occorrenze` + `k16OccorrenzeStabile`, modalità normale (versione finale) | 8/8, 125 s |
| `AUDIT_FULL=1` sulla stabilità (tutti i possessori, due stati) | 2/2, 218 s |
| Prova B288 in modalità normale | rosso come atteso (2 test), poi riga ripristinata |
| `npm run test:guardie` | tutto verde in 198 s (63 + 9 + 1 file, 3.774 test passati, 11 saltati) |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`) | verde: `tsc -b` 0 errori, eslint 0 problemi su 11 file, fixture QA verdi |
| `tsc` sui miei file con una configurazione temporanea (il `tsconfig.json` esclude `src/audit`), poi cancellata | pulito |

Nella prima consegna `check:delegato` era partito, per un mio errore, mentre un'altra sessione aveva 2 processi di test attivi.

## Checklist

1. Test rosso prima del fix: n.a., nessun fix all'app; rosso provato con B288.
2. Stringhe nelle due lingue: n.a.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a. (le concessioni si controllano su entrambi gli id del talento).
5. Livello: sì, ogni regola al livello del privilegio e al 20°; non si prova il livello sotto.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., nessuna UI.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, gli esiti vengono dal giro completo; i gruppi dell'Anadi e dei 56 valori non dimostrati sono stati aggiunti dopo, e i totali sono quelli stampati dalla modalità normale finale.
11. Regola dal manuale: n.a.; per le concessioni letto il testo dei privilegi nei dati.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: i miei file e le guardie.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: n.a. (gli id delle occorrenze sono controllati unici).

## Test visti rossi prima del fix

Nessun fix all'app. `k16OccorrenzeStabile.audit.test.ts › ogni possessore: lo stesso scatto in due momenti diversi non ha differenze`, rosso nella prima versione, prima di togliere i campi temporali.

## Da ricontrollare nel browser

- Esemplare senza ikon e Taumaturgo senza gli implementi Campana, Calice, Specchio, Bacchetta e Arma: la scheda Azioni mostra le azioni delle scelte non fatte.
- Azarketi: la scheda non mostra la Velocità di nuoto.
- Campione e Guerriero: Blocco con lo Scudo e Reactive Strike tra talenti e azioni.
- Scheda Forma: Forma Aerea al 5° rango (volo senza il bonus) e Forma Draconica (niente scalata o nuoto).
- Anadi: modo di passare in forma ibrida o di ragno e Colpo con le zanne.

## Non verificato

- Le 1.654 regole «non verificate».
- I 36 valori attesi senza controprova (sopra).
- Delle regole delle forme che il lettore non analizza, il valore atteso ne copre solo 9: le altre restano «niente» per costruzione, e una correzione fatta fuori da `data/battleForms.ts` e `utils/battleFormView.ts` non viene vista.
- Con le spunte accese tutte insieme, quelle che si escludono a vicenda lasciano accesa solo l'ultima: un effetto dietro le altre può restare non visto.
- In modalità normale, i privilegi di classe oggi senza effetto e fuori dal centesimo.
- Una regola «con effetto» cambia qualcosa, non è detto che cambi la cosa giusta.
- Nessuna prova nel browser; `audit:effects` completo, suite e build non eseguiti.

## Advisor

Sette consultazioni su K16.

1. **Prima del codice**: ablazione della sola regola; «non verificato» separato dal difetto; controllo col valore atteso; ordine stirpe → forme → classi; B288 come prova.
2. **Dopo il primo commit**: possesso dalla funzione di scelta dell'app; ricerca completa delle concessioni; pannello con i filtri del componente; cricchetto delle forme che vede una correzione; tutti gli effetti di classe nella modalità normale; frasi del report ridimensionate.
3. **Dopo il secondo commit**: verifica della base corretta a mano e della funzione di scelta sui PG-tipo (Peerless Inventor non era un'eccezione).
4. **Prima delle correzioni della revisione**: sondare i costruttori prima di scriverli (guadagno più piccolo di quello stimato); copiare le sezioni di #341 e non solo i campi; controllare la posizione negli id (era la vera causa dei falsi effetti); spunte solo in seconda passata; un solo giro completo a codice fermo.
5. **Dopo il commit delle correzioni**: nessun altro giro completo; sondare se i 27 valori attesi nuovi ci sono anche senza la scelta (23 su 27: ora dichiarato); correggere la definizione dei due secchi e le frasi che dicevano più del codice; aggiornare i testi della PR e la nota di consegna.
6. **Sulle tre decisioni del coordinatore**: le 33 trovate con lo stesso criterio vanno nello stesso gruppo, ma con una controprova solida (il PG «senza» non deve più possedere la fonte, talenti tolti con l'etichetta dell'app); contrassegno sulla riga invece di un esito nuovo, un solo criterio di «verificata»; controllare che le azioni non siano di tutta la classe e che le zanne compaiano forzando la forma.
7. **Revisione finale**: nessuna modifica al codice; corretta una frase sul Taumaturgo di prova che diceva più di quanto provato e allineati i testi della PR e della nota.

## Candidato strumento

- Lo stesso metodo (ablazione di una regola per volta) vale per talenti, background ed eredità (P7).
- Un controllo «stesso scatto in due momenti» e la normalizzazione degli id con la posizione andrebbero in ogni audit che confronta due schede: conviene un modulo unico (`visibleSheet.ts`).
