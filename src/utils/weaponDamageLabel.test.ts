import { describe, expect, it } from 'vitest';
import { getWeapons } from '../data/pf2e-loader';
import { renderRollLabel } from './rollLabel';
import { applyWeaponOwnDamageType } from './weaponOwnRules';
import { weaponDamageLabelParts } from './weaponDamageLabel';

const dict: Record<string, Record<string, string>> = {
    en: { 'weapons.damageRoll': 'Damage Roll' },
    it: { 'weapons.damageRoll': 'Tiro del danno' },
};
const tr = (lang: string) => (key: string) => dict[lang][key] ?? key;
const title = (damageType: string | undefined, lang: 'en' | 'it', critical = false, suffix = '') =>
    renderRollLabel(weaponDamageLabelParts({ nameParts: [{ en: 'Chimera Flail', it: 'Flagello della Chimera' }], damageType, critical, suffix }), tr(lang), lang);

describe('title of the weapon Damage roll carries the effective damage type', () => {
    it('R16 i tipi del Colpo si leggono anche nel registro di un’altra lingua', () => {
        const parts = weaponDamageLabelParts({ nameParts: [{ s: 'X' }], damageType: 'fire', typedNote: { en: '+1d6 cold', it: '+1d6 freddo' } });
        expect(renderRollLabel(parts, tr('it'), 'it')).toBe('Tiro del danno: X (fuoco) (+1d6 freddo)');
        expect(renderRollLabel(parts, tr('en'), 'en')).toBe('Damage Roll: X (fire) (+1d6 cold)');
    });
    it('Chimera Flail: dragon head piercing, goat head bludgeoning (after the weapon own options)', () => {
        const flail = getWeapons().find(w => w.name === 'Chimera Flail')!;
        const HEAD = 'chimeraFlail:head';
        const dragon = applyWeaponOwnDamageType(flail, { [HEAD]: 'dragon' }).damageType;
        const goat = applyWeaponOwnDamageType(flail, { [HEAD]: 'goat' }).damageType;
        expect(title(dragon, 'it')).toBe('Tiro del danno: Flagello della Chimera (perforante)');
        expect(title(goat, 'it')).toBe('Tiro del danno: Flagello della Chimera (contundente)');
        expect(title(dragon, 'en')).toBe('Damage Roll: Chimera Flail (piercing)');
        expect(title(goat, 'en')).toBe('Damage Roll: Chimera Flail (bludgeoning)');
    });
    it('critical and situational suffix come after the type; no type = no brackets', () => {
        expect(title('slashing', 'it', true, ' (+1d4 Flagello)')).toBe('Tiro del danno: Flagello della Chimera (tagliente) (Critico) (+1d4 Flagello)');
        expect(title('slashing', 'en', true)).toBe('Damage Roll: Chimera Flail (slashing) (Critical)');
        expect(title(undefined, 'en')).toBe('Damage Roll: Chimera Flail');
        expect(title('', 'it')).toBe('Tiro del danno: Flagello della Chimera');
    });
});
