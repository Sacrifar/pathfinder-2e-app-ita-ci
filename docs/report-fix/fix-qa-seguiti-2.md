# Fix F2 — inglese residuo nei modali Evocatore e Necromante (2026-11-13)

Esito: tutti i punti del brief corretti; test i18n estesi verdi; `check:delegato` VERDE (50 file, tsc 0, eslint 0).

## Per punto
1. **Necromante, tab Talenti**: l'elenco usava `data.name` grezzo. Ora `NecromancerModal.tsx` passa per `useLocalizedFeatName()` (nome italiano da `getContentNameIt('feat', …)`, come altri elenchi a mano). Elenco non estratto in funzione pura: nessun test dedicato.
2. **Necromante, testi**:
   - `it.ts`: "incl. harm" → "incl. Danno"; "piu'" → "più"; "Volonta" → "Volontà"; "Velocita aggiuntiva" → "Velocità aggiuntiva"; `masteryAlt` "danni {type}" → "danni di tipo {type}" (evita "danni vitale"); effetti situazionali "Barriera Muscolare attiva", "Legare lo Spirito Eroico attivo", "Armatura di Sbarramento Osseo attiva" (nomi da `translations.ts`).
   - `graveSpellEffects.ts` (note IT): "thrall" → "schiavo/schiavi", "Thrall Charge" → "Carica dello Schiavo", accenti veri (vitalità, finché, capacità, Volontà, è, metà), "una lanciere" → "un lanciere", "Prone" → "prone".
   - `necromancerThralls.ts` (note IT): "thrall" → "schiavo", "Velocita"/"puo" → accentati.
   - Fuori area, un solo accento: `it.ts` "Vulnerabilita'" → "Vulnerabilità" (esoteric-warden, Investigatore) perché il test lo intercetta.
3. **Evocatore**: tradizione dell'eidolon passa da `t('traditions.*')` (due punti); "pool focus" → "riserva focus"; "unico pool di PF/HP" → "unica riserva di PF" (SummonerModal e `summoner.sharedNote`).

## Test
`src/i18n/classModalsItalian.test.ts`: due test nuovi (chiavi `necromancer.*`/`summoner.*`/effetti `self:effect:*` senza `a'`/`e'`, "pool", "thrall", "harm"; stringhe `it:` di graveSpellEffects/necromancerThralls/SummonerModal senza "thrall" né apostrofo-accento).

## Comandi
- `npx vitest run src/i18n/classModalsItalian.test.ts src/utils/necromancerThralls.test.ts` → 30/30.
- `npm run check:delegato` → VERDE.

## NON verificato
Suite completa, browser. Non controllati altri testi italiani del Necromante in JSON (`classFeatureDescriptionsIt/necromancer.ts`, 2 occorrenze di "thrall", non esaminate).

## Da ricontrollare nel browser
- Necromante con talenti: tab Talenti con nomi italiani; Panoramica "(incl. Danno)"; tab Incantesimi sepolcrali (note senza "thrall").
- Evocatore: Panoramica "Tradizione: Primordiale/…"; tab Abilità "La riserva focus è di 1 punto".
