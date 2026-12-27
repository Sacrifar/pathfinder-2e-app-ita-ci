import { describe, it, expect } from 'vitest';
import { it as itDict } from '../i18n/it';
import { en } from '../i18n/en';

describe('etichette delle opzioni di scelta (select Scelte giornaliere, Counterclockwork Focus)', () => {
    it('"none" e "cold-iron" hanno una voce in italiano e in inglese', () => {
        const itD = itDict as Record<string, string>;
        const enD = en as Record<string, string>;
        expect(itD['situational.pickOption.none']).toBe('Nessuno');
        expect(itD['situational.pickOption.cold-iron']).toBe('Ferro freddo');
        expect(enD['situational.pickOption.none']).toBe('None');
        expect(enD['situational.pickOption.cold-iron']).toBe('Cold Iron');
    });
});
