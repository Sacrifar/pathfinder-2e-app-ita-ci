/*
 * «Already trained», every two curated grants that name the same skill: at one level in both list orders, and at two levels.
 * The sheet and the level plan must agree: a saved pick with its box counts, a saved pick without a box changes nothing.
 */
import { describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages, type LoadedFeat } from '../data/pf2e-loader';
import { getFeatSkillGrantByName, getFeatSkillGrantNames, getHeritageSkillGrantByName, type FeatSkillGrant } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import * as recalc from './recalcAbilitiesSkills';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import { clearFeatSlotType } from './featSelection';
import { getPickedFeatSource } from './featOffers';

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
    // Keep the prerequisite outside the two slots cleared independently below.
    const required: Record<string, string> = {
        "Officer's Expertise": 'Commander Dedication', "Officer's Mastery": 'Commander Dedication',
        'Animal Actor': 'Kitharodian Actor Dedication', 'Hellknight Preferment': 'Hellknight Dedication',
        'Ice Crafter': 'Pactbound Dedication', 'Know the Beat': 'Zephyr Guard Dedication',
    };
    const names = entries.map(e => feats.find(f => f.rawId === e.featId || f.id === e.featId)!.name);
    const extra = [...new Set(names.map(n => required[n]).filter(n => n && !names.includes(n)))].map(name => {
        const def = feats.find(f => f.name === name)!;
        return { featId: def.id, level: def.level, source: 'class' as const };
    });
    let c = recalculateCharacter({ ...from, feats: [...from.feats, ...entries, ...extra] });
    for (let step = 0; step < 8; step++) {
        const at = indexesOf(c, entries);
        const boxes = getFeatPlanChoices(c, labels).filter(b => at.some(i => b.parentId === `feat-${i}`));
        const box = boxes.find(b => !b.value && !b.optional);
        if (!box) break;
        const used = new Set(boxes.map(b => b.value));
        const value = box.options.find(o => !used.has(o.value) && rank(c, o.value) === 'untrained')?.value
            ?? box.options.find(o => !used.has(o.value))?.value
            // A name of its own only where the box takes free text: a closed menu never gets a value it does not offer
            ?? (box.text ? LORES.find(l => !used.has(l) && rank(c, l) === 'untrained') : undefined);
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
/** From the feats' descriptions: the guard below compares this list with the grants of featSkillGrants.ts */
const PROMISED: Record<string, (without: string, skill: string, level: number) => string> = {
    // Guns & Gears, Dongun Education: both choices reach the rank specified for the sheet's level.
    'Dongun Education': (_, _skill, level) => level >= 15 ? 'legendary' : level >= 7 ? 'master' : level >= 2 ? 'expert' : 'untrained',
    'Hellknight Preferment': trainedToExpert, 'Rose Warden Dedication': () => 'expert', 'Sixth Pillar Dedication': trainedToExpert,
    'Golden League Xun Dedication': () => 'expert', "Officer's Expertise": upgraded, "Officer's Mastery": raised,
    'Alkenstar Agent Dedication': upgraded, 'Hedge Mage Dedication': upgraded, 'Magaambyan Attendant Dedication': upgraded,
    'Pathfinder Agent Dedication': upgraded, 'Undead Slayer Dedication': upgraded, 'Animal Actor': upgraded,
    // «trained in either; if already trained in both, an expert in one of them»: the menu decides which skill can be taken
    'Jalmeri Heavenseeker Dedication': upgraded, 'Nantambu Chime-Ringer Dedication': upgraded,
    // «either become trained in Astronomy Lore or an expert in Occultism»
    'Oatia Skysage Dedication': (_, skill) => (skill === 'Occultism' ? 'expert' : 'trained'),
};
/** A pick that can give more than trained, including deferred ranks for a pick initially untrained. */
const promotes = (grant: FeatSkillGrant | undefined) => !!grant?.steps.some(s => [
    ...(s.pick ? [s.rank, ...Object.values(s.pick.optionRanks ?? {})] : []), s.pick?.ifAllTrained?.rank, s.already?.pick.rank, s.extra?.rank,
].some(r => !!r && r !== 'trained'));

/** `ranked` collects, for the picks of those grants, the rank without the pick and with it */
function check(c: Character, entries: CharacterFeat[], ranked?: string[]): string[] {
    const found: string[] = [];
    const slots = getFeatPlanChoices(c, labels);
    const sheet = recalculateSkills(c);
    for (const i of indexesOf(c, entries)) {
        const entry = c.feats[i];
        const name = feats.find(f => f.rawId === entry.featId || f.id === entry.featId)!.name;
        const mine = slots.filter(b => b.parentId === `feat-${i}`);
        for (const box of mine.filter(b => b.id.includes('grantPick_') && b.value)) {
            const cleared = recalculateSkills(box.select(c, ''));
            let without = rank(cleared, box.value);
            const got = rank(sheet, box.value);
            // PC p. 225: a later grant can take over the same skill (Ghoran Lore after Magaambyan).
            // Then clearing this pick must cost the other grant its replacement, and the original
            // skill must have been untrained when this pick was made.
            if (got === 'trained' && without === got) {
                const remaining = getFeatPlanChoices(cleared, labels);
                const lost = slots.filter(b => b.parentId !== box.parentId && b.id.includes('grantPick_') && b.value
                    && !remaining.some(r => r.id === b.id) && rank(sheet, b.value) === 'trained' && rank(cleared, b.value) === 'untrained');
                if (lost.length === 1) without = rank(recalculateSkills(recalc.characterWithoutEntry(c, entry)), box.value);
            }
            if (RANKS.indexOf(got) <= RANKS.indexOf(without)) found.push(`${name}: box «${box.value}» does not count (${without} → ${got})`);
            if (PROMISED[name]) {
                ranked?.push(`${without} → ${got}`);
                const promised = PROMISED[name](without, box.value, c.level);
                if (got !== promised) found.push(`${name}: «${box.value}» is ${got}, not ${promised}`);
            }
        }
        (entry.choices ?? []).forEach((value, k) => {
            if (!value || mine.some(b => b.choiceIndex === k || b.value === value)) return;
            dormant++;
            // The pick is also saved under its `grantPick_N` alias, which a grant with a conditional menu (Summoner) reads instead
            const map = entry.choiceMap && Object.fromEntries(Object.entries(entry.choiceMap).filter(([key, v]) => !(/(^|_)grantPick_/.test(key) && v === value)));
            const without = recalculateCharacter({ ...c, feats: c.feats.map((f, j) => (j === i ? { ...f, choices: f.choices!.map((v, n) => (n === k ? '' : v)), ...(map ? { choiceMap: map } : {}) } : f)) });
            if (ranks(without).join() !== ranks(c).join()) found.push(`${name}: «${value}» has no box but counts`);
        });
    }
    return found;
}

// Both pickers use the class filter. A free archetype slot is a player pick, not a granted bonus.
const entry = (feat: LoadedFeat, level: number, slotType: 'class' | 'archetype'): CharacterFeat =>
    ({ featId: feat.rawId || feat.id, level, source: getPickedFeatSource(feat, 'class'), slotType });

describe('concessioni che nominano la stessa abilità, a due a due', () => {
    it('ci sono coppie da controllare', () => expect(pairs.length).toBeGreaterThan(50));

    it('piano e scheda concordano sulle sostitutive', () => {
        const found: string[] = [];
        // Differences: the module counters also move with the other tests, in whatever order they run
        const [filled, without] = [filledPicks, dormant];
        for (const [a, b] of pairs) {
            const cases = [
                [entry(a, 4, 'class'), entry(b, 4, 'archetype')], [entry(b, 4, 'class'), entry(a, 4, 'archetype')],
                [entry(a, 4, 'class'), entry(b, 6, 'archetype')], [entry(b, 4, 'class'), entry(a, 6, 'archetype')],
            ];
            cases.forEach((entries, n) => found.push(...problems(entries).map(p => `${a.name} + ${b.name} [${n}] ${p}`)));
        }
        expect(found).toEqual([]);
        // Not an empty check: boxes are filled, and removing a feat leaves picks without one
        expect(filledPicks - filled).toBeGreaterThan(300);
        expect(dormant - without).toBeGreaterThan(100);
    }, 600000);

    // The pairs never hold it: its skills come from the eidolon, so it shares none by name. Its menus are read from the aliases
    it('un menu condizionato (Summoner): la scelta rimasta senza casella non conta', () => {
        const summoner = entry(feats.find(f => f.name === 'Summoner Dedication')!, 4, 'class');
        const known = recalculateCharacter({ ...base, manualSkillTraining: ['Religion', 'Diplomacy'] } as Character);
        // The angel's skills are Diplomacy and Religion, both known: two replacement picks
        const c = filled([{ ...summoner, choices: ['angel'], choiceMap: { eidolonType: 'angel' } }], known);
        // They are no longer known: the two picks stay saved, without a box
        const left = recalculateCharacter({ ...c, manualSkillTraining: [] });
        const before = dormant;
        expect(check(left, [summoner])).toEqual([]);
        expect(dormant - before).toBeGreaterThanOrEqual(2);
    });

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
                let alone: string;
                try {
                    resetPlanRecalcMemo();
                    alone = plan();
                } finally {
                    spy.mockRestore();
                }
                resetPlanRecalcMemo();
                if (plan() !== alone) found.push(`${name}: the shared sheets change the plan`);
                // Warm: the memo filled by the previews of single feats, each with its own shared sheets
                resetPlanRecalcMemo();
                c.feats.forEach((_, i) => getFeatPlanChoices(c, labels, i));
                if (plan() !== alone) found.push(`${name}: and from the memo the single previews have filled`);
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

    // Il caso per ogni chiave di PROMISED lo chiede l'ultima asserzione del test seguente
    it('ogni concessione la cui scelta dà più di «addestrato» ha il suo grado promesso', () => {
        const names = [
            ...getFeatSkillGrantNames().filter(n => promotes(getFeatSkillGrantByName(n))),
            ...getHeritages().filter(h => promotes(getHeritageSkillGrantByName(h.name))).map(h => h.name.toLowerCase()),
        ];
        expect(names.sort()).toEqual(Object.keys(PROMISED).map(n => n.toLowerCase()).sort());
    });

    it('i talenti che promuovono un grado che il personaggio ha già: la scelta dà il grado promesso', () => {
        // Society and Arcana are always trained: Hellknight Preferment and Sixth Pillar pick among the trained skills
        const character = (skillIncreases: Record<number, string>, trained: string[]) =>
            recalculateCharacter({ ...base, level: 16, skillIncreases, manualSkillTraining: ['Society', 'Arcana', ...trained] } as Character);
        const named = (name: string, level: number, slotType: 'class' | 'archetype' = 'class') => entry(feats.find(f => f.name === name)!, level, slotType);
        const commander = named('Commander Dedication', 2, 'archetype');
        const XUN = ['Athletics', 'Deception', 'Intimidation', 'Stealth'];
        const WARFARE = { 3: 'Warfare Lore', 7: 'Warfare Lore' };
        /** `gives`: what each pick of the last feat does; `pick`: the value chosen in its box instead of the one filled() takes */
        type Case = { feat: string; level: number; increases?: Record<number, string>; trained?: string[]; pick?: string; gives: string[] };
        const cases: Case[] = [
            { feat: 'Dongun Education', level: 1, gives: ['untrained → legendary', 'untrained → legendary'] },
            { feat: 'Hellknight Preferment', level: 6, increases: { 3: 'Intimidation', 5: 'Intimidation' }, gives: ['trained → expert'] },
            { feat: 'Sixth Pillar Dedication', level: 6, increases: { 3: 'Athletics', 5: 'Athletics' }, gives: ['trained → expert'] },
            { feat: 'Rose Warden Dedication', level: 6, increases: { 3: 'Deception' }, gives: ['untrained → expert'] },
            { feat: 'Rose Warden Dedication', level: 6, increases: { 3: 'Deception' }, pick: 'Deception', gives: ['trained → expert'] },
            { feat: 'Golden League Xun Dedication', level: 6, gives: ['untrained → expert', 'untrained → expert'] },
            // All four listed skills already expert: the two picks go to other trained skills
            { feat: 'Golden League Xun Dedication', level: 10, increases: { 3: XUN[0], 5: XUN[1], 7: XUN[2], 9: XUN[3] }, trained: XUN,
                gives: ['trained → expert', 'trained → expert'] },
            { feat: 'Officer\'s Expertise', level: 6, increases: { 3: 'Warfare Lore' }, gives: ['untrained → trained'] },
            { feat: 'Officer\'s Expertise', level: 6, increases: { 3: 'Warfare Lore', 5: 'Mining Lore' }, pick: 'Mining Lore', gives: ['trained → expert'] },
            { feat: 'Officer\'s Mastery', level: 16, increases: WARFARE, gives: ['untrained → trained'] },
            { feat: 'Officer\'s Mastery', level: 16, increases: { ...WARFARE, 5: 'Mining Lore' }, pick: 'Mining Lore', gives: ['trained → expert'] },
            { feat: 'Officer\'s Mastery', level: 16, increases: { ...WARFARE, 5: 'Mining Lore', 9: 'Mining Lore' }, pick: 'Mining Lore', gives: ['expert → master'] },
            { feat: 'Alkenstar Agent Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Alkenstar Agent Dedication', level: 6, increases: { 3: 'Underworld Lore' }, pick: 'Underworld Lore', gives: ['trained → expert'] },
            { feat: 'Hedge Mage Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Hedge Mage Dedication', level: 6, pick: 'Arcana', gives: ['trained → expert'] },
            { feat: 'Magaambyan Attendant Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Magaambyan Attendant Dedication', level: 6, pick: 'Arcana', gives: ['trained → expert'] },
            { feat: 'Pathfinder Agent Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Pathfinder Agent Dedication', level: 6, pick: 'Arcana', gives: ['trained → expert'] },
            { feat: 'Undead Slayer Dedication', level: 6, gives: ['untrained → trained', 'untrained → trained'] },
            { feat: 'Undead Slayer Dedication', level: 6, increases: { 3: 'Ghost Lore' }, pick: 'Ghost Lore', gives: ['trained → expert', 'untrained → trained'] },
            { feat: 'Animal Actor', level: 6, gives: ['untrained → trained'] },
            { feat: 'Animal Actor', level: 6, increases: { 3: 'Canine Lore' }, pick: 'Canine Lore', gives: ['trained → expert'] },
            { feat: 'Jalmeri Heavenseeker Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Jalmeri Heavenseeker Dedication', level: 6, trained: ['Acrobatics', 'Occultism'], gives: ['trained → expert'] },
            // (Arcana is already trained: the first pick can only be Occultism)
            { feat: 'Nantambu Chime-Ringer Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Nantambu Chime-Ringer Dedication', level: 6, trained: ['Occultism'], gives: ['trained → expert'] },
            { feat: 'Oatia Skysage Dedication', level: 6, gives: ['untrained → trained'] },
            { feat: 'Oatia Skysage Dedication', level: 6, pick: 'Occultism', gives: ['untrained → expert'] },
        ];
        for (const { feat, level, increases = {}, trained = [], pick, gives } of cases) {
            const taken = named(feat, level);
            const entries = feat.startsWith('Officer') ? [commander, taken] : [taken];
            let c = filled(entries, character(increases, trained));
            if (pick) {
                const [at] = indexesOf(c, [taken]);
                const box = getFeatPlanChoices(c, labels).find(b => b.parentId === `feat-${at}` && b.id.includes('grantPick_'));
                expect(box, `${feat}: box`).toBeDefined();
                // A closed menu must offer the value (checked before saving it: a saved value is put back in the list)
                if (!box!.text) expect(box!.options.map(o => o.value), `${feat}: options`).toContain(pick);
                c = recalculateCharacter(box!.select(c, pick));
            }
            const ranked: string[] = [];
            expect(check(c, entries, ranked), feat).toEqual([]);
            expect(ranked, `${feat} ${pick ?? ''}`).toEqual(gives);
        }
        expect([...new Set(cases.map(c => c.feat))].sort()).toEqual(Object.keys(PROMISED).sort());
    }, 60000);

    it('la copia di Sapienza Aggiuntiva che due talenti danno passa a quello che resta, e la sua sostitutiva non vale più', () => {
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
