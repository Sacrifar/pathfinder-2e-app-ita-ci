# sf2-feats-archetipo — P1 (Dedizione concessa «Inattivo») e P2 (`source` non valido)

Branch `lavoro/sf2-feats-archetipo` (da `lavoro/seguiti-finali-2`). Destinatario: Coord-A. Fonte: QA SF2-2a, P4.

## Esito
Entrambi i punti fatti. Test pertinenti verdi, `check:delegato` VERDE (tsc, eslint, i18n). Revisione `pf2e-reviewer` (opus): 0 alte, 0 medie, 3 basse; 2 corrette, 1 preesistente (vedi sotto).

## Stati limite considerati
- slug / `_id`: l'helper non guarda `featId`, indifferente.
- `grantedBy` presente: Eldritch Trickster (`source: bonus`, `slotType: archetype`) attiva; Dedizione di archetipo di classe ha `slotType: 'class'` (classArchetypeDedication.ts:156), non toccata. `grantedBy` assente: resta «Inattivo» con Archetipo Gratuito spento.
- Archetipo Gratuito acceso: nessuna voce inattiva.
- Livello voce > livello PG: filtrata prima (invariato). Mobile: lo stesso `FeatsPanel` (tab Talenti e nota di dettaglio): una sola regola, test mobile esistenti verdi.
- Altri punti con la stessa regola: nessuno (ImpulsePanel, featSlotRows, archetypeDedication usano `slotType==='archetype'` per altro). Non esiste una funzione nel ricalcolo che decida l'attività: il ricalcolo non legge `freeArchetype`.

## File e comportamento
- `src/utils/featSlotUsage.ts`: nuovo `isInactiveArchetypeFeat(character, feat)` = `slotType==='archetype' && !grantedBy && !freeArchetype` (unica regola).
- `src/components/desktop/FeatsPanel.tsx`: riga e nota di dettaglio usano l'helper; `groupFeats` con ripiego per `source` non valido (gruppo del `slotType` se è uno dei sei, altrimenti Class; `hasOwnProperty`, così `'constructor'` non sfonda).
- `src/types/character.ts` (`migrateCharacter`, scelto perché piccolo e testabile): `source` stringa fuori dai sei gruppi → gruppo dello `slotType` se valido, altrimenti `'class'`; lo `slotType` (già ricavato dal vecchio `source`) resta. Una voce senza `source` non viene toccata (altrimenti andrebbe a occupare lo slot di classe del suo livello: rilievo del reviewer); la mostra il ripiego del pannello.
- `src/components/desktop/FeatsPanel.archetype.test.tsx` (nuovo, 9 test): concessa non barrata/senza nota; a mano «Inattivo»; entrambe; FA acceso; helper; `source` 'archetype'/mancante/'foo'/'constructor'/42/slotType noto senza crash e voce visibile; migrazione.

## Comandi
- `npx vitest run src/components/desktop/FeatsPanel.archetype.test.tsx src/components/desktop/FeatsPanel.choices.test.tsx src/types` → verde.
- `npx vitest run src/components/mobile/MobileCharacterSheet.nav.dom.test.tsx` → 27 verdi.
- `npx vitest run src/utils/characterExport src/types src/utils/featSlotUsage src/utils/printLevels` → 37 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → VERDE.

## Non verificato
Suite completa; nessuna prova nel browser (test solo con `renderToStaticMarkup`).

## Rilievo preesistente (non toccato, decisione al coordinatore)
Un talento d'archetipo preso a mano con Archetipo Gratuito spento è barrato «Inattivo», ma `characterRecalculator` non legge `freeArchetype`: i suoi effetti restano applicati. L'etichetta non corrisponde a un effetto reale. Serve una decisione di design (applicare davvero l'inattività nel ricalcolo, o togliere la barratura).

## Da ricontrollare nel browser
- Ladro L2 Eldritch Trickster (Archetipo Gratuito spento, copia manuale @10): tab Talenti, «Dedizione del Mago» concessa senza barra né «Inattivo»; la copia manuale resta barrata. Desktop 1440 e mobile 375 (tab Talenti, dettaglio della voce: sottotitolo senza nota).
- Scheda importata con un `source` fuori elenco: si apre senza crash.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: nessuno.
