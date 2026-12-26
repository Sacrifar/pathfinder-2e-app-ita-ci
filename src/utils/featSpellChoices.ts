import { getFeatById, getSpellById, type LoadedFeat, type LoadedSpell } from '../data';
import type { CharacterFeat, InnateSpell } from '../types/character';
import { fitsCantripChoice, getFeatChoiceValue, isChoiceOpen, parseFeatChoices, type FeatChoice } from './featChoiceParsing';
import { getSpellBySlug } from './spellSlug';

export const choiceSpell = (value: string | undefined) => getSpellById(value) ?? getSpellBySlug(value);
export const sameSpellChoice = (a: string, b: string) => a === b || (choiceSpell(a)?.id ?? a) === (choiceSpell(b)?.id ?? b);

type SpellChoice = FeatChoice & { sharedTraditions?: { lists: string[]; allowed: boolean } };

/** Menu and recalculation must agree even for a pick made by an older version. */
export function fitsSpellChoice(choice: SpellChoice, spell: LoadedSpell): boolean {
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
    const shared = choice.sharedTraditions;
    if (shared && shared.lists.every(t => spell.traditions.includes(t))) return shared.allowed;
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
            return spell && fitsSpellChoice(c, spell) ? [{ flag: c.flag, traditions: spell.traditions }] : [];
        });
        return [{ copy, saved, spells, greater: def.id === 'greater-esoteric-spellcasting' }];
    });
    type Copy = typeof copies[number];
    const count = (row: Copy, tradition: string) => row.spells.filter(s => s.traditions.includes(tradition)).length;
    const eligible = (row: Copy, t: string, picks: Map<CharacterFeat, string>, rows: Copy[]) => !row.greater ||
        rows.some(b => !b.greater && b.copy.level <= row.copy.level && picks.get(b.copy) === t && count(b, t) > 0);

    const orders = [traditions, [...traditions].reverse()];
    function assignment(rows: Copy[]) {
        const occupied = rows.filter(r => r.saved || r.spells.length);
        const groups = [occupied.filter(r => !r.greater), occupied.filter(r => r.greater)];
        let best = new Map<CharacterFeat, string>();
        let high = -1;
        for (const basicOrder of orders) for (const greaterOrder of orders) {
            const picks = new Map<CharacterFeat, string>();
            let score = 0;
            for (const [index, group] of groups.entries()) {
                const order = index === 0 ? basicOrder : greaterOrder;
                for (const [i, row] of group.entries()) {
                    const t = order[i];
                    if (!t || (row.saved && row.saved !== t)) continue;
                    if (!row.saved && group.some(other => other.saved === t)) continue;
                    if (!eligible(row, t, picks, rows)) continue;
                    picks.set(row.copy, t);
                    score += count(row, t);
                }
            }
            if (score > high || (score === high && picks.size > best.size)) {
                high = score;
                best = picks;
            }
        }
        return best;
    }

    const best = assignment(copies);
    const current = copies.find(c => c.copy === entry)!;
    const group = copies.filter(c => c.greater === current.greater);
    const allowed = traditions.filter(t => eligible(current, t, best, copies));
    // A later inferred pick can move when editing the first copy, unless it
    // won the only eligible tradition. Never grant that same tradition twice.
    const available = allowed.filter(t => !group.some(other => other !== current && best.get(other.copy) === t
        && (other.saved || !best.has(entry) || group.indexOf(other) < group.indexOf(current))));
    const selected = current.saved || best.get(entry) || (available.length === 1 ? available[0] : undefined);
    const filtered = selected ? available.filter(t => t === selected) : available;
    return {
        selected,
        needsBase: current.greater && !allowed.length,
        menuChoice(choice: FeatChoice): SpellChoice {
            if (choice.type !== 'spell') return choice;
            // Preview the actual replacement, including the first spell of an empty copy.
            // A shared spell can break a tie differently from either single-list spell.
            const others = current.spells.filter(s => s.flag !== choice.flag);
            const keepsPicks = (lists: string[]) => {
                const spells = [...others, { flag: choice.flag, traditions: lists }];
                const picks = assignment(copies.map(row => row === current ? { ...row, spells } : row));
                const selected = picks.get(entry);
                return !!selected && lists.includes(selected) && copies.every(row => {
                    const before = best.get(row.copy);
                    const after = picks.get(row.copy);
                    if (!before || before === after) return true;
                    return !row.saved && (row === current ? others : row.spells).every(s =>
                        !s.traditions.includes(before) || (!!after && s.traditions.includes(after)));
                });
            };
            const possible = traditions.filter(t => keepsPicks([t]));
            return {
                ...choice, filter: { ...choice.filter, traditions: possible },
                sharedTraditions: { lists: traditions, allowed: keepsPicks(traditions) },
            };
        },
        choices: choices.map(c => {
            if (c.flag === 'tradition') return { ...c, options: c.options?.filter(o => available.includes(o.value)) };
            if (c.type !== 'spell') return c;
            return { ...c, filter: { ...c.filter, traditions: filtered } };
        }),
    };
}
