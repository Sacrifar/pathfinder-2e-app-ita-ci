/** Armi magiche con «Activate»: il loader espone la description raw e l'arma impugnata mostra la sua attivazione. */
import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { getWeapons } from '../data';
import { activationDamageText, collectActiveItemActivations } from './itemActivations';

describe('attivazioni delle armi', () => {
    const lookup = (id: string) => getWeapons().find(w => w.id === id);

    it('getWeapons() espone rawDescription (Sparkblade)', () => {
        const spark = getWeapons().find(w => w.name === 'Sparkblade');
        expect(spark?.rawDescription).toContain('Activate');
    });

    it('Sparkblade impugnata: attivazione con 2d4+4 elettrico; nello zaino niente', () => {
        const spark = getWeapons().find(w => w.name === 'Sparkblade')!;
        const wielded = { equipment: [{ id: spark.id, name: spark.name, bulk: 1, wielded: true }] } as unknown as Character;
        const list = collectActiveItemActivations(wielded, lookup);
        expect(list).toHaveLength(1);
        const texts = list[0].activations.flatMap(a => a.damages.map(activationDamageText));
        expect(texts.some(t => /2d4\+4.*electricity/i.test(t.replace(/\s/g, ' ')))).toBe(true);
        const stowed = { equipment: [{ id: spark.id, name: spark.name, bulk: 1 }] } as unknown as Character;
        expect(collectActiveItemActivations(stowed, lookup)).toEqual([]);
    });
});
