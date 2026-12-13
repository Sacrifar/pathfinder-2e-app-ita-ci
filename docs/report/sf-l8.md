# SF-L8 regole di volo, CA e sotto-scelte

## Esito
COMPLETO: punti 1, 2 e 3 fatti con test.
Branch `lavoro/sf-regole` (da `lavoro/strumenti-test` 3163d3c69). Commit: `607435cc5` + test conteggio (punto 1), `72f8896c2` (punto 2). Nessun push. `check:delegato` NON ancora lanciato (da fare a chi chiude).

## File e comportamento

### Punto 1: Volo Incerto 7,5 m contro Volo Giovanile 10,5 m — CORRETTO
- Testo remaster (PF2e_LO 24 Cheliax, Infernal Inheritance, «Juvenile Flight» talento 5, prerequisito Fledgling Flight): «The fly Speed you gain from Fledgling Flight increases to 25 feet» (= 7,5 m). Fledgling Flight (1): «You Fly. If you don't normally have a fly Speed, you gain a fly Speed of 15 feet for this movement» (4,5 m; una volta per round, non una Velocità persistente).
- L'«Effect: Juvenile Flight» in `feat-effects/effect-juvenile-flight.json` (OGL, `remaster: false`, Lost Omens Ancestry Guide) è la versione PRE-remaster, talento di 9° livello «frequency once per day… fly Speed equal to your land Speed… +10-foot status bonus if you have Fledgling Flight» (Ancestry Guide, p. ~Strix, righe 9747-9755 del txt): con terra 25 dà 35 ft = 10,5 m. Il talento Remaster (25 ft) e l'effetto vecchio (35 ft) quindi non sono in contraddizione di dati ma di VERSIONE: l'app proponeva l'effetto vecchio dal talento Remaster (nome uguale) e attivato dava volo persistente 35 ft.
- Valori giusti: Volo Incerto 15 ft (4,5 m) per quel movimento; con Volo Giovanile Remaster 25 ft (7,5 m). Il 10,5 m era l'effetto pre-remaster, sbagliato per questo talento.
- Fix: `errataSystem.ts` (`LEGACY_VERSION_EFFECTS` + `isLegacyVersionEffect`, nota extra `effects.note.juvenileFlightLegacy` in en/it); `effectSuggestions.ts` `getEffectSourceRule` non mappa più l'effetto (non è più suggerito dal talento). L'effetto resta in libreria, attivabile a mano, con nota «versione pre-remaster».
- Test: `flightEffectsL3.test.ts` (Juvenile Flight Remaster non propone l'effetto; nota presente; senza effetto nessun volo persistente; il calcolo manuale 25/35 resta coperto), `effectSuggestions.test.ts` (elenco non mappati +1, conteggio feat 81→80).
- Non fatto: mostrare i 25 ft (7,5 m) di Volo Incerto con Volo Giovanile Remaster come numero sulla scheda (nessun campo «velocità del movimento Volo Incerto» esiste; si legge nel testo del talento). Decisione di design se lo si vuole.

### Punto 2: campo CA sull'Esplosione Elementale — CORRETTO
- Il report QA `docs/report/qa-k16-3b-3.md` (P4, righe 52 e 65): il tiro «Attacco» di Esplosione Elementale/impulsi d'attacco non mostrava né il campo CA né l'esito (solo le armi: `degreeRoll` impostato solo in `handleWeaponAttackRoll`).
- Fix: `GlobalDiceDisplay.tsx` `handleImpulseAttackRoll` passa `degreeRoll: buildImpulseAttackDegree(armed.used)` (nuovo `src/utils/impulseAttackRoll.ts`, con anche `impulseAttackMapPenalty` estratta senza cambiare i valori -4/-8, -5/-10). Il campo e l'esito sono quelli di `RollOutcome` (etichetta «CA»).
- Test: `src/utils/impulseAttackRoll.test.ts` (MAP; esito contro CA: totale 31 d20 13 vs CA 30 → successo, vs 20 → critico, vs 32 → fallimento; nat 20/1; senza CA nessun esito; regole di grado delle spunte).
- Nessuna regola statica di grado è applicata agli impulsi (le armi ne hanno via `degreeStatics`): se esistono effetti «attack» che alzano/abbassano il grado e valgono anche per gli impulsi, vanno aggiunti qui.

### Punto 3: filtro sotto-scelte `featPlanChoices.ts` — FATTO (era sbagliato)
- Il filtro `option.level > Math.max(entry.level, character.level)` non era voluto: `cddc953d5` (prerequisiti al livello dello slot) e `0f50de183` (feat già presi esclusi) non lo motivano, e i test esistenti non lo coprono. Per regola un talento ottenuto al livello N è di livello ≤ N. Le sotto-scelte con filtro esplicito (`maxLevel`, `maxAtSlotLevel`, `belowSlotLevel`, metà livello) erano già corrette; quelle senza (Rogue Dedication: talento di abilità, Skill Mastery, Officer's Education, Social Purview, ...) offrivano talenti fino al livello attuale, e il ritocco `level: entry.level` faceva passare il controllo del livello nei prerequisiti. Effetto: opzioni diverse a seconda del livello del PG, contro l'invariante del builder.
- Correzione: limite = `max(entry.level, choice.minLevel ?? 0)` (livello dello slot, come nello slot stesso); tolto il ritocco del livello nei prerequisiti. Il valore salvato resta sempre visibile (già garantito da `raw`).
- Test nuovo `src/utils/featPlanChoices.slotLevel.test.ts`: Rogue Dedication presa al L2, PG al L10 → nessun talento di abilità sopra il livello 2; opzioni identiche a L2 e a L10; scelta salvata invariata scendendo e risalendo (2→6→10→2). Verificato che 2 test su 3 falliscono col vecchio limite.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/flightEffectsL3 src/utils/effectSuggestions` verdi dopo gli aggiornamenti; `src/utils/impulseAttackRoll` 5/5 verdi.
- `npx tsc -b` pulito; eslint sui file toccati: 0 errori (3 warning preesistenti di react-refresh in GlobalDiceDisplay).

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda Cinetista: Impulsi → «Esplosione Elementale» (1 e 2 azioni) → tira «Attacco»: sotto il risultato compare il campo CA; digitando una CA appare l'esito (e il bottone danni critico segue il grado). 1440 e 375.
- Effetti → cerca «Juvenile Flight»/«Volo Giovanile»: nel dettaglio compare la nota «versione pre-remaster»; un Strix con Volo Giovanile non vede più l'effetto tra i suggeriti.

## Non verificato
- Nessun browser; suite completa non lanciata (spetta al coordinatore sullo stato integrato).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: effetti `remaster:false` nella libreria che hanno un omonimo Remaster con testo diverso (Juvenile Flight): un audit che confronti `publication.remaster` di effetto e talento omonimo vedrebbe gli altri casi.
