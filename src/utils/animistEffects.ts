import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getActivePrimaries, hasDualInvocation, invocationTier, isAnimist } from './animistApparitions';
import { hasChannelersStance, hasRelinquishControl } from './animistSimpleFeats';
import { getAutoHeightenRank } from './spellRanks';

export const BATTLE = 'self:effect:embodiment-of-battle';

export function canEmbodyBattle(c: Character) {
    return isAnimist(c) && getActivePrimaries(c).includes('witness-to-ancient-battles');
}

export function battleActive(c: Character) {
    return c.activeToggles?.includes(BATTLE) && canEmbodyBattle(c);
}

export function battleModifiers(c: Character) {
    const rank = getAutoHeightenRank(c.level);
    const bonus = rank >= 7 ? 3 : rank >= 4 ? 2 : 1;
    return [
        { selector: 'strike-attack', bonus }, { selector: 'damage', bonus },
        { selector: 'spell-attack', bonus: -2 }, { selector: 'spell-dc', bonus: -2 },
    ] as const;
}

export function synchronizedMedium(c: Character) {
    return c.activeToggles?.includes('self:effect:relinquish-control') && hasDualInvocation(c)
        && invocationTier(c) === 3 && hasRelinquishControl(c);
}

/** WoI p. 24. The caster confirms the stance on the applicable roll, including Sustain. */
export function channelerTicks(c: Character, spell: { traits?: string[]; healingOnly?: boolean }, rank: number,
    damage: string | undefined, status: number, apparitionOrFocus: boolean, healing: boolean): OptionalRollModifier[] {
    if (!hasChannelersStance(c)) return [];
    const name = "Channeler's Stance";
    const nameIt = "Posizione dell'Incanalatore";
    const ticks: OptionalRollModifier[] = [];
    const add = (selector: string, bonus: number) => {
        if (bonus > 0) ticks.push({ id: 'class:channelers-stance:' + selector, name, nameIt, source: name, sourceIt: nameIt,
            selectors: [selector], bonus, bonusType: 'status', conditions: [] });
    };
    if (apparitionOrFocus && !spell.healingOnly && /\b(acid|cold|electricity|fire|sonic|vitality|void|force)\b/i.test(damage ?? '')) {
        add('spell-damage', rank - Math.max(0, status));
    }
    if (healing && spell.traits?.some(t => t === 'void' || t === 'vitality')) {
        add(spell.healingOnly ? 'spell-damage' : 'spell-healing', rank);
    }
    return ticks;
}
