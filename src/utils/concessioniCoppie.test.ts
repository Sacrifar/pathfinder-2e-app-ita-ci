/*
 * «Already trained», every two curated grants that name the same skill: at one level in both list orders, and at two levels.
 * The sheet and the level plan must agree: a saved pick with its box counts, a saved pick without a box changes nothing.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getFeatSkillGrantByName, getFeatSkillGrantNames } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { getFeatPlanChoices } from './featPlanChoices';

const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const feats = getFeats();
/** The skills a grant names: two grants that share one can find it «already trained» through each other */
const named = (name: string) => new Set((getFeatSkillGrantByName(name)?.steps ?? []).flatMap(s =>
    [s.skill, ...(s.whenAll?.skills ?? []), ...(s.whenAny?.skills ?? []), ...(s.pick?.options ?? [])]
        .filter((v): v is string => !!v && !v.startsWith('@')).map(v => v.toLowerCase())));
const grants = getFeatSkillGrantNames().flatMap(key => {
    const feat = feats.find(f => f.name.toLowerCase() === key);
    return feat ? [{ feat, skills: named(key), asks: (getFeatSkillGrantByName(key)?.steps ?? []).some(s => s.already || s.extra || s.pick?.ifAllTrained) }] : [];
});
/** Pairs that share a skill, where at least one has a pick that depends on what the character already has */
const pairs = grants.flatMap((a, i) => grants.slice(i + 1)
    .filter(b => (a.asks || b.asks) && [...a.skills].some(s => b.skills.has(s)))
    .map(b => [a.feat, b.feat] as const));

const LORES = ['Fishing Lore', 'Mining Lore', 'Sailing Lore', 'Farming Lore'];
const rank = (c: Character, name: string) => c.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency ?? 'untrained';
const ranks = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => `${s.name} ${s.proficiency}`).sort();

const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, variantRules: { freeArchetype: true } } as Character);

/** The two feats on the sheet, their boxes filled from the plan one at a time, with values the character does not have */
function filled(entries: CharacterFeat[]): Character {
    let c = recalculateCharacter({ ...base, feats: [...base.feats, ...entries] });
    const first = base.feats.length; // the feats a grant gives are appended after them
    for (let step = 0; step < 8; step++) {
        const boxes = getFeatPlanChoices(c, labels).filter(b => entries.some((_, n) => b.parentId === `feat-${first + n}`));
        const box = boxes.find(b => !b.value && !b.optional);
        if (!box) break;
        const used = new Set(boxes.map(b => b.value));
        const value = box.options.find(o => !used.has(o.value) && rank(c, o.value) === 'untrained')?.value
            ?? box.options.find(o => !used.has(o.value))?.value ?? LORES.find(l => !used.has(l) && rank(c, l) === 'untrained');
        if (!value) break;
        c = recalculateCharacter(box.select(c, value));
        if (box.id.includes('grantPick_')) filledPicks++;
    }
    return c;
}
let filledPicks = 0;

/** Saved picks found without a box */
let dormant = 0;

/** The sheet with both, then with only one of them: the picks the other one had opened stay saved, without a box */
function problems(entries: CharacterFeat[]): string[] {
    const both = filled(entries);
    const alone = (kept: number) => recalculateCharacter({ ...both, feats: both.feats.filter((_, i) => i !== base.feats.length + 1 - kept) });
    return [...check(both, 2), ...check(alone(0), 1), ...check(alone(1), 1)];
}

function check(c: Character, count: number): string[] {
    const found: string[] = [];
    const slots = getFeatPlanChoices(c, labels);
    c.feats.forEach((entry, i) => {
        if (i < base.feats.length || i >= base.feats.length + count) return;
        const name = feats.find(f => f.rawId === entry.featId || f.id === entry.featId)!.name;
        const sheet = recalculateSkills(c);
        const mine = slots.filter(b => b.parentId === `feat-${i}`);
        for (const box of mine.filter(b => b.id.includes('grantPick_') && b.value)) {
            if (rank(sheet, box.value) === 'untrained') found.push(`${name}: box «${box.value}» does not count`);
        }
        (entry.choices ?? []).forEach((value, k) => {
            if (!value || mine.some(b => b.choiceIndex === k || b.value === value)) return;
            dormant++;
            const without = recalculateCharacter({ ...c, feats: c.feats.map((f, j) => (j === i ? { ...f, choices: f.choices!.map((v, n) => (n === k ? '' : v)) } : f)) });
            if (ranks(without).join() !== ranks(c).join()) found.push(`${name}: «${value}» has no box but counts`);
        });
    });
    return found;
}

const entry = (feat: { rawId?: string; id: string }, level: number, slotType: 'class' | 'archetype') =>
    ({ featId: feat.rawId || feat.id, level, source: slotType === 'class' ? 'class' : 'bonus', slotType }) as CharacterFeat;

describe('concessioni che nominano la stessa abilità, a due a due', () => {
    it('ci sono coppie da controllare', () => expect(pairs.length).toBeGreaterThan(50));

    it('piano e scheda concordano sulle sostitutive', () => {
        const found: string[] = [];
        for (const [a, b] of pairs) {
            const cases = [
                [entry(a, 4, 'class'), entry(b, 4, 'archetype')], [entry(b, 4, 'class'), entry(a, 4, 'archetype')],
                [entry(a, 4, 'class'), entry(b, 6, 'archetype')], [entry(b, 4, 'class'), entry(a, 6, 'archetype')],
            ];
            cases.forEach((entries, n) => found.push(...problems(entries).map(p => `${a.name} + ${b.name} [${n}] ${p}`)));
        }
        expect(found).toEqual([]);
        // Not an empty check: boxes are filled, and removing a feat leaves picks without one
        expect(filledPicks).toBeGreaterThan(300);
        expect(dormant).toBeGreaterThan(100);
    }, 600000);
});
