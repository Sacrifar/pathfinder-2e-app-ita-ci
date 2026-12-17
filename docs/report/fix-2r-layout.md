# Lotto 2R «layout, le 9 alte» (ondata 2, giro 6) — brief AA

## Esito
Fatto: le **9 voci alte** di L03 (5) e L04 (4) sono risolte nel QA in sola lettura (0 nuove, 0 aumentate).
Commit: 68dc25ea8 (codice e test), 9969cf06d e successivi (report). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/398 (verso `lavoro/migliorie-6`; CI non lanciata).
Branch `claude/fix-2r-layout` (da `origin/lavoro/migliorie-6`, af8de524f). `docs/audit/lingua-layout-noti.json` **non toccato**: lo abbassa il coordinatore. Nessun elenco `src/audit/*.known.ts` toccato (il lotto ha solo voci LL). Nessuna stringa nuova, nessun nome italiano nuovo, nessuna regola di gioco coinvolta (solo aspetto).

## Voci alte: prima → dopo
| schermata@larghezza \| voce | prima (QA) | dopo | come |
|---|---|---|---|
| gm-editor@375 \| taglio \| button.btn.btn-ghost (n 2) | testo 217 px in 201 px | risolta | il pulsante va a capo: tolto `whiteSpace: 'nowrap'` in linea, classe `.gm-add-secondary-btn` (`gm-monsters.css`, blocco ≤640) |
| gm-incontro-nuovo@375 \| fuori-schermo \| label.gm-encounter-field > select | 54…540 su 375 px | risolta | il campo può stringersi fino alla riga (`gm-encounters.css`) |
| gm-incontro-nuovo@375 \| scorrimento-orizzontale \| documento | scrollWidth 540 > 375 | risolta | stesso fix |
| gm-sessione-da-creare@375 \| fuori-schermo \| button.btn.btn-ghost | 47…546 su 375 px | risolta | «Sei un giocatore? Partecipa…» va a capo: classe `.gm-player-link` (`gm-session.css`, blocco ≤640) |
| gm-sessione-da-creare@375 \| scorrimento-orizzontale \| documento | scrollWidth 550 > 375 | risolta | stesso fix |
| incantesimi-focalizzazione@1440 \| taglio \| span.spell-row-area (n 3) | 112 px in 80 px | risolta | la colonna Area va a capo tra le parole, come la colonna Danni (`desktop.css`) |
| incantesimi-innati@1440 \| taglio \| span.spell-row-area (n 1) | 100 px in 80 px | risolta | stesso fix |
| pacchetto@375 \| taglio \| button.active | testo 52 px in 44 px | risolta | linguette a capo, intere (`custom-pack-modal.css`, ≤767) |
| pacchetto@375 \| taglio \| div.cpm-tabs > button (n 7) | testo 57 px in 44 px | risolta | stesso fix |

**Stato dopo il QA `--solo`** (36 schermate, 71 schermate@larghezza): «VERDE (uscita 0), 0 non aperte, 0 errori del giro; nuove 0, aumentate 0, **risolte 9**, ridotte 0». Le 9 risolte sono esattamente le righe sopra.

**Medie e basse cadute da sole:** nessuna (ridotte 0). Restano per l'ondata 3.

## File e comportamento
| File | Cambio |
|---|---|
| `src/styles/desktop.css` | regola nuova `.spell-row .spell-row-area`: a capo tra le parole, con `overflow-wrap: break-word` (spezza solo una parola che da sola non entra; dalla revisione). Solo le righe, non l'intestazione; soglie dei container query e colonne invariate |
| `src/styles/custom-pack-modal.css` | blocco `@media (max-width: 767px)`: sulla scheda mobile le linguette del Pacchetto vanno a capo, tutte visibili, etichetta intera. Nessun `display` (la striscia usa `[hidden]`) |
| `src/styles/gm-encounters.css` | `.gm-enclib-form > .gm-encounter-field`: `min-width: 0`, `max-width: 100%`, colonna `minmax(0, 1fr)` |
| `src/styles/gm-monsters.css`, `gm-session.css` | una regola ciascuno nel blocco `max-width: 640px`, su classi nuove |
| `src/components/desktop/GMMonsterEditor.tsx` | classe `gm-add-secondary-btn`; tolto `whiteSpace: 'nowrap'` in linea (il CSS non poteva batterlo) |
| `src/pages/GMSessionPage.tsx` | classe `gm-player-link` |
| `src/components/desktop/spellshapeAreaCell.tsx` (+ testata del suo test) | solo commento: diceva «la cella tiene l'ellissi». Il `title` con l'area intera resta |
| `src/styles/layoutAlte2r.css.test.ts` | test nuovo (7 casi) |

**Correzione dalla revisione (0 alte, 0 medie, 1 bassa):** tra 710 e circa 745 px di pannello la colonna Area è di 56–66 px e «emanazione» / «esplosione» sporgevano sul pulsante Lancia. Aggiunto `overflow-wrap: break-word`; nel test il divieto di `overflow-wrap` è sostituito dal requisito di `break-word` col divieto di `anywhere` e `word-break` (richiesta del coordinatore). Il caso nuovo è stato visto rosso prima del CSS (1 rosso, 6 verdi); dopo, 3 file e 15 test verdi (`layoutAlte2r`, `spellRowDamageCss`, `spellshapeAreaCell`). QA `--solo` sulle 7 schermate degli incantesimi (14 @larghezza): verde, 0 nuove, 0 aumentate, le 2 voci Area restano risolte. `test:guardie`, `audit:effects` e `check:delegato` **non rilanciati** dopo questa riga.

**Scelte (decise da me, col parere dell'advisor):**
- Colonna Area: a capo invece dell'ellissi col `title`. Al tavolo l'area va letta senza passare col mouse; stesso trattamento della colonna Danni (SF2 B06). Allargare la colonna non copre le aree più lunghe.
- Linguette del Pacchetto: a capo e non «riga che scorre», come il precedente delle linguette di «Aggiungi bonus» (stesso difetto, stessa causa).

**Altri lettori controllati:** `.spell-row-area` (`SpellRow`, `FocusSpellsTab`, `InnateSpellsTab`, `PreparedSlotGroup`, `RitualsTab`, `SpellsPanel`; sulla scheda mobile andava già a capo per `.mobile-sheet-content .spell-row > *`; sotto i 710 px di pannello il container query la nasconde ancora, la regola nuova non ha `display`); `.cpm-tabs` (`CustomPackModal` e `.cpe-kinds` di `CustomPetEditor`; il Pacchetto aperto dalla home non ha la scheda mobile e non cambia); `.gm-enclib-form` (solo `GMEncounterLibrary`, righe creature e pericoli; `GMEncounterDifficulty` non usa la regola nuova); le due classi nuove hanno un solo uso. `MAPPA-APP.md` (grep sui nomi toccati) cita solo `GMSessionPage` come lettore dei dati dei membri della sessione: non riguarda il CSS, mappa non modificata.

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- QA prima (`qa:lingua-layout -- --solo` sulle 6 schermate, 12 @larghezza): verde, le 9 alte presenti; 50 s.
- QA dopo (36 schermate: incantesimi*, rituali, pacchetto*, home-pacchetto, tutte le gm-*): verde, 9 risolte, 0 nuove, 0 aumentate; 145 s. Mai `--abbassa` né `--aggiorna`.
- Vitest mirato (`src/styles/` + test di GMMonsterEditor e delle righe incantesimo): 15 file, 93 test verdi.
- `npx eslint` sui file toccati: 0 errori (3 avvisi `react-refresh` preesistenti in `GMMonsterEditor.tsx`).
- test:guardie: verde (63 + 12 + 1 file di test), 187 s.
- `audit:effects` (2 worker): verde, 64 file, 695 test passati e 5 saltati, 651 s; nessun file riscritto (`git status` pulito dopo, nessuna fotografia toccata).
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i file del diff>"` (senza `--audit`): **VERDE** in 101 s (area, residui, stili, misure CSS, sezioni di consegna, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi, fixture QA, test dei file cambiati). Il lint è quello mirato sui file cambiati; `npm run lint` sull'intero repo non è stato lanciato.

## Checklist
1. Test rosso prima del fix: sì, 6 casi su 6 rossi.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo nuovo; il QA dopo non ha voci di lingua nuove.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a., pannello non toccato.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, QA a 1440 e 375 sulle schermate elencate.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, voci e conteggi copiati dall'uscita del QA e dei test.
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì (vedi sotto).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, grep su `.spell-row-area`, `cpm-tabs`, `gm-enclib-form` nei test; lanciati i file trovati e tutto `src/styles/`.
15. Tutte le strade dello stesso dato: n.a., nessun valore cambiato.
16. Collisioni e doppioni: sì, classi nuove con nome unico; nessuna classe base ridefinita.

## Test visti rossi prima del fix
`src/styles/layoutAlte2r.css.test.ts`, tutti e 6:
- «L04: colonna Area… › la cella manda a capo tra le parole invece di tagliare l'area»
- «L04: linguette del Pacchetto… › vanno a capo, tutte visibili»
- «L04: linguette del Pacchetto… › ogni linguetta tiene l'etichetta intera e non si stringe a 44 px»
- «L03: nuovo incontro del GM a 375 › il campo con la tendina delle creature non allarga la pagina»
- «L03: pulsanti lunghi del GM a 375 › editor dei mostri…»
- «L03: pulsanti lunghi del GM a 375 › sessione da creare…»

Questi leggono regole e classi (jsdom non fa layout): la prova di ciò che si vede è il QA prima → dopo.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Ogni regola sta nel file della sua area (riga incantesimo → `desktop.css`; Pacchetto → `custom-pack-modal.css` col prefisso `html body:has(.mobile-sheet-host) .modal-overlay …` per battere le regole generali `*-tabs` e `min-width: 0`; GM → `gm-encounters.css`, `gm-monsters.css`, `gm-session.css`). Nessun `!important`, nessuno stile in linea nuovo, nessun breakpoint nuovo (767 e 640 già usati in quei file o in CSS-MAPPA).
- Le misure «prima» vengono dalle voci del QA. Il QA non stampa le misure di ciò che non è più un difetto: il «dopo» in px **non è misurato** (autorizzato solo `qa:lingua-layout`, niente scatti), salvo la tendina delle creature, che resta in elenco come bersaglio basso (alta 40 px) e quindi ha la misura in `attuali.json`: **486×40 → 267×40** a 375.
- `white-space` sopra i 640 px sul pulsante dell'editor: prima lo teneva su una riga lo stile in linea, ora lo fa `.btn` (`components.css`); in `gm-monsters.css` e `gm-mobile.css` nessuna regola sui pulsanti dell'editor rimette `normal` (grep su `white-space`).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.spell-row .spell-row-area` | cella 80, contenuto 112/100, tagliato (A non misurata) | colonna invariata (80), testo a capo, nessun taglio per il QA; non misurato in px | già a capo (regola mobile) | invariato |
| `.cpm-tabs > button` | nessuna voce | invariato (regola solo ≤767) | larghe 44, testo 52–57, tagliato | intere, nessun taglio per il QA; non misurato in px |
| `.gm-enclib-form > .gm-encounter-field select` | nessuna voce | nessuna voce; la base flex resta il contenuto; non misurato in px | 486×40 (54…540), documento 540 | 267×40, niente scorrimento di lato |
| `.gm-add-secondary-btn` | nessuna voce | invariato (regola solo ≤640) | testo 217 in 201 | a capo, nessun taglio; non misurato in px |
| `.gm-player-link` | nessuna voce | invariato (regola solo ≤640) | 499 (47…546), documento 550 | dentro i 375; non misurato in px |

## Da ricontrollare nel browser
Voci LL attese risolte: le 9 della tabella in alto. Il QA non salva scatti delle schermate senza difetti nuovi: l'aspetto non è stato guardato a occhio.
- Scheda → Incantesimi → focalizzazione e innati. 1440: le aree lunghe («emanazione di 18 m») stanno su due righe, righe e colonne allineate. 375: schede degli incantesimi come prima.
- Scheda → Incantesimi con la finestra desktop stretta (pannello tra 710 e circa 745 px, né 1440 né 375): lì la colonna Area scende sotto i 66 px; una parola che non entra («emanazione») va spezzata su due righe e non copre il pulsante Lancia. La fascia è una stima dalle colonne della griglia, **non misurata** nel browser.
- Menu → Pacchetto personalizzato. 375 (scheda mobile): le linguette su più righe, tutte leggibili e toccabili, sotto resta spazio per l'elenco; anche Pet → linguette dei tipi. 1440: come prima.
- GM → Incontri → Nuovo incontro. 375: tendina delle creature dentro lo schermo, righe «numero / nota / Aggiungi» e pericoli ordinate. 1440 (e se capita 700–1100): campi larghi come prima.
- GM → editor dei mostri. 375: «Aggiungi danno secondario o effetto» su due righe. 1440: su una riga come prima.
- `/gm/session` senza sessione. 375: «Sei un giocatore? Partecipa…» a capo, niente scorrimento di lato. 1440: su una riga come prima.

## Non verificato
- Larghezze diverse da 1440 e 375.
- Aspetto a occhio (nessuno scatto) e misure «dopo» in px.
- `situationalNoChange`: pannello non toccato.

## Advisor
2 consultazioni.
1. Prima del codice: non toccare soglie e minimi delle righe incantesimo, tenere il `title`, allargare il QA a tutte le schermate che caricano le regole toccate, niente `display` sulle linguette.
2. A lavoro committato: nessun blocco; chiesto di controllare `MAPPA-APP.md` e il `white-space` del pulsante dell'editor sopra i 640 px, di cercare la misura «dopo» della tendina, di dare le due larghezze nelle righe «Da ricontrollare» e di lasciare com'è la fascia stretta della colonna Area. Fatto.

## Candidato strumento
Testo che sporge dalla sua cella con `overflow: visible` (parola più larga della colonna, sovrapposta alla vicina) → `qa:lingua-layout` non lo vede (conta «taglio» solo con overflow nascosto): un controllo che confronti `scrollWidth` e `clientWidth` delle celle di griglia lo troverebbe.

## Decisioni richieste
Nessuna.
