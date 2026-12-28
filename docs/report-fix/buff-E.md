# Report lotto E: Spirit's Wrath, selettore strike-attack, Esplosione con Dedica del Cineticista (2026-11-13)

Branch: `claude/buff-e-f3be39` (base `fix/buff-seguiti`). Stato: punti 1, 2 e 3 fatti e verdi; `check:delegato` VERDE (allow con WeaponsPanel, pf2e-math, weaponOptionalModifiers, types, i18n).

## Punto 1: Spirit's Wrath — FATTO
Frase implementata: "it applies the same circumstance and status bonuses and penalties that you have" e "circumstance and status bonuses and penalties that would also affect the wisp's damage apply. Don't apply your Rage damage or your weapon specialization damage".
- `src/utils/barbarianRageBlasts.ts`: `getWispAttackModifier` (buff `attack` di stato/circostanza non condizionali + penalità di stato Str-based delle condizioni: Spaventato/Infermo/Indebolito, + penalità di circostanza delle condizioni, con cumulo tipizzato) e `getWispDamageModifier` (buff `damage` di stato/circostanza). Gli oggetti e i senza tipo non entrano (+2 oggetto fisso). Maldestro non conta (attacco di Forza); Indebolito non tocca il danno (Cos).
- Test (`barbarianRageBlasts.test.ts`, 6 nuovi): Eroismo +1 stato → attacco +1; Spaventato 1 → −1; Spaventato 1 + Indebolito 2 → −2 (stato non cumula); Maldestro → invariato; +1 stato danno (Inno Coraggioso) → danno +1; buff oggetto su attacco e danno → nessun effetto; stato +2 e +1, circostanza +1 → +3.

## Punto 3: Esplosione Elementale con la sola Dedica — FATTO
Il cancello della Dedica sta in `character.feats[].choices` (ChoiceSet `elementOne`, valore = id Foundry della feature "Fire Gate" ecc., lo stesso id che la classe tiene in `classSpecializationId`).
- Nuovo util `src/utils/kineticistDedicationElements.ts`: `getKineticistDedicationElements` (ignora copie sopra il livello, accetta featId slug e rawId) e `getImpulseElements` (gate di classe + dedica).
- `src/components/desktop/ImpulsePanel.tsx`: `characterElements = getImpulseElements(character)`.
- Test (`kineticistDedicationElements.test.ts`, 5): Bardo L5 con Dedica (fuoco) → ['fire']; slug; dedica sopra livello → []; nessuna dedica → []; Cineticista di classe invariato (anche con due cancelli).

## Punto 2: selettore strike-attack — FATTO
Prima del fix il test falliva (`strike-attack-roll` → `attack`, Colpo +0 con buff `strike-attack`).
- `src/types/character.ts`: `'strike-attack'` aggiunto a `BonusSelector`.
- `src/utils/recalcModifiers.ts` (EQUIPMENT_SELECTORS): `'strike-attack-roll': 'strike-attack'` (era `'attack'`).
- Lettori dei Colpi (via libera del coordinatore, una modifica per file; righe esatte):
  - `src/components/desktop/WeaponsPanel.tsx:214`: `const attackSelectors: BonusSelector[] = ['strike-attack', ...(isRangedWeapon(weapon) ? …` (prima: `[...(isRangedWeapon…`).
  - `src/utils/pf2e-math.ts:374`: identico (`['strike-attack', ...(…)]`).
  - `src/utils/weaponOptionalModifiers.ts:90`: `'strike-attack'` aggiunto alla lista dei selettori del filtro dei modificatori opzionali, subito dopo `'attack'`/`'ranged-attack'`. In più (oltre la riga richiesta, necessario perché i modificatori opzionali armati si cercano col selettore `attack`/`ranged-attack`): `forRoll` (~r.113) ora aggiunge `'attack'` ai selettori di un modificatore che ha `strike-attack`, come già fa per `group-*-damage`. Senza questo un `strike-attack-roll` condizionale (spunta) non avrebbe più agito sul tiro.
- `src/i18n/en.ts` / `it.ts`: chiave `situational.selector.strike-attack` ("Strike attack rolls" / "Tiri per colpire dei Colpi", stessa dicitura già esistente per `strike-attack-roll`), per l'etichetta dei modificatori.
- **Correzioni dopo la revisione opus (secondo giro)**: (1) `situationalEffects.ts` `selectorMatches`: `strike-attack` vale per `attack` e `ranged-attack` (non per `spell-attack`/`impulse-attack`), così le spunte del pannello generale entrano nel tiro del Colpo; il ritocco `forRoll` e la voce `'strike-attack'` nel filtro di `weaponOptionalModifiers.ts` sono stati TOLTI (il file torna identico a prima del lotto). (2) `bardComposition.ts:60`: `alwaysOnStatusBonus(character, ['attack', 'strike-attack'])`, quindi un +1 di stato `strike-attack` non si somma più all'Inno (resta +1). Test aggiunti in `strikeAttackSelector.test.ts` (spunta armata: Colpo melee/ranged +1, incantesimo e impulso 10 e spunta ancora armata; Bardo con buff strike-attack +1: l'Inno offre solo i danni, Colpo +1).
- Incantesimi (`['attack','spell-attack']`) e impulsi/Esplosione (`['attack','impulse-attack']`) non leggono `strike-attack`: invariati.
- Test `src/utils/strikeAttackSelector.test.ts` (3): mappatura; buff +1 → Colpo +1 (spada lunga, arco corto, pugnale); stesso buff → incantesimo e impulso invariati, un buff `attack` invece sì.
- `classProficiency.ts:2` commento corretto (raggiunge il loader tramite conditionModifiers).
- Non coperto da test: il ramo opzionale (spunta) di `strike-attack` armato su una card arma; nessun FlatModifier condizionale con questo selettore è disponibile in un test semplice (Remorseless Lash e Surprise Attack sono Note/Ephemeral).

## Comandi
- `npx vitest run`: barbarianRageBlasts (10), kineticistDedicationElements (5), strikeAttackSelector (3), più recalcModifiers, equipmentPredicates, weaponOptionalModifiers, spellRollModifiers, impulseRollModifiers (75 verdi in totale sul secondo giro); `npx tsc -b` pulito; eslint sui file toccati: solo un warning preesistente in ImpulsePanel.tsx:298.
- `npm run check:delegato -- --base fix/buff-seguiti --allow "<file>"`: VERDE.

## Non verificato
- Suite completa (la lancia il coordinatore); browser e dev server non usati.

## Decisioni richieste
- Nessuna. All'unione, i lotti P (WeaponsPanel, pf2e-math) possono confliggere sulle due righe `attackSelectors`.

## Da ricontrollare nel browser (1440 e 375 px)
- Buff personalizzato (o effetto della libreria/oggetto con `strike-attack-roll`, es. Devil's Bargain) con selettore Colpi: la card di un'arma mostra +1 all'attacco; la riga attacco di un incantesimo e le card impulso/Esplosione restano invariate.
- Barbaro L12 istinto spirituale con Spirit's Wrath, scheda → modale Barbaro → card Spirit's Wrath: aggiungere un buff +1 di stato all'attacco e +1 di stato al danno, poi Spaventato 1: attacco e danno mostrati cambiano (+1 / −1) e il tiro usa il bonus mostrato.
- Bardo L5 con Dedica del Cineticista (fuoco): tab Impulsi → le card dell'Esplosione Elementale del fuoco compaiono.
