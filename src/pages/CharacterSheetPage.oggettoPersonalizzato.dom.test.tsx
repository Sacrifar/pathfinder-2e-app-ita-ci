// @vitest-environment happy-dom
/**
 * L'oggetto personalizzato creato dalla scheda: ogni campo dell'editor torna dopo la ricarica, i numeri della scheda lo seguono quando si
 * investe, si modifica e si elimina, i limiti del modulo e «Paga subito».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { apriScheda, chiudiPagina, conTesto, guerriero, monete, premi, pulsante, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';
import { apriNumeri, BASE, pulito } from './numeriSchedaTestUtils';
import { compila, effetto, leggiScheda as leggi, letti, LUNGHE, preparaPacchetto, pulisciPacchetto, ricarica, type Voci } from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const modulo = () => uno('.custom-item-modal');
const salva = () => premi(pulsante(/^(Aggiungi all'inventario|Salva)/, modulo()));
const voce = (nome: string) => conTesto('.gear-item', nome);
const oggetti = () => tutti('.gear-item .gear-name').map(pulito);

/** Equipaggiamento → Aggiungi → Crea oggetto personalizzato. */
async function crea() {
    await scheda('gear');
    await premi(pulsante('+ Aggiungi equip.'));
    await premi(pulsante('+ Crea oggetto personalizzato'));
}
const copie = (nome: string) => tutti('.gear-item').filter(n => pulito(n).includes(nome));
async function modifica(nome: string, copia = 0) {
    await scheda('gear');
    await premi(copie(nome)[copia] ?? voce(nome));
    await premi(pulsante('Modifica', uno('.modal-actions-gear')));
}
async function aggiungi(che: 'modificatore' | 'attivazione', voci: Voci) {
    await premi(pulsante(`Aggiungi ${che}`, modulo()));
    await compila(voci, tutti(`[data-testid=custom-${che === 'attivazione' ? 'activation' : 'modifier'}]`).at(-1)!);
}

describe('Ogni campo torna', LUNGHE, () => {
    it('contenitore con modificatori di ogni tipo, attivazioni, incantesimo ed effetti; cambiato un campo gli altri restano', async () => {
        await apriNumeri();
        await crea();
        const VOCI: Voci = {
            Nome: 'Borsa del Corvo', Livello: '7', 'Prezzo (mo)': '12.5', Volume: '1', Quantità: '2', Rarità: 'Non comune',
            "L'oggetto è un contenitore": true, 'Capacità (Volume)': '6', Tratti: 'magical, raven', 'Uso (es. impugnato con 1 mano, mantello indossato)': 'indossato',
            Descrizione: 'Prima riga\nSeconda riga', 'Investibile (funziona solo se investito)': true,
        };
        await compila(VOCI, modulo());
        const MODIFICATORI: Voci[] = [
            { Tipo: 'Bonus / penalità', 'Si applica a': 'Furtività', 'Tipo di bonus': 'di circostanza', 'Valore (negativo = penalità)': '-2' },
            { Tipo: 'Bonus / penalità', 'Si applica a': 'Una Sapienza specifica', 'Nome della Sapienza': 'Corvi', 'Tipo di bonus': 'di status', 'Valore (negativo = penalità)': '1' },
            { Tipo: 'Resistenza', 'Tipo di danno': 'fire', 'Valore (negativo = penalità)': '5' },
            { Tipo: 'Debolezza', 'Tipo di danno': 'cold', 'Valore (negativo = penalità)': '3' },
            { Tipo: 'Senso', Senso: 'Percezione tellurica', Acutezza: 'vago', 'Portata (m)': '9' },
            { Tipo: 'Velocità di movimento', Movimento: 'Scalata', 'Velocità (m)': '4,5' },
        ];
        for (const m of MODIFICATORI) await aggiungi('modificatore', m);
        const ATTIVAZIONI: Voci[] = [
            { "Nome dell'attivazione": 'Volo del Corvo', Azioni: '2 azioni', 'Usi (0 = illimitati)': '3', Per: 'settimana', Tratti: 'concentrate, magical',
                'Condizione di attivazione': 'cadi', Requisiti: 'sei all’aperto', Effetto: 'Voli.' },
            { "Nome dell'attivazione": 'Gracchio', Azioni: 'Reazione', 'Usi (0 = illimitati)': '0', Tratti: '', 'Condizione di attivazione': '', Requisiti: '', Effetto: '' },
        ];
        for (const a of ATTIVAZIONI) await aggiungi('attivazione', a);
        await scrivi(uno<HTMLInputElement>('#custom-spell-search'), 'Bless');
        await premi(tutti('.custom-spell-results button').find(b => pulito(b) === 'Benedizione (1)')!);
        await compila({ 'Benedizione > Grado': '3', 'Benedizione > Frequenza': 'Due volte al giorno', 'Benedizione > Tradizione': 'Occulto',
            'Benedizione > Richiede investitura (se l’oggetto è investibile)': false }, modulo());
        await effetto('PF temporanei', { 'Valore (numero o formula)': '@actor.level' }, modulo());
        const prima = letti(modulo());
        const attesi: Voci = { ...VOCI, Categoria: 'Contenitore' };
        const numerati = (nome: string, elenco: Voci[]) => elenco.forEach((v, i) => Object.entries(v).forEach(([k, x]) => { attesi[`${nome}${i ? ` ${i + 1}` : ''} > ${k}`] = x; }));
        numerati('Modificatore', MODIFICATORI);
        numerati('Attivazione', ATTIVAZIONI);
        Object.assign(attesi, { 'Benedizione > Grado': '3', 'Benedizione > Frequenza': 'Due volte al giorno', 'Benedizione > Tradizione': 'Occulto',
            'Benedizione > Richiede investitura (se l’oggetto è investibile)': false, 'PF temporanei > Valore (numero o formula)': '@actor.level', 'PF temporanei > Dal livello': '' });
        expect(prima).toEqual(attesi);
        await salva();
        await ricarica();
        await modifica('Borsa del Corvo');
        // Il nome della Sapienza si salva come la legge la tabella delle abilità, senza maiuscole
        attesi['Modificatore 2 > Nome della Sapienza'] = 'corvi';
        // Due contenitori sono due voci da 1, ognuna con il suo contenuto
        attesi['Quantità'] = '1';
        expect(copie('Borsa del Corvo')).toHaveLength(2);
        expect(letti(modulo())).toEqual(attesi);
        await compila({ 'Attivazione > Usi (0 = illimitati)': '4' }, modulo());
        await salva();
        await ricarica();
        await modifica('Borsa del Corvo');
        expect(copie('Borsa del Corvo')).toHaveLength(2);
        expect(letti(modulo())).toEqual({ ...attesi, 'Attivazione > Usi (0 = illimitati)': '4' });
        await ricarica();
        await modifica('Borsa del Corvo', 1);
        expect(letti(modulo()), 'l’altra copia non cambia').toEqual(attesi);
    });

    it('la pergamena si compila dall’incantesimo e i campi restano modificabili', async () => {
        await apriScheda(guerriero());
        await crea();
        const pergamena = uno('[data-testid=custom-scroll-builder]');
        await scrivi(uno<HTMLInputElement>('#custom-scroll-search', pergamena), 'Fireball');
        await premi(conTesto('.custom-spell-results button', 'Palla di Fuoco', pergamena));
        // Pergamena di 3° grado: oggetto di 5° livello, 30 mo, Volume leggero (GM Core, tabella delle pergamene)
        expect(letti(modulo())).toMatchObject({ Livello: '5', 'Prezzo (mo)': '30', Volume: 'L', Categoria: 'Oggetto monouso' });
        await compila({ Nome: 'Rotolo bruciato', 'Prezzo (mo)': '10' }, modulo());
        await salva();
        await ricarica();
        await modifica('Rotolo bruciato');
        expect(letti(modulo())).toMatchObject({ Nome: 'Rotolo bruciato', Livello: '5', 'Prezzo (mo)': '10' });
    });
});

describe('I numeri della scheda', LUNGHE, () => {
    it('valgono solo da investito, seguono la modifica e tornano di partenza quando si elimina', async () => {
        await apriNumeri();
        await crea();
        await compila({ Nome: 'Amuleto del Corvo', 'Investibile (funziona solo se investito)': true }, modulo());
        await aggiungi('modificatore', { 'Si applica a': 'CA', 'Tipo di bonus': 'di oggetto', 'Valore (negativo = penalità)': '1' });
        await aggiungi('modificatore', { 'Si applica a': 'Acrobazia', 'Tipo di bonus': 'di status', 'Valore (negativo = penalità)': '2' });
        await aggiungi('modificatore', { Tipo: 'Resistenza', 'Tipo di danno': 'fire', 'Valore (negativo = penalità)': '5' });
        await aggiungi('modificatore', { Tipo: 'Debolezza', 'Tipo di danno': 'acid', 'Valore (negativo = penalità)': '3' });
        await aggiungi('modificatore', { Tipo: 'Velocità di movimento', Movimento: 'Scalata', 'Velocità (m)': '4,5' });
        await effetto('Bonus', { Bersaglio: 'PF massimi', 'Tipo di bonus': 'Senza tipo', 'Valore (numero o formula)': '4' }, modulo());
        await effetto('Bonus', { Bersaglio: 'Tiro salvezza', 'Tiro salvezza': 'Volontà', 'Valore (numero o formula)': '1' }, modulo());
        await salva();
        const velocita = () => pulito(conTesto('.physical-stat', 'Velocità'));
        expect(await leggi(), 'non investito').toEqual({ ...BASE, difese: [] });
        expect(velocita(), 'non investito').not.toMatch(/scalat/i);

        const investi = async () => { await scheda('gear'); await premi(uno('.invest-toggle-btn', voce('Amuleto del Corvo'))); };
        await investi();
        // Chi e' a PF pieni resta a PF pieni quando il massimo sale
        const investito = { ...BASE, ca: '15', acrobazia: '+3', volonta: '+4', pf: '23/23', difese: ['Fuoco 5', 'Debolezza Acido 3'] };
        expect(await leggi(), 'investito').toEqual(investito);
        expect(velocita()).toMatch(/7,5 m, scalat\S* 4,5 m/i);
        await ricarica();
        expect(await leggi(), 'dopo la ricarica').toEqual(investito);

        await modifica('Amuleto del Corvo');
        await compila({ 'Modificatore > Valore (negativo = penalità)': '2', 'Modificatore 3 > Tipo di danno': 'cold' }, modulo());
        await salva();
        expect(await leggi(), 'modificato').toEqual({ ...investito, ca: '16', difese: ['Freddo 5', 'Debolezza Acido 3'] });
        await investi();
        expect(await leggi(), 'disinvestito').toEqual({ ...BASE, difese: [] });
        await investi();

        await scheda('gear');
        await premi(uno('.quantity-btn.minus', voce('Amuleto del Corvo')));
        expect(oggetti().some(n => n.includes('Amuleto'))).toBe(false);
        expect(await leggi(), 'eliminato').toEqual({ ...BASE, difese: [] });
        await ricarica();
        expect(await leggi(), 'eliminato e ricaricato').toEqual({ ...BASE, difese: [] });
    });

    it('gli usi spesi di un’attivazione non toccano l’altra e restano spesi dopo la modifica di un altro campo e la ricarica', async () => {
        await apriNumeri();
        await crea();
        await compila({ Nome: 'Corno' }, modulo());
        await aggiungi('attivazione', { "Nome dell'attivazione": 'Squillo', 'Usi (0 = illimitati)': '2', Per: 'giorno' });
        await aggiungi('attivazione', { "Nome dell'attivazione": 'Richiamo', 'Usi (0 = illimitati)': '3', Per: 'giorno' });
        const richiamo = () => conTesto('.custom-item-activation', 'Richiamo').textContent;
        await salva();
        const squillo = async () => { await scheda('gear'); await premi(voce('Corno')); return conTesto('.custom-item-activation', 'Squillo'); };
        expect((await squillo()).textContent).toContain('2/2');
        await premi(pulsante('Usa', await squillo()));
        expect((await squillo()).textContent).toContain('1/2');
        expect(richiamo()).toContain('3/3');
        await premi(pulsante('Modifica', uno('.modal-actions-gear')));
        await compila({ 'Prezzo (mo)': '3' }, modulo());
        await salva();
        await ricarica();
        expect((await squillo()).textContent).toContain('1/2');
        expect(richiamo()).toContain('3/3');
    });
});

describe('Limiti', LUNGHE, () => {
    it('senza nome, con un Volume non valido o una Sapienza senza nome non si salva; Annulla e la X non aggiungono niente', async () => {
        await apriNumeri();
        await crea();
        const spento = () => pulsante("Aggiungi all'inventario", modulo()).disabled;
        expect(spento()).toBe(true);
        await compila({ Nome: '   ' }, modulo());
        expect(spento()).toBe(true);
        await compila({ Nome: 'Sasso' }, modulo());
        expect(spento()).toBe(false);
        await compila({ Volume: 'pesante' }, modulo());
        expect(spento()).toBe(true);
        await compila({ Volume: 'L' }, modulo());
        await aggiungi('modificatore', { 'Si applica a': 'Una Sapienza specifica' });
        expect(spento()).toBe(true);
        await premi(pulsante('Annulla', modulo()));
        await premi(pulsante('+ Crea oggetto personalizzato'));
        expect(letti(modulo()).Nome).toBe('');
        await compila({ Nome: 'Sasso' }, modulo());
        await premi('.modal-close', modulo());
        await premi('.modal-close');
        expect(oggetti().some(n => n.includes('Sasso'))).toBe(false);
    });

    it('numeri vuoti, negativi ed enormi restano nei limiti e non rompono la scheda', async () => {
        await apriNumeri();
        await crea();
        await compila({ Nome: 'Sasso', Livello: '-4', 'Prezzo (mo)': '-1', Quantità: '' }, modulo());
        await aggiungi('modificatore', { 'Si applica a': 'CA', 'Valore (negativo = penalità)': '99' });
        await salva();
        await ricarica();
        await modifica('Sasso');
        expect(letti(modulo())).toMatchObject({ Livello: '0', 'Prezzo (mo)': '0', Quantità: '1', 'Modificatore > Valore (negativo = penalità)': '99' });
        await compila({ Livello: '9999', 'Modificatore > Valore (negativo = penalità)': '-99' }, modulo());
        await salva();
        await ricarica();
        await modifica('Sasso');
        expect(letti(modulo())).toMatchObject({ Livello: '25', 'Modificatore > Valore (negativo = penalità)': '-99' });
    });

    const NUMERO = 'Valore (negativo = penalità)';
    it.each<[string, Voci, string, string[], string[], string]>([
        ['bonus', { 'Si applica a': 'CA' }, NUMERO, ['9999', '100', '-100', '0', '1,5', ''], ['99', '-99'], 'Inserisci un valore intero da −99 a 99, diverso da zero.'],
        ['resistenza', { Tipo: 'Resistenza', 'Tipo di danno': 'fuoco' }, NUMERO, ['9999', '100', '-1', '0', ''], ['99', '1'], 'Inserisci un valore intero da 1 a 99.'],
        ['debolezza', { Tipo: 'Debolezza', 'Tipo di danno': 'freddo' }, NUMERO, ['9999', '100', '-1', '0', ''], ['99', '1'], 'Inserisci un valore intero da 1 a 99.'],
        ['Velocità', { Tipo: 'Velocità di movimento', Movimento: 'Volo' }, 'Velocità (m)', ['9999', '301,5', '-6', '0', ''], ['300', '1,5'], 'Inserisci una velocità da 1,5 a 300 m.'],
        ['tipo di danno', { Tipo: 'Resistenza', [NUMERO]: '5' }, 'Tipo di danno', ['fuocho', ''], ['fuoco', 'fire'], 'Indica un tipo di danno riconosciuto in italiano o in inglese.'],
    ])('un modificatore fuori misura (%s) spegne «Salva» col motivo, non si corregge in silenzio', async (_, voci, campo, fuori, dentro, motivo) => {
        await apriNumeri();
        await crea();
        await compila({ Nome: 'Sasso' }, modulo());
        await aggiungi('modificatore', voci);
        const stato = async (valore: string) => {
            await compila({ [`Modificatore > ${campo}`]: valore }, modulo());
            return [valore, pulsante("Aggiungi all'inventario", modulo()).disabled, tutti('[data-testid=custom-modifier] [role=alert]').map(pulito)];
        };
        for (const valore of fuori) expect(await stato(valore)).toEqual([valore, true, [motivo]]);
        for (const valore of dentro) expect(await stato(valore)).toEqual([valore, false, []]);
        await salva();
        await ricarica();
        await modifica('Sasso');
        expect(letti(modulo())[`Modificatore > ${campo}`]).toBe(dentro.at(-1));
    });

    it('«Paga subito» toglie il prezzo; senza abbastanza monete avvisa e non aggiunge niente', async () => {
        await apriScheda(guerriero({ currency: { pp: 0, gp: 10, sp: 0, cp: 0 } }));
        const paga = async (nome: string, prezzo: string) => {
            await crea();
            await compila({ Nome: nome, 'Prezzo (mo)': prezzo }, modulo());
            await premi('#custom-item-pay');
            await salva();
        };
        await paga('Caro', '11');
        expect(vi.mocked(window.alert).mock.lastCall![0]).toMatch(/insufficienti.*10 mo.*11 mo/i);
        await premi(pulsante('Annulla', modulo()));
        await premi('.modal-close');
        expect(oggetti().some(n => n.includes('Caro'))).toBe(false);
        await paga('Giusto', '4');
        expect(oggetti().some(n => n.includes('Giusto'))).toBe(true);
        // 10 mo meno 4: 600 monete di rame
        expect(monete()).toBe(600);
    });
});
