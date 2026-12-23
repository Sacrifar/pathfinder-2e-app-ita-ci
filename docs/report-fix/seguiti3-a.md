# Seguiti 3 — A: Chimera Flail ed Esecutore Virtuoso

Branch: `claude/seguiti3-a-954dfb` (base `fix/seguiti-3` = `add28ed6`). Fonte: `qa-seguiti-2.md` Q4, Q7(a), Q8a.

## Esito per punto

### 1. Atomi di predicato non etichettati — CHIUSO
- Chimera Flail: `bursting-breath-used`, `pouncing-whirl`, `pouncing-whirl-used`, `stride-half`, `charging-horns`, `charging-horns-used` ora hanno etichetta italiana in `CHOICE_LABEL_IT` (`choiceLabel.ts`). I nomi delle capacità vengono dal testo già tradotto dell'oggetto (`equipment-combat.it.json`, id `OaZG6jQcDQ5uCRqZ`): "Attivazione—Soffio Esplosivo", "Piroetta all'Assalto", "Corna all'Attacco". Le voci "usato/usata/usate" sono la stessa capacità con il suffisso. "Stride half" = "Ultima azione: Muoversi di almeno metà Velocità", dalla frase della description (sotto).
- `action:perform:acting` → "Azione: Esibirsi: Recitazione": `formatRollAtom` (`rollAtomLabel.ts`) ora spezza `action:<azione>:<qualificatore>` e nomina azione e qualificatore ciascuno (l'azione con `entityName('action')`, "Esibirsi" da `actionNameTranslations`; il qualificatore con `entityName('choice')` → `choiceLabelIt`). Aggiunte a `CHOICE_LABEL_IT` le nove specialità (Recitazione, Commedia, Danza, Tastiere, Oratoria, Percussioni, Canto, Archi, Fiati: rese approvate dal coordinatore; "Archi"/"Fiati" dal precedente in `feats.it.json`). Le opzioni dello slot (B2) le localizza B in `featChoiceLabels.ts`, che io non tocco.
- Frasi della description implementate: "Goat — If your last action was to Stride at least half your Speed, this does an additional 1d4 force damage." (etichetta stride-half); "Activate—Bursting Breath / Pouncing Whirl / Charging Horns … After using this, the … head loses its additional …" (le condizioni "usato").

### 2. Select "Scelta" del modale Opzioni arma — CHIUSO
- Aggiunta `itemChoiceFlagLabel(flag, t)` in `choiceLabel.ts` (estratta dal codice inline di `WeaponOptionsModal.tsx`, che ora la usa) e le chiavi `gear.itemChoice.dragonHeadDamage` ("Tipo di danno della testa di drago"), `gear.itemChoice.chimeraFlail:head` ("Testa") e `gear.itemChoice.chimerasClaw` ("Testa") in `en.ts`/`it.ts`. Il flag della `ChoiceSet` è `dragonHeadDamage`, quello della `RollOption` `chimera-flail:head` → `chimeraFlail:head` (non ho usato il `prompt` Foundry: è una chiave di localizzazione assente dal repo).
- Nota: `GearPanel.tsx` (fuori area) ha lo stesso codice inline e legge le stesse chiavi, quindi mostra già le nuove etichette.

### 3. Testa Drago o Leone: perforante — CHIUSO
- Frase: "Dragon: This head does piercing damage instead of the normal bludgeoning damage…" e "Lion: This head does piercing damage instead of the normal bludgeoning damage…".
- `applyWeaponOwnDamageType(weapon, ruleChoices)` in `weaponOwnRules.ts`: legge la `DamageDice` con `override.damageType` sul selettore `{item|id}-damage`, valuta il predicato (`or`/`and`/`not`/`nor`) solo sui modi scelti e restituisce l'arma con il nuovo `damageType` (stesso oggetto se nulla cambia o nessuna testa scelta). Usata in `WeaponsPanel.tsx` (`equippedWeapons`), così riga DANNI, finestra dadi e tipo base dei tiri leggono tutti `weaponData.damageType`. Unica arma del repo con questa regola: Chimera Flail (verificato scansionando `equipment` e `custom-items`).
- Lasciata fuori: la regola con `override` resta scartata da `getWeaponOwnRuleModifiers` (non è un tick) e `isWeaponOwnDamageRule` (invariato).

## Correzione dopo revisione
1. **Anteprima del modale Opzioni**: `getPreview` in `WeaponsPanel.tsx` ora applica `applyWeaponOwnDamageType(def, draftItem.ruleChoices)` prima di `applyWeaponInnovation`, come `equippedWeapons`. Nessun test unitario dedicato (è una closure del componente; la funzione è già provata in `weaponOwnRules.test.ts`): da ricontrollare nel browser.
2. **Atomi del Ballerino Virtuoso**: in `CHOICE_LABEL_IT` `opera` → "Opera", `act` → "Recitazione" (test: `action:perform:opera` → "Azione: Esibirsi: Opera", `action:perform:act` → "Azione: Esibirsi: Recitazione").
3. **`action:trait:<tratto>`**: dopo lo split dava "Azione: Trait: …"; ora `rollAtomLabel.ts` lo rende con la nuova chiave `situational.atom.actionTrait` ("Tratto dell'azione" / "Action trait") e il nome del tratto localizzato: "Tratto dell'azione: Intermezzo" (test su `downtime` e `bravado`). Non esisteva una chiave singolare per "tratto" (`ui.traits` è plurale).
4. Non coperti (restano con l'ultimo segmento in inglese in IT, terminologia non decisa): qualificatori di `action:perform:*` come lute, prophecy, play-an-instrument, story-telling, fortune-telling; `action:craft:*` (trap, weave, woodworking…); `action:impersonate:*`; `action:administer-first-aid:*`.
Test: `choiceLabel`, `rollAtomLabel`, `rollAtomLabelImpulse` 27 verdi.

## File cambiati
`src/utils/choiceLabel.ts` (+test), `src/utils/rollAtomLabel.ts` (fuori elenco del brief: serve al qualificatore dell'azione), `src/utils/weaponOwnRules.ts` (+test), `src/components/desktop/WeaponOptionsModal.tsx`, `src/components/desktop/WeaponsPanel.tsx` (fuori elenco: unico punto da cui il tipo di danno arriva a card e tiro), `src/i18n/en.ts`, `src/i18n/it.ts` (3 chiavi), questo report.

## Comandi e risultato
- `npx vitest run src/utils/choiceLabel.test.ts src/utils/weaponOwnRules.test.ts src/utils/rollAtomLabel.test.ts src/utils/itemModes.test.ts`: 4 file, 57 test verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori, 1 warning preesistente (`WeaponOptionsModal.tsx:236`, `useMemo` senza `weapon` fra le dipendenze, non toccato).
- `npm run check:delegato -- --base fix/seguiti-3 --allow …`: vedi sotto.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → Armi → aggiungi "Flagello della Chimera" → Opzioni arma: i due select dicono "Tipo di danno della testa di drago" e "Testa" (non "Scelta"). Testa Drago + Fuoco → Regala: la riga DANNI della card dice "perforante"; Leone: perforante; Capra: contundente.
2. Stessa arma, testa Drago: le condizioni del tick "+1 Fuoco" dicono "non: Soffio Esplosivo usato"; Leone: "non: Piroetta all'Assalto" / "… usata"; Capra: "Ultima azione: Muoversi di almeno metà Velocità", "Corna all'Attacco", "non: Corna all'Attacco usate". Nessun termine inglese.
3. Talento Esecutore Virtuoso con scelta "Acting": pannello situazionale "(Esecutore Virtuoso; solo se: Azione: Esibirsi: Recitazione)".
4. Il tiro Danno con testa Drago usa il tipo "perforante" nel titolo/colore dei dadi base.

## NON verificato
- Nessun browser/dev server (come da brief): rendering dei select, riga DANNI e tiro non visti a schermo.
- Il test-first è rispettato per costruzione (test scritti prima delle funzioni `applyWeaponOwnDamageType`, `itemChoiceFlagLabel` e delle etichette), ma non ho eseguito i test sul codice vecchio per vederli rossi.
- Altre specialità dell'Esecutore Virtuoso: rese italiane proposte da me (vedi punto 1).
- Il titolo del tiro perde "Fuoco" ("+1 Flagello della Chimera", dal QA Q4): non rientra nei tre punti del brief, non toccato.
