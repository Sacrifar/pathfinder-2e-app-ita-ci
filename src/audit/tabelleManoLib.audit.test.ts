/** Prova fissa delle parti pure dell'audit «tabelle scritte a mano», su tabelle finte. */
import { describe, expect, it } from 'vitest';
import { baseItaliana, categoriaDaUsage, confrontaBasi, confrontaNumeri, movimentiDiversi, nomeDiCatalogo, offerteSenzaCatalogo, prezzoInOro, runeFuoriPosto, velocitaDaRighe, type RunaDiTabella } from './tabelleManoLib';

describe('nomi delle rune', () => {
    it.each([['Greater Flaming', 'Flaming (Greater)'], ['Flaming', 'Flaming'], ['Major Slick', 'Slick (Major)'], ['Ghost Touch', 'Ghost Touch']])('%s → %s', (en, atteso) => {
        expect(nomeDiCatalogo(en)).toBe(atteso);
    });

    it.each([['Infuocata (Superiore)', 'Infuocata'], ['Corrosiva Superiore', 'Corrosiva'], ['Tocco Spettrale', 'Tocco Spettrale'], ['Resistente al Fuoco (Maggiore)', 'Resistente al Fuoco'], ['Resistente all’Energia', 'Resistente all\'Energia']])('base di «%s»', (it_, base) => {
        expect(baseItaliana(it_)).toBe(base);
    });

    const catalogo = [{ en: 'Flaming', it: 'Infuocata' }, { en: 'Flaming (Greater)', it: 'Infuocata (Superiore)' }, { en: 'Keen', it: 'Affilata' }];

    it('una base diversa è un caso per ogni voce di tabella; gradi diversi nella stessa base non lo sono', () => {
        const esito = confrontaBasi([
            { tabella: 'armi', id: 'flaming', en: 'Flaming', it: 'Fiammante' },
            { tabella: 'armi', id: 'greaterFlaming', en: 'Greater Flaming', it: 'Fiammante (Superiore)' },
            { tabella: 'armi', id: 'keen', en: 'Keen', it: 'affilata (Maggiore)' },
            { tabella: 'armi', id: 'x', en: 'Inventata', it: 'Inventata' },
        ], catalogo);
        expect([...esito.diverse]).toEqual([['Fiammante / Infuocata', ['armi|flaming', 'armi|greaterFlaming']]]);
        expect([esito.abbinate, esito.senzaCatalogo]).toEqual([3, ['armi|x']]);
    });
});

describe('livello, prezzo e categoria delle rune', () => {
    it.each([
        ['etched-onto-a-weapon', 'armi'], ['etched-onto-clan-dagger', 'armi'], ['etched-onto-med-heavy-armor', 'armature'],
        ['etched-onto-a-shield', 'scudi'], ['held-in-one-hand', undefined], [undefined, undefined],
    ])('categoria di «%s»', (usage, attesa) => {
        expect(categoriaDaUsage(usage)).toBe(attesa);
    });

    it('il prezzo si somma in oro; senza monete non c\'è', () => {
        expect([prezzoInOro({ pp: 1, gp: 2, sp: 5 }), prezzoInOro({ gp: 0 }), prezzoInOro({}), prezzoInOro(undefined)]).toEqual([12.5, 0, undefined, undefined]);
    });

    const catalogo = [
        { en: 'Flaming', it: 'Infuocata', livello: 8, prezzo: 500, categoria: 'armi' as const },
        { en: 'Fortification', it: 'Fortificazione', livello: 12, prezzo: 2000, categoria: 'armature' as const },
        { en: 'Keen', it: 'Affilata' },
    ];
    const voce = (tabella: string, id: string, en: string, extra: Partial<RunaDiTabella> = {}): RunaDiTabella => ({ tabella, id, en, it: en, ...extra });

    it('livello e prezzo diversi sono due righe coi valori; le voci non offerte non contano; senza numeri nel catalogo lo dice', () => {
        const esito = confrontaNumeri([
            voce('armi', 'flaming', 'Flaming', { livello: 9, prezzo: 450 }),
            voce('armature', 'fortification', 'Fortification', { livello: 12, prezzo: 2000 }),
            voce('armi', 'vecchia', 'Flaming', { livello: 1, prezzo: 1, nonOfferta: true }),
            voce('armi', 'keen', 'Keen', { livello: 13, prezzo: 3000 }),
            voce('armi', 'x', 'Inventata', { livello: 1, prezzo: 1 }),
        ], catalogo);
        expect(esito).toEqual({ confrontate: 2, diverse: ['armi|flaming: livello 9, catalogo 8', 'armi|flaming: prezzo 450, catalogo 500'], senzaNumero: ['armi|keen'] });
    });

    it('una voce che l\'app divide da una runa unica prende livello e prezzo da quella', () => {
        const rows = [voce('armi', 'fireFlaming', 'Fire Flaming', { livello: 8, prezzo: 499, numeriDa: 'Flaming' })];
        expect(confrontaNumeri(rows, catalogo)).toEqual({ confrontate: 1, diverse: ['armi|fireFlaming: prezzo 499, catalogo 500'], senzaNumero: [] });
    });

    it('offerte senza catalogo: solo le voci in vendita il cui nome il catalogo non ha, anche se prendono i numeri da un\'altra runa', () => {
        expect(offerteSenzaCatalogo([
            voce('armi', 'flaming', 'Flaming'), voce('armi', 'x', 'Inventata'), voce('armi', 'vecchia', 'Altra', { nonOfferta: true }),
            voce('armi', 'fireFlaming', 'Fire Flaming', { numeriDa: 'Flaming' }),
        ], catalogo)).toEqual(['armi|x', 'armi|fireFlaming']);
    });

    it('fuori posto: ogni runa offerta per lo scudo, e le rune offerte da un\'altra categoria', () => {
        expect(runeFuoriPosto([
            voce('scudi', 'fortification', 'Fortification'), voce('scudi', 'inventata', 'Inventata'), voce('scudi', 'vecchia', 'Flaming', { nonOfferta: true }),
            voce('armi', 'fortification', 'Fortification'), voce('armi', 'flaming', 'Flaming'), voce('armi', 'keen', 'Keen'),
        ], catalogo)).toEqual(['scudi|fortification', 'scudi|inventata', 'armi|fortification']);
    });
});

describe('Velocità lette da una finestra', () => {
    const piedi = (m: number) => Math.round(m / 0.3);

    it('le due forme di riga; ciò che manca vale 0', () => {
        expect(velocitaDaRighe(['Velocità Terra: 7,5 m', '10,5 m nuoto'], piedi)).toEqual({ land: 25, swim: 35, fly: 0 });
        expect(movimentiDiversi({ land: 25, swim: 0, fly: 0 }, { land: 25, swim: 35, fly: 0 })).toEqual(['swim']);
    });

    it('una riga che non si capisce fa fallire, non vale 0', () => {
        expect(() => velocitaDaRighe(['Velocità di scavo: 3 m'], piedi)).toThrow('non riconosciuta');
        expect(() => velocitaDaRighe(['Velocità Terra: 25 ft'], piedi)).toThrow('non riconosciuta');
    });
});
