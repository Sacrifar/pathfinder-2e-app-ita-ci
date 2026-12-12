# Lotto 2A «finestra dei dadi, tiri» (N22, N23)

## Esito

Fatto. Branch `claude/fix-2a-dadi-tiri` (base `origin/lavoro/migliorie-6`, 8cc4317f0). Commit: `eb5f20906` (N22), `2c581c845` (N23 + elenchi noti + OBS), poi mappa e report.

**Regola.** Player Core p. 402, «Multiple Attack Penalty»: la penalità vale per ogni prova col tratto attacco, «including Strikes, spell attack rolls, certain skill actions like Shove». Stessa pagina e successiva: gli attacchi con incantesimo sono tiri per colpire («three main types: melee attack rolls, ranged attack rolls, and spell attack rolls»). Per gli impulsi: Rage of Elements p. 15 (citazione presa dal report di K10, non riletta). Nessun incantesimo nei dati ha il tratto agile, quindi −5 / −10 fissi.

## File e comportamento

- `utils/situationalEffects.ts`: la spunta di un buff condizionale con selettore `attack` e senza `weaponTraits` ha `everyAttackRoll`; `modifierAppliesToRoll` la dà anche a `spell-attack` e `impulse-attack`. Offerta e tiro passano di lì (anche se armata dal pannello). `selectorMatches` non cambia: le altre spunte `attack` (moduli dei Colpi, regole Foundry) restano sui Colpi. È un campo e non due selettori in più, così la riga del pannello situazionale non cambia testo.
- `components/desktop/impulses/buildImpulseRollData.ts`: Esplosione e impulsi d'attacco offrono anche queste spunte (prima solo fortuna/sfortuna) e passano `existingAttackBonuses`.
- `utils/impulseRollModifiers.ts` (`getImpulseAttackExistingBonuses`) e `types/dice.ts`: senza, stato +1 sempre attivo più spunta di stato +1 avrebbe dato +2.
- `components/common/GlobalDiceDisplay.rollPlans.ts` (nuovo): una funzione per tiro (attacco d'impulso, attacco, danno e cura degli incantesimi), usata dal titolo (senza spendere le spunte) e dal tiro.
- `components/common/GlobalDiceDisplay.tsx`: titoli e testo del pulsante d'attacco con le spunte; tre pulsanti d'attacco per gli incantesimi (`Attacco con incantesimo (+N)`, `Attacco -5`, `Attacco -10`; etichetta del tiro con `(2)` / `(3)`). I tasti −5 / −10 non sono attacchi in più ma la penalità per attacchi multipli: il tooltip lo scrive per intero, col numero del tiro («Attacco incantesimo (1d20+7): penalità per attacchi multipli -5 (secondo attacco del turno)»; richiesta del coordinatore). Due stringhe nuove in EN e IT, `spell.mapSecondAttack` e `spell.mapThirdAttack`, col termine del glossario; il testo dei tasti usa `weapons.attack`. Una spunta `spell-attack` armata vale anche con la penalità. I tooltip di armi e impulsi («MAP −5») non sono toccati.
- Cambio visibile in più: i titoli di critico e triplo degli incantesimi sono ora come quelli di armi e impulsi, `(2d6+4 fuoco)×2 + 1d10`, e non più `2× 2d6 fuoco` (il vecchio formato non poteva scrivere fuori dal moltiplicatore gli extra del critico). Il bonus piatto di un altro tipo è scritto a parte, `+ 3 spirituale`. L'attacco d'impulso negativo si legge `1d20-1` e non `1d20+-1`.
- `docs/MAPPA-APP.md` §2.7: due voci nuove nelle trappole.

Dopo la revisione della #371 (1 bassa: al telefono il tooltip non si vede): i due tasti stanno in un blocco con l'etichetta visibile «Penalità per attacchi multipli» / «Multiple attack penalty» (`spell.mapGroupLabel`) e hanno `aria-label` uguale al tooltip. Solo incantesimi: armi e impulsi restano un seguito.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `components.css`, subito dopo `.weapon-actions-grid`, il file della griglia che le contiene (finestra dei dadi globale, desktop e telefono). Niente `!important`.
- Elementi toccati: `.spell-map-group`, `.spell-map-label` (nuovi) e `.weapon-actions-grid:has(> .spell-map-group)` (finestra dei dadi di un incantesimo con tiro per colpire). Il blocco occupa 2 colonne: sul computer 2 di 5 o 6, a 375 px tutta la riga.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .spell-map-group | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| .spell-map-label | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| .weapon-actions-grid (incantesimo) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Chiavi: prima → dopo

| chiave | prima (normale / completa) | dopo |
|---|---|---|
| K10-01 (celle) | 3 / 4 | tolta |
| K10-02 (celle) | 1 / 2 | tolta |
| K10 `KNOWN_CASES` | 4 / 6 | 0 / 0 |
| K9-06 | 12 / 30 | tolta |
| K9-07 | 1 / 1 | tolta |
| K9-08 | 17 / 17 | tolta |

Altre modifiche sotto `src/audit`:
- `k10Matrix.ts`: da `UNPROVEN` tolte `mago|spuntaCircostanza`, `stregone|spuntaCircostanza`, `cineta|spuntaCircostanza` (ora la spunta cambia un tiro di quel soggetto). Resta il chierico, che non ha tiri per colpire.
- `k9Parity.known.ts`: tolti anche i riconoscitori `rolledAttackAbove` / `rolledDamageAbove`.
- `k9ParityLib.audit.test.ts`: tolte le tre righe che provavano quei riconoscitori.
- `k9Spells` e `k9Impulses`: le tre coppie passano da `discrimina` a `guardia`.
- `obsidianEsporta.audit.test.ts`: la prova del legame bug ↔ difetto usa K9-05 / B032 (K10-01 non esiste più). **Chi chiude K9-05 (N25) deve cambiarla: non restano altri legami in `DEFECT_BUGS`.**
- `scripts/obsidian/collegamenti.mjs`: tolto il legame B051 → K10-01. `fonti.mjs` non toccato (le zone di K10-01/02 restano, senza difetti).

Fotografie riscritte: nessuna.

## Comandi eseguiti (con risultato)

- test mirati N22: 6 rossi prima, poi 10 file / 263 verdi.
- test mirati N23: 11 rossi su 12 prima; `components/common`, `desktop/spells`, `desktop/impulses`: 1 rosso (`spellTitle.test.ts`, strutturale, riscritto), poi finestra dei dadi 20 file / 150 verdi.
- audit K10 + K9 incantesimi/impulsi/lib + Obsidian, `AUDIT_FULL=1`: 5 file / 91 verdi; normale (K10, K9 incantesimi e impulsi): 3 file / 20 verdi.
- `npm run obsidian:esporta -- --vault <cartella temporanea>`: 534 file, avvisi 0 (mai sul vault vero).
- altri test dell'area (spunte, fortuna, lottoH3, localizzazione del danno, persistente): 12 file / 377 verdi.
- dopo i tooltip: finestra dei dadi 151 verdi.
- Dopo la revisione della #371: le 2 prove dell'etichetta viste rosse (`titoliTiri` › «(en/it) etichetta visibile sopra i due tasti…»), poi test della finestra, eslint e `check:delegato` verdi. `test:guardie` e `audit:effects` **non** rilanciati dopo questa modifica (compreso `testoIt`: l'etichetta è un testo nuovo in italiano e i due tasti hanno ora un `aria-label`).
- **test:guardie: verde** (3708 verdi e 11 saltati, più 159 e 2; circa 4 minuti), rilanciato dopo l'ultima modifica.
- `npm run audit:effects` (PC libero): 61 file, 685 verdi, 5 saltati; nessuna riga nuova in `testoIt`.
- `check:delegato --base origin/lavoro/migliorie-6` senza `--audit`: **VERDE** (area, residui, parità EN/IT, `tsc -b` 0 errori, eslint 0 problemi su 18 file, fixture QA, test dei file cambiati). Due avvisi di stile per `style={{` sui due tasti d'attacco: è lo stesso involucro dell'icona usato dagli altri tasti della finestra.
- `situationalNoChange`: 1 verde.
- Il giro `AUDIT_FULL=1` di K10 e K9 è precedente al commit dei tooltip; gli audit leggono il titolo del primo tasto e la formula tirata, che quel commit non cambia, e `audit:effects` in modo normale è stato rilanciato dopo.

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. EN e IT: sì, due stringhe nuove in entrambe; provati il critico, i tre pulsanti e i tooltip in italiano.
3. Nomi inglesi in italiano: sì, nessuno aggiunto (nei tooltip nuovi niente «MAP»).
4. Slug e `_id`: n.a. (nessun rilevatore di talenti).
5. Livello: n.a. (nessuna soglia di livello).
6. Righe inerti nel pannello: sì, nessuna riga nuova; il testo della riga del buff non cambia.
7. Dati calcolati salvati: no, `everyAttackRoll` sta solo sulla spunta in memoria.
8. Desktop e mobile: la finestra dei dadi è una sola; da guardare nel browser.
9. Doppia applicazione: provata (stato +1 permanente più spunta di stato +1, incantesimo e impulso; l'Inno è offerto solo senza bonus di stato nel numero).
10. Report = codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: nessuna. Le regole Foundry `attack` / `attack-roll` e le voci di `featSupplementRules` / `allyBuffCatalog` con selettore `attack` non sono state estese.
14. Test dell'area: vedi comandi.
15. Strade dello stesso dato: finestra (offerta, tiro, titolo, testo del pulsante, etichetta), pannello situazionale (armare), carta del Colpo (invariata).
16. Collisioni: sulla carta di un'arma la spunta del buff ha l'id dell'arma (`weapon:<chiave>|buff:…`), quindi quella casella vale solo per quell'arma. Nelle finestre di incantesimi e impulsi e nel pannello l'id è senza arma: armata lì vale per il primo tiro per colpire che la usa, anche un Colpo senza la sua spunta (come già prima dal pannello sui Colpi). Una sola volta per tiro: la versione dell'arma copre quella generica (`getArmedForScope`).

## Test visti rossi prima del fix

- `GlobalDiceDisplay.buffAttacchi.dom.test.tsx`: tutti e 6.
- `GlobalDiceDisplay.titoliTiri.dom.test.tsx`: 11 su 12 al primo giro. Non rosso: «un incantesimo a tiro salvezza non ha pulsanti d'attacco» (guardia). Le 3 prove dei tooltip (richiesta successiva) viste rosse prima delle stringhe.
- `GlobalDiceDisplay.spellTitle.test.ts`: la prova strutturale è stata riscritta sulla stessa regola (i titoli passano dall'helper che toglie «senza tipo» nelle cure), con in più Soothe e il critico in italiano.

Altri lettori controllati: `listOptionalRollModifiers` (pannello situazionale, carta e finestra dei Colpi, CA, iniziativa, `armedTickSync`), `modifierAppliesToRoll` (`applyArmedModifiers`, `sumArmedModifiers`, `filterOptionalModifiers`). Chi apre la finestra: `openDiceBoxWithSpell` solo da `SpellsPanel` (`buildSpellRollData`); `openDiceBoxWithImpulse` solo da `ImpulsePanel` (Esplosione e impulso, che passano `existingAttackBonuses`; il tiro a parte è `impulseType: 'damage'`, senza tasti d'attacco). I tiri `spell-attack` / `impulse-attack` passano solo da `rollPlans`.

## Da ricontrollare nel browser

- **A 375 px**: finestra dei dadi di un incantesimo con tiro per colpire: l'etichetta «Penalità per attacchi multipli» si vede sopra i tasti −5 e −10, sta su una riga o va a capo senza tagli, i due tasti sono affiancati e alti almeno 44 px, e non restano buchi strani nella griglia a 2 colonne. A 1440 px: il blocco sta nella riga dei tasti, con gli altri allineati in basso.
- Scheda con un incantesimo con tiro per colpire (Incantesimi → clic sulla riga), a 1440 e 375 px: tre pulsanti d'attacco, più danno, critico e triplo; controllare che la griglia non si rompa.
- Buff personalizzato «+2 di circostanza ai tiri per colpire» con una condizione: la spunta compare nella finestra di un incantesimo con tiro per colpire e dell'Esplosione Elementale; armata, titolo e tiro dicono lo stesso numero.
- Stessa finestra: passare il mouse sui titoli di danno, critico e cura con Potenza Stregonesca spuntata.

## Non verificato

- Browser: niente (il brief non lo chiede).
- Le spunte `attack` che vengono da regole Foundry o dai cataloghi (non buff del giocatore) non arrivano a incantesimi e impulsi: non le ho lette una per una (stessa riserva del report di K10).
- La penalità ridotta da una spunta (`mapPenalty`, preda del ranger) non è applicata agli attacchi con incantesimo: oggi quelle spunte sono offerte solo ai Colpi.

## Decisioni richieste

Nessuna. Da sapere: il formato nuovo dei titoli di critico e triplo degli incantesimi (sopra); i tooltip di armi e impulsi scrivono ancora «MAP −5» (fuori dal lotto: si possono allineare a quelli degli incantesimi in un lotto di testo).

## Advisor

2 consultazioni. (1) Prima di scrivere: fix alla sorgente della spunta e non in `selectorMatches`, `existing` sugli impulsi, una funzione per tiro per titoli e gestori, formato del critico, elenco dei file al coordinatore. (2) A lavoro in commit: controllare chi apre la finestra, corretti i numeri «prima» di K10 e la voce 16 della checklist, aggiunte queste sezioni.
## Candidato hook

- `cd src/utils; sed …` in una chiamata Bash ha spostato la cartella di lavoro per le chiamate dopo (3 comandi falliti) → già lezione e avviso W6: l'hook potrebbe bloccare invece di avvisare.

## Candidato strumento

- `audit-k10-matrice.md` e `situationalEffects.ts` lasciavano aperto quali altre fonti del selettore `attack` valgano per tutti i tiri per colpire: un audit che elenca ogni spunta `attack` con la sua fonte e la frase della description le chiuderebbe in un colpo solo.
