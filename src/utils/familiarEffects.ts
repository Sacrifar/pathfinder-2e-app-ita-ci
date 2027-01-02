/**
 * Effetti delle abilità del famiglio sulla sua scheda (Player Core pp. 212-213; regole Foundry del pacchetto `familiar-abilities`).
 * Si calcolano a ogni lettura da abilità scelte, abilità fisse e scelte salvate: niente di calcolato finisce nel salvataggio.
 * Le abilità senza un numero sulla scheda del famiglio (azioni, frequenze, tratti) restano testo.
 */
import type { Character, FamiliarData } from '../types/character';
import { getFixedFamiliarAbilities } from './runesmithFamiliar';
import { DIVINE_EMISSARY_ABILITIES, divineEmissaryOptions } from './familiarAbilitySlots';
import { getSpellSources } from './spellSources';
import { getAbilityModifier } from './abilityModifier';
import { proficiencyLevel } from './proficiencyBonus';

export type FamiliarSpeed = 'land' | 'fly' | 'swim' | 'climb' | 'burrow';

export interface FamiliarSense {
    id: 'darkvision' | 'echolocation' | 'scent' | 'tremorsense' | 'wavesense' | 'lifesense';
    acuity?: 'precise' | 'imprecise';
    range?: number;  // feet
}

export interface FamiliarResistance {
    type: string;
    value: number;
    qualifier?: 'except-adamantine' | 'metal-weapons';
}

export interface FamiliarEffects {
    speeds: Partial<Record<FamiliarSpeed, number>>;
    senses: FamiliarSense[];
    skills: Array<{ skill: string; modifier: number }>;
    resistances: FamiliarResistance[];
    immunities: string[];
    damageAvoidance?: string;
    hpBonus: number;
}

export const FAMILIAR_BASE_SPEED = 25;
const FAST_SPEED = 40;

/** Abilità con una scelta (ChoiceSet Foundry): valori possibili e quanti se ne scelgono. `many`: ogni valore oltre il primo occupa una scelta del giorno */
export interface FamiliarChoice {
    kind: 'skill' | 'damage' | 'speed' | 'element' | 'save';
    options: readonly string[];
    max: number;
    many?: boolean;
}

export const FAMILIAR_CHOICES: Readonly<Record<string, FamiliarChoice>> = {
    'fam-skilled': {
        kind: 'skill', max: 14, many: true,
        options: ['arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'survival', 'thievery'],
    },
    'fam-resistance': { kind: 'damage', max: 2, options: ['acid', 'cold', 'electricity', 'fire', 'poison', 'sonic'] },
    'fam-fast-movement': { kind: 'speed', max: 1, options: ['land', 'fly', 'swim', 'climb'] },
    'fam-elemental': { kind: 'element', max: 1, options: ['air', 'earth', 'fire', 'metal', 'water', 'wood'] },
    'fam-damage-avoidance': { kind: 'save', max: 1, options: ['fortitude', 'reflex', 'will'] },
};

/** I valori scelti per un'abilità, solo quelli validi e non più di quanti se ne possono scegliere */
export function familiarChoiceValues(choices: Record<string, string[]> | undefined, abilityId: string): string[] {
    const choice = FAMILIAR_CHOICES[abilityId];
    if (!choice) return [];
    return [...new Set(choices?.[abilityId] ?? [])].filter(v => choice.options.includes(v)).slice(0, choice.max);
}

const SENSES: ReadonlyArray<[abilityId: string, sense: FamiliarSense]> = [
    ['fam-darkvision', { id: 'darkvision' }],
    ['fam-echolocation', { id: 'echolocation', acuity: 'precise', range: 20 }],
    ['fam-scent', { id: 'scent', acuity: 'imprecise', range: 30 }],
    ['fam-tremorsense', { id: 'tremorsense', acuity: 'imprecise', range: 30 }],
    ['fam-wavesense', { id: 'wavesense', acuity: 'imprecise', range: 30 }],
    ['fam-soul-sight', { id: 'lifesense', range: 30 }],
];

const SPEEDS: ReadonlyArray<[abilityId: string, speed: FamiliarSpeed, feet: number]> = [
    ['fam-flier', 'fly', 25],
    ['fam-climber', 'climb', 25],
    ['fam-burrower', 'burrow', 5],
    ['fam-amphibious', 'swim', 25],
];

/** Abilità che il famiglio ha adesso: quelle scelte più quelle che ha sempre */
export function activeFamiliarAbilityIds(data: Pick<FamiliarData, 'selectedAbilities'>, master: Character): Set<string> {
    const selected = data.selectedAbilities ?? [];
    const divine = divineEmissaryOptions(master);
    const first = selected.find(id => divine.includes(id));
    return new Set([...selected.filter(id => !DIVINE_EMISSARY_ABILITIES.includes(id) || id === first), ...getFixedFamiliarAbilities(master).map(a => a.id)]);
}

/** Modificatore della caratteristica degli incantesimi del padrone (prima fonte non innata); senza incantesimi Carisma, come in Foundry */
function masterSpellModifier(master: Character): number {
    const ability = getSpellSources(master).find(s => s.kind !== 'innate')?.keyAbility ?? 'cha';
    return getAbilityModifier(master.abilityScores?.[ability] ?? 10);
}

/** The level a familiar adds to its skill checks: none with the «proficiency without level» variant (GM Core) */
export function familiarSkillLevel(master: Character): number {
    return proficiencyLevel(master.level || 1, master.variantRules?.proficiencyWithoutLevel);
}

export function computeFamiliarEffects(data: Pick<FamiliarData, 'selectedAbilities' | 'abilityChoices'>, master: Character): FamiliarEffects {
    const has = activeFamiliarAbilityIds(data, master);
    const level = master.level || 1;
    const half = Math.floor(level / 2);

    const speeds: FamiliarEffects['speeds'] = { land: FAMILIAR_BASE_SPEED };
    for (const [id, speed, feet] of SPEEDS) if (has.has(id)) speeds[speed] = feet;
    if (has.has('fam-fast-movement')) {
        const [chosen] = familiarChoiceValues(data.abilityChoices, 'fam-fast-movement') as FamiliarSpeed[];
        // «Increase one of the familiar's Speeds from 25 to 40 feet»: solo una Velocità che ha già
        if (chosen && speeds[chosen] !== undefined) speeds[chosen] = FAST_SPEED;
    }
    if (has.has('fam-amphibious')) {
        // «land Speed and swim Speed, each equal to its highest land Speed or swim Speed»
        speeds.land = speeds.swim = Math.max(speeds.land ?? 0, speeds.swim ?? 0);
    }

    const senses = SENSES.filter(([id]) => has.has(id)).map(([, sense]) => ({ ...sense }));

    // Come Percezione e Furtività, senza il livello con la variante «competenza senza livello» (GM Core)
    const skills = has.has('fam-skilled')
        ? familiarChoiceValues(data.abilityChoices, 'fam-skilled').map(skill => ({ skill, modifier: familiarSkillLevel(master) + masterSpellModifier(master) }))
        : [];

    const resistances: FamiliarResistance[] = [];
    if (has.has('fam-resistance')) {
        const value = has.has('fam-major-resistance') ? level
            : has.has('fam-greater-resistance') ? 3 + half
                : Math.max(1, half);
        resistances.push(...familiarChoiceValues(data.abilityChoices, 'fam-resistance').map(type => ({ type, value })));
    }
    if (half > 0) {
        if (has.has('fam-elemental-familiar-earth')) resistances.push({ type: 'physical', value: half, qualifier: 'except-adamantine' });
        if (has.has('fam-elemental-familiar-metal')) resistances.push({ type: 'physical', value: half, qualifier: 'metal-weapons' });
        // «resistance to evil and void damage»: sono due tipi di danno
        if (has.has('fam-radiant')) resistances.push({ type: 'evil', value: half }, { type: 'void', value: half });
    }

    const immunities: string[] = [];
    if (has.has('fam-elemental')) immunities.push('bleed', 'paralyzed', 'poison', 'sleep', ...familiarChoiceValues(data.abilityChoices, 'fam-elemental'));

    const [damageAvoidance] = has.has('fam-damage-avoidance') ? familiarChoiceValues(data.abilityChoices, 'fam-damage-avoidance') : [];

    return {
        speeds,
        senses,
        skills,
        resistances,
        immunities,
        ...(damageAvoidance ? { damageAvoidance } : {}),
        // Robusto vale una volta sola anche se il famiglio lo ha sempre e lo si trova pure fra le scelte
        hpBonus: has.has('fam-tough') ? 2 * level : 0,
    };
}
