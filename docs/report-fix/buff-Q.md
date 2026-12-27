# Report lotto Q: condizioni concesse, Assordato situazionale, selettori Bonus personalizzato (2026-11-13)

Branch: `claude/buff-q-affcbf` (base `fix/buff-seguiti-2`). Esito: tutti e 3 i punti implementati con test verdi.

## Punto 1: condizioni concesse (GrantItem)
Frase dei dati (Unconscious, `rules`): GrantItem di Blinded, Off-Guard, Prone; Prone/Grabbed/Restrained/Paralyzed/Confused concedono Off-Guard; Grabbed/Restrained anche Immobilized; Dying concede Unconscious.
- `src/data/pf2e-loader.ts`: `LoadedCondition.grants: string[]` (slug letti dagli uuid `conditionitems.Item.<Nome>` delle regole GrantItem).
- `src/utils/conditionModifiers.ts`: `withGrantedConditions()` espande le condizioni attive con quelle concesse (transitivo, senza duplicati; salta Encumbered→Clumsy già modellato) dentro `calculateConditionPenalties`. Le condizioni concesse NON entrano in `character.conditions` (spariscono con quella che le concede). Il cumulo per tipo è quello esistente: Privo di sensi CA = stato −4 + circostanza −2 (Impreparato) = −6; Percezione stato −4 (Accecato non si somma); Riflessi −4; attacco −2 (Prono).
- Test: `conditionModifiers.test.ts` (aggiornato il vecchio CA −4 → −6; nuovi: Prono, Privo di sensi + Prono + Impreparato = −6, Accecato + Privo di sensi Percezione −4, Dying, Afferrato/Trattenuto/Paralizzato/Confuso CA −2, la lista del personaggio non cambia), `conditionRules.test.ts` (elenco `grants`).
- Interfaccia: NON mostrata la condizione concessa (non semplice: servirebbe un elenco derivato nella barra condizioni, in file fuori area). Segnalato come opzione.

## Punto 2: Assordato situazionale
Frase dei dati (Deafened, regola FlatModifier con predicato): −2 di stato alla Percezione per `check:statistic:initiative` e alle prove di abilità con `item:trait:auditory`.
- `src/utils/situationalEffects.ts`: `getDeafenedRollModifiers(character)` aggiunge due modificatori opzionali sul tiro quando il personaggio ha Assordato (anche derivato): id `condition:deafened:initiative` (selettore `initiative-perception`, quindi solo l'iniziativa tirata con Percezione) e `condition:deafened:auditory` (`skill-*`, condizione `item:trait:auditory`, il giocatore conferma che la prova è uditiva). Tipo stato −2; il cumulo per tipo con Spaventato/Malato ecc. è quello di `stackOptionalBonus` (peggiore, non somma). Nel pannello situazionale compaiono due righe in "Modificatori per il prossimo tiro" (si armano davvero, sono le stesse spunte che escono sul tiro).
- La regola del loader resta `conditional: true`: nessuna penalità sempre attiva.
- Test (`initiativeSkill.test.ts`): senza spunta nessuna penalità; con spunta iniziativa −2; Assordato + Spaventato 2 con spunta → −2 (non −4); Spaventato 1 → −2; la spunta non vale con altra abilità di iniziativa; prove uditive: una spunta −2 stato solo su `skill-*`; senza condizione nessuna spunta.

## Punto 3: selettori del Bonus personalizzato
Nota: il selettore non sta in `CustomBuffModal.tsx` ma in `BuffBrowser.tsx` (tab "Bonus personalizzato"); file fuori elenco modificati (segnalato al coordinatore): `src/components/desktop/BuffBrowser.tsx`, `src/utils/customBuff.ts`, `src/utils/customBuff.test.ts`, `src/utils/customBuffLibrary.ts`.
- `customBuff.ts`: nuova costante `CUSTOM_BUFF_SELECTORS` (lista dei bersagli, con le chiavi di traduzione) usata da `BuffBrowser`; aggiunti `strike-attack` ("Tiri per colpire dei Colpi", chiave esistente `situational.selector.strike-attack`) e `spell-dc` ("CD degli incantesimi", chiave esistente `situational.selector.spell-dc`). Nessuna stringa nuova in `en.ts`/`it.ts`.
- Lettori verificati: `strike-attack` in `WeaponsPanel.tsx` e `pf2e-math.ts` (lotto E), `spell-dc` in `spellRollModifiers.ts`.
- "Salva come modello": `effectsFromBuffForm` ora mappa `spell-dc` sul bersaglio di libreria `spell-dc`; per "Colpi" la libreria non ha un bersaglio equivalente, quindi il pulsante è disabilitato (`canSaveAsModel`) invece di non fare nulla in silenzio.
- Test (`customBuff.test.ts`): lista con strike-attack/spell-dc e traduzioni EN/IT; scegliendo "Colpi" il buff salvato ha `selector: 'strike-attack'`; un buff Colpi conta per `strike-attack` ma non per `spell-attack`/`impulse-attack`; `effectsFromBuffForm`.

## Giro di correzione (revisione opus)
1. **Cumulo della spunta uditiva sulle abilità**: nuova `getSkillConditionExisting(character, ability)` (`conditionModifiers.ts`) restituisce la penalità di stato/circostanza della condizione già dentro `skill.modifier`; passata come bonus esistenti (insieme ai buff) a `applyArmedModifiers` in `CombatColumn.tsx` (`handleSkillRoll`), `SkillsPanel.tsx` (nuovo prop opzionale `character`) e `MobileCharacterSheet.tsx` (`roll()` con parametro `skillAbility`, stesso difetto sul mobile). Prova: Assordato + Spaventato 1, Diplomazia con spunta → −1 netto rispetto al valore del foglio (totale −2, non −3); senza Spaventato −2.
2. **Iniziativa con un'abilità**: `OptionalRollModifier.excludeSelectors` + `modifierAppliesToRoll` (`situationalEffects.ts`), usato da `applyArmedModifiers`, `sumArmedModifiers`, `filterOptionalModifiers` (`optionalRollStore.ts`). La spunta uditiva esclude `initiative`: con iniziativa Furtività e spunta armata nessun −2 e la spunta non viene consumata; su una prova di Furtività normale vale.
3. **Nome in italiano**: `localizeSourceName` (`sourceNameLabel.ts`) cerca anche il nome della condizione (`conditionNameTranslations`): pannello e suffisso del tiro leggono "Assordato". Test su `localizeSourceName` e sul suffisso con lingua it.
4. **"Salva come modello" con Colpi**: il pulsante disabilitato ha un `title` che spiega il perché (`customBuffUi.saveAsModelUnavailable`, en/it).
- File fuori elenco toccati in questo giro (annunciati al coordinatore): `optionalRollStore.ts`, `sourceNameLabel.ts`, `MobileCharacterSheet.tsx`.
- Seguito annotato: con Privo di sensi la condizione Prono concessa sparisce quando si toglie Privo di sensi; in Foundry resta (`onDeleteActions: granter detach`). Non gestito.

## Comandi
- `npx vitest run` mirati: conditionModifiers, conditionRules, initiativeSkill, customBuff, customBuffLibrary: verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (3 warning `any` preesistenti in pf2e-loader.ts).
- Vedi sotto per i test correlati e `check:delegato`.

## Non verificato
- Nessun browser/dev server (come da brief).
- La condizione concessa non è visibile nell'interfaccia.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → aggiungi condizione "Privo di sensi": CA mostrata −6 rispetto al valore base (era −4), Percezione −4, Riflessi −4.
2. "Prono": CA −2 e tiro per colpire −2.
3. Condizione "Assordato" + tiro iniziativa (Percezione): nella finestra dadi compare la spunta "−2 Assordato" (stato); armata, il totale scende di 2. Un tiro di abilità (es. Diplomazia) mostra "−2 Assordato (solo se: azione con tratto Uditivo)".
4. +Bonus → "Bonus personalizzato": il menu "Applica a" contiene "Tiri per colpire dei Colpi" e "CD degli incantesimi"; "Salva come modello" disabilitato con Colpi, attivo con CD.

## Decisioni richieste
- Mostrare nell'interfaccia le condizioni concesse (es. "Privo di sensi (concede Accecato, Impreparato, Prono)")? Richiede un file della barra condizioni, fuori area.
- Etichetta "Tiri per colpire dei Colpi" (esistente) invece di "Colpi": va bene o preferisci una stringa nuova?
