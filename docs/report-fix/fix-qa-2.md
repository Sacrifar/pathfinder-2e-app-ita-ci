# Fix QA 2 — etichette delle scelte e del pannello situazionale

Esito: i 3 punti sono corretti, con test (IT tradotto, EN invariato). `npm run check:delegato`: VERDE (tsc 0 errori, eslint 0 problemi, chiavi i18n allineate, `src/data/pf2e/` intatto). Nessun git che scrive.

## Punto 1 — modalità degli oggetti in inglese
Difetto verificato: `GearPanel.optionLabel` mostrava il valore Foundry grezzo ("pierce-the-night" → "Pierce the night"); le etichette Foundry sono chiavi di localizzazione assenti dal repo.
- Nuovo `src/utils/choiceLabel.ts`: tabella IT per valore (stagioni, sensi della Visiera, teste della Chimera, Volo/Nuoto, Codex, Dragon Breath Scale, colori di Farlight Stone, CD di Shadow Signet, rune del Dogslicer, Conoscenze degli oggetti eroici…), con ripiego su `damage.<valore>` → nome abilità IT → tratto IT → inglese storico ("Pierce the night"). `localizeChoiceValue(value, language, t)` per i select, `choiceLabelIt(slug)` per i predicati. In EN invariato, salvo colori di Farlight Stone e "Fortitude DC / Reflex DC" (prima valore grezzo).
- `GearPanel.tsx`: `optionLabel` usa `localizeChoiceValue`.
- "12d6 spirit danni": `ITALIAN_TRANSLATIONS` (`pf2eAnnotationParser.ts`) non aveva `spirit`/`vitality`: aggiunti ("12d6 spirituale"). Il "danni" che segue è la traduzione già esistente del testo, non toccata.
- Il toggle "Current Season": chiavi `situational.situation.shawl-of-seasons:current-season` / `:change-of-seasons` in it/en (IT: "Stagione corrente (Scialle delle Stagioni)", "Beneficio della stagione scelta (Scialle delle Stagioni)"; EN = testo di prima).

## Punto 2 — pannello situazionale
- "Initiative Perception": chiave `situational.selector.initiative-perception` ("Iniziativa (Percezione)" / "Initiative (Perception)").
- Predicati "solo se: Webbing / Spring / Current Season / Dragon Head": `rollAtomLabel.ts` ha un nuovo tipo di entità `'choice'`; per gli atomi nudi e per l'ultimo segmento di quelli con `:` si cerca prima l'IT della scelta (`choiceLabelIt`, oppure la chiave `situational.pickOption.<slug>`, es. Webbing → "Ragnatele"), poi lo slug prettificato. Risolto in `useRollAtomFormatter.resolveAtomEntityName` (solo in italiano).
- Prefisso doppio "solo se: Solo con azione: …": l'etichetta `situational.atom.action` ora è "Azione" (EN "Action"), quindi "solo se: Azione: Fare Buona Impressione". **Ho aggiornato l'aspettativa di `archetypeLabels.test.ts:173`** ("Solo con azione: Identificare la Magia" → "Azione: Identificare la Magia"): è la conseguenza voluta del requisito, non un test riscritto per il verde.

## Punto 3 — Devout Magic
`featPlanChoices.ts`: `devoutMagicSpell` aggiunto a `SPELL_NAME_FLAGS` (il valore è il nome inglese dell'incantesimo, l'etichetta passa per `getName`): vale per modale di scelta (`PlanChoiceModal`) e riga, che usano la stessa funzione.

## Test
- Nuovo `src/utils/choiceLabel.test.ts` (11 test): select IT/EN, predicati IT/EN, selettore Initiative Perception, prefisso "Azione", `@Damage[12d6[spirit]]`, Devout Magic IT ("Imposizione delle Mani", niente "Lay on Hands"/"Shields of the Spirit") ed EN.
- `npx vitest run` su choiceLabel, archetypeLabels, itemModes, featPlanChoices*, pf2eAnnotationParser, SituationalOnlyIfText, archetypeDomainFeats: 16 file, 226 test verdi.
- `npm run check:delegato`: VERDE.

## File cambiati (miei)
`src/utils/choiceLabel.ts` (nuovo) e `choiceLabel.test.ts` (nuovo); `src/utils/rollAtomLabel.ts`; `src/hooks/useRollAtomFormatter.ts`; `src/components/desktop/GearPanel.tsx` (import + `optionLabel`); `src/utils/featPlanChoices.ts` (una riga); `src/utils/pf2eAnnotationParser.ts` (due voci); `src/i18n/it.ts` e `en.ts` (5 chiavi + `situational.atom.action`); `src/utils/archetypeLabels.test.ts` (una aspettativa); `docs/LEZIONI-AGENTI.md` (2 righe).

## Non verificato / note per il coordinatore
- Nessun browser (lo fa il ricontrollo QA). Suite completa non lanciata.
- Fix 1 (Chimera's Claw, select della testa nelle "Opzioni arma"): se riusa un select di modalità deve chiamare `localizeChoiceValue` per le voci, altrimenti restano "Dragon head" in inglese. `WeaponOptionsModal.tsx` non l'ho toccato.
- Le voci dei banner (`{item|name}`) e altre ChoiceSet con etichetta-nome-oggetto non sono nella tabella: ripiegano sull'inglese (come prima).
- Traduzioni IT non ufficiali (tabella in `choiceLabel.ts`); i nomi delle teste/sensi sono miei, da confrontare col glossario se serve.

## Da ricontrollare nel browser
1. IT, fixture `A-guerriero-hardlight-buckler-L6`: tab Equipaggiamento → aggiungi "Scialle delle Stagioni" → investi → dettaglio → "Opzioni oggetto → Scelta": voci "Primavera/Estate/Autunno/Inverno"; scegli Primavera → Velocità 35 ft. Pannello Effetti situazionali: toggle "Stagione corrente (Scialle delle Stagioni)", modificatori con "solo se: Primavera / Stagione corrente…", nessun "Spring" né "Solo con azione: Solo con azione".
2. IT, stesso PG: aggiungi "Visiera Pharasmina" → select "Penetrare la notte / Rivelare l'invisibile / Vedere oltre la morte"; nella descrizione "12d6 spirituale".
3. IT, "Iniziativa (Percezione)" nel pannello (PG con Battlefield Surveyor, es. fixture mobile del QA P5) e opzione Webbing → "Ragnatele".
4. IT, fixture `H-guerriero-devout-magic-L16.json`: riga "MAGIA DEVOTA — INCANTESIMO FOCUS" e modale di scelta mostrano "Imposizione delle Mani" e il nome italiano di Shields of the Spirit (non l'inglese). Ripetere in EN: "Lay on Hands".
5. Mobile 375 px: stessi controlli 1 e 4 (select e riga).

## Seguito: select della testa in "Opzioni arma" (Chimera's Claw)
Esito: già coperto. `WeaponOptionsModal.tsx` (sezione "Opzioni oggetto" aggiunta da Fix 1) usa già `localizeChoiceValue` in `modeOptionLabel` (import da `../../utils/choiceLabel`): nessuna ulteriore modifica necessaria da parte mia. Il test `WeaponOptionsModalModes.test.tsx` verifica in italiano "Testa di drago" e "Testa di capra". Rilanciati: quel test + `choiceLabel.test.ts` 13/13 verdi; `npm run check:delegato` VERDE (tsc 0, eslint 0).
Da ricontrollare nel browser: IT, Armi → "Artiglio della Chimera" → "Opzioni arma": select con "Testa di gatto / Testa di drago / Testa di capra"; in EN "Cat head / Dragon head / Goat head".
