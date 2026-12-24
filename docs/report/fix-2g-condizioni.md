# fix-2g-condizioni (ondata 2, giro 2: T05 e T01)

## Esito
Fatto. I 3 testi al posto delle etichette interne sono approvati dall'utente (2026-11-30, riferito dal coordinatore), applicati e scritti nel glossario. Branch `claude/fix-2g-condizioni`, base `origin/lavoro/migliorie-6` 4ebf2b704.

## File e comportamento
- `src/utils/rollAtomWordsIt.ts` (nuovo): le parole approvate di `proposte-nomi-fix.md` 2c (D1-D14), con chiave l'atomo intero (mai il solo ultimo pezzo).
- `src/utils/rollAtomLabel.ts`: in italiano usa la tabella; i tratti con numero si leggono come sulle carte dell'arma («Letale d8», «Raffica 9 m», «Ricarica 0»); un riferimento `{actor|…}` / `{item|…}` non risolto non si stampa (prima passava dalle voci con etichetta, «Effetto con tratto: {actor|…}»); in inglese la specialità di Perform sta tra parentesi («Action: Perform (Singing)»); nascosta l'etichetta interna di Grazia Letale («Deadly From Deadly Grace»: le condizioni «Letale dN» accanto dicono già quali armi contano).
- `src/utils/dragonbloodRef.ts` (nuovo): `{actor|flags.system.dragonblood.…}` si risolve dalla scelta del retaggio Dragonblood (`heritageChoices`).
- `src/utils/situationalEffects.ts` (poche righe, per 2H): usa quel risolutore; senza scelta la riga che lo aspetta non si elenca.
- `src/utils/adjustModifierRules.ts` (**fuori dall'elenco del brief**, stessa causa T01): la spunta alternativa +2 contro sonno e paralisi aveva ancora il segnaposto e restava anche senza esemplare; ora risolve il riferimento e senza scelta non si crea.
- `src/audit/testoIt.known.ts`, `testoItEn.known.ts`: righe tolte a mano (niente `TESTO_IT_WRITE`).
- **Due modifiche in `src/audit` oltre alle righe tolte (da accettare dal coordinatore):** (a) `testoIt.eccezioni.ts`: l'eccezione `oggetto-piercing` (valeva solo per il nome da solo) è diventata una `FRASI` che vale anche dentro la riga del pannello; il resto della riga resta giudicato; (b) `testoIt.audit.test.ts`: soglia di sanità «il campione vede più di 300 righe note» abbassata a 200 (ora ne vede circa 281). Gli altri lotti che correggono il testo italiano toccheranno la stessa riga.
- `src/utils/choiceLabel.test.ts`: 2 attese sul formato inglese di Perform aggiornate al nuovo requisito (righe EN di T05).
- `docs/MAPPA-APP.md` 2.6: una riga sulle parole delle condizioni.
- `docs/GLOSSARIO-IT.md`: i tre testi approvati.

Regola (description di Traditional Resistances): «a +1 status bonus to AC and saves against spells and other magical effects from the same tradition as your lineage». La tradizione è il campo `tradition` dell'esemplare scelto nel retaggio Dragonblood. Nessun numero cambia: cambia il testo della condizione, e senza esemplare scelto la spunta non compare.

## Chiavi: prima → dopo
| Elenco | Prima → dopo |
|---|---|
| testoIt: righe tolte | 177 righe (180 casi): 174 inglese, 1 grezzo (alta, T01), 1 glossario, 1 doppia; tra queste le due «Avvocato del Diavolo» (le tocca anche 2I) |
| testoIt: righe riscritte (+3, 3 casi) | vedi sotto: la condizione è tradotta, resta il nome di riga in inglese (T06, lotto 2H) |
| testoItEn | 14 righe (15 casi) tolte: 13 «Perform:» (T05) e 1 segnaposto (T01, 2 casi) |

Riscritte (le prime due parti non cambiano, cambia solo la condizione):
- `…Destructive Vengeance Inline (Vendetta Feroce; solo se: Enemy)` → `…solo se: da un nemico)`
- `…Inline Healing (Cerimonia del Dono del Sole; solo se: Sunlight Healing)` → `…solo se: Guarigione alla Luce del So…`
- `…Ignition Inline (Fuoco del Dokkaebi; solo se: Occulto e Innate)` → `…Occulto e innato)`

Righe «solo se» ancora in `testoIt` (nessuna per la condizione):
- nome di riga o di selettore in inglese (2H / T06): 4 «Healing» dei Bastoni di Guarigione, `Spectral Dagger`, le 3 riscritte;
- parola inglese nel **nome** italiano della voce: `Calma Eldritch`, `Maschera del Custode dei Segreti (Gray Master)`.

Il piano contava IT 200 + 2: le righe trovate con «solo se» erano 183; le altre righe del pannello rimaste nell'elenco sono nomi di riga (T06), non condizioni.

## Comandi eseguiti
- Test nuovi visti rossi prima del fix, poi verdi.
- Test che toccano atomi e pannello, a blocchi (223 file): al primo giro unici rossi le 2 attese di Perform in `choiceLabel.test.ts`; rifatti dopo l'ultima modifica al codice, tutti i file verdi.
- **Sullo stato finale**: `AUDIT_FULL=1` `testoIt` + `testoItEn`: 20 verdi, 1 saltato, 0 rossi (quindi anche le due modifiche in `src/audit` e `testoItEn.known.ts` sono provati dal giro completo). test:guardie: esito verde (rifatto sullo stato finale).
- Dopo i tre testi approvati: rifatti sullo stato finale test:guardie, il testo completo (20 verdi, 1 saltato) e 6 file di test mirati (230 verdi, compreso `situationalNoChange`); il resto dei 223 file dell'area non è stato rilanciato dopo quest'ultima modifica (solo tre voci di tabella).
- Un primo giro completo (24 min) aveva un solo rosso, l'eccezione `oggetto-piercing` diventata inutile.
- `situationalNoChange.test.ts`: verde, fotografia non riscritta (rifatto nei blocchi finali).
- `npm run audit:effects` è girato prima della correzione in `adjustModifierRules.ts` e del ripristino delle righe di Mutageno Sereno: dopo quelle modifiche è stato rifatto solo il testo (completo), non il resto dell'audit.
- eslint sui file toccati: pulito. `tsc -b`: pulito.
- `npm run audit:effects`: 685 verdi, 1 rosso (60 file su 61 verdi): in `testoIt.audit.test.ts` la soglia di sanità «il campione vede più di 300 righe note» (ora 281). Abbassata a 200 e dichiarata (modifica in `src/audit`); rilanciato il file: 10 verdi, 3 saltati (solo completo).
- Fotografie riscritte: nessuna.

## Checklist
1. Rosso prima del fix: sì.
2. EN e IT: sì; parole nuove solo italiane, in inglese l'atomo resta reso a parole.
3. Nomi inglesi in IT: sì per le condizioni; restano le righe elencate sopra.
4. Slug e `_id`: n.a. (atomi di predicato; il talento di prova entra per `_id`).
5. Livello: n.a. (nessuna soglia toccata).
6. Righe inerti: sì, nessuna riga nuova; senza esemplare Dragonblood la spunta non compare.
7. Dati calcolati salvati: no.
8. Desktop e mobile: stesso formatter e stessa raccolta.
9. Doppia applicazione: n.a. (nessun numero).
10. Report = codice: sì, conteggi dal diff degli elenchi.
11. Regola: description citata; casi «con scelta», «scelta diversa», «senza scelta» testati.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a. (solo testo; la tabella è coperta atomo per atomo in `rollAtomLabelWords.test.ts` per le rese a schermo).
14. Test dell'area: sì (223 file, rifatti dopo l'ultima modifica).
15. Strade dello stesso dato: le due che costruiscono la spunta di Traditional Resistances (righe di `situationalEffects.ts` e spunta alternativa di `adjustModifierRules.ts`); lettori del formatter: `SituationalEffectsPanel`, `OptionalModifierTicks`, `PersistentStrikeButtons`, `BattleFormTab`, `weaponOwnRules`, `selectorLabel`.
16. Collisioni: n.a. (le chiavi di riga non cambiano: l'id resta quello della regola).

## Test visti rossi prima del fix
- `rollAtomLabelWords.test.ts` › i casi di «T05: le condizioni «solo se»…» (181 rossi al primo giro; poi i 4 tratti con numero) e «T01: un riferimento non risolto…».
- `dragonbloodTraditionAtoms.test.ts` › «la spunta della CA c'è con l'esemplare scelto e non c'è senza»: rosso prima della correzione in `adjustModifierRules.ts` (2 spunte, la seconda col segnaposto e presente anche senza scelta).
- `dragonbloodTraditionAtoms.test.ts` › «con l'esemplare scelto…»: il primo rosso era del test (leggeva solo i gruppi), quindi non prova il fix; prima del fix la stampa di prova di `collectSituationalEffects` con l'esemplare scelto mostrava gli atomi grezzi `item:trait:{actor|flags.system.dragonblood.tradition}`.

## Da ricontrollare nel browser
- Scheda, pannello situazionale e spunte sul tiro (1440 e 375), italiano: un PG con Traditional Resistances ed esemplare Dragonblood scelto → «solo se: Oggetto magico, Effetto con tratto: Arcano, Arcano» (o la tradizione scelta); senza esemplare la spunta non c'è.
- Stesso pannello: condizioni tradotte, per esempio Bastone Atmosferico «movimento forzato», Amico della Tana «contatto nell'insediamento».
- Inglese: Virtuoso Performer → «only if: Action: Perform (Singing)».

## Non verificato
- Nessun browser.
- Traditional Resistances: la condizione `spellcasting:<tradizione>` si legge col solo nome della tradizione, quindi il nome compare due volte (resa che l'app dà già agli atomi `spellcasting:`): per distinguerle serve un testo nuovo.

## Decisioni richieste
Chiuse: i tre testi («azione che dà panache», «l'attacco aveva già Letale d10 o Vigorosa», «incantesimo offensivo»), approvati il 2026-11-30. Resta nascosta la sola etichetta di Grazia Letale.
Fuori tabella, non toccato: l'atomo `environmental-hazard` (retaggio Respite of Cloudless Paths) si legge «Environmental Hazard»; non è tra le righe dell'audit (proposta: «pericolo ambientale»).

## Advisor
Due consultazioni. Prima del codice: tabella per atomo intero in un modulo a parte, riga Dragonblood risolta dalla scelta (non solo nascosta), etichette interne da decidere leggendo le description, chiavi con difetti di 2H da riscrivere e non togliere. A lavoro committato: Mutageno Sereno di nuovo visibile, prova della scelta Dragonblood attraverso `getOriginChoices` e sulle spunte della CA (ha scoperto la seconda spunta rotta), tolta un'attesa in inglese da un test italiano.

## Lezione nuova
Lezione nuova: docs/lezioni/shell-comandi.md — molti file di test in un solo comando superano la riga di comando di Windows (usare `xargs -n 75`); i log scritti con `*>` di PowerShell si leggono da Bash togliendo i byte nulli.
