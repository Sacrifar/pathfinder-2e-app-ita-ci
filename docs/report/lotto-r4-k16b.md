# Lotto R4b: Dokkaebi Fire, testo dello schizzo, Bespell Strikes (K16)

Branch `claude/lotto-r4-k16b` da `origin/lavoro/migliorie-6` (2ac17acb2). Contesto: `docs/report/lotto-r3-k16.md`.

## 1. Dokkaebi Fire (Goblin 1): fatto
Regola (description e `system.rules` del talento): Ignition innato occulto a volontà, «deals mental damage instead of fire damage … illusion and mental traits instead of the fire trait»; il persistente del critico di Ignition è mentale (regola `ignition-inline-damage`).
- `src/utils/elementalWrath.ts`: la logica di Elemental Wrath è generalizzata in `retypeInnateSpell(spell, da, a, tratti)` (danno testuale, livelli di potenziamento, `conditionalPersistent`, tratti senza doppioni; copia, l'originale non si tocca). `withElementalWrath` la usa (comportamento invariato, test r3K16 verdi); nuova `withDokkaebiFire(spell, rowSource)`: solo la riga innata con sorgente «Dokkaebi Fire» e incantesimo Ignition → fuoco → mentale, tratti illusione + mentale. `withInnateFeatAlteration` le compone ed è l'unico punto che `getInnateSpellList` (`spellListData.ts`) chiama.
- La stessa Ignition da un'altra fonte (classe, altro talento) resta di fuoco.
- Burn It! (già letto da `spellFlatDamage.ts`, stesso `slug`) non è toccato.
- Audit K16: Dokkaebi Fire passa tra le regole lette (`ruleCoverage.ts`); tetti `ruleCoverage.audit.test.ts`: DamageAlteration ≤ 0 (era 1), totale ≤ 3 (era 4); corsa reale: «non coperte nei tipi parziali: 3».
- Limite noto (come per Elemental Wrath): il testo della description di Ignition nella riga resta quello originale («fuoco»); cambiano il danno, il persistente, i tratti e i tiri.

## 2. Secrets of Steel / Bespell Strikes: dimensione e proposta (NON implementato)
Dimensione: **grande, sistema nuovo**. Bespell Strikes (talento di classe condiviso, 4° livello; Oracolo, Stregone, Mago e le loro dediche) non ha nessuna modellazione: nessun tick, nessuna scelta. Servono:
1. una scelta per turno dell'arma o del Colpo senz'armi (ChoiceSet `weapon`), memorizzata sul personaggio (e azzerata a fine turno / a ogni nuovo incantesimo);
2. la scelta del tipo di danno (`bespellStrikesDamage`: quello dell'incantesimo lanciato, o uno a scelta);
3. il +1d6 di forza (1d8 con Arcana of Iron) sul danno di quel Colpo, e il tratto di tradizione aggiunto all'arma (arcano/divino/occulto/primordiale secondo la classe o il lignaggio);
4. solo allora la parte di Secrets of Steel: specializzazione critica dell'arma scelta (tag `bespell-strikes`) e +1d8 sul critico, non moltiplicato, dello stesso tipo.
Tocca: `Character` (nuovo campo), pannello situazionale/Colpi (`weaponOptionalModifiers.ts`, `grantedCritSpec.ts`), `characterRecalculator`, UI di scelta, i18n, test, e la condizione «ultima azione = incantesimo non trucchetto» che la scheda non conosce (oggi sarebbe una conferma del giocatore). Stima: 8-12 file, un lotto a sé. Proposta: lotto R5 «Bespell Strikes» (tick + scelta arma/tipo) seguito dal collegamento di Secrets of Steel. Le etichette situazionali `self:effect:bespell-strikes` / `item:tag:bespell-strikes` esistono già in `i18n`.
Tetto K16 invariato per questa fonte (resta 1 non coperta).

## 3. Testo dello schizzo (`mergeSplashRolls`, lotto H7): fatto
Regola (Player Core 2, «Splash Trait», r.17190-17192): l'effetto con schizzo infligge lo schizzo al bersaglio con fallimento, successo o successo critico, e alle altre creature entro 1,5 m (5 ft) con successo o successo critico; con un fallimento critico niente.
- `src/utils/weaponOptionalModifiers.ts`: il testo del tiro «Danno da schizzo» ora dice
  - EN: «+X <tipo> splash damage: to the target on a hit or a miss (not on a critical miss) and to the other creatures within 5 feet only on a hit; not multiplied on a critical hit, not part of this roll's total»;
  - IT: «+X danni da schizzo da <tipo>: al bersaglio con un colpo o con un fallimento (non con un fallimento critico) e alle altre creature entro 1,5 m solo con un colpo; non si moltiplicano su un colpo critico e non fanno parte del totale di questo tiro»;
  - schizzo «solo con un colpo critico» (Tidal Crossbow): invariato nel senso («con un colpo critico, al bersaglio e alle creature entro 1,5 m»: il critico è un colpo, quindi vale per entrambi).
- Terminologia: «colpo/fallimento» come nel resto dell'app (nessun termine nuovo).

## Test
`src/utils/r4K16b.test.ts` (7 test): riga di Ignition per Dokkaebi Fire (danno `2d4 mental`, tratti, persistente mentale, potenziamento a 3° rango, originale intatto, altre fonti invariate, `retypeInnateSpell` senza doppioni); testo dello schizzo in EN e IT per schizzo normale e solo-critico.

## Verifiche
- `tsc -b` pulito; `eslint` sui file toccati pulito.
- vitest (maxForks=2): `r4K16b`, `r3K16`, `h7SeguitiColpi` → 31 test verdi; audit `ruleCoverage` (config audit) → 22 verdi.
- Vedi il messaggio finale per `test:guardie`.

## Non verificato
Browser. Suite completa, audit completo.

## Da ricontrollare nel browser
Goblin con Dokkaebi Fire: Accensione fra gli Incantesimi innati con danno «mentale», tratti illusione e mentale (niente fuoco), tiro del critico con persistente mentale; bomba o arma con schizzo (Acid Flask, Tidal Crossbow): testo del pulsante «Danno da schizzo» in IT e EN. 1440 e 375 px.
