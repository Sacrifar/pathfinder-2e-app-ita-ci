# Brief lotto E: Spirit's Wrath, selettore strike-attack, Esplosione con Dedica del Cineticista (2026-11-13)

Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`. Report e domande SOLO a questo id (SendMessage), anche appena il budget sta finendo.
Tipo: implementazione. Regole comuni: `docs/DELEGA.md` (leggilo per intero) e `docs/LEZIONI-AGENTI.md` (leggila prima, aggiornala alla fine).
Contesto: `docs/report-fix/analisi-buff.md` casi 15 e 6 (decisione utente in cima: si seguono le regole per buff e debuff). Leggi la descrizione JSON completa dei talenti prima di implementare.

## Punto 1 (bassa-media): Spirit's Wrath (Barbaro, istinto spirituale)
`src/utils/barbarianRageBlasts.ts:~66-73`: attacco = competenza marziale + For + 2, danno 4d8+Cos, senza buff né condizioni. Il testo del talento: la wisp applica al tiro per colpire e al danno i bonus e le penalità di circostanza e di stato del barbaro. Fix: buff `attack` (stato/circostanza) e penalità delle condizioni all'attacco; buff `damage` di stato/circostanza al danno. Il danno d'ira e la specializzazione restano esclusi. Usa gli helper esistenti di `conditionModifiers.ts` (non modificarlo: è di un altro lotto).
Prove: Eroismo +1 → attacco +1; Spaventato 1 → attacco −1; Inno Coraggioso (+1 stato danni) → danno +1; buff +1 oggetto all'attacco → nessun effetto (il testo parla solo di stato e circostanza).

## Punto 2 (bassa): selettore `strike-attack-roll`
`src/utils/recalcModifiers.ts:~84` converte `strike-attack-roll` in `attack`, quindi un bonus "solo ai Colpi" finisce anche su incantesimi e impulsi. Fix: selettore proprio (es. `strike-attack`) che vale sui Colpi con armi e senz'armi e non su incantesimi/impulsi/Esplosione. Controlla i punti che leggono i buff per i Colpi (grep del selettore `attack` nei calcoli dei Colpi) e aggiungi il nuovo selettore lì; se devi toccare `WeaponsPanel.tsx` o `conditionModifiers.ts`, finisci il resto e scrivimi prima. Stessa occasione: correggi il commento errato in `src/utils/classProficiency.ts:2` ("no game-data loader dependency").
Prove: una regola FlatModifier `strike-attack-roll` +1 → Colpo +1, attacco con incantesimo invariato, Esplosione invariata.

## Punto 3 (media): card dell'Esplosione Elementale con la sola Dedica del Cineticista
Dal QA: un Bardo con Kineticist Dedication non vede le card dell'Esplosione Elementale, perché `src/components/desktop/ImpulsePanel.tsx` legge l'elemento solo da `classSpecializationId`, che con la dedica non contiene il cancello scelto. Trova dove la dedica salva il cancello (scelta del talento in `character.feats[].choices`) e fai leggere l'elemento anche da lì (funzione pura testabile). Prova: Bardo L5 con Kineticist Dedication (fuoco) → elementi = ['fire'] e card presenti; Cinetista di classe invariato.

## File
Modificabili: `src/utils/barbarianRageBlasts.ts`, `src/utils/recalcModifiers.ts`, `src/utils/classProficiency.ts` (solo commento), `src/components/desktop/ImpulsePanel.tsx`, un eventuale util nuovo per l'elemento della dedica, i relativi `*.test.ts`, i tipi del selettore se servono (`src/types/`). Esclusi (altro lotto in parallelo): `src/utils/conditionModifiers.ts`, `src/components/desktop/WeaponsPanel.tsx`, `src/utils/spellRollModifiers.ts`, `src/utils/impulseRollModifiers.ts`, `src/utils/sheetStats.ts`, `src/utils/pf2e-math.ts`, `src/utils/graveSpellEffects.ts`, `src/utils/magusSpellstrikeStrike.ts`, `src/utils/eldritchShotStrike.ts`, `src/utils/damageBreakdown.ts`.
Worktree DEDICATO (base `fix/buff-seguiti`); `npm install` all'inizio; commit sul tuo branch, niente push. Chiusura: `npm run check:delegato -- --base fix/buff-seguiti --allow "<glob dei tuoi file>"` verde. Niente browser né dev server.
Lista dei passi (`update_plan`): piano completo al primo messaggio, avanzamento a ogni passo.
Report: `docs/report-fix/buff-E.md` nel tuo worktree (esito, file, comandi, non verificato, "Da ricontrollare nel browser" a 1440 e 375 px, decisioni richieste).
Fatto = test verdi con le prove sopra, `npx tsc -b` pulito, check:delegato verde, commit, report, SendMessage al coordinatore con branch e SHA.
