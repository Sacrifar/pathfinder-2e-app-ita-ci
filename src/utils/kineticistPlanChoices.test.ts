import { describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getFeatById } from '../data';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { migrateKineticistPlanChoices } from './kineticistPlanMigration';
import { getKineticistElements } from './kineticistElements';
import { getFeatPlanChoices } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { buildLevelSections } from '../components/desktop/levelSections';

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (o: { name: string }) => o.name };
const make = (patch: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, ...patch });
const gate = (element: string) => getSpecializationsForClass(getClassIdByName('Kineticist')!)[0].options.find(g => getKineticistElementFromGateId(g.id) === element)!.id;
const slot = (ch: Character, id: string) => getKineticistPlanChoices(ch, labels).find(s => s.id === id)!;
const sections = (character: Character) => buildLevelSections({ character, ...labels, choiceSummary: () => '', ancestryName: '', className: 'Kineticist', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
    onOpenSelection: vi.fn(), openChoiceModal: vi.fn(), onOpenPlanChoice: vi.fn() });

describe('Kineticist gate rules and saved choices', () => {
    it('shows the Italian threshold descriptions (card and options) in Italian', () => {
        const itLabels = { ...labels, t: (key: string) => italian[key] || key, language: 'it' as const };
        const ch = make({ level: 5, kineticistGateMode: 'single', classSpecializationId: gate('air') });
        const threshold = getKineticistPlanChoices(ch, itLabels).find(s => s.id === 'kinetic-threshold-5')!;
        const expand = threshold.options.find(o => o.value === 'expand_the_portal')!;
        const fork = threshold.options.find(o => o.value === 'fork_the_path')!;
        expect(expand.description).toContain('Espandi il Portale');
        expect(expand.description).not.toContain('Dirama il Percorso');
        expect(fork.description).toContain('Dirama il Percorso');
        expect(fork.description).not.toContain('Espandi il Portale');
        for (const text of [threshold.description, expand.description, fork.description]) expect(text).not.toMatch(/(^|[^a-z])gate([^a-z]|$)|You reach/i);
    });

    it('provides complete option previews for gates, thresholds, junctions and impulses', () => {
        const modes = slot(make(), 'kinetic-gate-mode').options;
        expect(modes.find(o => o.value === 'single')?.description).toContain('temporary Hit Points');
        expect(modes.find(o => o.value === 'single')?.description).not.toContain('harmonious conduit');
        expect(modes.find(o => o.value === 'dual')?.description).toContain('harmonious conduit');
        expect(modes.every(o => o.description?.includes('environments where they normally'))).toBe(true);
        const ch = make({ level: 5, kineticistGateMode: 'single', classSpecializationId: gate('air'),
            kineticistJunctions: { 5: { choice: 'expand_the_portal' } } });
        expect(slot(ch, 'kinetic-gate-element-0').options.every(o => o.description)).toBe(true);
        const expand = slot(ch, 'kinetic-threshold-5').options.find(o => o.value === 'expand_the_portal')!;
        expect(expand.description).toContain('prerequisites');
        expect(expand.description).not.toContain('Add a new element');
        expect(expand.description).toContain('every 4 levels thereafter');
        const junctions = slot(ch, 'kinetic-threshold-5-junction').options;
        expect(junctions.find(o => o.value === 'air_gate_skill_junction')?.description).toContain('+3 at 17th level');
        expect(junctions.find(o => o.value === 'air_gate_skill_junction')?.description).toContain('Experienced Smuggler');
        expect(junctions.find(o => o.value === 'air_gate_elemental_resistance')?.description).toContain('At 17th level');
        for (const id of ['kinetic-gate-impulse-0', 'kinetic-threshold-5-impulse']) {
            expect(slot(ch, id).options.every(o => o.description === (getFeatById(o.value)?.rawDescription || getFeatById(o.value)?.description))).toBe(true);
        }
    });
    it.each(['single', 'dual'] as const)('%s gate unlocks starting impulse slots only after their element is chosen', mode => {
        let ch = slot(make(), 'kinetic-gate-mode').select(make(), mode);
        const impulseIds = (character: Character) => getKineticistPlanChoices(character, labels)
            .filter(s => s.id.startsWith('kinetic-gate-impulse-')).map(s => s.id);
        expect(impulseIds(ch)).toEqual([]);
        expect(sections(ch)[0].choices.some(row => row.id.startsWith('kinetic-gate-impulse-'))).toBe(false);

        ch = slot(ch, 'kinetic-gate-element-0').select(ch, gate('air'));
        expect(impulseIds(ch)).toEqual(mode === 'single'
            ? ['kinetic-gate-impulse-0', 'kinetic-gate-impulse-1'] : ['kinetic-gate-impulse-0']);
        if (mode === 'dual') {
            ch = slot(ch, 'kinetic-gate-element-1').select(ch, gate('earth'));
            expect(impulseIds(ch)).toEqual(['kinetic-gate-impulse-0', 'kinetic-gate-impulse-1']);
        }
    });

    it.each([5, 9, 13, 17])('Fork at level %i unlocks its impulse after selecting the new element', level => {
        let ch = make({ kineticistGateMode: 'single', classSpecializationId: gate('air') });
        const id = `kinetic-threshold-${level}`;
        ch = slot(ch, id).select(ch, 'fork_the_path');
        expect(slot(ch, `${id}-element`)).toBeDefined();
        expect(slot(ch, `${id}-impulse`)).toBeUndefined();
        expect(sections(ch).find(section => section.level === level)!.choices.some(row => row.id === `${id}-impulse`)).toBe(false);

        ch = slot(ch, `${id}-element`).select(ch, gate('fire'));
        const impulse = slot(ch, `${id}-impulse`);
        expect(impulse.level).toBe(level);
        expect(impulse.options.some(option => option.value === 'flying-flame')).toBe(true);
        ch = impulse.select(ch, 'flying-flame');
        const up = recalculateCharacter({ ...ch, level });
        const down = recalculateCharacter({ ...up, level: 1 });
        expect(slot(down, `${id}-impulse`).value).toBe('flying-flame');
        expect(down.feats).toEqual(up.feats);
    });

    it.each(['single', 'dual'] as const)('%s gate has two granted impulses plus one ordinary class feat, before class training', mode => {
        const ch = make({ kineticistGateMode: mode, classSpecializationId: mode === 'single' ? gate('air') : [gate('air'), gate('earth')] });
        const rows = sections(ch)[0].choices;
        const start = rows.findIndex(r => r.id === 'class');
        const expected = ['kinetic-gate-mode', 'kinetic-gate-element-0', ...(mode === 'dual' ? ['kinetic-gate-element-1'] : []), 'kinetic-gate-impulse-0', 'kinetic-gate-impulse-1'];
        expect(rows.slice(start + 1, start + 1 + expected.length).map(r => r.id)).toEqual(expected);
        expect(rows.filter(r => r.type === 'classFeat')).toHaveLength(1);
        expect(getKineticistPlanChoices(ch, labels).filter(s => s.id === `kinetic-gate-impulse-0` || s.id === `kinetic-gate-impulse-1`)).toHaveLength(2);
        const thresholds = getKineticistPlanChoices(ch, labels).filter(s => /^kinetic-threshold-\d+$/.test(s.id));
        expect(thresholds.map(s => s.level)).toEqual([5, 9, 13, 17]);
        expect(thresholds.every(s => s.options.map(o => o.label).join() === 'Expand the Portal,Fork the Path')).toBe(true);
    });

    it('excludes generic impulses, restricts Fork to its new element and allows Expand composites only with all elements', () => {
        let ch = make({ level: 9, classSpecializationId: [gate('air'), gate('earth')], kineticistGateMode: 'dual', kineticistJunctions: { 9: { choice: 'expand_the_portal' } } });
        const expand = slot(ch, 'kinetic-threshold-9-impulse').options.map(o => getFeatById(o.value)!);
        expect(expand.some(f => f.traits.includes('composite'))).toBe(true);
        expect(expand.some(f => f.id === 'command-elemental')).toBe(false);
        expect(expand.every(f => f.traits.some(t => ['air', 'earth'].includes(t)))).toBe(true);
        ch = slot(ch, 'kinetic-threshold-5').select(ch, 'fork_the_path');
        expect(slot(ch, 'kinetic-threshold-5-element').options.some(o => o.value === gate('air'))).toBe(false);
        ch = slot(ch, 'kinetic-threshold-5-element').select(ch, gate('fire'));
        expect(slot(ch, 'kinetic-threshold-5-impulse').options.every(o => {
            const feat = getFeatById(o.value)!;
            return feat.traits.includes('fire') && !feat.traits.includes('composite') && feat.level <= 5;
        })).toBe(true);
    });

    it('offers another class feat only after all valid Expand impulses are already owned', () => {
        const impulses = getFeats().filter(f => f.level <= 5 && f.category === 'class' && f.traits.includes('impulse') && f.traits.includes('air') && !f.traits.includes('composite'));
        const ch = make({ level: 5, classSpecializationId: gate('air'), kineticistJunctions: { 5: { choice: 'expand_the_portal' } },
            feats: impulses.map(f => ({ featId: f.id, level: 1, source: 'class', slotType: 'class' })) });
        const options = slot(ch, 'kinetic-threshold-5-impulse').options;
        expect(options.length).toBeGreaterThan(0);
        expect(options.some(o => !getFeatById(o.value)!.traits.includes('impulse'))).toBe(true);
        expect(options.every(o => getFeatById(o.value)!.level <= 5)).toBe(true);
    });

    it('migrates reversed dual impulses by element and preserves raw IDs and subchoices', () => {
        const ch = make({ classSpecializationId: [gate('air'), gate('earth')], feats: [
            { featId: getFeatById('armor-in-earth')!.rawId!, level: 1, source: 'class', slotType: 'impulse', choices: ['saved'] },
            { featId: 'aerial-boomerang', level: 1, source: 'class', slotType: 'impulse' },
        ] });
        const before = JSON.stringify(ch);
        const migrated = migrateKineticistPlanChoices(ch);
        expect(slot(migrated, 'kinetic-gate-impulse-0').value).toBe('aerial-boomerang');
        expect(slot(migrated, 'kinetic-gate-impulse-1').value).toBe('armor-in-earth');
        expect(migrated.feats[0].choices).toEqual(['saved']);
        expect(migrated.feats[0].featId).toBe(ch.feats[0].featId);
        expect(JSON.stringify(ch)).toBe(before);
        expect(migrateKineticistPlanChoices(migrated)).toBe(migrated);
    });

    it('replaces only incompatible starting impulses on a gate edit', () => {
        const ch = make({ classSpecializationId: gate('air'), feats: [
            { featId: 'aerial-boomerang', level: 1, source: 'class', slotType: 'impulse' },
            { featId: 'air-cushion', level: 1, source: 'class', slotType: 'impulse' },
            { featId: 'weapon-infusion', level: 1, source: 'class', slotType: 'class' },
        ], kineticistJunctions: { 9: { choice: 'fork_the_path', newElementGateId: gate('fire'), newElementImpulseId: 'flying-flame' } } });
        const changed = slot(ch, 'kinetic-gate-element-0').select(ch, gate('earth'));
        expect(changed.feats.filter(f => f.level === 1).map(f => f.featId)).toEqual(['weapon-infusion']);
        expect(changed.kineticistJunctions?.baseJunctions).toEqual(['earth_impulse_junction']);
        expect(changed.kineticistJunctions?.[9]).toEqual(ch.kineticistJunctions?.[9]);
        expect(ch.feats).toHaveLength(3);
    });

    it('restores field-only threshold impulses, repairs skill grants and ignores future gates and effects until leveled up', () => {
        const ch = make({ classSpecializationId: gate('air'), kineticistJunctions: {
            5: { choice: 'fork_the_path', newElementGateId: gate('wood'), newElementImpulseId: 'timber-sentinel' },
            9: { choice: 'expand_the_portal', junctionIds: ['wood_gate_skill_junction'] },
        } });
        const down = recalculateCharacter(ch);
        expect(getKineticistElements(down)).toEqual(['air']);
        expect(getKineticistElements(down, 5)).toEqual(['air', 'wood']);
        expect(down.skills.find(s => s.name === 'Survival')?.proficiency).toBe('untrained');
        const up = recalculateCharacter({ ...down, level: 9 });
        expect(up.skills.find(s => s.name === 'Survival')?.proficiency).toBe('trained');
        expect(up.feats).toEqual(down.feats);
        expect(up.kineticistJunctions).toEqual(down.kineticistJunctions);
        expect(up.feats.find(f => f.planChoiceId === 'kinetic-threshold-5-impulse')?.featId).toBe('timber-sentinel');
        const terrain = up.feats.find(f => f.featId === 'terrain-expertise')!;
        expect(terrain.choiceMap?.terrain).toBe('forest');
        expect(getFeatPlanChoices(up, labels).some(s => s.parentId === `feat-${up.feats.indexOf(terrain)}`)).toBe(false);
        expect(migrateKineticistPlanChoices(up)).toBe(up);
    });

    it('replaces overlapping skill-junction training at its threshold and preserves it below that level', () => {
        let ch = recalculateCharacter(make({ classSpecializationId: gate('air'), manualSkillTraining: ['Stealth'],
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] } } }));
        const replacement = slot(ch, 'kinetic-threshold-5-skill');
        expect(replacement.level).toBe(5);
        expect(replacement.parentId).toBe('kinetic-threshold-5-junction');
        expect(replacement.options.some(o => o.value === 'Stealth' || o.value === 'Nature')).toBe(false);
        expect(replacement.options.some(o => o.value === 'Arcana')).toBe(true);
        ch = replacement.select(ch, 'Arcana');
        expect(ch.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        const up = recalculateCharacter({ ...ch, level: 5 });
        expect(up.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
        expect(up.feats.some(f => f.featId === 'experienced-smuggler' && f.level === 5)).toBe(true);
        expect(slot(up, 'kinetic-threshold-5-junction').select(up, 'air_gate_skill_junction')).toBe(up);
        const down = recalculateCharacter({ ...up, level: 1 });
        expect(down.kineticistJunctions).toEqual(up.kineticistJunctions);
        expect(slot(down, 'kinetic-threshold-5-skill').value).toBe('Arcana');
        expect(down.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        expect(ch.manualSkillTraining).toEqual(['Stealth']);

        const changed = slot(up, 'kinetic-threshold-5-junction').select(up, 'air_gate_aura_junction');
        expect(slot(changed, 'kinetic-threshold-5-skill')).toBeUndefined();
        expect(changed.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        expect(changed.feats.some(f => f.featId === 'experienced-smuggler')).toBe(false);
    });

    it('does not offer replacement training for a skill first trained by this junction or a later increase', () => {
        const ch = recalculateCharacter(make({ level: 9, classSpecializationId: gate('air'), skillIncreases: { 7: 'Stealth' },
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice: 'Arcana' } } }));
        expect(slot(ch, 'kinetic-threshold-5-skill')).toBeUndefined();
        expect(ch.skills.find(s => s.name === 'Stealth')?.proficiency).toBe('expert');
        expect(ch.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        const earlier = recalculateCharacter({ ...ch, skillIncreases: { 3: 'Stealth' } });
        expect(slot(earlier, 'kinetic-threshold-5-skill')).toBeDefined();
        expect(earlier.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
    });

    it('counts earlier junction training when two elements grant the same skill', () => {
        const ch = recalculateCharacter(make({ level: 9, kineticistGateMode: 'dual', classSpecializationId: [gate('earth'), gate('water')],
            kineticistJunctions: {
                5: { choice: 'expand_the_portal', junctionIds: ['earth_gate_skill_junction'] },
                9: { choice: 'expand_the_portal', junctionIds: ['water_gate_skill_junction'], skillChoice: 'Arcana' },
            } }));
        expect(slot(ch, 'kinetic-threshold-5-skill')).toBeUndefined();
        expect(slot(ch, 'kinetic-threshold-9-skill').options.some(o => o.value === 'Athletics')).toBe(false);
        expect(ch.skills.find(s => s.name === 'Athletics')?.proficiency).toBe('trained');
        expect(ch.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
        const down = recalculateCharacter({ ...ch, level: 5 });
        expect(down.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        expect(slot(down, 'kinetic-threshold-9-skill').value).toBe('Arcana');
    });

    it('allows a named Lore as replacement training without training the generic Lore placeholder', () => {
        let ch = recalculateCharacter(make({ level: 5, classSpecializationId: gate('air'), manualSkillTraining: ['Stealth'],
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] } } }));
        ch = slot(ch, 'kinetic-threshold-5-skill').select(ch, 'Lore');
        ch = slot(ch, 'kinetic-threshold-5-lore').select(ch, 'Elemental Planes');
        // The row is named as every other Lore («Lore: X», only the saved form of the junction, was never shown on the sheet)
        expect(ch.skills.find(s => s.name === 'Elemental Planes Lore')?.proficiency).toBe('trained');
        expect(ch.skills.some(s => s.name === 'Lore')).toBe(false);
        expect(slot(ch, 'kinetic-threshold-5-skill').select(ch, 'Lore')).toBe(ch);
        const down = recalculateCharacter({ ...ch, level: 1 });
        expect(down.skills.some(s => /elemental planes/i.test(s.name))).toBe(false);
        expect(slot(down, 'kinetic-threshold-5-lore').value).toBe('Elemental Planes');
    });

    it('confirming the same Fork element retains its impulse and bilingual labels resolve', () => {
        const ch = make({ classSpecializationId: gate('air'), kineticistJunctions: { 5: { choice: 'fork_the_path', newElementGateId: gate('fire'), newElementImpulseId: 'flying-flame' } } });
        expect(slot(ch, 'kinetic-threshold-5-element').select(ch, gate('fire'))).toBe(ch);
        const expanded = { ...ch, manualSkillTraining: ['Stealth'], kineticistJunctions: { 5: { choice: 'expand_the_portal' as const, junctionIds: ['air_gate_skill_junction'] } } };
        for (const dictionary of [en, italian]) {
            getKineticistPlanChoices(expanded, { ...labels, t: key => dictionary[key] || key }).forEach(s => {
                expect(s.label).not.toMatch(/^(kineticist|builder)\./);
                s.options.forEach(o => expect(o.label).not.toMatch(/kineticist\.|traits\./));
            });
        }
    });
});

describe('Kineticist gate mode previews in Italian', () => {
    it('descriptions of Portale singolo / Doppio portale are Italian, English stays unchanged', () => {
        const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (o: { name: string; nameIt?: string }) => o.nameIt || o.name };
        const modes = getKineticistPlanChoices(make(), labelsIt).find(s => s.id === 'kinetic-gate-mode')!.options;
        const single = modes.find(o => o.value === 'single')!;
        const dual = modes.find(o => o.value === 'dual')!;
        expect(single.label).toBe('Portale singolo');
        expect(dual.label).toBe('Doppio portale');
        expect(single.description).toContain('Punti Ferita temporanei');
        expect(single.description).not.toContain('temporary Hit Points');
        expect(dual.description).toContain('condotto armonioso');
        expect(dual.description).not.toContain('harmonious conduit');
        expect(modes.every(o => o.description?.includes('portale cinetico'))).toBe(true);
    });
});

describe('Kineticist junction previews in Italian (QA giro I, 11b)', () => {
    const itLabels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (o: { name: string; nameIt?: string }) => o.nameIt || o.name };
    const ENGLISH_LEFTOVER = /When you gain|gate junction|status bonus|critical blast|elemental resistance|aura junction|skill junction|impulse junction|Kinetic aura|@UUID|\bfoot\b|\bfeet\b|\bthe target\b/i;

    it('every junction of every element (opzioni e descrizione dello slot) is Italian, distances in metres', () => {
        for (const element of ['air', 'earth', 'fire', 'metal', 'water', 'wood']) {
            const ch = make({ level: 5, kineticistGateMode: 'single', classSpecializationId: gate(element),
                kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: [`${element}_gate_aura_junction`] } } });
            const junctionSlot = getKineticistPlanChoices(ch, itLabels).find(s => s.id === 'kinetic-threshold-5-junction')!;
            expect(junctionSlot.options.length, element).toBeGreaterThan(0);
            for (const option of junctionSlot.options) {
                const text = option.description || '';
                expect(text, `${element}: ${option.value}`).toContain('Quando ottieni una giunzione del portale');
                expect(text, `${element}: ${option.value}`).not.toMatch(ENGLISH_LEFTOVER);
                expect(text, `${element}: ${option.value}`).not.toMatch(/\b\d+\s*ft\b|\b\d+-foot\b/);
            }
            expect(junctionSlot.description, element).not.toMatch(ENGLISH_LEFTOVER);
        }
    });

    it('la giunzione aura dell\'aria mostra +3 m (non +10-foot) e l\'inglese resta invariato', () => {
        const ch = make({ level: 5, kineticistGateMode: 'single', classSpecializationId: gate('air'), kineticistJunctions: { 5: { choice: 'expand_the_portal' } } });
        const aura = getKineticistPlanChoices(ch, itLabels).find(s => s.id === 'kinetic-threshold-5-junction')!.options.find(o => o.value === 'air_gate_aura_junction')!;
        expect(aura.description).toContain('bonus di status di +3 m');
        expect(slot(ch, 'kinetic-threshold-5-junction').options.find(o => o.value === 'air_gate_aura_junction')!.description).toContain('When you gain a gate junction');
    });
});

describe('Kineticist element previews in Italian (QA-M2 bug 1)', () => {
    it('Elemento 1/2 option descriptions are fully Italian for the six elements, English unchanged', () => {
        const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (o: { name: string; nameIt?: string }) => o.nameIt || o.name };
        const ch = make({ kineticistGateMode: 'single', classSpecializationId: gate('air') });
        const options = getKineticistPlanChoices(ch, labelsIt).find(s => s.id === 'kinetic-gate-element-0')!.options;
        expect(options.map(o => o.label)).toEqual(expect.arrayContaining(['Aria', 'Terra', 'Fuoco', 'Metallo', 'Acqua', 'Legno']));
        for (const option of options) {
            const text = option.description || '';
            expect(text).toContain('Giunzione del Portale');
            expect(text).toContain('Colpo critico');
            expect(text).toContain('Resistenza elementale');
            expect(text).toContain('Giunzione impulso');
            expect(text).toContain('Giunzione aura');
            expect(text).toContain('Giunzione abilità');
            expect(text).not.toMatch(/Junction|Critical Blast|Elemental Resistance|@UUID|athletics|Push the target|Before or after/);
        }
        expect(options.find(o => o.label === 'Legno')!.description).toContain('Immobilizzato');
        const english = getKineticistPlanChoices(ch, labels).find(s => s.id === 'kinetic-gate-element-0')!.options;
        expect(english.every(o => o.description?.includes('Gate Junction'))).toBe(true);
    });
});
