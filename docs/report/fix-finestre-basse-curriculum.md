# Finestre basse da 1024 px in su e avviso del curriculum (difetti segnalati nella #647)

## Esito
Corretti entrambi, branch `claude/fix-finestre-basse-curriculum` (base `4d74a5749`, poi unita `c07063959`). Sullo stato unito (`b1c96bf7e`) `test:guardie` e `check:delegato` sono verdi.

- **Finestre basse, colonna destra.** I blocchi sopra le linguette (CA e PF, effetti situazionali, linguette a capo) cambiano altezza col personaggio, e al corpo restava il resto: fino a 32 px (impulsi 0) col Cineta a 1024×660. Quando restano meno di 300 px la colonna prende `is-short` (`useShortColumn`) e **scorre solo lei**: pannelli e liste sono alti quanto il contenuto, le linguette restano in cima e cambiando linguetta si riparte dall'inizio. Dove lo spazio c'è nulla cambia.
- **Colonna di sinistra.** Sotto i 780 px di altezza l'elenco delle abilità (97-200 px) è alto quanto il contenuto e scorre solo la colonna. A riposo se ne vede circa quanto prima (117-181 px a 650-660), ma lo scorrimento è uno solo e arriva a tutto l'elenco.
- **Avviso del curriculum.** Corpo e colore di `.bulk-warning` (11 px, arancione); da 768 px il titolo del rango resta su una riga, e fra 768 e 1023 l'avviso va sotto (revisione della #650: la regola partiva da 1024, e fino a 1023 il titolo andava ancora a capo; la sola soglia a 768 non bastava, perché lì la testata è larga 260 px).

Scelte: a destra una misura in JavaScript e non una media query, perché nessuna soglia in altezza separa i casi buoni dai cattivi (il Chierico sta bene a 660 px, il Cineta è basso a 900). A sinistra i blocchi sopra le abilità sono quasi fissi, quindi basta la media query. In nessuna delle due colonne un'altezza minima: avrebbe messo uno scorrimento dentro un altro.

## File e comportamento
- `src/hooks/useShortColumn.ts` (nuovo): `is-short` e ritorno all'inizio del contenuto al clic su una linguetta.
- `src/components/desktop/DesktopCharacterLayout.tsx`: collega l'hook alla colonna destra e alle linguette.
- `src/styles/desktop.css`: regole di `is-short` (da 1024 px), abilità (da 1024 px e altezza fino a 780), stile dell'avviso.
- Test: `DesktopCharacterLayout.shortColumn.dom.test.tsx`, `sheetShortColumn.css.test.ts`.
- Fixture `FB1-mago-curriculum-mancante-L5` (ricetta `scripts/qa/fixtures/recipes/curriculum-L5.json`).

## Convivenza con la #647
Prova di unione (`git merge-tree`) con `claude/fix-pannello-incantesimi-layout`: nessun conflitto (fatta prima delle ultime correzioni, che non toccano le sue zone). Le sue regole valgono sotto i 1024 px e sul telefono; le mie sullo scorrimento da 1024, quelle sulla testata del rango da 768 (selettori diversi dai suoi). La sua disposizione dell'avviso sul telefono e il mio colore/corpo si sommano.

## Comandi eseguiti
- `src/styles`, `DesktopCharacterLayout*`, due test di `CharacterSheetPage`, `StorageErrorNotice`: 28 file, 165 test verdi.
- `qaFixtures.test.ts`: 2502 verdi, 30 saltati.
- eslint sui file toccati: 0 errori (1 avviso `react-refresh` preesistente in `DesktopCharacterLayout.tsx`).
- test:guardie (su `b1c96bf7e`): tutto verde in 549 s (84 file principali, 12 audit, 2 isolati).
- check:delegato senza `--audit` (su `b1c96bf7e`): VERDE, compresi `tsc -b` (0 errori), eslint (4 file) e i 4 file di test cambiati. Avvisi: tre `@media` con soglie 1024/1023/780 px, diverse dallo standard 767 (volute).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `desktop.css`, che governa la scheda desktop e i suoi pannelli.
- Playwright, dev server mio sulla porta 5197. Fixture: DC2 (Guerriero/Mago), DC1 (Mago/Chierico), G-chierico, G-cineta; tutte le linguette e le sotto-linguette degli incantesimi, 1024×660/768/900, 1366×650, 1440×800/900.
- «area» = altezza di `.main-content-area`. Nei casi bassi scorre la colonna (alta 558 a 660, 666 a 768, 602 a 650): fra parentesi i px visibili sotto le linguette dopo aver scorso. **A riposo, prima di scorrere, la parte visibile del contenuto è quella di prima**: cambia che si scorre tutta la colonna.

| elemento | finestra | prima | dopo |
|---|---|---|---|
| DC2, lista incantesimi | 1024×660 | 70 | colonna che scorre (469) |
| DC2, lista incantesimi | 1024×768 | 178 | colonna che scorre (577) |
| DC2, area | 1366×650 | 250 | colonna che scorre (551) |
| DC2, area | 1024×900 / 1440×800 / 1440×900 | 384 / 420 / 520 | 384 / 420 / 520 |
| DC1, lista incantesimi | 1024×660 | 127 | colonna che scorre (469) |
| DC1, area | 1366×650 / 1024×768 | 323 / 349 | 323 / 349 |
| G-cineta, impulsi | 1024×660 / 768 / 900 | 0 / 47 / 179 | colonna che scorre (431 / 539 / 671) |
| G-cineta, impulsi | 1366×650 | 132 | colonna che scorre (513) |
| G-cineta, area | 1440×800 / 1440×900 | 314 / 414 | 314 / 414 |
| G-chierico, area | 1024×660 / 1440×900 | 370 / 702 | 370 / 702 (mai bassa) |
| abilità DC2, visibili a riposo | 1024×660 / 1366×650 | 161 / – | 181 / 225, un solo scorrimento |
| abilità Cineta, visibili a riposo | 1024×660 | 97 | 117, un solo scorrimento |
| abilità | 1024×900 / 1440×900 | 401 / 455 | 401 / 455 |
| scorrimento laterale | tutte | 0 | 0 |
| avviso del curriculum (L×A) | 1440 | 531×24, 16 px | 365×17, 11 px arancione |
| titolo del rango / avviso | 1024×768 | 112×49 / 275×72 | 171×19 / 200×50 |
| titolo del rango / avviso (FB1) | 768×900 | 112×49 / 63×132, testata che sporge (288 su 260) | 171×19 / 228×33, nessuna sporgenza |
| titolo del rango / avviso (FB1) | 1023×768 | 123×33 / 263×33 | 171×19 / 483×17 |
| titolo del rango / avviso | 375×812 | 54×86 / 168×96 | 71×53 / 151×50 |
| colonne e pannelli | 375 | scheda del telefono | invariata (`.desktop-content` non esiste) |

A 375 il titolo resta stretto su questo branch: lo sistema la #647, che mette l'avviso sotto.

Verificato anche a 1024×660: la rotella sopra la lista scorre la colonna; da scorsi si clicca un'altra linguetta e il contenuto riparte dall'inizio, anche per i pannelli caricati al momento; chiudendo il pannello situazionale la colonna torna com'era.

## Test visti rossi prima del fix
- `DesktopCharacterLayout.shortColumn.dom.test.tsx` › «con meno di 300 px…», «un pannello in alto che cresce…», «da scorsi, cambiando linguetta…» (gli altri due casi chiedono che nulla cambi, quindi erano già verdi).
- `sheetShortColumn.css.test.ts` › tutti i 7 casi (i due sulla testata da 768 rivisti dopo la revisione).

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe EN/IT: n.a. (nessun testo nuovo).
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: nessuna riga nuova; la sua altezza è ciò che l'hook misura.
7. Dati calcolati non salvati: sì, `is-short` è solo stato a schermo.
8. Desktop e mobile: sì, misure sopra.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: sì.
13. Estensione ad altri oggetti: la regola vale per ogni linguetta; provate tutte quelle di 4 fixture.
14. Test dell'area: stili, layout e pagina della scheda, avviso di salvataggio.
15. Altre strade: pannelli con scorrimento proprio (incantesimi, anche seconda classe, e impulsi); gli altri crescono già col contenuto; nessun altro `position: sticky` nella scheda.
16. Collisioni: `is-short` non era usata altrove.

## Advisor
2 consultazioni. La prima: un solo scorrimento come la #647, avviso misurato con uno stato vero. La seconda: tolto il minimo sulle abilità (scorrimento annidato) e corretto il cambio linguetta da scorsi.

## Da ricontrollare nel browser
1. `DC2-guerriero-mago-L5`, 1024×660: linguetta Incantesimi → rotella sulla lista: scorre tutta la colonna fino all'ultimo rango; le linguette restano in cima; clic su «Azioni»: si vede l'inizio delle azioni.
2. `G-cineta-scudi-frantumati-L12`, 1024×660: linguetta Impulsi → gli impulsi si vedono e si scorre fino in fondo; nella colonna di sinistra uno scorrimento solo arriva all'ultima abilità.
3. `DC2-guerriero-mago-L5`, 1440×900: nessuna differenza (CA e linguette fisse, scorre solo la lista).
4. `FB1-mago-curriculum-mancante-L5`, 1024×768 e 1440×900: linguetta Incantesimi → accanto a «Rango incantesimo 1» (su una riga) l'avviso arancione «Uno slot di questo rango deve contenere un incantesimo di curriculum».

## Non verificato
Inglese; condizioni e buff attivi (l'hook li misura, provato solo nel test); tablet con tocco reale; fra 768 e 1023 nel browser solo la testata del rango (lo scorrimento della colonna lì è della #647); suite completa, audit, build; il browser dopo l'unione della base.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/dev-server-browser.md` — le ricette di `derive-fixture.mjs` usano percorsi relativi a `fixtures/`.
- Candidato hook: Vite ha servito più volte file vecchi dopo una modifica → dopo ogni modifica riavviarlo e controllare con `curl` (già nella lista breve).
- Candidato strumento: nessun controllo vede un'area che scorre schiacciata → in `qa:lingua-layout`, segnalare i contenitori con scorrimento proprio più bassi di 200 px.
