/**
 * Un solo nome italiano per ogni tipo di drago: quello approvato di `dragonKinds` (creatures-summon.json, glossario «Draghi»), che si usa
 * dopo «Drago» («della Raffica», «d'Oro»). Le altre due tabelle (Discepolo del Drago, incantatori draghi) non devono divergere.
 */
import { describe, expect, it } from 'vitest';
import creaturesIt from '../data/i18n/creatures-summon.json';
import { DRAGON_SPELLCASTERS } from '../data/dragonSpellcasterSpells';
import { getBattleFormChoiceOptionLabel } from './battleFormTab';
import { dragonInstinctName } from './barbarianInstinctLabels';
import { DRAGON_TYPES } from './dragonDisciple';

const kinds: Record<string, string> = creaturesIt.dragonKinds;
/** Il nome come etichetta da solo: senza la preposizione che lo lega a «Drago» */
const alone = (kind: string) => kind.replace(/^(?:d'|dell'|di |del |della |delle |dei |degli )/, '');

describe('nomi italiani dei draghi', () => {
    it('il Discepolo del Drago usa i nomi di dragonKinds', () => {
        const different = Object.values(DRAGON_TYPES).filter(d => d.name in kinds && d.nameIt !== alone(kinds[d.name])).map(d => `${d.name}: ${d.nameIt} ≠ ${alone(kinds[d.name])}`);
        expect(different).toEqual([]);
    });

    it('la tabella degli incantatori draghi usa i nomi di dragonKinds', () => {
        const different = Object.entries(DRAGON_SPELLCASTERS).flatMap(([key, [, nameIt]]) => {
            const name = key.charAt(0).toUpperCase() + key.slice(1);
            return name in kinds && nameIt !== kinds[name] ? [`${name}: ${nameIt} ≠ ${kinds[name]}`] : [];
        });
        expect(different).toEqual([]);
    });

    it.each([['barrage', 'Raffica'], ['delight', 'Gioia'], ['rune', 'Runico'], ['cloud', 'Nuvole']])('%s nella linguetta Forma e nell’istinto del Barbaro: «%s»', (key, expected) => {
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        expect(getBattleFormChoiceOptionLabel(key, `PF2E.Dragon.${label}`, 'it')).toBe(expected);
        expect(dragonInstinctName(key, 'it')).toBe(expected);
    });
});
