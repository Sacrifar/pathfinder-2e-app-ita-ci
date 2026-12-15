import { describe, it, expect } from 'vitest';
import * as deities from './deities';
import * as deityTranslations from './deityTranslations';

describe('descrizione lunga delle divinità', () => {
    it('non è più caricata né esposta (né in italiano né in inglese)', () => {
        expect('loadDeityDescriptions' in deities).toBe(false);
        expect('getDeityDescription' in deityTranslations).toBe(false);
    });
});
