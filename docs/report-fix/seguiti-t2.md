# Report T2 — oggetti con modalità (Chimera Flail, Nosoi Charm Greater)

## Esito
1. **Chimera Flail**: la scelta della testa (`chimeraFlail:head` = dragon/lion/goat) e del tipo di danno della testa di drago (`dragonHeadDamage`) compaiono già come scelte dell'arma (meccanismo generico `getItemRuleChoices` + `weaponModes`). Mancavano due cose, corrette:
   - il tipo di danno della testa di drago usciva come template grezzo `{item|flags.system.rulesSelections.dragonHeadDamage}`: ora `getWeaponOwnRuleModifiers` riceve le scelte (`selections`) e lo risolve (nessuna scelta → senza tipo, mai il template);
   - le opzioni `nor` del predicato (Pounce Whirl / Pouncing Whirl usato) diventavano conferme *positive*; ora sono `not:<atomo>`.
   Con la testa scelta restano solo i modificatori di quella testa; senza scelta ognuno resta dietro la condizione "solo se: <testa>".
2. **Nosoi Charm (Greater)**: funzionava già senza modifiche (stessa RollOption `nosoi-charm-greater` con +3, gestita dal meccanismo generico). Aggiunto solo il test.
3. Etichette IT: `dragon/lion/goat` e i predicati sono già coperti (tratto "dragon" + tabella esistente); aggiunto test in `choiceLabel.test.ts`, nessuna voce nuova nella tabella.
4. Audit: aggiunte a `SUBOPTION_HANDLERS` le voci `chimera-flail:head` e `nosoi-charm-greater` (rigenerazione dei report audit NON fatta).

## File cambiati
`src/utils/weaponOwnRules.ts`, `src/utils/weaponOptionalModifiers.ts`, `src/utils/itemModes.test.ts`, `src/utils/choiceLabel.test.ts`, `src/audit/suboptions.handlers.ts`.

## Comandi
- `npx vitest run` su itemModes, choiceLabel, weaponOwnRules, weaponOptionalModifiers, WeaponOptionsModalModes: 5 file, 49 test verdi.
- `npm run check:delegato`: ROSSO solo per `src/utils/tmpProbe.test.ts` (file di sonda di un'altra sessione, non mio); stili, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi OK.

## NON verificato
- Suite completa e browser. La categoria "precisione" del +1 della testa di leone non è trasmessa al modificatore (resta untyped, come per le altre regole proprie delle armi).
- I tratti per testa (ItemAlteration) non applicati (già annotato nel lotto E).

## Da ricontrollare nel browser
- Fixture: PG con Chimera Flail impugnata → Opzioni arma: select "testa" (Drago/Leone/Capra) e select del tipo di danno del drago; scegliendo Drago + Fuoco il tiro del danno offre +1 Fuoco; Leone offre i d4/+1 solo con le conferme "Spento"; senza scelta le voci hanno "solo se: Drago/Leone/Capra".
- Nosoi Charm (Greater) investito: select Performance/Diplomazia, +3 offerto solo per la modalità scelta.
