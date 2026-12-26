/**
 * Stendardi magici: chi porta lo stendardo riceve anche lui l'effetto («You and allies within the banner's aura»).
 * Il lato «agli alleati» e' in allyBuffCatalogC1c.test.ts; qui il lato «su di se'» (deriveAuraSelfRules + scheda di chi lo porta).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes, getGear, getWeapons } from '../data';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { deriveAuraSelfRules } from './auraSelfEffects';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';

const fighter = classes.find(c => c.name === 'Fighter')!;
const HEXWISE = 'VGsfKBMHnz1gDPdg';
const HEXWISE_MAJOR = 'DIabdidLZbSbq767';

const item = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 1, worn: true, ...extra });
const bearer = (equipment: EquippedItem[]): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 20, equipment } as Character);
const spellResistance = (c: Character) => c.resistances.filter(r => r.type === 'spells').map(r => r.value);
const auraRules = (id: string) => (getGear().find(e => e.id === id)!.rules as Array<Record<string, unknown>>).filter(r => r.key === 'Aura');

describe('stendardi magici: lato «su di se\'»', () => {
    it('delle due regole Aura dello stendardo si applica solo quella «senza scelta del Comandante»', () => {
        const [carried, chosen] = auraRules(HEXWISE);
        const source = { slug: 'hexwise-banner', kind: 'item' };
        const own = deriveAuraSelfRules(carried, source);
        expect(own.rules.length).toBe(1);
        expect(own.rules[0].rule).toMatchObject({ key: 'Resistance', type: 'spells', value: 5 });
        // Mai sempre attivo: spunta situazionale «aura dello stendardo»
        expect(own.toggle).toBe('self:effect:hexwise-banner');
        // la regola gemella (scelta del Comandante) non si ripete
        expect(deriveAuraSelfRules(chosen, source).rules).toEqual([]);
    });

    it('chi porta lo Stendardo Ardente o del Furfante ha il proprio danno sul critico («you or an ally»), solo con la spunta, d4/d6/d8 per grado', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const mods = (c: Character, name: string) => getWeaponOptionalModifiers(c, sword, undefined, undefined, 'test:self').filter(m => m.source === name || m.name === name);
        const grades = [['blazing-banner', 'Blazing Banner', 'LTepkOAQfuMKj401', 'd4'], ['blazing-banner-greater', 'Blazing Banner (Greater)', 'WZjEGBpI5evPkZTj', 'd6'], ['blazing-banner-major', 'Blazing Banner (Major)', '6ULZ5To69HSNrfzE', 'd8'],
            ['knaves-standard', "Knave's Standard", 'itn5hOuobNvNaHw1', 'd4'], ['knaves-standard-greater', "Knave's Standard (Greater)", 'EMll5weE2BlIic2a', 'd6'], ['knaves-standard-major', "Knave's Standard (Major)", '1BOmEKzD9ADuAn55', 'd8']] as const;
        for (const [slug, name, id, die] of grades) {
            const off = bearer([item(id, name)]);
            expect(mods(off, name), slug).toEqual([]);
            const on = recalculateCharacter(setSituationToggle(off, `self:effect:${slug}`, true));
            const found = mods(on, name);
            expect(found, slug).toHaveLength(1);
            expect(found[0].critical, slug).toBe(true);
            if (slug.startsWith('blazing')) {
                expect(found[0].dice, slug).toBeUndefined();
                expect(found[0].degreeNote, slug).toContain(`+1${die} persistent fire damage on a critical hit`);
            } else {
                expect(found[0].dice, slug).toBe(`1${die}`);
                expect(found[0].bonusType, slug).toBe('precision');
                expect(found[0].conditions, slug).toContain('target:condition:off-guard');
            }
        }
    });

    it('chi porta lo Stendardo delle Fatture: resistenza 5 agli incantesimi solo con la spunta, 10 il Maggiore', () => {
        const worn = bearer([item(HEXWISE, 'Hexwise Banner')]);
        expect(spellResistance(worn)).toEqual([]);
        const on = recalculateCharacter(setSituationToggle(worn, 'self:effect:hexwise-banner', true));
        expect(spellResistance(on)).toEqual([5]);
        const major = recalculateCharacter(setSituationToggle(bearer([item(HEXWISE_MAJOR, 'Hexwise Banner (Major)')]), 'self:effect:hexwise-banner-major', true));
        expect(spellResistance(major)).toEqual([10]);
        // senza lo stendardo addosso non resta nulla
        expect(spellResistance(recalculateCharacter(setSituationToggle(bearer([]), 'self:effect:hexwise-banner', true)))).toEqual([]);
    });
});
