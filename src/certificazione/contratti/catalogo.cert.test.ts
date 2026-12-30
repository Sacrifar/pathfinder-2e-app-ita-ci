// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById } from '../../data';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { giudicaVuote, grezzo, scelteDelCatalogo, SENZA_CASELLA, type EsitoCatalogo, type Lettore } from './catalogo';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterAll(async () => { await dom.teardown(globalThis); });

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);

/** Ogni parte prova una fetta dei talenti dei dati, insieme li provano tutti. Le tre prove leggono lo stesso giro. */
let giro: EsitoCatalogo | undefined;
const guardati = new Set<string>();
const della = () => {
    if (giro) return giro;
    let n = 0;
    const inizio = performance.now();
    giro = scelteDelCatalogo(f => {
        const sua = n++ % parti === parte;
        if (sua) guardati.add(f.id);
        return sua;
    });
    console.warn('catalogo', JSON.stringify({ ...giro, errori: giro.errori.length }), Math.round(performance.now() - inizio), 'ms');
    return giro;
};
const deiTesti = (e: string) => / opzione senza descrizione | descrizione di un’altra voce | testo inglese per | testo diverso dal catalogo italiano per |né opzioni né talento/.test(e);

it('ogni opzione di ogni talento dei dati ha la descrizione sua', { timeout: 7200000 }, () => {
    const { errori, provati, senzaItaliano } = della();
    expect.soft(provati.talenti).toBeGreaterThan(0);
    // Le voci che il catalogo non traduce, per nome: oggi nessuna. Se ne arriva una va dichiarata qui
    expect.soft(senzaItaliano).toEqual([]);
    expect.soft(errori.filter(deiTesti)).toEqual([]);
});
it('ogni opzione di ogni talento dei dati ha un nome suo, senza doppioni', { timeout: 7200000 }, () => {
    expect(della().errori.filter(e => !deiTesti(e))).toEqual([]);
});
it('ogni talento dei dati con una scelta la mostra, tranne quelli dichiarati', { timeout: 7200000 }, () => {
    const { nonCostruiti, senzaCasella } = della();
    expect.soft(nonCostruiti).toEqual([]);
    expect.soft(senzaCasella.filter(x => !SENZA_CASELLA[x])).toEqual([]);
});
it('ogni domanda di ogni talento dei dati ha almeno una risposta', { timeout: 7200000 }, () => {
    expect(giudicaVuote(della().vuote, id => guardati.has(id))).toEqual([]);
});

describe('un difetto sintetico fa diventare rossa la sua chiave', () => {
    /** Canny Acumen non rimanda a voci dei dati, General Training sì */
    const prova = (id: string, cambia: (b: PlanChoice, lingua: 'en' | 'it') => PlanChoice = b => b) => {
        const leggi: Lettore = (c, l, i) => getFeatPlanChoices(c, l, i).map(b => cambia(b, l.language));
        return scelteDelCatalogo(f => f.id === id, leggi);
    };
    const opzioni = (b: PlanChoice, f: (o: PlanChoice['options'][number], i: number) => PlanChoice['options'][number]) => ({ ...b, options: b.options.map(f) });

    it('le scelte sane non danno rilievi', () => {
        for (const id of ['canny-acumen', 'general-training']) {
            const { errori, provati } = prova(id);
            expect(errori, id).toEqual([]);
            expect(provati.opzioni, id).toBeGreaterThan(0);
        }
    });
    it('la scuola giusta con la sola introduzione inglese perde il curriculum', () => {
        const id = 'wizard-dedication';
        expect(prova(id).errori).toEqual([]);
        const { errori } = prova(id, (b, lingua) => lingua === 'en' ? opzioni(b, o =>
            o.label === 'School of Battle Magic' ? { ...o, description: o.description?.split('Curriculum')[0] } : o) : b);
        expect(errori).toEqual([expect.stringContaining('en descrizione di un’altra voce School of Battle Magic')]);
    });
    it('un’opzione che è una voce dei dati resta senza descrizione, o porta quella di un’altra', () => {
        const senza = prova('general-training', b => opzioni(b, (o, i) => i ? o : { ...o, description: undefined })).errori;
        expect(senza.some(e => / en opzione senza descrizione /.test(e))).toBe(true);
        expect(senza.some(e => / it opzione senza descrizione /.test(e))).toBe(true);
        const altra = prova('general-training', b => opzioni(b, (o, i) => i ? o : { ...o, description: b.options[1].description })).errori;
        expect(altra.some(e => / descrizione di un’altra voce /.test(e))).toBe(true);
    });
    it('manca il testo in una lingua sola', () => {
        const errori = prova('general-training', (b, l) => l === 'it' ? opzioni(b, (o, i) => i ? o : { ...o, description: ' ' }) : b).errori;
        expect(errori.length).toBeGreaterThan(0);
        expect(errori.every(e => / it opzione senza descrizione /.test(e))).toBe(true);
    });
    it('il testo c’è ma è inglese con l’interfaccia italiana, o è solo un pezzo di quello italiano', () => {
        const con = (testo: (o: PlanChoice['options'][number]) => string | undefined) => prova('general-training', (b, l) => l === 'it' ? opzioni(b, (o, i) => i ? o : { ...o, description: testo(o) }) : b).errori;
        const inglese = con(o => getFeatById(o.value)?.rawDescription);
        expect(inglese.some(e => / it testo inglese per /.test(e))).toBe(true);
        expect(inglese.every(e => / it testo inglese per /.test(e))).toBe(true);
        expect(con(o => o.description?.slice(0, -40)).some(e => / it testo diverso dal catalogo italiano per /.test(e))).toBe(true);
    });
    it('due opzioni con lo stesso nome, un nome vuoto, un nome grezzo', () => {
        const con = (label: (b: PlanChoice, i: number) => string) => prova('canny-acumen', b => opzioni(b, (o, i) => i ? o : { ...o, label: label(b, i) })).errori;
        expect(con(b => b.options[1].label).some(e => / doppione /.test(e))).toBe(true);
        expect(con(() => '').some(e => / opzione senza nome /.test(e))).toBe(true);
        expect(con(() => 'PF2E.SpecificRule.Prova').some(e => / nome grezzo /.test(e))).toBe(true);
    });
    it('una domanda senza risposte, o che non compare', () => {
        expect(prova('splinter-faith').vuote).toEqual([]);
        expect(prova('splinter-faith', b => ({ ...b, options: [] })).vuote.length).toBeGreaterThan(0);
        expect(prova('canny-acumen').senzaCasella).toEqual([]);
        expect(scelteDelCatalogo(f => f.id === 'canny-acumen', () => []).senzaCasella).toEqual(['canny-acumen']);
        // Un errore noto scusa la sua casella sola, finché è vuota; la voce superata la segnala la parte che ha guardato il talento
        const note = { 'canny-acumen prima': 'B0' }, superata = 'canny-acumen prima non è più una domanda senza risposte: togliere la voce da VUOTE_NOTE (B0)';
        expect(giudicaVuote(['canny-acumen prima'], () => true, note)).toEqual([]);
        expect(giudicaVuote(['canny-acumen prima'], () => true, {})).toEqual(['canny-acumen prima']);
        expect(giudicaVuote(['canny-acumen prima', 'canny-acumen seconda', 'general-training prima'], () => true, note)).toEqual(['canny-acumen seconda', 'general-training prima']);
        expect(giudicaVuote([], () => true, note)).toEqual([superata]);
        expect(giudicaVuote([], () => false, note)).toEqual([]);
        expect(giudicaVuote([], () => false, { 'talento-sparito prima': 'B0' })).toHaveLength(1);
    });
    it('né l’opzione né il talento hanno un testo', () => {
        const errori = prova('canny-acumen', b => ({ ...opzioni(b, o => ({ ...o, description: '' })), description: '' })).errori;
        expect(errori.some(e => / né opzioni né talento hanno un testo$/.test(e))).toBe(true);
    });
});

it('riconosce i nomi grezzi e non quelli veri', () => {
    for (const x of ['PF2E.TraitFire', 'Compendium.pf2e.feats-srd.Item.Assurance', 'featChoice.style', 'Dq4JSejEdCzGNeTc', 'cold-iron', 'armor_medium']) expect(grezzo(x), x).toBe(true);
    for (const x of ['Fire', 'Cold Iron', 'Wounding', 'Ombra', 'd8', 'Fulu Fire', 'fuoco', 'Interrogazioni Nascoste']) expect(grezzo(x), x).toBe(false);
});
