import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { prerequisitesNameSkill } from './featChoiceOptions';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const labels = { language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name } as never;
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';

const entry = (name: string, choices?: string[], level = 8) =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: 'archetype', slotType: 'archetype', choices }) as never;

function make(level: number, feats: Character['feats'], cls = 'Bard', extra: Partial<Character> = {}): Character {
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    return { ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classId(cls), level, feats, ...extra } as Character;
}
const slotsOf = (character: Character, i: number) => getFeatPlanChoices(character, labels).filter(p => p.parentId === `feat-${i}`);
const slot = (character: Character, flag: string) => slotsOf(character, 0).find(s => s.id.endsWith(`-${flag}`));
const featOf = (value: string) => getFeats().find(f => f.id === value || f.rawId === value)!;

describe('T1: prerequisitesNameSkill', () => {
    it('only a rank asked in the skill counts, not a mention of the word', () => {
        expect(prerequisitesNameSkill(['trained in Nature'], 'nature')).toBe(true);
        expect(prerequisitesNameSkill(['expert in Arcana or Nature'], 'Nature')).toBe(true);
        expect(prerequisitesNameSkill(['trained in Arcana'], 'nature')).toBe(false);
        expect(prerequisitesNameSkill(['the ability to cast spells of the nature trait'], 'nature')).toBe(false);
        expect(prerequisitesNameSkill(['trained in Naturalist Lore'], 'nature')).toBe(false);
        // a list after the rank: every skill of the list counts
        for (const s of ['Arcana', 'Nature', 'Occultism', 'Religion']) {
            expect(prerequisitesNameSkill(['trained in Arcana, Nature, Occultism, or Religion'], s)).toBe(true);
        }
        expect(prerequisitesNameSkill(['trained in Arcana, Nature; the ability to cast spells of the religion trait'], 'religion')).toBe(false);
    });
});

describe('T1: Adept Storyteller', () => {
    // A Bard is trained in Performance, so the prerequisite filter of the plan keeps the Performance skill feats
    const slotsFor = (extra: Partial<Character> = {}) => slotsOf(recalculateCharacter(make(12, [entry('Adept Storyteller', undefined, 12)], 'Bard', extra)), 0);

    it('offers two Performance skill feats of level 7 or lower', () => {
        const slots = slotsFor();
        expect(slots).toHaveLength(2);
        for (const s of slots) {
            expect(s.options.length).toBeGreaterThan(0);
            for (const o of s.options) {
                const f = featOf(o.value);
                expect(f.category).toBe('skill');
                expect(f.level).toBeLessThanOrEqual(7);
                expect(prerequisitesNameSkill(f.prerequisites, 'Performance')).toBe(true);
            }
        }
    });

    it('respects the Performance rank the feat asks for ("expert in Performance" is not offered to a trained character)', () => {
        const ranked = (r: string) => getFeats().filter(f => f.category === 'skill' && f.level <= 7 && new RegExp(`${r} in Performance`, 'i').test(JSON.stringify(f.prerequisites)));
        const expertFeats = ranked('expert');
        expect(expertFeats.length).toBeGreaterThan(0);
        const trainedOffer = slotsFor()[0].options.map(o => o.value);
        for (const f of expertFeats) expect(trainedOffer).not.toContain(f.id);
        for (const f of ranked('master')) expect(trainedOffer).not.toContain(f.id);
        // a Bard with Performance raised to expert (skill increase at level 3) is offered an expert one
        const expert = recalculateCharacter(make(12, [entry('Adept Storyteller', undefined, 12)], 'Bard', { skillIncreases: { 3: 'performance' } }));
        expect(rank(expert, 'Performance')).toBe('expert');
        const expertOffer = slotsOf(expert, 0)[0].options.map(o => o.value);
        expect(expertFeats.some(f => expertOffer.includes(f.id))).toBe(true);
        for (const f of ranked('master')) expect(expertOffer).not.toContain(f.id);
    });

    it('the pick is stored and survives going down in level; the second slot does not repeat the first', () => {
        const first = slotsFor()[0].options[0].value;
        const picked = make(12, [entry('Adept Storyteller', [first], 12)]);
        const low = recalculateCharacter({ ...picked, level: 9 });
        expect(low.feats.find(f => f.featId === feat('Adept Storyteller').rawId)?.choices?.[0]).toBe(first);
        expect(slotsOf(recalculateCharacter(picked), 0)[1].options.map(o => o.value)).not.toContain(first);
    });
});

describe('T1: Magical Knowledge', () => {
    // Wizard: Arcana trained by the class; the increases make it expert (3) and train Occultism (5) and Religion (7)
    const skillSetup = { skillIncreases: { 3: 'arcana', 5: 'occultism', 7: 'religion' } } as Partial<Character>;
    const mk = (level: number, choices?: string[], entryLevel = 8, extra: Partial<Character> = skillSetup) =>
        recalculateCharacter(make(level, [entry('Magical Knowledge', choices, entryLevel)], 'Wizard', extra));
    const values = (c: Character, flag: string) => slot(c, flag)?.options.map(o => o.value) ?? [];

    it('the setup has Arcana expert, Occultism and Religion trained (before the feat)', () => {
        const base = recalculateCharacter(make(8, [], 'Wizard', skillSetup));
        expect(['Arcana', 'Nature', 'Occultism', 'Religion'].map(n => rank(base, n))).toEqual(['expert', 'untrained', 'trained', 'trained']);
    });

    it('the skill menus offer only skills at the starting rank, and it stays so after the pick', () => {
        for (const picks of [undefined, ['arcana', 'religion', '', '']]) {
            const c = mk(8, picks);
            expect(values(c, 'skillMaster')).toEqual(['arcana']);
            expect(values(c, 'skillExpert').sort()).toEqual(['occultism', 'religion']);
        }
    });

    it('the ranks rise by one: expert -> master, trained -> expert', () => {
        const c = mk(8, ['arcana', 'religion', '', '']);
        expect(rank(c, 'Arcana')).toBe('master');
        expect(rank(c, 'Religion')).toBe('expert');
        expect(rank(c, 'Nature')).toBe('untrained');
        expect(rank(c, 'Occultism')).toBe('trained');
    });

    it('a pick no longer at the starting rank raises nothing', () => {
        const c = mk(8, ['occultism', 'arcana', '', '']); // occultism is trained (not expert), arcana is expert (not trained)
        expect(rank(c, 'Occultism')).toBe('trained');
        expect(rank(c, 'Arcana')).toBe('expert');
    });

    it('each skill feat is tied to its own skill: Arcana + Religion -> slot 1 only Arcana feats, slot 2 only Religion feats', () => {
        const c = mk(8, ['arcana', 'religion', '', '']);
        const a = values(c, 'mkFeatMaster'), r = values(c, 'mkFeatExpert');
        expect(a.length).toBeGreaterThan(0);
        expect(r.length).toBeGreaterThan(0);
        for (const v of a) expect(prerequisitesNameSkill(featOf(v).prerequisites, 'arcana')).toBe(true);
        for (const v of r) expect(prerequisitesNameSkill(featOf(v).prerequisites, 'religion')).toBe(true);
    });

    it('no skill chosen -> no feat slots', () => {
        expect(slot(mk(8), 'mkFeatMaster')).toBeUndefined();
        expect(slot(mk(8), 'mkFeatExpert')).toBeUndefined();
        expect(slot(mk(8), 'skillMaster')).toBeDefined();
    });

    it('changing a skill empties the feat tied to it and keeps the other one', () => {
        const idOf = (name: string) => feat(name).rawId || feat(name).id;
        const c = mk(8, ['arcana', 'religion', idOf('Recognize Spell'), idOf('Quick Identification')]);
        expect(c.feats[0].choices).toEqual(['arcana', 'religion', idOf('Recognize Spell'), idOf('Quick Identification')]);
        const changed = setFeatPlanChoice(c, 0, 'skillExpert', 'occultism');
        expect(changed.feats[0].choices?.[1]).toBe('occultism');
        expect(changed.feats[0].choices?.[3]).toBe(''); // the expert skill's feat is cleared
        expect(changed.feats[0].choices?.[2]).toBe(idOf('Recognize Spell')); // the master skill's feat stays
        // choosing the same skill again clears nothing
        const same = setFeatPlanChoice(c, 0, 'skillExpert', 'religion');
        expect(same.feats[0].choices?.[3]).toBe(idOf('Quick Identification'));
    });

    it('feats with a list prerequisite ("trained in Arcana, Nature, Occultism, or Religion") are offered for each skill of the list', () => {
        const setup = { skillIncreases: { 3: 'arcana', 5: 'nature', 7: 'religion' } } as Partial<Character>;
        const listed = ['Recognize Spell', 'Quick Identification'];
        // Religion (trained at 7), Nature (trained at 5): each as the "trained to expert" skill
        for (const skill of ['religion', 'nature']) {
            const c = mk(8, ['arcana', skill, '', ''], 8, setup);
            const offered = values(c, 'mkFeatExpert').map(v => featOf(v).name);
            for (const name of listed) expect(offered).toContain(name);
        }
        // Occultism as the "expert to master" skill (Arcana is the trained-to-expert one)
        const occ = mk(8, ['occultism', 'arcana', '', ''], 8, { skillIncreases: { 3: 'occultism', 5: 'occultism' } as never });
        expect(values(occ, 'skillMaster')).toContain('occultism');
        for (const name of listed) expect(values(occ, 'mkFeatMaster').map(v => featOf(v).name)).toContain(name);
    });

    it('works when the feat is stored by slug (migrateFeatIds): ranks and slots', () => {
        const stored = { ...(entry('Magical Knowledge', ['arcana', 'religion', '', ''], 8) as object), featId: 'magical-knowledge' } as never;
        const c = recalculateCharacter(make(8, [stored], 'Wizard', skillSetup));
        expect(rank(c, 'Arcana')).toBe('master');
        expect(rank(c, 'Religion')).toBe('expert');
        expect(values(c, 'mkFeatMaster').length).toBeGreaterThan(0);
        expect(values(c, 'skillMaster')).toEqual(['arcana']);
    });

    it('no skill at the starting rank -> no empty menu (the slot is not listed)', () => {
        const c = mk(8, undefined, 8, { skillIncreases: { 5: 'occultism', 7: 'religion' } }); // Arcana, Occultism, Religion trained, none expert
        expect(slot(c, 'skillMaster')).toBeUndefined();
        expect(values(c, 'skillExpert').sort()).toEqual(['arcana', 'occultism', 'religion']);
    });

    it('skill feats never exceed the level at which Magical Knowledge was taken, even on a higher level character', () => {
        for (const level of [8, 14]) {
            const c = mk(level, ['arcana', 'religion', '', ''], 8, skillSetup);
            for (const flag of ['mkFeatMaster', 'mkFeatExpert']) {
                for (const v of values(c, flag)) expect(featOf(v).level).toBeLessThanOrEqual(8);
            }
        }
    });

    it('going below the feat level drops the effect but keeps the choices (builder invariant)', () => {
        const picks = ['arcana', 'religion', '', ''];
        const c = mk(7, picks);
        expect(rank(c, 'Arcana')).toBe('expert');
        expect(rank(c, 'Religion')).toBe('trained');
        expect(c.feats[0].choices).toEqual(picks);
    });
});
