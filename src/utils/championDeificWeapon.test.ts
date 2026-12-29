import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { getWeapons } from '../data/pf2e-loader';
import { applyDeadlySimplicityDamage } from './clericWeapon';
import { championDeificWeaponRank, isChampionFavoredWeapon } from './weaponFamiliarity';

const mk = (deityId: string, level = 1, cls = 'Champion'): Character =>
    ({ classId: getClassIdByName(cls), level, deityId, feats: [], proficiencies: {} } as unknown as Character);
const dagger = { name: 'Dagger', category: 'simple', traits: [], damage: '1d4' };
const club = { name: 'Club', category: 'simple', traits: [], damage: '1d6' };
const longsword = { name: 'Longsword', category: 'martial', traits: [], damage: '1d8' };

describe('Champion: Deific Weapon', () => {
    it('arma semplice preferita: dado di un passo (d4 -> d6)', () => {
        expect(applyDeadlySimplicityDamage(mk('deity-pharasma'), dagger)).toBe('1d6');
    });
    it('non cambia armi non preferite, marziali o altre classi', () => {
        expect(applyDeadlySimplicityDamage(mk('deity-pharasma'), club)).toBe('1d6');
        expect(applyDeadlySimplicityDamage(mk('deity-pharasma'), longsword)).toBe('1d8');
        expect(applyDeadlySimplicityDamage(mk('deity-pharasma', 1, 'Fighter'), dagger)).toBe('1d4');
        expect(isChampionFavoredWeapon(mk('deity-pharasma'), club)).toBe(false);
    });
    it('un\'arma avanzata preferita conta come marziale', () => {
        const advanced = getWeapons().filter(w => w.category === 'advanced');
        const hit = getDeities().flatMap(d => d.favoredWeapons.map(r => ({ d, r }))).find(({ r }) => advanced.some(w => w.id === r.id));
        if (!hit) return; // nessun dio con arma avanzata nei dati
        const weapon = advanced.find(w => w.id === hit.r.id)!;
        const ch = mk(hit.d.id);
        expect(isChampionFavoredWeapon(ch, { name: weapon.name, category: 'advanced', traits: [] })).toBe(true);
        expect(championDeificWeaponRank(ch, { name: weapon.name, category: 'advanced', traits: [] })).toBeGreaterThanOrEqual(1);
    });
});
