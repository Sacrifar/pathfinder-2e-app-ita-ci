# Triage 251, classe B applicata (2026-11-23)

## Esito

Fatto. Branch `claude/triage-b-ignorate` (base `origin/lavoro/migliorie-6` a 2c26f8c47), PR in bozza verso `lavoro/migliorie-6`.

L'audit K16 passa da **251 a 133** regole non coperte nei tipi parziali, su 12.774 regole totali. Lo scarto con le 132 previste viene da Melodious Spell, che è passata da C ad A.

| Tipo | Non coperte prima | Non coperte dopo | Ignorate con motivo prima | Ignorate con motivo dopo |
|---|---:|---:|---:|---:|
| ItemAlteration | 171 | 83 | 824 | 912 |
| DamageDice | 56 | 46 | 13 | 23 |
| GrantItem | 22 | 3 | 17 | 36 |
| AdjustStrike | 1 | 0 | 2 | 3 |
| CriticalSpecialization | 1 | 1 | 1 | 1 |
| **Totale** | **251** | **133** | | |

Le «ignorate» crescono esattamente di 88, 10, 19 e 1, cioè le occorrenze B di `docs/report/triage-251.md`: ogni chiave aggancia.

**Melodious Spell va in A, lotto L13.** Conceal Spell è già in `SPELLSHAPE_EFFECTS` con `traits: ['subtle']`: la barra del lancio mostra già il tratto Celato per un plasmaggio equivalente. La limitazione con un'azione combinata (l'incantesimo deve avere un tratto uditivo, emotivo, sonoro o visivo) resta un promemoria breve sulla voce, non un blocco. Al tavolo il giocatore vede lo stesso tratto con entrambi i plasmaggi.

## File e comportamento

- `src/audit/ruleCoverage.json`: 93 chiavi nuove in `ignoredOccurrences`, con il loro motivo.

  | Tipo | Chiavi |
  |---|---:|
  | ItemAlteration (blocco nuovo) | 68 |
  | DamageDice | 5 |
  | GrantItem | 19 |
  | AdjustStrike | 1 |

  Ho controllato con uno script nello scratchpad che il JSON coincida con i quattro blocchi `json` del triage: 93 chiavi, 0 differenze di tipo, chiave o motivo.
- `src/audit/ruleCoverage.audit.test.ts`:
  - l'attesa di AdjustStrike passa da `{ uncovered: 1, ignoredByDesign: 2 }` a `{ uncovered: 0, ignoredByDesign: 3 }`, con il commento aggiornato (Elemental Spark è ignorata, resta Secrets of Steel);
  - `arrayContaining` ha una chiave B per tipo. Il controllo «ogni chiave trova almeno un'occorrenza» copre già tutte le 93.
- `docs/report/copertura-regole.md`: riga in testa con i nuovi totali.
- `docs/report/triage-251.md`: Melodious Spell portata da C ad A. Cambiano:
  - riga e sezione di L13 (ora 5 occorrenze);
  - totali (A 133, C 0);
  - sezione C;
  - riga «B applicate».

Nessun codice dell'app toccato: cambiano solo la classificazione dell'audit e i suoi test.

## Comandi eseguiti

- `npm ci --ignore-scripts` nel worktree nuovo: ok.
- `npm run generate:pf2e-data`: ok.
- `npx vitest --run --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts`, tre giri:
  - sulla base: verde, 251 (21 test);
  - con il solo JSON cambiato: 1 rosso atteso, l'attesa di AdjustStrike, con 133 non coperte;
  - dopo l'aggiornamento del test: vedi `test:guardie`.
- `npm run test:guardie`: esito in fondo.

## Checklist

1. Test rosso prima del fix: **sì**. L'attesa `AdjustStrike { uncovered: 1, ignoredByDesign: 2 }` era rossa con il solo JSON cambiato.
2. Stringhe in entrambe le lingue: **n.a.** Nessun testo dell'interfaccia; i motivi dell'audit sono in italiano come gli altri.
3. Nomi inglesi nell'interfaccia italiana: **n.a.** Nessuna interfaccia toccata.
4. Slug e `_id`: **n.a.** Le chiavi sono `categoria/nome|forma`, come le scrive l'audit (formato verificato dal test esistente).
5. Livello: **n.a.** Nessun lettore nuovo.
6. Righe inerti nel pannello situazionale: **n.a.** Il pannello non è toccato.
7. Dati calcolati salvati nell'inventario: **n.a.**
8. Desktop e mobile: **n.a.** Nessuna schermata toccata.
9. Doppia applicazione: **sì**. Le chiavi «letta da X» puntano a moduli dedicati chiamati davvero dalla scheda (grep dei chiamanti nel triage). Ignorarle evita che un lotto futuro le legga una seconda volta.
10. Il report dice quello che fa il codice: **sì**. Conteggi presi dall'audit prima e dopo e confronto del JSON fatto con uno script.
11. Regola dal manuale: **n.a.** Nessuna regola di gioco implementata. Il motivo di ogni chiave viene dalla description della fonte, letta nel triage.
12. Advisor: **sì**. Consultato prima di decidere Melodious Spell e sull'ordine dei controlli (vedi «Advisor»).

## Test visti rossi prima del fix

- `src/audit/ruleCoverage.audit.test.ts` › «ogni tipo di regola dei dati e' classificato; riepilogo dei tipi parziali»: rosso sull'attesa di AdjustStrike con il solo JSON cambiato (`expected … to match object { uncovered: 1, ignoredByDesign: 2 }`). Verde dopo l'aggiornamento.

## Non verificato

- I motivi «letta da X» sono verificati con il grep dei chiamanti, non con un test sul risultato. Il caso più debole è Parallel Breakthrough `selector:spell-damage`: non ho provato che l'amp di un trucchetto preso da un'altra mente compaia in `PsychicAmpPanel`.
- Non ho dichiarato «letto altrove» nel codice (`MAPPA-APP.md` 1.5): ho cambiato solo `ruleCoverage.json`. Due punti da segnalare:
  - Per le forme `not-read:read-elsewhere:*` la voce in `ignoredOccurrences` basta; Elemental Spark invece è `not-read:item-choice:*`.
  - Il commento di `ITEM_ALTERATION_PER_ACTION_SLUGS` (`strikePropertyRules.ts`) dice ancora che Blessed Sentinel e Overwhelming Blow «restano non coperte nell'audit». Ora sono ignorate con motivo: Overwhelming Blow perché è letta da `fighterStrikeModifiers.ts`, Blessed Sentinel perché il tratto santo non cambia numeri. Il commento va aggiornato da chi tocca quel file (fuori dal mio ambito).
- Non lanciati: `check:delegato --audit`, la suite completa e la CI. `tsc -b` è passato dentro `check:delegato`.

## Advisor

Una consultazione, con tre conseguenze:

1. Melodious Spell va in A solo dopo aver verificato il precedente di Conceal Spell (fatto).
2. L'ordine «base → solo JSON → test» ha prodotto il rosso atteso e i conteggi per tipo, come la tabella prevista: 83 / 46 / 3 / 0 / 1.
3. Ho confrontato con uno script le chiavi del JSON con quelle del report, e ho aggiornato `triage-251.md` per Melodious Spell.

## Dopo la revisione di #167

- La revisione ha controllato 26 motivi: 25 sono veri, uno è basso.
- Correzione: il motivo di `feats/Psi Development|property:focus-point-cost` citava `psychicArchetype.ts`, dove `spendFocusPoint` non ha chiamanti e #168 lo cancella. Ora cita `psychicAmps.ts`, che toglie 1 Punto Focalizzazione dalla riserva della scheda a ogni amp. Ho cambiato lo stesso testo in `ruleCoverage.json` e in `triage-251.md` (confronto con lo script: 93 chiavi, 0 differenze).

## test:guardie

- `npm run test:guardie`: **tutto verde in 115 s**. Comprende l'audit `ruleCoverage` aggiornato e la corsa degli isolati.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 5 file>"`: **VERDE**. Esito per voce:
  - area, residui, i18n: ok;
  - `pf2e/` intatto;
  - `tsc -b`: 0 errori;
  - eslint: 0 problemi;
  - fixture QA: verde.

  Il comando non ha lanciato `--audit`.
