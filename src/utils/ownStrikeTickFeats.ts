/**
 * Feats (slug) whose whole action is the tick of the Strike (strikeOutcomeTicks.ts): Loose Cannon's bonus with its failure notes, Deadly Aim's
 * −2 to the attack and +4/+6/+8 to the damage of ONE ranged Strike. Their Foundry rules (the roll option, the modifiers, the notes) are neither
 * listed in the situational panel nor turned into an always-on buff: the same bonus would live in two places, or stay on for every Strike.
 */
export const FEATS_WITH_OWN_STRIKE_TICK: ReadonlySet<string> = new Set([
    'loose-cannon', 'deadly-aim', 'flesh-wound',
    // getWildNailsDamage is already offered on the second consecutive hit.
    'wild-witchs-armaments',
    // Alternative precision damage on the qualifying Strike (investigatorDeviseStratagem).
    'ongoing-strategy', 'palatine-strike',
]);
