// @vitest-environment happy-dom
/**
 * Risorse a usi limitati e progetti di fabbricazione con i pulsanti della scheda vera (zona 3b, voce 16), rileggendo tutto dopo una ricarica.
 *
 * Gli attesi vengono dalle regole: un giorno di lavoro vale l'importo della tabella «Income Earned» (Player Core p. 229 e 236), cioe' 2 ma per chi e'
 * addestrato al 1° livello; Pozione Guaritrice minore 4 mo, Elisir della Vita minore 3 mo. Un progetto parte da metà del prezzo, pagata in materiali
 * («You must supply raw materials worth at least half the item's Price»); monete, saldo e rimborso stanno in `CharacterSheetPage.gestiScheda.dom.test.tsx`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import type { Character } from '../types/character';
import { talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

let avvisi: ReturnType<typeof vi.fn>;
beforeEach(() => {
    preparaPagina();
    avvisi = vi.fn();
    vi.stubGlobal('alert', avvisi);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const pulito = (nodo: HTMLElement) => nodo.textContent!.replace(/\s+/g, ' ').trim();

describe('Risorse', () => {
    const risorsa = (nome: string) => conTesto('.resource-card', nome);
    const usi = () => Object.fromEntries(tutti('.resource-card').map(c => [pulito(uno('.resource-name', c)), pulito(uno('.resource-value', c))]));
    const tasto = (nome: string, segno: '−' | '+') => pulsante(segno, risorsa(nome));
    const spendi = async (nome: string, volte = 1) => { for (let i = 0; i < volte; i++) await premi(tasto(nome, '−')); };
    /** La finestra «Aggiungi risorsa personalizzata». */
    const finestra = () => conTesto('h3', 'Aggiungi risorsa personalizzata').parentElement!;
    async function compila(nome: string, massimo: string, frequenza: 'daily' | 'per-encounter') {
        await premi(pulsante('+ Aggiungi', uno('.resources-panel .panel-header')));
        await scrivi(uno<HTMLInputElement>('input[type="text"]', finestra()), nome);
        await scrivi(uno<HTMLInputElement>('input[type="number"]', finestra()), massimo);
        await scrivi(uno<HTMLSelectElement>('select', finestra()), frequenza);
    }
    async function crea(nome: string, massimo: string, frequenza: 'daily' | 'per-encounter') {
        await compila(nome, massimo, frequenza);
        await premi(pulsante('Aggiungi', finestra()));
    }
    async function ricarica() {
        await riapri();
        await scheda('resources');
    }
    async function apri() {
        await apriScheda(guerriero());
        await scheda('resources');
        expect(usi()).toEqual({});
    }

    it('create piene; si spende fino a zero e si recupera fino al massimo, una risorsa alla volta', async () => {
        await apri();
        await crea('Bacchetta di luce', '3', 'daily');
        await crea('Grido del lupo', '1', 'per-encounter');
        expect(usi()).toEqual({ 'Bacchetta di luce': '3 / 3', 'Grido del lupo': '1 / 1' });
        expect(pulito(uno('.resource-frequency', risorsa('Bacchetta')))).toBe('Giornaliero');
        expect(pulito(uno('.resource-frequency', risorsa('Grido')))).toBe('Per incontro');
        expect(tasto('Bacchetta', '+').disabled, 'piena: niente da recuperare').toBe(true);
        await spendi('Bacchetta', 3);
        expect(usi()).toEqual({ 'Bacchetta di luce': '0 / 3', 'Grido del lupo': '1 / 1' });
        expect(tasto('Bacchetta', '−').disabled, 'finita: niente da spendere').toBe(true);
        await ricarica();
        expect(usi(), 'dopo la ricarica').toEqual({ 'Bacchetta di luce': '0 / 3', 'Grido del lupo': '1 / 1' });
        await premi(tasto('Bacchetta', '+'));
        expect(usi()['Bacchetta di luce']).toBe('1 / 3');
        await premi(tasto('Bacchetta', '+'));
        await premi(tasto('Bacchetta', '+'));
        expect(tasto('Bacchetta', '+').disabled).toBe(true);
    });

    it('ogni azzeramento riempie solo le sue, ed è spento quando non serve', async () => {
        await apri();
        await crea('Bacchetta di luce', '3', 'daily');
        await crea('Amuleto', '2', 'daily');
        await crea('Grido del lupo', '2', 'per-encounter');
        const giorno = () => pulsante('Reset giornaliero');
        const incontro = () => pulsante('Reset incontro');
        expect([giorno().disabled, incontro().disabled]).toEqual([true, true]);
        await spendi('Bacchetta', 2);
        await spendi('Amuleto');
        await spendi('Grido', 2);
        await premi(incontro());
        expect(usi()).toEqual({ 'Bacchetta di luce': '1 / 3', Amuleto: '1 / 2', 'Grido del lupo': '2 / 2' });
        expect([giorno().disabled, incontro().disabled]).toEqual([false, true]);
        await spendi('Grido');
        await premi(giorno());
        expect(usi()).toEqual({ 'Bacchetta di luce': '3 / 3', Amuleto: '2 / 2', 'Grido del lupo': '1 / 2' });
        await ricarica();
        expect(usi(), 'dopo la ricarica').toEqual({ 'Bacchetta di luce': '3 / 3', Amuleto: '2 / 2', 'Grido del lupo': '1 / 2' });
    });

    it('senza nome o annullata non si crea, un massimo sotto 1 diventa 1, il cestino toglie quella giusta', async () => {
        await apri();
        await compila('   ', '2', 'daily');
        const conferma = pulsante('Aggiungi', finestra());
        if (!conferma.disabled) await premi(conferma);
        await premi(pulsante('Annulla', finestra()));
        await compila('Scartata', '2', 'daily');
        await premi(pulsante('Annulla', finestra()));
        expect(usi()).toEqual({});
        await crea('Prima', '0', 'daily');
        await crea('Seconda', '-4', 'daily');
        await crea('Terza', '5', 'daily');
        expect(usi()).toEqual({ Prima: '1 / 1', Seconda: '1 / 1', Terza: '5 / 5' });
        await premi(pulsante('Elimina', risorsa('Seconda')));
        await ricarica();
        expect(usi()).toEqual({ Prima: '1 / 1', Terza: '5 / 5' });
    });
});

describe('Fabbricazione', () => {
    const POZIONE = 'Pozione Guaritrice (Minore)';
    const ELISIR = 'Elisir della Vita (Minore)';
    const artigiano = (extra: Partial<Character> = {}) => guerriero({
        manualSkillTraining: ['Crafting'], currency: { pp: 0, gp: 10, sp: 0, cp: 0 }, ...extra,
    });
    async function apri() {
        await apriScheda(artigiano());
        await scheda('crafting');
    }
    async function ricarica(linguetta?: string) {
        await riapri();
        await scheda('crafting');
        if (linguetta) await premi(linguetta);
    }
    async function impara(nome: string) {
        await premi('[data-testid="add-formula"]');
        await scrivi(uno<HTMLInputElement>('[data-testid="formula-search"]'), nome);
        await premi(tutti('.crafting-formula-option').find(b => pulito(uno('strong', b)) === nome)!);
    }
    /** Le formule del libro, con il pulsante che le toglie. */
    const libro = () => tutti('.crafting-panel button[aria-label="Rimuovi"]').map(b => ({ togli: b, testo: pulito(b.parentElement!) }));
    const PROGETTI = '#crafting-projects-tab';
    const finestra = () => tutti('h3').find(h => pulito(h) === 'Nuovo progetto')!.parentElement!;
    async function progetto(nome: string, costo: string) {
        await premi(pulsante('+ Nuovo progetto'));
        const scelta = uno<HTMLSelectElement>('select', finestra());
        await scrivi(scelta, [...scelta.options].find(o => o.textContent === nome)!.value);
        await scrivi(uno<HTMLInputElement>('input[type="number"]', finestra()), costo);
        await premi(pulsante('Inizia creazione', finestra()));
    }
    const giorni = () => tutti('.crafting-panel span').filter(s => pulito(s).startsWith('Giorni lavorati'));
    /** «avanzamento, giorni» di ogni progetto, nell'ordine. */
    const lavori = () => giorni().map(g => `${pulito(g.previousElementSibling as HTMLElement)}, ${pulito(g)}`);
    const carta = (n: number) => giorni()[n].parentElement!.parentElement!;
    const lavora = (n = 0) => premi(pulsante('+ Aggiungi giorno di lavoro', carta(n)));
    const zaino = async () => { await scheda('gear'); return tutti('.gear-item .gear-name').map(pulito); };

    it('formule: imparate, rilette dopo la ricarica e tolta quella giusta', async () => {
        await apri();
        await impara(POZIONE);
        await impara(ELISIR);
        await ricarica();
        expect(libro().map(f => f.testo)).toEqual([expect.stringMatching(/Pozione Guaritrice.*Livello: 1.*4/), expect.stringMatching(/Elisir della Vita.*Livello: 1.*3/)]);
        await premi(libro()[1].togli);
        await ricarica();
        expect(libro().map(f => f.testo)).toEqual([expect.stringContaining('Pozione Guaritrice')]);
        expect(await zaino(), 'imparare una formula non dà l\'oggetto').toEqual([]);
    });

    it('un progetto dall\'inizio alla fine: giorni, avanzamento, ricarica, un solo oggetto nello zaino', async () => {
        await apri();
        await impara(POZIONE);
        await premi(PROGETTI);
        await progetto(POZIONE, '0.5');
        expect(lavori(), 'metà prezzo in materiali all\'inizio').toEqual(['2,5 / 5 ma, Giorni lavorati: 0']);
        await lavora();
        expect(lavori()).toEqual(['4,5 / 5 ma, Giorni lavorati: 1']);
        expect(tutti('.crafting-panel button').map(pulito), 'non ancora finito').not.toContain('Raccogli oggetto');
        await ricarica(PROGETTI);
        expect(lavori(), 'dopo la ricarica').toEqual(['4,5 / 5 ma, Giorni lavorati: 1']);
        await lavora();
        expect(lavori(), 'non supera il costo').toEqual(['5 / 5 ma, Giorni lavorati: 2']);
        expect(tutti('.crafting-panel button').map(pulito), 'finito: non si lavora più').not.toContain('+ Aggiungi giorno di lavoro');
        await premi(pulsante(/Raccogli/, uno('.crafting-panel')));
        expect(avvisi).toHaveBeenCalledOnce();
        expect(lavori()).toEqual([]);
        const quantita = () => tutti('.gear-item .quantity-value').map(pulito);
        expect(await zaino()).toEqual([POZIONE]);
        expect(quantita()).toEqual(['1']);
        await riapri();
        expect(await zaino(), 'dopo la ricarica').toEqual([POZIONE]);
        expect(quantita(), 'dopo la ricarica').toEqual(['1']);
        await scheda('crafting');
        expect(libro(), 'la formula resta nel libro').toHaveLength(1);
    });

    it('due progetti insieme: si lavora e si raccoglie quello giusto', async () => {
        await apri();
        await impara(POZIONE);
        await impara(ELISIR);
        await premi(PROGETTI);
        await progetto(POZIONE, '4');
        await progetto(ELISIR, '0.2');
        await lavora(1);
        expect(lavori()).toEqual(['20 / 40 ma, Giorni lavorati: 0', '2 / 2 ma, Giorni lavorati: 1']);
        await premi(pulsante(/Raccogli/, carta(1)));
        expect(lavori()).toEqual(['20 / 40 ma, Giorni lavorati: 0']);
        expect(await zaino()).toEqual([ELISIR]);
    });

    it('senza formula o senza costo il pulsante è spento; annullato non parte niente', async () => {
        await apri();
        await impara(POZIONE);
        await premi(PROGETTI);
        await premi(pulsante('+ Nuovo progetto'));
        const inizia = () => pulsante('Inizia creazione', finestra());
        expect(inizia().disabled).toBe(true);
        await scrivi(uno<HTMLInputElement>('input[type="number"]', finestra()), '4');
        expect(inizia().disabled, 'manca la formula').toBe(true);
        const scelta = uno<HTMLSelectElement>('select', finestra());
        await scrivi(scelta, scelta.options[1].value);
        expect(inizia().disabled).toBe(false);
        await premi(pulsante('Annulla', finestra()));
        expect(lavori()).toEqual([]);
        await scheda('gear');
        expect(monete()).toBe(1000);
    });

    it('oggetti giornalieri dell\'Erborista: aggiunti, contati e tolti uno per uno, senza spendere monete', async () => {
        const GIORNO = '#crafting-daily-tab';
        const ANTIDOTO = 'Antidoto (Inferiore)';
        await apriScheda(artigiano({ level: 2, manualSkillTraining: ['Crafting', 'Nature'], feats: [talento('Herbalist Dedication', 2, 'class')] }));
        await scheda('crafting');
        await impara(ANTIDOTO);
        await impara(ELISIR);
        await premi(GIORNO);
        const righe = () => tutti('.crafting-panel [id^="daily-item-details-"]');
        const elenco = () => righe().map(b => `${pulito(b)} x${/×(\d+)/.exec(pulito(b.parentElement!))![1]}`);
        const chi = (b: HTMLElement) => b.id.replace('daily-item-details-', '');
        const tasto = (azione: 'add' | 'remove', nome: string) => uno(`#daily-item-${azione}-${chi(righe().find(b => pulito(b) === nome)!)}`);
        const prepara = (nome: string) => premi(conTesto('[id^="herbal-item-create-"]', nome));
        expect(elenco()).toEqual([]);
        await prepara(ANTIDOTO);
        await prepara(ELISIR);
        await premi(tasto('add', ANTIDOTO));
        await ricarica(GIORNO);
        expect(elenco(), 'dopo la ricarica').toEqual([`${ANTIDOTO} x2`, `${ELISIR} x1`]);
        await premi(tasto('remove', ANTIDOTO));
        await premi(tasto('remove', ELISIR));
        expect(elenco()).toEqual([`${ANTIDOTO} x1`]);
        await scheda('gear');
        expect(monete()).toBe(1000);
    });
});
