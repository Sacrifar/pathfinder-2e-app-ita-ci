# Forme di battaglia L6: Druido, Untamed Form → tab Forma

Branch `claude/forme-L6` (base `origin/lavoro/effetti-stampa-forme`, fde5d7de6). Coordinatore: Coord-A.

## Regola implementata

Untamed Form (incantesimo focus, `spells/focus/untamed-form.json`): «You can polymorph into any form listed in Pest Form, which lasts 10 minutes. All other untamed form shapes last 1 minute. […] When you transform into a shape granted by a spell, you gain all the effects of the shape you chose from a version of the spell heightened to untamed form's rank. […] When you choose to use your own attack modifier while polymorphed instead of the form's default attack modifier, you gain a +2 status bonus to your attack rolls.»
Form Control / Perfect Form Control: durata 1 ora / illimitata (già in `calculateWildShapeDuration`).

## Punto 1 — «Assumi la forma» attiva anche `battleForm` (fatto)

- Nuovo `src/utils/druidWildShapeBattleForm.ts` (D3: `druidWildShape` e `battleForm` non fusi):
  - `takeUntamedForm(character, wildShapeFormId, {variantId, choices, formControl, dragonResistance, startedAt})`: Forma Selvaggia (durata, bonus e resistenze dei talenti) + `activateBattleForm` con rango = rango di Untamed Form, `source: 'untamed-form'`, stessa durata (nessuna scadenza se illimitata), PF temporanei della forma. Forma non disponibile o altra forma di battaglia attiva (incantesimo/talento) → personaggio invariato. Famiglia senza varianti nel catalogo → solo Forma Selvaggia (comportamento precedente).
  - `endBattleFormAndWildShape`: spegne tutte e due (PF temporanei, resistenze e bonus dei talenti compresi); ciascuna solo se accesa. Usata dal pulsante «Termina la forma» della modale e da «Termina forma» della tab (`BattleFormTab.handleEnd`).
  - `canTakeUntamedForm`: bloccato solo da una forma di battaglia di altra fonte; una forma Untamed precedente viene sostituita.
  - `getUntamedFormVariants`, `defaultBattleFormChoices`.
- `DruidModal`: ogni carta forma ha selettore variante (se più d'una) e selettori dei ChoiceSet (elemento, drago…); «Assumi la forma» chiama `takeUntamedForm`; la modale non ricalcola perché `ClassModalHost` lo fa già.
- Test (`druidWildShapeBattleForm.test.ts`, 12 verdi): Druido L9 con Dragon Shape: Dragon Form (rango 6) non disponibile né in lista né in tab, `takeUntamedForm` lascia il PG invariato; Elemental Form rango 5 sì, CA 19+9 = 28, 10 round; Pest 100 round; Form Control 600 / illimitata / senza spunta 10; fine forma spegne entrambe (PF temp 0, resistenze e buff tolti); forma da incantesimo non tocca i campi del Druido e blocca Untamed; sostituzione tra forme Untamed.

## Punto 2 — +2 status (fatto)

Già calcolato da `battleFormView` (`untamedBonus`) quando `source === 'untamed-form'`: +2 solo se l'attacco proprio batte quello della forma (non si somma ai bonus status propri, compete con essi), mai in Pest Form. La modale ora imposta quella fonte. Test: attacco proprio più alto → +2 su ogni Colpo; più basso → nessun +2; stessa forma da incantesimo → nessun +2. Resistenze dei talenti: restano in `druidWildShape` (test: Elemental Shape fuoco 5 + Dragon Shape contundente 5).

## Punto 3 — passaggio alla tab Forma (fatto, con ok del coordinatore per i 2 file fuori area)

La modale mostra, a forma attiva con `battleForm`, «Statistiche e attacchi della forma sono nella scheda Forma» e il pulsante «Apri la scheda Forma» (prop opzionale `onOpenFormTab`). Collegamento:
- `ClassModalHost.tsx`: `onOpenFormTab?: () => void` in `Props` e `ModalComp`, passata a `<Modal />`;
- `DesktopCharacterLayout.tsx`: `onOpenFormTab={() => { setActiveTab('form'); setShowClassModal(false); }}`.

## Da ricontrollare nel browser (1440 e 375)

- Druido L9 con Untamed Form: modale Druido → Forma Selvaggia → Forma Animale (Orso) → «Assumi la forma»: la forma compare nella tab Forma con CA, PF temporanei, attacchi, +2 se l'attacco proprio è più alto. Il selettore variante e quelli di Elemental Form (elemento) sono leggibili nella carta.
- «Termina forma» dalla tab: la modale mostra «Non sei mutato». «Termina la forma» dalla modale: la tab mostra «Nessuna forma».
- Druido L9, DruidModal → Forma Selvaggia → Assumi la forma → «Apri la scheda Forma»: la modale si chiude e si apre la tab Forma con la forma attiva.

## Verifiche

- `npx vitest run src/utils/druid* src/utils/battleForm* src/data/battleForms.test.ts`: verdi.
- `npx tsc -b` pulito; eslint sui 4 file toccati pulito.
- `importCycles.test.ts` ROSSO, già prima del mio lavoro: il ciclo `data/battleForms.ts → … → types/character.ts` (character.ts importa `getBattleFormById` per la migrazione L3). I miei file non sono nel ciclo. Da sistemare nel coordinamento (baseline o modulo foglia).

## Ritocchi revisione

- **(A) Form Control** (`druidWildShape.ts`, `druidWildShapeBattleForm.ts`, `DruidModal.tsx`): `getUntamedFormRank(character, formControl = false)` ora restituisce `max(1, rango - 2)` quando la spunta è attiva E il PG ha Form Control; lo stesso parametro è passato da `getAvailableWildShapeForms` (filtro famiglie), `getUntamedFormVariants` (varianti) e `takeUntamedForm` (disponibilità, variante, `rank` della forma di battaglia). La durata (600 round) era già corretta. `DruidModal` passa `formControl` a lista famiglie (`useMemo` con dipendenza `formControl`) e varianti, così la lista e il selettore variante cambiano con la spunta.
- **(B) rawId**: `hasFeatSlug` (`druidWildShape.ts`) accetta anche l'`_id` Foundry del talento (mappa slug→rawId da `getFeats()`, stesso schema di `championFeatEffects.ts`), quindi Untamed Form, i talenti Shape, Form Control e Perfect Form Control salvati come `_id` sbloccano le stesse forme.
- Test (`druidWildShapeBattleForm.test.ts`, +4): Druido L9 + Elemental Shape + Form Control: famiglie `pest`/`animal`, Elemental Form non prendibile (PG invariato), Animal Form `rank 3` e 600 round, varianti tutte ≤ rango 3; senza spunta resta rango 5 / 10 round; rango minimo 1 a L2 e spunta senza il talento = nessun calo; `featId` come `_id` = stesso elenco forme dello slug, Form Control e resistenza al fuoco di Elemental Shape.
- Da ricontrollare nel browser: Druido L9 con Form Control: spuntando la casella la carta Elemental Form scompare e Animal Form offre solo varianti di rango ≤ 3, durata «1 h».
