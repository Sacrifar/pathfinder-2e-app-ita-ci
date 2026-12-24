# Revisione PR #790: QA fisso (ricette e fixture)

Punta `b7b56282a` (ramo `claude/qa-fisso`), diff contro il merge-base con `origin/lavoro/migliorie-6` (`50f8cb198`). File: `docs/QA-FISSO.md` (nuovo), `docs/QA-PLAYBOOK.md` (+2 righe), `scripts/qa/fixtures/README.md` (+3 righe), `scripts/qa/fixtures/qf/QF-guerriero-L5.json` (nuovo). Sola lettura, nessun commit.

## Esito

**Da correggere prima del merge una riga: QF-40.** Rilievi: 1 medio (QF-40, atteso sbagliato: darebbe un KO finto a ogni giro), 7 bassi (attesi vaghi o non verificabili), 3 cosmetici. Le altre righe sono ricette vere: stato di partenza (fixture o «da zero»), passi dalla UI, atteso, larghezza e lingua. I numeri campionati tornano con le regole e con il ricalcolo dell'app. La fixture G5 è valida. Il blocco C non chiede né scrive credenziali.

## Forma delle righe

Tutte le 40 righe hanno vista (1440/375), lingua, stato, passi e atteso. Blocchi: A = 01-18 (18), B = 19-34 (16), C = 35-40 (6), come dichiarato. Le righe con un atteso vago sono sotto «Rilievi».

## Attesi campionati (17 righe, comprese quelle non provate dal delegato)

| Riga | Come ho verificato | Esito |
|---|---|---|
| QF-01 | Calcolo a mano: Umano, Guerriero (background: For/Cos + libero), Guerriero (classe) For; 4 liberi Des/Cos/Int/Car. For 16, Des 12, Cos 16, Int 12, Sag 10, Car 12; PF 8+10+3 = 21; CA 10+1+3 = 14; Tempra 5+3 = +8, Riflessi 5+1 = +6, Volontà 3+0 = +3; Percezione esperto +5; Atletica +6, Intimidire (dal background) +4; Pugno esperto +8 | torna |
| QF-02 | Le stesse scelte in EN: `home.createCharacter` «Create Character», background `Warrior`, linguetta `mobileSheet.tab.build` «Build» | torna |
| QF-03 | Linguette `Creazione` / `Difesa` esistono (`mobileSheet.tab.build/defense`) | torna |
| QF-05 | «Sudden Charge» = «Carica Improvvisa» (feats.it.json); cambiare scelta sostituisce la voce (invariante del builder) | torna, ma vedi B5 |
| QF-06 | Calcolo: aumenti del 5° For/Des/Cos/Sag. PF 8+(10+4)×5 = 78; CA senza armatura 10+2+7 = 19; Tempra 9+4 = 13, Riflessi 9+2 = 11, Volontà (esperto dal 3°) 9+1 = 10; Percezione 9+1 = 10; Atletica 7+4 = 11, Intimidire 7+1 = 8 | torna |
| QF-07 | Calcolo: 2° livello senza armatura. PF 21+13 = 34; CA 10+1+4 = 15; Tempra 6+3 = 9, Riflessi 6+1 = 7, Volontà 4 | torna |
| QF-08 | Invariante del builder (talenti e aumenti restano in `feats[]` / nei boost per livello) | torna |
| QF-09 | **Ricalcolo vero** (`prepareStoredCharacter` + `recalculateCharacter` a livello 4, test temporaneo nello scratchpad): PF 60/60, CA 21, Tempra 11, Riflessi 9, Volontà 8 | torna |
| G5 a riposo | Stesso ricalcolo a livello 5: PF 78/78, CA 22, Tempra 13, Riflessi 11, Volontà 10, For 18 / Des 14 / Cos 18 / Int 12 / Sag 12 / Car 12; Spada Lunga 1d8+4 tagliente; Pugno 1d4+4 contundente. Attacco: esperto 9 + For 4 = +13 (MAP −5), Pugno agile +13/+9/+5 | torna, vedi B1 |
| QF-13 | `Warfare` → `Guerra` (translations.ts) e `knownLore.ts` → «Conoscenza (Guerra)»; «Longsword»/«Spada Lunga», «Athletics»/«Atletica» | torna |
| QF-20 | `multipliedBreakdown`: «(1d8+4) ×2 = totale»; tipo `slashing` | torna |
| QF-22 | La testata (`SurvivalHeader`) tira i tiri salvezza (`buildSaveRoll`) | torna (titolo non visto nel browser) |
| QF-23 / QF-24 / QF-17 | Fixture CH: chierico enclaustrato 9, Sag 12, incantatore esperto dal 7° → CD 10+13+1 = 24, attacco +14. Distorsione del Vuoto è nei conosciuti: trucchetto di rango 5 → 2d4+4d4 = 6d4. Rango 1: max 3, usati 1 → 2/3; Benedire preparato e non speso → 1/3. `mobileSheet.restoreSlots` «Restore All Spell Slots» | torna |
| QF-25 | Spaventato è penalità di status a CA, tiri salvezza e attacchi, non ai danni. Con 1: 21/12/10/9 e +12/+7/+2. Con 2: 20/11/9/8 e +11/+6/+1. `actions.removeEffect` «Rimuovi effetto» | torna |
| QF-26 / QF-27 | Scudo d'Acciaio: +2 CA, Durezza 5, PF 20. `defense.shieldRaised` «Scudo alzato (+{bonus} CA)» / «Shield Raised (+{bonus} AC)» | torna |
| QF-28 / QF-30 | 78−12 = 66; riposo lungo Remaster: Cos×livello = 20, limitato al massimo → 78. `RestModal` mostra «Punti ferita: 66 → 78» | torna |
| QF-29 | I PF temporanei assorbono 5, gli altri 3 vanno ai PF → 75/78, temp 0 | torna |
| QF-31 / QF-32 | `pathfinder-monster-core/goblin-warrior.json`: livello −1, CA 16, PF 6, +5/+7/+3, Dogslicer +7 1d6 tagliente. «Guerriero Goblin» (creatures-summon.json), «Taglia-Cani» (equipment.it.json) | torna |
| QF-33 | `gmCheat.ui.title` «Promemoria del GM», voci «Penalità per attacchi multipli» e «Morte e Morente» presenti | torna |
| QF-12 | `prepareImportedCharacter` dà sempre un id nuovo, quindi due «QF Guerriero» | torna |
| QF-38 | `playerConditions` sul PG sono solo mostrate nei tracker (`SessionPanel`, `SheetInitiativePanel`), non toccano la scheda | torna |
| QF-35 / QF-36 | `gm.connectedAs` «Connected as», `gm.archive.copy` «Copia nel mio bestiario», `gm.addCreature.search` «Cerca nel Bestiario» | torna, ma vedi B6 |
| **QF-40** | `closeSession` scrive solo `closed: true`; il giocatore **resta** in sessione e vede «Il GM ha chiuso la sessione. Puoi uscire; …» (`gm.sessionClosedNotice`) | **non torna**: vedi M1 |

## Fixture `qf/QF-guerriero-L5.json`

- **Valida.** Senza dati personali: nessun email, uid o proprietario. `id` è `qf-guerriero-l5`. La forma è quella di «Esporta come JSON» (oggetto singolo).
- Il ricalcolo dà gli stessi numeri del documento (tabella sopra) e regge anche il «−» a livello 4.
- Equipaggiamento: Longsword, Chain Mail, Steel Shield, 15 mo. Talenti: Occhiata Intimidatoria (background) e Bloccare con lo Scudo (classe).
- Sta in `qf/` per non entrare nella foto di `strikeDamageCaratterizzazione.test.ts`: confermato, quella legge solo la radice (`readdirSync(FIXTURES)` non ricorsivo) e resta verde.
- **Ma `qaFixtures.test.ts` non la controlla**: verifica solo le specifiche `Q*` di `__fixtures__/qaFixtures*.ts`. Vedi B7.

## Blocco C e credenziali

Corretto. «Cosa fa l'utente: solo il login … Il QA non chiede e non scrive credenziali.» Senza login tutto il blocco è `NP`. Nessuna riga richiede password, token o un terzo account. «Accedi con Google» esiste (`gm.sessionLogin`, `auth.loginGoogle`).

## Rilievi

### Medie

- **M1. QF-40, atteso sbagliato.** «dopo la chiusura il giocatore non è più in sessione»: falso. «Chiudi sessione» segna solo il tavolo chiuso. Il giocatore resta collegato e vede «Il GM ha chiuso la sessione. Puoi uscire; se il GM la riapre torni a vederla in corso.» (EN «The GM closed the session. You can leave; …»). Un suo tiro resta sul dispositivo (`gm.sessionClosedRollNotSent`). La riga darebbe un KO finto a ogni giro e bloccherebbe la soglia «due giri puliti». Atteso proposto: «il giocatore vede “The GM closed the session. You can leave…” senza ricaricare; un suo tiro dice che resta sul dispositivo; la scheda resta intatta».

### Basse

- **B1. Maestria nelle armi del guerriero non citata** (QF-06, 10, 19, 39 e i numeri di G5). Al 5° il guerriero sceglie un gruppo di armi e diventa maestro (`fighterWeaponGroup`). G5 non l'ha scelto, per questo la Spada Lunga fa +13. Se chi fa il QA lo sceglie (Spade) diventa +15 e le righe diventano KO finti. Aggiungere in «Fixture» e in QF-06: «non scegliere il gruppo della Maestria nelle armi (al 5°)».
- **B2. QF-15 / QF-17: numero di pagine (3 e 4) preso da ciò che l'app mostra oggi**, non dalle regole o dai dati, contro la regola scritta in testa al documento. O si scrive da dove viene (struttura fissa della stampa: 3 pagine senza incantesimi, 4 con), o si toglie e resta «nessuna pagina vuota».
- **B3. QF-18: «nessun testo tagliato in silenzio o fuori pagina» è vago.** Dire dove guardare (riquadri Armi e Sapienze di MR, ultima riga visibile seguita da «+N altri»).
- **B4. QF-14: «Compra (1 mo)» non è un'etichetta dell'app.** Il pulsante è «Compra» (`actions.buy`); il prezzo sta accanto. Scrivere «Compra» (prezzo 1 mo).
- **B5. QF-05: «cambialo con un altro di 1°» non nomina il secondo talento**, quindi l'atteso «resta solo il secondo» non si confronta con un nome fisso. Nominarlo (per esempio «Power Attack»).
- **B6. QF-36: «(annota nel report il nome che vede il giocatore)» non è un atteso.** Va deciso quale nome deve vedere il giocatore (quello del GM, o «Creatura» se è nascosta) e scriverlo. Altrimenti la riga non può fallire su quel punto.
- **B7. Nessuna guardia automatica su G5.** Il documento dice che il bonus dell'armatura «sta salvato nel file e non si ricalcola»: se cambia il formato, i numeri di 20 righe si spostano in silenzio fino al giro dopo. Proposta: una specifica in `__fixtures__/qaFixtures*.ts` (o un test piccolo) che carichi `qf/QF-guerriero-L5.json` e controlli i numeri di «Numeri di G5 a riposo».

### Cosmetiche

- **C1.** G5 ha `heritageId: ""` (umano senza eredità) e molte scelte vuote: talenti di classe del 1°, 2° e 4°, talenti di abilità e generali, incrementi di abilità del 3° e 5°, 4 abilità addestrate libere. Non sposta i numeri controllati, ma la scheda mostra «scelte da fare». Dirlo nella riga di G5, così non diventa un rilievo a ogni giro.
- **C2.** QF-37: «Dopo il primo / dopo il secondo» vuol dire i due «Turno successivo» dati dopo che tocca a QF Guerriero. Scriverlo, perché si legge anche come il primo clic in assoluto.
- **C3.** In fondo al documento la regola «un giro con righe NP non conta» è segnata «Proposta, da confermare»: la decisione resta aperta e va presa prima del primo giro.

## Comandi eseguiti

Nel worktree che ha il ramo (`png-unici-8505d8`, HEAD `b7b56282a`, pulito a parte due report non tracciati di altri).

| Comando | Risultato |
|---|---|
| `npx vitest run --poolOptions.forks.maxForks=2 src/utils/qaFixtures.test.ts src/utils/strikeDamageCaratterizzazione.test.ts` | 2 file verdi, 3483 test passati, 32 saltati (la foto del danno è invariata con G5 in `qf/`) |
| test temporaneo nello scratchpad (non nel repo): carica G5, ricalcolo a livello 5 e 4, CA, tiri salvezza, Colpi | numeri come nel documento |

Nota: il primo lancio del test temporaneo ha preso per errore tutta la suite principale (configurazione unita con l'`include` della base). L'ho fermato dopo circa 10 minuti, senza processi rimasti. Il secondo lancio, filtrato sul solo file, è durato pochi secondi.

Non eseguiti: browser (nessuna riga provata a schermo), `tsc`, lint, guardie.
