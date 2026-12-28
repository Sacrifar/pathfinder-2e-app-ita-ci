import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { cleanGMMonster, isGMMonster, loadGMMonsters, monsterByteSize, normalizeGMMonster, saveGMMonsters } from './gmMonsterStorage';
import { _resetSafeStorageForTests } from './safeStorage';

describe('GM monster storage', () => {
    let stored: string | null;
    beforeEach(() => {
        stored = null;
        vi.stubGlobal('localStorage', {
            getItem: vi.fn(() => stored),
            setItem: vi.fn((_key: string, value: string) => { stored = value; }),
        });
    });
    afterEach(() => { vi.unstubAllGlobals(); _resetSafeStorageForTests(); });
    it('starts empty and round-trips every monster field', () => {
        expect(loadGMMonsters()).toEqual({ monsters: [], ok: true });
        const monster = { ...createGMMonster(), name: 'Guardian', nameIt: 'Guardiano', hp: 45,
            attacks: [{ name: 'Claw', bonus: 12, damage: '2d6+4 slashing', traits: 'agile' }],
            actions: [{ name: 'Guard', cost: 'reaction' as const, text: 'Trigger: an enemy moves.' }], spells: 'DC 20; rank 1: heal' };
        expect(saveGMMonsters([monster])).toBe(true);
        expect(loadGMMonsters()).toEqual({ monsters: [monster], ok: true });
    });
    it('validates the optional spellcasting field: a good one round-trips, a damaged one is dropped by normalizeGMMonster instead of crashing the stat block or failing the whole bestiary', () => {
        const good = { ...createGMMonster(), spellcasting: [{ tradition: 'arcane', kind: 'innate' as const, dc: 20, attack: 12,
            groups: [{ kind: 'rank' as const, rank: 2, spells: [{ name: 'Charm', times: 2, note: 'Evil Only' }] }] }] };
        expect(isGMMonster(good)).toBe(true);
        expect(saveGMMonsters([good])).toBe(true);
        expect(loadGMMonsters()).toEqual({ monsters: [good], ok: true });
        for (const spellcasting of [[{ tradition: 'arcane', kind: 'innate' }], 'text', [{ tradition: 'arcane', kind: 'weird', groups: [] }],
            [{ tradition: 'arcane', kind: 'innate', groups: [{ kind: 'rank', rank: 'x', spells: [] }] }],
            [{ tradition: 'arcane', kind: 'innate', groups: [{ kind: 'rank', rank: 1, spells: [{ name: 5 }] }] }]]) {
            const damaged = { ...createGMMonster(), spellcasting };
            expect(isGMMonster(damaged)).toBe(true);
            expect('spellcasting' in normalizeGMMonster(damaged as unknown as GMMonster)).toBe(false);
        }
        expect(normalizeGMMonster(good)).toBe(good);
    });
    it('a monster with a damaged spellcasting loads without the field and the other monsters stay', () => {
        const other = { ...createGMMonster(), id: 'other', name: 'Other' };
        const bad = { ...createGMMonster(), id: 'bad', name: 'Bad', spellcasting: { foo: 1 } };
        stored = JSON.stringify([other, bad]);
        const result = loadGMMonsters();
        expect(result.ok).toBe(true);
        expect(result.monsters.map(m => m.id)).toEqual(['other', 'bad']);
        expect('spellcasting' in result.monsters[1]).toBe(false);
        expect(result.monsters[1].name).toBe('Bad');
    });
    it('rejects invalid JSON, malformed nested fields and duplicate identifiers without writing', () => {
        const monster = createGMMonster();
        for (const raw of ['{', '{}', JSON.stringify([{ ...monster, attacks: [{ name: 'Claw' }] }]), JSON.stringify([monster, monster])]) {
            stored = raw;
            expect(loadGMMonsters()).toEqual({ monsters: [], ok: false });
            expect(stored).toBe(raw);
        }
        expect(localStorage.setItem).not.toHaveBeenCalled();
    });
    it('cleanGMMonster keeps only the known fields: extra keys (also nested) never reach the cloud', () => {
        const dirty = {
            ...createGMMonster(), id: 'm1', name: 'Goblin', extra: { huge: 'x'.repeat(50) }, updatedAt: 7, source: 'Bestiary', adjustment: 'elite' as const,
            attacks: [{ name: 'Claw', bonus: 5, damage: '1d6', traits: '', junk: [1, 2] }],
            actions: [{ name: 'Guard', cost: 'reaction' as const, text: 't', junk: true }],
            spellcasting: [{ tradition: 'arcane', kind: 'innate' as const, dc: 20, bogus: 1,
                groups: [{ kind: 'rank' as const, rank: 2, bogus: 1, spells: [{ name: 'Charm', times: 2, bogus: 1 }] }] }],
        } as unknown as GMMonster;
        const clean = cleanGMMonster(dirty) as unknown as Record<string, unknown>;
        expect('extra' in clean).toBe(false);
        expect(clean.attacks).toEqual([{ name: 'Claw', bonus: 5, damage: '1d6', traits: '' }]);
        expect(clean.actions).toEqual([{ name: 'Guard', cost: 'reaction', text: 't' }]);
        expect(clean.spellcasting).toEqual([{ tradition: 'arcane', kind: 'innate', dc: 20,
            groups: [{ kind: 'rank', rank: 2, spells: [{ name: 'Charm', times: 2 }] }] }]);
        expect(clean).toMatchObject({ id: 'm1', name: 'Goblin', updatedAt: 7, source: 'Bestiary', adjustment: 'elite' });
        expect(isGMMonster(clean)).toBe(true);
        // una creatura gia' pulita resta uguale
        const plain = { ...createGMMonster(), id: 'p' };
        expect(cleanGMMonster(plain)).toEqual(plain);
    });
    it('monsterByteSize counts UTF-8 bytes of the JSON', () => {
        const small = { ...createGMMonster(), id: 'a' };
        const big = { ...small, description: 'è'.repeat(1000) };
        expect(monsterByteSize(big) - monsterByteSize(small)).toBe(2000);
    });
    it('handles denied reads and quota failures', () => {
        vi.mocked(localStorage.getItem).mockImplementation(() => { throw new Error('Denied'); });
        vi.mocked(localStorage.setItem).mockImplementation(() => { throw new Error('Quota'); });
        expect(loadGMMonsters().ok).toBe(false);
        expect(saveGMMonsters([createGMMonster()])).toBe(false);
    });
});
