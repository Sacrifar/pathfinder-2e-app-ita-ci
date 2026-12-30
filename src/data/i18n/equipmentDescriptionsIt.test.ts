import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync('src/data/i18n/' + file + '.it.json', 'utf8');
const descriptions = (file: string): Record<string, string> => JSON.parse(read(file)).descriptions;
const wrongCover = /\b(?:riparo standard|copertura (?:minore|standard)(?:, (?:minore|standard))?(?:, | (?:o|e) )superiore|copertura (?:normale|superiore))\b/i;

describe('Descrizioni italiane dell’equipaggiamento', () => {
    it('Argyrzei mette il materiale dopo rune e cifra', () => {
        expect(read('creatures-tranche-texts/l48')).toContain("spada bastarda poderosa di ferimento +1 d'argento");
    });

    it('usa la qualità dei materiali in nomi, tabelle e descrizioni', () => {
        const equipment = read('equipment');
        expect(equipment.includes('Sfera in Lega (di qualità bassa)')).toBe(true);
        expect(equipment.includes('Cotta di Maglia Elfica (di qualità standard)')).toBe(true);
        for (const file of ['equipment', 'equipment-combat', 'feats', 'spells']) {
            const wrong = read(file).match(/\bgrado (?:basso|standard|alto)\b|(?:argento|adamantio|argentalba|ferro freddo|vetro del trono) di (?:alta qualità|bassa qualità|alto grado)|>(?:Alta qualità|Bassa qualità|Alto grado|Grado (?:superiore|elevato)|Qualità superiore)</gi);
            expect(wrong, file).toBeNull();
        }
    });

    it('i cinque fucili usano il nome dell’attivazione mostrato sul Colpo', () => {
        const combat = descriptions('equipment-combat');
        for (const id of ['FU9tZ3neEPM8szay', 'Gfu13B6b9eDdHCtV', '5TOdQaW1XEjDhTP0', 'ywUMtG1viqbnDFYT', 'h1G2xCiMrHd7uFko']) {
            expect.soft(combat[id], id).toContain('Attivazione—Colpo del Draghetto');
        }
        expect(combat.Gfu13B6b9eDdHCtV).toContain('Se poggia al suolo, cade @UUID[Compendium.pf2e.conditionitems.Item.Prone]{Prono}.');
    });

    it('la giusarma di Sorshen resta di argentalba anche trasformata in bastone', () => {
        const text = descriptions('equipment-combat').yYVbgyLGfhRJaNEY;
        expect(text).toContain('+4 di argentalba di qualità alta');
        expect(text).toContain('resta un oggetto di argentalba di qualità alta');
    });

    it('il materiale segue le rune e la cifra anche con più rune e collegamenti', () => {
        const combat = descriptions('equipment-combat');
        const items = descriptions('equipment');
        expect(combat.LKIs3LJqrKNP2yrx).toContain("spada d'arme poderosa superiore +2 di adamantio");
        expect(combat.nz1v5aetUZVLBlvg).toContain("{vitalizzante superiore} +3 d'argento");
        expect(combat.FXY5YezrQ13dubnd.match(/\+[34] in ferro freddo/g)).toHaveLength(6);
        expect(items.Cu9r7tKPL5lYbFSR).toContain("bastone animato poderoso +1 d'argento");
        expect(items.vHZSx5f093Wrivzn).toContain("giaco di maglia +1 d'argento");
        // Il grado può qualificare direttamente il nome di base (cotta di maglia elfica).
        const beforeRunes = /\b(?:adamantio|argento|argentalba|ferro freddo|oricalco|legno di pesco|legno crepuscolare|ossidiana|pelle di drago|di (?:grado \w+|alto grado|bassa qualità|qualità \w+)) (?:\+[1-4]|(?:animata |astrale )?(?:poderos[ao]|resiliente)\b[^<+]*\+[1-4])/i;
        for (const [id, desc] of Object.entries({ ...items, ...combat })) expect(desc, id).not.toMatch(beforeRunes);
        expect(combat['2IRTceMDqmHfEwcf']).toContain('cotta di maglia elfica resiliente maggiore, fortificazione superiore +3 di qualità alta');
    });

    it('riconosce i gradi di copertura in elenco senza confonderli con altri aggettivi', () => {
        expect('copertura standard o superiore').toMatch(wrongCover);
        expect('copertura minore, standard o superiore').toMatch(wrongCover);
        expect('copertura minore, standard o maggiore').not.toMatch(wrongCover);
        expect('copertura standard o una fortificazione superiore').not.toMatch(wrongCover);
        expect('copertura normalmente disponibile').not.toMatch(wrongCover);
    });

    it('Andare in Copertura distingue la copertura standard da quella maggiore', () => {
        expect(descriptions('equipment').fOfNBgb6xbu8eA4e).toContain('benefici della copertura standard');
        expect(descriptions('actions').ust1jJSCZQUhBZIz).toContain('copertura maggiore');
        for (const file of ['actions', 'equipment', 'equipment-combat', 'spells', 'feats', 'creatures-mc-texts/t07',
            'creatures-evoc-texts/e04', 'creatures-tranche-texts/l10', 'creatures-tranche-texts/l55']) {
            expect.soft(read(file).match(wrongCover)?.[0], file).toBeUndefined();
        }
        expect(descriptions('equipment').bKc5f8dAOjv1kwQ2).toContain('copertura minore, standard o maggiore');
        expect(descriptions('spells').MMIPT6jfwHfLPkm5.match(/copertura \w+/g)).toEqual([
            'copertura minore', 'copertura standard', 'copertura maggiore',
        ]);
    });
});
