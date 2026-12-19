import { describe, expect, it } from 'vitest';
import featsIt from './i18n/feats.it.json';
import spellsIt from './i18n/spells.it.json';

/**
 * Nel Remaster il ki si chiama qi. I contenuti Legacy che anche in inglese dicono «ki» restano così (glossario: «incantesimi ki»);
 * dove il nome inglese è già «Qi», l'italiano non torna a «ki».
 */
const files = [featsIt, spellsIt] as unknown as Array<{ names: Record<string, string>; descriptions: Record<string, string> }>;

describe('qi, non ki, dove il nome è Remaster', () => {
    it('i nomi con «Qi» in inglese dicono «Qi» anche in italiano', () => {
        const names = files.flatMap(file => Object.entries(file.names)).filter(([en]) => /\bQi\b/.test(en));
        expect(names.length).toBeGreaterThan(10);
        expect(names.filter(([, nameIt]) => /\bki\b/i.test(nameIt))).toEqual([]);
    });

    it('chi rimanda a un talento o incantesimo «Qi» non lo chiama anche «ki»', () => {
        const linked = files.flatMap(file => Object.entries(file.descriptions)).filter(([, text]) => /Item\.[^\]]*\bQi\b/.test(text));
        expect(linked.length).toBeGreaterThan(5);
        expect(linked.filter(([, text]) => /incantesim\w+ ki\b|\bcolpo ki\b/i.test(text)).map(([id]) => id)).toEqual([]);
    });
});

describe('Allievo della Perfezione in italiano', () => {
    const { descriptions } = files[0];

    it('la dedizione fa scegliere l\'incantesimo come il talento Incantesimi del Qi', () => {
        expect(descriptions.eHjqNXgylSuvA887).toContain('a tua scelta @UUID[Compendium.pf2e.spells-srd.Item.Inner Upheaval], @UUID[Compendium.pf2e.spells-srd.Item.Qi Rush] o un altro incantesimo qi da monaco di 1° rango a cui hai accesso');
    });

    it('Resistenza Perfetta non lascia il nome dell\'archetipo in inglese', () => {
        expect(descriptions.QN55ToyJIjxgPmhs).toContain('un incantesimo ki da Allievo della Perfezione');
        expect(descriptions.QN55ToyJIjxgPmhs).not.toContain('Student of Perfection');
    });
});
