/**
 * Che cosa fa all'arma un elenco di modifiche dell'Inventore. Sotto `inventorWeapon` (che passa le modifiche attive) e sotto
 * `inventorModificationSlots` (che per decidere quali sono attive guarda i tratti dati da quelle più in basso).
 */
import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';

export const DICE_FACES = [4, 6, 8, 10, 12];

export interface AlterationRule {
    key?: string;
    property?: string;
    mode?: string;
    value?: unknown;
    predicate?: unknown[];
}

/** Evaluates a (simple) ItemAlteration predicate against the weapon as altered so far and the manual toggles. */
function predicateHolds(predicate: unknown[] | undefined, traits: string[], bulk: number, toggles: Record<string, boolean>): boolean {
    if (!predicate?.length) return true;
    return predicate.every(p => {
        if (typeof p !== 'string') return false;
        if (p.startsWith('item:trait:')) return traits.includes(p.slice('item:trait:'.length));
        if (p === 'item:bulk:light') return bulk > 0 && bulk < 1;
        return !!toggles[p];
    });
}

function stepDie(damage: string, steps: number): string {
    const m = damage.match(/^(\d+)d(\d+)$/);
    if (!m) return damage;
    const i = DICE_FACES.indexOf(Number(m[2]));
    if (i < 0) return damage;
    return `${m[1]}d${DICE_FACES[Math.min(DICE_FACES.length - 1, i + steps)]}`;
}

function addTrait(traits: string[], trait: unknown): void {
    if (typeof trait !== 'string' || !trait || trait.includes('{') || traits.includes(trait)) return;
    traits.push(trait);
}

/** Deadly Strike: deadly d8 when there is none; an existing deadly die is replaced by the chosen larger one. */
function deadlyUpgrade(traits: string[], chosen: string | undefined): void {
    if (!chosen) return;
    const idx = traits.findIndex(t => /^deadly-d\d+$/.test(t));
    if (idx >= 0) traits.splice(idx, 1);
    addTrait(traits, chosen);
}

/**
 * The trait one rule of a weapon modification adds (rules of other kinds, and traits that depend on the player's choice, add nothing).
 * Also the construct's Advanced Weaponry uses it, on an unarmed attack.
 */
export function addAlterationTrait(traits: string[], rule: AlterationRule, bulk: number, toggles: Record<string, boolean>): void {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'traits' || !predicateHolds(rule.predicate, traits, bulk, toggles)) return;
    // Complex Simplicity / Deadly Strike take their traits from the player's choices
    if (typeof rule.value === 'string' && rule.value.includes('{')) return;
    addTrait(traits, rule.value);
}

/** The traits a weapon modification adds to an attack that has `traits` (mutates and returns it) */
export function addModificationTraits(name: string, traits: string[], toggles: Record<string, boolean> = {}): string[] {
    for (const rule of (getClassFeatureByName(name)?.rules || []) as unknown as AlterationRule[]) addAlterationTrait(traits, rule, 0, toggles);
    return traits;
}

/** L'arma con le modifiche date */
export function alterWeapon(character: Character, weapon: LoadedWeapon, mods: string[]): LoadedWeapon {
    const choices = character.inventorWeaponChoices || {};
    const out: LoadedWeapon = { ...weapon, traits: [...weapon.traits], rarity: 'unique', innovation: true };
    if (mods.includes('Advanced Design') && out.category === 'advanced') out.category = 'martial';

    let dieSteps = 0;
    for (const name of mods) {
        const rules = (getClassFeatureByName(name)?.rules || []) as unknown as AlterationRule[];
        for (const rule of rules) {
            if (rule.key !== 'ItemAlteration') continue;
            if (rule.property === 'damage-dice-faces') { dieSteps += 1; continue; }
            if (rule.property === 'range-increment' && typeof rule.value === 'number' && out.range != null) {
                out.range += rule.value;
                continue;
            }
            addAlterationTrait(out.traits, rule, Number(weapon.bulk) || 0, choices.toggles || {});
        }
        if (name === 'Complex Simplicity') (choices.complexSimplicity || []).forEach(t => addTrait(out.traits, t));
        if (name === 'Deadly Strike') deadlyUpgrade(out.traits, choices.deadlyStrike);
    }
    out.damage = stepDie(out.damage, dieSteps);

    // Manifold Alloy: the weapon is cold iron and silver
    if (mods.includes('Manifold Alloy')) out.innovationMaterials = ['cold-iron', 'silver'];

    // Omnirange Stabilizers (ranged only): drop volley, otherwise +50 ft or the weapon's own range increment if larger
    if (mods.includes('Omnirange Stabilizers') && out.range != null && out.range > 0) {
        if (out.traits.some(t => t === 'volley' || t.startsWith('volley-'))) out.traits = out.traits.filter(t => t !== 'volley' && !t.startsWith('volley-'));
        else out.range += Math.max(50, weapon.range || 0);
    }

    // Dynamic Weighting: two-hand die follows the (possibly raised) damage die
    if (mods.includes('Dynamic Weighting')) {
        const faces = Number(out.damage.match(/d(\d+)/)?.[1]);
        const idx = DICE_FACES.indexOf(faces);
        const twoHand = idx >= 0 && idx < DICE_FACES.length - 1 ? `two-hand-d${DICE_FACES[idx + 1]}` : undefined;
        out.traits = out.traits.filter(t => !t.startsWith('two-hand-d'));
        if (twoHand) addTrait(out.traits, twoHand);
    }
    return out;
}
