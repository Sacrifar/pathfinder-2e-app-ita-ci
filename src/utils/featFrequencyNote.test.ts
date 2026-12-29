import { describe, it, expect, beforeAll } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { featFrequencyNote } from './featFrequency';

const feat = (slug: string) => { const f = getFeats().find(x => x.id === slug)!; expect(f, slug).toBeDefined(); return f; };
const tIt = (k: string) => (italian as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const owned = (raw: boolean, level = 17): Character => ({
    ...createEmptyCharacter(), level, ancestryId: '972EkpJOPv9KkQIW',
    feats: [feat("cat's-luck"), feat('reliable-luck')].map((f, i) => ({ featId: raw ? (f.rawId || f.id) : f.id, level: i === 0 ? 1 : 17, source: 'ancestry', slotType: 'ancestry' })),
} as unknown as Character);

describe('nota «Frequenza» del dettaglio del talento posseduto (QA giro F, riga 9 desktop)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it.each([[false], [true]])('Cat\'s Luck con Reliable Luck: una volta all\'ora, con la fonte (rawId=%s)', (raw) => {
        expect(featFrequencyNote(owned(raw), feat("cat's-luck"), tIt, 'it')).toBe("Frequenza: una volta all'ora (Fortuna Affidabile)");
        expect(featFrequencyNote(owned(raw), feat("cat's-luck"), tEn, 'en')).toBe('Frequency: once per hour (Reliable Luck)');
    });

    it('Reliable Luck stesso, un talento non posseduto o senza Reliable Luck: nessuna nota', () => {
        expect(featFrequencyNote(owned(false), feat('reliable-luck'), tIt, 'it')).toBeNull();
        const without = { ...owned(false), feats: owned(false).feats.slice(0, 1) } as Character;
        expect(featFrequencyNote(without, feat("cat's-luck"), tIt, 'it')).toBeNull();
        expect(featFrequencyNote({ ...createEmptyCharacter(), level: 17 } as Character, feat("cat's-luck"), tIt, 'it')).toBeNull();
    });

    it('invariante del livello: sotto il livello di Reliable Luck non vale, risalendo torna', () => {
        expect(featFrequencyNote(owned(false, 16), feat("cat's-luck"), tIt, 'it')).toBeNull();
        expect(featFrequencyNote(owned(false, 17), feat("cat's-luck"), tIt, 'it')).not.toBeNull();
    });
});
