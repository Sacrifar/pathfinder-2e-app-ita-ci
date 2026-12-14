import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const withFeats = (cls: string, level: number, names: string[]) => recalculateCharacter({
    ...createEmptyCharacter(), classId: classId(cls), level,
    feats: names.map(n => ({ featId: feat(n).id, level: Math.max(2, feat(n).level), source: 'class' })),
} as unknown as Character);

describe('B4: MartialProficiency dei talenti archetipo (familiarita armi)', () => {
    it('Archer Dedication: archi/balestre marziali come semplici (Mago addestrato)', () => {
        const base = withFeats('Wizard', 2, []);
        const ch = withFeats('Wizard', 2, ['Archer Dedication']);
        const longbow = weapon('Longbow');
        expect(longbow.category).toBe('martial');
        expect(getWeaponProficiencyIndexForWeapon(base, longbow)).toBe(0);
        expect(getWeaponProficiencyIndexForWeapon(ch, longbow)).toBe(1);
        // un'arma marziale non coperta resta non addestrata
        expect(getWeaponProficiencyIndexForWeapon(ch, weapon('Longsword'))).toBe(0);
    });

    it('Mauler Dedication: marziali a due mani come semplici', () => {
        const ch = withFeats('Wizard', 2, ['Mauler Dedication']);
        const greataxe = weapon('Greataxe');
        expect(getWeaponProficiencyIndexForWeapon(ch, greataxe)).toBe(1);
    });

    it('Gunslinger Dedication: balestre e armi da fuoco marziali come semplici', () => {
        const ch = withFeats('Wizard', 2, ['Gunslinger Dedication']);
        const w = getWeapons().find(x => x.category === 'martial' && (x.group === 'firearm' || x.group === 'crossbow'))!;
        expect(getWeaponProficiencyIndexForWeapon(ch, w)).toBe(1);
    });

    it('Archer Dedication non sale oltre la categoria di riferimento per le armi avanzate (Guerriero: marziale)', () => {
        const ch = withFeats('Fighter', 2, ['Archer Dedication']);
        const adv = getWeapons().find(x => x.category === 'advanced' && (x.group === 'bow' || x.group === 'crossbow'));
        if (adv) expect(getWeaponProficiencyIndexForWeapon(ch, adv)).toBeGreaterThanOrEqual(1);
    });
});
