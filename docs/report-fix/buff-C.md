# Report lotto C: Inno Coraggioso secondo le regole (2026-11-13)

Branch: `claude/buff-c-183d05` (base `fix/buff-debuff`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito
Punti 1 e 2 fatti, test verdi, `npx tsc -b` pulito.

## Frase della description implementata
"You gain a +1 status bonus to attack rolls, damage rolls, and saves against fear effects." (`spell-effect-courageous-anthem.json`; incantesimo: "+1 status bonus to attack rolls, damage rolls, and saves against fear effects" per te e gli alleati nell'emanazione). Nome IT: **Inno Coraggioso** (`translations.ts`).

## Punto 1: Inno per gli alleati (casi 4 + 5)
- Una sola voce "Inno Coraggioso" nella libreria effetti (tab "Effetti" del BuffBrowser): aggiunto `spell-effects/spell-effect-courageous-anthem.json` a [effect-library.json](../../src/data/effect-library.json). Le regole Foundry dell'effetto producono già: buff `attack` +1 stato, buff `damage` +1 stato (sempre attivi) e TS +1 stato con predicato `fear` come modificatore OPZIONALE (`all-saves`, condizione "fear"), non sempre attivo. Nessun codice nuovo servito per questo.
- Tolti i due preset legacy "Ispirare coraggio" da [BuffBrowser.tsx](../../src/components/desktop/BuffBrowser.tsx) e le chiavi `buff.preset.inspireCourage1/inspireCourageDamage` da `en.ts`/`it.ts` (in parità). I buff già salvati sono oggetti `Buff` semplici (nome + selettore): un PG con il vecchio preset resta valido (test).
- Dopo l'aggiunta serve `npm run generate:pf2e-data` (il file generato non è versionato).
- Prova (`src/utils/courageousAnthem.test.ts`, Cinetista liv 10 Cos +4): attacco d'impulso +1; Esplosione 1 azione +1; 2 azioni → +4 (non +5); attacco con incantesimo +1 e danno `2d6+1 fire`; buff `attack`/`damage` = 1 (Colpi); TS: nessun buff sempre attivo, 1 opzionale `all-saves` stato +1 con condizione `fear`; con Eroismo attacco +1 non +2.

## Punto 2: Inno del Bardo su incantesimi, impulsi e TS (caso 3)
- [bardComposition.ts](../../src/utils/bardComposition.ts): `sourceIt` corretto in "Inno Coraggioso"; nuovo `getCourageousAnthemRollModifiers(character, 'spell' | 'impulse', alwaysOnDamageStatus)` (selettori `spell-attack`/`spell-damage` e `impulse-attack`/`impulse-damage`) e `getCourageousAnthemSaveModifiers` (`all-saves`, condizione `fear`). Pool di stato: il bonus della spunta è `1 − (bonus di stato già sempre attivo)`; se non aggiunge nulla la spunta non compare (Eroismo + Inno: attacco +1, non +2). Vale anche per i Colpi (`getCourageousAnthemModifiers`, prima si sommava).
- [SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx): spunte attacco (solo incantesimi con tiro per colpire) e danni (solo con danno, non cure) nei dati del tiro; il pool di stato include la Psiche scatenata.
- [ImpulsePanel.tsx](../../src/components/desktop/ImpulsePanel.tsx): spunte nei dati del tiro d'impulso; per l'Esplosione a 2 azioni la Cos e Consume Power (stato) assorbono l'Inno ai danni (estratto `getConsumePowerBonus`).
- **File fuori elenco toccati** (comunicato al coordinatore, nessuna risposta, modifiche minime): [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx) (i tiri d'attacco e danno d'impulso non consumavano nessun modificatore opzionale e non mostravano le spunte: ora `applyArmedModifiers('impulse-attack')`, `applyArmedToFormula('impulse-damage')` e `OptionalModifierTicks`), [types/dice.ts](../../src/types/dice.ts) (`ImpulseRollData.optionalModifiers`), [situationalEffects.ts](../../src/utils/situationalEffects.ts) (una riga: la spunta TS contro paura del Bardo in `listOptionalRollModifiers`, quindi nel pannello situazionale, dove si arma per il TS).
- Prova (`bardComposition.test.ts`): Bardo con Inno spuntato → attacco con incantesimo +1 (10→11) e danno `2d6+1`; con buff di stato +1 all'attacco (Eroismo) la spunta d'attacco non compare (resta +1); Cos 4 a 2 azioni assorbe la spunta ai danni d'impulso; una spunta da incantesimo non finisce nel tiro d'impulso; TS: +1 stato `all-saves` solo con condizione `fear`, non per i non bardi.

## Vincolo "Effetti situazionali" (TS contro paura)
Approvati dal coordinatore: GlobalDiceDisplay.tsx, types/dice.ts, situationalEffects.ts. Il +1 TS contro paura (sia dell'effetto per gli alleati sia del Bardo) è un modificatore opzionale (`listOptionalRollModifiers`). Il pannello situazionale lo mostra come UNA sola spunta con checkbox (`optional.map` in `SituationalEffectsPanel`): è la spunta che arma il modificatore per il TS, l'unico posto dove i TS ricevono i modificatori opzionali (SurvivalHeader li consuma con `applyArmedModifiers`). Nessuna riga informativa e nessun duplicato aggiunti.

## Giro di correzione (revisione opus)
1. **Bloccante, tiri d'impulso (e incantesimo, stessa classe di errore)**: le spunte dell'Inno ora sono legate alla finestra di tiro. `getCourageousAnthemScopedRollModifiers(character, kind, windowKey, alwaysOnDamageStatus)` mette nell'id la chiave `windowKey|a<stato attacco già nel tiro>d<stato danni>` (`scopedModifierId`) e restituisce `scopeKey`; `ImpulseRollData.scopeKey` / `SpellRollData.scopeKey` la portano ai tiri (`GlobalDiceDisplay`: `applyArmedModifiers`/`applyArmedToFormula` con lo scope), che consumano solo le spunte di quel gruppo più quelle senza scope (Sorcerous Potency ecc.). Chiave: Esplosione `impulse:blast:<elemento>:<1|2>`, impulso `impulse:<nome>`, incantesimo `spell:<id>`. Spunta armata a 1 azione non entra nel tiro a 2 azioni; spunta armata prima di Eroismo non entra nel tiro dopo.
   Prove (`bardComposition.test.ts`): Cos +4, spunta armata a 1 azione → a 2 azioni formula `2d6+4` (+4, non +5), a 1 azione `2d6+1`; spunta armata, poi Eroismo → attacco 10 (+1 totale, non +2); spunta di un incantesimo non entra nel tiro di un altro.
2. **Minore, TS duplicato**: `listOptionalRollModifiers` non aggiunge la spunta del Bardo se esiste già una spunta "Courageous Anthem / all-saves / fear" (dall'effetto della libreria). Prova (`courageousAnthem.test.ts`): Bardo con l'effetto attivo → 1 spunta; senza effetto → 1 spunta.
3. **Minore, TS per tiro**: `getCourageousAnthemSaveModifiers` offre la spunta se almeno un TS non ha già un bonus di stato (minimo fra Tempra/Riflessi/Volontà, contando anche `all-saves`); a ogni tiro il cumulo con i buff (`applyArmedModifiers(..., buffs)` in SurvivalHeader/Mobile) toglie ciò che quel TS ha già. Prova: stato +1 solo Volontà → spunta presente, `stackOptionalBonus` Volontà 0, Riflessi 1, Tempra 1; stato +1 a tutti e tre → nessuna spunta.
Non verificato: scenari in finestra dadi reale (da ricontrollare nel browser: spunta Inno sull'Esplosione a 1 azione, poi aprire quella a 2 azioni: la spunta non deve risultare armata).

## Secondo giro di correzione (revisione opus, Inno sui Colpi)
1. **Inno sui Colpi legato al tiro**: `getCourageousAnthemModifiers` (Colpi) mette nell'id il bonus di stato già nel tiro (`bard:courageous-anthem:attack:s<N>`). Il tiro d'arma (`handleWeaponAttackRoll` / `handleWeaponDamageRoll` in GlobalDiceDisplay) passa `acceptCurrentAnthemTicks(weaponData.optionalModifiers)`: una spunta dell'Inno non presente fra quelle offerte ora (armata prima di Eroismo) non entra nel tiro. Le altre spunte passano invariate. `applyArmedToFormula` ha un nuovo parametro opzionale `extraAccept`.
   Prove (`bardComposition.test.ts`): Inno spuntato sulla spada, poi Eroismo → attacco 10 (+1 totale, non +2) e danni `1d8+3+1` (Eroismo non dà danni); senza cambio di stato attacco 11 e danni `1d8+1`.
2. **Difetto latente `baseId`** ([optionalRollStore.ts](../../src/utils/optionalRollStore.ts)): `getArmedForScope` ora ricava l'id base togliendo il prefisso di scope noto (`m.id.slice(prefix.length)`) invece di tagliare sul primo `|`; funziona anche con chiavi di gruppo che contengono `|` (`impulse:blast:fire:1|a0d0`). Rimossa la funzione `baseId`. Prova: spunta scoped + spunta non scoped con lo stesso id base → una sola spunta consumata (fallirebbe con il vecchio taglio).
File toccati in più rispetto al giro precedente: nessuno fuori dall'elenco (bardComposition.ts, optionalRollStore.ts, GlobalDiceDisplay.tsx, bardComposition.test.ts, questo report).
Da ricontrollare nel browser: Bardo con spada lunga, spunta Inno sull'arma, poi attiva Eroismo e tira l'attacco: modificatore +1 (non +2), danni con +1 dell'Inno.

## Comandi
- `npx vitest run` su bardComposition, courageousAnthem, situationalEffects, activeEffects, spellRollModifiers, impulseRollModifiers, EffectLibraryUi, SituationalOnlyIfText, optionalRollStore, archetypeLabels: 10 file, tutti verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori, 3 warning preesistenti (react-refresh, exhaustive-deps).
- `npm run check:delegato -- --base fix/buff-debuff --allow "<file del lotto + docs>"`: ESITO VERDE (area, residui, stili, i18n, dati, tsc, eslint).

## Non verificato
- Nessun browser: le spunte nella finestra dadi degli impulsi e il tiro d'impulso con spunta sono provati solo via logica (`applyArmedModifiers`/`applyArmedToFormula`), non a schermo.
- Il Bardo con dedica Cinetista (impulsi) non è stato costruito per intero: provato su dati sintetici.
- Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → Buff → "Aggiungi buff" → tab Effetti → cercare "Inno Coraggioso": attivarlo; nel pannello Combattimento attacco/danni delle armi +1; nel pannello situazionale la riga "+1 Inno Coraggioso (solo se: paura)" da spuntare sul TS.
2. Tab Preset del BuffBrowser: non ci sono più "Ispirare coraggio".
3. Bardo: incantesimo con tiro per colpire → dado → compaiono le spunte "+1 Inno Coraggioso – attacco / – danni"; spuntare e tirare: modificatore +1 e formula danni `+1`.
4. Bardo con dedica Cinetista: Esplosione Elementale → finestra dadi → spunte dell'Inno; a 2 azioni con Cos alta la spunta danni non c'è.
5. Bardo: pannello situazionale → spunta TS "contro paura" e tiro di Volontà.

## Decisioni richieste
Nessuna. (Terminologia: "Inno Coraggioso" già in `translations.ts`.)
