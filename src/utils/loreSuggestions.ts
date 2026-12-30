/**
 * Suggestions for the free-text Lore choices (Scout background, ancestry/heritage Lore grants): the Lores that exist in
 * the game data plus the terrain Lores, minus the ones the character already has. Free text stays accepted: these are
 * only datalist suggestions. `value` is the normalized English name (what has always been stored), `label` the name
 * shown in the current language.
 */
import type { Character } from '../types';
import { TERRAIN_LORES } from '../data/terrainLores';
import { getLoreNameIt } from '../data/translations';
import { getExistingLores } from './existingLores';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { hasFixedRankLore } from './fixedRankLores';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';

/** Like Quah Bond, a free replacement stores either an ordinary skill, the pending
 * category "Lore", or the full Lore name in the very same position. */
export function addFreeSkillLore(slots: PlanChoice[], baseline: Character, labels: PlanChoiceLabels, saved: string,
    save: PlanChoice['select'], reserved: string[] = []) {
    const menu = slots[slots.length - 1];
    const category = menu.options.find(o => o.value === 'Lore');
    if (!category) return;
    category.label = labels.t('builder.freeLorePlaceholder');
    if (menu.value !== 'Lore') return;
    const known = ownedLoreKeys(baseline);
    for (const name of reserved) known.add(name.toLowerCase());
    const taken = (name: string) => known.has(name.toLowerCase()) || hasFixedRankLore(baseline, name);
    const subject = saved === 'Lore' ? '' : saved;
    const value = subject && !taken(subject) ? subject : '';
    slots.push({ ...menu, id: menu.id + '-subject', prompt: labels.t('featChoice.grantLore'), text: true, value,
        options: getLoreSuggestions(baseline, labels.language, value).filter(o => !known.has(o.value.toLowerCase())),
        select: (current, input) => {
            const name = normalizeLoreName(input);
            return name && taken(name) ? current : save(current, name || 'Lore');
        },
    });
}

export interface LoreSuggestion { value: string; label: string }

/** Plan and feats tab text of a hand-written Lore name: "warfare" -> "Warfare Lore" / "Sapienza (Guerra)" */
export function loreDisplayName(raw: string, language: string): string {
    const name = normalizeLoreName(raw);
    return (language === 'it' ? getLoreNameIt(name) : undefined) ?? name;
}

/**
 * What a box that trains a Lore shows for its saved pick: the pick itself, or nothing when a feat of the character fixes the rank of
 * that Lore (Gossip Lore, fixedRankLores). The pick gives nothing then: it stays saved, the box is to fill again and the note names it.
 */
export function savedLorePick(character: Character, saved: string | undefined, language: string, level = character.level): Pick<PlanChoice, 'value' | 'stalePick'> {
    if (!saved || !hasFixedRankLore(character, saved, level)) return { value: saved ?? '' };
    return { value: '', stalePick: { label: loreDisplayName(saved, language), reason: 'unavailable' } };
}

/** Normalized (lower-case) names of the Lore skills the character already has trained */
function ownedLoreKeys(character: Character): Set<string> {
    const owned = new Set<string>();
    for (const skill of character.skills) {
        if (skill.proficiency === 'untrained' || !/\blore\s*$/i.test(skill.name) || /^lore$/i.test(skill.name.trim())) continue;
        owned.add(normalizeLoreName(skill.name).toLowerCase());
    }
    return owned;
}

/**
 * @param current the value this slot already stores: it is not "owned by another slot", so it stays in the list
 */
export function getLoreSuggestions(character: Character, language: 'en' | 'it', current?: string): LoreSuggestion[] {
    const owned = ownedLoreKeys(character);
    const currentKey = current?.trim() ? normalizeLoreName(current).toLowerCase() : '';
    const byKey = new Map<string, LoreSuggestion>();
    const labels = new Set<string>();
    const add = (name: string, nameIt?: string) => {
        const key = name.toLowerCase();
        if (byKey.has(key) || (key !== currentKey && owned.has(key))) return;
        const label = language === 'it' ? nameIt ?? getLoreNameIt(name) ?? name : name;
        // Two Lores can share one Italian name (Cave / Cavern -> "Caverne"): the typed label must map to a single value
        if (labels.has(label.toLowerCase()) && key !== currentKey) return;
        labels.add(label.toLowerCase());
        byKey.set(key, { value: name, label });
    };
    getExistingLores().forEach(l => add(l.name, l.nameIt));
    TERRAIN_LORES.forEach(name => add(name));
    const collator = new Intl.Collator(language);
    return [...byKey.values()].sort((a, b) => collator.compare(a.label, b.label));
}

/** Plain text of the sentence that trains the Lore ("You're trained in the Survival skill and a Lore skill related to one terrain...") */
function loreSentence(description: string | undefined): string {
    const plain = (description ?? '').replace(/<[^>]+>/g, ' ').replace(/@\w+\[[^\]]*\](\{[^}]*\})?/g, ' ').replace(/\s+/g, ' ');
    return /trained in[^.]*\blore\b[^.]*\./i.exec(plain)?.[0] ?? '';
}

/**
 * True when the background's Lore must be one terrain (Scout: "a Lore skill related to one terrain you scouted in").
 * Not when the text allows something else too (Free Spirit: "a specific settlement or terrain"): that stays free text.
 */
export function backgroundLoreIsTerrain(description: string | undefined): boolean {
    const clause = loreSentence(description).replace(/^.*?\blore\b/i, '');
    return /\bterrain\b/i.test(clause) && !/\bor\s+(?:\w+\s+){0,2}terrain\b|\bterrain\s+or\b/i.test(clause);
}

/**
 * Closed list for a terrain Lore choice: the hand-written terrain Lores plus the ones the background text itself names
 * ("such as Forest Lore or Cavern Lore"), minus the Lores the character already has (the slot's own value stays).
 * A saved value that is a terrain ("Forest", "Forest Lore") matches its entry; anything else is up to the caller to keep.
 */
export function getTerrainLoreOptions(character: Character, language: 'en' | 'it', description: string | undefined, current?: string): LoreSuggestion[] {
    const owned = ownedLoreKeys(character);
    const currentKey = current?.trim() ? normalizeLoreName(current).toLowerCase() : '';
    const named = [...loreSentence(description).matchAll(/\b([A-Z][a-z]+) Lore\b/g)].map(m => normalizeLoreName(m[0]));
    const byKey = new Map<string, LoreSuggestion>();
    for (const name of [...TERRAIN_LORES, ...named]) {
        const key = name.toLowerCase();
        if (byKey.has(key) || (key !== currentKey && owned.has(key))) continue;
        let label = language === 'it' ? getLoreNameIt(name) ?? name : name;
        // Cave / Cavern share one Italian name: keep both entries apart so the list stays selectable
        if ([...byKey.values()].some(o => o.label.toLowerCase() === label.toLowerCase())) label = `${label} (${name})`;
        byKey.set(key, { value: name, label });
    }
    const collator = new Intl.Collator(language);
    return [...byKey.values()].sort((a, b) => collator.compare(a.label, b.label));
}
