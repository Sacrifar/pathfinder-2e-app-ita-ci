# Fix condizioni (bug nuovi del controllo L4, giro 2)

Branch `claude/fix-condizioni-8f9bf9` (base `test/controlli-audit`). Fonte: `docs/report-fix/controlli-L4.md`, sezione Giro 2.

## Punto 1 — Privo di sensi a PF > 0 si sveglia

Frase del manuale (Player Core p. 412): "If you're unconscious and have more than 1 Hit Point (typically because you're asleep…), you wake up… You take damage, provided the damage doesn't reduce you to 0 Hit Points… You receive healing other than the natural healing you get from resting."

- `src/utils/conditionModifiers.ts` `restoreHitPoints(conditions, prev, curr, dyingMax, options?)`: se `prev >= 1` e `curr >= 1` con PF diversi e c'è Privo di sensi, li toglie tutti (slug e _id; il Prono staccato resta). `curr < 1` o PF invariati: lista invariata (stesso oggetto).
- Guarigione naturale: nuovo `options.naturalHealing`; col flag, un aumento di PF sopra 0 non sveglia. `RestModal.tsx` lo passa (il riposo lungo non sveglia chi dorme con PF > 0). Il passaggio da 0 PF a ≥ 1 resta com'era anche col flag; il danno resta danno anche col flag.
- Tutti i chiamanti (desktop `handleHPChange`, mobile `onHPChange`, Cura ferite, Negromante) ereditano il risveglio senza modifiche.

Prove (`conditionRules.spec.test.ts`): i 2 `it.fails` (12→20, 12→5) ora `it` verdi; 12→0 e 12→12 invariati (test esistente); nuovi: più Privo di sensi, guarigione naturale non sveglia (12→20 con flag: stessa lista), 0→8 con flag toglie comunque, danno 12→5 con flag sveglia, senza Privo di sensi lista invariata.

## Punto 2 — Segnale di morte

Frasi (p. 412, Doomed): "The maximum dying value at which you die is reduced by your doomed value… If your maximum dying value is ever reduced to 0, you instantly die." Decisione utente 2026-11-13: la scheda mostra il personaggio come morto.

- `isDeadFromDying(conditions, baseMax)` in `conditionModifiers.ts`: soglia = `baseMax − Condannato`; morto se soglia ≤ 0 (anche senza Morente) o Morente ≥ soglia. Derivato, niente dati cancellati o scritti. `effectiveDyingMax` resta ≥ 1 (è il tetto del valore di Morente; portarlo a 0 romperebbe `+`/`gainedConditionValue`).
- UI: `ActiveConditions.tsx` (usato da desktop e dal layout mobile, tab Difesa) mostra in testa una card `active-effect-card condition death-signal` con "Dead"/"Morto" (`condition.dead`) e la nota `condition.deadHint` visibile (non solo tooltip). `dyingMax` da `getGeneralFeatStats` (Diehard 5 incluso). La scheda Morente e i suoi controlli restano.
- CSS: `.active-effect-card.condition.death-signal` e `.death-signal .effect-name` in `src/styles/desktop.css` subito dopo `.active-effect-card.condition`: è il file che governa quelle card (non esiste un CSS proprio di ActiveConditions; CSS-MAPPA non lo elenca altrove). Nessun `!important`/stile inline; sfondo e bordo più forti, nome maiuscolo rosso.
- i18n: `condition.dead` ("Dead"/"Morto"), `condition.deadHint` in `en.ts`/`it.ts`.

Prove: `conditionRules.spec.test.ts` il terzo `it.fails` è ora `it` verde sull'asserzione `isDeadFromDying` (Condannato 4/5/9 senza Morente; Morente 4; Condannato 1 + Morente 3; no a Morente 3, Condannato 3; Diehard 5), + test su non-mutazione e `effectiveDyingMax` ancora 1. `ActiveConditions.test.tsx`: segnale con Condannato 4 senza Morente, con Morente 4, con Condannato 1 + Morente 3; "Morto" in italiano; assente con Morente 3 / Condannato 3 / nessuna condizione; i controlli di Morente restano.

## Giro 2 (revisione opus)

Frase (p. 412): "You take damage, provided the damage doesn't reduce you to 0 Hit Points… You receive healing other than the natural healing you get from resting": basta l'evento, anche a PF invariati.
- `restoreHitPoints`: nuova `options.event: 'damage' | 'healing'`; con un evento e PF finali ≥ 1 (iniziali ≥ 1) toglie Privo di sensi anche se i PF non cambiano (danno assorbito dai PF temporanei, cura a PF massimi o azzerata dalla penalità della cura magica). Senza evento: 12→12 invariato, riposo (`naturalHealing`) escluso. Un danno che porta a 0 PF non sveglia.
- `HPManageModal.tsx`: `onHPChange(newHP, event?)`; `handleDamage` passa `'damage'`, `handleHeal` passa `'healing'` (anche con penalità che azzera la cura); i PF temporanei a mano non passano evento.
- `DesktopCharacterLayout.tsx` (`handleHPChange`) e `MobileCharacterSheet.tsx` (callback di `HPManageModal`, **file fuori dall'elenco: necessario, è l'altro consumatore**) inoltrano l'evento; commenti aggiornati.
- Prove (`conditionRules.spec.test.ts`): 12/20 con PF temporanei 12→12 evento danno → sveglio; cura 20→20 e 12→12 evento cura → sveglio; 12→12 senza evento → stessa lista; 12→0 con evento danno → resta Privo di sensi; riposo senza evento → stessa lista.
- Non coperti da evento: Cura ferite (`treatWounds.ts`) e `addHealing` del Negromante chiamano ancora `restoreHitPoints` senza evento (sveglia solo se i PF cambiano; una cura a PF massimi non sveglia). Segnalato, non toccato (fuori area).
- Da ricontrollare nel browser (1440 e 375): Privo di sensi a PF 12/20 con 5 PF temporanei, danno 3 dal gestore PF → Privo di sensi sparisce, PF 12 e temporanei 2; cura con PF al massimo → sparisce.

## Comandi
- `npx vitest run` su `conditionRules.spec.test.ts`, `conditionModifiers.test.ts`, `ActiveConditions.test.tsx`, `treatWounds.test.ts`, `RestModal.test.tsx`, `focusPoolLevelChange.test.ts`: tutto verde tranne il test vecchio sotto.
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.

## Test vecchio aggiornato (autorizzato dal coordinatore)
`src/utils/conditionModifiers.test.ts` (~504): "Privo di sensi a PF > 0 (sonno)… resta anche con una cura" fissava il contrario di Player Core p. 412. Ora: 12→20 e 12→5 svegliano, 12→12 resta (stessa lista); il motivo è nel commento del test. Nient'altro toccato in quel file (84 test verdi).

## NON verificato
- Nessun browser/dev server aperto. `RestModal` passa il flag ma non c'è un test che lo verifichi a livello di componente (provato solo l'util).
- Condannato quando il personaggio muore: il manuale dice che non è più Condannato; non modellato (stato derivato, niente cancellazioni).

## Da ricontrollare nel browser (desktop 1440 e mobile 375)
- Scheda → Aggiungi condizione Morente, portare a 4 con `+`: in testa alle condizioni compare la card rossa "Morto" con nota; sul mobile tab Difesa, stessa card, testo non tagliato.
- Aggiungere Condannato 4 (nessun Morente): compare "Morto". Condannato 1 + Morente 3: compare. Morente 3 da solo: non compare.
- Aggiungere Privo di sensi a PF 12/20 e portare i PF a 20 (o 5) dalla gestione PF: Privo di sensi sparisce, Prono resta. Con Riposo lungo da PF parziali: Privo di sensi resta.
