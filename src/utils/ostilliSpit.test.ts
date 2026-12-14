import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { setFeatDailyPick } from './featDailyPicks';
import { getSpitAmbientMagic } from './ostilliSpit';

/* QA ondata 3, DIF-2: Sputare la Magia Ambientale (Howl of the Wild, archetipo Ostilli Host): «dart of magic … deals 1d6 piercing damage (basic Reflex save against the higher of your
 * class DC or spell DC). This damage increases by 1d6 at 6th level and every 4 levels thereafter». Frequenza: una volta per round. Versatile Mutation: contundente o tagliente al posto del perforante. */
const feat = (name: string, level: number) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'bonus' }; };
const build = (level: number, withDedication = true): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    feats: [...(withDedication ? [feat('Ostilli Host Dedication', 2), feat('Versatile Mutation', 4)] : [])],
} as unknown as Character);

describe('getSpitAmbientMagic', () => {
    it('i dadi seguono il livello: 1d6 fino al 5°, +1d6 al 6° e ogni 4 livelli (10°, 14°, 18°)', () => {
        const dice = (level: number) => getSpitAmbientMagic(build(level))?.damage.dice;
        expect([2, 4, 5, 6, 9, 10, 13, 14, 17, 18, 20].map(dice)).toEqual(['1d6', '1d6', '1d6', '2d6', '2d6', '3d6', '3d6', '4d6', '4d6', '5d6', '5d6']);
    });

    it('perforante di partenza; con la scelta di Versatile Mutation il tipo scelto; CD = la più alta tra classe e incantesimi', () => {
        const c = build(6);
        const spit = getSpitAmbientMagic(c)!;
        expect(spit.damage.type).toBe('piercing');
        expect(spit.save).toEqual({ stat: 'reflex', basic: true });
        expect(spit.dc).toBeGreaterThan(10);
        expect(spit.lengthFt).toBe(30);
        const picked = recalculateCharacter(setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'slashing'));
        expect(getSpitAmbientMagic(picked)!.damage.type).toBe('slashing');
    });

    it('senza la Dedizione dell\'Ostilli (o sotto il suo livello) non c\'è', () => {
        expect(getSpitAmbientMagic(build(6, false))).toBeNull();
        expect(getSpitAmbientMagic(build(1))).toBeNull();
    });
});
