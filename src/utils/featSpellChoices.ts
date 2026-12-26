import { getFeatById, getSpellById, type LoadedFeat, type LoadedSpell } from '../data';
import type { CharacterFeat, InnateSpell } from '../types/character';
import { fitsCantripChoice, getFeatChoiceValue, isChoiceOpen, parseFeatChoices, type FeatChoice } from './featChoiceParsing';
import { getSpellBySlug } from './spellSlug';

export const choiceSpell = (value: string | undefined) => getSpellById(value) ?? getSpellBySlug(value);
export const sameSpellChoice = (a: string, b: string) => a === b || (choiceSpell(a)?.id ?? a) === (choiceSpell(b)?.id ?? b);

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

/** Only two traditions, at most two copies of each feat. Try both orders
 * independently for base and Greater, keeping the rule order on a tie. */
export function esotericChoices(feat: LoadedFeat, entry: CharacterFeat, ordered: CharacterFeat[], choices: FeatChoice[], level: number) {
    const traditions = choices.find(c => c.type === 'spell')?.filter?.traditions ?? [];
    const candidates = ordered.includes(entry) ? ordered : [...ordered, entry];
    const copies = candidates.flatMap(copy => {
        if (copy.level > level && copy !== entry) return [];
        const def = copy === entry ? feat : getFeatById(copy.featId);
        if (!def || !isEsotericCasting(def)) return [];
        const saved = getFeatChoiceValue(copy, def, 'tradition');
        const spells = parseFeatChoices(def).flatMap(c => {
            if (c.type !== 'spell' || !isChoiceOpen(c, level)) return [];
            const spell = choiceSpell(getFeatChoiceValue(copy, def, c.flag));
            return spell && fitsSpellChoice(c, spell) ? [{ flag: c.flag, spell }] : [];
        });
        return [{ copy, saved, spells, greater: def.id === 'greater-esoteric-spellcasting' }];
    });
    const base = copies.filter(c => !c.greater);
    const greater = copies.filter(c => c.greater);
    const occupied = [base, greater].map(group => group.filter(r => r.saved || r.spells.length));
    type Copy = typeof copies[number];
    const count = (row: Copy, tradition: string) => row.spells.filter(({ spell }) => spell.traditions.includes(tradition)).length;
    const eligible = (row: Copy, t: string, picks: Map<CharacterFeat, string>, editing?: CharacterFeat) => !row.greater ||
        base.some(b => b.copy.level <= row.copy.level && picks.get(b.copy) === t && (b.copy === editing || count(b, t) > 0));

    let best = new Map<CharacterFeat, string>();
    const menuAssignments: Map<CharacterFeat, string>[] = [];
    let high = -1;
    const orders = [traditions, [...traditions].reverse()];
    for (const basicOrder of orders) for (const greaterOrder of orders) {
        const picks = new Map<CharacterFeat, string>();
        const menu = new Map<CharacterFeat, string>();
        let score = 0;
        for (const [index, group] of occupied.entries()) {
            // Empty copies do not reserve a tradition. Explicit answers always
            // occupy their place, even if an older sibling has no saved tradition.
            const order = index === 0 ? basicOrder : greaterOrder;
            for (const [i, row] of group.entries()) {
                const t = order[i];
                if (!t || (row.saved && row.saved !== t)) continue;
                if (!row.saved && group.some(other => other.saved === t)) continue;
                // In the menu the replacement itself can qualify the base for Greater.
                if (eligible(row, t, picks, entry)) menu.set(row.copy, t);
                if (!eligible(row, t, picks)) continue;
                picks.set(row.copy, t);
                score += count(row, t);
            }
        }
        menuAssignments.push(menu);
        if (score > high || (score === high && picks.size > best.size)) {
            high = score;
            best = picks;
        }
    }

    const current = copies.find(c => c.copy === entry)!;
    const group = current.greater ? greater : base;
    const allowed = traditions.filter(t => eligible(current, t, best));
    // A later inferred pick can move when editing the first copy, unless it
    // won the only eligible tradition. Never grant that same tradition twice.
    const available = allowed.filter(t => !group.some(other => other !== current && best.get(other.copy) === t
        && (other.saved || !best.has(entry) || group.indexOf(other) < group.indexOf(current))));
    const selected = current.saved || best.get(entry) || (available.length === 1 ? available[0] : undefined);
    const filtered = selected ? available.filter(t => t === selected) : available;
    return {
        selected,
        needsBase: current.greater && !allowed.length,
        // The saved answer and the innate spell use the winning assignment. When
        // editing, allow any assignment that still honours the other valid picks.
        menuChoice(choice: FeatChoice): FeatChoice {
            if (choice.type !== 'spell' || current.saved || !best.has(entry)) return choice;
            const possible = traditions.filter(t => menuAssignments.some(picks => picks.get(entry) === t && copies.every(row => {
                const before = best.get(row.copy);
                const after = picks.get(row.copy);
                if (!before || before === after) return true;
                return !row.saved && row.spells.every(({ flag, spell }) =>
                    (row === current && flag === choice.flag) || !spell.traditions.includes(before)
                    || (!!after && spell.traditions.includes(after)));
            })));
            return { ...choice, filter: { ...choice.filter, traditions: possible } };
        },
        choices: choices.map(c => {
            if (c.flag === 'tradition') return { ...c, options: c.options?.filter(o => available.includes(o.value)) };
            if (c.type !== 'spell') return c;
            return { ...c, filter: { ...c.filter, traditions: filtered } };
        }),
    };
}
