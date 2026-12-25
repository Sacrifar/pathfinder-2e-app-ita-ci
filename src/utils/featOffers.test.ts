import { describe, expect, it } from 'vitest';
import { getFeatById, getFeats } from '../data';
import { ARCHETYPE_ADDITIONAL_FEATS } from '../data/archetypeAdditionalFeats';
import { getArchetypeNameFromDedication, isArchetypeDedication } from './archetypeDedication';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { checkSlotFeatPrerequisites, featLevelFor, getPrerequisiteCharacter, getSlotFeats } from './featOffers';
import { recalculateCharacter } from './characterRecalculator';

const ladro = (archer: number): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 10,
    archetypeDedications: { archer: { dedicationLevel: archer, featsCount: 1 } },
});
const posto = (character: Character, level: number, archetypeOnly = true) => ({
    character, level, category: 'class' as const, archetypeOnly,
    classId: archetypeOnly ? undefined : character.classId,
});

describe('talenti aggiuntivi nel posto aperto', () => {
    it('ogni coppia di Dedizioni offre una sola volta il talento condiviso al minimo, nei due ordini', () => {
        const feats = getFeats();
        const routes = new Map<string, Map<string, number>>();
        for (const [archetype, list] of Object.entries(ARCHETYPE_ADDITIONAL_FEATS)) {
            for (const { featName, level } of list) {
                if (!routes.has(featName)) routes.set(featName, new Map());
                routes.get(featName)!.set(archetype, level);
            }
        }
        // Il registro elenca solo le vie aggiuntive. La cartella Foundry identifica la via nativa.
        const dedications = feats.filter(isArchetypeDedication);
        const shared = new Set<string>();
        let pairs = 0;
        for (const [name, levels] of routes) {
            const feat = feats.find(f => f.name === name)!;
            if (feat.archetypeFolder) {
                for (const d of dedications.filter(d => d.archetypeFolder === feat.archetypeFolder)) {
                    const native = getArchetypeNameFromDedication(d.name);
                    levels.set(native, Math.min(feat.level, levels.get(native) ?? Infinity));
                }
            }
            for (const [a, left] of levels) for (const [b, right] of levels) {
                if (a === b) continue;
                pairs++;
                shared.add(name);
                const min = Math.min(left, right);
                // Entrambe già attive anche per Domain Initiate (Vindicator, livello 1), senza anteprime.
                const info = { dedicationLevel: 1, featsCount: 3 };
                const c = { ...ladro(2), level: 20, archetypeDedications: { [a]: info, [b]: info } };
                const label = `${a} + ${b} → ${name}`;
                const offered = getSlotFeats([feat], posto(c, min));
                expect.soft(offered.map(f => [f.id, f.category, f.level]), label).toEqual([[feat.id, 'class', min]]);
                expect.soft(featLevelFor(c, feat, true), label).toBe(min);
                expect.soft(getSlotFeats([feat], posto(c, min - 1)), label).toEqual([]);
            }
        }
        expect([...shared]).toEqual(expect.arrayContaining([
            'Quick Mount', 'Trampling Charge', 'Distracting Flattery', 'Fabricated Connections', 'Party Crasher',
        ]));
        expect([shared.size, pairs]).toEqual([82, 262]);
    });

    it('Montata Rapida conserva la via di abilità e richiede il Mammut per il posto di archetipo', () => {
        const f = getFeatById('quick-mount')!;
        const c = { ...ladro(2), archetypeDedications: {
            cavalier: { dedicationLevel: 2, featsCount: 3 }, 'mammoth lord': { dedicationLevel: 8, featsCount: 3 },
        } };
        expect(getSlotFeats([f], posto(c, 6))).toEqual([]);
        expect(getSlotFeats([f], posto(c, 10))).toMatchObject([{ category: 'class', level: 4 }]);
        // Anche una via nativa più bassa deve mantenere la categoria dell'offerta aggiuntiva.
        expect(getSlotFeats([{ ...f, level: 3 }], posto(c, 10))).toMatchObject([{ category: 'class', level: 3 }]);
        expect(getSlotFeats([f], { character: c, level: 10, category: 'skill' })).toEqual([f]);
        expect(f.category).toBe('skill');
    });

    it.each(['slug', 'rawId'])('Montata Rapida non può sostituire la Dedizione che la offre (%s)', id => {
        const f = getFeatById('quick-mount')!;
        const mammoth = getFeatById('mammoth-lord-dedication')!;
        const base = ladro(2);
        const c = recalculateCharacter({ ...base, variantRules: { ...base.variantRules, freeArchetype: true },
            manualSkillTraining: ['nature'], skillIncreases: { 3: 'nature' }, feats: [
                { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' },
                { featId: id === 'slug' ? mammoth.id : mammoth.rawId!, level: 8, source: 'class', slotType: 'archetype' },
            ] });
        const openSlotFeatIndex = c.feats.findIndex(entry => entry.slotType === 'archetype');
        expect(openSlotFeatIndex).toBeGreaterThanOrEqual(0);
        const without = getPrerequisiteCharacter(c, 8, undefined, openSlotFeatIndex)!;
        expect(Object.keys(without.archetypeDedications!)).toEqual(['cavalier']);
        for (const archetypeOnly of [true, false]) {
            const query = posto(c, 8, archetypeOnly);
            const [copy] = getSlotFeats([f], posto(c, 10, archetypeOnly));
            expect(copy.category).toBe('class');
            expect(checkSlotFeatPrerequisites(copy, c, getPrerequisiteCharacter(c, 8)!, { archetypeOnly }).met).toBe(true);
            expect.soft(checkSlotFeatPrerequisites(copy, c, without, { archetypeOnly }).met).toBe(false);
            expect.soft(getSlotFeats([f], { ...query, openSlotFeatIndex }).map(x => x.id)).toEqual([]);
            expect.soft(getSlotFeats([f], query).map(x => x.id)).toEqual(archetypeOnly ? [] : ['quick-mount']);
            expect(getSlotFeats([f], posto(without, 8, archetypeOnly))).toEqual([]);
        }
        expect(getSlotFeats([f], { character: without, level: 8, category: 'skill' })).toEqual([f]);
        expect(checkSlotFeatPrerequisites(f, c, without).met).toBe(true);
        expect(checkSlotFeatPrerequisites(f, without, without, { archetypeOnly: true }).met).toBe(false);
    });

    it('il livello del Cavaliere prevale solo se la sua Dedizione è già disponibile', () => {
        const f = getFeatById('trampling-charge')!;
        const mammoth = { 'mammoth lord': { dedicationLevel: 4, featsCount: 3 } };
        const cavalier = { cavalier: { dedicationLevel: 8, featsCount: 3 } };
        for (const archetypeDedications of [{ ...mammoth, ...cavalier }, { ...cavalier, ...mammoth }]) {
            const c = { ...ladro(2), archetypeDedications };
            expect.soft(featLevelFor(c, f, true)).toBe(10);
            expect.soft(getSlotFeats([f], posto(c, 10, false))).toEqual([f]);
            expect(getSlotFeats([f], posto(c, 9, false))).toEqual([]);
        }
        const future = { ...ladro(2), level: 16, archetypeDedications: {
            ...mammoth, cavalier: { dedicationLevel: 14, featsCount: 1 },
        } };
        expect(getSlotFeats([f], posto(future, 10, false))).toEqual([]);
        expect(getSlotFeats([f], posto(future, 12, false)).map(x => x.level)).toEqual([12]);
    });

    it('Assisting Shot personalizzato resta generale di 12° anche accanto all’originale', () => {
        const f = getFeatById('assisting-shot')!;
        const custom = { ...f, id: 'custom:assisting-shot', rawId: undefined, category: 'general' as const,
            level: 12, traits: ['general'], prerequisites: [] };
        const c = ladro(2);
        for (const arch of [false, true]) {
            expect.soft(getSlotFeats([custom, f], posto(c, 4, arch)).map(x => x.id)).toEqual([f.id]);
            expect.soft(featLevelFor(c, custom, arch)).toBe(12);
            expect.soft(checkSlotFeatPrerequisites(custom, c, { ...c, level: 4 }, { archetypeOnly: arch }).met).toBe(false);
        }
        expect(getSlotFeats([custom, f], { character: c, level: 12, category: 'general' })).toEqual([custom]);
    });

    it('una Dedizione futura non offre Assisting Shot al 4°, neppure come anteprima', () => {
        const f = getFeatById('assisting-shot')!;
        const c = ladro(8);
        expect(getSlotFeats([f], posto(c, 4))).toEqual([]);
        expect(getSlotFeats([f], posto(c, 8))).toHaveLength(1);
        expect(c.archetypeDedications!.archer.dedicationLevel).toBe(8);
    });

    it('Running Reload usa il livello minore in entrambi gli ordini e ignora le vie future', () => {
        const f = getFeatById('running-reload')!;
        const hunter = { 'game hunter': { dedicationLevel: 2, featsCount: 3 } };
        const archer = { archer: { dedicationLevel: 4, featsCount: 3 } };
        for (const archetypeDedications of [{ ...hunter, ...archer }, { ...archer, ...hunter }]) {
            const c = { ...ladro(4), archetypeDedications };
            expect(getSlotFeats([f], posto(c, 6))).toHaveLength(1);
            expect(getSlotFeats([f], posto(c, 5))).toEqual([]);
        }
        const future = { ...ladro(8), archetypeDedications: { ...hunter, ...ladro(8).archetypeDedications } };
        expect(getSlotFeats([f], posto(future, 6))).toEqual([]);
    });

    it('il posto di classe del Ladro usa il livello dell’Arciere, quello del Guerriero conserva la via nativa', () => {
        const f = getFeatById('assisting-shot')!;
        const c = ladro(2);
        expect(getSlotFeats([f], posto(c, 4, false)).map(x => x.id)).toEqual([f.id]);
        expect(getSlotFeats([f], posto(c, 2, false))).toEqual([]);
        expect(getSlotFeats([f], posto({ ...c, classId: getClassIdByName('Fighter')! }, 2, false))).toEqual([f]);
        expect(f.level).toBe(2);
    });

    it('la Dedizione sostituita non vale come prerequisito implicito del talento aggiuntivo', () => {
        const c = ladro(4);
        const f = getFeatById('assisting-shot')!;
        expect(checkSlotFeatPrerequisites(f, c, { ...c, level: 4, archetypeDedications: {} }, { archetypeOnly: true }).met).toBe(false);
    });

    it('il tetto numerico del pacchetto conta anche le copie conservate sopra livello', () => {
        const f = { ...getFeatById('additional-lore')!, id: 'custom:prova', rawId: undefined, maxTakable: 2 };
        const c = ladro(2);
        const copy = { featId: f.id, level: 1, source: 'skill' as const, slotType: 'skill' as const };
        const query = { character: { ...c, feats: [copy] }, level: 2, category: 'skill' as const };
        expect(getSlotFeats([f], query)).toEqual([f]);
        const pieno = { ...query, character: { ...c, feats: [copy, { ...copy, level: 12 }] } };
        expect(getSlotFeats([f], pieno)).toEqual([]);
        // Anche la preselezione, aperta dal dettaglio senza passare per la lista.
        expect(checkSlotFeatPrerequisites(f, pieno.character, query.character).met).toBe(false);
        expect(getSlotFeats([{ ...f, maxTakable: null }], pieno)).toHaveLength(1);
    });
});
