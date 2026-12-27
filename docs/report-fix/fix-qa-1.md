# Report Fix QA 1: logica (2026-11-13)

Sessione "Fix QA 1: logica (ex riserva)". Brief: `docs/report-fix/fix-qa-BRIEF.md`, sezione "Fix 1". Nessun commit, nessun git che scrive.

## Esito per punto

### 1. Chimera's Claw: scelta della testa irraggiungibile — CORRETTO
- Difetto confermato. Causa: il select delle modalità (`getItemRuleChoices` → `ruleChoices` dell'`EquippedItem`) esisteva solo nel dettaglio oggetto di GearPanel; le armi hanno il proprio modale "Opzioni arma" (`WeaponOptionsModal`), che non lo mostrava. La logica (`weaponModes` / `getWeaponOwnRuleModifiers`) era già giusta: mancava solo il punto dove scegliere.
- Fix: in `WeaponOptionsModal.tsx` nuova sezione "Opzioni oggetto" (prima colonna, in cima) con un select per ogni modalità dell'arma (`getItemRuleChoices(weapon.rules)`), salvata in `ruleChoices` della voce al "Dai". Compare solo sulle armi con modalità. Etichette: i valori passano da `localizeChoiceValue` (`src/utils/choiceLabel.ts`, consegnato da Fix 2: "Testa di drago/gatto/capra" in italiano), l'etichetta del select da `gear.itemChoice.<flag>` con ripiego.
- Nota sul comportamento "senza scelta": il modificatore +2 veleno persistente resta offerto con condizione "solo se: Dragon Head" (come il Nosoi Charm senza scelta); con la testa scelta diventa applicabile senza condizioni, con un'altra testa sparisce. L'idea "senza scelta non applicato" è quindi rispettata (resta dietro la condizione).
- Test: `src/components/desktop/WeaponOptionsModalModes.test.tsx` (nuovo: select presente con la scelta salvata selezionata, assente su una spada); `src/utils/itemModes.test.ts` (nuovo caso: arma appena aggiunta, non impugnata, scelta Dragon Head → 1 modificatore senza condizioni; senza scelta → 1 con condizione).

### 2. Spell Trickster Dedication: "Scelta richiesta" sulla seconda scelta facoltativa — CORRETTO
- Difetto confermato: `optional: true` della regola era letto da `parseFeatChoices` ma non arrivava allo slot del piano; `isPlanChoiceRequired` marcava richiesto ogni slot vuoto con opzioni. Desktop e mobile usano lo stesso `choiceRequired` (`levelSections.ts`), quindi un solo punto.
- Fix: `PlanChoice.optional` (`planChoiceTypes.ts`), valorizzato in `featPlanChoices.ts` da `choice.optional`; `isPlanChoiceRequired` (`planChoiceRequired.ts`) restituisce `false` per gli slot opzionali (la riga mostra "Non selezionato").
- Test: `planChoiceRequired.test.ts` (slot opzionale mai richiesto, non opzionale sì); `grantedFeatChoiceLotA.test.ts` (slot reali del Dedication: A senza `optional`, B `optional: true`; richiesto solo A).

### 3. Do You Know Who I Am?: "+1 Intimidire" con "— nessuna —" — CORRETTO
- Descrizione letta nel JSON: il bonus (+1 città, +2 metropoli, +3 Absalom) spetta solo in una città/metropoli; senza posizione nessun bonus. La regola Foundry è `FlatModifier` con predicato sul bare-option `do-you-know-who-i-am` (RollOption con suboptions), che in Foundry è acceso solo dopo la scelta di una suboption.
- Conflitto con un test esistente: `featOptionPicks.test.ts` affermava "nessuna scelta → +1". Confrontati requisito del brief, testo del talento e test: il test fissava il comportamento che il QA ha segnalato come errore e il testo lo smentisce; l'ho cambiato in "nessuna scelta → nessun modificatore" (città +1 e metropoli +2 invariati).
- Fix: nuova `featRuleNeedsMissingPick` (`featDailyPicks.ts`: la regola di un talento richiede il bare-option di una propria RollOption con suboptions senza scelta) usata in `collectSituationalEffects` (`situationalEffects.ts`, modifica puntuale di 2 righe + import) per non offrire la regola. Effetto generale: qualunque talento con lo stesso schema (bare-option richiesto, nessuna scelta) non offre più nulla finché non si sceglie. La suite correlata (270 test) è verde.
- Test: `featOptionPicks.test.ts` (senza scelta `[]`, Città `[1]`, Metropoli `[2]`).

### 4. Icona Punto Focus già "used" appena la riserva nasce — CORRETTO (era un difetto)
- Causa: i blocchi `spellcasting` creati per chi non è incantatore (`processDevotionSpells` ecc.) partono con `focusPool: { current: 0, max: 0 }`; `updateFocusPool` poi alza il max ma faceva `min(current, max)`, quindi la riserva nasceva con 0/1 (icona "used"). Su un guerriero con Blessing of the Sun Gods.
- Fix: in `updateFocusPool` (`recalcSpells.ts`) se il max salvato era 0 la riserva parte piena; un punto già speso resta speso (max salvato > 0 → `min(current, max)` come prima).
- Test: `archetypeDomainFeats.test.ts` (riserva nata: 1/1; poi 0/1 resta 0/1 dopo il ricalcolo).
- Effetto collaterale voluto: un PG che porta il max a 0 (livello scende sotto la soglia) e lo rialza si ritrova la riserva piena.

## File cambiati
`src/components/desktop/WeaponOptionsModal.tsx`; `src/components/desktop/WeaponOptionsModalModes.test.tsx` (nuovo); `src/utils/itemModes.test.ts`; `src/utils/planChoiceTypes.ts`; `planChoiceRequired.ts` (+ test); `featPlanChoices.ts`; `grantedFeatChoiceLotA.test.ts`; `featDailyPicks.ts`; `situationalEffects.ts`; `featOptionPicks.test.ts`; `recalcSpells.ts`; `archetypeDomainFeats.test.ts`.
Nessuna modifica a `en.ts`/`it.ts`/`translations.ts` (riuso `gear.itemChoices` e `gear.itemChoice.*` esistenti).

## Comandi ed esito
- Test mirati: `itemModes`, `WeaponOptionsModalModes`, `EquipmentOptions`, `planChoiceRequired`, `grantedFeatChoiceLotA`, `levelSections`, `featOptionPicks`, `situationalEffects`, `SituationalOnlyIfText`, `archetypeDomainFeats`, `sorcererBloodlineSpells`, `mobileSheetUpdates`, `archetypeSpellPicks`, `archetypeSpellFeats`, `customEffects`: verdi.
- Correlati (situational*, featDaily*, weapon*, WeaponsPanel*, FeatsPanel*, featPlan*, planChoice*, MobileCharacterSheet): 31 file, 270 test verdi.
- `npm run check:delegato`: VERDE (178 file cambiati nel worktree condiviso; tsc -b 0 errori; eslint 0 problemi su 76 file; chiavi i18n allineate; dati intatti). Avviso non mio: stile inline in `ContentBrowser.tsx` (Fix 3).

## NON verificato
- Nessun controllo nel browser (non richiesto dal brief). Il test di prima/dopo del punto 4 non è stato eseguito senza il fix (ragionamento sul codice: l'iniziatore crea `{0,0}`).
- Suite completa non lanciata (spetta al coordinatore).
- Le etichette inglesi del select di Chimera's Claw dipendono da Fix 2.

## Da ricontrollare nel browser
1. Fixture `A-guerriero-hardlight-buckler-L6`, tab Armi → "+ Aggiungi arma" → "Artiglio della Chimera" → Dai → "Opzioni arma": in cima, sezione "Opzioni oggetto" con select della testa (Cat/Dragon/Goat Head). Scegliere "Dragon Head" → "Dai": nelle spunte della scheda arma il +2 veleno persistente non ha più "solo se: Dragon Head". Scegliere "Cat Head": la spunta scompare. Controllare a 1440 e 375 px.
2. Spell Trickster Dedication (livello adatto): seconda riga di scelta vuota mostra "Non selezionato", non "Scelta richiesta", né in desktop (barra livelli) né su mobile (375 px); la prima vuota continua a dire "Scelta richiesta".
3. Talento Do You Know Who I Am? (Dandy, livello 12, es. fixture con il talento): pannello situazionale con "— nessuna —": nessun "+1 Intimidire"; scegliere "Città": +1; "Metropoli": +2.
4. Guerriero senza focus + talento Blessing of the Sun Gods (scelta di un dominio): tab Incantesimi, la riserva Focus mostra l'icona piena (1/1), non "used"; usarla e ricalcolare (es. cambiare livello) non la ricarica.

## Seguito: talenti con lo stesso schema di Do You Know Who I Am? (richiesta del coordinatore)

Test aggiunto: `featOptionPicks.test.ts` "no pick, no modifier" (Web Walker senza scelta → 0 modificatori del talento; 12/12 verdi).

Ricerca: script nello scratchpad su tutti i JSON di `src/data/pf2e/feats`: talenti con una `RollOption` con `suboptions` e un'altra regola il cui predicato nomina l'opzione nuda (senza `:valore`). 20 talenti. `featRuleNeedsMissingPick` agisce solo sulle regole che `collectSituationalEffects` descrive (`EFFECT_KEYS`: Sense, BaseSpeed, Resistance, Weakness, Immunity, FastHealing, CreatureSize, FlatModifier, DamageDice, MultipleAttackPenalty, AdjustDegreeOfSuccess, DamageAlteration). Sotto, per ciascuno, se "niente senza scelta" è corretto secondo la descrizione.

**Toccati dalla modifica (regola in `EFFECT_KEYS`):**
| Talento | Suboption | Regola | "Niente senza scelta" corretto? |
|---|---|---|---|
| Do You Know Who I Am? | city / metropolis | FlatModifier Intimidazione | Sì: il bonus c'è solo in città/metropoli. |
| Web Walker | other-snaring / webbing | FlatModifier CA e tiri salvezza | Sì: +2 contro ragnatele, +1 contro altri effetti che imprigionano; la scelta stabilisce quale. |
| Rearing Display | sucess (sic, nel dato) / critical-success | FlatModifier Intimidire (con `action:demoralize`) | Sì: +1 su colpo, +2 su colpo critico; la scelta stabilisce quale. |
| Crystal Healing | 1 / 2 / 3 | FlatModifier Occultismo (bonus dalla scelta) | Sì: il bonus (+1/+2/+3) dipende dal valore delle gemme e dal grado, e il valore viene dalla scelta. |
| United Assault | 1 / 2 / 3 / 4 | FlatModifier danno (+AdjustModifier) | Sì: il bonus è pari al numero di creature, 0 creature = nessun bonus. |
| Withstand the Storm | cold/electricity/fire/poison/sonic | Resistance | Sì: la resistenza vale solo contro il tipo di danno scelto. |
| Consume Power | acid/electricity/fire/sonic | Resistance | Sì: "choose one eligible type". |
| Energized Spark | 10 tipi di danno | DamageAlteration | Sì: senza tipo scelto non c'è alterazione. |
| Impossible Riposte | 15 tipi di danno | DamageAlteration | Sì: il tipo è quello dell'attacco deviato, quindi è sempre una scelta. |
| Starshot Arrow | force / spirit | DamageAlteration | Sì: "your choice of force or spirit". |
| Draining Strike | 1 / 2 / 3 | DamageDice (numero di thrall distrutti) | Sì, con riserva: l'1d6 base spetta distruggendo almeno un thrall, che è la scelta "1". |
| **Discerning Strike** | recall-knowledge / thorough-reports | DamageDice 1d6 precisione | **Corretto per lo schema ma più sensibile**: l'1d6 spetta in ogni caso; la scelta distingue solo se si aggiunge il sanguinamento. Senza scelta il d6 non è più offerto finché non si sceglie "recall-knowledge". |
| **Counterclockwork Focus** | none / adamantine / cold-iron / orichalcum | DamageDice 2d6 contro costrutti | **Corretto per lo schema ma più sensibile**: i +2d6 contro i costrutti spettano a prescindere dal materiale; la scelta serve al materiale (esiste "none"). Senza scelta i dadi non sono offerti. |

Per Web Walker, Rearing Display, Discerning Strike e Counterclockwork Focus il bonus spetta comunque in uno dei casi coperti dalle suboption, quindi con la scelta fatta nulla si perde; senza scelta l'utente non vede il bonus finché non la fa (come per Do You Know Who I Am?). Nessuno è chiaramente sbagliato; gli ultimi due sono i candidati a una scelta predefinita se in uso il comportamento risultasse scomodo.

**Non toccati (regola fuori da `EFFECT_KEYS`, nessun effetto della modifica):** Darklands Light (TokenLight), Godling Dedication (ActiveEffectLike), Speak for the Gravelands (ItemAlteration), Flexible Nexus (ItemAlteration), Palatine Enchantment (AdjustStrike), Death from Above (ItemAlteration), Unsheathing the Sword-Light (Note).
Ricerca limitata ai talenti: non ho cercato nei privilegi di classe, nelle eredità e negli oggetti (le regole degli oggetti con suboptions seguono il percorso `itemRuleChoices`, non `featRuleNeedsMissingPick`).
