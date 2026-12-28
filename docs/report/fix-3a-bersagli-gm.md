# Fix 3A: bersagli di tocco del GM sotto i 44 px a 375 (causa L01)

## Esito

**Fatto**: tutte le 133 voci «bersaglio-piccolo» di `gm-*` e `sessione-pg-pagina` (8 medie, 125 basse) spariscono. Comprese le 3 di `sessione-pg-pagina@375` aggiunte dal coordinatore («Account», «Tiri della sessione», frecce d'ordine). **Triage: vuoto**, nessuna bassa lasciata indietro. Branch `claude/fix-3a-bersagli-gm` da `origin/lavoro/migliorie-6` (`9f5c11bfb`). `docs/audit/lingua-layout-noti.json` non toccato: lo abbassa il coordinatore. Nessuna modifica sotto `src/audit`, nessuna fotografia riscritta, nessuna stringa nuova.

## File e comportamento

Metodo: misure vere (`min-height` / `min-width` 44 px) sotto i 768 px, senza aree invisibili. Ogni regola sta nel foglio di quella che deve battere.

| file | che cosa |
|---|---|
| `styles/gm-session.css` | blocco «L01» in fondo (tracker di `/gm/session` e `/join`, giocatori, difficoltà, codice sessione); da 40 a 44 px le regole già esistenti di tracker, «+ Creatura» e «Applica effetto» |
| `styles/gm-mobile.css` | tracker di `/gm/monsters`: da 36-40 a 44 px; tolto il velo `::after` di barra PF e «Condizione», non più necessario |
| `styles/gm-monsters.css` | campi e tendine di `.gm-panel` (editor, archivio, scelta del mostro), pulsanti di sessione, ricarica |
| `styles/gm-creatures.css` | righe dell'archivio, fisarmoniche e pulsanti dello statblock |
| `components/desktop/GMCreatureBrowser.tsx` | lista virtualizzata: riga di 44 px sul telefono (`useMediaQuery`, stessa media query del CSS), 40 px altrimenti |
| `styles/gm-cheat-sheet.css`, `gm-encounters.css`, `gm-item-library.css` | Bigino, editor degli incontri, tesoro e destinatari |
| **condiviso** `styles/custom-item-modal.css` + `components/desktop/CustomItemModal.tsx` | le 5 spunte stanno dentro la loro `label` (tutta la riga le attiva); a ≤767 chiusura, campi, pulsanti ed etichette a 44 px; margine interno ai due pulsanti del piede. La finestra si apre anche dalla scheda (inventario) |
| **condiviso** `styles/condition-browser.css` | a ≤767 chiusura, ricerca e «Aggiungi condizione» a 44 px; il browser va in un portale su `body`, quindi vale anche aperto dalla scheda |
| **condiviso** `layouts/ResponsiveLayout.tsx` | tolti `minWidth: 40, minHeight: 40` in linea dal pulsante «Account» del **solo ramo telefono** (battevano il 44 di `layout.css`); il pulsante del ramo desktop è un altro e non cambia |
| `styles/gmTouchTargets.css.test.ts` | nuovo: l'altezza della riga dell'archivio coincide fra CSS e TSX; regole dei comandi di condizioni e danno persistente |

Avvisato il coordinatore prima di scrivere sui tre file condivisi; ha dato l'ok e ha detto a 3B di non toccarli. Nessun foglio generale (`index.css`, `components.css`, `desktop.css`) toccato.

### Voci del giocatore risolte dal fix

- `equipaggiamento-oggetto-proprio@375|bersaglio-piccolo|div.form-group.custom-item-check > input` (media, era di 3B).

### Chiavi: prima → dopo (L01, 133 → 0)

Chiave = `<schermata>@375|bersaglio-piccolo|<elemento>`; il numero è `n` prima, dopo la voce non c'è più (0).

**Medie (8)**: `gm-condizione` `button.modal-close` 1; `gm-oggetto-nuovo` `button.modal-close` 1, `button.btn-secondary` 3, `div.cpm-add-effect > button` 1, `div.form-group.custom-item-check > input` 2; `gm-giocatori` `label.gm-inline-check.gm-member-show > input` 3; `gm-riga-dettagli` `button.gm-remove-entry-btn` 1, `label.gm-health-toggle > input` 1.

**Basse (125)**, per elemento (schermata `n`):

| elemento | schermate (`n` prima → 0) |
|---|---|
| `button.btn.btn-ghost` («Account») | archivio-creatura, archivio, barra-telefono, combattimento, editor, incontri, incontro-nuovo, libreria-oggetti, pagina-sessione, riga-dettagli, scheda-mostro, senza-sessione, sessione-da-creare, tesoro, sessione-pg-pagina (1 ciascuna) |
| `button.btn.btn-ghost.gm-add-creature-close` / `-view`, `button.btn.btn-primary.gm-add-creature-add` | aggiungi-creatura 1 / 4 / 4 |
| `button.btn.btn-secondary` | aggiungi-creatura 8, archivio-creatura 6, editor 6, scheda-mostro 6 |
| `input.gm-add-creature-search`, `input.gm-copies-input`, `input.gm-quick-name`, `label.gm-add-creature-quick-init > input` | aggiungi-creatura 1, 4, 1, 1 |
| `button.btn.btn-ghost.gm-effect-apply-close`, `input.gm-effect-apply-search`, `ul.gm-effect-apply-list > li` | applica-effetto 1, 1, 39 |
| `button.btn.btn-ghost.gm-condition-add` | combattimento 8, pagina-sessione 8, riga-dettagli 8 |
| `button.btn.btn-ghost.gm-round-btn-reset` / `button.btn.btn-secondary.gm-round-btn` / `button.gm-combatant-pass-btn` | combattimento, pagina-sessione, riga-dettagli 1 / 2 / 1 |
| `button.btn.btn-secondary.gm-set-turn-btn` | combattimento, pagina-sessione, riga-dettagli 7 |
| `button.gm-hp-bar.gm-health-unhurt` / `button.gm-initiative-score-pill.gm-initiative-score-edit` / `label.gm-select-row > input` | combattimento, pagina-sessione, riga-dettagli 5 / 8 / 5 |
| `span.gm-move-btns > button` | combattimento 4, pagina-sessione 14, riga-dettagli 6, sessione-pg-pagina 14 |
| `button.gm-rolls-toggle` | combattimento, pagina-sessione, riga-dettagli, sessione-pg-pagina 1 |
| `button.gm-filter-pill` / `.active` | combattimento 2 / 1, riga-dettagli 2 / 1 |
| `label.gm-columns-toggle > input` / `label.gm-stats-field.gm-ac-field > input` | combattimento 4 / 5, riga-dettagli 4 / 5 |
| `button.gm-row-toggle` (classe `btn btn-ghost`) | pagina-sessione 5 |
| `label.gm-stats-field > input`, `label.gm-stats-field.gm-stats-note > input` | riga-dettagli 2, 1 |
| `button.btn.btn-secondary.gm-member-btn` / `label.gm-inline-check > input` | giocatori 5 / 1 |
| `button.btn.btn-secondary.gm-session-ctl-btn` | incontri, incontro-nuovo, libreria-oggetti, tesoro 4 |
| `label.gm-encounter-field > input` / `> select` | difficolta 3 / 1, incontro-nuovo 2 / 2 |
| `label.gm-encounter-field.gm-encounter-hazard-namefield > input` / `.gm-enclib-grow > input` / `.gm-enclib-wide > input` | difficolta 1 / incontro-nuovo 2 / incontro-nuovo 1 |
| Bigino: `gm-cheat-chip` (e `.active`), `gm-cheat-close`, `gm-cheat-cond-pill`, `gm-cheat-index-item` (e `.active`), `gm-cheat-roll`, `gm-cheat-search > input`, `gm-cheat-flat-dc > input`, `gm-cheat-card-summary` | cheatsheet 4 (3), 1, 22, 29 (1), 2, 1, 6, 51 |
| `button.gm-creature-row` (e `.selected`) | archivio 18, archivio-creatura 2 (1) |
| `button.gm-stat-section-toggle` | archivio-creatura, editor, scheda-mostro 3 |
| `div.gm-creatures-filters > input` / `> select` / `div.gm-creatures-party > input` / `label.gm-creatures-search > input` | archivio e archivio-creatura 2 / 4 / 1 / 1 |
| `div.gm-attack-card > input`, `div.gm-entry > input` / `> select`, `div.gm-fields > input` / `> select`, `input`, `select` | editor 6, 1 / 1, 28 / 2, 4, 4 |
| `div.gm-statblock-selector-card > select` / `label.gm-statblock-combatant > select` | scheda-mostro 1 / 1 |
| `div.form-group > input` / `> select` | oggetto-nuovo 10 / 2, tesoro 8 / 1 |
| `label.gm-item-gift-recipient > input` | tesoro 3 |
| `input.gm-code-input` | senza-sessione 1 |
| `div.search-box > input` | condizione 1 |

(I nomi delle schermate hanno il prefisso `gm-`, tranne `sessione-pg-pagina`.)

### Altre 8 voci risolte sulle stesse schermate (da abbassare con le altre)

`gm-combattimento@375` e `gm-riga-dettagli@375`: `parola-spezzata|strong.gm-combatant-name`, `taglio-verticale|button.btn.btn-ghost.gm-condition-add`, `taglio-verticale|button.gm-hp-bar.gm-health-unhurt`; `gm-condizione@375` e `gm-oggetto-nuovo@375`: `taglio|button.modal-close`.

Totale risolte dal giro finale: **142** = 133 L01 + 1 del giocatore + 8.

## Revisione della PR: condizioni nel tracker

Controlli ripetuti dopo questa correzione: `npm run lint` (0 errori, 62 avvisi), `check:delegato` senza `--audit` (verde, `tsc -b` 0 errori), test di `src/styles` e dei componenti di condizioni e tracker (27 file, 180 test verdi). `test:guardie` e `audit:effects` **non** ripetuti: restano quelli del primo giro.

Rilievo (1 bassa): la «×» che toglie una condizione restava sotto i 44 px sul telefono. Le schermate del QA non hanno combattenti con condizioni, quindi non la vedevano: ho usato una sonda nello scratchpad (sessione finta scrivibile, 2-3 condizioni su due mostri e un giocatore, browser delle condizioni, modulo e promemoria del danno persistente) su `/gm/monsters` e `/gm/session`. Aprendo quei passaggi sono usciti **altri comandi della stessa causa L01**, corretti nello stesso giro.

| comando (a 375) | `/gm/monsters` prima | `/gm/session` prima | dopo |
|---|---|---|---|
| «×» della condizione (il rilievo) | 36×36 | 36×44 | 44×44 |
| modulo del danno persistente: «Aggiungi», «Annulla» | non sotto i 44 | 84×40, 73×40 | non sotto i 44 |
| modulo: campo del danno | 129×42 | non sotto i 44 | non sotto i 44 |
| promemoria: chiusura | 54×40 | 28×40 | non sotto i 44 |
| promemoria: «Tira» e «Prova semplice» | non sotto i 44 | 263×40 | non sotto i 44 |
| promemoria: spunta «Aiuto adatto» | 323×20 | non sotto i 44 | non sotto i 44 |
| browser delle condizioni: «Aggiungi condizione» (condiviso con la scheda) | 159×32 | 159×32 | non sotto i 44 |

- Dopo il fix, in tutti i passaggi a 375 la sonda non trova nessun comando sotto i 44 px nella riga delle condizioni, nel modulo, nel promemoria e nel browser. Non guarda il resto del tracker, che è coperto dal QA.
- Nel browser, il campo del valore di una condizione (per esempio Spaventato) misura 56×46 a 375: non serve nessuna regola.
- Le larghezze fra 641 e 767 px (citate nel rilievo) ricadono nella stessa media query, ma non le ho misurate.
- La regola per la tendina del tipo di danno oggi non cambia niente a 375 (era già alta abbastanza): sta insieme a quella del campo accanto.
- Righe con 2-3 condizioni: vanno a capo e restano nel riquadro, nessuno scorrimento orizzontale (375/375). Su `/gm/monsters` le tre righe misurate passano da 241, 329 e 285 px a 257, 353 e 301; su `/gm/session` restano 294, 414 e 410.
- A 1440 le misure della sonda prima e dopo sono identiche (confronto con `diff`).
- Già così prima, non toccato: su `/gm/monsters` il campo del danno sporge di 1 px dal suo riquadro, a 375 e a 1440. Nella condizione lunga («Implica anche…») la «×» sta su una riga propria.
- `npm run qa:lingua-layout -- --solo gm-combattimento,gm-riga-dettagli,gm-pagina-sessione,sessione-pg-pagina,gm-condizione,condizioni` (sola lettura): **verde**, 12 schermate@larghezza, 0 voci presenti, 0 nuove, 0 aumentate (le 58 «risolte» sono quelle di queste schermate ancora nell'elenco noto).

## Comandi eseguiti (con risultato)

- `npm run qa:lingua-layout -- --solo <23 schermate gm-* e sessione-pg-pagina>` sulla base: verde, 150 voci presenti, 0 nuove; 133 «bersaglio-piccolo» (8 medie, 125 basse), cioè l'elenco noto riprodotto.
- Giro finale a 1440 e 375, le stesse più `partecipa-senza-accesso`, `equipaggiamento-oggetto-proprio`, `condizioni`, `equipaggiamento-browser`, `equipaggiamento`, `dettaglio-oggetto`: **verde**, 57 schermate@larghezza, 0 non aperte, **0 nuove, 0 aumentate, 142 risolte**; restano 9 voci (8 di lingua, 1 parola spezzata). Mai `--abbassa` né `--aggiorna`.
- Dopo il giro delle 29 schermate il codice dell'app è cambiato solo con la correzione della revisione (sezione sopra), ricontrollata con il giro `--solo` su 6 schermate.
- `npm test -- --run src/styles src/components/desktop/GM src/components/desktop/CustomItemModal src/layouts` più `CombatantStatsEditorStates`, `HpPopoverPhone`, `SessionPanel*` (maxForks=2): 39 file, 294 test verdi.
- `test:guardie`: tutto verde in 223 s (09:57-10:01, avviate in coda quando il PC era libero).
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): **verde**. Area, residui, stili, «Misure CSS», sezioni di consegna, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi sui 4 file, `qaFixtures`, 3 file di test. Due avvisi su `style={{`: sono righe che c'erano già e che ho modificato (spaziatura della lista virtualizzata, pulsante «Account»).
- `npm run lint`: 0 errori, 62 avvisi (tetto 62).
- `audit:effects`: **verde** (11:10-11:18, avviato in coda a PC libero): 64 file, 695 test verdi, 5 saltati; nessun file del repo riscritto.

Nota onesta sui comandi pesanti: il controllo «PC libero» l'ho fatto prima del primo giro di QA, non prima dei giri successivi (che compilano per circa 30 s), che in parte possono essersi sovrapposti al `testoIt` di un'altra sessione. Il lint è partito mentre un'altra sessione eseguiva le sue guardie (avviate alle 10:02:45): il mio controllo stampava il conteggio ma non bloccava il comando; può essersi sovrapposta anche la coda di `check:delegato`.

## Checklist (DELEGA)

1. Test rosso prima del fix: sì; QA sulla base con le 133 voci presenti, e il test nuovo sul `src` della base (sezione sotto).
2. Stringhe EN e IT: n.a., nessun testo nuovo.
3. Nomi inglesi a schermo: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a., non toccato.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì; a 1440 le misure sono identiche alla base, schermate elencate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; conteggi dal confronto fra elenco noto e `attuali.json` del giro finale.
11. Regola dal manuale: n.a., nessuna regola di gioco.
12. Advisor: sì, prima di scrivere e a lavoro finito.
13. Estensione ad altri oggetti: sì; i tre file condivisi sono dichiarati con le schermate del giocatore che li usano.
14. Test di tutta l'area: sì, i 39 file sopra.
15. Strade dello stesso dato: sì; l'altezza della riga dell'archivio sta in CSS e TSX, legata dal nuovo test.
16. Collisioni e doppioni: sì; le regole del tracker in `gm-session.css` e `gm-mobile.css` hanno gli stessi valori, quindi l'ordine di caricamento non conta.

## Test visti rossi prima del fix

- `npm run qa:lingua-layout` sulla base: 133 voci L01 presenti (dopo: 0).
- `src/styles/gmTouchTargets.css.test.ts` sul `src` della base: il caso del telefono è rosso (`expected undefined to be '44'`), quello desktop è già verde (1 rosso, 1 verde). È un test di coerenza fra CSS e TSX, non una misura di layout: la prova del difetto è il QA.
- Revisione della PR: i 7 casi nuovi dello stesso file sono stati visti rossi con il CSS di prima (7 rossi, 2 verdi) e dopo il fix sono 9 su 9 verdi. Controllano che le regole ci siano nel blocco L01; la misura vera è quella della sonda.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole nei fogli del GM e nel foglio proprio delle due finestre condivise (CSS-MAPPA §1), dentro `max-width: 767px`; niente `!important`, niente stili in linea nuovi, nessuna classe base ridefinita.
- Misure con `getBoundingClientRect()` (primo elemento visibile), sessione finta, base `9f5c11bfb` contro questo branch.

| elemento (schermata) | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.gm-tracker-bar` (combattimento) | 734×104 | 734×104 | 345×148 | 345×152 |
| riga con PF (combattimento) | 734×60 | 734×60 | 345×92 | 345×100 |
| `.gm-combatant-main` (nome) | 437×24 | 437×24 | 138×50 | 126×50 |
| `.gm-round-btn` | 24×44 | 24×44 | 40×40 | 44×44 |
| `.gm-select-row` | 40×40 | 40×40 | 40×40 | 44×44 |
| `.gm-initiative-score-pill` | 53×27 | 53×27 | 53×40 | 53×44 |
| `.gm-move-btns button` | 30×28 | 30×28 | 40×40 | 44×44 |
| `.gm-hp-bar` | 104×36 | 104×36 | 200×36 | 196×44 |
| `.gm-ac-field input` | 52×25 | 52×25 | 52×36 | 52×44 |
| `.gm-condition-add` | 107×28 | 107×28 | 40×36 | 44×44 |
| `.gm-remove-entry-btn` (riga-dettagli) | 88×22 | 88×22 | 88×22 | 88×44 |
| `.gm-stats-detail input` | 64×25 | 64×25 | 72×25 | 72×44 |
| `.custom-item-modal .modal-close` | 32×32 | 32×32 | 20×32 | 44×44 |
| `.custom-item-modal` campo di testo | 526×39 | 526×39 | 268×39 | 268×44 |
| `.custom-item-check` (riga della spunta) | 526×20 | 526×20 | 268×20 | 268×44 |
| pulsante del piede della finestra | 58×22 | 58×22 | 58×22 | 86×44 |
| `.condition-browser-modal .modal-close` | 32×32 | 32×32 | 23×32 | 44×44 |
| `.condition-browser-modal` ricerca | 255×34 | 255×34 | 276×34 | 276×44 |
| `.gm-member-btn` (giocatori) | 40×40 | 40×40 | 40×40 | 44×44 |
| `.gm-member-show` | 81×20 | 81×20 | 81×20 | 81×44 |
| `.gm-session-ctl-btn` (incontri) | 129×26 | 129×26 | 129×26 | 129×44 |
| `.gm-cheat-close` | 32×32 | 32×32 | 32×32 | 44×44 |
| `.gm-cheat-index-item` | 199×57 | 199×57 | 226×34 | 226×44 |
| `button.gm-cheat-cond-pill` | 109×31 | 109×31 | 109×31 | 109×44 |
| `.gm-attack-roll .btn` (scheda-mostro) | 34×44 | 34×44 | 34×44 | 44×44 |
| `.gm-stat-section-toggle` | 514×40 | 514×40 | 285×40 | 285×44 |
| `.gm-creature-row` (archivio) | 729×40 | 729×40 | 285×40 | 285×44 |
| `.gm-creatures-filters select` | 199×37 | 199×37 | 285×37 | 285×44 |

Condizioni e danno persistente (revisione della PR): le misure sono nella tabella della sezione «Revisione della PR»; a 1440 sono identiche prima e dopo (per esempio la «×» resta 24×24 su `/gm/monsters` e 29×29 su `/gm/session`).

**«Account» (richiesta del coordinatore)**: il diff di `ResponsiveLayout.tsx` è di una riga, nel solo ramo telefono. A 1440 quel ramo non viene disegnato (il pulsante del ramo desktop è un altro, non toccato) e negli scatti l'avatar dell'account nella barra laterale è uguale. A 375 il dato viene dal rilevatore della QA, non dalla tabella: nell'elenco noto è 40×40, dopo il fix la voce non c'è più.

Costo visibile a 375: ogni riga con PF del tracker è alta 8 px in più (circa mezzo combattente in meno a schermo), il blocco del nome perde 12 px di larghezza, la barra del turno cresce di 4 px (era già su tre file). Negli scatti a 1440 (archivio, combattimento, «Crea oggetto») cambia qualche pixel (394, 2312 e 324 su 1.296.000): non ho verificato dove cada ciascuno, e i riquadri che li contengono sono ampi. A occhio le tre schermate sono uguali.

## Da ricontrollare nel browser

Voci LL attese risolte: le 142 di sopra. A 375:

- `gm-combattimento`, `gm-riga-dettagli`: righe e nomi lunghi (scatti guardati: nomi a due righe come prima).
- `gm-pagina-sessione`, `sessione-pg-pagina`: tracker nella pagina della sessione.
- `gm-oggetto-nuovo` e, per il giocatore, «Crea oggetto personalizzato» dall'inventario (`equipaggiamento-oggetto-proprio`): spunte e piede.
- `gm-condizione` e `condizioni` dalla scheda.
- `gm-archivio`: scorrere la lista fino in fondo (lista virtualizzata con righe di 44 px).
- A 1440: «Crea oggetto personalizzato» (spunte ora dentro l'etichetta).
- A 375, con un combattente che ha condizioni e danno persistente: «×», modulo e promemoria. Dalla scheda del giocatore: «Aggiungi condizione» nel browser delle condizioni (non provato da lì).
- `qa:flussi`: non lanciato; i flussi GM, GM a scorrimento e inventario toccano queste schermate.

## Non verificato

- Telefono in orizzontale (larghezza < 768, altezza circa 360) e finestre fra 376 e 767 px: nessuna misura.
- Tablet a tocco da 768 px in su: fuori ambito, niente cambia.
- Scorrimento reale della lista dell'archivio sul telefono (provati solo la corrispondenza CSS/TSX e le righe visibili all'apertura).
- Schede dentro le finestre e sezioni chiuse del Bigino o dello statblock che la QA non apre.
- Safari/iOS (fuori richiesta).
- Suite completa, `test:isolated` e build dello stato integrato: al coordinatore.

## Decisioni richieste

Nessuna.

## Note per il coordinatore

- Candidato strumento: uno script in `scripts/qa` che scatti e misuri le schermate del GM con la sessione finta, per la sezione «Misure CSS» (qui l'ho scritto nello scratchpad).
- Candidato hook: comando pesante concatenato a un controllo «PC libero» che stampa solo il conteggio → rimedio: eseguirlo solo se il conteggio è 0.
