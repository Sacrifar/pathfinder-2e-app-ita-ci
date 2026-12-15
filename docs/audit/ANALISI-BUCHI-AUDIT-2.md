# Analisi dei buchi degli audit, parte 2 (2026-11-13)

Solo analisi e documentazione, nessun fix, nessuna modifica a `src/`, `scripts/`, `AGENTS.md`, `docs/HANDOFF*.md`. Parte 1 (archivio per fase e registro): `docs/report-fix/analisi-audit-parte1.md`. Registro: [docs/BUG-REGISTRO.md](../BUG-REGISTRO.md) (308 bug dopo questa parte). Punto di partenza: [ANALISI-BUCHI-AUDIT.md](ANALISI-BUCHI-AUDIT.md) (sezione 1: cosa controllano davvero gli audit) e [CONTROLLI-TESTO-E-SUBOPTIONS.md](CONTROLLI-TESTO-E-SUBOPTIONS.md) (i due controlli già nati da lì, lotto F1).

## 0. Sintesi

1. **Gli audit non sono "assenti": sono ciechi su cinque cose.** Su 308 bug, 29 li ha visti un audit, 21 li ha mancati un audit che aveva esaminato proprio quella voce (erano 4 nella prima stima), 258 sono fuori dalla portata di qualunque audit attuale. Il "fuori" è quasi tutto in sei famiglie: **testo e lingua a schermo** (traduzione 52, calcolato-non-mostrato 25), **layout** (18), **stato che sopravvive al ricaricamento** (21), **percorsi di calcolo paralleli** (interazione 24 + regole sbagliate 59, di cui 36 trovate da revisione), **dati e tabelle scritti a mano** (dato-a-mano, formula, id-slug, prerequisiti: 34) e **tooling** (7).
2. **I 21 `mancato` hanno un tratto comune** (§1.3): l'audit statico `audit-class` aveva la voce, letta a mano ("V"), con lettera **A** ("calcolata") o **P/C** con una nota che descriveva il comportamento poi rivelatosi sbagliato (Battlefield Surveyor "applicato come buff", Spirit's Wrath "mostrato nel modale", Stylish Combatant "+5 ft"). Per questi la lettera A ha detto "il motore la legge", non "è giusta". Nessun controllo automatico si può aggiungere a basso costo: serve una seconda lettura a campione (§2, K11).
3. **Cinque `visto ma non promosso`** (Advanced × 26, Counterclockwork Focus, Holy Bloom, Claim Cardinal Domains, Weapon Infusion) sono stati registrati dall'audit con priorità L o M e sono rimasti lì. Il controllo più economico e con la resa per costo più alta è di processo, non di codice (K5, mezzo lotto).
4. **Il controllo con più resa in assoluto è la lingua**: 52 bug di traduzione + 6 etichette grezze (K1). Verificato con script: il dizionario `it.ts` e i JSON `*.it.json` oggi NON contengono inglese riconoscibile per parole funzionali (0 voci su 4073), e i letterali JSX senza `t()` sono 10: la fonte dell'inglese a schermo è altrove (etichette composte a runtime, contenuti di gioco senza traduzione, titoli dei dadi). Per questo il controllo giusto è la scansione del **DOM in italiano** (Playwright) più un test di glossario/duplicati, non una scansione del dizionario.
5. **Ordine consigliato** (§2, tabella): K5, K1, K2, K3, K4, K6, K7, K8, poi le matrici costose K10/K9/K11. In totale 10 lotti di 2-3 punti sono proposti in §4, ognuno con la prova attesa.
6. Ho aggiunto 3 bug al registro (B306-B308) leggendo i KO e le anomalie di `qa-seguiti.md` e `qa-ricontrollo.md`; ho cambiato Audit per 22 bug e Classe per 22 (3 classi nuove: `prerequisiti`, `dato-a-mano`, `build-tooling`).

## 1. Verifica di Audit e Classe

### 1.1 Metodo e criteri

- Fonti lette: le righe "V" (verificate a mano) di `docs/audit/<classe>.md` e `docs/audit/archetype-*.md`, `docs/audit/INDEX.md`, `docs/audit/unknown-prerequisites.md`, `docs/audit/archetype-testmatrix.md`, il codice di `src/audit/*.audit.test.ts`, `scripts/audit-class*.mjs`, i test di controllo esistenti (`src/i18n/i18nParity.test.ts`, `classModalsItalian.test.ts`, `innateSpellSourcesOrphans.test.ts`, `moduleInitOrder.test.ts`, `sweep.audit.test.ts` round trip). Ho incrociato i nomi dei talenti/oggetti citati nei bug con le righe dei report di audit (script di sola lettura nello scratchpad) e letto le righe trovate.
- Criteri:
  - `visto` = l'audit ha registrato proprio quel difetto (anche solo come D/P con nota), indipendentemente dal fatto che sia stato poi lavorato.
  - `mancato` = al momento del bug esisteva un audit attivo che aveva esaminato proprio quella voce e il cui verdetto era A/C ("calcolata", "ok") o non nominava il difetto; il difetto è del tipo che l'oracolo dichiara di coprire (effetto numerico, scelta presente, voce implementata).
  - `fuori` = nessun audit attivo esaminava la voce o quel tipo di difetto. Vale anche per i bug **precedenti alla nascita degli audit** (le classi sono state auditate dal 2026-11-05 circa, gli archetipi dal 2026-11-08): per quelli non ha senso dire "mancato".
- Non ho riletto tutti i 250+ `fuori` uno per uno: li ho confermati per **gruppo di Classe** dopo aver incrociato le voci (script `match.cjs`) e letto le sezioni di codice degli audit. Dove la voce non compare in nessun report di audit, o il difetto è di tipo UI/lingua/layout/persistenza, il `fuori` è per costruzione.

### 1.2 Esito dei cambiamenti

Prima stima → ora: visto 24 → 29, mancato 4 → 21, fuori 277 → 258 (305 + 3 nuovi bug). Classe: 3 nuove (`prerequisiti` 11, `dato-a-mano` 4, `build-tooling` 7), `testo-non-regole` 29 → 19, `regola-sbagliata` 61 → 59, `altro` 17 → 9, `id-slug` 10 → 8.

Da `fuori` a `visto` (5), con l'evidenza:

| ID | Voce | Dove l'audit lo diceva |
|---|---|---|
| B083, B093, B095 | Counterclockwork Focus (+2d6 senza materiale, selettore scartato, tick senza `damage`) | `archetype-shieldmarshal.md`: P/D "DamageDice/AdjustStrike con predicato non letti; nessun rif.", priorità **L** (mai lavorata). Stesso schema per Loose Cannon (`archetype-alkenstar-agent.md`) e Crossbow Crack Shot (`gunslinger.md`) |
| B092 | Holy Bloom, competenza degli incantesimi per tradizione | `archetype-rose-warden.md`: "ActorTraits non letta; competenza di lancio senza voce" |
| B122 | Claim Cardinal Domains | `archetype-godling.md`: "solo testo; nessun rif." |

Da `fuori` a `mancato` (17), con l'evidenza:

| ID | Voce | Verdetto dell'audit (V) | Cosa non diceva |
|---|---|---|---|
| B180 | Battlefield Surveyor sempre attivo | `fighter.md` A: "+2 circostanziale all'iniziativa applicato come buff (patch del predicato Foundry in classFeatureChoices)", test in `fighterFeatures.test.ts` | L'audit **descrive** la patch che azzerava il predicato; il test fissava il comportamento sbagliato |
| B303 | Spirit's Wrath | `barbarian.md` A: "mostrato nel modale Barbaro (nessuno Strike generato)" | I bonus e le penalità del Barbaro alla wisp |
| B218 | Stylish Combatant: Velocità +20 invece di +10 | `swashbuckler.md` A: "+5 ft status con panache" | Etichetta della Velocità e reset del Panache |
| B291 | Agile Grace toggle fantasma, Combat Flexibility | `fighter.md` A | Toggle senza effetto |
| B243 | Dire Growth +2 offerto alle armi a distanza | `archetype-werecreature.md` A: "regole RollOption+CreatureSize+GrantItem+FlatModifier" | Predicato sul tipo di arma |
| B276 | Enchanting Shot applicato doppio | `archetype-eldritch-archer.md` P: "effetto non verificato" | Nessun test sul cumulo dei percorsi |
| B060 | CD dell'Eidolon ridotta dalle condizioni del Convocatore | `summoner.md` A: "statistiche calcolate" | Condizioni sulla CD |
| B015, B026 | Lightning Dash, Spike Skin, Living Bonfire (riconoscimento danno terreno, extra Esplosioni) | `kineticist.md` C/P: "scheda in ImpulsePanel con tiro ricavato dal testo" | Il riconoscimento dal testo è euristico |
| B082, B077, B084, B079 | Discerning Strike, Sai Chi Sono Io?, Web Walker, Chimera's Claw | audit dinamico `general` / `equipment`: "diff non vuoto = coperto" (prima opzione) | Lo stato "nessuna scelta" e le altre opzioni non venivano mai esercitati (è il caso (a) della prima analisi) |
| B117 | Chimera Flail: `override` scartato | `equipment.audit` (prima opzione) | Come sopra |
| B161 | Tear Teeth: predicato "non fungo" perso dal loader | `situational.audit` (conta la regola come toggle) | Il loader scartava il predicato |
| B211, B215 | Kineticist: opzioni offerte oltre il livello; Avenger slot L2 errato | `kineticist.md` P, `rogue.md` A | Gating per livello di scelta |

Altri 5 casi dubbi sono rimasti `fuori` per prudenza (B088, B089, B090: regressioni introdotte dai lotti A/B stessi e trovate in revisione; B209, B210: voci P che nominano la lacuna ma non il dettaglio del difetto). Se un controllo di lettura li giudicasse `visto`, il totale `visto` salirebbe di al più 5.

Bug che sembrano `mancato` ma NON lo sono (le motivazioni servono a non rifare il lavoro):

- **Prerequisiti** (B097, B149, B172, B198, B205, B226, B264, B275, B280, 9 bug): l'unico audit sui prerequisiti, `unknown-prerequisites.md` (2026-11-08), era un **test Vitest temporaneo, poi rimosso**. Ha visto B201 e B230; dopo la rimozione non c'era nessun audit attivo: `fuori`. La lezione (K6) è che un controllo utile è stato buttato via.
- **Sweep** (`sweep.audit.test.ts`): B208 (crash dell'Oracle senza Mistero) non rientra: lo sweep fa girare ogni classe con ogni specializzazione, non con la specializzazione assente.
- **Bug precedenti al 2026-11-05** (B178-B198, B183, B189-B191): nessun audit esisteva ancora.

### 1.3 Perché la lettera "A" non protegge

Dalle righe lette risultano tre meccanismi diversi, da non confondere:

1. **A = il motore la legge, non è giusta.** `classify()` di `audit-class.mjs` dà A se le chiavi delle regole sono in `SUPPORTED_KEYS`; un verificatore umano ha poi aggiunto "V". Il giudizio "V" confronta codice e testo, ma non ha un oracolo numerico: Battlefield Surveyor, Spirit's Wrath e Stylish Combatant sono state lette e approvate con la descrizione di un comportamento che oggi riteniamo difettoso.
2. **Il test accanto fissa il comportamento corrente.** B180 aveva un test (`fighterFeatures.test.ts`) che passava per la patch sbagliata. Un test scritto dallo stesso agente che implementa non è un secondo punto di vista.
3. **Visto ma non promosso.** Priorità per voce (non per schema): lo stesso difetto in N file resta N volte L/M. È il caso già descritto in `ANALISI-BUCHI-AUDIT.md` §2.1; qui si aggiungono Counterclockwork Focus (L), Holy Bloom e Claim Cardinal Domains.

### 1.4 Conferme per gruppo di Classe (i `fuori` restanti)

| Classe | Bug | Perché `fuori` regge | Audit che esistono e non lo vedono |
|---|---|---|---|
| traduzione | 52 | Nessun audit guarda la lingua. `i18nParity.test.ts` confronta solo le chiavi di `it.ts`/`en.ts`; `classModalsItalian.test.ts` ha elenchi di termini vietati solo per Necromante/Evocatore; `translationChecker.ts` è solo da console dev | — |
| layout | 18 | `scatti.mjs` confronta due scatti a richiesta, non è nel `check:delegato`; `findAppearanceIssues` guarda il diff CSS | `check:delegato` (statico, solo sul diff) |
| stato-persistenza | 21 | Il round trip di `sweep.audit` confronta `feats` e un riassunto "derived", non le risorse consumate (`dormantCurrent`, usi degli innati, PF scudo) | `sweep.audit` (parziale) |
| interazione-sistemi | 24 | Percorsi di calcolo separati (SpellRow, ImpulsePanel, WeaponsPanel, dadi): nessun audit confronta due percorsi fra loro | — |
| calcolato-non-mostrato | 25 | L'oracolo è `Character` dopo il ricalcolo; nessuno guarda il DOM (già detto in ANALISI §2.2c) | — |
| formula | 11 | `formulaEvaluator` ha test unitari ma nessuno scorre le formule dei dati | — |
| livello-builder | 8 | `sweep` fa il giro di livello su feats e derivati, non sulle scelte/opzioni | `sweep.audit` (parziale) |
| prerequisiti | 11 | Vedi sopra: il solo audit era temporaneo | — |
| id-slug | 8 | `innateSpellSourcesOrphans.test.ts` copre solo quel registro; oggi 0 orfani su 7 registri (§3) | test puntuale |
| dato-a-mano | 4 | `gameRuleValidator` esiste ma era scollegato (B129) | — |
| build-tooling | 7 | `tsc -b` e `moduleInitOrder.test.ts` coprono casi singoli | `moduleInitOrder.test.ts` |
| regola-sbagliata | 49 `fuori` | Semantica di regole (condizioni, cumuli) non coperta da alcun audit; 36 su 59 sono state trovate da **revisione** (`pf2e-reviewer`), non da QA | — |
| ui-flusso | 17 `fuori` | Richiede interazione, nessun audit lo fa | — |

## 2. Classi di buco e controlli, ordinati per resa/costo

**Come leggere**: *Resa* = bug del registro che il controllo avrebbe preso (conta per ID, stima prudente; le classi si sovrappongono poco ma la somma è per eccesso). *Costo* in lotti (1 lotto = 2-3 punti nella stessa area di file, una sessione sonnet). *Resa/costo* = bug per lotto. Un controllo "futuro" ha resa storica bassa ma evita di ripetere la classe.

| # | Controllo | Classe di buco | Resa (bug) | Costo (lotti) | Resa/costo |
|---|---|---|---|---|---|
| K5 | Schemi ricorrenti e promozione "visto ma non lavorato" | priorità per voce invece che per schema | 11 | 0,5 | 22 |
| K1 | Lingua: scansione del DOM in italiano + test di glossario/duplicati | traduzione, etichette grezze | ~42 | 2 | 21 |
| K2 | Specifica delle condizioni (tabella) + fedeltà del loader | condizioni e stati | ~14 | 1 | 14 |
| K3 | Smoke del build di produzione, cicli di import, chiavi duplicate | tooling | 5 (1 critico) | 1 | 5 (ma gravità massima) |
| K4 | Cumulo dei bonus (property test), corpus delle formule, tabelle a mano contro Foundry | formula, dato-a-mano | ~16 | 2 | 8 |
| K6 | Prerequisiti: test permanente con ratchet; `textchoices` da report a ratchet | prerequisiti, testo-non-regole | ~8 | 1 | 8 |
| K7 | Layout: overflow, taglio e bersagli piccoli su più schermate e viewport | layout | ~15 | 2 | 7,5 |
| K8 | Stato che sopravvive al ricaricamento: fixture "stato massimo" + round trip | stato-persistenza | ~11 | 2 | 5,5 |
| K10 | Matrice modificatori × tipi di tiro | interazione-sistemi, regola-sbagliata | ~18 | 3-4 | 5 |
| K9 | Parità: lo stesso numero calcolato in due posti | calcolato-non-mostrato | ~14 | 3 | 4,7 |
| K11 | Seconda lettura a campione delle voci A/V contro il manuale | mancato | ~12 | 3 (reviewer opus) | 4 |
| K12 | Gating per livello di opzioni e scelte | livello-builder | ~8 | 2 | 4 |
| K13 | Una opzione per volta (diff per `suboptions`) | suboptions-ui | 3 futuri (12 storici già chiusi) | 1-2 | — |
| K14 | Percorsi E2E automatici (Playwright) | ui-flusso | ~8 | 4+ | 2 |
| K15 | Integrità id/slug dei registri scritti a mano | id-slug | 0 oggi (5 storici) | 0,5 | — |
| K16 | Copertura delle regole Foundry: ogni `system.rules[].key` dei dati è classificato (gestito / parziale / ignorato / non gestito) | mancato, regola-ignorata-in-silenzio | non misurata (preventivo) | 1 (fatto 2026-11-16) | — |

### K5. Schemi ricorrenti e promozione (resa/costo massima, costo minimo)
- **Bug**: B124, B125 (Advanced ×26 e Advanced Trickery), B123 (Weapon Infusion), B083/B093/B095 (Counterclockwork Focus), B092, B122, B107, B108, B109, B110 (visti dall'audit di classe e rimasti aperti). Stessa famiglia: i 26 `archetype-*.md` con "scelta del talento (metà livello) non offerta".
- **Perché sfugge**: `audit-class` assegna la priorità per voce; il report è per classe. Una riga L o M in un file di 100 righe non entra mai in una lista di lavoro, e nessuno vede che lo stesso schema compare in 26 file. Il controllo 4 di ANALISI §4 (schemi ricorrenti) non è stato implementato.
- **Controllo**: in `scripts/audit-class.mjs --index`, nuova sezione "schemi ricorrenti" (frase normalizzata, ≥ 3 file) e nuova regola di promozione: una voce di talento con P/D e la nota che contiene "scelta", "non offerta", "predicato non letto" è **M** (non L); le voci rimaste M/H per più di un ciclo finiscono in `docs/audit/RIEPILOGO-APERTI.md` con data.
- **Costo**: mezzo lotto (uno script, una sezione di indice). **Falsi positivi**: pochi (si lavora sui testi già verificati).

### K1. Lingua (resa più alta in assoluto)
- **Bug**: tutta la Classe `traduzione` (52: B007, B039, B049, B071-B075, B085-B087, B096, B099-B102, B105, B130, B131, B133, B135, B137, B139, B141-B143, B147, B151, B154, B156, B160, B170, B177, B184, B186, B187, B195, B212, B216, B220, B223, B227, B237, B244, B245, B252, B256, B257, B259, B260, B262, B270, B304) più B307 e B199/B200 (etichette grezze).
- **Perché sfugge**: dei 52, 45 li ha trovati QA a occhio. `i18nParity.test.ts` controlla chiavi, non contenuto. Ho misurato (script nello scratchpad) cosa produrrebbero i controlli ovvi: scansione di `it.ts` per parole funzionali inglesi (the, of, with, your…): **0 valori su 4073**; valori uguali a `en.ts` (len > 12): **3**; `*.it.json` con ≥ 3 parole funzionali: **19 stringhe su circa 28 000**; gli esempi stampati (uno o due per file) sono italiano con tag o formule, cioè falsi positivi; le altre non le ho lette una per una; letterali JSX senza `t()`: **10 in 8 file**; `label: '…'` inglesi in `src/utils`: 24 (150 sono già bilingui `it:`). Cioè **il dizionario è già pulito**: l'inglese viene da stringhe composte a runtime (predicati, etichette dei tiri, titoli dei dadi, `customPack:…`), da contenuti di gioco senza traduzione e da nomi uguali per voci diverse (B007: Longsword/Greatsword entrambe "Spadone").
- **Controlli** (nell'ordine):
  1. **Scansione del DOM** (K1a): script Playwright accanto a `scatti.mjs` con lingua IT, stesse schermate e in più i modali di classe e del tab Talenti, raccoglie `innerText` visibile + `title`/`aria-label`, segnala parole funzionali inglesi, sigle (`HP`, `gp`, `Rank`, `STR`), pattern grezzi (`{`, `@`, `customPack:`, `Perform:`). Costo: 1 lotto + 4-6 min a esecuzione, solo su richiesta o prima di un deploy.
  2. **Glossario e duplicati** (K1b, test Vitest): elenco di termini vietati (`Negromante`, `Grado` per gli incantesimi, `gp`, `BT`, `un unica`, apostrofo al posto dell'accento in `[a-z][aeiou]' ` con whitelist per "po'"), controllo di nomi italiani duplicati per `_id` distinti nella stessa categoria (prende B007), controllo del carattere `?` dentro le parole (B195). Costo: mezzo lotto. L'elenco vive in `docs/` come glossario.
  3. Ratchet di `translationChecker` (copertura nome+descrizione per categoria): il conteggio mancanti non può crescere. Oggi esiste solo da console dev.
- **Resa**: K1a ~34, K1b ~9 (le altre sovrapposte). **Falsi positivi**: nomi propri (Aldori, Magnimar), sigle legittime; whitelist.

### K2. Specifica delle condizioni e fedeltà del loader
- **Bug**: B010, B021, B022, B023, B030, B031, B033, B038, B066, B067, B069, B070, B203, B009, B055 (15). Tutte `regola-sbagliata` o `interazione` sulle condizioni (Morente/Ferito/Condannato/Privo di sensi/Prono, condizioni concesse, predicati scartati).
- **Perché sfugge**: nessun audit conosce la macchina a stati delle condizioni; `conditionModifiers.test.ts` copre ciò che l'implementatore ha pensato. Il loader butta via predicato e selettori (B067, B069, B070, B161).
- **Controllo**: (a) un test a tabella `conditionRules.spec.test.ts` che codifica dal manuale (Player Core, appendice Condizioni) le transizioni: Morente +1 per Ferito, massimo con Condannato, 0 PF → Privo di sensi + Prono + Impreparato/Accecato, guarigione da 0, fine di Privo di sensi non toglie Prono; ogni riga è una `it` con riferimento alla regola; (b) uno script/audit `loader.fidelity` che per ogni condizione e per ogni effetto del loader conta le regole Foundry con `predicate` o `selector` ignorati (report con ratchet). Costo: 1 lotto. **Falsi positivi**: nessuno sulla tabella; il report del loader richiede una lista di selettori "volutamente ignorati".

### K3. Smoke del build, cicli di import, chiavi duplicate
- **Bug**: B263 (schermata bianca in produzione per TDZ su `REPEAT_MARKER`, il più grave), B176, B297 (cicli di import), B173, B242 (chiavi React duplicate), B129 (validatore non collegato), B106 (chiave duplicata: già preso da `tsc -b`).
- **Controllo**: `npm run build` + `vite preview` + una pagina caricata con Playwright, errori di console = 0 (anche warning "same key", "Maximum update depth"); `madge --circular src` con baseline (oggi `moduleInitOrder.test.ts` copre un solo ciclo noto). Costo: 1 lotto; il Chromium è già nel kit QA. Va in `check:delegato --full`, non nel ciclo veloce.

### K4. Cumulo dei bonus, corpus delle formule, tabelle a mano
- **Bug**: B053, B054, B055, B058 (stato/circostanza/più alto), B011, B042, B034, B057, B249, B258 (formule), B103, B189, B190, B204, B206, B207, B292 (tabelle e dati a mano), B175.
- **Controllo**: (a) property test su `stackBonuses` (tipi di bonus × segni × quantità: il più alto per tipo, la peggiore penalità, neutri sommati); (b) un test che scorre tutte le formule dei dati (`@Damage`, `value` delle regole, `damage` degli incantesimi) e verifica che nessuna dia NaN/undefined/negativo inatteso, e per gli incantesimi che il danno a rango r+1 sia ≥ rango r; (c) promuovere `gameRuleValidator` da console dev (era scollegato, B129) a test, e aggiungere confronti tabellari: passo dado degli impulsi (`impulseDieStep.ts`), misteri e rivelazioni dell'Oracle contro Foundry, edge del Ranger. Costo: 2 lotti. **Falsi positivi**: formule che dipendono dal contesto (`@actor.level`) richiedono un livello fissato.

### K6. Prerequisiti e scelte nel testo: da report a ratchet
- **Bug**: B097, B149, B172, B198, B201, B205, B226, B230, B264, B275, B280 (prerequisiti); i `testo-non-regole` visti ma non chiusi: B110, B112, B113, B114, B115, B118, B119, B122.
- **Perché sfugge**: l'audit dei prerequisiti era un test temporaneo rimosso (§1.2); i due controlli F1 (`textchoices`, `suboptions`) sono solo report: oggi 485 voci segnalate, 19 di priorità alta, whitelist vuota.
- **Controllo**: (a) riportare `unknown-prerequisites` come test permanente (valuta `checkPrerequisites` su tutti i talenti con un personaggio minimo e uno di classe), con ratchet sul numero di stringhe non riconosciute (oggi 364 secondo il file del 2026-11-08, da rimisurare) e un secondo controllo "frase consumata del tutto": nessun residuo di testo non analizzato; (b) portare `textchoices`/`suboptions` a test con whitelist motivata: le 19 "alta" o sono risolte o sono in whitelist, il test rosso su una nuova "alta". Costo: 1 lotto. **Falsi positivi**: alti nel conteggio grezzo, ma la whitelist è la parte del lavoro.

### K7. Layout
- **Bug**: B027, B029, B047, B076, B081, B127, B136, B140, B153, B163, B185, B213, B217, B224, B246, B254, B268, B281 (18). 16 trovati da QA.
- **Perché sfugge**: `scatti.mjs` confronta due scatti a richiesta (regressione), non cerca difetti assoluti; `check:delegato` guarda il diff CSS, non il risultato.
- **Controllo**: estendere `scatti.mjs` (o un fratello `layout.mjs`) con controlli assoluti, per schermata e viewport (1024, 1280, 1440, 360, 375, 768): overflow orizzontale (già c'è), elementi con `scrollWidth > clientWidth` ed `overflow: hidden`, testo tagliato (`text-overflow` attivo non voluto), bersagli < 44 px, testo < 11 px, sovrapposizione di bounding box tra figli di una riga, contrasto (colore del testo vs sfondo calcolato, prende B029/B217). Aggiungere le schermate dei modali di classe (oggi sono 11 schermate in tutto). Costo: 2 lotti. Si esegue prima di chiudere ogni lotto CSS e a fine fase. **Falsi positivi**: bersagli piccoli su icone; whitelist per classe CSS.

### K8. Stato che sopravvive al ricaricamento
- **Bug**: B001, B002, B162, B166, B168, B188, B233, B236, B240, B248, B282 (11 su 21).
- **Perché sfugge**: il round trip di `sweep.audit` ricarica `feats` e un riassunto del derivato, non le risorse consumate. Ho contato (script `state.cjs`, euristica sul nome) 74 campi di `Character` che sembrano stato consumabile (`current`, `used`, `spent`, `remaining`, `charges`…); 60 non sono nominati in `migrateCharacter` (non vuol dire che si perdano: lo `spread` può preservarli, ma nessun test lo prova).
- **Controllo**: una fixture "stato massimo" per classe (riserva focus spesa, usi degli innati consumati, PF e materiale dello scudo, risorse di classe usate, condizioni attive, mutageni…) generata da un elenco dei campi di stato; test: `recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))))` conserva ogni campo di stato non derivato, anche scendendo e risalendo di livello. Costo: 2 lotti (la fixture è il lavoro). **Falsi positivi**: campi azzerati per regola (fine turno, riposo): elenco "azzerato per regola".

### K10 e K9. Percorsi paralleli (alta resa, costo alto)
- **K10, bug**: B040, B051, B052, B056, B060, B064, B065, B243, B276, B298, B299, B300, B301, B302 (lo stesso schema: un modificatore che arriva a un tipo di tiro e a un altro no); 17 su 24 `interazione-sistemi` sono state trovate da revisione.
- **K10, controllo**: tabella di verità: righe = tipi di tiro (Colpo con arma, attacco con incantesimo, CD incantesimo, attacco d'impulso, CD di classe, abilità, TS, Percezione, Iniziativa, CA, cura), colonne = fonti di modificatore (condizione di stato, buff di stato, circostanza, bonus di oggetto, spunta armata del Bardo, penalità multipla), ogni cella dichiara "applicato / non applicabile" e il test calcola il tiro con il percorso reale di ciascun componente. Dipende dal fatto che i percorsi esporranno una funzione pura testabile (oggi `SpellsPanel`, `ImpulsePanel`, `WeaponsPanel` ricalcolano a parte). Costo: 3-4 lotti, e un po' di rifattorizzazione per estrarre le funzioni; lasciare per dopo K1-K8.
- **K9, bug**: B004, B008, B032, B035, B037, B048, B061, B126, B144, B148, B150, B152, B164, B305, B218, B279.
- **K9, controllo**: coppie dichiarate "valore mostrato" ↔ "valore usato nel tiro" per CD/attacco incantesimi (striscia, riga, finestra dadi), attacco d'impulso (intestazione, card, tiro), CA e PF dello scudo (Difesa, Equipaggiamento), titolo del tiro dei dadi (tipo di danno, bonus armati). Si implementano come test di componenti con fixture (RTL/jsdom) che leggono i due testi e confrontano; più il "manifesto" di ANALISI §4.3 per taglia/velocità/sensi su desktop e mobile. Costo: 3 lotti.

### K11. Seconda lettura a campione
- I 21 `mancato` sono tutti righe "V" della verifica a mano. Il controllo non è automatico: un `pf2e-reviewer` (opus) rilegge un campione (per classe: le righe A/V con effetti numerici e i toggle) contro il testo del manuale e il codice, separato dall'agente che aveva scritto l'implementazione, e scrive un registro delle differenze. Prima prova: Fighter, Swashbuckler, Barbarian, Summoner (4 delle 21 sono lì). Costo: 3 lotti di reviewer, ma si può misurare subito su una classe (Fighter) per decidere.

### K12-K15 (resa minore o già in parte coperta)
- **K12 livello**: estendere `sweep.audit` con "scelta/opzione compare solo se il talento che la concede è ≤ al livello"; bug B003, B005, B190, B211, B219, B267, B277, B285. 2 lotti.
- **K13 una opzione per volta**: per ogni `RollOption` con handler dichiarato (`suboptions.handlers.ts`), applicare ciascuna opzione e verificare che il diff del ricalcolo sia diverso dalla base e dalle altre, e che "nessuna scelta" non produca effetti né righe elencate. Oggi il controllo F1 verifica solo che esista un handler; 12 dei 14 bug storici della classe sono già chiusi.
- **K14 E2E**: 18 `ui-flusso` richiedono passi multipli (selettore, riposo, sync, conferme); automatizzare 3-4 flussi lunghi con Playwright costa molto e rende poco; meglio tenerli come lista chiusa di QA.
- **K15 id-slug**: i 7 registri a ID scritti a mano risultano oggi senza orfani (§3). Un test generale (ogni chiave di registro risolve per `_id` o slug) costa mezzo lotto e protegge dal ritorno; `innateSpellSourcesOrphans.test.ts` fa già il caso più frequente.

### K16. Copertura delle regole Foundry (fatto 2026-11-16)
- **Perché**: i bug nascono spesso da regole Foundry che l'app ignora in silenzio (esempio: la regola `Aura` della giunzione d'aura dell'Aria: nessun test né audit la vedeva). K1-K15 guardano cosa l'app fa; nessuno guardava cosa dei dati l'app **non** legge.
- **Controllo**: `src/audit/ruleCoverage.audit.test.ts` (dentro `npm run audit:effects`), logica in `src/audit/ruleCoverage.ts`, classificazione scritta a mano in `src/audit/ruleCoverage.json` (un tipo per riga: `handled` / `partial` / `ignored` con motivo / `unhandled`). Rosso se i dati contengono un tipo di regola non classificato (es. un aggiornamento dei dati Foundry introduce una chiave nuova) o se un tipo `partial` non ha rilevatore. Per i tipi `partial` il rilevatore elenca le occorrenze non coperte in `audit-out/rule-coverage.json` e nel log (non rosso); le forme ignorate di proposito si dichiarano in `ignoredForms`.
- **Limite**: i rilevatori sono approssimazioni (famiglie di selettori/path lette nel codice il 2026-11-16, chiamando dove possibile le funzioni dell'app: `mapFlatModifierSelector`, `readDamageDice`, `isWeaponOwnDamageRule`). Il codice dedicato per classe (monk, inventor, ranger…) non è valutato per forma: le sorgenti `classfeature`/`classes`/`conditions`/`battleForms` sono contate a parte. Quando un lotto di fix copre una forma, aggiornare il rilevatore e (se serve) la riga del JSON.
- **Esito e lotti proposti**: [docs/report/copertura-regole.md](../report/copertura-regole.md).

## 3. Voci ancora sospette (stesso profilo, mai segnalate)

Trovate con script di sola lettura nello scratchpad (non nel repo). Sono indizi, non bug confermati.

| Indizio | Esito dello script | Lettura |
|---|---|---|
| Calcolatori di tiro/danno esportati e mai chiamati da altri file (profilo B301: `calculateSpellDC` era corretta e non chiamata da nessuno) | `src/utils`: 18 funzioni `calculate*`/`compute*` senza riferimenti fuori dal proprio file; tra queste `calculateFighterDamageBonus` (`fighterWeaponSpecialization.ts`), `calculateSneakAttack` (`rogueSneakAttack.ts`), `calculateWeaponAttack` e `calculateAttackBonusWithABP` (`pf2e-math.ts`), `calculateAttackBonusWithMAP` (`weaponCalculations.ts`), `calculateTotalDamageWithConditional` (`damageBreakdown.ts`), `calculatePoisonDC` (usata solo nel file) | **Da guardare**: o il calcolo è fatto altrove (secondo percorso) o la funzione corretta non è collegata. Controllo: verificare per ciascuna dove nasce il numero mostrato. Il conteggio grezzo di tutti gli export senza riferimenti (2192 in `src/utils`, molti detector `has<Talento>`) è rumore: non è un controllo utile se non filtrato per nome |
| Campi di stato non citati in `migrateCharacter` | 60 su 74 campi con nome da "stato consumabile"; da includere nella fixture di K8: `ammunitionRemaining`, `spellUses`, `focusPointsSpent`, `dailyScrollsUsed`, `dailyTalismansUsed`, `reactionUsesThisRound`, `durationRemaining`, `charges`/`maxCharges`, `currentFormId`, `activeFighterStance`, `tempHP`, `toughToKillUsed`, `guardianEverReadyUsed` | Euristica sul nome, nessuna prova di perdita |
| ID dei registri scritti a mano non presenti nei dati | 0 orfani su `innateSpellSources*`, `devotionSpellSources`, `classGranted*`, `archetypeAdditionalFeats`, `featSkillGrants` (17 469 `_id` caricati) | Chiuso: il caso B145/B157 non si ripete oggi. Chiavi per **slug** (`devotionSpellSources`) non verificate |
| Letterali JSX senza `t()` | 10 stringhe in 8 file (es. `<DetailModal title="Ranger">` in `RangerModal.tsx:174`, `InvestigatorModal.tsx:276`) | Marginale: il canale non è quello giusto per cercare l'inglese |
| Scelte nel testo senza ChoiceSet | `textchoices` (F1): 485 voci, 19 "alta". Non compaiono nel registro (né come bug né come corretti): Widespread Fascination, Wellspring Mage Dedication, Basic Red Mantis Magic, Listener's Boon, Cascade Bearer's Flexibility, Consult the Spirits, Boundless Reprisals, Spell Tinker, Ultimate Flexibility, Stronger Debilitating Venom | Sono scelte di talento/dominio "solo nel testo" mai segnalate dall'utente né dal QA: o sono già gestite da un sistema generico o sono bug latenti. È il primo lavoro di L6 (whitelist o fix) |
| Inglese residuo nei contenuti di gioco | Dizionario `it.ts` pulito (§K1); copertura nome/descrizione dei contenuti non misurata in questo lavoro (`translationChecker` richiede il loader) | Da misurare in K1 (ratchet) |

Non eseguito (troppo costoso per questo lavoro): rilancio di `audit:effects` completo; browser; scansione del DOM.

## 4. Lotti proposti (2-3 punti per area di file, nessun fix)

Ogni lotto va a una sessione `pf2e-implementer` (sonnet, effort high), con `npm run check:delegato` e il brief di `docs/DELEGA.md`. Le aree non si sovrappongono, quindi i lotti L1-L8 possono girare uno dopo l'altro senza conflitti (L6 e L7 toccano file diversi di `scripts/qa`).

**L1 — Promozione degli schemi (K5)** · area: `scripts/audit-class.mjs`, `scripts/audit-class-lib.mjs`, `docs/audit/INDEX.md`, `docs/audit/RIEPILOGO-APERTI.md`
1. Sezione "schemi ricorrenti" in `--index` (frase normalizzata, ≥ 3 file). *Prova*: sull'attuale `docs/audit` l'indice elenca uno schema con ≥ 20 occorrenze per "scelta del talento … non offerta".
2. Regola di promozione: P/D di un talento con nota "scelta/non offerta/predicato non letto" diventa M. *Prova*: la riga Counterclockwork Focus (L) esce come M; Weapon Infusion nel report di kineticist dell'epoca sarebbe uscita M.
3. In `RIEPILOGO-APERTI.md`, sezione "M/H aperti da più di un ciclo" generata. *Prova*: contiene Holy Bloom, Claim Cardinal Domains e gli aperti della Classe `testo-non-regole` del registro.

**L2 — Lingua, controlli statici (K1b)** · area: `src/i18n/*.test.ts`, `src/data/i18n/*.test.ts`, `docs/GLOSSARIO-IT.md`
1. Test dei termini vietati (elenco in un file dati con motivo per voce) su `it.ts` e `*.it.json`. *Prova*: iniettando "Negromante" in `it.ts` il test diventa rosso; con il testo attuale è verde (B102 era già stato corretto).
2. Test dei nomi italiani duplicati per `_id` diversi nella stessa categoria, con whitelist. *Prova*: segnala Longsword/Greatsword "Spadone" (B007) finché non è corretto o in whitelist.
3. Test di caratteri sospetti (`?` dentro una parola, apostrofo al posto dell'accento) con whitelist di "po'". *Prova*: l'euristica oggi ritorna ~100 righe nei `*.it.json`, da raffinare nel lotto fino a zero falsi positivi noti.

**L3 — Lingua, scansione del DOM (K1a)** · area: `scripts/qa/lingua.mjs`, `docs/QA-PLAYBOOK.md`
1. Script che apre le schermate di `scatti.mjs` più i modali di classe (Evocatore, Necromante, Cineticista, Strega) in IT e raccoglie testo visibile e attributi. *Prova*: su un PG seminato produce un file JSON con ≥ 300 stringhe per schermata.
2. Regole: parole funzionali inglesi, sigle, pattern grezzi; whitelist per nomi propri. *Prova*: reintroducendo "HP:" in `DefensePanel.tsx` (in un branch di prova, non committato) lo script lo segnala con schermata e selettore.
3. Report con ratchet su un file `docs/audit/lingua-baseline.json`. *Prova*: esecuzione ripetuta due volte → stesso output.

**L4 — Condizioni (K2)** · area: `src/utils/conditionRules.spec.test.ts` (nuovo), `src/audit/loader.fidelity.audit.test.ts` (nuovo)
1. Test a tabella: Morente/Ferito/Condannato/Privo di sensi/Prono. *Prova*: una `it` per B010, B021, B023, B030, B031, B038; ogni riga cita la regola; verde sull'attuale `main` (i bug sono già corretti). Se una riga non lo è, è un bug nuovo.
2. Audit di fedeltà del loader: per ogni condizione conta le regole con `predicate`/`selector` ignorati. *Prova*: output JSON con il conteggio per condizione e il ratchet; ripristinando il vecchio comportamento di `pf2e-loader.ts:1000` (in prova) il conteggio sale.

**L5 — Formule e tabelle a mano (K4)** · area: `src/utils/pf2e-math*.test.ts`, `src/audit/formulas.audit.test.ts` (nuovo), `src/data/gameRuleValidator*.ts` (solo test)
1. Property test del cumulo dei bonus. *Prova*: ogni combinazione di bonus di stato/circostanza/oggetto, positivi e negativi, dà il risultato della regola; il vecchio errore B054 (+2 invece di +1) è un caso fisso.
2. Corpus di formule dai dati: nessun NaN/undefined/negativo inatteso, danno non decrescente al crescere del rango. *Prova*: il caso `(-4+5)d6` (B011) è nel corpus e valuta a 1d6.
3. Promozione di `gameRuleValidator` a test con ratchet. *Prova*: test rosso se si scollega `devValidation.ts`.

**L6 — Prerequisiti e scelte nel testo (K6)** · area: `src/audit/prerequisites.audit.test.ts` (nuovo), `src/audit/textchoices.audit.test.ts`, `src/audit/suboptions.audit.test.ts`, `docs/audit/overrides/textchoices.json`
1. Reinstaurare l'audit dei prerequisiti come test con ratchet. *Prova*: il numero di stringhe non riconosciute è scritto in un file e il test diventa rosso se sale; casi fissi: "trained in light armor and simple weapons", "expert in any Lore skill", "sawtooth sabres".
2. Whitelist motivata per le 19 voci "alta" di `textchoices` e test rosso su una nuova. *Prova*: con la whitelist piena il test è verde; aggiungendo un talento di prova con "you gain one … feat" senza ChoiceSet diventa rosso.

**L7 — Layout (K7)** · area: `scripts/qa/scatti.mjs`, `scripts/qa/layout.mjs` (nuovo), `docs/QA-PLAYBOOK.md`
1. Controlli assoluti (taglio, sovrapposizione, bersagli, testo piccolo, contrasto) per schermata e viewport. *Prova*: iniettando `QA_CSS_EXTRA=".impulse-btn{width:85px}"` lo script segnala il taglio del bottone come in B027.
2. Aggiungere 1024, 1280, 360, 768 ai viewport e le schermate dei modali di classe. *Prova*: 15+ schermate × 6 viewport senza errori di script.
3. Report con ratchet e whitelist. *Prova*: due esecuzioni consecutive → stessi risultati.

**L8 — Build e tooling (K3)** · area: `scripts/smoke-build.mjs` (nuovo), `package.json` (solo uno script), `src/utils/moduleInitOrder.test.ts`
1. Smoke del build: `vite build` + `vite preview` + Playwright, errori di console = 0. *Prova*: reintroducendo l'import ciclico di `REPEAT_MARKER` (in un branch di prova) lo smoke fallisce con schermata bianca.
2. Cicli di import con baseline (`madge --circular`). *Prova*: baseline = zero cicli noti; il ciclo di B176 sarebbe rosso.
3. Console warning "same key" su `/characters`, `/browse` e una scheda. *Prova*: B173 (chiave duplicata in `HeritageBrowser`) sarebbe rosso.

**L9 — Stato e ricaricamento (K8)** · area: `src/utils/stateRoundTrip.test.ts` (nuovo), `src/utils/__fixtures__/` (nuove fixture), `src/audit/sweep.audit.test.ts` (estensione)
1. Fixture "stato massimo" per un Campione, un Mago, un Guerriero con scudo. *Prova*: contiene tutti i campi dell'elenco §3.
2. Test del round trip con ricalcolo e con scesa/risalita di livello. *Prova*: con il vecchio `updateFocusPool` (B001/B002) il test è rosso; con quello attuale è verde.
3. Elenco "azzerato per regola". *Prova*: nessun campo di stato fuori dall'elenco quando il test passa.

**L10 (successivi, dopo L1-L9) — Matrici K10/K9, seconda lettura K11, livello K12**: da descrivere con una nuova analisi di fattibilità; richiedono rifattorizzazione per esporre funzioni pure dei percorsi di calcolo. Non vanno nello stesso ciclo.

**Ordine suggerito**: L1, L2, L4, L8 (indipendenti e veloci), poi L3, L5, L6, L7, L9. Ognuno si chiude con QA ridotta solo dove tocca il browser (L3, L7, L8).

## 5. Limiti e cosa non è verificato

- **Registro.** I 258 `fuori` sono confermati per gruppo di Classe, non uno per uno; 22 cambiati con evidenza scritta in §1.2. Restano i 5 dubbi di §1.2 e le stime di Classe delle righe non rilette.
- **Fonti.** Dei 109 file di `docs/report-fix/` ho letto i `KO` e le anomalie di sette report QA (`qa-desktop`, `qa-mobile`, `qa-seguiti`, `qa-seguiti-2`, `qa-seguiti3`, `qa-seguiti3-ricontrollo`, `qa-buff-seguiti-2-B`) e le righe "Anomalie" degli altri `qa-*`; ho trovato 3 bug mancanti (B306-B308). I report dei lotti di fix (`lotto-*`, `fix-*`, `seguiti*`, `buff-*`) non sono stati riletti uno a uno: se hanno difetti non finiti nell'archivio, non sono nel registro.
- **Stime di resa.** Contano ID per ID i bug che il controllo avrebbe preso a occhio, non misurati sul codice; K10/K9 dipendono dalla fattibilità di funzioni pure testabili. La somma delle rese (≈ 190-200) supera i bug reali per sovrapposizioni.
- **Strumenti.** Gli script (corrispondenza tra bug e report di audit, export mai usati, stato, orfani, inglese) sono nello scratchpad della sessione, non nel repo; euristici (nomi, parole funzionali). Non ho rilanciato `audit:effects` né aperto il browser.
- **Non toccati**: `src/`, `scripts/`, `AGENTS.md`, `docs/HANDOFF*.md`. Modificati: `docs/BUG-REGISTRO.md` (Audit/Classe di 22 bug, 3 nuove classi, B306-B308, conteggi) e questo file (nuovo).

