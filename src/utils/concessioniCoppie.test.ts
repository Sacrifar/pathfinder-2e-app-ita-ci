/*
 * «Already trained», every two curated grants that name the same skill: at one level in both list orders, and at two levels.
 * The sheet and the level plan must agree: a saved pick with its box counts, a saved pick without a box changes nothing.
 */
import { describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getFeatSkillGrantByName, getFeatSkillGrantNames } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import * as recalc from './recalcAbilitiesSkills';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import { clearFeatSlotType } from './featSelection';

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

/** Where the entries are on the sheet now (the feats a grant gives are entries too) */
const indexesOf = (c: Character, entries: CharacterFeat[]) => entries
    .map(e => c.feats.findIndex(f => f.featId === e.featId && f.slotType === e.slotType)).filter(i => i >= 0);

/** The two feats on the sheet, their boxes filled from the plan one at a time, with values the character does not have */
function filled(entries: CharacterFeat[], from: Character = base): Character {
    let c = recalculateCharacter({ ...from, feats: [...from.feats, ...entries] });
    for (let step = 0; step < 8; step++) {
        const at = indexesOf(c, entries);
        const boxes = getFeatPlanChoices(c, labels).filter(b => at.some(i => b.parentId === `feat-${i}`));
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

/** The sheet with both, then with only one of them (removed as the app's «Clear» does it: a copy they both give passes to
 * the one that stays): the picks the other one had opened stay saved, without a box */
function problems(entries: CharacterFeat[]): string[] {
    const both = filled(entries);
    return [...check(both, entries), ...entries.flatMap((removed, n) => check(clearFeatSlotType(both, removed.slotType)!, [entries[1 - n]]))];
}

const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const raised = (from: string) => RANKS[Math.min(RANKS.indexOf(from) + 1, 3)];
const upgraded = (from: string) => (from === 'untrained' ? 'trained' : 'expert');
/** The rank the picks of the grants that promote must give, from the rank the skill has without the pick */
const trainedToExpert = (from: string) => (from === 'trained' ? 'expert' : 'a pick among the trained skills');
const PROMISED: Record<string, (without: string) => string> = {
    'Hellknight Preferment': trainedToExpert, 'Rose Warden Dedication': () => 'expert', 'Sixth Pillar Dedication': trainedToExpert,
    'Golden League Xun Dedication': () => 'expert', "Officer's Expertise": upgraded, "Officer's Mastery": raised,
};
/** Picks of those grants checked at their exact rank */
const promoted = new Set<string>();

function check(c: Character, entries: CharacterFeat[]): string[] {
    const found: string[] = [];
    const slots = getFeatPlanChoices(c, labels);
    const sheet = recalculateSkills(c);
    for (const i of indexesOf(c, entries)) {
        const entry = c.feats[i];
        const name = feats.find(f => f.rawId === entry.featId || f.id === entry.featId)!.name;
        const mine = slots.filter(b => b.parentId === `feat-${i}`);
        for (const box of mine.filter(b => b.id.includes('grantPick_') && b.value)) {
            // What the pick is for: emptying the box must lower that skill
            const without = rank(recalculateSkills(box.select(c, '')), box.value);
            const got = rank(sheet, box.value);
            if (RANKS.indexOf(got) <= RANKS.indexOf(without)) found.push(`${name}: box «${box.value}» does not count (${without} → ${got})`);
            if (PROMISED[name]) {
                promoted.add(name);
                if (got !== PROMISED[name](without)) found.push(`${name}: «${box.value}» is ${got}, not ${PROMISED[name](without)}`);
            }
        }
        (entry.choices ?? []).forEach((value, k) => {
            if (!value || mine.some(b => b.choiceIndex === k || b.value === value)) return;
            dormant++;
            const without = recalculateCharacter({ ...c, feats: c.feats.map((f, j) => (j === i ? { ...f, choices: f.choices!.map((v, n) => (n === k ? '' : v)) } : f)) });
            if (ranks(without).join() !== ranks(c).join()) found.push(`${name}: «${value}» has no box but counts`);
        });
    }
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

    /* The level plan shares the sheets without a feat: a feat with no curated grant (Skill Training) keeps in its build the
     * curated ones of its level, so it takes three feats to see a wrong one — Skill Training, a grant of its level that reads
     * that skill, and a later box that depends on what the grant picked instead */
    it('tre talenti: Skill Training, una concessione dello stesso livello sulla stessa abilità, un Skill Training dopo', () => {
        const training = feats.find(f => f.name === 'Skill Training')!;
        const skills = new Set(base.skills.map(s => s.name.toLowerCase()));
        const reading = grants.flatMap(g => {
            const step = getFeatSkillGrantByName(g.feat.name)!.steps.find(s => s.skill && skills.has(s.skill.toLowerCase()) && (s.already || s.rank === 'upgrade'));
            return step ? [[g.feat, step.skill!] as const] : [];
        });
        const found: string[] = [];
        const before = filledPicks;
        for (const [feat, skill] of reading) {
            const first = { ...entry(training, 4, 'class'), source: 'skill', slotType: 'skill', choices: [skill] } as CharacterFeat;
            const later = { ...entry(training, 6, 'class'), source: 'general', slotType: 'general' } as CharacterFeat;
            const grant = entry(feat, 4, 'archetype');
            for (const [n, order] of [[first, grant], [grant, first]].entries()) {
                const entries = [...order, later];
                const c = filled(entries);
                const name = `${feat.name} [${n}]`;
                const plan = () => JSON.stringify(getFeatPlanChoices(c, labels).map(b => [b.id, b.value, b.options.map(o => o.value)]));
                const spy = vi.spyOn(recalc, 'newSkillBaselines').mockImplementation(() => ({ get: () => undefined, set: () => new Map() }));
                resetPlanRecalcMemo();
                const alone = plan();
                spy.mockRestore();
                resetPlanRecalcMemo();
                if (plan() !== alone) found.push(`${name}: the shared sheets change the plan`);
                if (plan() !== alone) found.push(`${name}: and from a warm memo`);
                found.push(...check(c, entries).map(p => `${name} ${p}`));
                const [at] = indexesOf(c, [later]);
                const box = getFeatPlanChoices(c, labels).find(b => b.parentId === `feat-${at}`)!;
                const without = recalculateSkills({ ...c, feats: c.feats.filter((_, i) => i !== at) });
                const wasted = box.options.filter(o => o.value !== box.value && rank(without, o.value) !== 'untrained').map(o => o.value);
                if (wasted.length) found.push(`${name}: the later Skill Training offers ${wasted.join(', ')}, already trained`);
            }
        }
        expect(found).toEqual([]);
        expect(reading.length).toBeGreaterThan(5);
        expect(filledPicks - before).toBeGreaterThan(10);
    }, 600000);

    it('i talenti che promuovono un grado che il personaggio ha già: la scelta dà il grado promesso', () => {
        // (two other trained skills: Hellknight Preferment and Sixth Pillar pick among the trained ones)
        const withIncreases = (skillIncreases: Record<number, string>) =>
            recalculateCharacter({ ...base, level: 16, skillIncreases, manualSkillTraining: ['Society', 'Arcana'] } as Character);
        const named = (name: string, level: number, slotType: 'class' | 'archetype' = 'class') => entry(feats.find(f => f.name === name)!, level, slotType);
        const commander = named('Commander Dedication', 2, 'archetype');
        const cases: Array<[Record<number, string>, CharacterFeat[]]> = [
            [{ 3: 'Intimidation', 5: 'Intimidation' }, [named('Hellknight Preferment', 6)]],
            [{ 3: 'Athletics', 5: 'Athletics' }, [named('Sixth Pillar Dedication', 6)]],
            [{ 3: 'Deception' }, [named('Rose Warden Dedication', 6)]],
            [{}, [named('Golden League Xun Dedication', 6)]],
            [{ 3: 'Warfare Lore' }, [commander, named('Officer\'s Expertise', 6)]],
            [{ 3: 'Warfare Lore', 7: 'Warfare Lore' }, [commander, named('Officer\'s Mastery', 16)]],
        ];
        const found = cases.flatMap(([increases, entries]) => check(filled(entries, withIncreases(increases)), entries));
        expect(found).toEqual([]);
        expect([...promoted].sort()).toEqual(Object.keys(PROMISED).sort());
    }, 60000);

    it('la copia di Lore Aggiuntiva che due talenti danno passa a quello che resta, e la sua sostitutiva non vale più', () => {
        const named = (name: string, level: number, slotType: 'class' | 'archetype') => entry(feats.find(f => f.name === name)!, level, slotType);
        const entries = [named('Lion Blade Dedication', 4, 'class'), named('Twilight Talon Dedication', 6, 'archetype')];
        const both = filled(entries);
        const talon = (c: Character) => c.feats[indexesOf(c, [entries[1]])[0]];
        const pick = getFeatPlanChoices(both, labels).find(b => b.parentId === `feat-${indexesOf(both, [entries[1]])[0]}` && b.id.includes('grantPick_'))!.value;
        expect(rank(both, pick)).toBe('trained');
        const left = clearFeatSlotType(both, 'class')!;
        expect(left.feats.filter(f => f.source === 'bonus' && f.grantedBy === 'twilight-talon-dedication')).toHaveLength(1);
        expect(talon(left).choices).toContain(pick);
        expect(rank(left, pick)).toBe('untrained');
        expect(check(left, [entries[1]])).toEqual([]);
    });
});
