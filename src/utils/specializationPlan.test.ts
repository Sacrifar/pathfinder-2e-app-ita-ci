import { describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes, ancestries, getFeatById } from '../data';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { en } from '../i18n/en';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { migrateFeatPlanChoices } from './featChoiceMigration';
import { migrateKineticistPlanChoices } from './kineticistPlanMigration';
import { recalculateCharacter } from './characterRecalculator';

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (o: { name: string }) => o.name };
const make = (name: string, patch: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(),
    classId: classes.find(c => c.name === name)!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...patch });
const gates = (ch: Character) => getSpecializationsForClass(ch.classId)[0].options;
const slot = (ch: Character, id: string) => getKineticistPlanChoices(ch, labels).find(o => o.id === id)!;

describe('specialization plan routes shared by desktop and mobile', () => {
    it.each(['Kineticist', 'Wizard', 'Animist', 'Necromancer', 'Sorcerer', 'Magus'])('%s routes each specialization row to its own plan slot', name => {
        const character = make(name);
        const openPlan = vi.fn();
        const openLegacy = vi.fn();
        const sections = buildLevelSections({ character, ...labels, choiceSummary: () => '',
            ancestryName: '', className: name, secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedBackground: undefined,
            // Routing must depend on character data, even before display metadata is available.
            selectedClass: undefined, onOpenSelection: openLegacy, openChoiceModal: vi.fn(), onOpenPlanChoice: openPlan });
        const rows = sections.flatMap(s => s.choices);
        expect(rows.some(r => r.type === 'classSpecialization')).toBe(false);
        const ids = name === 'Kineticist' ? ['kinetic-gate-mode'] : name === 'Wizard' ? ['wizard-school', 'wizard-thesis']
            : name === 'Animist' ? ['animist-practice'] : name === 'Necromancer' ? ['necromancer-fatalMethod', 'necromancer-grimFascination'] : ['classSpecialization'];
        for (const id of ids) {
            const row = rows.find(r => r.id === id)!;
            expect(row.parentId).toBe('class');
            expect(rows.indexOf(row)).toBeGreaterThan(rows.findIndex(r => r.id === 'class'));
            row.onClick();
            expect(openPlan.mock.calls[openPlan.mock.calls.length - 1]?.[0].id).toBe(id);
        }
        expect(openLegacy).not.toHaveBeenCalled();
    });

    it('inserts subclass subchoices before unrelated class-training siblings', () => {
        const character = make('Investigator', { classSpecializationId: 'method_esoterica' });
        const rows = buildLevelSections({ character, ...labels, choiceSummary: () => '',
            ancestryName: '', className: 'Investigator', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
            onOpenSelection: vi.fn(), openChoiceModal: vi.fn(), onOpenPlanChoice: vi.fn() })[0].choices;
        const parent = rows.findIndex(r => r.id === 'classSpecialization');
        expect(rows.slice(parent + 1, parent + 4).map(r => r.id)).toEqual(['esoterica-skill', 'esoterica-divine', 'esoterica-occult']);
        expect(rows.findIndex(r => r.id === 'skillTraining')).toBeGreaterThan(parent + 3);
    });

    it('waits for gate mode before exposing element and impulse child slots', () => {
        const ch = make('Kineticist');
        expect(slot(ch, 'kinetic-gate-mode').value).toBe('');
        expect(getKineticistPlanChoices(ch, labels).filter(s => s.level === 1)).toHaveLength(1);
        const single = slot(ch, 'kinetic-gate-mode').select(ch, 'single');
        expect(getKineticistPlanChoices(single, labels).filter(s => s.id.startsWith('kinetic-gate-element'))).toHaveLength(1);
        expect(getKineticistPlanChoices(single, labels).filter(s => s.id.startsWith('kinetic-gate-impulse'))).toHaveLength(0);
        const withElement = slot(single, 'kinetic-gate-element-0').select(single, gates(single)[0].id);
        expect(getKineticistPlanChoices(withElement, labels).filter(s => s.parentId === 'kinetic-gate-mode').map(s => s.id))
            .toEqual(['kinetic-gate-element-0', 'kinetic-gate-impulse-0', 'kinetic-gate-impulse-1']);
    });

    it('supports choosing the second dual element and impulse first, without mutation or slot swapping', () => {
        const ch = make('Kineticist', { kineticistGateMode: 'dual', classSpecializationId: [] });
        const original = JSON.stringify(ch);
        const second = slot(ch, 'kinetic-gate-element-1').select(ch, gates(ch)[1].id);
        expect(second.classSpecializationId).toEqual(['', gates(ch)[1].id]);
        expect(JSON.stringify(ch)).toBe(original);
        const impulse = slot(second, 'kinetic-gate-impulse-1');
        const picked = impulse.select(second, impulse.options[0].value);
        expect(slot(picked, 'kinetic-gate-impulse-0')).toBeUndefined();
        expect(slot(picked, 'kinetic-gate-impulse-1').value).toBe(impulse.options[0].value);
        const withFirst = slot(picked, 'kinetic-gate-element-0').select(picked, gates(ch)[0].id);
        expect(slot(withFirst, 'kinetic-gate-impulse-0').value).toBe('');
        expect(slot(withFirst, 'kinetic-gate-element-0').options.some(o => o.value === gates(ch)[1].id)).toBe(false);
        expect(slot(withFirst, 'kinetic-gate-impulse-0').options.every(o => getFeatById(o.value)!.traits.includes('air'))).toBe(true);
        expect(slot(withFirst, 'kinetic-gate-impulse-1').value).toBe(impulse.options[0].value);
    });

    it.each(['single', 'dual'] as const)('migrates legacy %s gates and future impulses immutably and idempotently', mode => {
        const ch = make('Kineticist');
        const ids = gates(ch).slice(0, 2).map(g => g.id);
        ch.classSpecializationId = mode === 'single' ? ids[0] : ids;
        ch.kineticistJunctions = { 9: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'] } };
        ch.feats = [
            { featId: 'aerial-boomerang', source: 'class', slotType: 'impulse', level: 1, choices: ['legacy'] },
            { featId: 'air-cushion', source: 'class', slotType: 'impulse', level: 9 },
            { featId: 'aerial-boomerang', source: 'class', slotType: 'class', level: 9 },
        ];
        const original = JSON.stringify(ch);
        const migrated = migrateKineticistPlanChoices(ch);
        expect(migrated.kineticistGateMode).toBe(mode);
        expect(migrated.classSpecializationId).toEqual(ch.classSpecializationId);
        expect(migrated.feats.slice(0, ch.feats.length).map(f => f.featId)).toEqual(ch.feats.map(f => f.featId));
        expect(migrated.feats.slice(ch.feats.length)).toEqual([expect.objectContaining({ featId: 'experienced-smuggler', level: 9, grantedBy: 'kineticist-junction-9' })]);
        expect(migrated.feats[0].choices).toEqual(['legacy']);
        expect(migrated.kineticistJunctions?.[9].newElementImpulseId).toBe('air-cushion');
        expect(migrateKineticistPlanChoices(migrated)).toBe(migrated);
        expect(JSON.stringify(ch)).toBe(original);
        const down = recalculateCharacter(migrated);
        const up = recalculateCharacter({ ...down, level: 9 });
        expect(up.feats).toEqual(down.feats);
        expect(up.kineticistJunctions).toEqual(down.kineticistJunctions);
    });

    it('keeps future thresholds and normal class feats when another threshold is replaced', () => {
        let ch = make('Kineticist', { level: 1 });
        ch = { ...ch, classSpecializationId: gates(ch)[0].id, kineticistJunctions: {
            5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], newElementImpulseId: 'air-cushion' },
            9: { choice: 'fork_the_path', newElementGateId: gates(ch)[1].id, newElementImpulseId: 'armor-in-earth' },
        }, feats: [
            { featId: 'air-cushion', source: 'class', slotType: 'impulse', level: 5 },
            { featId: 'armor-in-earth', source: 'class', slotType: 'impulse', level: 9 },
            { featId: 'aerial-boomerang', source: 'class', slotType: 'class', level: 5 },
        ] };
        const picked = slot(ch, 'kinetic-threshold-5').select(ch, 'fork_the_path');
        expect(picked.level).toBe(1);
        expect(picked.feats.some(f => f.featId === 'air-cushion')).toBe(false);
        expect(picked.feats.some(f => f.featId === 'aerial-boomerang')).toBe(true);
        expect(picked.feats.some(f => f.featId === 'armor-in-earth')).toBe(true);
        expect(picked.kineticistJunctions?.[9]).toEqual(ch.kineticistJunctions?.[9]);
        expect(getKineticistPlanChoices(picked, labels).filter(s => s.parentId === 'kinetic-threshold-5').map(s => s.id))
            .toEqual(['kinetic-threshold-5-element']);
        const withElement = slot(picked, 'kinetic-threshold-5-element').select(picked, gates(picked)[2].id);
        expect(getKineticistPlanChoices(withElement, labels).filter(s => s.parentId === 'kinetic-threshold-5').map(s => s.id))
            .toEqual(['kinetic-threshold-5-element', 'kinetic-threshold-5-impulse']);
        expect(withElement.feats.some(f => f.featId === 'aerial-boomerang')).toBe(true);
        expect(withElement.feats.some(f => f.featId === 'armor-in-earth')).toBe(true);
        expect(withElement.kineticistJunctions?.[9]).toEqual(ch.kineticistJunctions?.[9]);
    });


    it('editing a migrated junction retains its saved impulse and all feat subchoices', () => {
        let ch = make('Kineticist', { level: 5 });
        ch = { ...ch, classSpecializationId: gates(ch)[0].id,
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_aura_junction'] } },
            feats: [{ featId: 'air-cushion', source: 'class', slotType: 'impulse', level: 5, choices: ['saved'] }] };
        const changed = slot(ch, 'kinetic-threshold-5-junction').select(ch, 'air_gate_critical_blast');
        expect(changed.feats.find(f => f.featId === 'air-cushion')?.choices).toEqual(['saved']);
        expect(slot(changed, 'kinetic-threshold-5-impulse').value).toBe('air-cushion');
    });

    it('dual gates can choose an impulse junction at a later Expand slot', () => {
        let ch = make('Kineticist', { level: 5, kineticistGateMode: 'dual' });
        ch = { ...ch, classSpecializationId: gates(ch).slice(0, 2).map(g => g.id),
            kineticistJunctions: { 5: { choice: 'expand_the_portal' } } };
        expect(slot(ch, 'kinetic-threshold-5-junction').options.some(o => o.value === 'air_impulse_junction')).toBe(true);
        const single = slot(ch, 'kinetic-gate-mode').select(ch, 'single');
        expect(slot(single, 'kinetic-threshold-5-junction').options.some(o => o.value === 'air_impulse_junction')).toBe(false);
    });

    it('preserves both Wizard options from a legacy array when either child is edited', () => {
        const ch = make('Wizard');
        const types = getSpecializationsForClass(ch.classId);
        const old = { ...ch, classSpecializationId: [types[0].options[0].id, types[1].options[0].id] };
        const migrated = migrateFeatPlanChoices(old);
        const slots = getFeaturePlanChoices(migrated, labels);
        expect(slots.find(s => s.id === 'wizard-school')!.value).toBeTruthy();
        const thesis = slots.find(s => s.id === 'wizard-thesis')!.value;
        expect(thesis).toBeTruthy();
        const school = slots.find(s => s.id === 'wizard-school')!;
        const changed = school.select(migrated, school.options[1].value);
        expect(changed.wizardArcaneThesis).toBe(thesis);
        expect(migrated.classSpecializationId).toEqual(old.classSpecializationId);
    });
});
