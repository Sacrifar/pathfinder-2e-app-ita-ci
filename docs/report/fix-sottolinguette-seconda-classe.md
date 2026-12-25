# Sotto-linguette schiacciate nella linguetta della seconda classe (telefono)

## Esito
Corretto nel CSS, branch `claude/fix-sottolinguette-seconda-classe` (base f2148119b). Non provato nel browser.

**Causa:** il pannello della seconda classe è un `.spells-panel.pathbuilder-style` (`height: 100%`) dentro quello esterno. Sul telefono `.spell-subtabs` ha `overflow-x: auto`, quindi in un contenitore flex può restringersi fino a zero: il pannello alto 100% la schiacciava.

**Correzione** (`src/styles/desktop.css`):
- `.spell-subtabs`: `flex-shrink: 0`.
- `:where(.spells-panel) > .spells-panel.pathbuilder-style`: `flex: 1; min-height: 0; height: auto`.

**Doppio scorrimento:** col solo `flex-shrink: 0` il pannello annidato resterebbe al 100% e sporgerebbe dell'altezza delle sotto-linguette. Con la seconda regola prende lo spazio rimasto e scorre la sua lista, come per la prima classe.

## File
`src/styles/desktop.css`; test `src/styles/spellSubtabsSecondClass.css.test.ts` (nuovo) e un'asserzione in `SpellsPanel.secondaryClass.dom.test.tsx`.

## Comandi eseguiti
- Test CSS e `SpellsPanel.secondaryClass.dom.test.tsx`, 10 verdi; `tsc -b` ed eslint sui test toccati puliti.
- test:guardie: verde (82 file / 4637, 30 saltati; 12 / 160; 2 / 7).
- check:delegato (senza audit, base `origin/lavoro/migliorie-6`): VERDE.

## Test visti rossi prima del fix
`spellSubtabsSecondClass.css.test.ts`, entrambi i casi. L'asserzione sul DOM era già vera: fissa la struttura da cui dipende il selettore.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe EN/IT: n.a.
3. Nomi inglesi in italiano: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: regola comune; da misurare (sotto).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: sì (1: due regole, selettore verificato sul DOM).
13. Estensione ad altri oggetti: n.a.
14. Test dell'area: il pannello della seconda classe e il test CSS.
15. Altre strade: `.spell-subtabs` e il pannello annidato esistono solo in `SpellsPanel`.
16. Collisioni: il selettore nuovo non esisteva.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `desktop.css`, accanto a quelle di base, perché il pannello è comune a desktop e telefono; `:where` per non alzare la specificità.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.spell-subtabs` | non misurato: nessun browser | non misurato: nessun browser | alta 2 px (segnalato dal QA) | non misurato: nessun browser |
| pannello annidato | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
1. 375, IT ed EN, `DC2-guerriero-mago-L5`, linguetta Incantesimi: fila delle sotto-linguette alta almeno 44 px; Focalizzazione, Rituali e Innati si toccano; scorre una cosa sola.
2. 375, `DC1-mago-chierico-L5`: aprire la sotto-linguetta del Chierico; stessi controlli, fino all'ultima riga della lista.
3. 768, 1024, 1440, stesse fixture: la lista della seconda classe arriva in fondo senza doppio scorrimento (la regola annidata vale anche qui).

## Non verificato
Il layout a ogni larghezza (nessun browser, il brief non lo chiede). Suite completa, audit, build.
