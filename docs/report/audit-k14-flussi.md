# Audit K14: flussi interi automatici in un comando

## Esito
Fatto. Branch `claude/audit-k14-flussi`, base `lavoro/migliorie-6`. È nato da `claude/audit-p4-layout` (aec523e5f, #344); #344 è entrato nella base con l'integrazione #345, e la base aggiornata (81f34dd9b) è unita nel branch senza conflitti. Gli 8 percorsi del brief ci sono tutti; i giri completi qui sotto sono successivi alla fusione.

`npm run qa:flussi` apre l'app (build di produzione, sessione finta, niente login e niente cloud), percorre 8 flussi a più passi con le attese scritte e confronta con l'elenco noto `docs/audit/flussi-noti.json`. Il codice dell'app non è cambiato.

## Percorsi
| Percorso | Larghezze | Attese | Cosa fa | Da dove vengono le attese |
|---|---|---|---|---|
| `livelli` | 1440 | 29 | crea un PG, sale al 5° scegliendo i talenti, scende al 1° e risale | invariante del builder (AGENTS.md), B694, B704 |
| `json` | 1440, 375 | 22 | esporta, reimporta da «Importa da file» e da «Importa da JSON», confronta la scheda | B680, B704 |
| `inventario` | 1440, 375 | 35 | «Compra» su oggetti già posseduti (armi e scudi), «Riponi», «Scambia», «Equipaggia», monete e PF dello scudo. **Correzione:** qui c'era scritto «armi, armature, scudi», ma questo percorso non ha passi sulle armature (le prova `inventario-stati`, aggiunto con `audit-k14-estensione.md`) | B731, B732 |
| `rune` | 1440, 375 | 25 | scendere costa 0, salire la differenza; nomi in Difesa, zaino, stampa | regola delle rune |
| `riposo` | 1440, 375 | 13 | slot, Punti Focalizzazione, usi giornalieri, PF | B704 |
| `mutaforma` | 1440 | 40 | tipo scelto, forma accesa da spunta e da finestra, Dedizione tolta e rimessa | rilievi E1 (#333) |
| `gm` | 1440 | 38 | due creature dal bestiario, iniziativa a mano, giro di turni, Spaventato a fine turno e «Turno precedente», condizioni a un giocatore, PF, ricarica, rimozione | B473, B475 (registro dei bug), `fix-ux-gm.md` (UX-04 e B3), `SessionPanel.turnEnd` |
| `colpo` | 1440, 375 | 29 | Colpo con le spunte da giocatore in sessione: titolo, formula, spunte consumate, registro, cambio di scheda senza ricaricare | qa-e1-7 §4, fix-qa-e1-7 |

In totale 13 percorsi per larghezza e **355 attese**; elenco noto: **1 voce** (1 caso).

## Durata e ripetibilità
- Giro completo: **602 s** il primo (con `--aggiorna`) e **598 s** il secondo, circa 10 minuti, di cui 21 s di build. Un percorso dura da 30 a 63 s per larghezza.
- Il secondo giro, contro l'elenco appena scritto, è uscito con **0**; passi, attese e rilievi sono identici a quelli del primo, riga per riga, e `git status` è rimasto pulito.

A ogni passo: nessuna eccezione della pagina, nessun avviso di errore a schermo, nessuna finestra di dialogo non prevista.

**Larghezze.** `livelli` solo a 1440 perché contatore, scorrimento e focus del piano sono la vista desktop; `mutaforma` solo a 1440 (la regola della forma non dipende dalla larghezza); `gm` solo a 1440 (il tracker si usa dal computer; il layout al telefono è in `qa:lingua-layout`).

## Difetti trovati (non corretti: il codice dell'app non si tocca)
| Gravità proposta | Percorso | Difetto |
|---|---|---|
| bassa | `gm` | Tracker del GM, riquadro dei PF: scrivendo un numero (o `=6`) e premendo **Invio**, i PF cambiano una volta sola ma il riquadro **resta aperto** (si chiude e si riapre subito). Col pulsante «− Danno» / «+ Cura» si chiude. |

**Fonte dell'attesa:** `docs/report/fix-ux-gm.md` (UX-04: numero + Invio = danno; B3: «il danno si invia e il campo si chiude») e il test `CombatantStatsEditorFocus.test.tsx` › «numero + Invio su un combattente a 0 PF… il campo si chiude». Quel test è verde perché verifica la richiesta di chiusura (`onHpToggle` chiamato una volta) su un DOM finto, dove il `keypress` sulla barra non esiste: il difetto si vede solo nel browser. Cercando nei report e in `docs/gm-dashboard/` non ho trovato niente che chieda il riquadro aperto dopo un numero + Invio.

**Causa osservata** (eventi registrati in Chromium): `keydown Enter` sul campo → `closeField()` sposta il focus sulla barra dei PF (`CombatantStatsEditor.tsx:72-75`) → il `keypress` dello stesso tasto parte dalla barra e fa un `click` → il riquadro si riapre. Nel registro dei bug non ha ancora un numero.

**Stessa causa della nota «QA #310»** (`docs/HANDOFF.md`, segnata «non dimostrata»: GM a 375, Esc con la barra PF fuori schermo riporta la pagina in cima): è la stessa riga, `closeField()` → `barRef.current?.focus()`, con due effetti. Con Invio il focus si sposta durante il tasto e la barra viene cliccata; `focus()` senza `preventScroll` fa scorrere la pagina fino alla barra. **Fix consigliato (non applicato):** `preventDefault()` nel ramo Invio di `onKeyDown` **più** `focus({ preventScroll: true })` in `closeField()`. Il percorso `gm` prova solo la parte dell'Invio: lo scorrimento di QA #310 non l'ho riprodotto né controllato.

## Prove di rosso (bug storici reintrodotti, poi tolti)
- **B731** («Compra» su un oggetto già in mano non aggiunge niente), ramo reintrodotto in `buyWeaponForCharacter` (`src/utils/sheetCharacterActions.ts`): uscita **1**; «c'è una sola voce nuova nello zaino - voci nuove: 0» e «la copia nuova arriva in mano».
- **B732** (con «Scambia» si perdono i PF dello scudo che esce), `equipShieldFromInventory` (`src/utils/defenseEquip.ts`) senza `keepEquippedDefenseItem`: uscita **1**; «i PF dello scudo che esce restano sulla sua voce - ottenuto undefined, atteso 10» e «PF imbracciati 20».
- **Riparazione gratis con «Aggiungi gratis»** (dopo la revisione di #348): l'ultima attesa del passo «"Riponi" lo scudo ed "Equipaggia" gratis» accettava anche 20 PF, quindi una riparazione gratis passava. Tolto quel ramo. Simulata la riparazione in `handleEquipShield` (`DefensePanel.tsx`), a 1440: uscita **1**, un solo rilievo, «torna imbracciato con i PF che aveva la sua copia - PF imbracciati 20».
- Dopo le prove `git diff -- src` è vuoto.

## Cricchetto e interruzione
- **Cricchetto** (`--solo riposo,gm`, elenco noto alterato apposta e poi ripristinato): con un'attesa in più registrata e la voce del GM a 0 casi esce con **1**, con «riposo@1440: 13 attese valutate, prima 14» e «n=0->1».
- **Percorso interrotto:** uscita 1 (visto sul `colpo` a 375 quando la chiave della linguetta mobile era sbagliata); non entra in elenco nemmeno con `--aggiorna`.
- **SIGINT** (segnale emesso con `node --import`, perché da shell su Windows non si può mandare un vero Ctrl+C): la prova ha trovato un **difetto nei miei due comandi**. Con il segnale durante l'ultimo percorso, `qa:flussi` arrivava al confronto, usciva con 1 invece di 130 e con `--aggiorna` riscriveva l'elenco (in quel caso uguale). `fermaSeInterrotto()` era chiamato solo prima di ogni percorso; **`qa:lingua-layout` (P4, già unito) aveva lo stesso buco** prima di ogni schermata. In una finestra stretta (segnale subito dopo l'ultimo percorso) il giro poteva uscire con 0. Corretto in tutti e due (cd7aa4ea8). Riprovato: **130**, «Chromium e server chiusi», elenco invariato, nessun processo rimasto; `lingua-layout` uguale. La finestra stretta non è provata a tempo: è chiusa dalla stessa riga.

## Sessione finta scrivibile
`sessione-finta.mjs` prima era di sola lettura. Per i percorsi `gm` e `colpo` ha una modalità scrivibile, attiva **solo** con `mutabile: true` nello scenario: senza, ogni scrittura resta a vuoto come prima. Verificato dopo la fusione della base: le 25 schermate GM e di sessione di `qa:lingua-layout` sono verdi (49 aperture, 178 voci, 0 nuove, aumentate, risolte o ridotte; 144 s). Scritture: turno e round, creature (aggiunta, iniziativa, rimozione, condizioni, PF), iniziativa e condizioni dei giocatori, tiro nel registro (per `id`). I calcoli sono le funzioni pure dell'app (`addMonsterCopies`, `appendCombatant`, `applyStatsOp`, `applyConditionOp`, `sessionRollPayload`, `resolveRollVisibility`…), non copie.

## Limiti
- **Sessione:** non si provano la coda dei tiri, le scritture su Firestore, i documenti riservati al GM (iniziative segrete, statistiche), le fasce di salute pubblicate e le regole di sicurezza. Il percorso `colpo` copre scheda → contenuto del tiro → registro a schermo. Il nome del personaggio nel registro lo mette la sessione finta: non è un'attesa.
- **`gm`:** l'iniziativa si prova solo **scritta a mano**. «Tira iniziativa» (e l'iniziativa di gruppo) non è coperta: nella sessione finta `rollSessionMonster` resta a vuoto.
- **`colpo`:** non coperti il caso di qa-e1-7 in cui spegnendo una riga situazionale la spunta sparisce dalla carta (e riaccendendola torna spenta), perché il personaggio di prova non ha una riga così, e le spunte **della scheda** (fuori dalle carte delle armi). Si provano solo le spunte della carta.
- **`mutaforma`:** la Dedizione si toglie dall'interfaccia ma si **rimette** riaggiungendo il talento nel salvataggio, non con i clic.
- **Dadi:** casuali. Le attese confrontano dado, modificatore, totale e testi fra loro; nessun numero fisso.
- **Orario non fermo** (a differenza di `qa:lingua-layout`): i flussi usano timer veri.
- Build di produzione: stessi limiti di `qa:lingua-layout` (niente avvisi di React, `devValidation` spento).

## File e comportamento
| File | Cosa fa |
|---|---|
| `scripts/qa/flussi.mjs` | il comando: opzioni, giro, elenco noto a cricchetto (casi e numero di attese), riassunto, uscita 0/1/2 |
| `scripts/qa/flussi/motore.mjs` | passi, attese, console e finestre di dialogo, memoria seminata, lettura del salvataggio |
| `scripts/qa/flussi/*.mjs`, `indice.mjs` | gli 8 percorsi |
| `scripts/qa/ambiente-qa.mjs` | build, anteprima, porte e segnali, ora comuni ai due comandi |
| `scripts/qa/lingua-layout.mjs` | usa l'ambiente comune; corretta l'interruzione sull'ultima schermata |
| `scripts/qa/sessione-finta.mjs` | modalità scrivibile |
| `docs/audit/flussi-noti.json`, `docs/QA-PLAYBOOK.md`, `package.json` | elenco noto, sezione «Flussi interi», `qa:flussi` |

`git diff origin/lavoro/migliorie-6...HEAD -- src` è vuoto: il codice dell'app non è cambiato.

## Comandi eseguiti (con risultato)
| Comando | Risultato |
|---|---|
| `qa:lingua-layout -- --solo <25 schermate GM e sessione>` | uscita 0, 144 s |
| `qa:flussi -- --aggiorna` (giro intero) | uscita 0, 602 s, 1 voce |
| `qa:flussi` (giro intero, di nuovo) | uscita 0, 598 s, identico |
| `test:guardie` | **esito: verde**, 204 s (63 + 10 + 1 file; 3694 + 132 + 2 test, 11 saltati) |
| `check:delegato -- --base origin/lavoro/migliorie-6 --allow "scripts/qa/**,docs/**,package.json"` | VERDE (19 file nell'area, `tsc -b` 0 errori, fixture QA verdi; senza `--audit`) |
| `flussi.mjs --solo riposo --vp 1440 --senza-build`, dopo la correzione dell'interruzione | uscita 0, 13 attese |
| `qa:flussi -- --solo inventario --aggiorna`, dopo la revisione di #348 | uscita 0, 35 attese a 1440 e a 375, elenco noto invariato (121 s) |

I due giri interi sono precedenti alla correzione dell'interruzione, che tocca solo ciò che succede dopo l'ultimo percorso.

## Checklist
| # | Riga | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | n.a.: nessuna correzione all'app. Per lo strumento: B731 e B732 reintrodotti, uscita 1 |
| 2 | Stringhe in entrambe le lingue | n.a.: nessun testo dell'app |
| 3 | Nomi inglesi nell'interfaccia italiana | n.a. |
| 4 | Slug e `_id` | n.a. |
| 5 | Livello | n.a. per il codice; il percorso `livelli` prova scendere e risalire |
| 6 | Righe inerti nel pannello situazionale | n.a. |
| 7 | Dati calcolati non salvati nell'inventario | n.a. |
| 8 | Desktop e mobile | sì: 5 percorsi alle due larghezze; 3 solo a 1440, con il motivo sopra |
| 9 | Doppia applicazione | n.a. |
| 10 | Il report dice quello che fa il codice | sì: conteggi presi dall'elenco noto e dai riassunti dei giri |
| 11 | Regola dal manuale | n.a.: nessuna regola nuova. Il calo di Spaventato a fine turno è anche nel testo della condizione mostrato dall'app e nelle prove `SessionPanel.turnEnd` |
| 12 | Advisor | sì: prima del motore, prima della sessione scrivibile e alla fine |
| 13 | Estensione ad altri oggetti | n.a. |
| 14 | Test di tutta l'area | n.a. per `src/`; `test:guardie` verde |
| 15 | Tutte le strade dello stesso dato | n.a. |
| 16 | Collisioni e doppioni | sì: la sessione scrivibile è dietro una bandiera (verificato con le schermate GM); i tiri si scrivono per `id` |

## Test visti rossi prima del fix
Nessun test Vitest nuovo e nessuna correzione all'app. Prove di rosso dello strumento: vedi sopra (B731, B732, cricchetto).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- GM, tracker, riquadro dei PF, con una **tastiera vera** a 1440: scrivere un numero e premere Invio; il riquadro dovrebbe chiudersi e invece resta aperto. L'ho visto solo in Chromium automatico.

## Non verificato
- **Il giro intero di `qa:lingua-layout` non è stato rilanciato** dopo le modifiche a `sessione-finta.mjs`, `ambiente-qa.mjs` e `lingua-layout.mjs`: ho rilanciato le 25 schermate GM e di sessione (prima della correzione dell'interruzione) e una schermata dopo. Con `ambiente-qa.mjs` ma prima della sessione scrivibile erano verdi anche le tre schermate della prova di P4 sul codice comune.
- Giro dei flussi su una build fatta dal solo `dist/` di deploy: il comando fa la sua build.
- Playwright in `~/.pf2e-qa`: non ho scritto nella cartella utente; ho usato `QA_PLAYWRIGHT_DIR`.
- Ripetibilità su un'altra macchina o con il PC carico: i due giri identici sono su questo PC.

## Lezione nuova / Candidato strumento
- Lezione nuova: `docs/lezioni/qa-browser-5.md` — Invio in `onKeyDown` che porta il focus su un pulsante lo clicca.
