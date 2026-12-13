# SF2-UX L12 — Nomi dei privilegi di stirpe (S17, S25, D9)

Branch: `lavoro/sf2-ux-l12` (da `lavoro/seguiti-finali-2`). Report a Coord-A.

## Esito
Fatto tutto, nessun elenco residuo.

- **Scansione (passo 1)**: 56 privilegi in `src/data/pf2e/ancestry-features/*` (categoria `ancestryfeature`). Prima: 4 in `ancestryFeatureTranslations`, 1 («Land on Your Feet») anche in feats; i restanti **52 senza `nameIt`** (il ripiego `getContentNameIt('feat', …)` non ne copriva nessuno). Erano ≤ 60, quindi tradotti tutti.
- **S17**: aggiunte 52 voci a `ancestryFeatureTranslations` ([translations.ts](src/data/translations.ts)). Coboldo: Bite = Morso, Draconic Exemplar = Esemplare Draconico, Draconic Benefactor = Benefattore Draconico. Le omonimie di stirpi diverse portano la stirpe tra parentesi (come i nomi Foundry): «Ali (Draghetto)», «Corna (Minotauro)», «Corna (Sarangay)», «Zanne (Nagaji)», «Idratazione (Marinide)», «Costruito (Bambola)».
- **S25**: «Ultimate Polymath» → «Poligrafo Supremo» (translations.ts); `esotericPolymath.title` → «Poligrafo esoterico» ([it.ts](src/i18n/it.ts)); «Impossible Polymath» → «Poligrafo Impossibile» ([feats.it.json](src/data/i18n/feats.it.json)). Scelta del delegato (modificabile): «Poliedrico» usciva dalla famiglia; «Poligrafo Impossibile» la completa con Eclettico/Esoterico/Supremo.
- Glossario: nuova sezione in [GLOSSARIO-IT.md](docs/GLOSSARIO-IT.md) con tutti i termini nuovi.

## File
`src/data/translations.ts`, `src/data/i18n/feats.it.json`, `src/i18n/it.ts`, `docs/GLOSSARIO-IT.md`, nuovo test `src/data/ancestryFeaturesIt.test.ts`. Non toccato `src/data/pf2e/`.

## Prove (test nuovo, 6 test, verdi)
- copertura: ogni nome in `ancestry-features` ha `nameIt` (whitelist vuota, con controllo che le voci future abbiano un motivo);
- nessun nameIt uguale all'inglese;
- Coboldo: Bite → «Morso» (≠ «Bite»), Exemplar e Benefactor tradotti;
- scansione: nessun nome IT (privilegi, titolo pannello, famiglia Polymath) contiene «Polimath»/«Polimatta»/«Poliedrico»; nomi della famiglia coerenti.

## Comandi
- `npx vitest run src/data/ancestryFeaturesIt.test.ts src/data/ancestryLevelFeaturesIt.test.ts src/data/i18n` → 6 file, 33 test verdi (incluso `nomiDuplicati`).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → VERDE (tsc 0 errori, eslint 0; area saltata perché senza `--allow`).

## Non verificato
- Suite completa (compito del coordinatore). Traduzioni scelte senza manuale italiano (non ufficiali); non ho riletto i testi dei manuali: nomi coerenti con termini già in app (Esemplare = classe, Scurovisione, Marinide, Draghetto…). Possibili da rivedere: «Ignaro delle Emozioni», «Magiofago», «Repulsione» (Revulsion), «Occhi sul Dorso».
- Il tratto «Spellshape» (S26) non era nel brief: non toccato.

## Da ricontrollare nel browser
- Scheda di un Coboldo, lingua IT: i nomi dei privilegi di stirpe (piano livelli / dettaglio) mostrano «Morso», «Esemplare Draconico», «Benefattore Draconico»; stesso controllo per un Marinide/Minotauro (parentesi).
- Un Mago con Poligrafo Esoterico, lingua IT: titolo del pannello «Poligrafo esoterico».

## Correttivo (2026-11-18, decisione del coordinatore)
- La famiglia Polymath si chiama come la musa: «Polimata» (sostituisce «Poligrafo» di D9): Polimata Eclettico / Esoterico / Supremo / Impossibile; `esotericPolymath.title` = «Polimata esoterico». File: `translations.ts` (Ultimate), `feats.it.json` (Eclectic, Esoteric, Impossible + descrizione `yaxf1Tpk5iwPCSpW` che citava «Poligrafo Esoterico»), `it.ts`. Nessun altro «Poligrafo» in `src` (grep su tutto `src` esclusi i dati pf2e).
- Head Gem = «Gemma della Fronte» in `translations.ts` e `equipment.it.json`; «Occhi sul Dorso» → «Occhi Dietro la Testa»; «Percezione Empatica» → «Senso Empatico».
- Prove in `ancestryFeaturesIt.test.ts`: nessun nome IT contiene /poligraf|polimath|polimatta|poliedric/i; Esoteric Polymath = «Polimata Esoterico»; `getAncestryFeatures().length >= 55` (il brief diceva 56, ma il loader ne restituisce 55 = file json in `ancestry-features` senza `_folders.json`; il «56» del primo report era un conteggio con `_folders.json`; soglia messa a 55); nomi Head Gem / Eyes in Back / Empathic Sense. Glossario aggiornato.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: un test di copertura per ogni tabella `*Translations` di `translations.ts` rispetto ai dati sorgente (qui fatto solo per `ancestry-features`; stesso schema possibile per heritages e class-features).
