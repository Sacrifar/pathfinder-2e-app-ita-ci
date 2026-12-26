# Lotto D: opzioni dei talenti (RollOption con suboptions)

## Meccanismo
- `listFeatDailyPicks` (`src/utils/featDailyPicks.ts`) ora offre anche i talenti la cui `RollOption` ha ≥ 2 suboptions e i cui valori compaiono nei predicati delle altre regole come `"<opzione>:<valore>"` (`kind: 'option'`; i talenti con `rulesSelections` restano `kind: 'daily'`, invariati). La scelta è libera (si cambia in ogni momento), senza scelta la variante non si applica.
- `featRulePickState` (stesso file): dice se una regola legge la scelta del proprio talento.
- `situationalEffects.ts` (FUORI dalla lista del brief, modifica minima, chiesta al coordinatore, nessuna risposta; file non toccato da altri): (1) una regola che legge la scelta ed è risolta resta offerta per tiro invece di sparire come "sempre attiva"; (2) `AdjustModifier` upgrade del talento applicato ai modificatori opzionali del talento.
- Pannello (`SituationalEffectsPanel.tsx`, usato da desktop e mobile): nuovo gruppo "Opzioni dei talenti" separato dalle "Scelte giornaliere"; etichette `situational.pickOption.*` in en/it (traduzioni italiane nuove: da convalidare, es. "Colpito" per il valore `sucess`, "Ragnatele").

## Voci (frase della regola → esito)
| Talento | Frase | Esito |
|---|---|---|
| Do You Know Who I Am? | "+1 circumstance bonus … in a city or +2 … in a metropolis" | modificatore Intimidation 1 / 2 (test) |
| Rearing Display | "+1 … (+2 if the Strike was a critical hit)" | 1 / 2 (test) |
| Web Walker | "+2 … against … webbing … +1 … other effects that snare" | 2 / 1 (test); il degrado "successo → critico" resta nella logica salvezze esistente |
| Discerning Strike | "additional 1d6 precision … 1 point of persistent bleed [con Thorough Reports]" | 1d6 sempre; bleed 1 solo con Thorough Reports, come voce da confermare a mano (`strike-damage` non è mappato in `recalcModifiers`: nessun numero automatico) (test) |
| Death from Above | "Critical Success … Strike gains …" (dadi contundenti) | dadi solo con successo critico (test) |
| Lethal Finisher | "Critical Success 6 … Success 6d6 …" | 4 gradi tutti selezionabili: 6 fissi / 6d6 (test) |
| Unsheathing the Sword-Light | "damage equal to double the spell's rank" | nessun selettore: le 10 opzioni sono il grado dell'incantesimo di Spellstrike, già letto da `magusFeatEffects.ts` (2 × grado). Verificato leggendo, senza test |

## NON coperte (nessuna regola consuma il valore)
- Chronoskimmer Dedication: usa `SubstituteRoll` su `initiative`, non letto dal motore; il selettore compare ma nessun numero cambia.
- Golden Dragon's Bounty (materiale del danno) e Attunement Shift (terreno): nessuna regola usa `<opzione>:<valore>`: il selettore non compare. Servono un modello dedicato (materiale dell'incantesimo / attunement del Geomante).

## Audit suboptions
`src/audit/suboptions.handlers.ts`: aggiunti web-walker, rearing-display, do-you-know-who-i-am?, discerning-strike, lethal-finisher, unsheathing-the-sword-light, death-from-above. Righe non coperte: 25 → 23 (la baseline 30 era anteriore alle voci del lotto E già in file); handler visti 6 → 8.

## Verifiche
`featOptionPicks.test.ts` 8 verdi; regressione situational*/recalcDefenses/saveDegreeAdjust 55 verdi; audit suboptions verde; `tsc -b` e eslint sui file toccati puliti.

## Da ricontrollare nel browser (1440 e 375 px)
Scheda con Do You Know Who I Am? (liv 12), Web Walker o Lethal Finisher: pannello situazionale → gruppo "Opzioni dei talenti": la select elenca le opzioni con etichette leggibili, la scelta cambia il bonus mostrato nei modificatori per tiro; nessun testo troncato su 375 px.

## Righe toccate in `src/utils/situationalEffects.ts` (autorizzate dal coordinatore)
- riga 21: import di `featRulePickState`.
- righe ~411-415: `pickRule` (regola del talento che legge la propria scelta, risolta) evita il ritorno anticipato "sempre attiva" e conta come "per tiro".
- righe ~609-616: ciclo `AdjustModifier` upgrade sui modificatori opzionali del talento (solo con scelta combaciante).
Test: upgrade (Do You Know Who I Am?, Rearing Display, Web Walker), `pickRule` (bleed di Discerning Strike), non regressione (Toughness non produce voci, Eyes of the Cat resta +2). Eseguiti con situationalEffects/Unresolved/Toggles e SituationalOnlyIfText: verdi.
