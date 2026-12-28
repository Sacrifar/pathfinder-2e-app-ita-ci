# SF2 lotto BASSE F

Branch `lavoro/sf2-basse-f` (da `lavoro/seguiti-finali-2`). Destinatario: Coord-A.

## Esito
I tre rilievi erano ancora presenti (verificato nel codice prima di toccare) e sono chiusi.

1. **B486, parte inviata in sessione**: `manualRollLabel` ([rollLabel.ts](../../src/utils/rollLabel.ts)) pubblicava `{k:'ui.manualRoll'}`; un client con PWA vecchia, che non conosce la chiave, leggeva la chiave grezza. Ora la parte è `{en:'Manual Roll', it:'Tiro manuale'}` (testi presi dai dizionari `en.ts`/`it.ts`, nessuna stringa duplicata a mano) + `{s:' d4'}`. Il formato `{en, it}` è già quello dei nomi di Colpi e abilità: lo capiscono client vecchi e nuovi. Il titolo del tiro (`label`) resta nella lingua del tiratore.
2. **B486, test su handleManualRoll**: nuovo [GlobalDiceDisplay.manualRoll.test.ts](../../src/components/common/GlobalDiceDisplay.manualRoll.test.ts) (scansione del sorgente: il componente monta il dado 3D e non si renderizza nei test, come le altre scansioni del repo): il gestore costruisce titolo e parti con `manualRollLabel(sides, t, language)`, li passa a `rollDice(formula, label, { labelParts })`, non compone etichette a mano, e il pulsante del pannello lo chiama.
3. **«Sazio» / «pienamente sazio» (Ghoul)**: regola da Glutton for Flesh (descrizione JSON): «fully satiated» è un caso di «satiated» (`RollOption ghoul-fully-satiated` con predicato `ghoul-satiated`; «se sei pienamente sazio quando un'abilità finirebbe la sazietà, resti sazio» riguarda il downgrade, non lo spegnimento manuale della sazietà). Già accendere «pienamente sazio» accendeva «sazio»; ora spegnere «sazio» spegne anche «pienamente sazio» (prima restava acceso, senza effetto sulla scheda ma sporco e ricompariva con «sazio» riacceso). Implementazione: `setSituationToggle` ([situationalToggles.ts](../../src/utils/situationalToggles.ts)) chiede a un secondo resolver registrato da [activeRules.ts](../../src/utils/activeRules.ts) (`dependentToggleAtoms`: i toggle accesi il cui RollOption richiede quell'atomo con un predicato positivo) quali toggle spegnere a cascata: stessa architettura del resolver dei requisiti (nessun ciclo di import).

## Prove (ingresso → risultato)
- `manualRollLabel(4, it, 'it')` → parti `[{en:'Manual Roll', it:'Tiro manuale'}, {s:' d4'}]`, nessuna parte `k`; renderizzate con un `t` che restituisce la chiave: «Manual Roll d4» in en, «Tiro manuale d4» in it; `localizedRollLabel` di un lettore en/it segue la sua lingua.
- Ghoul Fighter L10 (Ghoul Dedication, Grave Strength, Glutton for Flesh): «pienamente sazio» acceso → entrambi accesi; spegni «sazio» → `activeToggles` vuoti e Velocità = base. Spegni solo «pienamente sazio» → resta «sazio» (+5). «Sazio» spento con un altro toggle estraneo acceso → l'altro resta.

## File
- [src/utils/rollLabel.ts](../../src/utils/rollLabel.ts) (+ `rollLabel.test.ts`), [GlobalDiceDisplay.manualRoll.test.ts](../../src/components/common/GlobalDiceDisplay.manualRoll.test.ts) (nuovo).
- [src/utils/situationalToggles.ts](../../src/utils/situationalToggles.ts), [src/utils/activeRules.ts](../../src/utils/activeRules.ts) (+ `situationalGhoulSatiated.test.ts`).
- Nessuna chiave i18n nuova, `src/data/pf2e/` intatto.

## Comandi
- `npx vitest run` su importCycles, situationalEffects/Ghoul/NoChange/Toggles/Unresolved, rollLabel, GlobalDiceDisplay (manualRoll, reopen) → 9 file, 71 test verdi.
- `npx tsc -b` → 0 errori; `npx eslint` sui 6 file toccati → 0.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → vedi messaggio a Coord-A.

## Da ricontrollare nel browser
- Scheda → pannello dadi → «Tiro rapido» d4: il titolo nel registro è «Tiro manuale d4» in italiano, «Manual Roll d4» in inglese. In sessione, un secondo giocatore con lingua diversa lo legge nella propria lingua.
- Ghoul con Glutton for Flesh: pannello situazionale, accendi «pienamente sazio» (si accende anche «sazio»), spegni «sazio»: si spegne anche «pienamente sazio» e la Velocità torna alla base.

## Non verificato
- Nessun browser; nessun client vecchio reale (compatibilità dedotta dal formato `{en,it}` già in uso); suite completa non lanciata; `pf2e-reviewer` non lanciato.
- Il test del punto 2 è una scansione di sorgente (non un render): protegge dal ritorno di un'etichetta composta a mano, non dal comportamento a schermo.

## Lezioni
Nessuna nuova.
