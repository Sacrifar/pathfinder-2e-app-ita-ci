import { getFeatById, getSpellById, type LoadedFeat, type LoadedSpell } from '../data';
import type { CharacterFeat, InnateSpell } from '../types/character';
import { fitsCantripChoice, getFeatChoiceValue, isChoiceOpen, parseFeatChoices, type FeatChoice } from './featChoiceParsing';
import { getSpellBySlug } from './spellSlug';

export const choiceSpell = (value: string | undefined) => getSpellById(value) ?? getSpellBySlug(value);

/** Menu and recalculation must agree even for a pick made by an older version. */
export function fitsSpellChoice(choice: FeatChoice, spell: LoadedSpell): boolean {
    const filter = choice.filter;
    if (!filter) return true;
    if (filter.slugs?.length) return filter.slugs.some(slug => choiceSpell(slug)?.id === spell.id);
    if (filter.level !== undefined) {
        if (spell.isRitual || spell.traits.includes('focus')) return false;
        if (spell.rank !== filter.level && !(spell.rank === 0 && filter.level === 1)) return false;
    }
    if (!fitsCantripChoice(choice, spell.traits)) return false;
    const traits = filter.traits?.filter(t => t !== 'cantrip' || !filter.allTraits?.includes('cantrip'));
    if (traits?.length && !traits.some(t => spell.traits.includes(t))) return false;
    return !filter.traditions || filter.traditions.some(t => spell.traditions.includes(t));
}

type Tradition = NonNullable<InnateSpell['tradition']>;
export function spellChoiceTradition(choice: FeatChoice, spell: LoadedSpell): Tradition | undefined {
    return choice.filter?.traditions?.find((t): t is Tradition =>
        ['arcane', 'divine', 'occult', 'primal'].includes(t) && spell.traditions.includes(t));
}

export const isEsotericCasting = (feat: LoadedFeat) =>
    feat.id === 'esoteric-spellcasting' || feat.id === 'greater-esoteric-spellcasting';

/** In slot order, each copy reserves one tradition. A legacy spell can settle
 * it by itself. If it belongs to both lists, show the first eligible tradition
 * in rule order and let the player change it in the plan. */
export function esotericChoices(feat: LoadedFeat, entry: CharacterFeat, ordered: CharacterFeat[], choices: FeatChoice[], level: number): {
    selected: string | undefined; choices: FeatChoice[];
} {
    const first = choices.find(c => c.type === 'spell');
    let available = first?.filter?.traditions ?? [];
    if (feat.id === 'greater-esoteric-spellcasting') {
        const base = getFeatById('esoteric-spellcasting')!;
        const eligible = ordered.flatMap(copy => {
            if (copy.level > entry.level || getFeatById(copy.featId) !== base) return [];
            const resolved = esotericChoices(base, copy, ordered, parseFeatChoices(base), level);
            const granted = resolved.choices.some(c => {
                if (c.type !== 'spell' || !isChoiceOpen(c, level)) return false;
                const spell = choiceSpell(getFeatChoiceValue(copy, base, c.flag));
                return !!spell && fitsSpellChoice(c, spell);
            });
            return granted && resolved.selected ? [resolved.selected] : [];
        });
        available = available.filter(t => eligible.includes(t));
    }
    const pick = (copy: CharacterFeat) => {
        const saved = getFeatChoiceValue(copy, feat, 'tradition');
        if (saved) return saved;
        for (const c of choices) {
            if (c.type !== 'spell' || !isChoiceOpen(c, level)) continue;
            const spell = choiceSpell(getFeatChoiceValue(copy, feat, c.flag));
            if (!spell || !fitsSpellChoice(c, spell)) continue;
            return available.find(t => spell.traditions.includes(t));
        }
    };
    for (const copy of ordered) {
        if (copy === entry) break;
        if (getFeatById(copy.featId)?.id !== feat.id) continue;
        const taken = pick(copy);
        if (taken) available = available.filter(t => t !== taken);
    }
    const saved = getFeatChoiceValue(entry, feat, 'tradition');
    const selected = pick(entry) || (available.length === 1 ? available[0] : undefined);
    return {
        selected,
        choices: choices.map(c => {
            if (c.flag === 'tradition') return { ...c, options: c.options?.filter(o => available.includes(o.value)) };
            if (c.type !== 'spell') return c;
            const traditions = selected && (saved || c !== first) ? available.filter(t => t === selected) : available;
            return { ...c, filter: { ...c.filter, traditions } };
        }),
    };
}
