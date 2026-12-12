/**
 * Lore skills that already exist in the game data ("Warfare Lore", "Sailing Lore", "Dwarven Lore"...), offered as
 * suggestions wherever the player names a Lore (Natural Skill). Built once from the loaders; names go through
 * normalizeLoreName like every other Lore, so a suggestion stores the same "Lore: <Name>" as a hand-written name.
 */
import { getBackgrounds, getFeats, getHeritages, getAncestries, getClasses, getGear } from '../data/pf2e-loader';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { UNDEAD_LORE_NAME } from '../data/featSkillGrants';

/** Feats / items whose name ends in "Lore" but which are not themselves a named Lore skill */
const NOT_A_LORE_SKILL = new Set([
    'additional lore', 'axiomatic lore', 'bardic lore', 'clan lore', 'deep lore', 'diverse lore', 'glean lore',
    'unmistakable lore', 'jotunborn lore', 'lore',
]);

/** Lores the data grants without a loader entry named after them */
const EXTRA_LORES = ['Esoteric Lore', UNDEAD_LORE_NAME];

export interface ExistingLore {
    /** Normalized English name, the one stored on the character */
    name: string;
    /** Italian name when the data has one (the ancestry Lore feats: "Conoscenza Nanica") */
    nameIt?: string;
}

let cache: ExistingLore[] | undefined;

export function resetExistingLoresCache(): void {
    cache = undefined;
}

/** Every distinct Lore name in the dataset, sorted by name */
export function getExistingLores(): ExistingLore[] {
    if (cache) return cache;
    const found = new Map<string, ExistingLore>();
    const add = (raw: unknown, nameIt?: string) => {
        if (typeof raw !== 'string' || !/\blore\s*$/i.test(raw.trim())) return;
        const name = normalizeLoreName(raw);
        const key = name.toLowerCase();
        if (!name || NOT_A_LORE_SKILL.has(key)) return;
        const existing = found.get(key);
        if (existing) { if (!existing.nameIt && nameIt) existing.nameIt = nameIt; return; }
        found.set(key, { name, ...(nameIt ? { nameIt } : {}) });
    };
    for (const bg of getBackgrounds()) {
        add(bg.trainedLore);
        bg.loreOptions?.forEach(l => add(l));
    }
    for (const feat of getFeats()) add(feat.name, feat.nameIt && feat.nameIt !== feat.name ? feat.nameIt : undefined);
    for (const entity of [...getHeritages(), ...getAncestries(), ...getClasses(), ...getGear()]) add(entity.name);
    for (const cls of getClasses()) add(cls.classLore);
    EXTRA_LORES.forEach(l => add(l));
    cache = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
    return cache;
}
