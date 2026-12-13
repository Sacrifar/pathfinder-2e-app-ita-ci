# Inventario delle regole Foundry «Aura» e lettura su sé stessi

Generato il 2026-11-16 dal ramo `claude/aura-su-se` con `deriveAuraSelfRules` (`src/utils/auraSelfEffects.ts`) su tutti i JSON di `src/data/pf2e`
delle cartelle che l'app carica (privilegi di classe, talenti, retaggi, privilegi di ascendenza, equipaggiamento) più gli effetti che ospitano un'Aura.
Totale: **176 regole Aura** (179 coppie regola/effetto).

## Come si legge

In Foundry gli `effects` di un'Aura hanno `includesSelf` vero di default se `affects` non è «enemies» (`src/data/module/rules/rule-element/aura.ts:87`):
l'effetto vale anche per chi emana l'aura. L'app non legge le regole `Aura`, quindi prima questi effetti mancavano alla scheda di chi li emana
(corretto a mano solo per le giunzioni d'aura dell'Aria e dell'Acqua del Cineticista).

Ora `activeRules.ts` espande ogni Aura di una fonte attiva (talento al livello giusto, retaggio, privilegio raggiunto, oggetto indossato/investito):
le regole dell'effetto referenziato diventano regole della fonte, col predicato dell'Aura + quello dell'effetto + (se non c'è un atomo attivabile) la spunta
situazionale `self:effect:<slug dell'aura>`. Mai sempre attive.

**Quando un effetto NON passa** (colonna «Esito»):
- `affects enemies` / `includesSelf false`: non tocca chi emana l'aura;
- regola dell'effetto che la scheda non applica (TempHP, AdjustModifier, RollOption, ActiveEffectLike, DamageDice, DamageAlteration, GrantItem, ...): l'effetto resterebbe applicato a metà, quindi sta fuori per intero;
- formula che legge l'origine dell'effetto (`@item.origin...`, Primal Aegis): non risolvibile;
- stendardi del Comandante e stendardi magici (una regola Aura per variante, atomi `magical-commanders-banner:*`): il sistema non è modellato;
- già coperto da codice a mano (`AURA_SELF_COVERED_ELSEWHERE`): Enlightened Presence (`featSupplementRules`), Lantern del Taumaturgo (`initiate-benefit-lantern`), Victor's Wreath e Mirrored Aegis dell'Esemplare (`exemplarImmanence.ts`);
- escluso per testo (`AURA_SELF_EXCLUDED`): Hopeful Athamaru («concede a ogni alleato»: per Player Core non sei alleato di te stesso);
- «effect not in the game data»: Aura ospitata in un effetto (posture, maledizioni dell'Oracolo): vale solo mentre l'effetto è attivo, e la scheda li tratta come effetti di libreria manuali (accesi dal giocatore), non come fonti.

**Predicati.** Atomi tenuti: spunte (`self:effect:*`, `self:stance:*`...), giunzioni (`junction:*`), `feat:`/`class:`/`feature:`, scudo alzato, contesto del tiro (`item:`, `target:`, `action:`...).
Atomi scartati: condizioni (`not self:condition:unconscious` dell'Aura del Campione: l'aura si spegne da sola, e la spunta «Privo di sensi» comparirebbe nel pannello) e opzioni di tiro impostate dalla fonte stessa (`champions-aura`, `divine-spark:*`, `eternal-blessing-active`), sostituite dalla spunta propria.

**Duplicati.** Se lo stesso effetto è già acceso dalla libreria degli effetti (`activeEffects`) l'Aura non lo ripete; la libreria non lo suggerisce più a chi ne possiede l'Aura da talento/privilegio (decisione Coord-A: niente doppioni;
resta cercabile a mano, serve per le aure degli alleati). Le aure degli alleati (sessione GM, `allyBuffCatalog`) sono un altro sistema e non cambiano.


## Privilegi di classe (16)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Air Gate | `class-features/air-gate.json` | `["self:effect:kinetic-aura","junction:air:aura"]` | feat-effects: Effect: Aura Junction (Air) | allies | default (true) | `["junction:air:aura"]` | APPLICATA, predicato dell'aura |
| Blessed Swiftness | `class-features/blessed-swiftness.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Blessed Swiftness | allies | false | — | no: includesSelf false |
| Champion's Aura | `class-features/champions-aura.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Commander's Banner | `class-features/commanders-banner.json` | `["commanders-banner",{"not":"feat:glorious-banner"}]` | feat-effects: Effect: Commander's Banner | allies | default (true) | — | no: needs a Commander's banner (not modelled) |
| Fetching Bangles | `class-features/fetching-bangles.json` | `["divine-spark:fetching-bangles"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Fire Gate | `class-features/fire-gate.json` | `["self:effect:kinetic-aura","junction:fire:aura"]` | feat-effects: Effect: Aura Junction (Fire) | enemies | false | — | no: affects enemies |
| Metal Gate | `class-features/metal-gate.json` | `["self:effect:kinetic-aura","junction:metal:aura"]` | feat-effects: Effect: Aura Junction (Metal) | enemies | false | `["junction:metal:aura"]` | no: affects enemies |
| Mirrored Aegis | `class-features/mirrored-aegis.json` | `["divine-spark:mirrored-aegis"]` | feat-effects: Effect: Mirrored Aegis | allies | default (true) | — | no: covered by hand-written code (exemplarImmanence.ts) |
| Adept Benefit (Regalia) | `class-features/thaumaturge/adept-benefit-regalia.json` | `["implement:regalia:equipped",{"not":"feature:paragon-benefit-regalia"}]` | feat-effects: Effect: Regalia | allies | default (true) | — | no: rule not applied by the sheet: RollOption, ActiveEffectLike, AdjustModifier |
| Initiate Benefit (Lantern) | `class-features/thaumaturge/initiate-benefit-lantern.json` | `["light-lantern-implement"]` | feat-effects: Effect: Lantern | allies | default (true) | — | no: covered by hand-written code |
| Initiate Benefit (Regalia) | `class-features/thaumaturge/initiate-benefit-regalia.json` | `["implement:regalia:equipped",{"not":"feature:adept-benefit-regalia"}]` | feat-effects: Effect: Regalia | allies | default (true) | — | no: rule not applied by the sheet: RollOption, ActiveEffectLike, AdjustModifier |
| Paragon Benefit (Regalia) | `class-features/thaumaturge/paragon-benefit-regalia.json` | `["implement:regalia:equipped"]` | feat-effects: Effect: Regalia | allies | default (true) | — | no: rule not applied by the sheet: RollOption, ActiveEffectLike, AdjustModifier |
| Paragon Benefit (Shield) | `class-features/thaumaturge/paragon-benefit-shield.json` | `["self:shield:raised","shield-implement:equipped"]` | feat-effects: Effect: Shield Paragon Benefit | allies | false | — | no: includesSelf false |
| Victor's Wreath | `class-features/victors-wreath.json` | `["divine-spark:victors-wreath"]` | feat-effects: Effect: Victor's Wreath | allies | default (true) | — | no: covered by hand-written code (exemplarImmanence.ts) |
| Water Gate | `class-features/water-gate.json` | `["self:effect:kinetic-aura","junction:water:aura"]` | feat-effects: Effect: Aura Junction (Water) | all (default) | default (true) | — | APPLICATA, predicato dell'aura |
| Wood Gate | `class-features/wood-gate.json` | `["self:effect:kinetic-aura","junction:wood:aura"]` | feat-effects: Effect: Aura Junction (Wood) | allies | default (true) | — | no: rule not applied by the sheet: TempHP |

## Talenti (25)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Convocation of Earth and Moon | `feats/ancestry/sarangay/level-17/convocation-of-earth-and-moon.json` | `["has-sarangay-head-gem"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Ascended Celestial Dedication | `feats/archetype/ascended-celestial/level-12/ascended-celestial-dedication.json` | `["ascended-celestial-nimbus"]` | feat-effects: Effect: Ascended Celestial Nimbus | allies | false | — | no: includesSelf false |
| Commander Dedication | `feats/archetype/commander/commander-dedication.json` | `["commanders-banner"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Aura of Confidence | `feats/archetype/eagle-knight/aura-of-confidence.json` | — | feat-effects: Effect: Aura of Confidence | allies | default (true) | — | APPLICATA, spunta `self:effect:aura-of-confidence` |
| Corpse Stench | `feats/archetype/ghoul/corpse-stench.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Consecrated Aura | `feats/archetype/hallowed-necromancer/consecrated-aura.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Empyreal Aura | `feats/archetype/knight-vigilant/empyreal-aura.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Marshal Dedication | `feats/archetype/marshal/marshal-dedication.json` | — | feat-effects: Effect: Marshal's Aura | allies | default (true) | — | APPLICATA, spunta `self:effect:marshals-aura` |
| Overwatch Dedication | `feats/archetype/overwatch/overwatch-dedication.json` | — | feat-effects: Effect: Overwatch Field | allies | default (true) | — | APPLICATA, spunta `self:effect:overwatch-field` |
| Wide Overwatch | `feats/archetype/overwatch/wide-overwatch.json` | — | feat-effects: Effect: Overwatch Field | allies | default (true) | — | APPLICATA, spunta `self:effect:overwatch-field` |
| Aura of Faith | `feats/class/champion/level-12/aura-of-faith.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Aura of Faith | allies | false | — | no: includesSelf false |
| Aura of Determination | `feats/class/champion/level-14/aura-of-determination.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Aura of Determination | allies | default (true) | — | APPLICATA, spunta `self:effect:champions-aura` |
| Aura of Life | `feats/class/champion/level-14/aura-of-life.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Aura of Life | allies | default (true) | — | APPLICATA, spunta `self:effect:champions-aura` |
| Aura of Righteousness | `feats/class/champion/level-14/aura-of-righteousness.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Aura of Righteousness | all (default) | default (true) | — | APPLICATA, spunta `self:effect:champions-aura` |
| Divine Health | `feats/class/champion/level-2/divine-health.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Divine Health | allies | false | — | no: includesSelf false |
| Oath of the Defender | `feats/class/champion/level-2/oath-of-the-defender.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Oath of the Defender | allies | false | — | no: includesSelf false |
| Aura of Despair | `feats/class/champion/level-4/aura-of-despair.json` | `["champions-aura",{"not":"self:condition:unconscious"}]` | feat-effects: Effect: Aura of Despair | enemies | default (false) | — | no: affects enemies |
| Eternal Blessing | `feats/class/cleric/level-16/eternal-blessing.json` | `["eternal-blessing-active"]` | spell-effects: Spell Effect: Bless | allies | default (true) | — | APPLICATA, spunta `self:effect:eternal-blessing` |
| Glorious Banner | `feats/class/commander/level-20/glorious-banner.json` | `["commanders-banner"]` | feat-effects: Effect: Commander's Banner | allies | default (true) | — | no: needs a Commander's banner (not modelled) |
| Glorious Banner | `feats/class/commander/level-20/glorious-banner.json` | `["commanders-banner"]` | feat-effects: Effect: Glorious Banner | enemies | default (false) | — | no: needs a Commander's banner (not modelled) |
| Primal Aegis | `feats/class/druid/level-18/primal-aegis.json` | — | feat-effects: Effect: Primal Aegis | allies | default (true) | — | no: formula reads the origin of the effect |
| Area Armor | `feats/class/guardian/level-4/area-armor.json` | `[{"or":["armor:category:medium","armor:category:heavy"]}]` | feat-effects: Effect: Area Armor | allies | false | `[{"or":[{"lte":["defense:medium:rank",2]},{"lte":["defense:heavy:rank",2]}]}]` | no: includesSelf false |
| Area Armor | `feats/class/guardian/level-4/area-armor.json` | `[{"or":["armor:category:medium","armor:category:heavy"]}]` | feat-effects: Effect: Area Armor | allies | false | `[{"or":[{"gte":["defense:medium:rank",3]},{"gte":["defense:heavy:rank",3]}]}]` | no: includesSelf false |
| Enlightened Presence | `feats/class/monk/level-16/enlightened-presence.json` | — | feat-effects: Effect: Enlightened Presence | allies | default (true) | — | no: covered by hand-written code |
| Undying Conviction | `feats/class/shared-class-feats/level-4/undying-conviction.json` | — | feat-effects: Effect: Undying Conviction | allies | false | `["target:effect:under-control","target:mode:undead"]` | no: includesSelf false |

## Retaggi (1)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Hopeful Athamaru | `heritages/athamaru/hopeful-athamaru.json` | — | feat-effects: Effect: Hopeful Athamaru | allies | default (true) | — | no: the text grants it to allies, not to yourself (Player Core) |

## Equipaggiamento (86)

Stendardi (80 coppie, tutte escluse: «needs a Commander's banner (not modelled)»): Arcane Standard, Banner of Creeping Death, Banner of Creeping Death (Lesser), Banner of Creeping Death (Moderate), Banner of Piercing Shards, Banner of the Restful, Banner of the Rising Star, Beacon of the Wilds, Blazing Banner, Dawnfire Beacon, Flag of the Stronghold, Hexwise Banner, Knave's Standard, Quickened Standard, Stalwart's Banner, Standard of the Sure-Footed, Standard of the True Ally, Swift Standard, Timepiece Standard, Titan's Standard, Vandal's Banner, Zealous Banner.

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Esito |
|---|---|---|---|---|---|---|
| Demon's Knot | `equipment/demons-knot.json` | — | equipment-effects: Aura: Demon's Knot | all | true | APPLICATA, spunta `self:effect:demons-knot` |
| Forge Warden | `equipment/forge-warden.json` | `["self:shield:raised"]` | equipment-effects: Effect: Forge Warden | allies | default (true) | APPLICATA, predicato dell'aura |
| Shadowpiercer | `equipment/shadowpiercer.json` | — | equipment-effects: Effect: Shadowpiercer | allies | default (true) | APPLICATA, spunta `self:effect:shadowpiercer` |
| Shield of the Unified Legion | `equipment/shield-of-the-unified-legion.json` | `["self:shield:raised"]` | equipment-effects: Effect: Shield of the Unified Legion | allies | false | no: includesSelf false |
| Standard of the Primeval Howl | `equipment/standard-of-the-primeval-howl.json` | — | equipment-effects: Effect: Standard of the Primeval Howl | all | false | no: includesSelf false |
| The Hollow Star | `equipment/the-hollow-star.json` | — | equipment-effects: Effect: The Hollow Star | all | default (true) | no: rule not applied by the sheet: GrantItem |

## Effetti di talento che ospitano un'Aura (posture, maledizioni, ...) (23)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Aura: Form a Flock | `feat-effects/aura-form-a-flock.json` | — | feat-effects: Effect: Form a Flock | enemies | default (false) | — | no: affects enemies |
| Effect: Curse Maelstrom State | `feat-effects/effect-curse-maelstrom-state.json` | `["self:signature:{item\|origin.signature}"]` | feat-effects: Effect: Curse Maelstrom State | all (default) | false | — | no: includesSelf false |
| Effect: Curse of Creeping Ashes | `feat-effects/effect-curse-of-creeping-ashes.json` | `["class:oracle",{"gt":["parent:badge:value",1]}]` | feat-effects: Effect: Creeping Ashes | all | default (true) | — | no: effect not in the game data |
| Effect: Curse of Engulfing Flames | `feat-effects/effect-curse-of-engulfing-flames.json` | `[{"gte":["parent:badge:value",3]}]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Effect: Curse of the Perpetual Storm | `feat-effects/effect-curse-of-the-perpetual-storm.json` | `["class:oracle"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Effect: Curse of the Perpetual Storm | `feat-effects/effect-curse-of-the-perpetual-storm.json` | `[{"not":"class:oracle"}]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Effect: Kinetic Aura | `feat-effects/effect-kinetic-aura.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Effect: Resounding Cascade | `feat-effects/effect-resounding-cascade.json` | `["self:effect:arcane-cascade","self:signature:{item\|origin.signature}"]` | feat-effects: Effect: Resounding Cascade | allies | false | — | no: includesSelf false |
| Effect: Shield the Faithful | `feat-effects/effect-shield-the-faithful.json` | `["self:signature:{item\|origin.signature}"]` | feat-effects: Effect: Shield the Faithful | allies | false | — | no: includesSelf false |
| Effect: Soul Well | `feat-effects/effect-soul-well.json` | `["self:signature:{item\|origin.signature}"]` | feat-effects: Effect: Soul Well | all (default) | default (true) | `["target:mode:living"]` | no: effect not in the game data |
| Effect: Survive the Wilds | `feat-effects/effect-survive-the-wilds.json` | `["self:signature:{item\|origin.signature}"]` | feat-effects: Effect: Survive the Wilds | allies | default (true) | — | no: effect not in the game data |
| Effect: Unleash Yaoguai Might | `feat-effects/effect-unleash-yaoguai-might.json` | `["change-shape:yaoguai","self:heritage:born-of-celestial"]` | feat-effects: Effect: Celestial Yaoguai Might | allies | default (true) | — | no: effect not in the game data |
| Stance: Devrin's Cunning Stance | `feat-effects/stance-devrins-cunning-stance.json` | — | feat-effects: Effect: Devrin's Cunning Stance | allies | default (true) | — | no: effect not in the game data |
| Stance: Divine Presence | `feat-effects/stance-divine-presence.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Stance: Dread Marshal Stance | `feat-effects/stance-dread-marshal-stance.json` | — | feat-effects: Effect: Dread Marshal Stance | allies | default (true) | — | no: effect not in the game data |
| Stance: Ghosts in the Storm | `feat-effects/stance-ghosts-in-the-storm.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Ghosts in the Storm | allies | default (true) | — | no: effect not in the game data |
| Stance: Inspiring Marshal Stance | `feat-effects/stance-inspiring-marshal-stance.json` | — | feat-effects: Effect: Inspiring Marshal Stance | allies | default (true) | — | no: effect not in the game data |
| Stance: Kindle Inner Flames | `feat-effects/stance-kindle-inner-flames.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Kindle Inner Flames | allies | default (true) | — | no: effect not in the game data |
| Stance: Orchard's Endurance | `feat-effects/stance-orchards-endurance.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Orchard's Endurance | allies | default (true) | — | no: effect not in the game data |
| Stance: Sea Glass Guardians | `feat-effects/stance-sea-glass-guardians.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Sea Glass Guardians | allies | default (true) | — | no: effect not in the game data |
| Stance: Shattershields | `feat-effects/stance-shattershields.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Shattershields | allies | default (true) | — | no: effect not in the game data |
| Stance: Strategist Stance | `feat-effects/stance-strategist-stance.json` | — | feat-effects: Effect: Strategist Stance | allies | default (true) | — | no: effect not in the game data |
| Stance: Thermal Nimbus | `feat-effects/stance-thermal-nimbus.json` | `["self:effect:kinetic-aura"]` | feat-effects: Effect: Thermal Nimbus | allies | default (true) | — | no: effect not in the game data |

## Effetti di incantesimo che ospitano un'Aura (21)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Aura: Angelic Halo | `spell-effects/aura-angelic-halo.json` | — | spell-effects: Spell Effect: Angelic Halo | allies | default (true) | — | no: effect not in the game data |
| Aura: Bless | `spell-effects/aura-bless.json` | — | spell-effects: Spell Effect: Bless | allies | default (true) | — | APPLICATA, spunta `self:effect:aura-bless` |
| Aura: Manifest Will | `spell-effects/aura-manifest-will.json` | — | feat-effects: Effect: Multifaceted Will | allies | default (true) | `["parent:origin:item:tag:multifaceted-will"]` | no: effect not in the game data |
| Aura: Protective Wards | `spell-effects/aura-protective-wards.json` | — | spell-effects: Spell Effect: Protective Wards | allies | default (true) | — | no: effect not in the game data |
| Aura: Protector's Sphere | `spell-effects/aura-protectors-sphere.json` | — | spell-effects: Spell Effect: Protector's Sphere | allies | default (true) | — | no: effect not in the game data |
| Aura: Spiral of Horrors | `spell-effects/aura-spiral-of-horrors.json` | — | spell-effects: Spell Effect: Spiral of Horrors | enemies | default (false) | — | no: affects enemies |
| Spell Effect: Benediction | `spell-effects/spell-effect-benediction.json` | `["self:signature:{item\|origin.signature}"]` | spell-effects: Spell Effect: Benediction | allies | false | — | no: includesSelf false |
| Spell Effect: Element Embodied (Air) | `spell-effects/spell-effect-element-embodied-air.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Element Embodied (Earth) | `spell-effects/spell-effect-element-embodied-earth.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Element Embodied (Fire) | `spell-effects/spell-effect-element-embodied-fire.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Element Embodied (Metal) | `spell-effects/spell-effect-element-embodied-metal.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Element Embodied (Water) | `spell-effects/spell-effect-element-embodied-water.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Element Embodied (Wood) | `spell-effects/spell-effect-element-embodied-wood.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Incendiary Aura | `spell-effects/spell-effect-incendiary-aura.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Mantle of the Unwavering Heart | `spell-effects/spell-effect-mantle-of-the-unwavering-heart.json` | `[{"or":["unwavering-heart-first:overwhelming-perfume","unwavering-heart-second:overwhelming-perfume"]}]` | spell-effects: Spell Effect: Overwhelming Perfume | all (default) | false | — | no: includesSelf false |
| Spell Effect: Monstrosity Form | `spell-effects/spell-effect-monstrosity-form.json` | `["shrouded"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Nature Incarnate | `spell-effects/spell-effect-nature-incarnate.json` | `["nature-incarnate:green-man"]` | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Qi Form | `spell-effects/spell-effect-qi-form.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Spell Effect: Shields of the Spirit | `spell-effects/spell-effect-shields-of-the-spirit.json` | `["champions-aura","self:signature:{item\|origin.signature}"]` | spell-effects: Spell Effect: Shields of the Spirit | allies | false | `[{"not":"target:effect:shields-of-the-spirit-security"}]` | no: includesSelf false |
| Spell Effect: Silence | `spell-effects/spell-effect-silence.json` | `[{"gte":["{item\|level}",4]}]` | spell-effects: Spell Effect: Silence | all (default) | false | — | no: includesSelf false |
| Spell Effect: Tempest Cloak | `spell-effects/spell-effect-tempest-cloak.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |

## Effetti di oggetto che ospitano un'Aura (7)

| Fonte | File | Predicato Aura | Effetto | affects | includesSelf | Predicato effetto | Esito |
|---|---|---|---|---|---|---|---|
| Aura: Elysian Dew | `equipment-effects/aura-elysian-dew.json` | — | equipment-effects: Effect: Elysian Dew | allies | default (true) | — | no: effect not in the game data |
| Aura: Fuming Cloak | `equipment-effects/aura-fuming-cloak.json` | — | equipment-effects: Effect: Fuming Cloak | all | default (true) | — | no: effect not in the game data |
| Aura: Searing Blade (Greater) | `equipment-effects/aura-searing-blade-greater.json` | — | equipment-effects: Effect: Searing Blade (Greater) | allies | default (true) | — | no: effect not in the game data |
| Aura: Shining Symbol | `equipment-effects/aura-shining-symbol.json` | — | equipment-effects: Effect: Shining Symbol | all | default (true) | — | no: effect not in the game data |
| Aura: Shining Symbol | `equipment-effects/aura-shining-symbol.json` | — | equipment-effects: Effect: Shining Symbol Weakness | enemies | default (false) | — | no: affects enemies |
| Effect: Desolation Locket - Weapon | `equipment-effects/effect-desolation-locket-weapon.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |
| Effect: Luminous Lure | `equipment-effects/effect-luminous-lure.json` | — | — | all (default) | default (true) | — | nessun effetto (solo visuale / testo) |

## Effetti applicati (riepilogo)

| Fonte | Effetto | Regole dell'effetto | Spunta |
|---|---|---|---|
| Air Gate | Effect: Aura Junction (Air) | FlatModifier | dal predicato dell'aura |
| Water Gate | Effect: Aura Junction (Water) | Resistance | dal predicato dell'aura |
| Aura of Confidence | Effect: Aura of Confidence | FlatModifier | `self:effect:aura-of-confidence` |
| Marshal Dedication | Effect: Marshal's Aura | FlatModifier | `self:effect:marshals-aura` |
| Overwatch Dedication | Effect: Overwatch Field | FlatModifier | `self:effect:overwatch-field` |
| Wide Overwatch | Effect: Overwatch Field | FlatModifier | `self:effect:overwatch-field` (stessa aura e stesso effetto di Overwatch Dedication: una sola riga, deduplicata per slug dell'aura + uuid) |
| Aura of Determination | Effect: Aura of Determination | FlatModifier | `self:effect:champions-aura` |
| Aura of Life | Effect: Aura of Life | FlatModifier, Resistance | `self:effect:champions-aura` |
| Aura of Righteousness | Effect: Aura of Righteousness | Resistance | `self:effect:champions-aura` |
| Eternal Blessing | Spell Effect: Bless | FlatModifier | `self:effect:eternal-blessing` |
| Demon's Knot | Aura: Demon's Knot | FlatModifier | `self:effect:demons-knot` |
| Forge Warden | Effect: Forge Warden | Resistance | dal predicato dell'aura |
| Shadowpiercer | Effect: Shadowpiercer | FlatModifier | `self:effect:shadowpiercer` |
