# Necromante: grafia unica

Sostituzione "negromant*" → "necromant*" (maiuscole incluse), conteggio per file:

- src/i18n/it.ts: 3
- src/data/translations.ts: 2
- src/data/i18n/feats.it.json: 39
- src/data/i18n/spells.it.json: 5
- src/data/i18n/equipment.it.json: 4
- src/data/i18n/equipment-combat.it.json: 2
- src/data/i18n/backgrounds.it.json: 2
- src/data/classSpecializationDescriptionsIt.ts: 4
- src/data/classFeatureDescriptionsIt/necromancer.ts: 4
- src/data/ancestryDescriptionsIt.ts: 1
- src/data/heritageDescriptionsIt.ts: 1
- src/data/devotionSpellSources.ts: 1
- src/components/desktop/ClassModalHost.tsx: 1 (labelIt)

Non toccato: `src/utils/sharedFeatureClassFilter.ts` (elenco di alias `['Necromante','Negromante']` per il filtro, tenuto per compatibilità con dati vecchi).
Test: `src/data/necromanteTerminology.it.test.ts`. Glossario: riga in "Altri termini".
