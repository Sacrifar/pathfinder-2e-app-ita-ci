import { skills, type SkillDefinition } from '../data/skills';
import { getLoreNameIt, getSkillNameEn } from '../data/translations';
import type { EffectDef } from '../data/effectLibrary';
import type { Character } from '../types/character';
import { computeAbpSkillPotency, savedAbpLoreIds } from './characterChoices';
import { isEffectProficiencyBuff } from './recalcEffects';

/** Specific Lore rows used by both the sheet and ABP. The generic Lore is only a category. */
export function getSheetLoreSkills(character: Character): SkillDefinition[] {
    const lores = (character.skills || [])
        .filter(s => /\blore$/i.test(s.name) && !skills.some(d => d.name.toLowerCase() === s.name.toLowerCase()))
        .map(s => ({
            id: s.name.toLowerCase(),
            name: s.name,
            nameIt: getLoreNameIt(s.name) ?? s.name,
            ability: s.ability,
        }));
    // Cognitive Mutagen grants a row only while its card is on, never saved on the character.
    if ((character.buffs || []).some(b => isEffectProficiencyBuff(b) && b.selector === 'skill-mutagen-lore')) {
        const name = 'Mutagen Lore';
        lores.push({ id: name.toLowerCase(), name, nameIt: getLoreNameIt(name)!, ability: 'int' });
    }
    return lores;
}

// The single generic Lore in the source is a category. Offer one selector per
// sheet row instead, preserving accents and punctuation even in custom subjects.
export function withFollowExpertLores(def: EffectDef, character: Character, language: string): EffectDef {
    if (def.name !== 'Follow The Expert') return def;
    const lores = getSheetLoreSkills(character).map(s => ({
        value: 'skill-' + s.id, label: language === 'it' ? s.nameIt || s.name : s.name,
    }));
    return { ...def, choices: def.choices.map(c => c.flag !== 'followTheExpertSkill' ? c : {
        ...c, options: [...c.options.filter(o => o.value !== 'lore'), ...lores],
    }) };
}

/** Keep the usual offer, plus concrete Lores referenced by the saved progression, even at a later level. */
export function getAbpSkills(character: Character, lores?: SkillDefinition[]): SkillDefinition[] {
    const saved = savedAbpLoreIds(character.abpSkillChoices);
    const result = skills.filter(s => s.id !== 'lore');
    if (!saved.size) return result;
    for (const lore of lores ?? getSheetLoreSkills(character)) {
        if (saved.delete(lore.id)) result.push({ ...lore, name: getSkillNameEn(lore.name) });
    }
    return result;
}

export function getCharacterAbpSkillPotency(character: Character, lores?: SkillDefinition[]): Record<string, number> {
    if (!character.variantRules?.automaticBonusProgression || !character.abpSkillChoices) return {};
    return computeAbpSkillPotency(character.level || 1, character.abpSkillChoices, getAbpSkills(character, lores).map(s => s.id));
}
