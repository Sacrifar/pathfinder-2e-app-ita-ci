# Lotto 2U «difetti del QA con login dell'ondata 2» — brief AA

## Esito
Fatto: i sei difetti (DIF-1…DIF-5 e FL-4 di `docs/report/qa-ondata2.md`, PR #400) sono corretti e rimisurati nel browser a 1440 e 375.
Branch `claude/fix-2u-qa` da `origin/lavoro/migliorie-6` (93307737d). Commit del codice: 5b0930880. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/401 (CI non lanciata).
Nessuna stringa nuova, nessun nome italiano nuovo, nessuna regola di gioco coinvolta. Nessun elenco `src/audit/*.known.ts` toccato.
`docs/audit/lingua-layout-noti.json` **non toccato**: lo abbassa il coordinatore.

**Voce LL attesa risolta:** `browse-equip@375|parola-spezzata|h3.card-title` (n 6, media). È l'unica: gli altri stati non sono nel catalogo di `qa:lingua-layout`.

## Difetti: causa, fix, prima → dopo
| Id | Causa | Fix | Prima → dopo (misura nel browser) |
|---|---|---|---|
| DIF-3 media, 1440 | la cella del nome è `nowrap` + `overflow: hidden`; il testo con l'oggetto e i suoi numeri non andava mai a capo | `desktop.css`, da 768 px: va a capo la cella delle sole righe con `.custom-item-hint` | cella di 220 px, contenuto 358 / **482** / 323 / 374 px → contenuto 220 in tutte e quattro; «Attacco incantesimo +7 · CD incantesimo 17» si legge |
| DIF-5 media, 375 | le etichette stanno di fianco al nome e non si stringono (`flexShrink: 0` in linea) | `browse-page.css` (≤767): etichette sotto il nome; `ContentBrowser.tsx`: riga di 84 px (posto di 92) sotto i 768 px | nome in 67 px («Fioriture…») e 126 px («Srikalis…»), tagliati → 318 px, interi |
| DIF-1 bassa, 1440 | `.attack-btn` (`desktop.css`, tasti compatti delle carte arma) fissa `height: 28px` anche nella finestra dei dadi | `components.css`: il primo attacco degli incantesimi ha `height: auto; min-height: 28px` | tasto 119×28, testo di 36 px in 26 → 119×48, niente taglio |
| DIF-2 bassa, 375 | griglia a 2 colonne: il blocco −5 / −10, largo 2, andava a capo e lasciava la cella accanto vuota | `components.css` (blocco ≤768 dei dadi): il primo attacco prende tutta la riga | 154×44 + cella vuota (testo 49 px in 42) → 316×44, poi blocco e quattro tasti in 2×2 |
| DIF-4 bassa, 375 | rango, nome e tratti sulla stessa riga: al nome restavano 20-60 px | `esoteric-polymath.css` (≤767): i tratti su una riga propria | **18 nomi spezzati su 50** («Confo / ndere») → 0; nome di «Agitare» 54 → 247 px |
| FL-4 bassa | il dettaglio di Sfoglia scriveva il numero grezzo | `localizeMeta` (`browseData.ts`) usa `formatAmount` e `formatBulk`; tolto il caso a parte in `BrowseItemDetailModal.tsx` | Torcia «0.01 mo», «0.1» → «0,01 mo», «L» |

FL-4 vale anche per la ricerca rapida e il Bigino del GM, che usano lo stesso corpo di dettaglio (`BrowseItemDetailBody`). Un Ingombro 0 ora si legge «-», come nell'equipaggiamento della scheda.

**Controllo largo di DIF-5 (375):** la riga più alta vale per tutta la lista virtuale, quindi ho scorso le sette categorie con quella lista. Nessun titolo tagliato e nessun contenuto fuori riga, per nomi distinti: equipaggiamento 6002, talenti 6484, incantesimi 2036, azioni 600, divinità 483, retaggi 357, condizioni 43. Stirpi, classi e background usano un'altra lista, non toccata.

## File
| File | Cambio |
|---|---|
| `src/styles/desktop.css` | regole `.spell-row .spell-row-name:has(.custom-item-hint)` e del figlio `.spell-name-text`, in `@media (min-width: 768px)`. La regola base `.spell-row-name` resta `nowrap` |
| `src/styles/components.css` | due regole su `.weapon-actions-grid:has(> .spell-map-group) > .attack-btn` (armi e impulsi non hanno quel blocco: invariati) |
| `src/styles/esoteric-polymath.css` | blocco `@media (max-width: 767px)` sotto `.spell-browser-panel` |
| `src/styles/browse-page.css` | blocco ≤767: riga in colonna; il titolo passa da `overflow-wrap: anywhere` a `break-word` |
| `src/components/browse/ContentBrowser.tsx` | altezza di riga 92 sotto i 768 px (`useMediaQuery`), 64 da lì in su |
| `src/components/browse/browseData.ts`, `BrowseItemDetailModal.tsx` | prezzo e Ingombro formattati in `localizeMeta` |
| `qaOndata2.css.test.ts`, `ContentBrowser.rowHeight.dom.test.tsx`, `browsePriceBulk.test.ts` | test nuovi (7 + 2 + 3 casi) |

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- `qa:lingua-layout -- --solo` **prima** (`browse-equip`, `sfoglia-dettaglio`, `incantesimi-innati`, `polimata-esoterico`): verde. Delle voci trovate, una riguarda questi difetti (`browse-equip@375|parola-spezzata`).
- `qa:lingua-layout -- --solo` **dopo** (le quattro più `sfoglia-talenti`, `incantesimi`, `incantesimi-focalizzazione`, `incantesimi-pulsanti`, `incantesimo-browser`, `incantesimo-dettaglio`, `scheda-rituali`, `attacchi`, `impulsi`, `gm-cheatsheet`, `gm-barra-telefono`; 29 schermate@larghezza): **verde**, 0 nuove, 0 aumentate, 1 risolta, 0 ridotte. Mai `--abbassa` né `--aggiorna`.
- Il QA non apre gli stati dei difetti: li ho misurati a 1440×900 e 375×812 con un server di sviluppo di questo worktree (configurazione `dev-lotto5`, porta 5195, senza login) nel pannello browser. Il brief autorizzava solo `qa:lingua-layout --solo`: questa è una prova in più, in locale. **Attenzione:** le mie schede di prova hanno sovrascritto la chiave `pf2e-characters` di `http://localhost:5195` e a fine giro ho tolto l'intera chiave. Non ho letto prima che cosa contenesse (porta usata in passato per i lotti): non so se c'erano schede. È rimasta impostata `pf2e-language` = `it`. Le porte 5181 e 5182 non sono state toccate.
- Vitest mirato (`src/styles/`, `src/components/browse/`, `itemSpellStats` e `wandDetail`): 16 file, 71 test verdi; con i test di Sfoglia anche `spellHealingLabel` verde.
- test:guardie: verde, 212 s (63 + 12 + 1 file di test).
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del diff>"`, senza `--audit`: **VERDE** (11 file; `tsc -b` 0 errori, eslint 0 problemi su 6 file, fixture QA e 4 file di test dei file cambiati verdi). Un avviso: stile in linea sulla riga di `ContentBrowser.tsx` (c'era già; cambia solo l'altezza, che serve anche alla lista virtuale). Un primo lancio senza `--base`, dopo il commit, aveva controllato 0 file: non vale.
- `npm run lint`: 0 errori, 62 avvisi (tetto 62).
- `audit:effects` (2 worker, da solo): verde, 64 file, 695 test passati e 5 saltati, 849 s; nessun file riscritto, nessun elenco noto da abbassare. Prima, ricerca in `src/audit` dei testi e delle funzioni cambiate: nessuna voce li cita.
- Altri lettori: `localizeMeta` senza traduzione la chiamano solo i test; `ContentBrowser` è montato solo da `BrowsePage` (quindi la riga alta e il layout in colonna vanno sempre insieme).

## Checklist
1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a., pannello non toccato.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, ogni difetto misurato nella sua larghezza; le regole di una larghezza sono dentro il loro `@media`, tranne DIF-1 (vale ovunque, provata a 1440 e 375).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì.
13. Estensione ad altri oggetti: DIF-3 copre tutte le righe col nome dell'oggetto (concessi da oggetti, innati da oggetto, bacchette rotte).
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: prezzo e Ingombro di Sfoglia passano da `localizeMeta`; nessun valore cambiato.
16. Collisioni e doppioni: selettori nuovi con contenitore proprio, nessuna classe base ridefinita.

## Test visti rossi prima del fix
- `browsePriceBulk.test.ts`: 3 casi su 3.
- `qaOndata2.css.test.ts`: 7 casi su 7 (DIF-3 due, DIF-1 e DIF-2 due, DIF-4 uno, DIF-5 due).
- `ContentBrowser.rowHeight.dom.test.tsx`: il caso del telefono; quello da 768 px in su era verde anche prima (controlla che nulla cambi).

I test CSS leggono le regole (jsdom non fa layout): la prova di ciò che si vede sono le misure qui sotto.

## Misure CSS
Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»). Nessun `!important`, nessuno stile in linea nuovo (cambia solo il valore di quello che c'era nella riga di Sfoglia).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.spell-row .spell-row-name` con oggetto | 220×20, contenuto 323-482, tagliato | 220×33 (Gate Attenuator 220×50; riga alta 54 e 71) | a capo (regola mobile) | invariato (regola da 768 px) |
| primo `.attack-btn` dell'incantesimo | 119×28, testo 36 in 26 | 119×48 | 154×44, cella accanto vuota | 316×44 |
| `.browser-spell-item .spell-name` | non misurato | invariato (regola ≤767) | largo 54 (esempio «Agitare») | largo 247 |
| `.content-browser-row` | alta 56 | 56 (invariata, test DOM) | 343×56, titolo largo 67-126 | alta 84, titolo largo 310-318 |

## Da ricontrollare nel browser
Con login, o con il catalogo di QA quando avrà gli stati.
- Incantesimi innati → «Concessi da oggetti», 1440: attacco e CD del Gate Attenuator e CD del Berretto del Trovatore interi. 375 e stampa: come prima.
- Finestra dei dadi di un incantesimo con attacco, 1440: «Attacco incantesimo (+N)» intero. 375: primo tasto su tutta la riga, nessuna cella vuota.
- Polimata esoterico → Libro → «Aggiungi», 375: nomi per parole intere, tratti sotto. 1440: come prima.
- Sfoglia → Divinità («Fioriture», «Srikalis») ed Equipaggiamento (rune e «Potenziamento dell'Arma (+4)»), 375: nomi interi, etichette sotto. 1440: come prima.
- Sfoglia → Equipaggiamento → Torcia: «0,01 mo» e «L»; stessa cosa nella ricerca rapida del GM.

## Non verificato
- Suite completa, `test:isolated` intera, build e CI.
- Larghezze diverse da 1440 e 375. Le righe con l'oggetto tra 768 e 1439 px non sono misurate.
- Stampa non riaperta: usa `print-sheet.css` e le sue righe, non `.spell-row`.

## Fuori lista (non corretti)
- **Polimata esoterico → «Aggiungi»: il pannello è trasparente** (media, secondo me). `.spell-browser-panel` usa `var(--desktop-bg-primary)`, variabile che nessun CSS definisce (sfondo calcolato `rgba(0, 0, 0, 0)`): il testo della finestra sotto si legge attraverso l'elenco. Visto a 375; preesistente (regola non toccata). Lo stesso nome è usato anche altrove (per esempio `.heightened-add-select`): da controllare con una ricerca.

## Candidato strumento
`qa:lingua-layout` non apre quattro degli stati di questo lotto → aggiungere al catalogo: finestra dei dadi di un incantesimo con attacco, incantesimi concessi da oggetti con numeri propri (Gate Attenuator), «Aggiungi» del Polimata esoterico, `/browse/deities`. Le voci nuove dell'elenco noto le scrive il coordinatore.

## Candidato hook
Modificare un CSS in un worktree con il dev server acceso e misurare senza riavviarlo (lezione già scritta in `docs/lezioni/dev-server-browser.md`, ripetuta: una misura «dopo» identica al «prima») → un avviso dopo ogni Edit di `.css` se un dev server del worktree è acceso: «riavvialo prima di misurare».

## Advisor
1. Prima del codice: rigenerare i dati; il QA verde su schermate che non mostrano il difetto non prova niente; non toccare la regola base `.spell-row-name`; cercare `.attack-btn` per l'altezza fissa; dare larghezza ai nomi invece di cambiare solo `overflow-wrap`; l'altezza delle righe di Sfoglia è fissata in JS. Seguito.
2. A lavoro committato: nessun rilievo su CSS e test; chiesto di completare il report, di lanciare `audit:effects`, di ricontrollare i lettori di `localizeMeta` e `ContentBrowser` e di dire con precisione che cosa è successo ai dati del server di sviluppo. Fatto.

## Decisioni richieste
Nessuna.
