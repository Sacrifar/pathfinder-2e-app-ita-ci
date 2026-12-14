import { describe, expect, it } from 'vitest';
import { FUNDAMENTAL_RUNES, PROPERTY_RUNES } from './weaponRunes';
import { ARMOR_FUNDAMENTAL_RUNES, ARMOR_PROPERTY_RUNES } from './armorRunes';
import { SHIELD_FUNDAMENTAL_RUNES, SHIELD_PROPERTY_RUNES } from './shieldRunes';
import equipmentIt from './i18n/equipment.it.json';
import { getEnhancedWeaponName } from '../utils/weaponName';
import { getEnhancedArmorName } from '../utils/armorName';
import { it as itDictionary } from '../i18n/it';

/* Lo stesso grado inglese ha lo stesso nome italiano in tutte le rune, tra parentesi come negli oggetti del catalogo
 * (decisione del coordinatore 2026-11-27): Greater = Superiore, Major = Maggiore, Supreme = Supremo/Suprema. */

const GRADES: Record<string, string[]> = {
    Minor: ['Minore'],
    Lesser: ['Inferiore'],
    Moderate: ['Moderato', 'Moderata'],
    Greater: ['Superiore'],
    Major: ['Maggiore'],
    Supreme: ['Supremo', 'Suprema'],
};
const EN_GRADE = new RegExp(`\\b(${Object.keys(GRADES).join('|')})\\b`);
const IT_GRADE_WORD = /\b(Minore|Inferiore|Moderat[oa]|Superiore|Maggiore|Suprem[oa]|Grande)\b/i;

const runes: Array<{ table: string; name: string; nameIt?: string }> = Object.entries({
    arma: [...FUNDAMENTAL_RUNES.potency, ...FUNDAMENTAL_RUNES.striking, ...Object.values(PROPERTY_RUNES)],
    armatura: [...ARMOR_FUNDAMENTAL_RUNES.potency, ...ARMOR_FUNDAMENTAL_RUNES.resilient, ...Object.values(ARMOR_PROPERTY_RUNES)],
    scudo: [...SHIELD_FUNDAMENTAL_RUNES.reinforcing, ...Object.values(SHIELD_PROPERTY_RUNES)],
}).flatMap(([table, list]) => list.map(rune => ({ table, name: rune.name, nameIt: rune.nameIt })));

describe('gradi delle rune in italiano', () => {
    it('la scansione legge le tre tabelle', () => {
        const graded = runes.filter(r => EN_GRADE.test(r.name));
        expect(graded.length).toBeGreaterThan(30);
        expect(new Set(graded.map(r => r.table))).toEqual(new Set(['arma', 'armatura', 'scudo']));
    });

    it('ogni rune con un grado lo scrive tra parentesi, in fondo, con la parola di quel grado', () => {
        const wrong = runes.flatMap(r => {
            const grade = EN_GRADE.exec(r.name)?.[1];
            if (!grade) return [];
            const ok = GRADES[grade].some(word => r.nameIt?.endsWith(` (${word})`));
            return ok ? [] : [`${r.table}: ${r.name} → «${r.nameIt}»`];
        });
        expect(wrong).toEqual([]);
    });

    it('fuori dalle parentesi non resta nessuna parola di grado', () => {
        const wrong = runes.filter(r => IT_GRADE_WORD.test((r.nameIt ?? '').replace(/ \([^()]*\)$/, '')))
            .map(r => `${r.table}: ${r.name} → «${r.nameIt}»`);
        expect(wrong).toEqual([]);
    });

    it('Resiliente e le rune di Rinforzo hanno i gradi dei loro oggetti nel catalogo', () => {
        const catalog = (equipmentIt as { names: Record<string, string> }).names;
        expect(ARMOR_FUNDAMENTAL_RUNES.resilient.slice(1, 3).map(r => r.nameIt))
            .toEqual([`Runa ${catalog['Resilient (Greater)']}`, `Runa ${catalog['Resilient (Major)']}`]);
        // Striking: base e grado sono quelli degli oggetti del catalogo (C12, decisione utente 2026-11-28)
        expect(FUNDAMENTAL_RUNES.striking.slice(0, 3).map(r => r.nameIt))
            .toEqual(['Striking', 'Striking (Greater)', 'Striking (Major)'].map(name => `Runa ${catalog[name]}`));
    });

    it('nei nomi composti di armatura e arma', () => {
        const it_ = { language: 'it' } as const;
        expect(getEnhancedArmorName('Cotta di Maglia', { potencyRune: 1, resilientRune: 2 }, undefined, it_)).toBe('Cotta di Maglia +1 (Resiliente Superiore)');
        expect(getEnhancedArmorName('Cotta di Maglia', { resilientRune: 3 }, undefined, it_)).toBe('Cotta di Maglia (Resiliente Maggiore)');
        expect(getEnhancedWeaponName('Spada Lunga', { potencyRune: 2, strikingRune: 'greaterStriking' }, undefined, it_)).toBe('Spada Lunga +2 (Colpo Potente Superiore)');
        expect(getEnhancedWeaponName('Spada Lunga', { strikingRune: 'majorStriking' }, undefined, it_)).toBe('Spada Lunga (Colpo Potente Maggiore)');
        expect(getEnhancedWeaponName('Spada Lunga', { strikingRune: 'striking', propertyRunes: ['corrosiveGreater'] }, undefined, it_))
            .toBe('Spada Lunga (Colpo Potente, Corrosivo Superiore)');
    });

    it('i nomi composti in inglese non cambiano', () => {
        expect(getEnhancedArmorName('Chain Mail', { resilientRune: 2 }, undefined, { language: 'en' })).toBe('Greater Resilient Chain Mail');
        expect(getEnhancedWeaponName('Longsword', { strikingRune: 'majorStriking' }, undefined, { language: 'en' })).toBe('Major Striking Longsword');
    });

    it('le chiavi del dizionario per la runa Colpo Potente', () => {
        const dictionary = itDictionary as Record<string, string>;
        expect(dictionary['weapons.strikingRune']).toBe('Runa colpo potente');
        expect(dictionary['weapons.striking']).toBe('Colpo Potente');
        expect(dictionary['weapons.greaterStriking']).toBe('Colpo Potente (Superiore)');
        expect(dictionary['weapons.majorStriking']).toBe('Colpo Potente (Maggiore)');
        expect(dictionary['weapons.strikingNoEffect']).toContain('la runa colpo potente aggiunge dadi');
    });

    /* C13: «(Mitico)» tra parentesi in tabella, tendine, nomi composti e catalogo; il potenziamento mitico è «+4» */
    it('le rune mitiche: «(Mitico)» tra parentesi, potenziamento «+4»', () => {
        const mythic = <T extends { value: number | string; nameIt?: string }>(list: T[], value: number | string) => list.find(r => r.value === value)!.nameIt;
        expect(mythic(FUNDAMENTAL_RUNES.striking, 'mythicStriking')).toBe('Runa Colpo Potente (Mitico)');
        expect(mythic(ARMOR_FUNDAMENTAL_RUNES.resilient, 4)).toBe('Runa Resiliente (Mitico)');
        expect(mythic(FUNDAMENTAL_RUNES.potency, 4)).toBe('Runa Potenza +4');
        expect(mythic(ARMOR_FUNDAMENTAL_RUNES.potency, 4)).toBe('Runa Potenza Armatura +4');
        const it_ = { language: 'it' } as const;
        expect(getEnhancedWeaponName('Spada Lunga', { potencyRune: 4, strikingRune: 'mythicStriking' }, undefined, it_)).toBe('Spada Lunga +4 (Colpo Potente Mitico)');
        expect(getEnhancedArmorName('Cotta di Maglia', { potencyRune: 4, resilientRune: 4 }, undefined, it_)).toBe('Cotta di Maglia +4 (Resiliente Mitico)');
        // gli oggetti «runa» del catalogo, con il potenziamento scritto come nelle sorelle «(+1)»…«(+3)»
        const catalog = (equipmentIt as { names: Record<string, string> }).names;
        expect(['Mythic Striking', 'Mythic Resilient', 'Mythic Weapon Potency', 'Mythic Armor Potency'].map(name => catalog[name]))
            .toEqual(['Colpo Potente (Mitico)', 'Resiliente (Mitico)', "Potenziamento dell'Arma (+4)", "Potenziamento dell'Armatura (+4)"]);
        expect(mythic(FUNDAMENTAL_RUNES.striking, 'mythicStriking')).toBe(`Runa ${catalog['Mythic Striking']}`);
        expect(mythic(ARMOR_FUNDAMENTAL_RUNES.resilient, 4)).toBe(`Runa ${catalog['Mythic Resilient']}`);
    });
});
