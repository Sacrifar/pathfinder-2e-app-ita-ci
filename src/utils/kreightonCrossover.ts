import type { CharacterFeat } from '../types';
import { skills } from '../data/skills';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { loreWithSubject } from './oracleMystery';
import { getLoreLabel } from './knownLore';

export const CROSSOVER_SKILLS = ['arcana', 'crafting', 'lore', 'medicine', 'nature', 'occultism', 'religion', 'society'];
export const CROSSOVER_FLAGS = ['crossoverSkill1', 'crossoverSkill2'];

export function crossoverLore(raw: unknown): string {
    if (typeof raw !== 'string' || /^(?:sapienza|conoscenza)$/i.test(raw.trim())) return '';
    return loreWithSubject(normalizeLoreName(raw)) ?? '';
}

/** The same pair for the plan, the feat summary and the reaction. Imported values may be malformed. */
export function crossoverPicks(entry: CharacterFeat, language: string) {
    const lore = crossoverLore(entry.choiceMap?.crossoverLore);
    const picks = CROSSOVER_FLAGS.map(flag => {
        const id = entry.choiceMap?.[flag];
        const skill = id && CROSSOVER_SKILLS.includes(id) ? skills.find(s => s.id === id) : undefined;
        if (!skill) return { value: '', label: '' };
        const label = skill.id === 'lore' ? lore && getLoreLabel(lore, language) : language === 'it' ? skill.nameIt : skill.name;
        return { value: skill.id, label };
    });
    return { picks, lore };
}
