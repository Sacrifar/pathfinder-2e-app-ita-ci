# sf2-imbroglione: Magical Trickster = «Imbroglione Magico»

## Esito
Fatto (decisione dell'utente). Branch `lavoro/sf2-imbroglione`, nessun push. Spell Trickster resta «Truffatore Magico» e la sua Dedizione resta «Dedizione del Truffatore Magico».

## Cambiato (contesto letto riga per riga)
- `src/data/translations.ts` (`'Magical Trickster'`): nome del talento del Ladro → «Imbroglione Magico».
- `src/i18n/it.ts`: `rogue.magicalTricksterAddSneakAttack` («Imbroglione Magico - Aggiungi danno da Attacco Furtivo…») e `rogue.eldritchArchetypeHint` (che diceva «Magical Trickster» in inglese: «Per te Imbroglione Magico è disponibile dal livello 2»).
- `src/utils/rogueRacket.ts` (racket Eldritch Trickster, `descriptionIt`): «Truffatore Magico ha il suo prerequisito di livello ridotto a 2» è il talento del Ladro (il testo inglese dice «The Magical Trickster feat»): → «Imbroglione Magico».
- `docs/GLOSSARIO-IT.md`: riga di Magical Trickster, con la nota che Spell Trickster resta «Truffatore Magico».

## Secondo commit: il racket Eldritch Trickster = «Truffatore Mistico»
Allineato al glossario e a `translations.ts` (richiesta del coordinatore): `rogueRacket.ts` `nameIt` (era «Bruco Etereo»), `it.ts` `rogue.eldritchArchetype` («Archetipo del Truffatore Mistico») e il commento che elenca i racket (`it.ts` riga ~3816). Altre occorrenze di «Bruco Etereo» in `src` e `docs`: nessuna (grep). Test aggiunto in `imbroglioneMagico.test.ts` (rosso prima): nessun racket si chiama più «Bruco Etereo». `tsc -b` 0 errori; `src/data/i18n`, `src/i18n`, `rogue*`: 21 file / 136 test verdi.

## Letto e NON cambiato
- `feats.it.json:3239` «Dedizione del Truffatore Magico»: è la Dedizione di Spell Trickster.
- `feats.it.json:8440`: descrizione della Dedizione di Spell Trickster, il collegamento `{Truffatore Magico}` è la voce di giornale dell'archetipo.
- `feats.it.json:8948`: descrizione di un altro talento («Imbroglione Opportunista» nel testo, da Opportune Trickster, che per nome è «Imbroglione Opportuno»): non c'entra con il talento del Ladro.
- La descrizione italiana del talento stesso (`feats.it.json:6540`, id `mxO7u59ms58q7zyj`) non nomina il proprio nome: nulla da cambiare. Altri talenti che lo nominano in italiano: nessuno (grep su `src/data/i18n`, `src/i18n`, `src/utils`, `src/components`, `src/data`).
- Documenti storici con il vecchio nome (`docs/QA-FIXES.md` righe 137 e 221, `docs/ux-reports/qa-browser-classi-2.md`, `docs/report-fix/qa-ricontrollo.md`: quest'ultimo parla della Dedizione dell'archetipo): sono report del passato, non toccati.
- `docs/HANDOFF.md` riga 46 (nota sulla collisione tra i due nomi, ora risolta): è del coordinatore, non toccata; da togliere o aggiornare.

## Test
`src/data/i18n/imbroglioneMagico.test.ts` (5, scritti prima: 3 rossi): il nome IT di Magical Trickster è «Imbroglione Magico»; quello di Spell Trickster Dedication resta «Dedizione del Truffatore Magico»; i due nomi sono diversi e Opportune Trickster resta «Imbroglione Opportuno»; le due stringhe dell'interfaccia; il racket Eldritch Trickster.

## Comandi (3 fork)
- `tsc -b` 0 errori.
- `vitest`: `src/data/i18n` (incluso `nomiDuplicati`) e `src/i18n`: 14 file / 89 test verdi; `rogue`, `translation`, `glossar`, `generalActiveFeats`, `classSimpleFeats`: 16 file / 194 test verdi.
- `check:delegato`: vedi il messaggio al coordinatore.

## Non verificato
Nessun controllo nel browser.

## Da ricontrollare nel browser
- Scheda del Ladro (racket Eldritch Trickster): il suggerimento dell'archetipo dice «Imbroglione Magico»; il browser dei talenti mostra «Imbroglione Magico» per il talento di livello 4; la spunta sul tiro dell'incantesimo e la riga nel pannello dell'Attacco Furtivo dicono «Imbroglione Magico».

## Lezione nuova / Candidato hook
Nessuna.

## Advisor
Non consultato (modifica di soli nomi, brief preciso).
