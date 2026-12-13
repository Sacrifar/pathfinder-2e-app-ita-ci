/*
 * «Already trained»: plan and sheet judge a feat on the same build (characterWithoutEntry) but compute it differently (the plan
 * recalculates the whole character, the sheet only its skills, one level less deep). On every sheet with a curated skill grant
 * the two must read the same ranks, and no saved pick that counts may be shown as «not active».
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type SkillProficiency } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import { characterWithoutEntry, recalculateSkills } from './recalcAbilitiesSkills';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';

const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const fixtureDir = new URL('../../scripts/qa/fixtures/', import.meta.url);

const curated = (c: Character) => c.feats.filter(f => getFeatSkillGrantByName(getFeatById(f.featId)?.name));
const fixtures = readdirSync(fixtureDir).filter(f => f.endsWith('.json')).flatMap(file => {
    const json = JSON.parse(readFileSync(new URL(file, fixtureDir), 'utf8'));
    const stored = Array.isArray(json) ? json[0] : json;
    if (!Array.isArray(stored?.feats)) return [];
    const c = recalculateCharacter(prepareStoredCharacter(stored));
    return curated(c).length ? [[file, c] as const] : [];
});

/** A level 10 sheet whose Intelligence boost (and the trained skill it gives) comes AFTER the feats' level */
function laterIntelligence(): Character {
    const take = (c: Character, name: string, level: number) => {
        const feat = getFeats().find(f => f.name === name)!;
        return applyFeatSelection(c, { feat, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(feat) }, 0)!;
    };
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, variantRules: { freeArchetype: true },
        abilityBoosts: { levelUp: { 5: ['int', 'str', 'dex', 'con'] } }, intBonusSkills: { 5: ['Arcana'] },
        skillIncreases: { 3: 'Arcana' },
    } as unknown as Character);
    const c = take(base, 'Commander Dedication', 2);
    return recalculateCharacter({ ...c, feats: [...c.feats, { featId: getFeats().find(f => f.name === 'Student of Perfection Dedication')!.rawId!,
        level: 4, source: 'bonus', slotType: 'archetype' } as CharacterFeat] });
}

const ranks = (skills: SkillProficiency[]) => Object.fromEntries(skills.filter(s => s.proficiency !== 'untrained').map(s => [s.name, s.proficiency]));
const sheets = [...fixtures, ['Intelligenza presa dopo il talento', laterIntelligence()] as const];

describe('«già addestrato»: piano e scheda leggono gli stessi gradi', () => {
    it('ci sono schede con concessioni curate da controllare', () => {
        expect(fixtures.length).toBeGreaterThan(5);
        expect(curated(sheets.at(-1)![1])).toHaveLength(2);
    });

    it.each(sheets)('%s', (_, c) => {
        for (const entry of curated(c)) {
            const build = characterWithoutEntry(c, entry);
            expect(ranks(recalculateSkills(build, { depth: 1 }).skills), getFeatById(entry.featId)!.name)
                .toEqual(ranks(recalculateCharacter(build).skills));
        }
    });

    it.each(fixtures)('%s: nessuna scelta che vale è segnata «non attiva»', (_, c) => {
        const inactive = new Set<string>();
        getFeatChoiceDisplayLabels(c, labels, undefined, inactive);
        expect([...inactive]).toEqual([]);
    });
});
