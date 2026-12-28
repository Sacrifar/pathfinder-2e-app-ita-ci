# SR7 — Incantesimi: B063 (verifica) + analisi B419/B092

## Esito

- **B063: già corretto, nessuna modifica al codice.** La riga del registro (2026-11-13, "riduzione indipendente dal bonus") è stata corretta lo stesso giorno dal commit `d9485a81` ("Potenza stregonesca ridotta solo se il bonus è nel tiro", poi `d0da15c3`) e non è stata aggiornata. Il registro andrebbe segnato "corretto".
- **B419 + B092: analisi scritta** in [sr7-analisi-blocchi-incantesimi.md](sr7-analisi-blocchi-incantesimi.md) (punti di lettura/scrittura del blocco unico, modello proposto, 4 lotti piccoli con prove attese, rischi). Nessun codice toccato.

## B063 — come funziona oggi

Frase della description (`class-features/sorcerous-potency.json`) che il codice implementa: "you gain a status bonus to that spell's damage or healing equal to the spell's rank. This applies only to the initial damage or healing the spell deals when cast."

- `getSorcerousPotencyModifier` (`src/utils/sorcererPotency.ts:19`) dà la spunta opzionale di stato pari al rango.
- `resolveSpellDamage` (`src/utils/spellRollModifiers.ts:171`) calcola `alwaysOnStatus` (bonus di stato sempre attivo) **solo se è entrato nella formula**: `entered = !healingOnly && hasDirectSpellDamage(damage)`; altrimenti 0.
- `getSpellPotencyModifiers` (`spellRollModifiers.ts:198`) riduce Potenza con `reduceStatusOptionalDamage(base, resolved.alwaysOnStatus)`, quindi senza bonus nel tiro la riduzione è nulla.
- `SpellsPanel.tsx:880-916` usa lo stesso `resolvedDamage` per la formula e per Potenza.
- Prove già presenti (`spellRollModifiers.test.ts`, describe "lotto S punto 3"): buff +1 di stato su `3d6 fire` → Potenza 2 (totale 3); `1d4 persistent fire` o danno nullo o cura pura → Potenza intera (3); non stregone → nessuna spunta; Guarigione → spunta cura intera + spunta danno ridotta.
- Eseguito: `npx vitest run src/utils/spellRollModifiers.test.ts` → 51 test passati.
- "Dangerous Sorcery" (`sorcererSimpleFeats.ts:270`, `hasDangerousSorcery`) è un'eredità non usata da nessuno e non è nei dati remaster: non c'entra con B063.

## Da ricontrollare nel browser

Nessuna voce nuova (nessuna modifica). B063 resta tra gli "incerti da ricontrollare" del QA finale della fase: se si vuole una prova a schermo, Stregone liv 5 con Inno Coraggioso (+1 di stato ai danni) che lancia un incantesimo di danno da slot: spunta Potenza = rango − 1.

## Comandi eseguiti

- `git merge lavoro/seguiti-registro`, `npm install`.
- `npx vitest run src/utils/spellRollModifiers.test.ts` → verde (51/51).
