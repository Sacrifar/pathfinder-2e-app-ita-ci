# PNG di partenza per le creature uniche del bestiario del GM

## Esito

Fatto (da rivedere dall'utente: i casi incerti sono elencati sotto). Branch `claude/png-unici-8505d8`, PR in bozza verso `lavoro/migliorie-6`.

- Classificate **1.296 creature uniche su 1.296** (alleato / neutrale / nemico).
- **46 partono come PNG** (`isNpc: true` alla copia dall'archivio): 25 alleati e 21 neutrali. Elenco nel codice = righe alleato/neutrale (certezza non bassa) dei TSV dopo la seconda passata, ora controllato dal test di coerenza. Gli altri 1.250 sono nemici.
- Dopo la revisione dell'advisor ho riportato a nemico (certezza bassa, «possibile …» nel motivo) sei righe a prova debole: Alak Stagram, Inizra Arumelo, Jahsi (prima a certezza bassa) e Grospek Lavarsus, Shristi Melipdra, Wynsal Starborn (la fonte dice che sono «buoni» ma non il ruolo nel libro).
- Nei manuali locali (`Manuali txt`, solo libri di ambientazione, nessuna avventura) ho trovato la prova per due uniche: Sié Goluo (Lost Omens Mwangi Expanse: spirito che veglia sui Mwangi e si manifesta per difenderli) e Temteki (Lost Omens Monsters of Myth: protettrice con cui i PG possono negoziare una tregua). Prova nei TSV: `manuale <titolo>`.
- Il GM può sempre cambiare la casella «PNG» dall'editor.

### Deviazioni dal brief (da conoscere)

1. **Il TSV non è un file solo ma una cartella** `docs/report/png-unici-classificazione/` (36 parti `bNN-pK.tsv` del primo giro + `seconda-passata/r01..r06.tsv`). Motivo: unire i file con uno script o con la shell è vietato (solo Edit/Write) e riscriverli a mano in un file solo costava ~45.000 token di output senza valore aggiunto. Le parti sono in ordine di fonte e slug.
2. **Una settima colonna «certezza»** (`alta`/`media`/`bassa`) dopo la prova. Colonne: slug, nome, fonte, classe, motivo (mie parole, italiano), prova (`descrizione` / `deduzione` / `web <URL>`), certezza.
3. **La seconda passata sostituisce il primo giro riga per riga** (stesso slug): le righe di `seconda-passata/` vincono. Valgono le 251 righe «possibile alleato/neutrale» del primo giro, rilette con ricerca web mirata. Il primo giro resta intatto per tracciabilità.
4. **Lavoro svolto con 18 subagenti Sonnet** (12 blocchi + 6 della seconda passata), con le regole del brief nel prompt. Io ho verificato ogni consegna con uno script di sola lettura (1.296 slug una volta sola, 7 colonne, classi valide, nome e fonte uguali all'indice, nessun alleato/neutrale con prova «deduzione»).

## File e comportamento

- [src/data/creatureNpcDefaults.ts](../../src/data/creatureNpcDefaults.ts) (nuovo, modulo foglia): `NPC_DEFAULT_SLUGS` (46 slug in ordine alfabetico), `isNpcByDefault(id)`, `withNpcDefault(monster, id)`. Solo `type`-import di `GMMonster`: nessun peso sul chunk iniziale.
- [GMCreatureBrowser.tsx](../../src/components/desktop/GMCreatureBrowser.tsx) (lazy): il mostro convertito dall'archivio passa da `withNpcDefault(..., selectedId)`. Quindi «Copia nel bestiario» (`handleCopy`) e le copie Élite/Debole (`onSaveAdjusted`, che parte da `adjustSource = detail.monster`) nascono già con `isNpc: true`. Il campo si scrive solo `true`, mai `false` (come `npcField`/`cleanGMMonster`).
- Da lì in poi nulla cambia: `GMAddCreaturePopover` legge già `m.isNpc` (aggiunta normale `onAddCopies`, tiro d'iniziativa); l'editor tiene la casella «PNG» modificabile.
- **«Aggiunta rapida»:** il combattente rapido è testo libero senza slug (non viene dall'indice): la sua casella «PNG» resta quella manuale (spenta di partenza). Non ho trovato nell'app altre vie per cui un `db:<slug>` entri in sessione senza passare dalla copia nel bestiario; se per «aggiunta rapida» il brief intendeva un'altra cosa, va indicata.
- Scelta dell'elenco: `.ts` scritto a mano invece di una colonna nell'indice generato (l'indice è generato da `scripts/generate-creature-index.mjs` e si rigenera a ogni dato nuovo: una classificazione fatta a mano non deve vivere lì). 46 slug ≈ 1,5 KB, in un chunk lazy.
- Il test di coerenza controlla ogni slug nell'indice, unico, «unique». Se un aggiornamento dei dati rinomina una creatura il test diventa rosso: l'elenco non perde righe in silenzio.
- [MAPPA-APP.md](../MAPPA-APP.md) §2.10: riga PNG aggiornata col valore di partenza.

### Conteggi

Per classe (dopo la seconda passata e la revisione, righe dei TSV):

| classe | creature |
|---|---|
| alleato | 25 |
| neutrale | 21 |
| nemico | 1.250 |
| totale | 1.296 |

Tra i 1.250 nemici, 277 hanno certezza «bassa» (nessun segno trovato o prova debole: sezione B); gli altri sono nemici per deduzione ovvia (mostri, boss, tratto malvagio) o per descrizione.

Per tipo di fonte:

| fonte | alleati | neutrali | nemici | totale |
|---|---|---|---|---|
| Adventure Path e avventure numerate (Pathfinder #NNN) | 15 | 17 | 618 | 650 |
| Pathfinder Society (scenari, quest, bounty) | 3 | 1 | 320 | 324 |
| Altre avventure (volumi unici, one-shot) | 2 | 1 | 120 | 123 |
| Kingmaker | 1 | 1 | 111 | 113 |
| Libri di ambientazione, bestiari, blog | 4 | 1 | 81 | 86 |

Per fonte singola i PNG stanno in pochi libri/scenari (nessuno ne ha più di 3: Pactbreaker 3, Pathfinder Blog 3, Ruins of Gauntlight 2). Il dettaglio per fonte è ricavabile dalla colonna 3 dei TSV (`awk -F'\t' '{print $3}' | sort | uniq -c`).

### Quanti casi decisi sul web

- Primo giro: 116 righe con prova `web` (su 1.296); nei 12 blocchi gli agenti dichiarano ~140 chiamate WebSearch/WebFetch complessive (conteggio riportato da loro, non verificato).
- Seconda passata: 251 casi rivisti con 2 chiamate al massimo ciascuno (~204 chiamate dichiarate dai 6 agenti). Risultato: 13 cambi di classe (3 dei quali riportati a nemico dopo la revisione per prova troppo debole: Grospek Lavarsus, Shristi Melipdra, Wynsal Starborn); gli altri casi sono confermati nemici (quasi tutti «nessun segno dopo ricerca web»).
- Dei **46 PNG finali, 38 hanno una prova web** (pagina PathfinderWiki, scheda Archives of Nethys, blog Paizo o discussione di campagna), 2 una prova da manuale locale (Sié Goluo, Temteki) e 6 si basano sulla descrizione/blurb dei dati (Jamandi Aldori, Terrion Numesti, Quara Orshendiel, Queen Telandia Edasseril, Sigrid Jandevik, Stoneriver).
- Limite osservato: le pagine PathfinderWiki di avventura elencano i PNG ma raramente il loro ruolo, molte pagine di personaggio danno 404 (tutti quelli di Kingmaker provati), e AoN dà statistiche, non trama. Per questo il web risolve pochi casi: gli altri restano nemici per la regola «nel dubbio».

## Casi più incerti, da far guardare all'utente

**A. Tra i 46 PNG finali, prova più debole** (se l'utente vuole un elenco più severo, togliere questi slug da `NPC_DEFAULT_SLUGS`; il test di coerenza resta valido):

1. `augrael` (neutrale, Ruins of Gauntlight): ghoul esiliato che ringrazia i PG e offre aiuto; la prova è un diario di una partita giocata, non un testo ufficiale.
2. `sié-goluo` (alleato) e `temteki` (neutrale): uniche senza avventura. Eccezione alla regola «uniche senza avventura = nemico» perché il **manuale locale** dà il ruolo (Sié Goluo veglia sui Mwangi e li difende; con Temteki i PG possono negoziare una tregua).
3. `eleukas`, `lisavet`, `wendlyn` (alleati, blog «No-Prep Character»): PNG da campagna pronti all'uso; Eleukas ha come spunto la richiesta di aiuto ai PG. Anch'essi unici senza avventura: eccezione dichiarata (i blog «No-Prep» sono PNG di supporto per costruzione); gli altri del blog (Chea, Duhgik, Pr'rall, Urok, Zhang Yong…) restano nemici perché senza segni.
4. `otari-ilvashti`, `zhi-hui`, `wrin-sivinxi` (neutrali, Gauntlight / Let the Leaves Fall): ruolo ricavato da estratti di ricerca, pagine non aperte.
8. `fallenta` (neutrale, Stage Fright): prova solo in un thread di forum.
9. `rain-in-cloudy-day` (alleato): da discussione di campagna, non da pagina ufficiale.
10. `stoneriver` (alleato, Heavy is the Crown): la descrizione dice che aiuta le comunità, ma ha uno stat block da combattimento e potrebbe essere un incontro.
11. `neshkefru` (neutrale): coopera ma diventa ostile se i PG falliscono o tradiscono. (`avathrael-realmshaper`, drago tiranno che i PG possono tradire e combattere, è stata riportata a nemico dopo la revisione: certezza bassa.)

**B. Rimasti nemici per mancanza di prove** (potrebbero essere PNG; 277 nemici con certezza `bassa`, nei TSV con motivo «nessun segno dopo ricerca web» o «possibile alleato/neutrale»). I più plausibili, per segno di allineamento buono o ruolo da torneo: i sette riportati a nemico dopo la revisione (Alak Stagram, Inizra Arumelo, Jahsi, Grospek Lavarsus, Shristi Melipdra, Wynsal Starborn, Avathrael Realmshaper), Tino Tung, Yabin the Just, Ji-yook, Takatorra (livelli 9 e 13, Ready? Fight! / Despair on Danger Island), Shalelu Andosana e Iravalinn Morgethai (#211), Nalla Rebel Leader, Larraz Virtanne e Ralthiss (1-03), Dura/Halran/Rhenei/Thisnabel (Quest #14, avversari di una gara di spada), Saint Fang, Rhysaphine, Timonithaea, Old Thornbarker, Mago Kai, Shaldar Falls-Far, Lomok, Kreeth-Ni, i PNG buoni di Kingmaker (Svetlana, Oleg, Aldori Sister, Jewel, Windchaser), Ayavah, Alzarius. Per questi serve il testo dell'avventura, non il web. In `Manuali txt` ci sono solo libri di ambientazione (Lost Omens, Monster Core, Dark Archive, Battlecry!, Howl of the Wild, War of Immortals, Rage of Elements…) e nessuna avventura: ho usato quei libri solo per Sié Goluo e Temteki.

**C. Uniche senza avventura** (Monster Core, Bestiary 2-3, Lost Omens, blog): nemiche per regola, tranne le cinque eccezioni dichiarate in A (Sié Goluo, Temteki e i tre PNG del blog). In casi come Grand Defender la scelta è convenzionale.

## Comandi eseguiti (con risultato)

- `node scripts/generate-creature-index.mjs`, `node scripts/generate-pf2e-data.mjs`: dati rigenerati nel worktree.
- Script di sola lettura nello scratchpad per estrarre le uniche, dividere i blocchi e verificare i TSV: 1.296 righe, 0 mancanti, 0 duplicati, 0 problemi.
- `npx vitest run src/data/creatureNpcDefaults.test.ts src/components/desktop/GMCreatureBrowser.png.dom.test.tsx --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`: 8 test verdi (6 + 2).
- `npm run test:guardie`: esito (~25 minuti per il carico di un audit di un'altra sessione sul PC) 74 file su 75 verdi nella suite principale, audit 12/12, isolata 2/2. L'unico rosso è `src/utils/recalcIdempotent.test.ts › il campione si ricalcola in tempi ragionevoli (< 120 s)`: 130 s sotto carico; rilanciato da solo passa (7 test, 50 s). Non è legato a questo lavoro (nessun file toccato lo importa).
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow "…"`: VERDE (area, residui, parità i18n, `tsc -b` 0 errori, eslint 0 problemi, fixture QA, 2 file di test verdi).
- Nota: dopo il lancio di `test:guardie` ho cambiato l'elenco (50 → 47 slug) e i TSV; i test pertinenti e `check:delegato` sono stati rilanciati dopo la modifica, `test:guardie` no (le guardie non leggono l'elenco né i TSV).

## Checklist

1. **Test rosso prima del fix:** sì. Il test DOM «creatura dell'elenco…» è stato visto rosso (`expected undefined to be true`) togliendo `withNpcDefault` dal browser, poi verde col collegamento. Il test di coerenza non ha un «prima» (il file di dati nasce con il test).
2. **Stringhe in entrambe le lingue:** n.a. (nessun testo nuovo a schermo; la casella «PNG» e le sue stringhe esistono già).
3. **Nomi inglesi nell'interfaccia italiana:** n.a.
4. **Slug e `_id`:** sì. L'elenco è per slug dell'indice (`db:<slug>`), non per `_id` Foundry; il test controlla gli slug contro l'indice (compreso `sié-goluo` con l'accento, slug reale del file).
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati non salvati nell'inventario:** n.a. (`isNpc` è una scelta salvata, voluta: «Le copie in iniziativa nascono già segnate»).
8. **Desktop e mobile:** il percorso è unico (archivio → bestiario → iniziativa); l'archivio GM è già lo stesso componente. Da vedere nel browser a 1440 e 375.
9. **Doppia applicazione:** sì. `withNpcDefault` non riscrive un `isNpc` già presente e non scrive mai `false`.
10. **Il report dice quello che fa il codice:** sì, conteggi calcolati dagli script di sola lettura sui file consegnati.
11. **Regola dal manuale:** n.a. (nessuna regola di gioco).
12. **Advisor:** consultato 2 volte (prima dei blocchi e prima di chiudere; vedi sotto).
13. **Estensione ad altri oggetti:** n.a.
14. **Test di tutta l'area:** cercati con grep i test che toccano `isNpc`, `GMCreatureBrowser`, `foundryCreatureToGMMonster`, `cleanGMMonster`; la modifica non cambia nulla per le creature fuori elenco (stesso oggetto restituito). Lanciati i miei due file; il resto passa da `test:guardie`.
15. **Tutte le strade dello stesso dato:** `detail.monster` → `handleCopy` → `appendMonsterCopy` (spread, conserva `isNpc`) → `cleanGMMonster` (conserva `isNpc === true`) → `GMAddCreaturePopover`/`onAddCopies` (`isNpc: m.isNpc`). Élite/Debole: `applyAdjustment` fa `{...monster}`. Evocazioni e audit usano `foundryCreatureToGMMonster` direttamente, senza il default (volutamente).
16. **Collisioni e doppioni:** slug unici controllati dal test; nessuna chiave condivisa nuova.

**Altri lettori controllati:** `GMMonstersPage.handleCopyFromArchive`/`handleSaveAdjusted` (`appendMonsterCopy`), `cleanGMMonster`, `GMAddCreaturePopover`, `GMSessionManager.handleAddCopies`, `SessionPanel` (colore verde); nessuno ha richiesto modifiche.

## Test visti rossi prima del fix

- `src/components/desktop/GMCreatureBrowser.png.dom.test.tsx › creatura dell'elenco: la copia nel bestiario ha isNpc true…`: rosso senza `withNpcDefault` nel browser (`expected undefined to be true`), verde con.
- `src/data/creatureNpcDefaults.test.ts`: nato insieme al modulo, mai rosso prima (il modulo non esisteva); è un test di coerenza dei dati.
- Il secondo test DOM (unica nemica → nessun `isNpc`, mai `false`) è verde anche senza il fix: protegge dal caso inverso.

## Da ricontrollare nel browser

Ricetta (nessun fixture: tutto dall'app, a 1440 e a 375 px):
1. `/gm/monsters` → scheda «Archivio» → cerca «Nketiah» → clic sulla riga (Livello 6, fonte «Pathfinder #146: Cult of Cinders») → «Copia nel bestiario». Atteso: nel bestiario compare la copia; aprendo l'editor la casella «PNG» è **spuntata**.
2. Stessa schermata, creatura unica nemica (es. «Mengkare», #150): copia nel bestiario → casella «PNG» **non spuntata**.
3. Con una sessione GM attiva: «+ Creatura» → «Nketiah» → «Aggiungi»: la riga nell'iniziativa è verde con etichetta «PNG»; «Mengkare» no.
4. Dopo la copia di «Nketiah»: dal suo statblock «Élite» → la nuova copia nel bestiario ha la casella «PNG» spuntata.
5. Togliere la spunta «PNG» nell'editor e aggiungere all'iniziativa: la riga torna come mostro.

## Non verificato

- Nessuna prova nel browser (non richiesta dal brief); i test DOM usano l'indice reale ma il componente `GMMonsterStatBlock` è simulato.
- `npx tsc -b` completo e la suite completa non lanciati (regola «controlli pesanti in CI»): vedi `check:delegato` per tipi e lint.
- Le prove web sono lette dagli agenti da estratti di ricerca e pagine aperte: non ho riaperto gli URL uno per uno; ho solo controllato che i campi siano ben formati. Le righe `web` dei PNG finali sono quelle da ricontrollare per prime.
- Le classificazioni «nemico» dei 276 casi a certezza bassa sono una scelta di prudenza (regola del brief), non una prova di ostilità.

## Advisor

2 consultazioni. Seconda (prima di chiudere): ha fatto guardare i manuali locali (solo ambientazione: prove per Sié Goluo e Temteki), ha fatto riportare a nemico sei righe a prova debole (elenco da 50 a 47), ha chiesto README, pulizia dello storage nel test DOM, controllo nome/fonte nella seconda passata e conteggi esatti. Prima (prima di lanciare i blocchi): ha chiesto un pilota (fatto: blocco 01), la regola «alleato/neutrale solo con prova positiva e certezza ≥ media», la ricerca web solo sui candidati non ostili, i segnali locali dei dati (`blurb`, `alliance`, `note`: aggiunti al riassunto), la verifica con script di sola lettura dopo ogni ondata, la cartella di file invece del file unico e il default alla copia (non dentro il convertitore). Tutto recepito.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: classificare centinaia di PNG dai libri richiede il testo delle avventure, non il web → un estratto locale dei manuali (indice PNG per avventura dai .txt) permetterebbe di risolvere i 276 casi a certezza bassa (i manuali locali non contengono avventure).
- Lezione nuova: docs/lezioni/sessioni-messaggi.md — lavori su centinaia di voci con subagenti: parti da ~36 righe in una cartella, verifica con script di sola lettura dopo ogni consegna, prove web «aperte davvero», pilota prima degli altri blocchi.
