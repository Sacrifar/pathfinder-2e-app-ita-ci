// Controprova sintetica del confronto oracolo/app: una misura alterata di 1 diventa una differenza, il valore giusto tace.
import { describe, expect, it } from 'vitest';
import { calcola, type Calcolo } from '../oracolo/calcola';
import { armaDaiDati } from '../oracolo/oggetti';
import { variazioni } from '../oracolo/situazioni';
import type { Esito } from '../oracolo/tipi';
import { attesiCondizione, condizioneAccesa, confrontaBase, confrontaModificatori, confrontaVariazioni, Conteggio, corrispondenzaCondizioni, famiglia,
    livelliMancanti, perCausa, pgMancanti } from './confronto';

const calcolo = (esiti: Record<string, Esito>) =>
    ({ esiti, contesto: {}, mod: {}, maschere: { 'nimble-dodge': ['ac'] }, oggetti: { dormienti: [], ignote: [] } }) as unknown as Calcolo;
const g = (valore: number): Esito => ({ tipo: 'giudicata', valore, regola: 'r' });

describe('confronto oracolo/app', () => {
    it('una base fissa ammette l’assenza di dadi e facce e segnala entrambi se spuri', () => {
        const calc = calcolo({ 'damage:tubo': g(1) });
        calc.contesto.colpi = { tubo: { nome: 'blowgun', categoria: 'simple', dado: 0, fisso: 1, tratti: [], distanza: true } };
        const n = new Conteggio();
        confrontaBase('prova', 'L1', { 'damage:tubo': 1 }, calc, n);
        expect(n.assenti).toEqual([]);
        confrontaBase('prova', 'L1', { 'damage:tubo': 1, 'dice:tubo': 1, 'faces:tubo': 4 }, calc, n);
        expect(n.differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['dice:tubo', 1, 0], ['faces:tubo', 4, 0]]);
    });
    it('una misura alterata di 1 diventa una differenza', () => {
        const calc = calcolo({ maxHP: g(20) });
        const n = new Conteggio();
        confrontaBase('prova', 'L1', { maxHP: 20 }, calc, n);
        expect(n.differenze).toEqual([]);
        confrontaBase('prova', 'L1', { maxHP: 21 }, calc, n);
        expect(n.differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['maxHP', 21, 20]]);
        expect(n.giudicate).toBe(2);
    });
    it('una chiave assente dall’app è un’assenza, mai un uguale né un 0 di comodo (B5); mascherate e fuori dominio non giudicano', () => {
        const n = new Conteggio();
        confrontaBase('prova', 'L1', { ac: 18, language: 3 }, calcolo({ 'skill:arcana': g(0) }), n);
        expect([n.giudicate, n.uguali, n.differenze.length]).toEqual([0, 0, 0]);
        expect(n.assenti).toEqual([{ pg: 'prova', dove: 'L1', chiave: 'skill:arcana', oracolo: 0 }]);
        expect([n.mascherate, n.fuori]).toEqual([1, 1]);
    });
    it('la variazione è dopo meno base; senza uno dei due lati è un’assenza', () => {
        const n = new Conteggio();
        confrontaVariazioni('prova', 'condizione/x', { ac: 15 }, { ac: 13 }, { ac: g(-2) }, n);
        expect(n.differenze).toEqual([]);
        confrontaVariazioni('prova', 'condizione/x', { ac: 15 }, { ac: 14 }, { ac: g(-2) }, n);
        expect(n.differenze).toHaveLength(1);
        confrontaVariazioni('prova', 'condizione/x', { ac: 15 }, {}, { ac: g(0) }, n);
        confrontaVariazioni('prova', 'condizione/x', {}, { ac: 15 }, { ac: g(0) }, n);
        expect([n.uguali, n.assenti.length]).toEqual([1, 2]);
    });
    it('una chiave fissata dalla condizione si confronta in valore assoluto, anche senza base', () => {
        const n = new Conteggio();
        const masch: Esito = { tipo: 'mascherata', motivo: 'petrified fissa ac, ma il valore di base non è giudicato' };
        const fisse = { ac: { valore: 9, regola: 'Petrified' } };
        confrontaVariazioni('prova', 'condizione/petrified', { ac: 41 }, { ac: 9 }, { ac: masch }, n, fisse);
        expect([n.giudicate, n.differenze.length, n.mascherate]).toEqual([1, 0, 0]);
        confrontaVariazioni('prova', 'condizione/petrified', { ac: 41 }, { ac: 39 }, { ac: masch }, n, fisse);
        expect(n.differenze.map(d => [d.dove, d.app, d.oracolo])).toEqual([['condizione/petrified/valore', 39, 9]]);
    });
    it('conta per famiglia di misura, base e condizioni separate, e chi maschera', () => {
        const n = new Conteggio();
        confrontaBase('prova', 'L1', { fortitude: 5, will: 3, ac: 18 }, calcolo({ fortitude: g(5), will: g(3) }), n);
        confrontaVariazioni('prova', 'condizione/x', { reflex: 4 }, { reflex: 3 }, { reflex: g(-1) }, n);
        expect(n.famiglie).toEqual({
            'base|save': { giudicate: 2, mascherate: 0, fuori: 0, assenti: 0 }, 'base|ac': { giudicate: 0, mascherate: 1, fuori: 0, assenti: 0 },
            'condizioni|save': { giudicate: 1, mascherate: 0, fuori: 0, assenti: 0 },
        });
        expect(n.mascheranti).toEqual({ 'nimble-dodge': 1 });
        expect(famiglia('skill:arcana')).toBe('skill');
    });
    it('un copione che non salva tutti i 20 livelli è incompleto (Codex R1)', () => {
        expect(livelliMancanti([1, 2, 3])).toHaveLength(17);
        expect(livelliMancanti(Array.from({ length: 20 }, (_, i) => i + 1))).toEqual([]);
        expect(livelliMancanti([1, 1, 3], 3)).toEqual([2]);
    });
    it('condizioni dell’app e dei JSON: biunivoche, senza doppioni, stesso flag del valore (Codex R2)', () => {
        const json = [{ slug: 'blinded', conValore: false }, { slug: 'clumsy', conValore: true }, { slug: 'hidden', conValore: false }];
        expect(corrispondenzaCondizioni([{ slug: 'blinded', isValued: false }, { slug: 'clumsy', isValued: true }, { slug: 'hidden', isValued: false }], json))
            .toEqual([]);
        expect(corrispondenzaCondizioni([{ slug: 'blinded', isValued: false }, { slug: 'blinded', isValued: false }, { slug: 'clumsy', isValued: false },
            { slug: 'inventata', isValued: false }], json)).toEqual([
            'condizione doppia nell’app: blinded', 'clumsy: con valore per l’app false, per il JSON true',
            'condizione dell’app senza JSON grezzo: inventata', 'condizione dei JSON assente nell’app: hidden',
        ]);
    });
    it('una condizione è accesa se sta fra le condizioni effettive col valore chiesto, non solo nel salvataggio (verifica 1, R2)', () => {
        const effettive = [{ slug: 'clumsy', value: 2 }, { slug: 'off-guard' }];
        expect(condizioneAccesa(effettive, 'clumsy', 2)).toBe(true);
        expect(condizioneAccesa(effettive, 'clumsy', 1)).toBe(false);
        expect(condizioneAccesa(effettive, 'off-guard')).toBe(true);
        // Nascosto salvato ma tolto dalla lista effettiva: spento
        expect(condizioneAccesa(effettive, 'hidden')).toBe(false);
    });
    it('la Velocità mascherata maschera solo la variazione di Encumbered (Codex R11)', () => {
        const calc = calcolo({ speed: { tipo: 'mascherata', motivo: 'fleet-x' } });
        expect(attesiCondizione('encumbered', { speed: g(-10) }, calc).speed.tipo).toBe('mascherata');
        expect(attesiCondizione('frightened', { speed: g(0) }, calc).speed).toEqual(g(0));
    });
    it('i sei modificatori dell’app contro quelli dell’oracolo, uno per uno (Codex R13)', () => {
        const o = { str: 1, dex: 4, con: 3, int: 2, wis: 2, cha: 0 };
        const n = new Conteggio();
        confrontaModificatori('prova', 'L5', { ...o }, o, n);
        expect([n.giudicate, n.uguali, n.differenze.length]).toEqual([6, 6, 0]);
        confrontaModificatori('prova', 'L5', { ...o, dex: 5, cha: 1 }, o, n);
        expect(n.differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['mod:dex', 5, 4], ['mod:cha', 1, 0]]);
        confrontaModificatori('prova', 'L5', { str: 1 }, o, n);
        expect(n.assenti).toHaveLength(5);
        expect(n.famiglie['base|mod'].giudicate).toBe(13);
    });
    it('un PG richiesto che non esiste nel piano è nominato (Codex R17)', () => {
        expect(pgMancanti(['rogue-01', 'bard-99'], ['rogue-01', 'rogue-02'])).toEqual(['bard-99']);
        expect(pgMancanti(undefined, ['rogue-01'])).toEqual([]);
    });
    it('oggetti: una runa dormiente che l’app applica è una differenza, quella attiva che manca un’assenza (oracolo-oggetti)', () => {
        // Spada corta senza potenza con flaming: la runa non agisce (GM Core p. 224); con +1 agisce (1d6 di fuoco a segno)
        const pg = (potenza: number) => calcola({
            classe: 'rogue', sottoclasse: 'Thief', livello: 1,
            aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'str'], livelli: {} },
            abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: {}, abilitaSottoclasse: [], talenti: [],
            colpi: { sw: armaDaiDati('shortsword', { potenza, rune: ['flaming'] }) },
        }, 1);
        const n = new Conteggio();
        confrontaBase('prova', 'L1', { 'componente:sw:0:+1d6fire': 1 }, pg(0), n);
        expect(n.differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['componente:sw:0:+1d6fire', 1, 0]]);
        const m = new Conteggio();
        confrontaBase('prova', 'L1', {}, pg(1), m);
        expect(m.assenti.map(a => a.chiave)).toContain('componente:sw:0:+1d6fire');
    });
    it('oggetti: due gradi della stessa runa applicati due volte dall’app danno uno scarto (correttivo 1 della #823, R10)', () => {
        // Spada corta +2 con flaming e flaming greater: agisce solo la più alta (GM Core p. 225), un solo 1d6 di fuoco.
        const pg = calcola({
            classe: 'rogue', sottoclasse: 'Thief', livello: 1,
            aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'str'], livelli: {} },
            abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: {}, abilitaSottoclasse: [], talenti: [],
            colpi: { sw: armaDaiDati('shortsword', { potenza: 2, rune: ['flaming', 'flaming-greater'] }) },
        }, 1);
        const doppio = new Conteggio();
        confrontaBase('prova', 'L1', { 'componente:sw:0:+1d6fire': 1, 'componente:sw:1:+1d6fire': 1 }, pg, doppio);
        expect(doppio.differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['componente:sw:1:+1d6fire', 1, 0]]);
        const giusto = new Conteggio();
        confrontaBase('prova', 'L1', { 'componente:sw:0:+1d6fire': 1 }, pg, giusto);
        expect(giusto.differenze).toEqual([]);
    });
    it('oggetti: con holy e la santificazione non data, Spaventato 2 su Atletica non si giudica (correttivo 3 della #823, B1 bis)', () => {
        // Ladro Thief For 1 con spada corta +1 holy. Da empio sarebbe già Indebolito 2 (GMC p. 238): delle penalità di stato
        // vale la peggiore (PC p. 10), quindi Spaventato 2 non cambia Atletica (−1 prima e dopo). Acrobazia (Des) scende di 2.
        const pg = (santificazione?: 'holy' | 'unholy' | 'none') => calcola({
            classe: 'rogue', sottoclasse: 'Thief', livello: 1,
            aumenti: { stirpe: ['dex', 'con'], background: ['dex', 'int'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'str'], livelli: {} },
            abilitaIniziali: [], abilitaInt: {}, aumentiAbilita: {}, abilitaSottoclasse: [], talenti: [], santificazione,
            colpi: { sw: armaDaiDati('shortsword', { potenza: 1, rune: ['holy'] }) },
        }, 1);
        const chiavi = ['skill:athletics', 'skill:acrobatics'];
        const base = { 'skill:athletics': -1, 'skill:acrobatics': 7 }, dopo = { 'skill:athletics': -1, 'skill:acrobatics': 5 };
        const confronta = (calc: Calcolo) => {
            const n = new Conteggio();
            confrontaVariazioni('prova', 'condizione/frightened', base, dopo, attesiCondizione('frightened', variazioni('frightened', 2, chiavi, calc.contesto), calc), n);
            return n;
        };
        const ignota = confronta(pg());
        expect([ignota.differenze, ignota.fuori, ignota.giudicate]).toEqual([[], 1, 1]);
        // stessa santificazione: niente Indebolito, la variazione attesa è −2 e l'app che mostra 0 sbaglia
        expect(confronta(pg('holy')).differenze.map(d => [d.chiave, d.app, d.oracolo])).toEqual([['skill:athletics', 0, -2]]);
    });
    it('raggruppa per causa, senza il livello', () => {
        const d = { pg: 'a', dove: 'L1', chiave: 'ac', app: 1, oracolo: 2, regola: 'r' };
        expect(perCausa([d, { ...d, dove: 'L2' }, { ...d, pg: 'b' }]).map(x => [x.causa, x.volte, x.pg]))
            .toEqual([['livello ac app 1 oracolo 2', 3, ['a', 'b']]]);
    });
});
