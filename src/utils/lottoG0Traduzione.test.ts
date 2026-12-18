import { describe, it, expect } from 'vitest';
import { it as itDict } from '../i18n/it';
import { localizeTrait } from './traitLabel';

describe('lotto G0 · B9: il tratto kineticist in italiano', () => {
    it('i tag dei talenti e degli impulsi mostrano «Cineticista» (glossario), non «Cinetico»', () => {
        const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
        expect(localizeTrait('kineticist', 'it', t)).toBe('Cineticista');
    });
});
