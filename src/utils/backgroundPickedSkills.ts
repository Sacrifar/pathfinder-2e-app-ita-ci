/**
 * Skills (and Lore) a background or a heritage trains through the pick of one of its own ChoiceSets: an `ActiveEffectLike` on
 * `system.skills.<pick>.rank` (Mechanical Symbiosis: the entity's skill; Beast Seeker and others: the skill of a { feat, skill }
 * option; Waning Moon Sarangay), or on a named skill behind the pick's roll option (Brevic Noble: `brevic-lineage:garess`). The
 * ChoiceSets with the flag `skill` of a background keep their own picker (`backgroundSkillChoice`), whose value is not in
 * `backgroundChoices`, so their rule finds no pick here. Read by the recalculation and by the free skill slots.
 */
import type { Character } from '../types/character';
import { getBackgrounds, getHeritageById } from '../data/pf2e-loader';
import { storedChoiceSelections, isWeaponChoiceSet, type FoundryRuleElement } from './activeRules';
import { resolveSelectionRef } from './ruleValues';

const SKILL_FROM_PICK = /^system\.skills\.(\{item\|[^}]+\})\.rank$/;
const NAMED_SKILL = /^system\.skills\.([a-z]+)\.rank$/;

const backgroundOf = (id: string | undefined) => (id ? getBackgrounds().find(b => b.id === id) : undefined);

/** Skill ids (lower case) and ranks (1 = trained) of the picks made; nothing for a pick not made */
export function getBackgroundPickedSkills(character: Partial<Pick<Character, 'backgroundId' | 'backgroundChoices'>>): Array<{ skill: string; rank: number }> {
    const background = backgroundOf(character.backgroundId);
    if (!background?.rules) return [];
    const { selections, rollOptions } = storedChoiceSelections(background.rules, character.backgroundChoices, background.name);
    const picked = new Set(Object.entries(rollOptions).map(([option, value]) => `${option}:${value}`));
    const out: Array<{ skill: string; rank: number }> = [];
    for (const rule of background.rules as Array<Record<string, unknown>>) {
        if (rule.key !== 'ActiveEffectLike' || rule.mode !== 'upgrade' || typeof rule.path !== 'string' || typeof rule.value !== 'number') continue;
        let skill: unknown;
        if (rule.predicate === undefined) {
            const ref = SKILL_FROM_PICK.exec(rule.path)?.[1];
            skill = ref ? resolveSelectionRef(ref, selections) : undefined;
        } else if (Array.isArray(rule.predicate) && rule.predicate.length > 0 && rule.predicate.every(p => typeof p === 'string' && picked.has(p))) {
            skill = NAMED_SKILL.exec(rule.path)?.[1];
        }
        if (typeof skill === 'string') out.push({ skill: skill.toLowerCase(), rank: rule.value });
    }
    return out;
}

/**
 * Backgrounds whose Lore is decided by one of their choices: the data say it only in the text. Brevic Noble («You're trained in the
 * Crafting skill and the Architecture Lore skill», one pair per lineage) and Child Of Notoriety («For the former, you're trained in
 * the Diplomacy skill and the Genealogy Lore skill […] For the latter […] Intimidation […] Underworld Lore»). Key: the pick, or its
 * skill when the option is a { feat, skill } pair.
 */
const LORE_BY_PICK: Record<string, { flag: string; lores: Record<string, string> }> = {
    'Brevic Noble': {
        flag: 'lineage',
        lores: {
            garess: 'Architecture Lore', lebeda: 'Mercantile Lore', lodovka: 'Fishing Lore',
            medvyed: 'Hunting Lore', orlovsky: 'Brevoy Lore', surtova: 'Politics Lore',
        },
    },
    'Child Of Notoriety': { flag: 'childOfNotoriety', lores: { diplomacy: 'Genealogy Lore', intimidation: 'Underworld Lore' } },
};

/** Undefined for every other background; `lore` is missing while the choice that decides it is not made */
export function getBackgroundPickedLore(character: Partial<Pick<Character, 'backgroundId' | 'backgroundChoices'>>): { lore?: string } | undefined {
    const background = backgroundOf(character.backgroundId);
    const table = background ? LORE_BY_PICK[background.name] : undefined;
    if (!background || !table) return undefined;
    const pick = storedChoiceSelections(background.rules, character.backgroundChoices, background.name).selections[table.flag];
    const key = pick && typeof pick === 'object' ? (pick as { skill?: unknown }).skill : pick;
    return { lore: typeof key === 'string' ? table.lores[key] : undefined };
}

const planeLores = ['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood'].map(plane => `Plane of ${plane} Lore`);
const namedLoreList = (subjects: string) => subjects.split(' ').map(subject => `${subject} Lore`);

/**
 * Backgrounds whose text lets the player pick the Lore, which the data do not say. With `options` the list is closed («Daemon Lore,
 * Demon Lore, or Devil Lore»); without, the box is free text with `suggested` first («Legal Lore or the Lore skill for your home
 * settlement»). `fallback`: «You're also trained in the Labor Lore skill or a Lore skill associated with your school» — the named
 * Lore stays until another is written. `picks`: «You're trained in four of the following» (Concordance Researcher).
 */
export interface BackgroundLoreRule { options?: string[]; suggested?: string; fallback?: string; picks?: number }
const named = (lore: string): BackgroundLoreRule => ({ suggested: lore, fallback: lore });
const LORE_RULES: Record<string, BackgroundLoreRule> = {
    'Concordance Researcher': { options: planeLores, picks: 4 },
    'Elementally Infused': { options: planeLores },
    'Hammered by Fate': { options: namedLoreList('Daemon Demon Devil') },
    'Keys to Destiny': { options: namedLoreList('Art Engineering Farming Herbalism Labor Mercantile Scribing Theater Warfare') },
    'Savior of Air': { options: ['Elemental Lords Lore', ...planeLores] },
    'Night Watch': { suggested: 'Legal Lore' },
    'Sandswept Survivor': {},
    'Academic Scion': named('Academia Lore'),
    'Convocation Scout': named('Politics Lore'),
    'Ghostwriter': named('Scribing Lore'),
    'Party Scholar': named('Alcohol Lore'),
    'Respected Mentor': named('Academia Lore'),
    'School Medic': named('Academia Lore'),
    'Star Athlete': named('Games Lore'),
    'Waste Walker': named('Mana Wastes Lore'),
    'Working Student': named('Labor Lore'),
};

export function getBackgroundLoreRule(backgroundId: string | undefined): BackgroundLoreRule | undefined {
    const background = backgroundOf(backgroundId);
    return background ? LORE_RULES[background.name] : undefined;
}

type LorePickSource = Partial<Pick<Character, 'backgroundId' | 'backgroundChoices' | 'backgroundLoreChoice'>>;

/** Flag in `backgroundChoices` of the second and later picks; the first one is `backgroundLoreChoice` */
export const backgroundLoreFlag = (index: number) => `lore${index + 1}`;

/** The value saved for the pick, whatever it is */
export function getBackgroundLorePick(character: LorePickSource, index: number): string | undefined {
    return index === 0 ? character.backgroundLoreChoice : character.backgroundChoices?.[backgroundLoreFlag(index)];
}

/** The Lores these backgrounds train with the picks made; undefined for every other background */
export function getBackgroundRuleLores(character: LorePickSource): string[] | undefined {
    const rule = getBackgroundLoreRule(character.backgroundId);
    if (!rule) return undefined;
    return Array.from({ length: rule.picks ?? 1 }, (_, index) => {
        const saved = getBackgroundLorePick(character, index)?.trim();
        // A closed list trains only what it offers (a stale value stays stored and does nothing)
        const valid = rule.options ? rule.options.find(o => o.toLowerCase() === saved?.toLowerCase()) : saved;
        return valid || rule.fallback || '';
    }).filter(Boolean);
}

/**
 * Curtain Call: «each PC will select a persona trait», and eight backgrounds train one more Lore with a given one («If you have the
 * Underdog persona trait, you also become trained in the Scouting Lore skill»). The data only grant the campaign effect «Persona
 * Trait», which asks it: its box is open for the backgrounds with that GrantItem and the pick is stored in `backgroundChoices`.
 */
export const PERSONA_FLAG = 'persona';
export const PERSONA_TRAITS = ['Flirt', 'Guardian', 'Leader', 'Scholar', 'Scoundrel', 'Underdog', 'Warrior', 'Wildcard']
    .map(name => ({ value: `persona-${name.toLowerCase()}`, label: `PF2E.TraitPersona${name}` }));

const PERSONA_LORE: Record<string, { trait: string; lore: string }> = {
    'Always Chosen Last': { trait: 'persona-underdog', lore: 'Scouting Lore' },
    'Amateur Director': { trait: 'persona-leader', lore: 'Scribing Lore' },
    'Art Tutor': { trait: 'persona-scholar', lore: 'Academia Lore' },
    'Bully or Baiter?': { trait: 'persona-warrior', lore: 'Warfare Lore' },
    'Sideshow Scion': { trait: 'persona-wildcard', lore: 'Circus Lore' },
    'Supportive Sponsor': { trait: 'persona-guardian', lore: 'Library Lore' },
    'Town Troublemaker': { trait: 'persona-scoundrel', lore: 'Norgorber Lore' },
    'Wandering Libertine': { trait: 'persona-flirt', lore: 'Sailing Lore' },
};

export function backgroundAsksPersona(backgroundId: string | undefined): boolean {
    return !!(backgroundOf(backgroundId)?.rules as FoundryRuleElement[] | undefined)
        ?.some(r => r.key === 'GrantItem' && typeof r.uuid === 'string' && r.uuid.endsWith('.campaign-effects.Item.Persona Trait'));
}

/** The extra Lore of the persona trait picked, when it is the one the background names */
export function getBackgroundPersonaLore(character: Partial<Pick<Character, 'backgroundId' | 'backgroundChoices'>>): string | undefined {
    if (!backgroundAsksPersona(character.backgroundId)) return undefined;
    const row = PERSONA_LORE[backgroundOf(character.backgroundId)!.name];
    return row && character.backgroundChoices?.[PERSONA_FLAG] === row.trait ? row.lore : undefined;
}

/** The weapon ChoiceSet of the background (Student of Archery: «Choose a ranged weapon»), whose options the app lists itself */
export function getBackgroundWeaponChoice(backgroundId: string | undefined): FoundryRuleElement | undefined {
    return (backgroundOf(backgroundId)?.rules as FoundryRuleElement[] | undefined)?.find(isWeaponChoiceSet);
}

/** The base slug of the weapon picked there */
export function getBackgroundWeaponPick(character: Partial<Pick<Character, 'backgroundId' | 'backgroundChoices'>>): string | undefined {
    const rule = getBackgroundWeaponChoice(character.backgroundId);
    return rule ? character.backgroundChoices?.[String(rule.flag)] || undefined : undefined;
}

/**
 * The skill of a heritage whose own list offers it (Waning Moon Sarangay: «your choice of Acrobatics, Crafting, or Performance»),
 * stored with the other heritage picks. Otherwise the pick of the «any skill» box (Skilled Human, Ancient Ash).
 */
export function getHeritageSkillPick(character: Partial<Pick<Character, 'heritageId' | 'heritageChoices' | 'heritageSkillChoice'>>): string | undefined {
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const listed = (heritage?.rules as Array<{ key?: string; flag?: string; choices?: unknown }> | undefined)
        ?.some(r => r.key === 'ChoiceSet' && r.flag === 'skill' && Array.isArray(r.choices));
    if (!heritage || !listed) return character.heritageSkillChoice;
    const pick = storedChoiceSelections(heritage.rules, character.heritageChoices, heritage.name).selections.skill;
    return typeof pick === 'string' ? pick : undefined;
}
