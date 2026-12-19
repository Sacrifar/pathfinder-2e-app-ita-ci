# Lotto E1: tratti aggiunti da ItemAlteration

## Esito
Fatto per le forme che riguardano un Colpo con arma. Il conteggio K16 di `ItemAlteration` scende da **325 a 232** (`property:traits` 179 → 100, `damage-dice-faces` 16 → 2; conteggio ricalcolato con l'audit `ruleCoverage` dopo la revisione). Le altre proprietà restano come prima, con il motivo sotto. Branch `claude/riserva-1-ba7ea7`, PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
- [src/utils/strikePropertyRules.ts](../../src/utils/strikePropertyRules.ts) (modulo foglia): `itemAlterationTraitMode`, `itemAlterationIsOwn`, `itemAlterationPredicate`, `itemAlterationTraitNotRead` (il rilevatore e il lettore si fanno la stessa domanda), insiemi `ITEM_ALTERATION_DEDICATED_SLUGS` (talenti con modulo proprio) e `ITEM_ALTERATION_PER_ACTION_SLUGS`, `STRIKE_TAGS_GIVEN`, `FIST_ITEM_ID`.
- [src/utils/grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts): `strikeAlterationTraits` / `applyStrikeAlterationTraits`. Per ogni Colpo (Pugno, Colpi concessi, armi impugnate, stance) le regole `ItemAlteration` `traits` add/remove si applicano quando il predicato è deciso da arma e scheda (`pass`); `unknown`/`conditional` non applica mai. Il valore con una scelta si legge dalle selezioni della regola, uno non risolto si salta. `itemId` `xxxxxxFISTxxxxxx` = solo il Pugno base; `{item|id}` o `item:id:{item|id}` = solo il Colpo dell'oggetto stesso.
- [src/utils/strikeData.ts](../../src/utils/strikeData.ts): `getEquippedStrikeItems` legge anche le `ItemAlteration` (dopo `applyStrikeRuleProperties`, quindi i tratti passano da `weaponData.traits` e li vedono deadly, backstabber, agile, finesse…).
- [src/utils/weaponPredicateFilter.ts](../../src/utils/weaponPredicateFilter.ts): nuovi atomi `item:hands-held:N` e `item:equipped` (decisi solo se il lettore conosce la presa: gli altri lettori restano `unknown`) e `item:<slug>` nudo (Mischievous Tail `item:tail`: passa se è lo stesso slug, altrimenti resta indeciso).
- [src/utils/fistStrike.ts](../../src/utils/fistStrike.ts): `FIST_D6_SOURCES` esportato e con Hand of the Lich («The damage die for your fist increases to 1d6 … loses the nonlethal trait»): il Pugno è 1d6 e lethal (prima restava 1d4).
- [src/audit/ruleCoverage.ts](../../src/audit/ruleCoverage.ts): rilevatore `ItemAlteration` aggiornato per `traits` e `damage-dice-faces`; [docs/report/copertura-regole.md](copertura-regole.md): riga ItemAlteration.
- Test: [src/utils/strikeAlterationTraits.test.ts](../../src/utils/strikeAlterationTraits.test.ts).

Frasi delle description implementate: Hilt Hammer «Melee weapons you wield gain the versatile B trait»; Diamond Fists «Your unarmed attacks gain the forceful and deadly d10 traits»; Effortless Reach «Your unarmed attacks gain the reach trait»; Raise Haft «Two-handed weapons you wield gain the parry trait»; Defensive Armaments «Any two-handed firearms and two-handed crossbows you wield gain the parry trait»; Iron Fists (rimuove nonlethal dal Pugno); Arcane Fists «Your unarmed attacks gain the arcane trait»; Grasping Reach (interruttore): «Weapons wielded in your extended grasp gain reach of 10 feet».

### Forme coperte
| forma | come | fonti (esempi) |
|---|---|---|
| predicato solo sull'arma | sempre | Hilt Hammer, Diamond Fists, Effortless Reach, Deadly Strikes, Golden Body, Arcane Fists, Venomous Weapons, Aldori Parry, Guerrilla Weaponry (traits), Intercepting Hand, Protective Claws |
| Pugno (`itemId` FIST) | solo il Pugno base | Ferrousoul, Iron Fists, Zombie/Mummy Dedication, Hand of the Lich |
| presa (`item:hands-held:2`, `item:equipped`) | con la presa reale del Colpo | Raise Haft, Defensive Armaments, Grasping Reach (con l'interruttore) |
| interruttore del talento (RollOption) | solo con l'interruttore acceso | Grasping Reach, Student of the Staff (posa Arcane Cascade), Fighter's Fork, Chimera's Claw (scelta della testa) |
| regola del proprio oggetto (`{item|id}`) | solo il Colpo di quell'oggetto | Fighter's Fork (Skysunder e Jistkan War Crossbow sono per azione: non coperti) |
| tag che la scheda dà | Colpi concessi | Crown of Bone, Iruxi Armaments, Protective Claws, Snaring Anadi, Deadly Aspect |
| `remove` | tolto dopo gli `add` | Fang Sharpener (finesse), Hand of the Lich/Iron Fists (nonlethal), Firework Technician/Bomber/Toxicologist (acid), Fighter's Fork (thrown-20) |
| dado (`damage-dice-faces`) | lettore comune sulle armi impugnate (`itemAlterationFacesRead`: Grasping Reach un passo sotto con la spunta; Shield Warfare NON è letto dal lettore comune: il dado dello scudo lo applicano già i moduli dedicati con Everstand Stance, leggerlo due volte saliva di due passi — `FACES_READ_ELSEWHERE_SLUGS`, «letta altrove»); per il resto solo il rilevatore: Pugno (lista a mano di fistStrike), Colpi concessi (alterStrike, passo 1), Deadly Simplicity (clericWeapon) | Crunch, Crown of Bone, Iruxi, Martial Artist, Mummy, Spirit Warrior… |

Moduli dedicati (nessuna doppia lettura, restano coperti): Follow-Up Assault, Toppling Dance, Wolf Drag, Jousting Mount (`strikeTraitToggles.ts`), Agile Shield Grip (`agileShieldGrip.ts`).

### Resta non coperto (`property:traits` 100) e perché
- **Non sono Colpi (≈80):** tratti di incantesimi, azioni e talenti-azione (tradizione del Soffio `{actor|…}`, `unstable`, `bravado`, spellshape, Change Shape, Rage…). Il brief limita il lotto a arma/armatura/scudo: sono promemoria o testo dell'azione. Elenco per fonte: Dragonet Breath, Blood Rising, Dokkaebi Fire, Elemental Wrath, Divine Castigation, Oath of the Avenger, i plasmaggi (Burning/Dousing/Growth/Reverberating/Rockslide/Wind-Tossed Spell, Conceal/Melodious Spell…), Kitsune/Tanuki/Yaoguai/Beastkin (Change Shape), Raging Intimidation, Mystery Conduit… Sanctified Soul e Megaton Strike sono già in `ignoredOccurrences` (letti altrove).
- **Per-azione, non lette di proposito:** Skysunder («divine retribution») e Jistkan War Crossbow («for this Strike», Bolt of War), Blessed Sentinel («Make a Strike. This Strike gains the holy trait»), Death from Above, Overwhelming Blow (il deadly d12 *sostituisce* il deadly dell'arma, non si somma). Un interruttore che resta acceso su tutti i Colpi sarebbe sbagliato; servono `singleUse` come Follow-Up Assault (decisione di design aperta, vedi sotto).
- **Tag che la scheda non dà a nessun Colpo:** Hurl at the Horizon (`thrown-from-hurl-at-the-horizon`), Mutant Physique (`bestial-mutagen-strike`), Deadly Grace (`deadly-from-deadly-grace`), Twin Stars / Compliant Gold (`physical-ikon:…`, ikon degli Esemplari).
- **Armatura e scudo:** Armored Skirt (`noisy` su un'armatura: l'app non ha tratti modificabili sull'armatura), Mirrored Aegis (ikon).
- **Magnetic Shot (3):** munizione attivata (+1 circostanza vs metallo, +2 dadi): serve un interruttore di attivazione e il danno extra; non solo il tratto deadly.

### Altre proprietà (non toccate, con il motivo)
- `area-size` 24 e `pd-recovery-dc` 20, `frequency-per` 18, `frequency-max` 5, `focus-point-cost` 3, `name` 5: riguardano incantesimi e azioni (area, CD di recupero PD, frequenza, costo, nome): non sono semplici e sicure senza un modello dell'incantesimo/azione modificata. Le aree dei plasmaggi sono già in `spellshapeEffects.ts` (a mano).
- `damage-dice-faces` 2 rimaste: Guerrilla Weaponry (`override` 4 sulla cerbottana, danno `1` → 1d4) e Mutant Physique (tag `bestial-mutagen-strike` mai dato). Il dado di Grasping Reach (un passo sotto) è implementato; quello di Shield Warfare è «letto altrove» (moduli dedicati dello scudo, conteggio K16 invariato a 232 perché il rilevatore lo contava già coperto).
- `runes-potency/striking` 23 (Berserker's Cloak, Gloom Blade, Rod of Razors, Core Cannon…), `ac-bonus`/`bulk`/`hardness` (Sapling Shield, Armored Skirt), `defense-passive`, `damage-type`, `category`, `dex-cap`, `strength`, `check-penalty`: riguardano oggetti con regole proprie (rune virtuali, scudi vivi, armature); nessuna semplice e sicura qui.

## Revisione #151 (seconda tornata)
1. **Spunte nel pannello:** `collectSituationalEffects` crea un gruppo per ogni interruttore (RollOption del proprio talento/oggetto, o atomo `toggle` come `self:effect:arcane-cascade`) che una `ItemAlteration` di tratti legge; la riga elenca i tratti («I Colpi che rispettano la regola ottengono…»). Grasping Reach e Fighter's Fork hanno la spunta; `grasping-reach` esce da `KNOWN_MISSING`. Grasping Reach applica anche il dado un passo sotto (`damage-dice-faces` downgrade, lettore comune: `itemAlterationFacesRead`; vale anche per Shield Warfare, un passo sopra una volta sola). Skysunder e Jistkan War Crossbow sono in `ITEM_ALTERATION_PER_ACTION_SLUGS`.
2. **`baseItem`** nel `PredicateWeapon` del lettore: bastone magico (Student of the Staff, nella posa) e spada Aldori con nome proprio (Aldori Parry), con test.
3. **Tratti con dado:** un `add` tiene il dado più grande (come `addOrUpgradeTrait`): Diamond Fists + Golden Body = solo `deadly-d12`.
4. **Test a valle:** gruppo del pannello, `getStrikeLine` (badge `reach`), dado del Colpo, due deadly, bastone magico; seconda e terza revisione: MAP −4/−8 con un Colpo sintetico passato solo da `applyStrikeAlterationTraits` (agile delle corna di Littlehorn Minotaur) e poi da `getStrikeLine`; `deadlyCriticalDice` = +1d4 sul critico della cerbottana con Guerrilla Weaponry (fonte letta solo dal lettore nuovo); test DOM `SituationalEffectsPanel.strikeAlteration.dom.test.tsx` (Grasping Reach: portata e dado un passo più piccolo; Fighter's Fork: perde Lancio; IT e EN); riga del pannello con tratti tolti e passo del dado. Versatile (Hilt Hammer): l'app non ha alcun lettore del tipo di danno versatile (nessuna scelta del tipo), quindi il test controlla il tratto nella riga del Colpo e nel badge; «B tra i tipi» non è verificabile finché non esiste quel lettore.
   Chiavi nuove in `en.ts` / `it.ts`: `situational.strikeLose`, `situational.strikeDieDown`, `situational.strikeDieUp`.
5. **Fighter's Fork allungata «a due mani»: NON fatto.** Lo stato «a due mani» di un'arma viene dal dato dell'arma (`hands`), non da un tratto aggiunto; cambiarlo per una spunta tocca presa, mani libere e Twin Parry (`weaponGrip.ts`). Limite: la forchetta allungata prende reach e perde thrown-20, ma resta a una mano finché si decide come modellare la presa.

## Comandi eseguiti (con risultato)
- `npm run audit:effects`-equivalente: `npx vitest --run --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts` (inizio, fine lotto e dopo la revisione, `maxForks=2`): verde (19 test); ItemAlteration 325 → 232 (`traits` 100, `damage-dice-faces` 2), non coperte totali 796 → 703.
- `npx vitest --run src/utils/strikeAlterationTraits.test.ts src/utils/fistStrike.test.ts` verde (36); con `strikeRuleProperties`, `grantedStrikeMaterials`, `strikePassiveTraits`, `weaponPredicateFilter`, `monkStrikeAlterations`, `grantedUnarmedStrikes`: 87 test verdi; `situationalToggleCoverage.audit.test.ts` verde (10).
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- Suite completa, `test:isolated`, build: non lanciati (a carico del coordinatore, CI manuale).

## Da ricontrollare nel browser
- Scheda di un Monaco (o con Diamond Fists / Effortless Reach): sul Pugno e sui Colpi disarmati compaiono i tratti (forceful, deadly d10, reach) e i badge dei tratti li rispecchiano; il MAP e il danno critico tengono conto di deadly.
- Talento Hilt Hammer (livello 10): ogni arma da mischia impugnata mostra versatile B; l'arco no.
- Raise Haft: la Spadone a due mani impugnata con due mani mostra parry; la stessa arma a una mano (se possibile) o un'arma a una mano no.
- Fighter's Fork impugnata: spunta «Lunghezza fluida» nel pannello situazionale → reach compare e thrown 6 m (thrown-20) sparisce; spenta torna come prima.
- Grasping Reach: spunta nel pannello situazionale → reach sull'arma a due mani da mischia e dado un passo più piccolo (la riga della spunta dice «reach; dado di danno un passo più piccolo»). Fighter's Fork: la riga dice anche «perde: Lancio» (thrown-20).
- Hand of the Lich: il Pugno ora 1d6, magico e senza nonlethal (non letale), danno ancora contusivo (il vuoto non è implementato).
- Nomi dei tratti: nessun nome di tratto nuovo (tutti passano dalla localizzazione esistente di `traitNameIt`); le tre chiavi nuove del pannello («perde», dado un passo più piccolo / più grande) sono in `en.ts`/`it.ts`.

## Non verificato
- Lo stato di sovrapposizione con E2/E3 in `situationalEffects.ts`: non l'ho toccato (nessun conflitto previsto; ho modificato solo `ruleCoverage.ts` `ItemAlteration`, la sua riga e l'import).
- Forme non esercitate da un test con personaggio vero: Student of the Staff (posa Arcane Cascade: la spunta del pannello non l'ho provata), Chimera's Claw (scelta della testa), Mischievous Tail (`item:tail`), Breaker Surki (`digging-wedge-active`), Warrior of Legend (atomi `armor:category:heavy` e `self:shield:equipped`: letti dai fatti della scheda, non testati). Il rilevatore le conta coperte perché il lettore le applica quando il predicato passa; la prova è nel browser.
- `Hand of the Lich`: l'effetto a danno da vuoto è un'altra regola (non toccata).

## Decisioni richieste
1. **Per-azione** (Blessed Sentinel, Death from Above, Overwhelming Blow): vogliono un interruttore `singleUse` come Follow-Up Assault (il Colpo lo spende) e, per Overwhelming Blow, la sostituzione del deadly. Lotto a parte?
2. I ≈80 tratti di incantesimi/azioni/talenti-azione: restano nell'elenco K16 come «promemoria» (L-K16-11), o si ignorano di proposito con `ignoredOccurrences` + motivo? Non l'ho fatto per non abbassare il conteggio senza lavoro (consiglio dell'advisor).
3. Armored Skirt e Magnetic Shot: servono un modello dei tratti dell'armatura e un'attivazione della munizione: vale un lotto?

## Advisor
1 consultazione, prima del codice: ha corretto il denominatore (le categorie non lette non contano nei 179), ha detto di verificare con test prima di scrivere, di non spostare spiegazioni in `ignoredForms` e di tenere i toggle in `strikeTraitToggles`/lettore comune; ho seguito tutto tranne i toggle: nessuna delle regole ha un `target:`, quindi il lettore legge gli interruttori già esistenti dai fatti della scheda senza una conferma nuova.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i test che costruiscono un Colpo con arma impugnata falliscono in silenzio se `wielded: true` (booleano) invece di `{ hands }` → un helper `buildWielded` condiviso (`isTwoHanded` è sempre falso con il booleano) farebbe vedere subito la presa sbagliata.
