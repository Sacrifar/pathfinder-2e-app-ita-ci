# Testi creature 2a (Monster Core 2 e Bestiary): descrizioni

Sotto-lotto 2a del lotto 2 (`docs/report/lotti-testi-creature.md`). Branch `claude/testi-creature-2a`.

## Esito

Tradotte tutte le **149 descrizioni** (4 file), nessun testo di capacità (il lotto 2a non ne ha). Il sotto-lotto è chiuso: `"a"` in `chiusi` di `src/data/i18n/creature-text-lots/lotto-2.json`.

| File | Voci | Commit |
|---|---|---|
| `n2a-01.it.json` | 43 | un commit |
| `n2a-02.it.json` | 41 | un commit |
| `n2a-03.it.json` | 48 | un commit |
| `n2a-04.it.json` | 17 | un commit |

Testi ripetuti (shade, spiriti domestici, sahkil, nephilim, libellule, tripkee, leoni di pietra, elementali) tradotti in modo identico in tutte le voci.

## Scelte di resa (regole 1-10 rispettate)

- Misure in metri e chili (5 ft = 1,5 m; 30 lb = 15 kg; 2 ft = 60 cm; 150 lb = 70 kg; 28 in = 70 cm).
- Piani e luoghi: Universo, Primo Mondo, Sfera Interna/Esterna, Ossario, Oltretomba, Piano Materiale/Etereo, Piano del Fuoco, Piani Elementali, Fucina della Creazione, Fratture Esterne, Terre Oscure, Mare Cieco, Impossibile Regno di Jalmeray. Restano in originale: Abaddon, Axis, Maelstrom, Dark Tapestry, Elder Mythos, Earthfall, Medina Mudii'a e i nomi propri.
- Nomi delle creature dalle tabelle esistenti (`creatures-summon.json`); i nomi che non vi compaiono sono lasciati in originale (shikigami, kami, shokasura, domovoi, draugr, kappa, kitsune, leprechaun, incutilis, d'ziriak, myceloid ecc.).
- Chiusura: shade, sahkil, velstrac, div, grioth, nephilim, aphorite, ganzi, vishkanya restano in originale (invariabili al plurale).

## DA DIRE (nuovi termini: inglese → proposta)

- Great Beyond → **Grande Aldilà** (corretto dopo la revisione; Material Plane = **Universo**)
- geniekin → **discendenti dei geni** (singolare «discendente dei geni»)
- Dominion of Flame → **Dominio della Fiamma**
- Dreamlands → **Terre dei Sogni**
- Sightless Sea → **Mare Cieco**
- Cocytus (settimo strato dell'Inferno) → **Cocito** (deciso dal coordinatore); fey → **fata/fate/fatato** (seconda revisione)
- Grand Sarret Conservatory: lasciato in originale (organizzazione: la traduce la PR #539, se traducibile)
- Red Mantis Assassins → **Assassini della Mantide Rossa** (da glossario)
- «unkindness» (stormo di corvi imperiali): spiegato nel testo («malevolenza») e lasciato in inglese
- Reliquie in prosa: ghoul-cane (dog-ghouls), decapitati (beheaded), carbonchio, abitanti del profondo (deep ones), Primi Cavalieri dell'Apocalisse (First Apocalypse Riders), «piante topiarie» → topiario, balani (barnacles), in frega (spawning)

## Comandi eseguiti

- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: 27 passati.
- `npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts`: 7 passati (con `--poolOptions.forks.maxForks=2` la config isolata dà «options.minThreads and options.maxThreads must not conflict»).
- `npm run test:guardie -- --skip-audit`: principale ROSSO con 2 test. (1) `glossarioVietati`: 8 termini miei («miglia», «negromante», «status»), corretti (chilometri, necromante, rango) e riverificato verde. (2) `loadSites.test.ts`: `utils/creatureTextLotsExtract.ts` chiama `loadContentTranslations()` fuori dalla lista ammessa; il file è del commit base 75a0f4a57 (script di estrazione), **non mio, non toccato**: da sistemare dal coordinatore (aggiungerlo alla lista o cambiare la chiamata). Isolati: verdi.

## Non verificato

- Suite completa, `tsc -b`, lint, audit effetti: in CI/dal coordinatore.
- Nessuna verifica a occhio nel browser.
- Non riletto parola per parola contro il manuale: le traduzioni sono fedeli all'inglese ma i dubbi di resa sono nella lista «DA DIRE».

## Da ricontrollare nel browser

- Modale di una creatura del lotto 2a in italiano (es. Draugr, Kappa, Shade (Heaven), Ovinnik, Stone Lion): testo lungo che va a capo senza tagli.

## Lezione nuova / candidati

- Lezione nuova: `docs/lezioni/test.md` — `vitest.isolated.config.ts` non accetta `--poolOptions.forks.maxForks=2` (errore minThreads/maxThreads): lanciarlo senza il flag.
- Candidato hook: «vitest --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2» → rimedio: togliere il flag.
