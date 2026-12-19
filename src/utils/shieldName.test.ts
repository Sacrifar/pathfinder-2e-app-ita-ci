import { describe, expect, it } from 'vitest';
import { SHIELD_FUNDAMENTAL_RUNES, SHIELD_PROPERTY_RUNES } from '../data/shieldRunes';
import equipmentIt from '../data/i18n/equipment.it.json';
import { getEnhancedShieldName } from './shieldName';

/* Decisione dell'utente 2026-11-27: gli scudi non hanno un potenziamento, quindi il nome non scrive «+N» ma il grado della
 * runa Rinforzo: «Scudo d'Acciaio (Rinforzo Moderato)». I gradi sono quelli degli oggetti «Runa di Rinforzo (…)», accordati con «Rinforzo». */

const catalog = (equipmentIt as { names: Record<string, string> }).names;
const runes = SHIELD_FUNDAMENTAL_RUNES.reinforcing;
const GRADES = [
    ['Minor', 'Minore'], ['Lesser', 'Inferiore'], ['Moderate', 'Moderato'],
    ['Greater', 'Superiore'], ['Major', 'Maggiore'], ['Supreme', 'Supremo'],
] as const;

describe('nome dello scudo con la runa Rinforzo', () => {
    it('le rune sono sei, dalla Minore alla Suprema', () => {
        expect(runes.map(r => r.name)).toEqual(GRADES.map(([en]) => `${en} Reinforcing Rune`));
    });

    it.each(GRADES.map(([en, it], i) => [i + 1, en, it] as const))('grado %i (%s): «(Rinforzo %s)», senza «+N»', (value, en, grade) => {
        const reinforcingRune = value as 1;
        expect(getEnhancedShieldName("Scudo d'Acciaio", { reinforcingRune }, undefined, { language: 'it' }))
            .toBe(`Scudo d'Acciaio (Rinforzo ${grade})`);
        expect(getEnhancedShieldName('Steel Shield', { reinforcingRune }, undefined, { language: 'en' }))
            .toBe(`Steel Shield (${en} Reinforcing)`);
    });

    it('con rune di proprietà e materiale: il grado resta in fondo, dopo il nome', () => {
        const [propertyId, property] = Object.entries(SHIELD_PROPERTY_RUNES)[0];
        const name = getEnhancedShieldName("Scudo d'Acciaio", { reinforcingRune: 3, propertyRunes: [propertyId] } as never, { material: 'coldIron' } as never, { language: 'it' });
        // QA n257: in italiano la runa di proprietà va dopo il nome, mai «Animata Scudo d'Acciaio» (accordata con «runa», quindi in parentesi)
        // QA n259: senza grado salvato vale il più basso del materiale, e il nome lo dice
        expect(name).toBe(`Scudo d'Acciaio (${property.nameIt}, Ferro Freddo di grado basso, Rinforzo Moderato)`);
        expect(getEnhancedShieldName("Scudo d'Acciaio", { propertyRunes: [propertyId] } as never, undefined, { language: 'it' }))
            .toBe(`Scudo d'Acciaio (${property.nameIt})`);
    });

    it('senza runa il nome non cambia', () => {
        expect(getEnhancedShieldName("Scudo d'Acciaio", undefined, undefined, { language: 'it' })).toBe("Scudo d'Acciaio");
    });

    // l'oggetto concorda con «Runa» (revisione #488: «Runa di Rinforzo (Moderata)»), il nome dello scudo con «Rinforzo» («(Rinforzo Moderato)»)
    const runeGrade = (grade: string) => grade.replace(/o$/, 'a');
    it.each(GRADES.map(([en, it], i) => [en, runeGrade(it), i] as const))('la tendina chiama la runa %s come il suo oggetto («%s»)', (en, grade, i) => {
        expect(catalog[`Reinforcing Rune (${en})`]).toBe(`Runa di Rinforzo (${grade})`);
        expect(runes[i].nameIt).toBe(catalog[`Reinforcing Rune (${en})`]);
    });
});
