# Report S2: inglese residuo nei modali di classe

## Esito
1. **Modale Evocatore** (fatto): `SummonerModal.tsx`: "Link Spells" → "Incantesimi di collegamento" (e "Boost Eidolon" → "Potenziare Eidolon" nel testo), "HP"/"HP Condivisi" → "PF"/"PF Condivisi" (3 occorrenze + testi), "Act Together" → "Agire Insieme" (da `actions.it.json`). Non toccato: `eid.tradition` (valore inglese dei dati, da verificare nel browser).
2. **Modale Necromante** (fatto): `NecromancerModal.tsx`: tipi di danno (danno, ricorrente, mutazione "Padronanza", sanguinamento persistente) passano da `runeDamageTypeLabel` (`damage.*`); in `it.ts` tolti "Grave Focus", "Infuse Void", "Skeletal Extension", "Overburdening Spell", "Overwhelming Harm", "Reclaim Power", "Void Siphon" a favore dei nomi di `translations.ts` (Concentrazione Funebre, Infondere il Vuoto, Estensione Scheletrica, Incantesimo Sovraccarico, Danno Travolgente, Recuperare il Potere, Sifone del Vuoto: quest'ultimo senza voce in translations.ts, traduzione mia). "Harm" resta in inglese (nome di incantesimo non tradotto qui).
3. **Visiera Pharasmina** (fatto): l'etichetta nasce in `SituationalEffectsPanel.tsx` (`situational.senseType.*`), mancava `see-invisibility`; aggiunte in en/it anche truesight, thoughtsense, bloodsense, spiritsense, motion-sense. Il pannello non è stato toccato (area S1).

## File cambiati
`src/components/desktop/SummonerModal.tsx`, `NecromancerModal.tsx`, `src/i18n/it.ts`, `en.ts`, nuovo `src/i18n/classModalsItalian.test.ts`.

## Comandi
- `npx vitest run src/i18n`: 6/6 ok.
- `npm run check:delegato -- --base main`: tsc 0, eslint 0, i18n allineati, dati intatti; ROSSO solo per `src/utils/tmpProbe.test.ts` (file di altra sessione, non mio). Area SALTATA (manca --allow).

## Non verificato
Niente browser; niente suite completa.

## Da ricontrollare nel browser
- Evocatore (qualsiasi, IT): tab Panoramica e Abilità: "PF Condivisi", "Incantesimi di collegamento", "Agire Insieme"; tradizione dell'eidolon ancora in inglese?
- Necromante L5+, IT: tab Panoramica/Incantesimi sepolcrali: danni "Vuoto/Vitale", "sanguinamento"; tab Talenti: nomi italiani.
- Equipaggia Visiera Pharasmina, pannello situazionale: "Senso: Vedere l'Invisibile".

## Correzione dopo revisione
- `necromancer.becomeAsSpirit`: "Diventare Spirito"; `necromancer.kind.perfected`: "Schiavo Perfezionato"; `necromancer.reclaimPower`: "Recuperare il Potere"; `necromancer.overwhelmingHarm`: "Harm" → "Danno" (nome italiano da `spells.it.json`).
- "ft" lasciato: l'app lo usa ovunque in italiano (`unit.ft: 'ft'`, `weapons.rangeLine`, `customItem.range`...); solo alcune chiavi usano i metri, senza regola unica.
- Tipo di danno: `runeDamageTypeLabel` e il pannello situazionale (`damageTypeText`) mostrano `damage.*` con la maiuscola ("Vuoto", "Vitale") ovunque; lasciato così, coerente con il resto dell'app.
- Test esteso (`classModalsItalian.test.ts`): vietati anche "Become as Spirit", "Thrall", "Riprendere Potere", " Harm " nelle chiavi `necromancer.*`. Vitest `src/i18n` 6/6.
