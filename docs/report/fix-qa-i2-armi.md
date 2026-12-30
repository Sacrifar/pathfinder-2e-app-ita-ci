# Fix QA giro I-2 (armi): riga «usato» del Turbine Balzante, un nome per atomo

## Esito

**Punti 1 e 2 corretti; punto 3 è l'icona del tipo, non un dato mancante (nessuna modifica, test che lo fissa).** Branch `claude/fix-qa-i2-armi` (base `lavoro/migliorie-6`, 254cb62a1), PR in bozza verso `lavoro/migliorie-6`. Report del QA: [qa-giro-i-2.md](qa-giro-i-2.md) (righe 2c, 2d, 2f e anomalie).

1. **Riga «Turbine Balzante usato»**: il Chimera Flail non aveva la riga dell'interruttore `chimera-flail:pouncing-whirl-used` (l'atomo compariva solo dentro un `nor` accanto all'interruttore positivo, e il pannello creava le righe dei `not`/`nor` solo se la regola non nominava anche un interruttore positivo). Ora ogni interruttore proprio che una regola di danno dell'arma nomina (positivo, `not`, `nor`) ha la sua riga ([situationalEffects.ts](../../src/utils/situationalEffects.ts)). Dopo il Colpo con Turbine Balzante la riga «usato» c'è (accesa) e si spegne a mano.
2. **Un solo nome per atomo**: le condizioni «solo se» / «non:» del dado dicevano «Piroetta all'Assalto», «Corna all'Attacco», «Ultima azione: Muoversi…» mentre la riga dice «Turbine Balzante», «Corna all'Assalto», «Mezza Falcata». Controllando tutti gli atomi delle armi ho trovato lo stesso difetto molto più largo: quasi tutte le condizioni delle ~20 armi uscivano in inglese («Lit Fire Poi», «Grow Icicles», «Drink Life», «Solar Flame», «Bolt Of War»…). Ora `formatRollAtom` ([rollAtomLabel.ts](../../src/utils/rollAtomLabel.ts)) usa per quegli atomi la parte «attivazione» del nome fisso della riga (`weaponSwitchActivationName` in [rollOptionToggleName.ts](../../src/utils/rollOptionToggleName.ts)), in italiano e in inglese; la tabella di `choiceLabel.ts` è allineata. Test su tutti i 24 atomi (italiano): la condizione è esattamente l'attivazione della riga.
3. **«(+1d4 )» senza tipo nel dettaglio del tiro (Fire Poi / Glacier Hammer)**: **non è un difetto del dato: è l'icona.** Il dato porta il tipo (`ruleExtraDamage` → `extraTypedDice` → «+1d4 fuoco»). Nel risultato del tiro l'etichetta passa da `DamageLabel` ([DamageFormula.tsx](../../src/components/common/DamageFormula.tsx)), che per scelta di progetto mostra i tipi di danno tra parentesi come icone (titolo e nome accessibile = la parola, «solo resa visiva», come per «contundente» e per ogni altro tipo): chi legge il testo senza icone vede «(+1d4 )». Test DOM [DamageLabel.statoDice.dom.test.tsx](../../src/components/common/DamageLabel.statoDice.dom.test.tsx) (verde al primo lancio, non rosso): il dado di Fire Poi e di Glacier Hammer ha l'icona «fuoco» / «freddo» con title e aria-label. Nessuna modifica al codice. Se si vuole la parola accanto all'icona è una scelta di design diversa, per tutti i tipi.

## Righe per atomo (checklist 13)

Nessuna estensione di comportamento ad altre armi: solo i nomi. Per ognuno, nome della riga (approvato dall'utente, descrizione già letta nel fix precedente) e test che lo copre: tutti in `fixQaI2Armi.test.ts` «Un solo nome per atomo»:

`drink-life` (Lama Succhiasangue – Bere la Vita), `chop-down` (Intagliatore – Abbattere), `chimera-flail:pouncing-whirl` (– Turbine Balzante), `…-used` (– Turbine Balzante usato), `chimera-flail:stride-half` (– Mezza Falcata), `chimera-flail:charging-horns` / `-used` (– Corna all'Assalto / usate), `chimera-flail:bursting-breath-used` (– Soffio Esplosivo usato), `alkenstar-criminal`, `lit-fire-poi` (Acceso), `grow-icicles`, `reactive-snap`, `mageslayer`, `target:oathbow`, `retribution-axe`, `stoke-flames`, `electrify`, `hunters-bow-extra-dice`, `used-elemental-form`, `tear-teeth`, `bored-weapon`, `insulted-weapon`, `solar-flame`, `bolt-of-war`.

## Description italiane allineate ai nomi approvati (revisione di #216)

Controllate con grep (e con il test «Le description italiane delle armi…» in `fixQaI2Armi.test.ts`) le description italiane di tutte le armi con una attivazione col nome approvato. Divergenze trovate e corrette in [equipment-combat.it.json](../../src/data/i18n/equipment-combat.it.json) (in `equipment.it.json` nessuna; la frase letta e la `description` inglese del JSON sono la fonte, nessun comportamento cambia):

| Arma | Nome nella description prima | Dopo | Test |
| --- | --- | --- | --- |
| Chimera Flail | «Piroetta all'Assalto», «Corna all'Attacco» | «Turbine Balzante», «Corna all'Assalto» (Soffio Esplosivo già giusto) | sì |
| Blood-Drinker Blade (Greater) | «Bevi Vita» (due volte), «lama beve-sangue» | «Bere la Vita», «lama succhiasangue» | sì |
| Blood-Drinker Blade | «lama beve-sangue» (attivazione già «Bere la Vita») | «lama succhiasangue» | sì |
| Hydra Head Club | «Scatto Reattivo» | «Morso Reattivo» | sì |
| Storm Hammer | «Elettrificare» | «Elettrizzare» | sì |
| Carver-cutter (4 gradi), Glacier Hammer, Smoking Sword, Iris of the Sky, Jistkan War Crossbow, Blood Red Bludgeon (2 gradi) | già giusti («Abbattere», «Far Crescere Ghiaccioli», «Attizzare le Fiamme», «Ardere il Cielo», «Dardo di Guerra», «Strappare i Denti») | – | sì |

Le altre armi (Duchy Defender, Fire Poi, Mageslayer, Oathbow, Piston Gauntlets, Retribution Axe, Hunter's Bow, Golden Blade of Mzali, Gloom Blade, Boastful Hunter, Lumber Lord's Axe) non hanno un'attivazione col nome approvato nella description: nessuna divergenza. Il test è stato scritto dopo la correzione dei dati (le divergenze le avevo viste col grep sui dati prima di correggere), quindi non l'ho visto rosso.

## File e comportamento

[situationalEffects.ts](../../src/utils/situationalEffects.ts), [rollAtomLabel.ts](../../src/utils/rollAtomLabel.ts), [rollOptionToggleName.ts](../../src/utils/rollOptionToggleName.ts), [choiceLabel.ts](../../src/utils/choiceLabel.ts) (e il suo test, che attendeva i vecchi nomi: riscritto sulla regola «un atomo, un nome»), test nuovo [fixQaI2Armi.test.ts](../../src/utils/fixQaI2Armi.test.ts).

## Comandi eseguiti

- `fixQaI2Armi.test.ts` + tutti i test che toccano `formatRollAtom`, gli atomi o i nomi (grep su `rollAtomLabel`, `useRollAtomFormatter`, `Piroetta`, `pouncing`…): 33 file / 355 test verdi; `importCycles`, `startupClosure`, `gameDataModuleScan` (isolato) verdi.
- test:guardie: esito: non lanciato (via del coordinatore).

## Test visti rossi prima del fix

- Punto 1: «dopo il Colpo con Turbine Balzante acceso la riga «usato» compare» rosso (nessuna riga `…pouncing-whirl-used`).
- Punto 2: 23 atomi rossi (nomi inglesi o diversi dalla riga), poi verdi.
- Punto 3: nessun test rosso (è la resa a icona prevista; il test DOM lo fissa).

## Non verificato

- Nel browser nulla. Suite completa, audit, build: coordinatore.

## Da ricontrollare nel browser

1. Chimera Flail con testa di leone: accendi «Turbine Balzante», fai il Colpo: la riga si spegne e compare «Flagello della Chimera – Turbine Balzante usato», accesa; si può spegnere.
2. Nel dado del Chimera Flail e delle altre armi le condizioni «solo se» / «non:» usano gli stessi nomi della riga, in italiano.
3. Fire Poi / Glacier Hammer: il «(+1d4 …)» nel dettaglio del tiro mostra il tipo (punto 3 non toccato).

## Checklist

1. Test rosso prima del fix: **sì** per i punti 1 e 2; **no** per il 3 (non riprodotto).
2. Stringhe in entrambe le lingue: **sì** (nome dell'attivazione in IT e EN).
3. Nomi inglesi nell'interfaccia italiana: **sì**, anzi chiusi quelli delle condizioni delle ~20 armi.
4. Slug e `_id`: **sì**.
5. Livello: **n.a.**
6. Righe inerti nel pannello: **sì** (le righe nuove sono interruttori che i pezzi leggono).
7. Dati calcolati non salvati: **sì**.
8. Desktop e mobile: **n.a.** per il codice.
9. Doppia applicazione: **sì**.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: nomi già approvati; nessuna nuova regola.
12. Advisor: non consultato.
13. Estensione ad altri oggetti: **sì**, elenco sopra (solo nomi, test su ognuno).
14. Test di tutta l'area: **sì** (grep su atomi e nomi, 33 file; `choiceLabel.test.ts` riscritto sulla regola).

## Decisioni richieste

- Punto 3: confermare che l'icona senza parola accanto va bene (scelta di progetto per tutti i tipi); altrimenti è un lavoro di design a parte, non di questo fix.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
