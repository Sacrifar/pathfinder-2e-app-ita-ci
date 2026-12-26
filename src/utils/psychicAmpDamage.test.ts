import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getAmpNumerics } from './psychicAmps';
import { resolveAmpNumericRoll } from './psychicAmpDamage';

const buff = (bonus: number): Buff =>
    ({ id: 'inno', name: 'inno', selector: 'damage', type: 'status', bonus, enabled: true } as unknown as Buff);

const psychic = (unleashed: boolean, buffs: Buff[] = []): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Psychic'),
    level: 7,
    buffs,
    psychicUnleashPsyche: { isActive: unleashed, roundsRemaining: unleashed ? 2 : 0, roundsUntilRecover: 0 },
} as unknown as Character);

const numericOf = (slug: string, kind: string, rank: number, labelStart: string) =>
    getAmpNumerics(slug, kind, rank).find(n => n.numeric.labelEn.startsWith(labelStart))!;

describe('amp del Psichico: danni come le righe incantesimo', () => {
    it('Gelo (3d4 +2d4 per rango) a rango 4 con Psiche scatenata: +8 nella formula (2 × rango)', () => {
        const n = numericOf('frostbite', 'standard', 4, 'Cold damage');
        expect(n.value).toBe('9d4');
        expect(resolveAmpNumericRoll(psychic(true), 'Frostbite', n.numeric, n.value, 4)).toBe('9d4+8');
    });

    it('Psiche non attiva e nessun buff: formula invariata', () => {
        const n = numericOf('frostbite', 'standard', 4, 'Cold damage');
        expect(resolveAmpNumericRoll(psychic(false), 'Frostbite', n.numeric, n.value, 4)).toBe('9d4');
    });

    it('buff +1 di stato ai danni e Psiche scatenata: stesso pool di stato, vale il più alto (+8, non +9)', () => {
        const n = numericOf('frostbite', 'standard', 4, 'Cold damage');
        expect(resolveAmpNumericRoll(psychic(true, [buff(1)]), 'Frostbite', n.numeric, n.value, 4)).toBe('9d4+8');
        expect(resolveAmpNumericRoll(psychic(false, [buff(1)]), 'Frostbite', n.numeric, n.value, 4)).toBe('9d4+1');
    });

    it('stessa formula della riga: resolveSpellDamage sulla stessa formula e rango', async () => {
        const { resolveSpellDamage } = await import('./spellRollModifiers');
        const c = psychic(true, [buff(1)]);
        const n = numericOf('frostbite', 'standard', 4, 'Cold damage');
        expect(resolveAmpNumericRoll(c, 'Frostbite', n.numeric, n.value, 4)).toBe(resolveSpellDamage(c, { name: 'Frostbite' }, n.value, 4).damage);
    });

    it('"Danno extra rispetto al non potenziato" (solo dadi di differenza) e danno di precisione: nessun bonus', () => {
        const c = psychic(true, [buff(1)]);
        const extra = numericOf('telekinetic-projectile', 'standard', 4, 'Extra damage');
        expect(resolveAmpNumericRoll(c, 'Telekinetic Projectile', extra.numeric, extra.value, 4)).toBe(extra.value);
        const precision = numericOf('glimpse-weakness', 'standard', 3, 'Precision damage');
        expect(resolveAmpNumericRoll(c, 'Glimpse Weakness', precision.numeric, precision.value, 3)).toBe(precision.value);
    });

    it('Telekinetic Rend "Danno per tipo" (un tiro per tipo): nessun bonus, o entrerebbe due volte', () => {
        const c = psychic(true, [buff(1)]);
        const n = numericOf('telekinetic-rend', 'standard', 4, 'Damage per type');
        expect(resolveAmpNumericRoll(c, 'Telekinetic Rend', n.numeric, n.value, 4)).toBe(n.value);
    });

    it('schizzo (Fiamma): nessun bonus', () => {
        const c = psychic(true, [buff(1)]);
        const splash = getAmpNumerics('ignition', 'standard', 4).find(n => n.numeric.kind === 'splash')!;
        expect(splash.value).toBe('4');
        expect(resolveAmpNumericRoll(c, 'Ignition', splash.numeric, splash.value, 4)).toBe('4');
        // il danno diretto di Ignition riceve invece il bonus (Psiche scatenata +8 prevale sul buff +1)
        const fire = numericOf('ignition', 'standard', 4, 'Fire damage (ranged)');
        expect(resolveAmpNumericRoll(c, 'Ignition', fire.numeric, fire.value, 4)).toBe(`${fire.value}+8`);
    });
});
