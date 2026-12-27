import { describe, expect, it } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { FAMILIAR_ABILITIES_HINT_KEY, familiarAbilitiesHint, familiarAbilitiesHintKey } from './petsPanelLogic';

describe('suggerimento di «Aggiungi» del famiglio', () => {
    it('famiglio senza abilità scelte: il suggerimento c\'è', () => {
        expect(familiarAbilitiesHintKey('familiar', [])).toBe(FAMILIAR_ABILITIES_HINT_KEY);
    });
    it('abilità scelte: il suggerimento sparisce', () => {
        expect(familiarAbilitiesHintKey('familiar', ['amphibious'])).toBeNull();
    });
    it('altri tipi di compagno o nessun tipo: nessun suggerimento (non scelgono abilità del famiglio)', () => {
        expect(familiarAbilitiesHintKey('animal-companion', [])).toBeNull();
        expect(familiarAbilitiesHintKey(null, [])).toBeNull();
    });
    it('il testo riporta il limite e la chiave esiste in en e it', () => {
        expect(familiarAbilitiesHint(en[FAMILIAR_ABILITIES_HINT_KEY], 2)).toContain('up to 2');
        expect(familiarAbilitiesHint(itDict[FAMILIAR_ABILITIES_HINT_KEY], 3)).toContain('fino a 3');
        expect(en[FAMILIAR_ABILITIES_HINT_KEY]).not.toContain('{limit} ');
    });
});
