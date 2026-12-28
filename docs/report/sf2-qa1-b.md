# Report lotto B (SF2-QA1-B) — pannello situazionale

## Esito
Tutti e cinque i punti corretti, ognuno con un test che fallirebbe senza il fix. `npx tsc -b` pulito; eslint sui file toccati: 0 errori (2 warning preesistenti). `check:delegato`: tutti i controlli verdi (area, residui, i18n, tsc, eslint) tranne i due passaggi `--audit`, che non partono per l'ambiente: nel worktree `node_modules` è vuoto, quindi lo script non trova `node_modules/vitest/vitest.mjs` (MODULE_NOT_FOUND, anche sulla base). Ho eseguito a mano `npx vitest run --config vitest.audit.config.ts`: 29 file, 250 test verdi.

## File e comportamento
- **KO-05** ([situationalEffects.ts](../../src/utils/situationalEffects.ts)): nuovo `FEATS_WITH_TICK_ELSEWHERE` (`dragon-roar`): la riga «+4 Circostanza – Danni degli attacchi (Ruggito del Drago)» non è più nell'elenco dei modificatori opzionali (la spunta funzionante resta sul Colpo «Coda del Drago»). Controllo generale nuovo in [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): per ogni voce «gestito altrove» costruisce il PG e verifica che nessun modificatore del talento abbia come unica condizione l'opzione stessa (riga inerte). Trovato un solo falso positivo (Crane Flutter, +3 CA: si arma dalle spunte accanto alla CA), quindi esclusi i selettori `ac`. Nessun'altra voce ha lo stesso difetto.
- **B01** ([errataSystem.ts](../../src/data/errataSystem.ts), [featSupplementRules.ts](../../src/data/featSupplementRules.ts)): l'effetto «Parata da Duello» (catalogo +Bonus) non aveva lo slug `parry-bonus` che l'AdjustModifier del talento legge, quindi la riga «Oggetto in mano» veniva scartata. Aggiunto lo slug all'effetto e la condizione `hands-free >= 1` alla spunta +2 del talento: con l'oggetto in mano il +2 alla CA cade e la riga compare. Test in `handsFree.test.ts`.
- **B10** ([speedLabel.ts](../../src/utils/speedLabel.ts), [SituationalEffectsPanel.tsx](../../src/components/desktop/SituationalEffectsPanel.tsx), [optionalModifierLabel.ts](../../src/utils/optionalModifierLabel.ts)): `signedModifierValue` mostra i selettori di velocità come distanza («+3 m», «+1,5 m», «+4,5 m»; in inglese «+10 ft») nelle righe «Modificatore» e nelle spunte sul tiro. Vale per Spadaccino, Ghoul, Combattente Elegante.
- **B08/B09/B11** ([rollAtomLabel.ts](../../src/utils/rollAtomLabel.ts), [useRollAtomFormatter.ts](../../src/hooks/useRollAtomFormatter.ts), `it.ts`/`en.ts`): nuovo tipo `named` che risolve gli slug di effetti di libreria, retaggi, azioni e privilegi di classe con le tabelle già presenti; usato per gli atomi nudi, per `self:effect:`/`target:effect:` e per l'ultimo segmento degli atomi con due punti. Chiavi `situational.situation.<testo>` in entrambe le lingue per le condizioni a testo libero (Triangolare, Impreparato, Spaventato, PF, Fuggire, ecc.). Risultati: «Risposta Opportuna», «Colpo Strategico», «Stendardo del Comandante», «Squame di Scogliera», «Scalatore di Caverne», «Coraggioso», «Scalare». Test: [useRollAtomFormatterItalian.test.ts](../../src/hooks/useRollAtomFormatterItalian.test.ts) con audit statico sulle condizioni a testo libero di `src/utils` (ogni nuova frase senza chiave IT+EN rende rosso).
- **D15** (pannello): una voce senza tipo con tipo di danno non dice più «Modificatore Senza tipo Fuoco»: «Danni extra di Fuoco – Danni dei Colpi» (o «+1 Fuoco – …» se il valore è un numero). Nuova chiave `situational.extraTypedDamage`. Test in [SituationalPanelUnits.test.tsx](../../src/components/desktop/SituationalPanelUnits.test.tsx).

## Comandi
- `npm run generate:pf2e-data` (worktree nuovo).
- Vitest mirati (forks 1-3): file nuovi/toccati verdi; blocco `src/components/desktop src/hooks src/utils/situational… src/i18n`: 135 file, 1237 test verdi. `handsFree`, `parryEffect`, `effectAdjustModifiers`, `effectSuggestions`, `fighterWarriorOfLegend`, audit di copertura: 114 test verdi.
- `npx tsc -b`: pulito. eslint file toccati: 0 errori.

## Correttivo dopo la revisione
- B09: `situationName` del pannello usa il risolutore `named` prima di `titleCase` («Stendardo del Comandante» nel titolo del gruppo; test sul pannello di un Comandante).
- B11: nuove `speedWord` in `rollAtomLabel.ts`: `climb/swim/fly/burrow` (nudi o ultimo segmento) danno il nome di velocità («Scalata», «Nuoto», «Volo», «Scavo»), non l'azione; test aggiornato.
- D15: «Danni extra da fuoco» (tipo minuscolo, anche in inglese «Extra fire damage»).
- B10: test che disegna il pannello del Ghoul: «+3 m / +1,5 m» in italiano, «ft» in inglese.
- Il commit sul termine aveva già toccato `it.ts` righe 1440, 1441, 1490; il test del formatter è verde (30 test).

## Decisioni e segnalazioni
- **Pursue a Lead**: deciso dal coordinatore (2026-11-20) «Seguire una Pista». Uniformati `translations.ts` (5 voci), `it.ts` (3 chiavi), `InvestigatorModal.tsx` (titoli e pulsante «Seguire») e il test; voce aggiunta in `docs/GLOSSARIO-IT.md`. Non toccati i vecchi report in `docs/ux-reports/`.
- Non ci sono termini mancanti inventati: tutti presi dai dati (Impreparato, Spaventato, azioni, glossario).

## NON verificato
- Nessuna prova nel browser. Suite completa non eseguita (spetta al coordinatore). Il test di B01 copre il caso spada a una mano con mano libera; non ho riprovato Parata Gemella con l'effetto «Parata da Duello» acceso insieme a «Parata».

## Da ricontrollare nel browser
1. Guerriero con Parata da Duello (Q28): +Bonus → Effetti → «Parata da Duello» acceso: nel pannello compare «Oggetto in mano (non arma)»; accesa, la CA scende di 2.
2. Monaco con Posizione del Drago e Ruggito del Drago: nel pannello «Dipendono dal bersaglio» non c'è più la riga +4; la spunta «Ruggito del Drago» sul Colpo «Coda del Drago» c'è ancora.
3. Pannello con velocità situazionali (Spadaccino con Panache, Ghoul, Combattente Elegante): righe «+3 m / +1,5 m / +4,5 m», non «+10».
4. Condizioni «solo se:» in italiano a 1280 e 375: Triangolare, Risposta Opportuna, Seguire/Inseguire una Traccia, Stendardo del Comandante, retaggi Cliffscale/Caveclimber/Gutsy, «Scalare».
5. Torch Goblin con fuoco persistente acceso: «Danni extra di Fuoco – Danni dei Colpi».

Lezione nuova: nessuna.
