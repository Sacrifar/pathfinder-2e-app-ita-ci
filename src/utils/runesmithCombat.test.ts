import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons, getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getOptionalRollModifiers } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { calculateWeaponDamage } from './pf2e-math';

const runesmith = (level: number, extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Runesmith')!.id, level, ...extra } as Character);

describe('Runesmith Strike damage', () => {
    it('Smithing Weapons: +1 fire is an optional damage modifier bound to the target-bears-rune toggle', () => {
        const feat = getFeats().find(f => f.name === 'Smithing Weapons')!;
        let c = runesmith(3, { feats: [{ featId: feat.rawId || feat.id, level: 1 }] as unknown as Character['feats'] });
        c = recalculateCharacter(setSituationToggle(c, 'target-bears-rune', true));
        const mods = getWeaponOptionalModifiers(c, getWeapons().find(w => w.name === 'Warhammer')!, undefined, undefined, 'k');
        const m = mods.find(x => x.source === 'Smithing Weapons');
        expect(m?.bonus).toBe(1);
        expect(m?.damageType).toBe('fire');
        expect(m?.selectors).toContain('damage');
        expect(m?.conditions).toContain('target-bears-rune');
    });

    it('Runic Optimization enters the weapon damage with a striking rune', () => {
        const w = getWeapons().find(x => x.name === 'Longsword')!;
        const c = runesmith(7);
        const mod = (r?: string) => Number(calculateWeaponDamage(c, w, false, { runes: { strikingRune: r } }).split('+')[1] ?? 0);
        expect(mod('striking') - mod(undefined)).toBe(2);
        expect(mod('greaterStriking') - mod(undefined)).toBe(3);
    });

    it('Return Unto Runes: +4 circumstance AC only while the manual toggle is on', () => {
        const feat = getFeats().find(f => f.name === 'Return Unto Runes')!;
        const c = runesmith(16, { feats: [{ featId: feat.rawId || feat.id, level: 16 }] as unknown as Character['feats'] });
        const on = recalculateCharacter(setSituationToggle(c, 'self:effect:return-unto-runes', true));
        const ac = (x: Character) => x.buffs.find(b => b.selector === 'ac' && b.source?.includes('Return Unto Runes'))?.bonus;
        expect(ac(c)).toBeUndefined();
        expect(ac(on)).toBe(4);
    });

    it('Song of Glorious Invocation: the fear bonus is a modifier only while the toggle is on', () => {
        const feat = getFeats().find(f => f.name === 'Song of Glorious Invocation')!;
        const c = runesmith(4, { feats: [{ featId: feat.rawId || feat.id, level: 4 }] as unknown as Character['feats'] });
        const on = recalculateCharacter(setSituationToggle(c, 'self:effect:song-of-glorious-invocation', true));
        expect(getOptionalRollModifiers(c, 'will')).toEqual([]);
        const mods = getOptionalRollModifiers(on, 'will');
        expect(mods.map(m => [m.bonus, m.bonusType])).toEqual([[1, 'status']]);
        expect(mods[0].conditions).toContain('item:trait:fear');
    });
});
