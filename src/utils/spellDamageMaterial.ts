/**
 * Golden Dragon's Bounty (Familiar Sage spellshape): "that damage is your choice of cold iron, silver, or steel for the
 * purposes of weaknesses, resistances, vulnerabilities"; the rules read it as `RollOption damage:material` with the
 * suboptions cold-iron / silver / adamantine (from level 14). The pick is a choice of the moment made in the situational
 * panel (`kind: 'option'`); no pick = the spellshape is not used. The material only matters for physical damage.
 */
import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { rollOptionPickValues } from './featDailyPicks';
import { camelFlag } from './itemRuleChoices';

/** The RollOption of the feats that choose the material of a spell's damage. */
export const SPELL_DAMAGE_MATERIAL_OPTION = 'damage:material';

const PHYSICAL_DAMAGE = /\b(bludgeoning|piercing|slashing)\b/i;

/** Does the damage formula (`2d6 piercing`) contain bludgeoning, piercing or slashing damage? */
export function spellDamageIsPhysical(damage: string | undefined): boolean {
    return !!damage && PHYSICAL_DAMAGE.test(damage);
}

/**
 * The character without the metal pick: the spellshape works on "the next action you use" (one spell), so the pick is
 * spent by the first damage roll of the spell that used it. The pick of a feat above the character level is left as it is.
 */
export function clearSpellDamageMaterial(character: Character): Character {
    let changed = false;
    // feats-grezzo: azzera la scelta spesa sulla lista completa (anche sulle copie inattive: riscrive la lista)
    const feats = (character.feats || []).map(cf => {
        if (cf.level > character.level || !cf.choiceMap) return cf;
        const feat = getFeatById(cf.featId);
        if (!feat || !Array.isArray(feat.rules)) return cf;
        const hasOption = (feat.rules as Array<Record<string, unknown>>).some(r => r?.key === 'RollOption' && r.option === SPELL_DAMAGE_MATERIAL_OPTION && Array.isArray(r.suboptions));
        const flag = camelFlag(SPELL_DAMAGE_MATERIAL_OPTION);
        if (!hasOption || !(flag in cf.choiceMap)) return cf;
        changed = true;
        const choiceMap = { ...cf.choiceMap };
        delete choiceMap[flag];
        return { ...cf, choiceMap };
    });
    return changed ? { ...character, feats } : character;
}

/** The material the player picked for the next spell's physical damage (undefined: none, or the damage is not physical). */
export function getSpellDamageMaterial(character: Character, damage: string | undefined): string | undefined {
    if (!spellDamageIsPhysical(damage)) return undefined;
    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;
        const feat = getFeatById(cf.featId);
        if (!feat || !Array.isArray(feat.rules)) continue;
        const material = rollOptionPickValues(feat.rules, cf.choiceMap, character.level)[SPELL_DAMAGE_MATERIAL_OPTION];
        if (material) return material;
    }
    return undefined;
}
