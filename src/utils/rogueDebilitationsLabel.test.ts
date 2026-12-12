import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { localizeSourceName } from './sourceNameLabel';
import { getDebilitatingStrikeModifiers, getRogueClassDC } from './rogueDebilitations';

/** QA-insieme F-8: la spunta sull'arma mostra il nome della debilitazione (e la CD) anche in inglese, come in italiano. */
const rogue = (deb: string[], featIds: string[] = []): Character => ({
    ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!,
    classSpecializationId: 'racket_thief', rogueDebilitations: deb,
    feats: featIds.map(featId => ({ featId, level: 10, source: 'class' as const, slotType: 'class' as const })),
});

describe('F-8: etichetta di Colpo Debilitante sull\'arma', () => {
    it('inglese: il nome mostrato (source) porta la debilitazione, non solo «Debilitating Strike»', () => {
        const [m] = getDebilitatingStrikeModifiers(rogue(['enfeebled']));
        expect(localizeSourceName(m.source, 'en')).toBe('Debilitating Strike: Enfeebled 1');
        expect(m.sourceIt).toBe('Colpo Debilitante: Infiacchito 1');
    });

    it('inglese: Critical Debilitation mostra anche la CD di classe', () => {
        const c = rogue(['critical'], ['critical-debilitation']);
        const [m] = getDebilitatingStrikeModifiers(c);
        const dc = getRogueClassDC(c);
        expect(dc).toBeGreaterThan(0);
        // inglese «DC», italiano «CD»
        expect(localizeSourceName(m.source, 'en')).toContain(`(DC ${dc})`);
        expect(localizeSourceName(m.source, 'en')).not.toContain('(CD ');
        expect(localizeSourceName(m.source, 'en')).toContain('Slowed 1');
        expect(m.sourceIt).toContain(`(CD ${dc})`);
        expect(m.sourceIt).not.toContain('(DC ');
    });
});
