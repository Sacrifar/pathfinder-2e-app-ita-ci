# sf2-ciclo-featslot: ciclo di import featSlotUsage → pf2e-loader

## Esito
Fatto. Branch `lavoro/sf2-ciclo-featslot` (da `lavoro/seguiti-finali-2`), `importCycles.baseline.json` intatto, nessun push.

## Causa
`customPack` (lotto 4b) importa `getActiveFeats` da `featSlotUsage`, che importava `getFeatById` da `data/pf2e-loader`; il loader importa `types/character` → `utils/customGear` → `customMaterials` → `customPack`: ciclo (11 file, tra cui i `custom*Loaded`).

## File e comportamento
- `src/utils/featSlotUsage.ts`: via l'import del loader. `canonId` (slug/_id → slug, serve solo a risalire al genitore di una voce `grantedBy`) usa un resolver registrabile `registerFeatSlugResolver`, stesso schema di `sf-ciclo.md` (situationalToggles/activeRules). Default: identità.
- `src/data/pf2e-loader.ts`: importa `featSlotUsage` e registra `getFeatById(id)?.id` subito dopo la definizione di `getFeatById`. Il loader già dipendeva da `customPack`; l'arco `loader → featSlotUsage` non chiude cicli perché `featSlotUsage` ora importa solo tipi.
- Comportamento invariato: ogni percorso che ha dati di gioco ha caricato il loader, quindi il resolver è registrato. Vale solo se il loader NON è stato caricato: allora `canonId` è l'identità (nessun dato di feat da risolvere comunque).
- Test nuovo `src/utils/featSlotUsage.resolver.test.ts` (3 test): genitore salvato per slug o per `_id` e `grantedBy` per slug → la voce concessa è inattiva con FA spento, attiva con FA acceso (è il caso che si romperebbe se il resolver non fosse registrato).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/importCycles.test.ts src/utils/featSlotUsage src/utils/customPack src/utils/prereqValidator src/utils/sf2AttiviSistemiB`: 10 file/148 test verdi (prima del fix importCycles era rosso: `utils/featSlotUsage.ts` nel ciclo).
- `npx tsc -b`: 0 errori. `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/utils/featSlotUsage*.ts,src/data/pf2e-loader.ts,docs/report/sf2-ciclo-featslot.md"`: VERDE.

## Non verificato
Suite completa, build di produzione (un ciclo reale si vede lì: la guardia `importCycles` è però verde), browser.

## Da ricontrollare nel browser
Scheda con Archetipo Gratuito spento e talento concesso da una Dedizione in slot archetipo: resta «inattivo» insieme al genitore (percorso del resolver).
