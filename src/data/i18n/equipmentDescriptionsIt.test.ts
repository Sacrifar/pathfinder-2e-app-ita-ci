import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync('src/data/i18n/' + file + '.it.json', 'utf8');
const descriptions = (file: string): Record<string, string> => JSON.parse(read(file)).descriptions;

describe('Descrizioni italiane dell’equipaggiamento', () => {
    it('il materiale segue le rune e la cifra anche con più rune e collegamenti', () => {
        const combat = descriptions('equipment-combat');
        const items = descriptions('equipment');
        expect(combat.LKIs3LJqrKNP2yrx).toContain("spada d'arme poderosa superiore +2 di adamantio");
        expect(combat.nz1v5aetUZVLBlvg).toContain("{vitalizzante superiore} +3 d'argento");
        expect(combat.FXY5YezrQ13dubnd.match(/\+[34] in ferro freddo/g)).toHaveLength(6);
        expect(items.Cu9r7tKPL5lYbFSR).toContain("bastone animato poderoso +1 d'argento");
        expect(items.vHZSx5f093Wrivzn).toContain("giaco di maglia +1 d'argento");
        const beforeRunes = /\b(?:adamantio|argento|argentalba|ferro freddo|oricalco|legno di pesco|legno crepuscolare|ossidiana|alverio|pelle di drago)(?: di (?:grado \w+|alto grado|bassa qualità))? (?:\+[1-4]|(?:animata |astrale )?(?:poderos[ao]|resiliente)\b[^<+]*\+[1-4])/i;
        for (const [id, desc] of Object.entries({ ...items, ...combat })) expect(desc, id).not.toMatch(beforeRunes);
    });

    it('Andare in Copertura distingue la copertura standard da quella maggiore', () => {
        expect(descriptions('equipment').fOfNBgb6xbu8eA4e).toContain('benefici della copertura standard');
        expect(descriptions('actions').ust1jJSCZQUhBZIz).toContain('copertura maggiore');
        for (const file of ['actions', 'equipment', 'equipment-combat', 'spells', 'feats', 'creatures-mc-texts/t07',
            'creatures-evoc-texts/e04', 'creatures-tranche-texts/l10', 'creatures-tranche-texts/l55']) {
            expect(read(file).match(/riparo standard|copertura superiore/gi), file).toBeNull();
        }
    });
});
