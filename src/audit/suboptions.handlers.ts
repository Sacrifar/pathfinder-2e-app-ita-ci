// Sources whose multi-value RollOption has a dedicated UI that exposes ALL options (verified in code).
// Key: slug or Foundry _id. Value: where the UI lives. Everything else stays in the report as "da verificare".
export const SUBOPTION_HANDLERS: Record<string, string> = {
    // Weapon Infusion (all variants on Elemental Blast) - fixed in commit 1e5238ab; handled by the impulse panel/kineticistBlast.
    'weapon-infusion': 'src/components/desktop/ImpulsePanel.tsx + src/utils/kineticistBlast.ts (commit 1e5238ab)',
    // Item modes: GearPanel renders the select (getItemRuleChoices), activeRules.applyRollOptionRules turns the pick into `option:value`; tests in itemModes.test.ts
    'chimeras-claw': 'GearPanel select + weaponOwnRules (persistent poison of the dragon head); test itemModes.test.ts',
    'pharasmin-visor': 'GearPanel select + activeRules item picks (darkvision / see-invisibility senses); test itemModes.test.ts',
    'shawl-of-seasons:change-of-seasons': 'GearPanel select + activeRules item picks (spring +5 Speed, current-season toggle +1 Fortitude); test itemModes.test.ts',
    'cut-air-and-sea': 'GearPanel select + activeRules item picks (BaseSpeed swim 60 / fly 40); test itemModes.test.ts',
    'nosoi-charm': 'GearPanel select + activeRules item picks (performance or diplomacy +2 optional modifier); test itemModes.test.ts',
    'chimera-flail:head': 'WeaponOptionsModal / GearPanel select (getItemRuleChoices, head + dragon damage type) + weaponOwnRules (head-bound dice/flat ticks, dragon type resolved); test itemModes.test.ts',
    'nosoi-charm-greater': 'GearPanel select + activeRules item picks (performance or diplomacy +3 optional modifier); test itemModes.test.ts',
    'lit-mechanical-torch': 'GearPanel select (descriptive: TokenLight only, no numeric effect); no stat to apply',
    // Feat option picks (lotto D): SituationalEffectsPanel "Feat options" select (listFeatDailyPicks kind 'option'); tests in featOptionPicks.test.ts
    'web-walker': 'SituationalEffectsPanel option pick + AdjustModifier upgrade (+1 -> +2 webbing); test featOptionPicks.test.ts',
    'rearing-display': 'SituationalEffectsPanel option pick + AdjustModifier upgrade (+1 -> +2 critical hit); test featOptionPicks.test.ts',
    'do-you-know-who-i-am?': 'SituationalEffectsPanel option pick + AdjustModifier upgrade (+1 city -> +2 metropolis); test featOptionPicks.test.ts',
    'discerning-strike': 'SituationalEffectsPanel option pick; 1d6 precision dice tick, bleed 1 confirmable only with Thorough Reports; test featOptionPicks.test.ts',
    'lethal-finisher': 'SituationalEffectsPanel option pick (4 grades): 6 flat precision on critical success, 6d6 / 12d6 / 18d6 dice on success / failure / critical failure; test featOptionPicks.test.ts',
    'unsheathing-the-sword-light': 'no picker needed: the 10 options are the spell rank, taken from the Spellstrike spell selection (magusFeatEffects.ts, 2 x rank); verified by reading, no test',
    'death-from-above': 'SituationalEffectsPanel option pick; bludgeoning dice tick only on critical success; test featOptionPicks.test.ts',
};
