import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { getSpecializationsForClass } from './classSpecializations';
import { getClassFeatureNameIt } from './classFeatureNamesIt';

// E9b / QA v4 L-1: the options of the Inventor's Innovation choice were shown in English in the Italian UI.
const INNOVATIONS: Record<string, string> = {
    'Armor Innovation': 'Innovazione Armatura',
    'Construct Innovation': 'Innovazione Costrutto',
    'Weapon Innovation': 'Innovazione Arma',
    'Light Mortar Innovation': 'Innovazione Mortaio Leggero',
};

describe('Inventor innovations have an Italian name', () => {
    it('class feature names', () => {
        for (const [en, itName] of Object.entries(INNOVATIONS)) expect(getClassFeatureNameIt(en), en).toBe(itName);
    });
    it('the specialization options of the Inventor carry the Italian name (nameIt)', () => {
        const inventor = classes.find(c => c.name === 'Inventor')!;
        const options = getSpecializationsForClass(inventor.id).flatMap(t => t.options);
        for (const [en, itName] of Object.entries(INNOVATIONS)) {
            const opt = options.find(o => o.name === en);
            expect(opt, en).toBeDefined();
            expect(opt!.nameIt, en).toBe(itName);
        }
    });
});
