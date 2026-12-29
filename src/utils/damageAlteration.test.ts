import { describe, it, expect, vi } from 'vitest';
vi.mock('../services/gmSession', () => ({}));
import { getFeats } from '../data/pf2e-loader';
import { collectSituationalEffects, getAppliedDamageDice, formatTypedDiceNote } from './situationalEffects';
import type { Character } from '../types/character';

const feat = getFeats().find(f => f.name === 'Grudge Strike')!;
const mk = (toggles: string[]): Character => ({
    level: 6, classId: 'x', abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    feats: [{ featId: feat.rawId || feat.id, level: 6 }], activeToggles: toggles,
} as unknown as Character);

describe('DamageAlteration (Grudge Strike)', () => {
    it('il danno extra è di vuoto, di vitalità solo con il toggle del bersaglio', () => {
        expect(getAppliedDamageDice(mk(['grudge-strike'])).map(d => [d.dice, d.damageType])).toEqual([['2d6', 'void']]);
        expect(getAppliedDamageDice(mk(['grudge-strike', 'target:negative-healing'])).map(d => [d.dice, d.damageType])).toEqual([['2d6', 'vitality']]);
    });
    it('il toggle del bersaglio compare nel pannello situazionale', () => {
        const groups = collectSituationalEffects(mk(['grudge-strike'])).groups;
        const g = groups.find(x => x.toggle === 'target:negative-healing');
        expect(g?.effects.some(e => e.kind === 'damage-alteration' && e.type === 'vitality')).toBe(true);
    });
    it('la nota del tiro mostra tipo e dadi, moltiplicati (non i dadi) sul critico', () => {
        expect(formatTypedDiceNote([{ damageType: 'vitality', dice: '2d6' }])).toBe('+2d6 vitality');
        expect(formatTypedDiceNote([{ damageType: 'vitality', dice: '2d6' }], true)).toBe('+2d6 vitality ×2');
    });
});
