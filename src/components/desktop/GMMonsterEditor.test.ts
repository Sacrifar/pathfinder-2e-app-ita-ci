import { describe, it, expect } from 'vitest';
import { parseFullDamage, formatFullDamage } from './GMMonsterEditor';

describe('GMMonsterEditor damage parsing and formatting', () => {
    it('parses simple primary damage without secondary', () => {
        const { parsed, isStandard } = parseFullDamage('1d8+4 tagliente');
        expect(isStandard).toBe(true);
        expect(parsed.primary).toEqual({
            diceCount: 1,
            dieType: 'd8',
            modifier: 4,
            damageType: 'tagliente'
        });
        expect(parsed.secondary).toEqual([]);
    });

    it('parses English damage types', () => {
        const { parsed, isStandard } = parseFullDamage('2d6+3 slashing');
        expect(isStandard).toBe(true);
        expect(parsed.primary).toEqual({
            diceCount: 2,
            dieType: 'd6',
            modifier: 3,
            damageType: 'tagliente'
        });
        expect(parsed.secondary).toEqual([]);
    });

    it('parses primary damage with single secondary damage dice', () => {
        const { parsed, isStandard } = parseFullDamage('1d10+5 perforante più 1d6 fuoco');
        expect(isStandard).toBe(true);
        expect(parsed.primary.diceCount).toBe(1);
        expect(parsed.primary.dieType).toBe('d10');
        expect(parsed.primary.modifier).toBe(5);
        expect(parsed.primary.damageType).toBe('perforante');

        expect(parsed.secondary).toEqual([{
            hasDice: true,
            diceCount: 1,
            dieType: 'd6',
            damageType: 'fuoco',
            riderEffect: ''
        }]);
    });

    it('parses secondary damage with both dice and rider condition', () => {
        const { parsed, isStandard } = parseFullDamage('1d8+3 tagliente più 1d4 veleno e Afferrare');
        expect(isStandard).toBe(true);
        expect(parsed.secondary).toEqual([{
            hasDice: true,
            diceCount: 1,
            dieType: 'd4',
            damageType: 'veleno',
            riderEffect: 'Afferrare'
        }]);
    });

    it('parses secondary rider condition without dice', () => {
        const { parsed, isStandard } = parseFullDamage('2d8+6 contundente più Atterrare');
        expect(isStandard).toBe(true);
        expect(parsed.secondary).toEqual([{
            hasDice: false,
            diceCount: 1,
            dieType: 'd6',
            damageType: 'fuoco',
            riderEffect: 'Atterrare'
        }]);
    });

    it('parses multiple secondary damages and rider effects', () => {
        const { parsed, isStandard } = parseFullDamage('2d8+6 perforante più 1d6 fuoco più 1d6 acido e Afferrare');
        expect(isStandard).toBe(true);
        expect(parsed.secondary).toHaveLength(2);
        expect(parsed.secondary[0]).toEqual({
            hasDice: true,
            diceCount: 1,
            dieType: 'd6',
            damageType: 'fuoco',
            riderEffect: ''
        });
        expect(parsed.secondary[1]).toEqual({
            hasDice: true,
            diceCount: 1,
            dieType: 'd6',
            damageType: 'acido',
            riderEffect: 'Afferrare'
        });
    });

    it('formats full damage with multiple extra damages in Italian', () => {
        const formatted = formatFullDamage({
            primary: { diceCount: 1, dieType: 'd8', modifier: 4, damageType: 'tagliente' },
            secondary: [
                { hasDice: true, diceCount: 1, dieType: 'd6', damageType: 'fuoco', riderEffect: '' },
                { hasDice: true, diceCount: 1, dieType: 'd4', damageType: 'veleno', riderEffect: 'Afferrare' }
            ]
        }, 'it');
        expect(formatted).toBe('1d8+4 tagliente più 1d6 fuoco più 1d4 veleno e Afferrare');
    });

    it('formats full damage with multiple extra damages in English', () => {
        const formatted = formatFullDamage({
            primary: { diceCount: 2, dieType: 'd6', modifier: 3, damageType: 'tagliente' },
            secondary: [
                { hasDice: true, diceCount: 1, dieType: 'd6', damageType: 'fuoco', riderEffect: '' },
                { hasDice: true, diceCount: 1, dieType: 'd4', damageType: 'acido', riderEffect: 'Grab' }
            ]
        }, 'en');
        expect(formatted).toBe('2d6+3 slashing plus 1d6 fire plus 1d4 acid and Grab');
    });

    it('un danno con la precisione si rilegge e si riscrive nelle due lingue', () => {
        for (const saved of ['1d8 perforante più 1d6 precisione', '1d8 piercing plus 1d6 precision']) {
            const { parsed, isStandard } = parseFullDamage(saved);
            expect(isStandard).toBe(true);
            expect(parsed.secondary[0].damageType).toBe('precisione');
            expect(formatFullDamage(parsed, 'it')).toBe('1d8 perforante più 1d6 precisione');
            expect(formatFullDamage(parsed, 'en')).toBe('1d8 piercing plus 1d6 precision');
        }
        expect(formatFullDamage(parseFullDamage('2d6 precision').parsed, 'en')).toBe('2d6 precision');
    });

    it('formats rider-only secondary without dice', () => {
        const formattedIt = formatFullDamage({
            primary: { diceCount: 1, dieType: 'd8', modifier: 2, damageType: 'contundente' },
            secondary: [{ hasDice: false, diceCount: 1, dieType: 'd6', damageType: 'fuoco', riderEffect: 'Spingere' }]
        }, 'it');
        expect(formattedIt).toBe('1d8+2 contundente più Spingere');

        const formattedEn = formatFullDamage({
            primary: { diceCount: 1, dieType: 'd8', modifier: 2, damageType: 'contundente' },
            secondary: [{ hasDice: false, diceCount: 1, dieType: 'd6', damageType: 'fuoco', riderEffect: 'Shove' }]
        }, 'en');
        expect(formattedEn).toBe('1d8+2 bludgeoning plus Shove');
    });
});
