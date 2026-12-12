import { describe, expect, it } from 'vitest';
import { classes, getFeatById, getFeats } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { checkPrerequisites, findFeatByPrereqName } from './prereqValidator';

const fighter = (level: number, feats: CharacterFeat[] = []): Character => ({
    // slot 'archetype': i talenti contano per i prerequisiti solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
    ...createEmptyCharacter(), level, classId: classes.find(c => c.name === 'Fighter')!.id, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, feats,
});
const emptyAt20 = (): Character => ({ ...createEmptyCharacter(), level: 20, variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true } }); // no class: nothing is granted by class data
const feat = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level, source: 'class', slotType: 'archetype', ...extra });

describe('prerequisites that name a feat ("Basic Wizard Spellcasting")', () => {
    const breadth = getFeatById('arcane-breadth')!;

    it('Arcane Breadth is blocked with only the Wizard Dedication, and met with Basic Wizard Spellcasting', () => {
        expect(breadth.prerequisites.join(' ')).toMatch(/Basic Wizard Spellcasting/);
        const dedicationOnly = fighter(10, [feat('wizard-dedication', 2)]);
        const blocked = checkPrerequisites(breadth, dedicationOnly);
        expect(blocked.met).toBe(false);
        expect(blocked.reasons.join(' ')).toContain('Basic Wizard Spellcasting');
        expect(checkPrerequisites(breadth, fighter(10, [feat('wizard-dedication', 2), feat('basic-wizard-spellcasting', 4)])).met).toBe(true);
    });

    it('works for the Foundry _id too', () => {
        const rawId = getFeatById('basic-wizard-spellcasting')!.rawId!;
        expect(checkPrerequisites(breadth, fighter(10, [feat('wizard-dedication', 2), feat(rawId, 4)])).met).toBe(true);
    });

    it('scan: every prerequisite naming a feat is unmet without it and met with it', () => {
        const classFeatureNames = new Set(['rage', 'sneak attack', 'spellcasting', 'divine ally', 'wild shape', 'flurry of blows', 'hunting prey', 'panache']);
        const names = new Set<string>();
        for (const f of getFeats()) for (const p of f.prerequisites) if (!classFeatureNames.has(p.trim().toLowerCase()) && findFeatByPrereqName(p)) names.add(p);
        expect(names.size).toBeGreaterThan(100);
        const spellcasting = [...names].filter(p => /^basic .* spellcasting$/i.test(p));
        expect(spellcasting.length).toBeGreaterThan(10);
        const wrong: string[] = [];
        for (const p of names) {
            const target = findFeatByPrereqName(p)!;
            // (class actions named as prerequisites are granted by class data: they have no feat entry to own)
            if (!getFeatById(target.id)) continue;
            // ("Untamed Form" is the Untamed druid order: its own check, druidOrderSystem, decides it)
            if (p.toLowerCase() === 'untamed form') continue;
            const without = checkPrerequisites({ level: 1, prerequisites: [p] }, emptyAt20());
            const withIt = checkPrerequisites({ level: 1, prerequisites: [p] }, { ...emptyAt20(), feats: [feat(target.id, 4)] });
            if (without.met || !withIt.met) wrong.push(`${p}: without=${without.met} with=${withIt.met}`);
        }
        expect(wrong).toEqual([]);
    });
});
