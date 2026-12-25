// Combat Flexibility: i talenti temporanei salvati con lo slug o con l'_id Foundry sono lo stesso talento (featIdMatches).
// removeTemporaryFeat e isTemporaryFeat devono funzionare con l'altra forma dell'id, in entrambe le direzioni.
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getFeats } from '../data';
import { removeTemporaryFeat, isTemporaryFeat, canAddTemporaryFeat, syncTemporaryFeats, COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';

const fighterId = classes.find(c => c.name === 'Fighter')!.id;
const SLUG = 'exacting-strike';
const RAW = getFeats().find(f => f.id === SLUG)!.rawId!;

const withTemporary = (featId: string): Character => ({
    ...createEmptyCharacter(),
    classId: fighterId,
    level: 9,
    feats: [],
    fighterFlexibility: { temporaryFeats: [{ featId, level: 1, sourceDate: '2026-01-01T00:00:00.000Z' }], lastUpdateDate: '2026-01-01T00:00:00.000Z' },
} as Character);

describe('Combat Flexibility: slug e _id Foundry nei talenti temporanei', () => {
    it('i due id sono davvero diversi (altrimenti il test non prova nulla)', () => {
        expect(RAW).toBeTruthy();
        expect(RAW).not.toBe(SLUG);
    });

    it('isTemporaryFeat: temporaneo salvato con il rawId e chiesto con lo slug, e viceversa', () => {
        expect(isTemporaryFeat(withTemporary(RAW), SLUG)).toBe(true);
        expect(isTemporaryFeat(withTemporary(SLUG), RAW)).toBe(true);
        expect(isTemporaryFeat(withTemporary(RAW), RAW)).toBe(true);
        expect(isTemporaryFeat(withTemporary(SLUG), SLUG)).toBe(true);
        expect(isTemporaryFeat(withTemporary(SLUG), 'power-attack')).toBe(false);
    });

    it('removeTemporaryFeat: toglie il temporaneo anche con l\'altra forma dell\'id (rawId → slug e slug → rawId)', () => {
        expect(removeTemporaryFeat(withTemporary(RAW), SLUG).fighterFlexibility?.temporaryFeats).toEqual([]);
        expect(removeTemporaryFeat(withTemporary(SLUG), RAW).fighterFlexibility?.temporaryFeats).toEqual([]);
        expect(removeTemporaryFeat(withTemporary(SLUG), SLUG).fighterFlexibility?.temporaryFeats).toEqual([]);
        // un altro talento non viene toccato
        expect(removeTemporaryFeat(withTemporary(RAW), 'power-attack').fighterFlexibility?.temporaryFeats).toHaveLength(1);
    });

    it('rimosso il temporaneo con l\'altra forma, lo specchio in feats sparisce e la scelta torna possibile', () => {
        const removed = removeTemporaryFeat(withTemporary(RAW), SLUG);
        const synced = syncTemporaryFeats(removed);
        expect(synced.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE)).toHaveLength(0);
        expect(canAddTemporaryFeat(removed, RAW, 0)).toBe(true);
        expect(canAddTemporaryFeat(removed, SLUG, 0)).toBe(true);
    });
});
