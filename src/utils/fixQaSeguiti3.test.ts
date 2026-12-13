import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { checkPrerequisites } from './prereqValidator';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { collectSituationalEffects } from './situationalEffects';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const MK = feat('Magical Knowledge');

/** Whether the skill prerequisite is among the unmet ones (the Thaumaturge Dedication one is not what is tested here) */
const skillPrereqMet = (c: Character) => !(checkPrerequisites(MK, c).unmet ?? []).some(u => /at least one other/i.test(u));

function withSkills(skills: Record<string, string>): Character {
    const c = createEmptyCharacter();
    c.level = 8;
    c.skills = Object.entries(skills).map(([name, proficiency]) => ({ name, proficiency })) as unknown as Character['skills'];
    return c;
}

describe('F3 P5: Magical Knowledge prerequisite', () => {
    it('uses the free-text prerequisite of the real feat', () => {
        expect(MK.prerequisites.join(' ').toLowerCase()).toContain('at least one other');
    });
    it('met: one expert + another trained', () => {
        expect(skillPrereqMet(withSkills({ Arcana: 'expert', Occultism: 'trained', Religion: 'trained' }))).toBe(true);
    });
    it('not met: only one skill trained', () => {
        expect(skillPrereqMet(withSkills({ Arcana: 'trained' }))).toBe(false);
    });
    it('not met: nothing expert', () => {
        expect(skillPrereqMet(withSkills({ Arcana: 'trained', Nature: 'trained' }))).toBe(false);
    });
    it('not met: a single expert skill and no other trained', () => {
        expect(skillPrereqMet(withSkills({ Arcana: 'expert' }))).toBe(false);
    });
});

const labels = { language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name } as never;
const mkChar = (feats: Character['feats']): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Bard')!.id, level: 12, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, feats } as Character); // slot 'archetype': attivo solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
const featEntry = (name: string, level: number, choices?: string[]) =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: 'archetype', slotType: 'archetype', choices }) as never;

describe('F3 P6: Adept Storyteller menus', () => {
    it('the two menus offer the same feats (before any pick)', () => {
        const slots = getFeatPlanChoices(mkChar([featEntry('Adept Storyteller', 12)]), labels).filter(p => p.parentId === 'feat-0');
        expect(slots).toHaveLength(2);
        expect(slots[0].options.map(o => o.value).sort()).toEqual(slots[1].options.map(o => o.value).sort());
    });
});

describe('F3 P6: Adept Storyteller with Virtuosic Performer picked', () => {
    const names = (c: Character, i: number) => getFeatPlanChoices(c, labels).filter(p => p.parentId === 'feat-0')[i].options.map(o => o.label);
    const vp = feat('Virtuosic Performer'), envy = feat('Talent Envy');
    // Each menu hides the feat the other one holds (the same feat is never taken twice): with Virtuosic Performer in the first and
    // Talent Envy (needs Virtuosic Performer) in the second, the first menu lacks Talent Envy and the second lacks Virtuosic Performer.
    // That is the "anomaly" of the QA: intended. Apart from the two picks the menus offer exactly the same feats.
    it('with a pick in each menu, the menus differ only by the two picks', () => {
        const as = feat('Adept Storyteller');
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Bard')!.id, level: 12, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, skillIncreases: { 3: 'performance' }, feats: [] } as Character);
        const applied = applyFeatSelection(base, { feat: as, source: 'class', slotType: 'archetype', level: 12, choices: { adeptStorytellerFeatA: vp.id, adeptStorytellerFeatB: envy.id }, grantedItems: parseGrantedItems(as) }, 0)!;
        const c = recalculateCharacter(applied);
        const a = names(c, 0), b = names(c, 1);
        expect(a).toContain(vp.name);
        expect(a).not.toContain(envy.name);
        expect(b).toContain(envy.name);
        expect(b).not.toContain(vp.name);
        expect(a.filter(n => n !== vp.name)).toEqual(b.filter(n => n !== envy.name));
    });
});

describe('F3-C B306: Talent Envy in the two Adept Storyteller menus (QA scenario: Virtuosic Performer, then Fascinating Performance)', () => {
    const as = feat('Adept Storyteller'), vp = feat('Virtuosic Performer'), fp = feat('Fascinating Performance'), envy = feat('Talent Envy');
    const base = () => recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Bard')!.id, level: 12, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, skillIncreases: { 3: 'performance' }, feats: [] } as Character);
    const withPicks = (choices: Record<string, string>) =>
        recalculateCharacter(applyFeatSelection(base(), { feat: as, source: 'class', slotType: 'archetype', level: 12, choices, grantedItems: parseGrantedItems(as) }, 0)!);
    const menus = (c: Character) => getFeatPlanChoices(c, labels).filter(p => p.parentId === 'feat-0').map(p => p.options.map(o => o.label));

    it('before any pick Talent Envy is in neither menu (Virtuosic Performer, its prerequisite, is not held yet)', () => {
        const [a, b] = menus(withPicks({}));
        expect(a).not.toContain(envy.name);
        expect(b).not.toContain(envy.name);
    });
    it('once Virtuosic Performer is picked, both menus offer Talent Envy (the first keeps its own pick, the second hides it)', () => {
        const [a, b] = menus(withPicks({ adeptStorytellerFeatA: vp.id }));
        expect(a).toContain(envy.name);
        expect(b).toContain(envy.name);
        expect(a).toContain(vp.name);
        expect(b).not.toContain(vp.name);
        expect(a.filter(n => n !== vp.name)).toEqual(b);
    });
    it('with Virtuosic Performer in the first and Fascinating Performance in the second, Talent Envy is in both and the menus differ only by the two picks', () => {
        const [a, b] = menus(withPicks({ adeptStorytellerFeatA: vp.id, adeptStorytellerFeatB: fp.id }));
        expect(a).toContain(envy.name);
        expect(b).toContain(envy.name);
        expect(a).not.toContain(fp.name);
        expect(b).not.toContain(vp.name);
        expect(a.filter(n => n !== vp.name)).toEqual(b.filter(n => n !== fp.name));
    });
});

describe('F3 P6: Virtuosic Performer without a pick', () => {
    it('lists no raw formula in the situational panel', () => {
        const c = mkChar([featEntry('Virtuosic Performer', 7)]);
        const text = JSON.stringify(collectSituationalEffects(c));
        expect(text).not.toContain('{item|');
        expect(text).not.toContain('performanceType');
    });
});
