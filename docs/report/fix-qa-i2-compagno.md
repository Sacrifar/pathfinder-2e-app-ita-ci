# Fix QA giro I-2: matita «Modifica» del compagno animale

## Esito
Fatto in codice e test. PR in bozza verso `lavoro/migliorie-6`. Non verificato nel browser.

## Decisione: matita nascosta (non esiste un editor del compagno)
Cercato un modo di modificare il compagno animale: **non esiste**. `PetsPanel` apre un editor solo per i famigli (`FamiliarAbilitiesModal`, le abilità giornaliere). Per il compagno animale non c'è una modale di nome/tipo; le sue scelte (stadio, megafauna / animale addestrato, specializzazione, abilità, tratto dell'auspicio, velocità del corridore) si cambiano **già dentro la sua vista** (`pets/CompanionView.tsx`), e `ClassCompanionPanel` è il compagno di classe (Ranger/Druido…), non un editor del Pet. Nome e tipo (il modello) si scelgono solo alla creazione (`PetAddModal`).
Quindi, come da decisione del coordinatore, la matita si mostra **solo per i famigli** ([PetsPanel.tsx](../../src/components/desktop/PetsPanel.tsx)). Stessa regola per l'**eidolon**, che aveva lo stesso pulsante morto (le sue scelte stanno in `EidolonView`): estensione a un solo altro tipo, stesso meccanismo (`handleEditPet` ignorava ogni tipo diverso da `familiar`). Il cestino resta per tutti. Il pannello è lo stesso su desktop e mobile (`sheetPanels` / `SheetTabContent`): la correzione vale per entrambi.

Estensione (checklist 13), una riga per tipo:
| Tipo | Slug | Frase / fatto che giustifica | Test |
|---|---|---|---|
| Compagno animale | `animal-companion` | nessun editor; scelte inline in `CompanionView` | `PetsPanelEdit.test.tsx` (EN e IT) |
| Eidolon | `eidolon` | `handleEditPet` apre solo `familiar`; scelte inline in `EidolonView` | stessa regola nel codice; **non provato a parte** (nessun test per l'eidolon) |
| Famiglio | `familiar` | ha `FamiliarAbilitiesModal`: la matita resta | `PetsPanelEdit.test.tsx` (EN e IT) |

## Test
`src/components/desktop/PetsPanelEdit.test.tsx` (2 test): compagno animale senza matita e con il cestino; famiglio con la matita (aria-label «Edit»/«Modifica»). Visto **rosso** prima del fix. Test dell'area (checklist 14): `PetsPanelPrey`, `petsPanelLogic`, `RangerModalCompanionPrey` verdi (20 in tutto); eslint pulito.

## Da ricontrollare nel browser
- Scheda con compagno animale (desktop e mobile): sulla carta c'è solo il cestino, nessuna matita; le scelte nella vista del compagno funzionano come prima.
- Scheda con famiglio: la matita apre le abilità giornaliere.
- Eidolon (Evocatore): nessuna matita.

## Non verificato
`test:guardie` (solo con il via del coordinatore), suite completa, browser.
