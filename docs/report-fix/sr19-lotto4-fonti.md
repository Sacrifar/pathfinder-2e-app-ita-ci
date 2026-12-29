# SR19 — lotto 4 di SR7 (prerequisiti e effetti custom per fonte) + tabella unica dei focus-only

Base: `lavoro/seguiti-registro` (5547de10). Nessun push, nessun browser.

## Punto 2 — una sola tabella `FOCUS_ONLY_CLASS_CASTING` (fatto, nessun cambio di comportamento)

Nuovo [src/data/focusOnlyClassCasting.ts](../../src/data/focusOnlyClassCasting.ts) (non importa nulla): tradizione e caratteristica di Ranger/Monaco/Campione. `recalcSpells.ts` e `spellSources.ts` lo importano; le due copie sono tolte (`FOCUS_ONLY_CLASS_CASTING` locale in recalcSpells, `FOCUS_ONLY_CLASS_VALUES` in spellSources). Prova: `spellSources`, `focusOnlyCastingRank`, `spellPanelStats`, `seguiti*` e tutti i test SR8/SR8b/SR8c/SR17 verdi senza modifiche. Il limite Ranger Vindicator è scritto nel commento del file dati.

## Punto 1 — cosa resta dopo SR8b

Esaminati i quattro file citati:
- **`prereqValidator.ts`**: già corretto da SR8b (`bestSpellcastingRankIdx` = massimo fra le voci e le fonti, `castingTraditions` dalle fonti). Restava solo il commento di `checkRankedListPrereq` che diceva «usano `spellcasting.proficiency`»: aggiornato. Prova (test): Guerriero 12 + Blessed One + Efreeti Magic soddisfa «expert in spell DCs» e «expert in spell attack rolls» (innato esperto), il focus divino resta addestrato; con il solo Blessed One no, «trained in spell DCs» sì.
- **`wizardBond.ts`** (`getScrollAdeptCount` legge `spellcasting.proficiency`): giusto così, Scroll Adept è del Mago, il cui blocco è la sua fonte di classe. Non toccato.
- **`classProficiency.ts`** (`resolveClassKeyAbility`, caso senza opzioni: Psichico): legge la caratteristica del blocco di classe, che per quella classe è la fonte. Non toccato.
- **`customEffects.ts` (`applyCustomSpellProficiency`)**: era l'unico residuo. Un effetto «Set Proficiency» su `spell-attack` / `spell-dc` alzava sempre il blocco unico, qualunque fonte (un effetto pensato per l'occulto alzava il blocco neutro di un Guerriero con Blessed One).
  - Decisione applicata: l'effetto può indicare una tradizione, nel campo `name` già esistente (`'arcane' | 'divine' | 'occult' | 'primal'`; nessuna modifica al tipo né all'import). Con la tradizione agisce solo sulle fonti di quella tradizione: `getSpellSources` le alza (dopo Perfect Ki), `getInnateSpellProficiency(character, tradition)` fa lo stesso per gli innati, il blocco è alzato solo se è davvero una fonte con slot di quella tradizione (incantatore di classe o dedica). Senza tradizione agisce sul blocco come prima. Nuova `getCustomSpellRankForTradition` in `customEffects.ts`.
  - Prova ([customSpellRankTradition.test.ts](../../src/utils/customSpellRankTradition.test.ts), 5 test): Guerriero 5 + Blessed One + innato occulto con effetto «occulto esperto»: fonti occulte esperte, divina addestrata, innato occulto esperto / divino addestrato, blocco neutro addestrato, «expert in spell DCs» soddisfatto (massimo); senza effetto no. Effetto senza tradizione: blocco esperto come prima. Mago con effetto arcano: blocco e fonte di classe esperti; con effetto primale no.

## Limiti e decisioni

- **L'editor degli effetti custom non espone il campo tradizione** (`CustomEffectEditor.tsx`: per `spell-attack`/`spell-dc` non c'è la scelta; cambiare categoria cancella `name`). Oggi la tradizione si imposta solo da JSON del pack. Aggiungere una select richiede stringhe i18n nuove (en+it): da decidere se farlo in un lotto a parte.
- Un effetto con tradizione non alza il blocco di una classe solo-focus (Campione, Monaco, Ranger): lì il blocco non ha slot; le strisce per fonte (SR17) e il registro mostrano il grado alzato, l'intestazione della tab Classe no.
- Dipendenza nuova `spellSources.ts` / `innateSpellStats.ts` → `customEffects.ts`: nessun errore di cicli (tsc e test verdi), ma `customEffects` importa molti moduli: se in futuro compare un ReferenceError di inizializzazione, spostare `getCustomSpellRankForTradition` in un file proprio.

## Verifiche

- `npx vitest run spell innate focus ranger monk champion seguiti prereq recalc archetype dedication custom`: 134 file, 1591 test verdi.
- `npx tsc -b` pulito; eslint e `check:delegato`: esito nel messaggio al coordinatore. Suite completa NON lanciata.

## Da ricontrollare nel browser

Nessuna modifica visibile se non con un pack che usa la tradizione: Guerriero con Blessed One + innato occulto + effetto custom «occulto esperto» (da JSON): tab Innati striscia occulta esperta e divina addestrata.
