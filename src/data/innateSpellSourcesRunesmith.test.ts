import { describe, it, expect } from 'vitest';
import { getInnateSpellsFromSource } from './innateSpellSources';

describe('Runesmith innate spell feats', () => {
    it('Writing On the Wall: Embed Message at half level rounded up, chosen tradition', () => {
        const at = (level: number, tradition = 'occult') =>
            getInnateSpellsFromSource('v2MEJI6jEchstnMN', 'feat', undefined, { level, choiceMap: { tradition } });
        expect(at(4)[0]).toMatchObject({ spellId: 'eIQ86FOXK34HiNLs', heightenedRank: 2, tradition: 'occult', maxUses: 1 });
        expect(at(9)[0].heightenedRank).toBe(5);
        expect(at(20)[0].heightenedRank).toBe(10);
    });
    it('Maze of Runes: Quandary rank follows level', () => {
        const s = getInnateSpellsFromSource('dyapTyfHVQ4n8kRn', 'feat', undefined, { level: 17 });
        expect(s[0]).toMatchObject({ spellId: 'Oj1PJBMQD9vuwCv7', heightenedRank: 9 });
        expect(getInnateSpellsFromSource('dyapTyfHVQ4n8kRn', 'feat', undefined, { level: 16 })[0].heightenedRank).toBe(8);
    });
    it('Backup Runic Enhancement: Sigil at will + chosen once per day spell', () => {
        const s = getInnateSpellsFromSource('R5TEEndpNd0kjP96', 'feat',
            { cantrip: 'AUctDF2fqPZN2w4W', enhancement: 'EE7Q5BHIrfWNCPtT' }, { level: 7, choiceMap: { tradition: 'divine' } });
        expect(s).toHaveLength(2);
        expect(s[0]).toMatchObject({ spellId: 'AUctDF2fqPZN2w4W', maxUses: 999, tradition: 'divine' });
        expect(s[1]).toMatchObject({ spellId: 'EE7Q5BHIrfWNCPtT', heightenedRank: 4, maxUses: 1 });
    });
});
