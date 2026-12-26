// @vitest-environment happy-dom
/**
 * Cambio di classe dalla scheda vera: repertorio, distintivi e versioni potenziate della vecchia classe non passano alla nuova.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { classe, incantesimo, personaggio } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Apre la sottoscheda della classe, che e' la prima. */
async function apriClasse() {
    await scheda('spells');
    await premi(tutti('.spell-subtabs button')[0]);
}
/** Gli incantesimi scritti sotto un grado; l'asterisco vuol dire distintivo. */
const grado = (n: number) => tutti(`#spell-rank-rows-${n} .spell-row:not(.placeholder)`).map(r => uno('.spell-row-name', r).textContent!.trim()
    + (r.querySelector('.signature-icon, .spell-row-signature input:checked') ? '*' : ''));
const gradi = () => [1, 2, 3].map(grado);

it('un bardo che diventa stregone parte senza repertorio, e Paura reimparata non e\' distintiva ne\' potenziata', async () => {
    const [frastornare, lenire, paura] = ['Daze', 'Soothe', 'Fear'].map(incantesimo);
    await apriScheda(personaggio('Bard', { level: 5 }, c => ({ ...c, spellcasting: {
        ...c.spellcasting!, knownSpells: [frastornare, lenire, paura], signatureSpells: [paura], heightenedSpells: [{ spellId: lenire, heightenedLevel: 2 }],
    } })));
    await apriClasse();
    expect(gradi()).toEqual([['Lenire', 'Paura*'], ['Lenire', 'Paura*'], ['Paura*']]);

    await premi('[data-testid="plan-class"]');
    await premi(`[data-testid="class-${classe('Sorcerer')}"]`);
    await premi('.class-browser .modal-btn-primary');
    for (const ricaricata of [false, true]) {
        if (ricaricata) await riapri();
        await apriClasse();
        expect(gradi(), `ricaricata: ${ricaricata}`).toEqual([[], [], []]);
        // Le righe dipendono dai conosciuti: distintivi e versioni potenziate rimasti si vedrebbero solo dopo
        const { knownSpells, signatureSpells = [], heightenedSpells = [] } = salvato().spellcasting!;
        expect({ knownSpells, signatureSpells, heightenedSpells }).toEqual({ knownSpells: [], signatureSpells: [], heightenedSpells: [] });
    }

    await premi('#spell-rank-rows-1 .spell-row.placeholder');
    await scrivi(uno<HTMLInputElement>('.spell-browser-modal .search-input'), 'Paura');
    await premi(tutti('.spell-list-item').find(e => /^\s*Paura(?!\w)/.test(e.textContent!)) ?? conTesto('.spell-list-item', 'Paura'));
    await premi('.add-spell-btn');
    expect(gradi()).toEqual([['Paura'], [], []]);
});
