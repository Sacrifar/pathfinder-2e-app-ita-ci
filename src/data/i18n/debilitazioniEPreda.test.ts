import { beforeAll, describe, expect, it } from 'vitest';
import { getContentDescriptionIt } from '../translations';
import { loadContentTranslations } from './index';

beforeAll(async () => { await loadContentTranslations(); });

describe('Terminologia nelle descrizioni dei talenti', () => {
    it('Debilitazioni Metodiche usa fiancheggiare e copertura minore', () => {
        const testo = getContentDescriptionIt('feat', 'CkK7WwaWnrLXK9sW');
        expect.soft(testo).toContain('non può fiancheggiare né contribuire al fiancheggiamento degli alleati');
        expect(testo).toContain('copertura minore o copertura standard');
    });

    it('Shared Prey nomina Cacciare la Preda sia per i benefici sia per la loro durata', () => {
        const testo = getContentDescriptionIt('feat', 'Aqhsx5duEpBgaPB0');
        expect(testo).toContain('benefici di Cacciare la Preda');
        expect(testo).toContain('finché non usi di nuovo Cacciare la Preda');
    });
});
