# B367: rimozione del modale degli innati a scelta (codice morto)

Esito: rimosso `FeatInnateSpellModal`, coperto interamente dal Plan. Nessuna funzione persa.

## Punto 1: copertura (verificata)

Funzioni del modale e dove vivono oggi, in `getFeatPlanChoices` ([featPlanChoices.ts](../../src/utils/featPlanChoices.ts) righe 403-432):

| Funzione del modale | Nel Plan |
|---|---|
| scelta della tradizione (`traditionChoice`) | slot `feat-N-tradition` (opzioni = `traditionChoice`) |
| tradizione fissa dall'esemplare draconico (`traditionFromDragonblood`) | nessun slot; `getDraconicExemplarTradition` fissa la tradizione sia nel Plan sia nel ricalcolo |
| scelta dell'incantesimo per ogni selezione (`getSpellSelections`, `filterSpellsByConfig`) | uno slot per selezione, con descrizione di ogni opzione |
| elenco filtrato dalla tradizione (`spellsFollowTradition`) | stesso filtro nell'elenco opzioni dello slot |
| nessun incantesimo ripetuto fra selezioni | `otherPicks` esclude le scelte delle altre selezioni |
| pick salvato fuori tradizione = "non scelto" (D5) | slot vuoto con `staleLabel`, `isPickOnTradition`; test `featPlanChoices.traditionStale.test.ts` |
| frequenza / rango potenziato (testo informativo) | non nel Plan; compaiono nelle righe innate del pannello incantesimi (informativo, non una funzione) |

Prova: nuovo `src/utils/featPlanChoices.innatePicks.test.ts` (4 test verdi) sui talenti del registro `innateSpellSourcesAncestry`:
- Otherworldly Acumen: slot tradizione (4 opzioni) + slot incantesimo di rango 2 comune, opzioni tutte della tradizione scelta e diverse cambiando tradizione; `select` salva nel `choiceMap`.
- Hag Magic: un solo slot con le opzioni dell'elenco fisso.
- Celestial Magic: due slot, la scelta del primo non è offerta nel secondo.
- Draconic Veil: slot tradizione presente senza esemplare, assente con `sorcererExemplar`.

Il modale non era raggiungibile: `onEditInnateSpells` (prop di `FeatBrowser`) non veniva mai passata e il modale non era montato da nessuna parte.

## Punto 2: rimozione

- Cancellati `FeatInnateSpellModal.tsx` e `FeatInnateSpellModal.test.tsx` (il test provava solo il modale; la logica D5 resta coperta da `featPlanChoices.traditionStale.test.ts`).
- Export tolto da `components/desktop/index.ts`; prop morta `onEditInnateSpells` tolta da `FeatBrowser.tsx`.
- Commenti aggiornati in `innateSpellSourcesAncestry.ts` (2) e `featChoiceParsing.ts` (1).
- i18n tolte da `en.ts` e `it.ts` (usate solo dal modale): `builder.chooseFeatSpells`, `builder.chooseInnateTradition`, `builder.traditionFromExemplar`, `builder.spellRankLabel`, `builder.noFeatSpells`, `errors.selectAllSpells`.
- CSS: in `src/styles/desktop.css` tolte le regole dedicate (`.feat-innate-spell-modal`, `-content`, `.feat-spell-description`, `.feat-spell-selections`, `.spell-selection-group`, `.selection-label`, `.selection-frequency`; nessun altro uso in `src`). Tenute `.spells-list`, `.selected-spell-preview`, `.spell-preview*` perché usate da `HeritageSpellModal` e altri. Nessun cambio di aspetto di altre schermate.

## Verifiche
- `grep FeatInnateSpellModal src` vuoto; `npx tsc -b` pulito; eslint sui file toccati pulito.
- Test: FeatBrowser, featPlanChoices, innateSpell*, archetypeLabels: 26 file, 215 test verdi.
- Non eseguita la suite completa (la lancia il coordinatore).
- `docs/EFFECTS-AUDIT.md` e `docs/report-fix/*` storici citano ancora il modale (storico, non toccato: fuori area).

## Da ricontrollare nel browser
Nessuna schermata toccata (solo CSS morto e codice non montato). Se si vuole: Plan, talento Otherworldly Acumen (retaggio/ascendenza elfo, liv. 5+): slot tradizione + incantesimo a 1440 e 375 px.
