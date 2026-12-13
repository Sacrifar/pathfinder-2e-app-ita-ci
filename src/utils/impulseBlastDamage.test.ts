import { describe, it, expect } from 'vitest';
import { computeBlastDamage, type BlastDamageInput } from './impulseBlastDamage';
import { resolveBlastInfusion, DEFAULT_BLAST_INFUSION, type BlastFeatAccess } from './kineticistBlast';
import { migrateCharacter } from '../types/character';
import type { Character } from '../types';
import fixture from './__fixtures__/char-kineticist-L5.json';

const base = migrateCharacter(fixture as unknown as Character);
const withLevel = (level: number): Character => ({ ...base, level });

const ALL_ACCESS = new Proxy({}, { get: () => true }) as unknown as BlastFeatAccess;
const NO_ACCESS = new Proxy({}, { get: () => false }) as unknown as BlastFeatAccess;

function input(over: Partial<BlastDamageInput> & { element: string }): BlastDamageInput {
    const character = over.character ?? withLevel(5);
    return {
        character,
        isTwoActions: false,
        isMelee: false,
        damageType: undefined,
        fx: resolveBlastInfusion(DEFAULT_BLAST_INFUSION, { hasWeaponInfusion: false, isMelee: false, element: over.element, strMod: 0, diceCount: 2 }),
        hasVersatileBlasts: false,
        blastAccess: ALL_ACCESS,
        elementStances: {},
        consumePowerBonus: 0,
        ...over,
    };
}

describe('computeBlastDamage', () => {
    it('livello 5: 2 dadi, d6 per aria e fuoco, d8 per terra', () => {
        expect(computeBlastDamage(input({ element: 'air', blastAccess: NO_ACCESS }))).toMatch(/^2d6/);
        expect(computeBlastDamage(input({ element: 'fire', blastAccess: NO_ACCESS }))).toMatch(/^2d6/);
        expect(computeBlastDamage(input({ element: 'earth', blastAccess: NO_ACCESS }))).toMatch(/^2d8/);
    });

    it('i dadi crescono col livello (1, 2, 3, 5 ai livelli 1, 5, 9, 17)', () => {
        const dice = (lvl: number) => computeBlastDamage(input({ element: 'water', character: withLevel(lvl), blastAccess: NO_ACCESS })).match(/^(\d+)d8/)?.[1];
        expect([dice(1), dice(5), dice(9), dice(17)]).toEqual(['1', '2', '3', '5']);
    });

    it('Ignite the Sun aggiunge 1d6 solo con il talento (accesso) e la spunta', () => {
        const on = computeBlastDamage(input({ element: 'fire', elementStances: { igniteTheSun: true } }));
        const noFeat = computeBlastDamage(input({ element: 'fire', elementStances: { igniteTheSun: true }, blastAccess: NO_ACCESS }));
        const noTick = computeBlastDamage(input({ element: 'fire' }));
        expect(on).toContain('+1d6');
        expect(noFeat).not.toContain('+1d6');
        expect(noTick).not.toContain('+1d6');
    });

    it('Rebirth in Living Stone aggiunge 1d10 alla terra', () => {
        expect(computeBlastDamage(input({ element: 'earth', elementStances: { rebirthInStone: true } }))).toContain('+1d10');
    });

    it('Alloy Flesh and Steel sostituisce il termine dei dadi con un dado in più (metallo)', () => {
        const res = computeBlastDamage(input({ element: 'metal', elementStances: { alloyFlesh: true } }));
        expect(res).toMatch(/^3d8/);
    });

    it('Living Bonfire: +1d6 a distanza al livello 5, niente in mischia né al livello 3', () => {
        expect(computeBlastDamage(input({ element: 'wood', elementStances: { livingBonfire: true } }))).toContain('+1d6');
        expect(computeBlastDamage(input({ element: 'wood', elementStances: { livingBonfire: true }, isMelee: true }))).not.toContain('+1d6');
        expect(computeBlastDamage(input({ element: 'wood', elementStances: { livingBonfire: true }, character: withLevel(3) }))).not.toContain('+1d6');
    });

    it('Consume Power entra nel modificatore piatto finale come bonus di stato', () => {
        const without = computeBlastDamage(input({ element: 'metal', blastAccess: NO_ACCESS }));
        const withBonus = computeBlastDamage(input({ element: 'metal', blastAccess: NO_ACCESS, consumePowerBonus: 2 }));
        expect(without).toBe('2d8');
        expect(withBonus).toBe('2d8+2');
    });
});
