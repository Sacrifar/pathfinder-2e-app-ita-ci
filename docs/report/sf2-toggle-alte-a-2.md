# SF2 toggle alte A, correttivo: United Assault solo Colpi, spunte semplici non più buff sempre attivi

## Esito

Fatto (2 BASSE del reviewer chiuse). Branch `lavoro/sf2-toggle-alte-a`, commit sul branch, niente push.

## File e comportamento

Frasi delle `description` che i fix rispettano:

- **United Assault**: «Your Strike gains a circumstance bonus to damage rolls equal to the number of other different creatures…» → vale solo sui Colpi.
- **Deadly Aim** (Mira Mortale): «Make a ranged Strike against your hunted prey at a –2 penalty. You gain a +4 circumstance bonus to damage on that Strike…» → solo Colpo a distanza, con penalità –2 all'attacco: resta per arma/per tiro, non è un buff sempre attivo.
- **Bone Missile**: «the projectile deals 2 extra void damage if you Strike with it…» → danno extra di un proiettile, non un bonus generale.
- **Commitment to Justice**: «you gain a circumstance bonus to damage equal to three times the number of weapon damage dice» → valore `@weapon`, dipende dall'arma: non trasformabile in buff fisso (sarebbe 0).

Codice:

1. **BASSA 1** — nuovo `BonusSelector` `'strike-damage'` ([character.ts](../../src/types/character.ts)): buff dei soli Colpi (arma/senz'armi). United Assault ora produce `strike-damage` invece di `damage` ([recalcModifiers.ts](../../src/utils/recalcModifiers.ts), anche per l'AdjustModifier della scelta 1-4). Gli unici lettori «danno di Colpo» (`calculateWeaponDamage` in [pf2e-math.ts](../../src/utils/pf2e-math.ts) e `calculateDamageBreakdown` in [damageBreakdown.ts](../../src/utils/damageBreakdown.ts)) passano i buff da `withStrikeDamageBuffs()` ([conditionModifiers.ts](../../src/utils/conditionModifiers.ts)), che li piega su `damage`. Incantesimi e impulsi continuano a leggere solo `damage`, quindi ignorano per costruzione ogni buff `strike-damage`.
2. **BASSA 2** — `predicateOnlyOwnToggles` ridotto e rinominato `predicateOnlyPickToggles`: conta solo le spunte con scelta (RollOption con `suboptions` in `TOGGLE_WITH_PICK_OPTIONS`, cioè United Assault). Deadly Aim, Bone Missile, Commitment to Justice (spunte semplici) e Discerning Strike (scelta del momento) tornano al comportamento di prima: nessun buff fisso, restano modificatori per arma/per tiro.

Test ([featAdjustModifiers.test.ts](../../src/utils/featAdjustModifiers.test.ts), ora 20): United Assault acceso con 3 → danno di spada lunga e arco corto +3, `getSpellDamageBuffBonus` invariato (0, e 6 con bonus di stato 6), `getBuffBonus(...,'damage')` = 0, buff con selettore `strike-damage`; Deadly Aim acceso (Ranger 8): nessun buff, danno di spada lunga/arco corto e di incantesimo invariati; Bone Missile: nessun buff; Commitment to Justice: nessun buff da 0, danno invariato.

Casi limite: United Assault spento → 0; scelta 1-4 sostituisce il +1; cumulo circostanza (vince il più alto) invariato; talento sopra il livello non conta.

## Comandi eseguiti (con risultato)

- `git checkout lavoro/sf2-toggle-alte-a` + `git merge lavoro/seguiti-finali-2` (merge pulito), `npm install`, `npm run generate:pf2e-data`.
- `npx vitest run src/utils/featAdjustModifiers.test.ts`: 20/20 verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 problemi.
- `npx vitest run situational featOption featDaily recalc activeRules characterRecalculator optional initiative damageBreakdown activeEffects featAdjust spellRollModifiers conditionModifiers bonusStacking pf2e-math weaponDamage i18n archetypeLabels`: 56 file, 810 test verdi (incluso `situationalToggleCoverage.audit.test.ts`).
- `npm run audit:effects`: 17 file, 97 test verdi, exit 0.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: vedi esito nel messaggio al coordinatore.

## Da ricontrollare nel browser

- Scheda con Assalto Unito (Guerriero 2+) e un incantesimo con danno: scegliere 3, accendere la spunta: danno dell'arma +3, danno dell'incantesimo invariato.
- Ranger con Mira Mortale: accenderla non cambia più il danno mostrato dell'arma (il +4/+6/+8 e la –2 restano tra i modificatori opzionali del tiro, come prima).

## Non verificato

- Nessun browser aperto. Suite completa non lanciata.
- Mira Mortale come spunta sul tiro a distanza non è stata toccata (comportamento di prima).

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione già scritta ma errore ripetuto: «un `cd` in Bash sposta la cartella di lavoro» (mi è successo con `cd src/data/pf2e`): candidato hook: `cd <dir> && cmd` in Bash → subshell `( cd dir && cmd )`.
- Candidato strumento: un test che elenchi tutti i `FlatModifier` con selettore `strike-damage` nei talenti e verifichi che nessuno finisca tra i buff sempre attivi se non è in `TOGGLE_WITH_PICK_OPTIONS`.
