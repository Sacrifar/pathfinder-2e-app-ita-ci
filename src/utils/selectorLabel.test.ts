import { describe, it, expect } from 'vitest';
import { formatSelector } from './selectorLabel';
import { it as itDict } from '../i18n/it';

const t = (k: string) => (itDict as Record<string, string>)[k] ?? k;

describe('formatSelector', () => {
    it("'skill-*' (Continuous Flair) reads as every skill, '*' as every roll, never a raw asterisk", () => {
        expect(formatSelector('skill-*', { t })).toBe('Tutte le abilità');
        expect(formatSelector('*', { t })).toBe('Tutti i tiri');
    });
});
