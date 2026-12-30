import { describe, expect, it } from 'vitest';
import { getFeatById, getSpells } from '../data';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import type { Character, Proficiency } from '../types';
import { hasCompanionSource, hasCraftingTab } from './sheetTabs';

const alternativeCraftingFeats = [
    { slug: 'herbalist-dedication', rawId: '5CRt5Dy9eLv5LpRF', skill: 'nature' },
    { slug: 'skilled-herbalist', rawId: 'zR2jp5tcb8GjnR3v', skill: 'nature' },
    { slug: 'medical-researcher', rawId: '6GO3dtFJnsNnSwWz', skill: 'medicine' },
    { slug: 'monster-crafting', rawId: 'kajI2r9RmtW5xYL7', skill: 'survival' },
    { slug: 'rune-singer', rawId: 'tuIvSHCAGGehBOtM', skill: 'performance' },
    { slug: 'snarecrafter-dedication', rawId: '4MUbwilvb9dI0X59', skill: 'survival', className: 'Ranger' },
];

function characterWithSkill(skill: string, proficiency: Proficiency, featId?: string, className?: string): Character {
    return {
        ...createEmptyCharacter(),
        classId: className ? getClassIdByName(className)! : '',
        skills: [
            { name: 'crafting', ability: 'int', proficiency: 'untrained' },
            { name: skill, ability: 'wis', proficiency },
        ],
        feats: featId ? [{ featId, level: 1, source: 'skill' }] : [],
    };
}

describe('hasCraftingTab alternative crafting skills', () => {
    describe.each(alternativeCraftingFeats)('$slug → $skill', ({ slug, rawId, skill, className }) => {
        it.each([slug, rawId])('recognizes %s at every trained proficiency rank with Crafting untrained', featId => {
            // Verify the registry against the real data, including Foundry IDs.
            expect(getFeatById(rawId)?.id).toBe(slug);
            for (const rank of ['trained', 'expert', 'master', 'legendary'] as const) {
                const character = characterWithSkill(skill, rank, featId, className);
                const snapshot = JSON.stringify(character);
                expect(hasCraftingTab(character)).toBe(true);
                expect(JSON.stringify(character)).toBe(snapshot);
            }
        });

        it('requires the enabling skill to be trained and present', () => {
            const character = characterWithSkill(skill, 'untrained', slug, className);
            expect(hasCraftingTab(character)).toBe(false);
            expect(hasCraftingTab({ ...character, skills: [] })).toBe(false);
        });

        it('does not accept an unrelated trained skill or the skill without the feat', () => {
            expect(hasCraftingTab(characterWithSkill('arcana', 'legendary', slug, className))).toBe(false);
            expect(hasCraftingTab(characterWithSkill(skill, 'trained', undefined, className))).toBe(false);
        });
    });

    it('uses the injectable feat-name lookup and normalizes capitalization and hyphens', () => {
        const character = characterWithSkill('Performance', 'trained', 'custom-id');
        expect(hasCraftingTab(character, id => id === 'custom-id' ? 'RUNE-SINGER' : undefined)).toBe(true);
    });

    it('falls back to slug words when the lookup cannot resolve a feat', () => {
        expect(hasCraftingTab(characterWithSkill('nature', 'trained', 'herbalist-dedication'), () => undefined)).toBe(true);
    });

    it('requires Ranger for the Snarecrafter Survival substitution', () => {
        expect(hasCraftingTab(characterWithSkill('survival', 'trained', 'snarecrafter-dedication'))).toBe(false);
        expect(hasCraftingTab(characterWithSkill('survival', 'trained', 'snarecrafter-dedication', 'Fighter'))).toBe(false);
    });

    it('accepts Ranger as a secondary class for Snarecrafter', () => {
        const character = characterWithSkill('survival', 'trained', 'snarecrafter-dedication', 'Fighter');
        const second = { ...character, secondaryClassId: getClassIdByName('Ranger') };
        expect(hasCraftingTab({ ...second, variantRules: { ...character.variantRules, dualClass: true } })).toBe(true);
        // Dual Class off: a second class left in the sheet gives nothing
        expect(hasCraftingTab(second)).toBe(false);
    });

    it.each([
        ['rise-my-creature', 'medicine'], // Repair/rebuild a companion, not Craft items.
        ['communal-crafting', 'religion'], // Helpers can use other skills; the crafter still uses Crafting.
        ['bestiary-scholar', 'occultism'], // Recall Knowledge only.
        ['prodigal-rune-singer', 'performance'], // Do not match partial names.
        ['unknown-feat', 'nature'],
    ])('does not treat %s as an alternative Craft permission', (featId, skill) => {
        expect(hasCraftingTab(characterWithSkill(skill, 'trained', featId))).toBe(false);
    });
});

describe('hasCraftingTab existing visibility rules', () => {
    it('hides the tab without a crafting source', () => {
        expect(hasCraftingTab(createEmptyCharacter())).toBe(false);
    });

    it('shows the tab for trained Crafting', () => {
        expect(hasCraftingTab(characterWithSkill('Crafting', 'trained'))).toBe(true);
    });

    it('shows the tab for known formulas', () => {
        expect(hasCraftingTab({ ...createEmptyCharacter(), formulas: ['existing-formula'] })).toBe(true);
    });

    it.each(['Alchemist', 'Inventor'])('shows the tab for %s', className => {
        expect(hasCraftingTab({ ...createEmptyCharacter(), classId: getClassIdByName(className)! })).toBe(true);
    });

    it.each(['alchemical-crafting', 'is3Oz9wt11lNq62K'])('preserves visibility for %s before formulas are chosen', featId => {
        expect(hasCraftingTab(characterWithSkill('nature', 'untrained', featId))).toBe(true);
    });
});

describe('hasCompanionSource con dedication di archetipo', () => {
    const fighter = (featId?: string): Character => ({
        ...createEmptyCharacter(),
        classId: getClassIdByName('Fighter')!,
        level: 2, // il talento sta in uno slot di 2° livello: sotto, non conta (rilevatori-livello)
        feats: featId ? [{ featId, level: 2, source: 'class' }] : [],
    });
    const lookup = (id: string) => getFeatById(id)?.name;

    it('un Guerriero senza talenti non ha la tab Compagni', () => {
        expect(hasCompanionSource(fighter(), lookup)).toBe(false);
    });

    it.each([
        'unicorn-rider-dedication',
        'QCs1P1yEDITX0fld', // Unicorn Rider Dedication (Foundry _id)
        'beastmaster-dedication',
        'cavalier-dedication',
        'apocalypse-rider-dedication',
        'clockwork-reanimator-dedication',
        'drake-rider-dedication',
        'undead-master-dedication',
        'witch-dedication',
        'animal-trainer-dedication',
        'familiar-master-dedication',
        'mammoth-lord-dedication',
    ])('mostra la tab Compagni per %s su una classe senza compagno', featId => {
        expect(getFeatById(featId), featId).toBeTruthy();
        expect(hasCompanionSource(fighter(featId), lookup)).toBe(true);
    });

    it('funziona anche senza lookup (slug del talento)', () => {
        expect(hasCompanionSource(fighter('unicorn-rider-dedication'))).toBe(true);
    });
});

describe('hasCompanionSource: incantesimi di evocazione', () => {
    const spells = getSpells();
    const byName = (name: string) => spells.find(s => s.name === name)!;
    const SUMMON_ELEMENTAL_ID = 'lpT6LotUaQPfinjj';

    function caster(overrides: Partial<Character> = {}, casting: Record<string, unknown> = {}): Character {
        const base = createEmptyCharacter();
        return {
            ...base,
            level: 13,
            ...overrides,
            spellcasting: { ...base.spellcasting, ...casting } as Character['spellcasting'],
        };
    }

    // Taren-like: Silfo (sylph) with the ancestry feat Summon Air Elemental, innate rows as the recalculation builds them
    function silfo(withFeat: boolean): Character {
        const feats: Character['feats'] = withFeat ? [{ featId: '569SxRBvTCDiHlbW', level: 13, source: 'ancestry' }] : [];
        const probe = { ...createEmptyCharacter(), level: 13, feats };
        return caster({ feats }, { innateSpells: getAllInnateSpellsForCharacter(probe) });
    }

    it('il registro ancestrale da davvero Summon Elemental innato al rango 5', () => {
        const rows = silfo(true).spellcasting!.innateSpells!;
        expect(rows.map(r => [r.spellId, r.heightenedRank])).toEqual([[SUMMON_ELEMENTAL_ID, 5]]);
        expect(byName('Summon Elemental').id).toBe(SUMMON_ELEMENTAL_ID);
    });

    it('Silfo con Summon Air Elemental: la tab Pet compare; senza il talento no', () => {
        expect(hasCompanionSource(silfo(true))).toBe(true);
        expect(hasCompanionSource(silfo(false))).toBe(false);
    });

    it('mago con Summon Animal preparato: Pet visibile; slot vuoto o altro incantesimo: no', () => {
        const prepared = (spellId: string | null) => caster({}, { spellcastingType: 'prepared', spellSlots: { 1: { max: 1, used: 0 } }, preparedSlots: { 1: [{ spellId }] } });
        expect(hasCompanionSource(prepared(byName('Summon Animal').id))).toBe(true);
        expect(hasCompanionSource(prepared(null))).toBe(false);
        expect(hasCompanionSource(prepared(byName('Fireball').id))).toBe(false);
    });

    it('livello-builder: mago sceso di livello, Summon Animal in uno slot di rango 3 ormai oltre il massimo -> Pet non visibile', () => {
        const animal = byName('Summon Animal').id;
        const wizard = (rank3Max: number) => caster({}, {
            spellcastingType: 'prepared',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: rank3Max, used: 0 } },
            preparedSlots: { 3: [{ spellId: animal }] },
        });
        expect(hasCompanionSource(wizard(1))).toBe(true); // 5° livello
        expect(hasCompanionSource(wizard(0))).toBe(false); // sceso al 4°: lo slot di rango 3 non esiste piu'
    });

    it('repertorio spontaneo e focus: contano; la lista dei noti di un preparatore (libro) no', () => {
        const animal = byName('Summon Animal').id;
        const slots = { spellSlots: { 1: { max: 2, used: 0 } } };
        expect(hasCompanionSource(caster({}, { spellcastingType: 'spontaneous', knownSpells: [animal], ...slots }))).toBe(true);
        expect(hasCompanionSource(caster({}, { spellcastingType: 'prepared', knownSpells: [animal], ...slots }))).toBe(false);
        expect(hasCompanionSource(caster({}, { focusSpells: [animal] }))).toBe(true);
    });

    it('livello-builder: stregone con Summon Elemental (rango 2) sceso al 2° livello (solo slot di rango 1) -> Pet non visibile', () => {
        const elemental = byName('Summon Elemental').id;
        const sorcerer = (maxRank: number) => {
            const spellSlots: Record<number, { max: number; used: number }> = {};
            for (let r = 1; r <= maxRank; r++) spellSlots[r] = { max: 2, used: 0 };
            return caster({}, { spellcastingType: 'spontaneous', knownSpells: [elemental], spellSlots });
        };
        expect(hasCompanionSource(sorcerer(2))).toBe(true);
        expect(hasCompanionSource(sorcerer(1))).toBe(false);
        // versione alzata dall'utente (heightenedSpells): conta il rango alzato
        const heightened = caster({}, { spellcastingType: 'spontaneous', knownSpells: [], spellSlots: { 1: { max: 2, used: 0 }, 2: { max: 2, used: 0 } }, heightenedSpells: [{ spellId: elemental, heightenedLevel: 3 }] });
        expect(hasCompanionSource(heightened)).toBe(false);
    });

    it('usa il lookup iniettabile e accetta anche lo slug del nome', () => {
        const lookup = (id: string) => id === 'x' ? { name: 'Summon Fey', traits: ['summon'], rank: 1 } : undefined;
        const slots = { spellSlots: { 1: { max: 2, used: 0 } } };
        expect(hasCompanionSource(caster({}, { spellcastingType: 'spontaneous', knownSpells: ['x'], ...slots }), undefined, lookup)).toBe(true);
        expect(hasCompanionSource(caster({}, { spellcastingType: 'spontaneous', knownSpells: ['summon-animal'], ...slots }))).toBe(true);
    });
});

describe('sf2: talenti in slot d\'archetipo con Archetipo Gratuito spento', () => {
    const inArchetypeSlot = (featId: string, freeArchetype: boolean, overrides: Partial<Character> = {}): Character => ({
        ...createEmptyCharacter(),
        classId: getClassIdByName('Fighter')!,
        level: 2, // il talento sta in uno slot di 2° livello: sotto, non conta (rilevatori-livello)
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
        feats: [{ featId, level: 2, source: 'class', slotType: 'archetype' }],
        ...overrides,
    });
    const lookup = (id: string) => getFeatById(id)?.name;

    it('Beastmaster Dedication: la tab Compagni c\'è solo con FA acceso', () => {
        expect(hasCompanionSource(inArchetypeSlot('beastmaster-dedication', false), lookup)).toBe(false);
        expect(hasCompanionSource(inArchetypeSlot('beastmaster-dedication', true), lookup)).toBe(true);
    });

    it('Herbalist Dedication con Natura addestrata: la tab Crafting c\'è solo con FA acceso', () => {
        const skills: Character['skills'] = [{ name: 'crafting', ability: 'int', proficiency: 'untrained' }, { name: 'nature', ability: 'wis', proficiency: 'trained' }];
        expect(hasCraftingTab(inArchetypeSlot('herbalist-dedication', false, { skills }))).toBe(false);
        expect(hasCraftingTab(inArchetypeSlot('herbalist-dedication', true, { skills }))).toBe(true);
    });

    it('Alchemical Crafting preso in uno slot d\'archetipo: la tab Crafting (formule) c\'è solo con FA acceso', () => {
        expect(hasCraftingTab(inArchetypeSlot('alchemical-crafting', false))).toBe(false);
        expect(hasCraftingTab(inArchetypeSlot('alchemical-crafting', true))).toBe(true);
    });
});
