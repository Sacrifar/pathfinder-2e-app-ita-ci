import { describe, expect, it } from 'vitest';
import { localizedClassDcName } from './classDcName';

const list = [{ name: 'Animist', nameIt: 'Animista' }, { name: 'Fighter', nameIt: 'Guerriero' }, { name: 'Rogue' }];

describe('localizedClassDcName', () => {
    it('translates the stored English class name for an Italian viewer, whatever its case', () => {
        expect(localizedClassDcName('Animist', 'it', list)).toBe('Animista');
        expect(localizedClassDcName('fighter', 'it', list)).toBe('Guerriero');
    });
    it('keeps the name in English, for unknown classes and for classes without translation', () => {
        expect(localizedClassDcName('Animist', 'en', list)).toBe('Animist');
        expect(localizedClassDcName('Rogue', 'it', list)).toBe('Rogue');
        expect(localizedClassDcName('Class', 'it', list)).toBe('Class');
    });
    it('knows the real game data', () => {
        expect(localizedClassDcName('Animist', 'it')).not.toBe('');
    });
});
