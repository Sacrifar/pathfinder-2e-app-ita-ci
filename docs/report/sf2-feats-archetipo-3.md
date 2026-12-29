# Report sf2-feats-archetipo-3 (correttivo archetipo inattivo)

Branch `lavoro/sf2-feats-archetipo-3` (da `lavoro/sf2-feats-archetipo-2` + merge `lavoro/seguiti-finali-2`, nessun conflitto). Niente push.

## Esito
Le 2 MEDIE del pf2e-reviewer sono chiuse; in più corretto un terzo lettore ovvio (elenco azioni) e riallineate 4 fixture di test.

## (a) Audit archetipo, caso 2b — `src/audit/archetype-testmatrix.audit.test.ts`
- Il caso 2b (Guerriero 20) e la rimozione con slot 'archetype' (Mago 8) ora partono con `FA_VR` (Archetipo Gratuito acceso): i talenti messi nello slot archetipo tornano attivi, quindi `REMOVE_RESIDUE`/`REMOVE_LEAVES_FEATS` esercitano di nuovo effetti reali.
- Asserzioni nuove: finding `INERT_ARCHETYPE_FEATS` se dopo `recalculateCharacter` un talento risulta inattivo prima della rimozione; contatore `groupsWithEffectsBeforeRemoval` (Dedizioni che cambiano davvero la scheda prima della rimozione) e test «caso 2b: ... almeno una Dedizione applica effetti reali prima della rimozione» (soglia > 10).
- `RESIDUE_KEYS` estratto in costante (usato prima e dopo la rimozione).

## (b) `devotionSourcesOf` — `src/utils/spellSources.ts`
- Salta le voci per cui `isInactiveArchetypeFeat(character, feat)` (helper condiviso di `featSlotUsage.ts`, nessuna copia).
- Test in `spellSources.test.ts`: FA spento + Blessed One Dedication in slot archetipo → nessuna fonte `devotion:blessed-one-dedication`, Lay on Hands assente; FA acceso → presente; riaccendendo la variante la voce torna (non cancellata). Secondo test: Holy Bloom in slot archetipo con FA spento → niente fonte `focus-feat` né grant.

## Altri lettori
Corretti (stessa regola, helper condiviso, una riga ciascuno):
- `src/utils/archetypeSpellFeats.ts`: `storedChoice`, `getArchetypeFeatFocusGrants` (da cui `getArchetypeFeatFocusSpellIds`, `hasQiSpells`, `hasWardenSpells`, `focusFeatSourcesOf`), `hasStudentOfPerfection`, `getPerfectKiProficiency`.
- `src/utils/characterActions.ts` `getEffectiveFeatEntries`: l'elenco azioni (pannello e stampa) non mostra più le azioni di talenti inattivi. Test in `printActions.test.ts`.

NON corretti, da elencare (sistemici: `recalculateCharacter` restituisce `feats` completo, quindi ogni lettore che non passa dal filtro vede anche gli inattivi):
- `characterHasFeatId` (`src/utils/featIdMatch.ts`, 25 usi in 11 file: animalCompanion, barbarianRagingResistance, craftingSlots, grantedUnarmedStrikes, inventorConstruct, monkStances, monkStrikeAlterations, rangerFeatEffects, rangerSimpleFeats, rogueDailyResources, rogueManualTicks, sorcererBloodlineSpells, strikeMap, weaponRange): firma `Pick<Character,'feats'>` senza `variantRules`, per applicare la regola va cambiata la firma (tocca i chiamanti).
- I rilevatori `has<Feat>` per classe in `src/utils/*SimpleFeats.ts` (alchemist, animist, bard, champion, commander, druid…, ~1800 accessi a `character.feats` in 173 file): leggono `feats` grezzo. Rischio reale solo per talenti d'archetipo in slot 'archetype' a FA spento (di solito talenti di Dedizione o multiclasse).
- Componenti desktop che leggono `character.feats` (43 accessi in 17 file: DruidModal, InventorModal, ImpulsePanel, GuardianModal, FeatBrowser, DesktopCharacterLayout, levelSections…): `FeatsPanel` e `levelSections` hanno già gestione propria; gli altri no.
Proposta: helper unico `getActiveFeats(character)` in `featSlotUsage.ts` + migrazione guidata dei lettori più usati (candidato lotto dedicato, con test per classe).

## Fixture di test riallineate (premessa: slot 'archetype' scelto a mano ⇒ serve Archetipo Gratuito acceso)
`printActions.test.ts` (2 test), `customSpellRankTradition.test.ts` (mk), `customEffectTradition.test.ts` (1 test): aggiunto `freeArchetype: true` nella fixture. Nessuna asserzione cambiata.

## Comandi eseguiti
- `npm install`, `npx vitest run src/utils/spellSources.test.ts src/utils/archetypeFeatInactive.test.ts`: 49 verdi.
- `npm run audit:effects`: verde (17 file, 97 test).
- 50 file di test collegati a slot 'archetype' (components/desktop, utils, `__reference__`): 2161 verdi, 3 rossi iniziali (fixture sopra), poi verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 21 file; il diff è 23 file perché include anche il lavoro di `sf2-feats-archetipo-2`; controllo di area saltato, nessun `--allow`).

## Non verificato
Suite completa, `tsc -b`/lint a livello integrato (competenza del coordinatore); nessuna prova nel browser. La soglia `> 10` del test 2b è empirica (osservare il valore reale se cambia il dataset).

Lezione nuova: nessuna.
