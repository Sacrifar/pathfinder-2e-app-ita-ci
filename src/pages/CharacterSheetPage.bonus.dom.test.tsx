// @vitest-environment happy-dom
/**
 * Bonus scritti a mano, dalla libreria e dalla raccolta degli effetti (zona 3b, voce 12): i numeri della scheda vera si leggono prima, durante e
 * dopo, e tolto tutto tornano quelli di partenza. Gli attesi vengono dalle regole (Player Core: tipi di bonus; description di Heroism e False
 * Vitality), calcolati a mano.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import {
    apriNumeri, BASE, carta, carte, condizione, finestraBonus, numeri, type Numeri, preimpostato, preparaNumeri, pulito, ricaricaNumeri, togli,
} from './numeriSchedaTestUtils';
import { personaggio } from './personaggioTestUtils';
import { apriScheda, assesta, chiudiPagina, conTesto, premi, pulsante, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(preparaNumeri);
afterEach(chiudiPagina);

/** Il campo del modulo con questa etichetta. */
const campo = (etichetta: string) => uno<HTMLInputElement>('input, select', conTesto('.custom-buff-form .form-group', etichetta));
interface Modulo { nome: string; valore: number; tipo?: string; su: string; resistenza?: string; durata?: number; fonte?: string; condizione?: string }
async function compila(m: Modulo) {
    await finestraBonus('Bonus personalizzato');
    await scrivi(campo('Nome'), m.nome);
    await scrivi(campo('Si applica a'), m.su);
    await scrivi(uno<HTMLInputElement>('.custom-buff-form input[type="number"]'), String(m.valore));
    if (m.tipo) await scrivi(campo('Tipo bonus'), m.tipo);
    if (m.resistenza) await scrivi(campo('Tipo di danno'), m.resistenza);
    if (m.durata) await scrivi(campo('Durata'), String(m.durata));
    if (m.fonte) await scrivi(campo('Fonte'), m.fonte);
    if (m.condizione) await scrivi(campo('Condizione'), m.condizione);
}
async function aMano(m: Modulo) {
    await compila(m);
    await premi('.custom-buff-form .add-btn');
}

describe('Bonus scritto a mano', () => {
    it.each<[string, Omit<Modulo, 'nome'>, Partial<Numeri>]>([
        ['CA', { su: 'ac', valore: 2, tipo: 'circumstance' }, { ca: '16' }],
        ['Tempra', { su: 'fortitude', valore: 1, tipo: 'item' }, { tempra: '+7' }],
        ['Riflessi', { su: 'reflex', valore: 2, tipo: 'status' }, { riflessi: '+8' }],
        ['Volontà', { su: 'will', valore: 3, tipo: 'status' }, { volonta: '+6' }],
        ['tutti i tiri salvezza', { su: 'all-saves', valore: 1, tipo: 'circumstance' }, { tempra: '+7', riflessi: '+7', volonta: '+4' }],
        ['Percezione', { su: 'perception', valore: 2, tipo: 'item' }, { percezione: '+7' }],
        ['tiri per colpire', { su: 'attack', valore: 2, tipo: 'status' }, { attacco: '+11/+6/+1' }],
        ['tiri per colpire dei Colpi', { su: 'strike-attack', valore: 1, tipo: 'circumstance' }, { attacco: '+10/+5/+0' }],
        ['danni', { su: 'damage', valore: 3, tipo: 'status' }, { danni: '1d8+7' }],
        ['Velocità', { su: 'speed', valore: 10, tipo: 'status' }, { velocita: '10,5 m' }],
        ['tutte le abilità', { su: 'skill-*', valore: 1, tipo: 'status' }, { acrobazia: '+2', atletica: '+5' }],
        ['una penalità scritta +2 abbassa di 2', { su: 'ac', valore: 2, tipo: 'penalty' }, { ca: '12' }],
        ['una penalità scritta -2 abbassa di 2', { su: 'ac', valore: -2, tipo: 'penalty' }, { ca: '12' }],
        ['senza tipo tiene il segno', { su: 'ac', valore: 2, tipo: 'untyped' }, { ca: '16' }],
        ['un numero negativo di status abbassa', { su: 'will', valore: -1, tipo: 'status' }, { volonta: '+2' }],
    ])('%s', async (_caso, modulo, cambia) => {
        await apriNumeri();
        await aMano({ nome: 'Dono del bosco', ...modulo });
        expect(numeri()).toEqual({ ...BASE, ...cambia });
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual({ ...BASE, ...cambia });
        await togli('Dono del bosco');
        expect(numeri(), 'tolto').toEqual(BASE);
    });

    // «If you have multiple bonuses of the same type, you use only the highest» (Player Core, Bonuses and Penalties)
    it.each(['status', 'item', 'circumstance'])('più bonus dello stesso tipo (%s): vale il più alto, tolto lui il secondo', async tipo => {
        await apriNumeri();
        await aMano({ nome: 'Uno', su: 'will', valore: 1, tipo });
        await aMano({ nome: 'Tre', su: 'will', valore: 3, tipo });
        await aMano({ nome: 'Due', su: 'will', valore: 2, tipo });
        expect(numeri()).toEqual({ ...BASE, volonta: '+6' });
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual({ ...BASE, volonta: '+6' });
        await togli('Tre');
        expect(numeri()).toEqual({ ...BASE, volonta: '+5' });
    });

    it('CD degli incantesimi: +1 e ritorno', async () => {
        // Mago di 1° livello, Int +4, addestrato: CD 10 + 4 + 3 = 17
        await apriScheda(personaggio('Wizard', { level: 1 }));
        await scheda('spells');
        const cd = () => tutti('.main-content-area *').filter(n => !n.children.length).map(pulito).join(' ').match(/CD[^\d]{0,30}(\d+)/)?.[1];
        expect(cd()).toBe('17');
        await aMano({ nome: 'Focus', su: 'spell-dc', valore: 1, tipo: 'status' });
        expect(cd()).toBe('18');
        await togli('Focus');
        expect(cd()).toBe('17');
    });

    it('nome, fonte e durata si leggono sulla carta; il nome vuoto non si aggiunge', async () => {
        await apriNumeri();
        await compila({ nome: '   ', su: 'ac', valore: 1 });
        expect(uno<HTMLButtonElement>('.custom-buff-form .add-btn').disabled).toBe(true);
        await premi(pulsante('Annulla', uno('.custom-buff-form')));
        expect(carte()).toEqual([]);
        await aMano({ nome: 'Dono del bosco', su: 'ac', valore: 1, tipo: 'circumstance', durata: 3, fonte: 'Vecchia driade' });
        const scritto = pulito(carta('Dono del bosco'));
        for (const pezzo of ['Dono del bosco', '+1', 'Circostanza', '3 round', 'Vecchia driade']) expect(scritto).toContain(pezzo);
    });

    it('con una condizione non è sempre attivo: diventa una spunta da accendere, e tolto il bonus sparisce anche la spunta', async () => {
        await apriNumeri();
        await aMano({ nome: 'Coraggio', su: 'will', valore: 2, tipo: 'status', condizione: 'contro la paura' });
        expect(numeri()).toEqual(BASE);
        if (uno('.situational-header').getAttribute('aria-expanded') === 'false') await premi('.situational-header');
        const spunte = () => tutti('.situational-roll .situational-toggle').filter(r => r.textContent!.includes('Coraggio'));
        expect(spunte()).toHaveLength(1);
        expect(pulito(spunte()[0])).toMatch(/\+2.*Volontà.*contro la paura/i);
        const casella = () => uno<HTMLInputElement>('input', spunte()[0]);
        expect(casella().checked).toBe(false);
        await premi(casella());
        expect(casella().checked).toBe(true);
        await togli('Coraggio');
        expect(carte()).toEqual([]);
        expect(spunte()).toEqual([]);
        expect(numeri()).toEqual(BASE);
    });

    it('una resistenza: compare in Difesa col suo valore e sparisce con il bonus; a zero non si aggiunge', async () => {
        await apriNumeri();
        await compila({ nome: 'Pelle di brace', su: 'resistance', valore: 0, resistenza: 'fire' });
        expect(uno<HTMLButtonElement>('.custom-buff-form .add-btn').disabled).toBe(true);
        await scrivi(uno<HTMLInputElement>('.custom-buff-form input[type="number"]'), '5');
        await premi('.custom-buff-form .add-btn');
        expect(pulito(carta('Pelle di brace'))).toContain('Fuoco');
        await scheda('defense');
        expect(tutti('.resistance-item').map(pulito).join()).toMatch(/Fuoco.*5/);
        await togli('Pelle di brace');
        expect(tutti('.resistance-item')).toEqual([]);
    });
});

describe('Bonus dalla libreria', () => {
    const riga = (nome: string) => tutti('.custom-buff-library > .cpm-list > .cpm-row').find(r => pulito(uno('.cpm-row-name', r)) === nome)!;
    const nomi = () => tutti('.custom-buff-library > .cpm-list > .cpm-row .cpm-row-name').map(pulito);
    const chiudi = () => premi('.buff-browser-modal .modal-close');

    it('salvato come modello si applica, si toglie dalla carta e si riapplica', async () => {
        await apriNumeri();
        await compila({ nome: 'Benedizione antica', su: 'all-saves', valore: 2, tipo: 'status' });
        await premi(pulsante('Salva come modello'));
        expect(numeri(), 'salvare il modello non lo applica').toEqual(BASE);
        await premi(pulsante('Applica', riga('Benedizione antica')));
        const con = { ...BASE, tempra: '+8', riflessi: '+8', volonta: '+5' };
        expect(numeri()).toEqual(con);
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual(con);
        await togli('Benedizione antica');
        expect(numeri()).toEqual(BASE);
        await finestraBonus('Libreria');
        await premi(pulsante('Applica', riga('Benedizione antica')));
        expect(numeri()).toEqual(con);
        await finestraBonus('Libreria');
        await premi(pulsante('Rimuovi', uno('.cbl-applied')));
        expect(numeri(), 'tolto dall\'elenco degli applicati').toEqual(BASE);
    });

    it('con due modelli «Applica» e «Rimuovi» agiscono sulla riga premuta', async () => {
        await apriNumeri();
        for (const [nome, su] of [['Scorza', 'ac'], ['Calma', 'will']]) {
            await compila({ nome, su, valore: 2, tipo: 'status' });
            await premi(pulsante('Salva come modello'));
            await chiudi();
        }
        await finestraBonus('Libreria');
        expect(nomi()).toEqual(['Scorza', 'Calma']);
        await premi(pulsante('Applica', riga('Calma')));
        expect(numeri(), 'applicato il secondo').toEqual({ ...BASE, volonta: '+5' });
        await finestraBonus('Libreria');
        await premi(pulsante('Applica', riga('Scorza')));
        expect(numeri()).toEqual({ ...BASE, ca: '16', volonta: '+5' });
        await finestraBonus('Libreria');
        const applicati = () => tutti<HTMLButtonElement>('.cbl-applied button').filter(b => pulito(b) === 'Rimuovi');
        expect(applicati()).toHaveLength(2);
        await premi(applicati()[1]);
        expect(numeri(), 'tolto il secondo applicato').toEqual({ ...BASE, volonta: '+5' });
        await ricaricaNumeri();
        expect(numeri(), 'dopo la ricarica').toEqual({ ...BASE, volonta: '+5' });
    });

    it('creato, cambiato, copiato ed eliminato; quello già applicato resta sulla scheda', async () => {
        await apriNumeri();
        await finestraBonus('Libreria');
        await premi(pulsante('+ Nuovo'));
        const editor = () => uno('.custom-pack-modal');
        const valore = () => conTesto('.custom-pack-modal .cpm-field', 'Valore').querySelector<HTMLInputElement>('input')!;
        const bersaglio = () => conTesto('.custom-pack-modal .cpm-field', 'Bersaglio').querySelector<HTMLSelectElement>('select')!;
        await scrivi(uno<HTMLInputElement>('input[aria-label="Nome"]', editor()), 'Scudo di luce');
        expect(pulsante('Salva', editor()).disabled, 'senza effetti non si salva').toBe(true);
        await premi(tutti<HTMLButtonElement>('.cpm-add-effect button, .cpm-effect-add button', editor())[0] ?? pulsante(/Aggiungi/, editor()));
        await scrivi(bersaglio(), 'ac');
        await scrivi(valore(), '1');
        await premi(pulsante('Salva', editor()));
        await premi(pulsante('Applica', riga('Scudo di luce')));
        expect(numeri()).toEqual({ ...BASE, ca: '15' });

        await finestraBonus('Libreria');
        await premi(pulsante('Copia', riga('Scudo di luce')));
        await premi(pulsante('Modifica', riga('Scudo di luce (copia)')));
        await scrivi(valore(), '3');
        await premi(pulsante('Salva', editor()));
        expect(nomi().sort()).toEqual(['Scudo di luce', 'Scudo di luce (copia)']);

        const chiedi = vi.fn(() => false);
        vi.stubGlobal('confirm', chiedi);
        await premi(pulsante('Elimina', riga('Scudo di luce')));
        expect(chiedi).toHaveBeenCalledOnce();
        expect(nomi(), 'detto di no resta').toContain('Scudo di luce');
        chiedi.mockReturnValue(true);
        await premi(pulsante('Elimina', riga('Scudo di luce')));
        expect(nomi()).toEqual(['Scudo di luce (copia)']);
        await chiudi();
        expect(numeri(), 'eliminare il modello non tocca la scheda').toEqual({ ...BASE, ca: '15' });

        await finestraBonus('Libreria');
        await premi(pulsante('Applica', riga('Scudo di luce (copia)')));
        expect(numeri().ca, 'due bonus di status: vale il +3').toBe('17');
        await togli('Scudo di luce (copia)');
        await togli('Scudo di luce');
        expect(numeri()).toEqual(BASE);
    });
});

describe('Effetti della raccolta', () => {
    async function effetto(nome: string, grado?: string) {
        await finestraBonus('Effetti');
        await scrivi(uno<HTMLInputElement>('.effect-library-search'), nome);
        await assesta();
        await premi(tutti('.effect-library-row').find(r => pulito(uno('.preset-name', r)) === nome)!);
        if (grado) await scrivi(uno<HTMLSelectElement>('.effect-library-controls select'), grado);
        await premi('.effect-library-detail .add-btn');
    }
    async function danno(quanti: number) {
        await premi('.hp-bar-container');
        const dado = uno<HTMLInputElement>('.hp-custom-input[aria-label="PF personalizzati"]');
        await scrivi(dado, String(-quanti));
        await act(async () => { dado.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
        await assesta();
        await premi('.hp-modal-close');
    }

    it('Eroismo di 6° grado: +2 di status a tiri per colpire, Percezione, tiri salvezza e abilità', async () => {
        await apriNumeri();
        await effetto('Eroismo', '6');
        const con = { ...BASE, tempra: '+8', riflessi: '+8', volonta: '+5', percezione: '+7', acrobazia: '+3', atletica: '+6', attacco: '+11/+6/+1' };
        expect(numeri()).toEqual(con);
        await preimpostato('Benedizione');
        expect(numeri(), 'Benedizione è di status e più bassa').toEqual(con);
        await condizione('Spaventato', 1);
        expect(numeri(), 'bonus e penalità di status si sommano').toMatchObject({ ca: '13', tempra: '+7', attacco: '+10/+5/+0' });
        await togli('Eroismo');
        expect(numeri()).toMatchObject({ ca: '13', tempra: '+5', attacco: '+9/+4/-1' });
        await togli('Benedizione');
        await togli('Spaventato');
        expect(numeri()).toEqual(BASE);
    });

    it('Vitalità Falsa: 10 PF temporanei che assorbono i danni; tolto l\'effetto, il resto se ne va', async () => {
        await apriNumeri();
        await effetto('Vitalità Falsa', '2');
        expect(numeri()).toEqual({ ...BASE, pf: '19/19 +10' });
        await danno(4);
        expect(numeri().pf).toBe('19/19 +6');
        await ricaricaNumeri();
        expect(numeri().pf, 'dopo la ricarica').toBe('19/19 +6');
        await danno(8);
        expect(numeri().pf).toBe('17/19');
        await togli('Vitalità Falsa');
        expect(numeri()).toEqual({ ...BASE, pf: '17/19' });
        await effetto('Vitalità Falsa', '3');
        expect(numeri().pf, 'di 3° grado 13').toBe('17/19 +13');
        await togli('Vitalità Falsa');
        expect(numeri().pf).toBe('17/19');
    });
});
