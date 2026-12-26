// Attesi calcolati a mano dal Player Core (Conditions Appendix p. 442-447, bonus e penalità p. 400-401), non dall'app.
import { describe, expect, it } from 'vitest';
import { CONDIZIONI } from './condizioni';
import { condizioniGrezze } from './datiGrezzi';
import { totale } from './modificatori';
import type { Contesto } from './profili';
import { valoriFissi, variazioni } from './situazioni';
import type { Esito } from './tipi';

const PUGNO = { nome: 'fist', categoria: 'unarmed' as const, dado: 4, tratti: ['agile', 'finesse', 'nonlethal', 'unarmed'] };

const ladro = (sottoclasse: string, mod: Partial<Contesto['mod']>, chiave: Contesto['chiave'] = 'dex'): Contesto => ({
    classe: 'rogue', sottoclasse, livello: 20, chiave, velocita: 25, colpi: { fist: PUGNO },
    mod: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...mod },
});
const bardo: Contesto = { classe: 'bard', sottoclasse: 'Maestro', livello: 20, chiave: 'cha', velocita: 25, colpi: { fist: PUGNO },
    mod: { str: 0, dex: 3, con: 2, int: 1, wis: 2, cha: 7 } };

const CHIAVI = ['ac', 'fortitude', 'reflex', 'will', 'perception', 'initiative', 'classDC', 'maxHP', 'speed', 'skill:athletics',
    'skill:stealth', 'skill:occultism', 'skill:undead-lore', 'attack:fist', 'damage:fist', 'map:fist:1', 'dice:fist',
    'proficiency:light', 'training:stealth', 'spellSlots:3', 'spellAttack', 'spellDC'];

/** Solo le chiavi giudicate con variazione diversa da zero, più quelle fuori dominio */
function sintesi(e: Record<string, Esito>) {
    const out: Record<string, number | string> = {};
    for (const [k, v] of Object.entries(e)) {
        if (v.tipo === 'giudicata' && v.valore !== 0) out[k] = v.valore;
        else if (v.tipo !== 'giudicata') out[k] = v.tipo;
    }
    return out;
}

describe('cumulo dei bonus e delle penalità (PC p. 400-401)', () => {
    it('due penalità di stato: conta la peggiore', () => {
        expect(totale([{ tipo: 'status', valore: -4, fonte: 'a' }, { tipo: 'status', valore: -2, fonte: 'b' }])).toBe(-4);
    });
    it('bonus e penalità dello stesso tipo si applicano entrambi', () => {
        expect(totale([{ tipo: 'status', valore: 1, fonte: 'a' }, { tipo: 'status', valore: -2, fonte: 'b' }])).toBe(-1);
    });
    it('due bonus di circostanza: conta il più alto', () => {
        expect(totale([{ tipo: 'circumstance', valore: 1, fonte: 'a' }, { tipo: 'circumstance', valore: 2, fonte: 'b' }])).toBe(2);
    });
    it('tipi diversi si sommano', () => {
        expect(totale([{ tipo: 'status', valore: -4, fonte: 'a' }, { tipo: 'circumstance', valore: -2, fonte: 'b' }])).toBe(-6);
    });
    it('le penalità senza tipo si sommano tutte', () => {
        expect(totale([{ tipo: 'untyped', valore: -5, fonte: 'a' }, { tipo: 'untyped', valore: -2, fonte: 'b' }])).toBe(-7);
    });
});

describe('condizioni sul Ladro Thief (Des 5, For 0, chiave Des)', () => {
    const thief = ladro('Thief', { dex: 5, con: 2, wis: 3, int: 1 });
    const fuori = { spellAttack: 'fuori dominio', spellDC: 'fuori dominio' };

    it('Frightened 2: −2 a tutte le prove e CD, non ai danni', () => {
        expect(sintesi(variazioni('frightened', 2, CHIAVI, thief))).toEqual({
            ac: -2, fortitude: -2, reflex: -2, will: -2, perception: -2, initiative: -2, classDC: -2, 'skill:athletics': -2,
            'skill:stealth': -2, 'skill:occultism': -2, 'skill:undead-lore': -2, 'attack:fist': -2, ...fuori,
        });
    });
    it('Clumsy 2: CA, Riflessi, abilità, attacco, danno e CD di classe con Des', () => {
        expect(sintesi(variazioni('clumsy', 2, CHIAVI, thief))).toEqual({
            ac: -2, reflex: -2, classDC: -2, 'skill:stealth': -2, 'attack:fist': -2, 'damage:fist': -2, ...fuori,
        });
    });
    it('Enfeebled 2: Atletica; l’attacco e il danno del Thief restano con Des', () => {
        expect(sintesi(variazioni('enfeebled', 2, CHIAVI, thief))).toEqual({ 'skill:athletics': -2, ...fuori });
    });
    it('Drained 2 al 20°: Tempra −2 e PF massimi −40', () => {
        expect(sintesi(variazioni('drained', 2, CHIAVI, thief))).toEqual({ fortitude: -2, maxHP: -40, ...fuori });
    });
    it('Encumbered: clumsy 1 e −10 piedi', () => {
        expect(sintesi(variazioni('encumbered', 1, CHIAVI, thief))).toEqual({
            ac: -1, reflex: -1, classDC: -1, 'skill:stealth': -1, 'attack:fist': -1, 'damage:fist': -1, speed: -10, ...fuori,
        });
    });
    it('Unconscious: CA −6 (stato e circostanza), Percezione −4 una volta sola con accecato, prono −2 all’attacco', () => {
        expect(sintesi(variazioni('unconscious', 1, CHIAVI, thief))).toEqual({
            ac: -6, reflex: -4, perception: -4, initiative: -4, 'attack:fist': -2, ...fuori,
        });
    });
    it('Dying 2 implica privo di sensi', () => {
        expect(sintesi(variazioni('dying', 2, CHIAVI, thief))).toEqual(sintesi(variazioni('unconscious', 1, CHIAVI, thief)));
    });
    it('Deafened: solo l’iniziativa', () => {
        expect(sintesi(variazioni('deafened', 1, CHIAVI, thief))).toEqual({ initiative: -2, ...fuori });
    });
    it('Blinded: Percezione e iniziativa −4', () => {
        expect(sintesi(variazioni('blinded', 1, CHIAVI, thief))).toEqual({ perception: -4, initiative: -4, ...fuori });
    });
    it('Fascinated: Percezione, iniziativa e abilità −2', () => {
        expect(sintesi(variazioni('fascinated', 1, CHIAVI, thief))).toEqual({
            perception: -2, initiative: -2, 'skill:athletics': -2, 'skill:stealth': -2, 'skill:occultism': -2, 'skill:undead-lore': -2, ...fuori,
        });
    });
    it('Fatigued: CA e tiri salvezza −1', () => {
        expect(sintesi(variazioni('fatigued', 1, CHIAVI, thief))).toEqual({ ac: -1, fortitude: -1, reflex: -1, will: -1, ...fuori });
    });
    it('Grabbed: solo la CA (Impreparato); Immobilizzato non cambia la Velocità', () => {
        expect(sintesi(variazioni('grabbed', 1, CHIAVI, thief))).toEqual({ ac: -2, ...fuori });
    });
    it('Prone: CA −2 e attacco −2', () => {
        expect(sintesi(variazioni('prone', 1, CHIAVI, thief))).toEqual({ ac: -2, 'attack:fist': -2, ...fuori });
    });
    it('Petrified: la CA diventa 9 (oggetto), il resto non cambia', () => {
        // CA di base 41 al 20°: variazione 9 − 41
        expect(sintesi(variazioni('petrified', 1, CHIAVI, { ...thief, base: { ac: 41 } }))).toEqual({ ac: -32, ...fuori });
        expect(variazioni('petrified', 1, ['ac'], thief).ac.tipo).toBe('mascherata');
        expect(valoriFissi('petrified', 1)).toEqual({ ac: { valore: 9, regola: CONDIZIONI.petrified.regola } });
        expect(valoriFissi('frightened', 2)).toEqual({});
    });
    it('Hidden: nessuna variazione', () => {
        expect(sintesi(variazioni('hidden', 1, CHIAVI, thief))).toEqual(fuori);
    });
    it('un Colpo non modellato è fuori dominio, non invariato', () => {
        expect(variazioni('frightened', 2, ['attack:spada'], thief)['attack:spada'].tipo).toBe('fuori dominio');
    });
});

describe('condizioni sul Ladro, attacchi accurati e danni', () => {
    it('rogue-06 e caso inverso, con un punto di differenza l’attacco perde solo 1', () => {
        const k = ['attack:fist', 'damage:fist'];
        expect(sintesi(variazioni('enfeebled', 2, k, ladro('Avenger', { str: 5, dex: 4 }))))
            .toEqual({ 'attack:fist': -1, 'damage:fist': -2 });
        expect(sintesi(variazioni('clumsy', 2, k, ladro('Ruffian', { str: 4, dex: 5 }))))
            .toEqual({ 'attack:fist': -1 });
    });
    it('Thief, con Maldestro 2 passa a For sia per colpire sia per il danno', () => {
        const pg = ladro('Thief', { str: 3, dex: 4 });
        expect(sintesi(variazioni('clumsy', 2, ['attack:fist', 'damage:fist'], pg)))
            .toEqual({ 'attack:fist': -1, 'damage:fist': -1 });
    });
    it('Enfeebled 2 con For 4 e Des 4: l’attacco accurato passa a Des, il danno con For perde 2', () => {
        const e = variazioni('enfeebled', 2, ['attack:fist', 'damage:fist', 'skill:athletics'], ladro('Ruffian', { str: 4, dex: 4 }));
        expect(sintesi(e)).toEqual({ 'damage:fist': -2, 'skill:athletics': -2 });
    });
    it('Enfeebled 2 con For 0: il danno basato sulla Forza perde 2 anche con modificatore nullo', () => {
        const e = variazioni('enfeebled', 2, ['damage:fist'], ladro('Ruffian', { dex: 5 }));
        expect(sintesi(e)).toEqual({ 'damage:fist': -2 });
    });
    it('Enfeebled 2 con chiave For: anche la CD di classe', () => {
        const e = variazioni('enfeebled', 2, ['classDC'], ladro('Ruffian', { str: 5 }, 'str'));
        expect(sintesi(e)).toEqual({ classDC: -2 });
    });
});

describe('condizioni sul Bardo (Car chiave)', () => {
    it('Stupefied 2: Volontà, Percezione, iniziativa, incantesimi, CD di classe e abilità mentali', () => {
        expect(sintesi(variazioni('stupefied', 2, CHIAVI, bardo))).toEqual({
            will: -2, perception: -2, initiative: -2, classDC: -2, spellAttack: -2, spellDC: -2, 'skill:occultism': -2, 'skill:undead-lore': -2,
        });
    });
    it('Prone: anche l’attacco con incantesimi', () => {
        expect(sintesi(variazioni('prone', 1, ['spellAttack', 'spellDC', 'ac'], bardo))).toEqual({ spellAttack: -2, ac: -2 });
    });
    it('Sickened 2: CD degli incantesimi sì, danni no', () => {
        expect(sintesi(variazioni('sickened', 2, ['spellDC', 'damage:fist'], bardo))).toEqual({ spellDC: -2 });
    });
});

describe('talenti che cambiano l’effetto di una condizione (revisione Codex della #819, R4 e R5)', () => {
    const thiefCon = (talenti: string[], base?: Record<string, number>): Contesto => ({ ...ladro('Thief', { dex: 4 }), talenti, base });
    it('Vincolato dalla Maledizione con Oracle Dedication: la maledizione del mistero (Antenati: Maldestro pari al valore) non è modellata', () => {
        const e = variazioni('cursebound', 2, ['ac', 'reflex', 'skill:stealth'], thiefCon(['oracle-dedication']));
        expect(Object.values(e).map(x => x.tipo)).toEqual(['mascherata', 'mascherata', 'mascherata']);
        expect(variazioni('cursebound', 2, ['ac'], thiefCon([])).ac.tipo).toBe('giudicata');
    });
    it('Prone con Nimble Crawl: con Acrobazia leggendaria niente Impreparato, l’attacco −2 resta', () => {
        const chiavi = ['ac', 'attack:fist'];
        expect(sintesi(variazioni('prone', 1, chiavi, thiefCon(['nimble-crawl'], { 'training:acrobatics': 4 })))).toEqual({ 'attack:fist': -2 });
        expect(sintesi(variazioni('prone', 1, chiavi, thiefCon(['nimble-crawl'], { 'training:acrobatics': 3 })))).toEqual({ ac: -2, 'attack:fist': -2 });
        // grado di Acrobazia non giudicato: la CA non si giudica
        expect(sintesi(variazioni('prone', 1, chiavi, thiefCon(['nimble-crawl'], {})))).toEqual({ ac: 'mascherata', 'attack:fist': -2 });
        // le altre fonti di Impreparato restano
        expect(sintesi(variazioni('grabbed', 1, ['ac'], thiefCon(['nimble-crawl'], { 'training:acrobatics': 4 })))).toEqual({ ac: -2 });
    });
});

describe('copertura delle condizioni dei dati', () => {
    it('ogni condizione restituisce tutte le chiavi richieste, anche le invariate con 0 (R16)', () => {
        for (const s of Object.keys(CONDIZIONI)) expect(Object.keys(variazioni(s, 2, CHIAVI, bardo)).sort(), s).toEqual([...CHIAVI].sort());
        const f = variazioni('frightened', 2, CHIAVI, ladro('Thief', { dex: 4 }));
        expect([f['dice:fist'], f['training:stealth']].map(x => x.tipo === 'giudicata' && x.valore)).toEqual([0, 0]);
    });
    it('ogni condizione dei JSON di Foundry ha una voce nell’oracolo', () => {
        const dati = condizioniGrezze();
        expect(dati.length).toBe(43);
        expect(dati.filter(c => !CONDIZIONI[c.slug]).map(c => c.slug)).toEqual([]);
    });
    it('una condizione sconosciuta mette tutto fuori dominio', () => {
        expect(variazioni('inventata', 1, ['ac'], bardo).ac.tipo).toBe('fuori dominio');
    });
});
