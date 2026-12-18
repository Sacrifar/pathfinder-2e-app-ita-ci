/**
 * QA n263: un solo termine per l'etichetta dei tiri di guarigione, quello del tipo «healing» (tratto e glossario): «Guarigione».
 */
import { describe, expect, it } from 'vitest';
import { it as itDict } from './it';
import { renderRollLabel } from '../utils/rollLabel';
import { spellDamageCellTitle, spellHealingRollParts, stripHealingUntyped } from '../utils/spellHealingLabel';

const dict = itDict as Record<string, string>;

describe('etichetta dei tiri di guarigione', () => {
    it.each([
        'itemAct.healing', 'spell.healingLabel', 'impulse.healing', 'runesmith.num.heal', 'necromancer.healing', 'rest.healing',
    ])('%s dice lo stesso del tratto', key => {
        expect(dict[key]).toBe(dict['traits.healing']);
    });

    it('le forme composte usano la stessa parola', () => {
        expect(dict['psychic.action.healing']).toBe('Guarigione (2 + doppio livello)');
        expect(dict['spell.healing']).toBe('guarigione');
        expect(dict['impulse.healingAlternative']).toBe('Guarigione alternativa');
    });

    it.each([
        [{ en: 'Soothe', it: 'Lenire' }, 'Healing: Soothe', 'Guarigione: Lenire'],
        // Heal in italiano è «Guarigione»: nel registro la parola non si ripete
        [{ en: 'Heal', it: 'Guarigione' }, 'Healing: Heal', 'Guarigione'],
    ])('registro dei tiri degli incantesimi: %o', (name, english, italian) => {
        const t = (key: string) => key;
        const parts = spellHealingRollParts([name], '', t);
        expect(renderRollLabel(parts, t, 'en')).toBe(english);
        expect(renderRollLabel(parts, t, 'it')).toBe(italian);
    });

    it('la cella del danno non raddoppia l’etichetta e perde «senza tipo», con le parole del dizionario', () => {
        const labels = { damage: dict['spell.damage'], healing: dict['spell.healingLabel'] };
        const soothe = { traits: ['healing'], healingOnly: true };
        expect(spellDamageCellTitle(soothe, '1d10+4', labels)).toBe('Guarigione: 1d10+4');
        const both = `Guarigione: 3d8 vuoto · ${labels.damage}: 3d8 spirituale`;
        expect(spellDamageCellTitle(soothe, both, labels)).toBe(both);
        expect(stripHealingUntyped(soothe, 'Guarigione: 9d10+36 senza tipo')).toBe('Guarigione: 9d10+36');
    });
});
