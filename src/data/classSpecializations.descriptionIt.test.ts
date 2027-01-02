import { describe, it, expect } from 'vitest';
import { CLASS_SPECIALIZATIONS_BY_NAME } from './classSpecializations';

// Italian descriptions of the class choices (shown in the choice modal and the specialization browser
// when the UI language is Italian). Every option must carry its own descriptionIt.
const CLASSES_WITH_ITALIAN_DESCRIPTIONS = [
    'Investigator', 'Bard', 'Druid', 'Inventor', 'Cleric', 'Barbarian', 'Sorcerer', 'Champion', 'Ranger', 'Rogue',
    'Oracle', 'Magus', 'Witch', 'Gunslinger', 'Swashbuckler', 'Alchemist', 'Psychic', 'Kineticist', 'Thaumaturge',
    'Wizard', 'Necromancer', 'Animist', 'Summoner',
];

describe('class specializations: Italian descriptions', () => {
    it.each(CLASSES_WITH_ITALIAN_DESCRIPTIONS)('%s: every option has a non-empty descriptionIt different from the English text', (className) => {
        const types = CLASS_SPECIALIZATIONS_BY_NAME[className];
        expect(types?.length).toBeGreaterThan(0);
        for (const type of types) {
            for (const option of type.options) {
                expect(option.descriptionIt, `${className}/${option.name}`).toBeTruthy();
                expect(option.descriptionIt, `${className}/${option.name}`).not.toBe(option.description);
            }
        }
    });

    it('Investigator methodologies, Bard muses, Druid orders and Inventor innovations are translated', () => {
        const names = (cls: string) => CLASS_SPECIALIZATIONS_BY_NAME[cls].flatMap(t => t.options).map(o => o.name);
        expect(names('Investigator')).toEqual(expect.arrayContaining(['Empiricism', 'Alchemical Sciences', 'Forensic Medicine', 'Interrogation']));
        expect(names('Bard')).toContain('Enigma');
        expect(names('Druid')).toContain('Animal Order');
        expect(names('Inventor')).toContain('Armor Innovation');
    });
});
