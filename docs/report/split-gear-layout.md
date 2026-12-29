# Divisione di GearPanel e DesktopCharacterLayout

Refactoring senza cambi di comportamento (markup, classi CSS, testi e flussi invariati).

## Righe prima e dopo

| File | Prima | Dopo |
|---|---|---|
| `src/components/desktop/GearPanel.tsx` | 1244 | 832 |
| `src/components/desktop/DesktopCharacterLayout.tsx` | 1284 | 866 |

## Mappa dei nuovi file

GearPanel (`src/components/desktop/gear/`):
- `BulkTracker.tsx` (49): barra e valore dell'ingombro.
- `HardlightBarrier.tsx` (70): barriera del Hardlight Buckler. Lo stato dell'errore resta nel GearPanel (`error` / `onErrorChange`).
- `SpellGrantingConfig.tsx` (144): scelta incantesimo, usi giornalieri, avviso di investitura.
- `ItemRuleChoices.tsx` (59): scelte richieste dalle regole dell'oggetto.
- `CustomItemMechanics.tsx` (140): modificatori, incantesimi e attivazioni degli oggetti custom (compreso `customModifierLabel`).
- `CustomMaterialBlock.tsx` (80): blocco del materiale custom di arma/armatura/scudo.

DesktopCharacterLayout:
- `src/components/desktop/SheetTabContent.tsx` (262): il pannello della scheda attiva (desktop).
- `src/components/desktop/sheetPanels.tsx` (33): pannelli lazy condivisi tra layout e `SheetTabContent` + `LoadingFallback`.
- `src/hooks/useLevelChangeNotice.ts` (93): `changeLevel` e avviso «Livello N: K scelte» (refs, timer e effetto spostati identici).
- `src/utils/sheetCharacterActions.ts` (149, logica pura, con test `sheetCharacterActions.test.ts`): PF, condizioni, bonus/penalità, tattiche, acquisto e aggiunta di equipaggiamento. Il layout fa solo da collante (`onCharacterUpdate`, chiusura modale, avviso «fondi insufficienti»).

## Test toccati (solo adattamenti al nuovo posto del codice, asserzioni invariate)
- `MobileCharacterSheet.nav.dom.test.tsx`: la scansione del sorgente dei `FeatsPanel` ora legge anche `SheetTabContent.tsx` (il pannello desktop si è spostato lì).
- `rawFeatsReads.audit.test.ts`: la voce dell'elenco «lettura grezza ammessa» per il cambio di livello passa da `DesktopCharacterLayout.tsx` a `hooks/useLevelChangeNotice.ts`.

## Rischi
- `BiographyPanelContent` era un componente ridefinito a ogni render del layout (si rimontava a ogni render); ora è a livello di modulo in `SheetTabContent` e usa `BiographyPanel` lazy con Suspense. Effetto atteso: meno rimontaggi, stesso markup.
- `useLevelChangeNotice`: le dipendenze dell'effetto sono elencate campo per campo (con `eslint-disable` mirato) perché l'oggetto di input si ricrea a ogni render; l'insieme coincide con quello di prima.
- `HardlightBarrier`, `SpellGrantingConfig` e simili sono ora componenti: non rimontano tra render (hanno solo props, nessuno stato proprio).

## Verifiche
Locale: `npx tsc -b` pulito; eslint sui file toccati (nessun errore); vitest (max 2 fork) su GearPanelCarry/Granted/GrantedWeapon, GearSellSectionGranted, DesktopCharacterLayout.level, ActiveFeatsComponents, MobileCharacterSheet.nav, CharacterSheetPage.featPreselect, rawFeatsReads.audit, storageWritesScan, hardlightBuckler, sheetCharacterActions. Suite completa, build e isolati: CI.

## Da ricontrollare nel browser
- Inventario: aprire un oggetto con scelte (Corona del Druido), un anello con incantesimo, il Buckler Hardlight (alza/termina barriera, errore), un oggetto custom con attivazioni e uno con materiale custom.
- Scheda desktop: ogni tab (Biografia/Note nei Dettagli, Rituali, Azioni con Barbaro e Comandante), cambio livello con +/− ripetuto e avviso, condizioni, PF, acquisto oggetti (anche con fondi insufficienti).
