# Brief lotto D: CD di classe con le condizioni nei modali (2026-11-13)

Coordinatore: "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`: report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Analisi: `docs/report-fix/analisi-buff.md`, caso 14 (leggi anche la decisione utente in cima: si seguono le regole per buff e debuff).

## Obiettivo osservabile
Con una condizione attiva (es. Spaventato 1) la CD di classe mostrata nei modali e nelle utilità di classe è uguale a quella della scheda (`sheetStats.ts:66-77`, che applica già `getDCPenalty`).

## Punto unico
`calculateClassDC` ([classProficiency.ts](../../src/utils/classProficiency.ts)) non applica le condizioni. Lo usano anche `characterRecalculator.ts` e `recalcDefenses.ts` per i valori salvati: lì NON vanno aggiunte condizioni (stato di gioco, non statistica salvata), e `sheetStats.ts` le aggiunge già (niente doppio conteggio).
Fix: una variante (es. `calculateClassDCWithConditions(character, …)`, nello stesso file) che parte da `calculateClassDC` e somma `getDCPenalty(keyAbility, penalità delle condizioni del personaggio)`, usata dai chiamanti che mostrano o usano la CD in gioco: `KineticistModal.tsx`, `ThaumaturgeModal.tsx`, `AlchemistModal.tsx`, `barbarianRageBlasts.ts`, `runesmithRunes.ts`, `exemplarEpithets.ts`, `rogueDebilitations.ts`, `rangerFeatEffects.ts`, `fighterStrikeModifiers.ts`, `alchemistElixirs.ts`, `alchemistPoisons.ts`, `inventorLightMortar.ts`. Controlla per ciascuno che la CD sia davvero del personaggio in gioco (non un valore salvato); se un chiamante ha già le penalità, non sommarle due volte.
Prova attesa: Cinetista con Spaventato 1 → CD nel modale = CD della scheda (1 in meno di senza condizioni); Instupidito 1 su un Taumaturgo (Car) → −1; Maldestro 1 su una classe a For → invariato; Spaventato 2 + Instupidito 1 → −2 (stato: vale la peggiore); `characterRecalculator`/`recalcDefenses` invariati.

## File
Modificabili: `src/utils/classProficiency.ts` e i chiamanti elencati sopra, con i loro `*.test.ts`. Esclusi: `src/utils/conditionModifiers.ts`, `src/utils/pf2e-math.ts`, `sheetStats.ts`, `characterRecalculator.ts`, `recalcDefenses.ts`, `SpellsPanel.tsx`, `SpellRow.tsx`, `ImpulsePanel.tsx`, `magusSpellstrikeStrike.ts`, `eldritchShotStrike.ts`, `PetsPanel.tsx` (altri lotti). Se ti serve uno di questi, finisci il resto e scrivimi.
Worktree DEDICATO (base `fix/buff-debuff`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-debuff --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-D.md` nel tuo worktree (esito, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con il branch.
