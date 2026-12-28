import { describe, it, expect } from 'vitest';
import { getDeities, getDeityById } from './deities';
import { DOMAINS, getDeityDomainIds } from '../utils/clericDomainSystem';
import type { Character } from '../types/character';

describe('deities (Foundry pack)', () => {
    it('loads every deity with a unique id', () => {
        const all = getDeities();
        expect(all.length).toBeGreaterThan(400);
        expect(new Set(all.map(d => d.id)).size).toBe(all.length);
    });

    it('uses only known remaster domain ids', () => {
        const unknown = getDeities().flatMap(d => [...d.domains, ...(d.alternateDomains || [])]).filter(id => !DOMAINS[id]);
        expect(unknown).toEqual([]);
    });

    it('resolves ids, Foundry _ids and legacy ids', () => {
        const abadar = getDeityById('deity-abadar');
        expect(abadar?.font).toBe('both');
        expect(abadar?.skill?.name).toBe('Society');
        expect(abadar?.favoredWeapon?.id).toBe('crossbow');
        expect(getDeityById('d56paSkcwvll2OhR')).toBe(abadar);
        expect(getDeityById('deity-ercil')?.name).toBe('Erastil');
        expect(getDeityById('deity-asmodeus')?.nameIt).toBe('Asmodeo');
    });

    it('offers primary then alternate domains to the cleric', () => {
        const c = { deityId: 'deity-abadar' } as Character;
        expect(getDeityDomainIds(c)).toEqual(['cities', 'earth', 'travel', 'wealth', 'creation', 'duty', 'metal', 'toil']);
    });
});
