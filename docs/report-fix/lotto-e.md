# Lotto E: oggetti con modalità (RollOption con suboptions)

Esito: punti 1, 2 e 3 chiusi. Test: `src/utils/itemModes.test.ts` (9 verdi) + `weaponOwnRules`, `itemRuleChoices`, `equipmentRules`, `activeRules*` verdi. Lint pulito sui file toccati.

## Meccanismo
Il select di modalità esisteva già (`GearPanel.renderItemRuleChoices` + `getItemRuleChoices`, pick in `EquippedItem.ruleChoices`, flag = slug camelCased; nota: i due punti restano, es. `shawlOfSeasons:changeOfSeasons`). Mancava il collegamento: il pick arrivava solo come `rulesSelections`, quindi i predicati `option:valore` non si risolvevano.
- `activeRules.ts` (`applyRollOptionRules`): per le regole `RollOption` con `suboptions` di un oggetto, il pick imposta `facts.choiceOptions[option] = valore` (nessun pick = nessuna modalità). Inoltre un toggle d'oggetto con `disabledIf: [{not: X}]` esiste solo se X è scelta (Shawl: +1 Fortitude stagione corrente).
- `weaponOwnRules.ts` + `weaponOptionalModifiers.ts`: `getWeaponOwnRuleModifiers(weapon, toggles, modes)` accetta le modalità scelte sull'arma: gli atomi soddisfatti spariscono dalle condizioni, quelli di un'altra modalità scartano la regola.

## Punto 1
- **Chimera's Claw** — regola: «FlatModifier persistent poison 2, predicate `chimeras-claw:dragon-head`, selector `{item|id}-damage`» + testo «deals an additional 2 persistent poison damage». Testa drago: modificatore +2 veleno persistente senza condizioni residue; gatto/capra: assente. Non applicato (descrittivo, non in numeri di regola): i tratti per testa (ItemAlteration traits) e +2 oggetto a Feint della testa gatto (solo nel testo, dipende dal bersaglio).
- **Pharasmin Visor** — `Sense darkvision` con `pharasmin-visor:pierce-the-night`, `see-invisibility` con `reveal-the-unseen`, `FlatModifier +2 item ai tiri salvezza` con `see-through-death` + `item:trait:death`. Test: darkvision solo con pierce-the-night, assente senza pick o non investito.
- **Shawl of Seasons** — «Spring ... +5-foot item bonus to your Speed» (`land-speed +5`, `...:spring`); «If the season you choose is the current season, +1 item bonus to Fortitude». Test: primavera +5 Speed, estate no, non investito no; +1 Fortitude solo con stagione scelta e toggle `shawl-of-seasons:current-season` attivo.

## Punto 2
- **Cloak of Waves & Clouds** — cambia numeri: «swim Speed of 60 feet ... or a fly Speed of 40 feet» (`BaseSpeed`). Test: swim 60 / fly 40 secondo il pick, nulla senza pick o non investito. Il «respirare sott'acqua» resta testo.
- **Mechanical Torch** — solo descrittivo: regole `TokenLight` (cono/raggio), nessun numero della scheda. Il select (cono/raggio) resta come promemoria nel dettaglio. Decisione: nessun cambiamento.
- **Nosoi Charm** — cambia numeri: «+2 item bonus to Performance checks to play an instrument, orate, or sing» / «+2 ... Diplomacy checks to make Requests» alternativi. Con pick: un solo modificatore opzionale (Performance o Diplomacy); senza pick: entrambi ma dietro la condizione della modalità (mai sempre attivi). Nosoi Charm (Greater) ha le stesse regole (non testato a parte).

## Punto 3
`SUBOPTION_HANDLERS`: aggiunte 6 voci (chimeras-claw, pharasmin-visor, shawl-of-seasons:change-of-seasons, cut-air-and-sea, nosoi-charm, lit-mechanical-torch). Non aggiunti: `chimera-flail:head` (non nel brief, stessa meccanica del Claw: probabile follow-up), `nosoi-charm-greater` (non verificato).

## File toccati fuori dall'elenco del brief (necessari)
`src/utils/activeRules.ts`, `src/utils/weaponOwnRules.ts`, `src/utils/weaponOptionalModifiers.ts` (più `src/utils/itemModes.test.ts` nuovo). Nessuna modifica a i18n, GearPanel o CSS.

## Da ricontrollare nel browser (desktop e 375 px)
- Inventario → dettaglio di Pharasmin Visor / Shawl of Seasons / Cloak of Waves & Clouds / Nosoi Charm (investiti) o Chimera's Claw (impugnato): il select "Scelta" compare; scegliendo una modalità la scheda cambia (sensi, Velocità, tiro Performance/Diplomazia, danno dell'arma). Le etichette delle opzioni sono i valori grezzi (es. "Pierce the night"): non tradotte.
- Shawl: dopo aver scelto una stagione compare il toggle situazionale "current season" nel pannello effetti.

## Non verificato
Browser/mobile; `tsc -b` ha un errore in `skillChoiceFeatsLotC.test.ts` (file del lotto C, non mio).
