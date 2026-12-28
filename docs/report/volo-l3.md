# Lotto 3 volo: effetti di volo in libreria

Base: `lavoro/k16-3b` (478efddd7). Riferimento: `docs/report/analisi-volo-talenti.md` sez. 4.3 e 6.

## Esito

Aggiunte 8 voci a `src/data/effect-library.json` (nessuna modifica al motore: i `BaseSpeed` dei file Foundry sono già letti da `recalculateSpeed`). Tutte e tre i punti del brief fatti, nessuna saltata.

| Voce | Fonte nel dato | Volo con l'effetto attivo (Umano, terra 25) |
|---|---|---|
| Wings of Air (Sylph 9) | talento | terra → 25 |
| Divine Wings (Nephilim 9) | talento | terra → 25 |
| Energize Wings (Sprite 5) | talento | 30 (selettore `fly-speed`, già letto) |
| Race the Skies | azione (`actionspf2e`) | max(20, terra): Nano 20, Umano 25, Elfo 30 |
| Blizzard Evasion | azione | 40 (+ resistenza fisica 10 / debolezza forza 10 già gestite) |
| Kishin Rage (Hungerseed 17) | talento | terra → 25 (+40 PF temporanei) |
| Ascend (mitico 14) | talento | 2 × terra → 50 |
| Juvenile Flight (Strix 5/9) | talento (nome uguale, senza «Granted by») | terra → 25; con Fledgling Flight +10 stato → 35 |

Suggerimenti: Wings of Air, Divine Wings, Energize Wings, Kishin Rage, Ascend, Juvenile Flight sono proposti da `getSuggestedEffects` a chi ha il talento. Race the Skies e Blizzard Evasion sono AZIONI (UUID `actionspf2e`): senza fonte da possedere non sono mai suggeriti, si trovano con la ricerca nel pannello effetti (come Aid, Cover…).

Nomi italiani: già presenti dai talenti (Ali d'Aria, Ali Divine, Ali Energizzate, Furia del Kishin, Volo Giovanile, Ascendere…); per le due azioni senza voce tra i talenti, `NAME_IT_OVERRIDES` in `effectLibrary.ts`: «Evasione dalla Bufera» e «Gareggiare con i Cieli» (gli stessi di `actions.it.json`).

## File cambiati

- `src/data/effect-library.json`: +8 voci (`feat-effects/effect-{ascend,blizzard-evasion,divine-wings,energize-wings,juvenile-flight,kishin-rage,race-the-skies,wings-of-air}.json`).
- `src/data/effectLibrary.ts`: 2 nomi italiani.
- `src/utils/flightEffectsL3.test.ts` (nuovo, 11 test): prove del brief (suggerimento, volo attivo, nomi italiani, pavimento 20 di Race the Skies con Nano/Elfo, Juvenile con/senza Fledgling Flight, le due azioni non suggerite).
- `src/utils/effectSuggestions.test.ts`: aggiornati i conteggi di «covers the library» (non mappati: +Blizzard Evasion e Race the Skies, 11 → 13; feat 75 → 81).
- `src/audit/loader.fidelity.audit.test.ts`: voce in `KNOWN_GAPS` per `Kishin Rage|unmapped-key|DamageDice` (vedi sotto). File fuori dall'elenco del brief, ma il brief stesso chiede di motivare lì il ratchet.

## Decisioni

- **Ratchet `loader.fidelity`**: Kishin Rage ha un `DamageDice` (+1d4 elettricità ai corni, `item:tag:hungerseed-horns`) che l'infrastruttura degli effetti non legge: ratchet 0 → 1 (`effects: 4 → 5`). Non ho alzato la baseline: l'ho motivato in `KNOWN_GAPS` (voce con «seguito», richiesto dal test). I +40 PF temporanei e il volo sono applicati; la descrizione dell'effetto dice il danno.
- Juvenile Flight: l'effetto Foundry ha predicato `not feat:fully-flighted` (Fully Flighted lo sostituisce): preservato così com'è, non toccato.

## Comandi eseguiti

- `git merge lavoro/k16-3b` (fast-forward), `npm install`, `npm run generate:pf2e-data` (worktree nuovo).
- `npx vitest run src/utils/flightEffectsL3.test.ts`: 11/11 verdi.
- `npx vitest run src/utils/activeEffects.test.ts src/utils/effectSuggestions.test.ts`: `activeEffects` 110/110 (incluso «every entry changes the sheet»), `effectSuggestions` verde dopo l'aggiornamento dei conteggi.
- `npm run audit:effects`: 17 file, 96 test verdi (ratchet `loader.fidelity` incluso, con la voce `KNOWN_GAPS` di Kishin Rage). Ha riscritto `docs/audit/archetype-testmatrix.md` e `public/assets/themes/default/*.json`: ripristinati con `git checkout --`.
- `npm run check:delegato -- --base lavoro/k16-3b --allow "<7 file>"`: VERDE (area, residui, stili, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi).

## Cosa NON è verificato

- Non nel browser: come appaiono le 8 voci nel pannello effetti (nome, durata, descrizione, ricerca delle due azioni).
- La durata degli effetti (Ascend 5 round, Race the Skies 1 minuto, ecc.) è quella del dato Foundry; non provata a schermo.
- Blizzard Evasion: resistenza/debolezza provate solo dal test generale «every entry changes the sheet» (la scheda cambia), non con valori specifici in questo lotto.
- Ascend è un talento mitico: l'effetto è attivabile da chiunque lo cerchi, il suggerimento solo con il talento.

## Da ricontrollare nel browser

1. Scheda con Strix/Fledgling Flight + Juvenile Flight (L9): pannello effetti, propone «Volo Giovanile»; attivato, Velocità volo 35 (terra 25).
2. PG con Ascend (L14): effetto «Ascendere» attivato → volo 50; durata 5 round visibile.
3. Pannello effetti, ricerca «Gareggiare» e «Evasione»: le due azioni si trovano e, attivate, danno volo 25/40 (Blizzard anche resistenza fisica 10).
4. Kishin Rage: PF temporanei 40 e volo = terra; nessun +1d4 applicato (buco noto).

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — aggiungere una voce alla libreria effetti rompe 2 test a conteggio fisso (`effectSuggestions.test.ts` «covers the library»: elenco dei non mappati e conteggi per tipo) e, se l'effetto ha una regola non letta, il ratchet `loader.fidelity` (motivare in `KNOWN_GAPS`, non alzare la baseline). Lanciare entrambi subito dopo aver aggiunto la voce.
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `npm run audit:effects` riscrive file tracciati (`docs/audit/archetype-testmatrix.md`, `public/assets/themes/default/*.json`): `git checkout --` prima del commit.
- Candidato hook: nessuno (nessun errore di comando ripetuto).
- Candidato strumento: un controllo che, dato il nome di un talento/azione, dica se l'effetto Foundry omonimo è in libreria e se sarà suggerito (oggi lo si scopre solo dai test a conteggio).
