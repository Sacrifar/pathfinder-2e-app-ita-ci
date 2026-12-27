// @vitest-environment happy-dom
/**
 * Compagni animali, famiglio ed eidolon aggiunti, feriti, curati e cancellati con i pulsanti della scheda vera (zona 3b, voce 18).
 *
 * Gli attesi vengono dalle regole. Compagno animale (Player Core): PF di ascendenza + (6 + Costituzione) per livello, quindi al 3° livello
 * Lupo 6 + 8 x 3 = 30 e Orso 8 + 8 x 3 = 32. Famiglio: 5 PF per livello, 15. Bestia Brutale (Secrets of Magic): For 18, Des 14, Cos 16, Int 8, Sag 12,
 * Car 10; al 5° livello e ogni 5 aumenta quattro attributi diversi, di +1 sotto +4 e di mezzo punto da +4 in su. L'eidolon divide i PF con l'evocatore.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { personaggio, talento } from './personaggioTestUtils';
import { apriScheda, assesta, chiudiPagina, conTesto, guerriero, premi, preparaPagina, pulsante, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const pulito = (nodo: HTMLElement) => nodo.textContent!.replace(/\s+/g, ' ').trim();
const nomi = () => tutti('.pet-card h3').map(pulito);
const carta = (nome: string) => tutti('.pet-card').find(c => pulito(uno('h3', c)) === nome)!;
/** I PF scritti su ogni carta, col suo nome. */
const pfDi = (c: HTMLElement) => pulito(c).match(/PF:? ?(-?\d+ \/ \d+)/)![1];
const pf = () => Object.fromEntries(tutti('.pet-card').map(c => [pulito(uno('h3', c)), pfDi(c)]));
const volte = async (quante: number, gesto: () => Promise<void>) => { for (let i = 0; i < quante; i++) await gesto(); };
const ferisci = (nome: string, quanti = 1) => volte(quanti, () => premi(pulsante('−1 PF', carta(nome))));
const cura = (nome: string, quanti = 1) => volte(quanti, () => premi(pulsante('+1 PF', carta(nome))));
const elimina = (nome: string) => premi(pulsante('Elimina', carta(nome)));
const finestra = () => uno('[data-testid="save-pet"]').closest<HTMLElement>('.modal-overlay, [style*="fixed"]') ?? document.body;

async function scegliTipo(tipo: 'Famiglio' | 'Compagno animale' | 'Eidolon') {
    await premi('[data-testid="add-pet"]');
    await premi(tutti('button').find(b => pulito(b).startsWith(tipo) && b.querySelector('div'))!);
}
async function compagno(nome: string, specie: 'wolf' | 'bear') {
    await scegliTipo('Compagno animale');
    await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), nome);
    await premi(`[data-testid="companion-${specie}"]`);
    await premi('[data-testid="save-pet"]');
}
async function ricarica() {
    await riapri();
    await scheda('pets');
}

describe('Compagni animali e famiglio', () => {
    async function apri() {
        await apriScheda(guerriero({ level: 3, feats: [talento('Pet', 1, 'general')] }));
        await scheda('pets');
        expect(nomi()).toEqual([]);
        await compagno('Zanna', 'wolf');
        await compagno('Bruno', 'bear');
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '32 / 32' });
    }

    it('danno e cura sul secondo: cambia solo lui, si ferma al massimo e resta dopo la ricarica', async () => {
        await apri();
        await ferisci('Bruno', 3);
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '29 / 32' });
        await ricarica();
        expect(pf(), 'dopo la ricarica').toEqual({ Zanna: '30 / 30', Bruno: '29 / 32' });
        await cura('Bruno');
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '30 / 32' });
        await cura('Bruno', 4);
        expect(pf(), 'non supera il massimo').toEqual({ Zanna: '30 / 30', Bruno: '32 / 32' });
        await ferisci('Zanna');
        expect(pf()).toEqual({ Zanna: '29 / 30', Bruno: '32 / 32' });
    });

    it('i PF non scendono sotto zero', async () => {
        await apri();
        await ferisci('Bruno', 34);
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '0 / 32' });
        await cura('Bruno');
        expect(pf().Bruno).toBe('1 / 32');
    });

    it('cancellato il primo resta il secondo con i suoi PF, e poi l\'altro giro', async () => {
        await apri();
        await ferisci('Bruno', 2);
        await elimina('Zanna');
        expect(pf()).toEqual({ Bruno: '30 / 32' });
        await compagno('Nuvola', 'wolf');
        await elimina('Bruno');
        await ricarica();
        expect(pf(), 'dopo la ricarica').toEqual({ Nuvola: '30 / 30' });
    });

    it('due con lo stesso nome e la stessa specie restano due creature distinte', async () => {
        await apri();
        await compagno('Bruno', 'bear');
        const ultimo = () => tutti('.pet-card')[2];
        await premi(pulsante('−1 PF', ultimo()));
        const letti = () => tutti('.pet-card').map(pfDi);
        expect(letti()).toEqual(['30 / 30', '32 / 32', '31 / 32']);
        await premi(pulsante('Elimina', tutti('.pet-card')[1]));
        expect(letti()).toEqual(['30 / 30', '31 / 32']);
    });

    it('senza nome o senza specie non si aggiunge; annullato non resta niente', async () => {
        await apri();
        await scegliTipo('Compagno animale');
        const salva = () => uno<HTMLButtonElement>('[data-testid="save-pet"]');
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), 'Fumo');
        expect(salva().disabled, 'manca la specie').toBe(true);
        await premi('[data-testid="companion-wolf"]');
        expect(salva().disabled).toBe(false);
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), '   ');
        expect(salva().disabled, 'manca il nome').toBe(true);
        await premi(pulsante('Annulla', salva().parentElement!));
        expect(nomi()).toEqual(['Zanna', 'Bruno']);
    });

    it('il famiglio si aggiunge accanto ai compagni e si cancella senza toccarli', async () => {
        await apri();
        await scegliTipo('Famiglio');
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), 'Fuliggine');
        expect(uno<HTMLButtonElement>('[data-testid="save-pet"]').disabled, 'servono le capacità').toBe(true);
        await premi(tutti('div', finestra()).filter(d => pulito(d) === 'Scurovisione').pop()!);
        await premi('[data-testid="save-pet"]');
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '32 / 32', Fuliggine: '15 / 15' });
        const famiglio = (gesto: 'minus' | 'plus') => premi(`[data-testid="familiar-hp-${gesto}"]`, carta('Fuliggine'));
        await volte(3, () => famiglio('minus'));
        await ferisci('Bruno');
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '31 / 32', Fuliggine: '12 / 15' });
        await famiglio('plus');
        await ricarica();
        expect(pf(), 'curato di 1, dopo la ricarica').toEqual({ Zanna: '30 / 30', Bruno: '31 / 32', Fuliggine: '13 / 15' });
        await elimina('Fuliggine');
        await ricarica();
        expect(pf()).toEqual({ Zanna: '30 / 30', Bruno: '31 / 32' });
    });
});

describe('Eidolon', () => {
    async function apri(level: number) {
        await apriScheda(personaggio('Summoner', { level }));
        await scheda('pets');
        await scegliTipo('Eidolon');
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), 'Ruggito');
        await premi(tutti('div', finestra()).filter(d => pulito(d) === 'Bestia').pop()!);
        await premi('[data-testid="save-pet"]');
        expect(nomi()).toEqual(['Ruggito']);
    }
    const attributi = () => tutti('.pet-stat-line').map(pulito).find(r => r.startsWith('FOR '))!;
    const riga = (livello: number) => conTesto('.eidolon-view span', `Livello ${livello} (`).parentElement!;
    const conto = (livello: number) => pulito(uno('span', riga(livello)));
    const tasto = (livello: number, attributo: string) => pulsante(attributo, riga(livello));
    const accesi = (livello: number) => tutti('button[aria-pressed="true"]', riga(livello)).map(pulito);
    const BASE = 'FOR +4, DES +2, COS +3, INT -1, SAG +1, CAR +0';

    it('quattro aumenti diversi, il quinto è spento; tolto uno se ne mette un altro', async () => {
        await apri(5);
        expect(attributi()).toBe(BASE);
        for (const quale of ['DES', 'COS', 'SAG', 'CAR']) await premi(tasto(5, quale));
        expect(conto(5)).toBe('Livello 5 (4/4)');
        expect(attributi()).toBe('FOR +4, DES +3, COS +4, INT -1, SAG +2, CAR +1');
        expect([tasto(5, 'FOR').disabled, tasto(5, 'INT').disabled, tasto(5, 'DES').disabled]).toEqual([true, true, false]);
        await premi(tasto(5, 'CAR'));
        expect(attributi()).toBe('FOR +4, DES +3, COS +4, INT -1, SAG +2, CAR +0');
        await premi(tasto(5, 'INT'));
        expect(accesi(5)).toEqual(['DES', 'COS', 'INT', 'SAG']);
        await ricarica();
        expect(accesi(5), 'dopo la ricarica').toEqual(['DES', 'COS', 'INT', 'SAG']);
        expect(attributi()).toBe('FOR +4, DES +3, COS +4, INT +0, SAG +2, CAR +0');
        for (const quale of ['DES', 'COS', 'SAG', 'INT']) await premi(tasto(5, quale));
        expect(conto(5)).toBe('Livello 5 (0/4)');
        expect(attributi(), 'tolti tutti').toBe(BASE);
    });

    it('da +4 in su servono due aumenti; al 10° livello le due righe sono separate', async () => {
        await apri(10);
        await premi(tasto(5, 'FOR'));
        expect(attributi(), 'mezzo punto non si vede').toBe(BASE);
        await premi(tasto(10, 'FOR'));
        expect(attributi()).toBe(BASE.replace('FOR +4', 'FOR +5'));
        expect([conto(5), conto(10)]).toEqual(['Livello 5 (1/4)', 'Livello 10 (1/4)']);
        await premi(tasto(5, 'FOR'));
        expect(attributi()).toBe(BASE);
        expect([accesi(5), accesi(10)]).toEqual([[], ['FOR']]);
    });

    it('sotto il 5° livello non ci sono aumenti', async () => {
        await apri(4);
        expect(attributi()).toBe(BASE);
        expect(tutti('.eidolon-view button[aria-pressed]').filter(b => ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].includes(pulito(b)))).toEqual([]);
    });

    it('divide i PF con l\'evocatore: il danno si vede su tutti e due', async () => {
        await apri(5);
        const evocatore = () => ['.hp-current', '.hp-max'].map(s => pulito(uno(`.survival-hp ${s}`)).replace(/\D/g, '')).join(' / ');
        const pieni = evocatore();
        expect(pf().Ruggito).toBe(pieni);
        const massimo = Number(pieni.split(' / ')[1]);
        await premi('.hp-bar-container');
        const campo = uno<HTMLInputElement>('.hp-custom-input[aria-label="PF personalizzati"]');
        await scrivi(campo, '-7');
        await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
        await assesta();
        await premi('.hp-modal-close');
        expect(evocatore()).toBe(`${massimo - 7} / ${massimo}`);
        expect(pf().Ruggito).toBe(`${massimo - 7} / ${massimo}`);
        await elimina('Ruggito');
        expect(nomi()).toEqual([]);
        expect(evocatore(), 'cancellare l\'eidolon non cura né ferisce').toBe(`${massimo - 7} / ${massimo}`);
    });
});
