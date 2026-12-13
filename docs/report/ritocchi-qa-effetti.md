# Ritocchi QA effetti (k16-3b)

Esito: 4 ritocchi su 4 fatti; `npm run check:delegato -- --base lavoro/k16-3b` VERDE (senza `--allow`: area non verificata).

1. **Warning `@blast.flags.system.attackItemBonus`** (Portale del Fuoco/Metallo, critico → danno persistente pari al bonus d'oggetto all'attacco dell'Esplosione). La variabile non era nel contesto: `buildCharacterContext` ([formulaEvaluator.ts](../../src/utils/formulaEvaluator.ts)) ora espone `blast.flags.system.attackItemBonus` = il più alto bonus di tipo `item` dei buff con selettore `attack`/`impulse-attack` (senza filtro d'arma), 0 se assente. Prova: [formulaEvaluator.test.ts](../../src/utils/formulaEvaluator.test.ts) («@blast.flags.system.attackItemBonus…»): 0 senza buff, 2 con buff item +1/+2 e status +3, spia su `console.warn` mai chiamata.
2. **Ordine Piastre Ablative**: il picker ordinava per nome intero (Greater, Lesser, Major…). Nuova `compareEffectsForPicker` in [effectLibrary.ts](../../src/data/effectLibrary.ts): ordine alfabetico sul nome senza il suffisso «(grado)», poi per livello, poi per nome; usata da [EffectLibraryPicker.tsx](../../src/components/desktop/EffectLibraryPicker.tsx). Vale anche per mutageni e altre voci a gradi. Prova: [effectLibraryPickerOrder.test.ts](../../src/data/effectLibraryPickerOrder.test.ts) (Lesser, Moderate, Greater, Major, True; varianti contigue e per livello; altri nomi alfabetici).
3. **Volo Giovanile «Livello 9»**: il livello viene dall'item effetto Foundry (`effect-juvenile-flight.json`, `system.level.value` = 9), mentre il talento Strix è di livello 5. Override `"level": 5` nella voce di [effect-library.json](../../src/data/effect-library.json) (campo `level` già supportato). Prova: stesso file di test (livello 5).
4. **Fioretto**: descrizione IT `tH5GirEy7YB3ZgCk` in [equipment.it.json](../../src/data/i18n/equipment.it.json): «Il rapier è…» → «Il fioretto è…» (nome IT = Fioretto). Prova: [rapierDescriptionIt.test.ts](../../src/data/i18n/rapierDescriptionIt.test.ts).

Test eseguiti: i 4 file nuovi/toccati + `effectPickerFilter.test.ts` + `EffectLibraryUi.test.tsx`: tutti verdi (74). Suite completa NON eseguita (compito del coordinatore).

Non verificato: nel browser (il warning di console a L14 non è stato riprodotto a schermo); altri effetti di feat con livello Foundry diverso dal talento non cercati.

Nota di termine: nel resto dei testi IT «Rapier» compare anche come «Stocco» (es. Stocco della Vipera, Stocco a Spirale): incoerenza di nomi, non toccata.

Lezione nuova: nessuna. Candidato hook: `cat > file <<EOF` per scrivere un test (già bloccato da B5, hook ok).
