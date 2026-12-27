import { describe, it, expect } from 'vitest';
import { isBlankCharacter } from './blankCharacter';

describe('isBlankCharacter', () => {
    it('is blank with nothing chosen, whatever the name', () => {
        expect(isBlankCharacter({ ancestryId: '', classId: '', backgroundId: '' })).toBe(true);
        expect(isBlankCharacter({} as never)).toBe(true);
    });
    it('is not blank once an ancestry, class or background is chosen', () => {
        expect(isBlankCharacter({ ancestryId: 'a', classId: '', backgroundId: '' })).toBe(false);
        expect(isBlankCharacter({ ancestryId: '', classId: 'c', backgroundId: '' })).toBe(false);
        expect(isBlankCharacter({ ancestryId: '', classId: '', backgroundId: 'b' })).toBe(false);
    });
});
