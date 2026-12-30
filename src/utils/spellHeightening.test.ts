import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { heightenDamageString, getHeightenedSpellData, getAvailableHeightenedLevels, getMaxSlotRank, getAutoHeightenedSpellData, getSpontaneousHeightenedSpells, getExtraSignatureSpells, getSignatureSpellLimit, getAvailableSpellRanks } from './spellHeightening';

describe('heightenDamageString', () => {
    it('heightens every partial (Thunderstrike)', () => {
        expect(heightenDamageString('1d12 electricity + 1d4 sonic', { '0': '1d12', '1': '1d4' }, 2))
            .toBe('3d12 electricity + 3d4 sonic');
    });
    it('only heightens partials with an increment', () => {
        expect(heightenDamageString('2d6 fire + 1d4 persistent fire', { '0': '1d6' }, 1)).toBe('3d6 fire + 1d4 persistent fire');
    });
    it('handles flat modifiers', () => {
        expect(heightenDamageString('1d10+4 untyped', { '0': '1d10+4' }, 2)).toBe('3d10+12 untyped');
        expect(heightenDamageString('1d4+1 force', { '0': '1d4+1' }, 1)).toBe('2d4+2 force');
    });
    it('handles a flat-only increment', () => {
        expect(heightenDamageString('2d4 fire', { '0': '4' }, 2)).toBe('2d4+8 fire');
    });
});

describe('getHeightenedSpellData', () => {
    const spell = {
        rank: 0, damage: '2d4 fire', area: null, description: '',
        heightening: { type: 'interval', interval: 1, damage: { '0': '1d4' } },
    } as unknown as LoadedSpell;
    it('heightens a cantrip-style interval spell', () => {
        expect(getHeightenedSpellData({ ...spell, rank: 1 }, 3).damage).toBe('4d4 fire');
    });
});

describe('heighten rank limits', () => {
    const spell = { rank: 1, heightening: { type: 'interval', interval: 1 } } as unknown as LoadedSpell;
    it('is capped by the highest slot rank, not the character level', () => {
        expect(getAvailableHeightenedLevels(spell, 9, [], 5)).toEqual([2, 3, 4, 5]);
        expect(getAvailableHeightenedLevels(spell, 9, [3], 4)).toEqual([2, 4]);
    });
    it('getMaxSlotRank reads slots with max > 0', () => {
        const c = { spellcasting: { spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 2, used: 0 }, 3: { max: 0, used: 0 } } } } as unknown as Character;
        expect(getMaxSlotRank(c)).toBe(2);
    });
});

import { getSpellVariant, forceBarrageShards } from './spellVariants';
import { canSpellBeHeightened } from './spellHeightening';

describe('action variants', () => {
    const fb = { name: 'Force Barrage', rank: 1, damage: '1d4+1 force', heightening: undefined } as unknown as LoadedSpell;
    const heal = { name: 'Heal', rank: 1, damage: '1d8 vitality', area: null, description: '', heightening: { type: 'interval', interval: 1, damage: { '0': '1d8' } } } as unknown as LoadedSpell;
    it('Force Barrage: one shard per action, +1 per action every 2 ranks', () => {
        expect(forceBarrageShards(1, 1)).toBe(1);
        expect(forceBarrageShards(3, 1)).toBe(3);
        expect(forceBarrageShards(2, 3)).toBe(4);
        expect(forceBarrageShards(3, 5)).toBe(9);
        expect(getSpellVariant(fb, 3, 3).damage).toBe('6d4+6 force');
        expect(canSpellBeHeightened(fb)).toBe(true);
    });
    it('Heal: 2 actions add 8 healing per rank', () => {
        expect(getSpellVariant(heal, 2, 1)).toEqual({ damage: '1d8 vitality', extraHealing: 8 });
        expect(getSpellVariant(heal, 2, 3)).toEqual({ damage: '3d8 vitality', extraHealing: 24 });
        expect(getSpellVariant(heal, 1, 3).extraHealing).toBeUndefined();
    });
    it('Heal / Harm: the heightened copy used by the rows (rank = slot rank, baseRank = 1) gives the same result as the original', () => {
        for (const name of ['Heal', 'Harm']) {
            const orig = { ...heal, id: `${name}-id`, name } as unknown as LoadedSpell;
            for (const [rank, extra, damage] of [[1, 8, '1d8 vitality'], [3, 24, '3d8 vitality'], [10, 80, '10d8 vitality']] as const) {
                // la copia potenziata arriva dalla funzione che costruisce le righe dello spontaneo (rango 1: nessuna copia, vale l'originale)
                const caster = {
                    spellcasting: { spellcastingType: 'spontaneous', spellSlots: { [rank]: { max: 2, used: 0 } }, heightenedSpells: [{ spellId: orig.id, heightenedLevel: rank }] },
                } as unknown as Character;
                const rows = getSpontaneousHeightenedSpells(caster, [orig], rank);
                const copy = rank > 1 ? rows[0] : undefined;
                if (rank > 1) {
                    expect(rows).toHaveLength(1);
                    expect(copy).toMatchObject({ baseRank: 1, rank, heightenedLevel: rank, damage });
                }
                for (const spell of copy ? [orig, copy] : [orig]) {
                    const v = getSpellVariant(spell, 2, rank);
                    expect(v.extraHealing).toBe(extra);
                    expect(v.damage).toBe(damage);
                    expect(getSpellVariant(spell, 1, rank).extraHealing).toBeUndefined();
                    expect(getSpellVariant(spell, 3, rank).extraHealing).toBeUndefined();
                    expect(getSpellVariant(spell, 1, rank).damage).toBe(damage);
                }
            }
        }
    });
});

describe('spontaneous heightened rows', () => {
    const spell = { id: 'force-barrage', name: 'Force Barrage', rank: 1, damage: '1d4+1 force', traits: [] } as unknown as LoadedSpell;
    const caster = {
        spellcasting: { spellcastingType: 'spontaneous', spellSlots: { 1: { max: 3, used: 0 }, 3: { max: 3, used: 0 } },
            heightenedSpells: [{ spellId: spell.id, heightenedLevel: 3 }] },
    } as unknown as Character;

    it('shows a learned rank-3 version with rank-3 casting and damage', () => {
        const rows = getSpontaneousHeightenedSpells(caster, [spell], 3);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ rank: 3, baseRank: 1, heightenedLevel: 3 });
        expect(getSpellVariant(rows[0], 1, rows[0].rank).damage).toBe('2d4+2 force');
        expect(getSpellVariant(rows[0], 3, rows[0].rank).damage).toBe('6d4+6 force');
        expect(spell.rank).toBe(1);
    });

    it('hides inaccessible ranks while retaining the learned choice', () => {
        const lower = { ...caster, spellcasting: { ...caster.spellcasting!, spellSlots: { 1: { max: 3, used: 0 } } } };
        expect(getSpontaneousHeightenedSpells(lower, [spell], 3)).toEqual([]);
        expect(lower.spellcasting.heightenedSpells).toHaveLength(1);
        expect(getSpontaneousHeightenedSpells(caster, [spell], 1)).toEqual([]);
    });

    it('does not duplicate signature and explicitly learned versions', () => {
        const signature = { ...caster, spellcasting: { ...caster.spellcasting!, signatureSpells: [spell.id] } };
        expect(getSpontaneousHeightenedSpells(signature, [spell, spell], 3)).toHaveLength(1);
    });
});

const base = { id: 'x', name: 'X', rank: 0, traits: ['cantrip'], damage: '1d4 piercing', area: null, description: '' } as unknown as LoadedSpell;

describe('spell heightening termination', () => {
    it('cantrip with a zero or negative interval does not loop forever', () => {
        for (const interval of [0, -1, undefined]) {
            const spell = { ...base, heightening: { type: 'interval', interval } } as unknown as LoadedSpell;
            expect(getAvailableHeightenedLevels(spell, 9, [])).toEqual([]);
        }
    });

    it('fixed-heightening cantrip (Glass Shield shape) lists only defined levels', () => {
        const spell = { ...base, heightening: { type: 'fixed', levels: {
            '3': { damage: { a: { formula: '3d4', type: 'piercing' } } },
            '5': { damage: { a: { formula: '4d4', type: 'piercing' } } },
        } } } as unknown as LoadedSpell;
        expect(getAvailableHeightenedLevels(spell, 5, [3])).toEqual([5]);
        expect(getAutoHeightenedSpellData(spell, 5).damage).toBe('3d4 piercing');
    });
});

describe('getSignatureSpellLimit: Stregone', () => {
    const sorc = (level: number, feats: Array<{ featId: string }> = []) => ({ classId: '15Yc1r6s9CEhSTMe', level, feats } as unknown as Character);
    it('non ha extra inventati senza Signature Spell Expansion', () => {
        expect(getExtraSignatureSpells(sorc(12))).toBe(0);
        expect(getSignatureSpellLimit(sorc(12))).toBe(getAvailableSpellRanks(sorc(12)));
    });
    it('Signature Spell Expansion aggiunge 2 incantesimi firma', () => {
        expect(getExtraSignatureSpells(sorc(10, [{ featId: 'UjYHf7rlWTFJ0v0A' }]))).toBe(2);
        expect(getExtraSignatureSpells(sorc(10, [{ featId: 'signature-spell-expansion' }]))).toBe(2);
    });
});

describe('versioni apprendibili e potenziamenti calcolabili', () => {
    const ranked = { ...base, traits: [], rank: 1 };
    it('anche tra due soglie fisse si può apprendere un grado intermedio senza aumentare il danno', () => {
        const fixed: LoadedSpell = { ...ranked, heightening: { type: 'fixed', levels: {
            '3': { damage: { a: { formula: '3d4', type: 'piercing' } } },
        } } };
        expect(getAvailableHeightenedLevels(fixed, 9, [3], 4)).toEqual([2, 4]);
        expect(getHeightenedSpellData(fixed, 4).damage).toBe('3d4 piercing');
    });

    it('senza dati il nuovo criterio vale solo per gli incantesimi da slot', () => {
        expect(canSpellBeHeightened(ranked)).toBe(true);
        for (const other of [base, { ...ranked, traits: ['focus'] }, { ...ranked, isRitual: true }]) {
            expect(canSpellBeHeightened(other)).toBe(false);
            expect(getAvailableHeightenedLevels(other, 7, [], 4)).toEqual([]);
        }
    });
});
