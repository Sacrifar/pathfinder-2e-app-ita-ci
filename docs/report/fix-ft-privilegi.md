# «ft» nei testi italiani dei privilegi di classe

## Esito
Fatto. **Il difetto segnalato non c'è a schermo**: i privilegi di classe sono già convertiti in metri. Branch `claude/fix-ft-privilegi` (base `origin/lavoro/migliorie-6`, 39fb982bd).

- `getClassFeatureDescriptionIt` ([index.ts](../../src/data/classFeatureDescriptionsIt/index.ts)) passa ogni testo da `convertFeetInItalianText`; è l'unico lettore della tabella fuori da test e audit (usato da `levelSections.ts`, `featurePlanChoices.ts`, `kineticistPlanChoices.ts`, `embedResolver.ts`).
- Eidolon elementale d'acqua: il sorgente dice «ridotta a 15 ft … Velocità di nuotare di 25 ft», a schermo «ridotta a 4,5 m … di 7,5 m» (ora fissato in un test).
- **Via scelta:** nessuna riscrittura dei sorgenti. «ft» è lo stile scritto nel README della cartella, vale anche per specializzazioni, ascendenze, eredità e benefici del Taumaturgo, e la guardia esistente richiede che nei sorgenti i piedi ci siano.

## File e comportamento
- [distanzeInMetriIt.test.ts](../../src/i18n/distanzeInMetriIt.test.ts) (già in `test:guardie`), tre test nuovi:
  1. le tabelle italiane in piedi si leggono solo dentro `convertFeetInItalianText`;
  2. nessun «ft»/«feet» negli altri campi italiani scritti a mano (`…It`, `it:`, `…_IT`, rami `language === 'it'`, `i18n/it.ts`);
  3. a schermo l'Eidolon d'acqua è in metri.
- [kineticistPlanChoices.ts](../../src/utils/kineticistPlanChoices.ts): le due letture delle giunzioni ora convertono. Oggi quei testi non contengono misure: nessun cambiamento a schermo.
- [monsterRowsIt.ts](../../src/utils/monsterRowsIt.ts): «telepatia 100 feet» → «telepatia 30 m». Era già convertito a valle: nessun cambiamento a schermo.
- [MAPPA-APP.md](../MAPPA-APP.md) §2.11: una riga sulla conversione e sulla guardia.

Cercati «ft» e «piedi» in `src/data/*It*.ts`, `src/i18n/it.ts` e nei letterali italiani di `src`: nessun testo arriva a schermo in piedi. «Piedi» come parte del corpo resta. In `it.ts` «ft» compare solo nelle chiavi (`monk.ft`), con valore «m».

**Altri lettori controllati:** `data/index.ts` (ascendenze, eredità), `classSpecializations.ts`, `wizardArcaneSchool.ts`, `wizardArcaneThesis.ts`, `thaumaturgeImplement.ts`, `embedResolver.ts`, `GMMonsterStatBlock.tsx` (linguaggi, velocità, danni), nomi del fiuto in `pets.ts` (hanno `nameIt` in metri).

## Comandi eseguiti
- `npm run generate:pf2e-data`: dati invariati.
- `vitest run` su 10 file pertinenti (`maxForks=2`): 162 passati.
- `vitest run --config vitest.isolated.config.ts src/utils/monsterRowsItScan.test.ts`: 6 passati.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): verde (area, `tsc -b`, eslint, fixture QA, test dei file cambiati).
- test:guardie: tutto verde in 596 s (principale 4461 passati e 30 saltati, audit 160, isolati 7).

## Checklist
1. Test rosso prima del fix: sì, i due test di scansione. Il terzo (Eidolon) passa anche prima: è la prova che il difetto non c'era.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., a schermo non cambia nulla.
9. Doppia applicazione: sì, un testo già in metri non viene riconvertito (`monsterRowsIt.test.ts` verde con lo stesso atteso).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., decisione utente sulle unità (1,5 m = 5 ft).
12. Advisor: sì, una consultazione.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i file che importano i moduli toccati (gli `*.audit.test.ts` restano al coordinatore).
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
- `distanzeInMetriIt.test.ts › le tabelle italiane in piedi si leggono solo dentro la conversione` (`kineticistPlanChoices.ts:53` e `:206`).
- `distanzeInMetriIt.test.ts › nessun «ft» negli altri testi italiani scritti a mano` (`monsterRowsIt.ts:369`).

## Advisor
Una consultazione: ha fatto leggere il README (che conferma «ft» nei sorgenti) e spostato la guardia sulle letture senza conversione invece di duplicare quella esistente.

## Da ricontrollare nel browser
Nessun cambiamento visibile atteso. Conferma facoltativa del punto segnalato:
- Fixture da Evocatore con Eidolon elementale, lingua italiana → pianificatore dei livelli → carta del privilegio «Eidolon Elementale» (1° livello) → nel paragrafo «Acqua»: «ridotta a 4,5 m» e «Velocità di nuotare di 7,5 m», nessun «ft». Non ho verificato che esista già una fixture adatta.

## Non verificato
- Browser: non aperto.
- La scansione riconosce i testi italiani dal nome del campo o della tabella (`…It`, `…_IT`) o dal ramo `language === 'it'`: un testo italiano restituito direttamente da una funzione `…It` non è visto (per esempio `monsterTextIt.ts`, dove la conversione avviene dopo).
