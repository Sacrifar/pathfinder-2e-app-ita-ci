import type { Character } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getFeatById } from '../data/pf2e-loader';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Elemental Wrath (Elfo 1, Lost Omens Character Guide): «select acid, cold, electricity, or fire. You can … cast the Acid Splash cantrip as an innate primal spell at will, except the spell has only
 * verbal components and deals the type of damage you chose instead of acid damage; the spell gains the trait appropriate to its damage instead of the acid trait» (lotto R3b).
 * The pick is the ChoiceSet `element` of the feat; the innate row of Acid Splash that comes from this feat shows and rolls the chosen type (the other rows of Acid Splash, from a class, are untouched).
 */
const ELEMENTS = ['acid', 'cold', 'electricity', 'fire'] as const;
export type WrathElement = typeof ELEMENTS[number];

/** The element chosen with Elemental Wrath, or undefined (feat not owned or no pick made) */
export function getElementalWrathElement(character: Pick<Character, 'feats' | 'level' | 'variantRules'>): WrathElement | undefined {
    for (const owned of getEffectiveFeats(character)) {
        if ((owned.level ?? 1) > (character.level || 1)) continue;
        const feat = getFeatById(owned.featId);
        if (!feat || feat.name !== 'Elemental Wrath') continue;
        const value = getFeatChoiceValue(owned, feat, 'element');
        return ELEMENTS.find(e => e === String(value ?? '').toLowerCase());
    }
    return undefined;
}

/**
 * The innate row of a feat that casts a spell with another damage type and other traits (lotto R4b, generalizes Elemental Wrath):
 * every `from` damage type of the copy (damage text, heightening levels, conditional persistent damage) becomes `to`, the trait `from` is replaced by `traits`.
 * The original spell is never touched (deep copy of what changes); the other rows of the same spell (from a class) are untouched because the caller passes only the feat's row.
 */
export function retypeInnateSpell(spell: LoadedSpell, from: string, to: string, traits: readonly string[] = [to]): LoadedSpell {
    // The damage of the row comes from the heightening of the cantrip (getHeightenedSpellData: `fixed` levels 3/5/7/9 with `type`), not only from `damage`
    const heightening = spell.heightening
        ? {
            ...spell.heightening,
            ...(spell.heightening.levels ? {
                levels: Object.fromEntries(Object.entries(spell.heightening.levels).map(([lvl, data]) => [lvl, {
                    ...data,
                    ...(data.damage ? { damage: Object.fromEntries(Object.entries(data.damage).map(([k, d]) => [k, d.type === from ? { ...d, type: to } : d])) } : {}),
                }])),
            } : {}),
        }
        : spell.heightening;
    const fromRe = new RegExp(`\\b${from}\\b`, 'gi');
    const retraited = spell.traits.flatMap(t => (t === from ? traits : [t]));
    return {
        ...spell,
        damage: spell.damage ? spell.damage.replace(fromRe, to) : spell.damage,
        traits: retraited.filter((t, i) => retraited.indexOf(t) === i),
        ...(heightening ? { heightening } : {}),
        ...(spell.conditionalPersistent ? { conditionalPersistent: spell.conditionalPersistent.map(p => (p.type === from ? { ...p, type: to } : p)) } : {}),
    };
}

/** Acid Splash as the innate row of Elemental Wrath casts it: the damage and the trait of the chosen element instead of acid (the row's source says it is that feat's) */
export function withElementalWrath(character: Pick<Character, 'feats' | 'level' | 'variantRules'>, spell: LoadedSpell, rowSource: string): LoadedSpell {
    if (rowSource !== 'Elemental Wrath' || spell.name !== 'Acid Splash') return spell;
    const element = getElementalWrathElement(character);
    if (!element || element === 'acid') return spell;
    return retypeInnateSpell(spell, 'acid', element);
}

/**
 * Dokkaebi Fire (Goblin 1): «while it emits light, it deals mental damage instead of fire damage … and it has the illusion and mental traits instead of the fire trait».
 * Ignition from this feat's innate row (not the one from a class or a heritage) deals mental damage, also the persistent damage of the critical hit.
 */
export function withDokkaebiFire(spell: LoadedSpell, rowSource: string): LoadedSpell {
    if (rowSource !== 'Dokkaebi Fire' || spell.name !== 'Ignition') return spell;
    return retypeInnateSpell(spell, 'fire', 'mental', ['illusion', 'mental']);
}

/** Energy of each Dragon Spit cantrip. A saved pick the data no longer has (Produce Flame) is not valid and gives none. */
const DRAGON_SPIT_ENERGY: Readonly<Record<string, string>> = {
    'acid-splash': 'acid', 'electric-arc': 'electricity', 'ignition': 'fire', 'ray-of-frost': 'cold',
};

/**
 * Dragon Prince (Human 9, Lost Omens Character Guide): «you can use only the dragon breath that is associated with your heritage and that matches the energy type of your
 * Dragon Spit feat». The innate Dragon Breath of this feat deals that energy (the data leaves it untyped); its shape is the 30-foot cone, the only one the spell has.
 */
export function withDragonPrince(character: Pick<Character, 'feats' | 'level' | 'variantRules'>, spell: LoadedSpell, rowSource: string): LoadedSpell {
    if (rowSource !== 'Dragon Prince' || spell.name !== 'Dragon Breath') return spell;
    for (const owned of getEffectiveFeats(character)) {
        if ((owned.level ?? 1) > (character.level || 1)) continue;
        const feat = getFeatById(owned.featId);
        if (!feat || feat.name !== 'Dragon Spit') continue;
        const energy = DRAGON_SPIT_ENERGY[String(getFeatChoiceValue(owned, feat, 'cantrip') ?? '')];
        return energy ? retypeInnateSpell(spell, 'untyped', energy, []) : spell;
    }
    return spell;
}

/** Every alteration of the spell by the feat that grants the innate row (lotto R4b) */
export function withInnateFeatAlteration(character: Pick<Character, 'feats' | 'level' | 'variantRules'>, spell: LoadedSpell, rowSource: string): LoadedSpell {
    return withDragonPrince(character, withDokkaebiFire(withElementalWrath(character, spell, rowSource), rowSource), rowSource);
}
