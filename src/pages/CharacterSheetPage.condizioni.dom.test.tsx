// @vitest-environment happy-dom
/**
 * Condizioni e bonus pronti messi, cambiati e tolti con i pulsanti della scheda vera (zona 3b, voce 12): i numeri si leggono prima, durante e
 * dopo, e tolto tutto tornano quelli di partenza. Gli attesi vengono dalle regole (Player Core: condizioni, tipi di bonus), calcolati a mano.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { apriNumeri, BASE, carta, carte, condizione, numeri, type Numeri, preimpostato, preparaNumeri, pulito, ricaricaNumeri, togli } from './numeriSchedaTestUtils';
import { chiudiPagina, premi, pulsante, uno } from './schedaVeraTestUtils';

beforeEach(preparaNumeri);
afterEach(chiudiPagina);

const cambiaValore = (nome: string, segno: '+' | '-') => premi(pulsante(segno, uno('.condition-value-control', carta(nome))));

describe('Condizioni', () => {
    it.each<[string, number | undefined, Partial<Numeri>, string]>([
        ['Spaventato', 2, { ca: '12', tempra: '+4', riflessi: '+4', volonta: '+1', percezione: '+3', acrobazia: '-1', atletica: '+2', cd: '15', attacco: '+7/+2/-3' }, 'tutte le prove e le CD, non i danni'],
        ['Nauseato', 1, { ca: '13', tempra: '+5', riflessi: '+5', volonta: '+2', percezione: '+4', acrobazia: '+0', atletica: '+3', cd: '16', attacco: '+8/+3/-2' }, 'tutte le prove e le CD'],
        ['Maldestro', 2, { ca: '12', riflessi: '+4', acrobazia: '-1' }, 'quello che usa la Destrezza'],
        ['Indebolito', 1, { atletica: '+3', cd: '16', attacco: '+8/+3/-2', danni: '1d8+3' }, 'quello che usa la Forza, anche i danni'],
        ['Sbigottito', 2, { volonta: '+1', percezione: '+3' }, 'quello che usa Intelligenza, Saggezza e Carisma'],
        ['Affaticato', undefined, { ca: '13', tempra: '+5', riflessi: '+5', volonta: '+2' }, 'CA e tiri salvezza'],
        ['Impreparato', undefined, { ca: '12' }, 'solo la CA'],
        ['Prono', undefined, { ca: '12', attacco: '+7/+2/-3' }, 'impreparato, e -2 ai tiri per colpire'],
    ])('%s %s: cambia i suoi numeri e, tolta, tornano quelli di prima', async (nome, valore, cambia) => {
        await apriNumeri();
        await condizione(nome, valore);
        expect(numeri()).toEqual({ ...BASE, ...cambia });
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual({ ...BASE, ...cambia });
        await togli(nome);
        expect(numeri(), 'tolta').toEqual(BASE);
        expect(carte()).toEqual([]);
    });

    it('Risucchiato: toglie PF e massimo; tolto, il massimo torna e i PF persi no', async () => {
        await apriNumeri();
        await condizione('Risucchiato', 2);
        expect(numeri()).toEqual({ ...BASE, tempra: '+4', pf: '17/17' });
        await togli('Risucchiato');
        expect(numeri()).toEqual({ ...BASE, pf: '17/19' });
    });

    it('il valore cambia con + e -, e si ferma a 1', async () => {
        await apriNumeri();
        await condizione('Spaventato', 2);
        await cambiaValore('Spaventato', '+');
        expect(numeri().ca).toBe('11');
        await cambiaValore('Spaventato', '-');
        await cambiaValore('Spaventato', '-');
        expect(numeri().ca).toBe('13');
        expect(pulsante('-', uno('.condition-value-control', carta('Spaventato'))).disabled).toBe(true);
    });

    it('due penalità di status non si sommano, una di circostanza sì; tolta una resta l\'altra', async () => {
        await apriNumeri();
        await condizione('Spaventato', 1);
        await condizione('Maldestro', 2);
        expect(numeri()).toMatchObject({ ca: '12', riflessi: '+4', tempra: '+5', attacco: '+8/+3/-2' });
        await condizione('Impreparato');
        expect(numeri().ca).toBe('10');
        await togli('Maldestro');
        expect(numeri()).toMatchObject({ ca: '11', riflessi: '+5', tempra: '+5' });
        await togli('Impreparato');
        await togli('Spaventato');
        expect(numeri()).toEqual(BASE);
    });

    it('Privo di Sensi: CA -4 e impreparato, Riflessi e Percezione -4; al risveglio resta prono', async () => {
        await apriNumeri();
        await condizione('Privo di Sensi');
        expect(numeri()).toMatchObject({ ca: '8', riflessi: '+2', percezione: '+1', tempra: '+6', volonta: '+3' });
        await togli('Privo di Sensi');
        expect(numeri()).toEqual({ ...BASE, ca: '12', attacco: '+7/+2/-3' });
        await togli('Prono');
        expect(numeri()).toEqual(BASE);
    });
});

describe('Bonus preimpostati', () => {
    it.each<[string, Partial<Numeri>, string]>([
        ['Benedizione', { attacco: '+10/+5/+0' }, '10 round'],
        ['Armatura Mistica', { ca: '15' }, 'Fino alle prossime preparazioni giornaliere'],
        ['Eroismo (tiri salvezza)', { tempra: '+7', riflessi: '+7', volonta: '+4' }, '100 round'],
        ['Eroismo (attacco)', { attacco: '+10/+5/+0' }, '100 round'],
    ])('%s: bonus, durata scritta e ritorno ai numeri di prima', async (nome, cambia, durata) => {
        await apriNumeri();
        await preimpostato(nome);
        expect(numeri()).toEqual({ ...BASE, ...cambia });
        expect(pulito(carta(nome))).toContain(durata);
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual({ ...BASE, ...cambia });
        await togli(nome);
        expect(numeri(), 'tolto').toEqual(BASE);
    });

    it('la durata sale e scende, resta dopo la ricarica, si ferma a 0 e da lì risale', async () => {
        await apriNumeri();
        await preimpostato('Benedizione');
        const durata = () => uno('.duration-control', carta('Benedizione'));
        await premi(pulsante('+', durata()));
        expect(pulito(uno('span', durata()))).toBe('11 round');
        for (let i = 0; i < 10; i++) await premi(pulsante('-', durata()));
        await ricaricaNumeri();
        expect(pulito(uno('span', durata()))).toBe('1 round');
        expect(numeri().attacco, 'il bonus c\'e\' ancora').toBe('+10/+5/+0');
        // A zero la carta resta (B980): un clic di troppo si annulla con +
        await premi(pulsante('-', durata()));
        expect(pulito(uno('span', durata()))).toBe('0 round');
        expect(pulsante('-', durata()).disabled).toBe(true);
        await premi(pulsante('+', durata()));
        expect(pulito(uno('span', durata()))).toBe('1 round');
        expect(numeri().attacco, 'risalito').toBe('+10/+5/+0');
    });

    it('con due bonus a durata + e - cambiano solo quello premuto', async () => {
        await apriNumeri();
        await preimpostato('Benedizione');
        await preimpostato('Eroismo (attacco)');
        const durata = (nome: string) => uno('.duration-control', carta(nome));
        const durate = () => ['Benedizione', 'Eroismo (attacco)'].map(nome => pulito(uno('span', durata(nome))));
        expect(durate(), '1 minuto e 10 minuti').toEqual(['10 round', '100 round']);
        await premi(pulsante('+', durata('Benedizione')));
        expect(durate()).toEqual(['11 round', '100 round']);
        await premi(pulsante('-', durata('Eroismo (attacco)')));
        await premi(pulsante('-', durata('Eroismo (attacco)')));
        expect(durate()).toEqual(['11 round', '98 round']);
        await ricaricaNumeri();
        expect(durate(), 'dopo la ricarica').toEqual(['11 round', '98 round']);
    });

    it('due bonus di status allo stesso tiro valgono uno solo; tolto il primo resta il secondo', async () => {
        await apriNumeri();
        await preimpostato('Benedizione');
        await preimpostato('Eroismo (attacco)');
        expect(numeri().attacco).toBe('+10/+5/+0');
        await togli('Benedizione');
        expect(carte()).toEqual(['Eroismo (attacco)']);
        expect(numeri().attacco).toBe('+10/+5/+0');
        await togli('Eroismo (attacco)');
        expect(numeri()).toEqual(BASE);
    });
});
