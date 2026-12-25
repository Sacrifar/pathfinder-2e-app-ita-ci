// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import * as selezioni from '../../utils/characterSelections';
import { getSpellBySlug } from '../../utils/spellSlug';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type Classe } from '../atteso.schema';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { progresso, registroVoci } from '../progresso';
import { costruisci, type Costruito } from '../strati/scelte';
import { offertaPerPosto, sottocaselleDeiDati, tetto } from './offerta';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
const pulisci = () => {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
};
afterEach(() => {
    vi.restoreAllMocks();
    pulisci();
});
afterAll(async () => {
    vi.doUnmock('../../utils/featOffers');
    vi.doUnmock('../../utils/featPlanChoices');
    vi.resetModules();
    await dom.teardown(globalThis);
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
    const inv = inventario(classe === 'rogue' ? 'Rogue' : 'Bard');
    return pianifica(inv, 1).personaggi.map(pg => ({ classe, inv, pg }));
});
const gruppo = tutti.filter((_, i) => i % parti === parte);
const atteso = caricaAtteso();
const registro = caricaEccezioni();
const nonDichiarati = (errori: string[], classe: Classe) => confrontaEccezioni(registro, 'offerta', classe, errori).nonDichiarati;
/** Il catalogo dei dati non ha una classe, ma una voce del registro sì: per convenzione sta sotto questa. */
const CLASSE_DEI_DATI: Classe = 'rogue';
const { registra, viste } = registroVoci('offerta');

it('certifica l’offerta di ogni posto e di ogni sottocasella dei copioni', { timeout: 7200000 }, () => {
    expect(gruppo.length).toBeGreaterThan(0);
    const finito = progresso('offerta', gruppo.length);
    for (const { classe, inv, pg } of gruppo) {
        pulisci();
        const costruito = costruisci(pg, inv, atteso, classe);
        const inizio = performance.now();
        const esito = offertaPerPosto(costruito);
        console.warn('K6', pg.id, JSON.stringify(esito), Math.round(performance.now() - inizio), 'ms');
        for (const [k, n] of Object.entries(esito.provati)) expect.soft(n, pg.id + ' ' + k).toBeGreaterThan(0);
        registra(pg.id, classe, esito.errori);
        const nuove = nonDichiarati(esito.errori, classe);
        expect.soft(nuove, pg.id).toEqual([]);
        finito(pg.id, nuove.length);
    }
});

// Il PG generico di pgPer non ha incantesimi. Per questa Dedizione gli serve un trucchetto reale.
// Prepara soltanto l'ingresso del catalogo, lasciando a sottocaselleDeiDati tutti i confronti.
function catalogo(quali: Parameters<typeof sottocaselleDeiDati>[0]) {
    const scegli = selezioni.applyClassSelection;
    const selezione = vi.spyOn(selezioni, 'applyClassSelection').mockImplementation((c, classe) => {
        if (c.name !== 'spell-trickster-dedication') return scegli(c, classe);
        const mago = scegli(c, getClassIdByName('Wizard')!);
        return { ...mago, spellcasting: { ...mago.spellcasting!, knownSpells: [getSpellBySlug('telekinetic-hand')!.id] } };
    });
    try { return sottocaselleDeiDati(quali); }
    finally { selezione.mockRestore(); }
}

/** I talenti dei dati si dividono fra le parti come i PG: ogni parte ne prova una fetta, insieme li provano tutti. */
it('certifica le sottocaselle di ogni talento dei dati', { timeout: 7200000 }, () => {
    let n = 0;
    const inizio = performance.now();
    const esito = catalogo(() => n++ % parti === parte);
    console.warn('K6 dati', JSON.stringify(esito), Math.round(performance.now() - inizio), 'ms');
    registra('catalogo', CLASSE_DEI_DATI, esito.errori);
    expect.soft(esito.provati.talenti).toBeGreaterThan(0);
    expect.soft(nonDichiarati(esito.errori, CLASSE_DEI_DATI)).toEqual([]);
    // Copioni e catalogo insieme. Con il giro diviso in parti le voci superate le dice il passo finale, sull'unione.
    if (parti === 1) for (const classe of ['rogue', 'bard'] as const) {
        expect.soft(confrontaEccezioni(registro, 'offerta', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
    }
});

it('Spell Trickster Dedication offre in entrambe le caselle talenti di 4° già al 2°', () => {
    expect(catalogo(f => f.id === 'spell-trickster-dedication')).toEqual({ errori: [], provati: { talenti: 1 } });
});
it('Advanced Death Dealing offre talenti da necromante anche al 6° e al 7°', () => {
    expect(getFeatById('draining-strike')).toMatchObject({ level: 2, traits: expect.arrayContaining(['necromancer']) });
    expect(sottocaselleDeiDati(f => f.id === 'advanced-death-dealing')).toEqual({
        errori: [], provati: { talenti: 1 } });
});
it('Signature Synergy rispetta il livello da evocatore', () => {
    expect(sottocaselleDeiDati(f => f.id === 'signature-synergy')).toEqual({
        errori: [], provati: { talenti: 1 } });
});
it('Through the Gate offre talenti dal 4° al 20°', () => {
    expect(sottocaselleDeiDati(f => f.id === 'through-the-gate')).toEqual({
        errori: [], provati: { talenti: 1 } });
});

type Offerte = typeof import('../../utils/featOffers');
type Caselle = typeof import('../../utils/featPlanChoices');
const difetti: { offerti?: (reale: Offerte) => Offerte['getSlotFeats']; prerequisiti?: (reale: Offerte) => Offerte['checkSlotFeatPrerequisites'];
    /** `i`: la voce chiesta, quando se ne chiede una sola */
    caselle?: (c: Character, elenco: PlanChoice[], i?: number) => PlanChoice[] } = {};
describe('un difetto sintetico fa diventare rossa la sua chiave', () => {
    let falso: typeof import('./offerta');
    let campione: Costruito;
    beforeAll(async () => {
        vi.resetModules();
        vi.doMock('../../utils/featOffers', async originale => {
            const reale = await originale<Offerte>();
            return { ...reale,
                getSlotFeats: (...a: Parameters<Offerte['getSlotFeats']>) => (difetti.offerti?.(reale) ?? reale.getSlotFeats)(...a),
                checkSlotFeatPrerequisites: (...a: Parameters<Offerte['checkSlotFeatPrerequisites']>) =>
                    (difetti.prerequisiti?.(reale) ?? reale.checkSlotFeatPrerequisites)(...a) };
        });
        vi.doMock('../../utils/featPlanChoices', async originale => {
            const reale = await originale<Caselle>();
            return { ...reale, getFeatPlanChoices: (...a: Parameters<Caselle['getFeatPlanChoices']>) => {
                const elenco = reale.getFeatPlanChoices(...a);
                return difetti.caselle?.(a[0], elenco, a[2]) ?? elenco;
            } };
        });
        // La copia fresca dei moduli ha bisogno dei dati di gioco.
        await import('../../gameDataTestSetup');
        falso = await import('./offerta');
        // Lo stesso PG in ogni parte del giro, con i soli passi fino al 6° livello.
        const { classe, inv, pg } = tutti[0];
        const costruito = costruisci(pg, inv, atteso, classe);
        campione = { ...costruito, passi: costruito.passi.filter(p => p.azione.livello <= 6) };
    });
    afterEach(() => { for (const k of Object.keys(difetti)) delete difetti[k as keyof typeof difetti]; });

    /** Le caselle di Ambizione Naturale, nei PG umani dei copioni e nei dati: `cambia` ne altera le voci. */
    const ambizione = (cambia: (c: Character, b: PlanChoice) => PlanChoice) => (c: Character, elenco: PlanChoice[]) =>
        elenco.map(b => b.id.endsWith('-naturalAmbition') ? cambia(c, b) : b);
    const DI_QUINDICI = 'legendary-sneak';

    it('posti: l’elenco segue il livello della scheda, i prerequisiti pure', () => {
        expect(falso.offertaPerPosto(campione).errori).toEqual([]);
        difetti.offerti = reale => (feats, q) => reale.getSlotFeats(feats, { ...q, level: q.character!.level });
        expect(falso.offertaPerPosto(campione).errori.filter(e => /^posti class \S+ offerto solo a 20$/.test(e)).length).toBeGreaterThan(5);
        delete difetti.offerti;
        difetti.prerequisiti = reale => (f, c, _alPosto, o) => reale.checkSlotFeatPrerequisites(f, c, c!, o);
        expect(falso.offertaPerPosto(campione).errori.some(e => / verdetto diverso$/.test(e))).toBe(true);
    });
    it('sottocaselle: una voce in meno in alto, una voce di 15° in tutte e due le letture', () => {
        difetti.caselle = ambizione((c, b) => c.level > 10 ? { ...b, options: b.options.slice(0, -1) } : b);
        expect(falso.offertaPerPosto(campione).errori).toContain('sottocaselle natural-ambition naturalAmbition elenco diverso');
        difetti.caselle = ambizione((_, b) => ({ ...b, options: [...b.options, { value: DI_QUINDICI, label: DI_QUINDICI }] }));
        expect(falso.offertaPerPosto(campione).errori).toEqual(['sottocaselle natural-ambition naturalAmbition sopra il livello del posto']);
    });
    it('sottocaselle: una casella vuota, una sparita', () => {
        difetti.caselle = ambizione((_, b) => ({ ...b, options: [] }));
        expect(falso.offertaPerPosto(campione).errori).toEqual(['sottocaselle natural-ambition naturalAmbition vuota']);
        difetti.caselle = (_, elenco) => elenco.filter(b => !b.id.endsWith('-naturalAmbition'));
        expect(falso.offertaPerPosto(campione).errori).toEqual(['sottocaselle natural-ambition naturalAmbition sparita']);
    });
    it('talenti: una casella vuota solo nel posto di 1°, una sparita solo in quello di 5°', () => {
        const solo = (f: { id: string }) => f.id === 'natural-ambition';
        const posto = (c: Character, l: number) => c.feats.some(f => f.level === l && getFeatById(f.featId)?.id === 'natural-ambition');
        difetti.caselle = ambizione((c, b) => posto(c, 1) ? { ...b, options: [] } : b);
        expect(falso.sottocaselleDeiDati(solo)).toEqual({ errori: ['talenti natural-ambition naturalAmbition vuota a 1'], provati: { talenti: 1 } });
        difetti.caselle = (c, elenco) => elenco.filter(b => !posto(c, 5) || !b.id.endsWith('-naturalAmbition'));
        expect(falso.sottocaselleDeiDati(solo)).toEqual({ errori: ['talenti natural-ambition naturalAmbition sparita a 5'], provati: { talenti: 1 } });
    });
    it('talenti: una casella che perde la risposta in alto, una che resta vuota', () => {
        const solo = (f: { id: string }) => f.id === 'natural-ambition';
        expect(falso.sottocaselleDeiDati(solo)).toEqual({ errori: [], provati: { talenti: 1 } });
        difetti.caselle = ambizione((c, b) => c.level === 20 ? { ...b, stalePick: { label: 'x', reason: 'level' } } : b);
        expect(falso.sottocaselleDeiDati(solo).errori).toEqual(['talenti natural-ambition naturalAmbition risposta diversa']);
        difetti.caselle = ambizione((_, b) => ({ ...b, options: [] }));
        expect(falso.sottocaselleDeiDati(solo)).toEqual({ errori: ['talenti natural-ambition naturalAmbition vuota a 1-20'], provati: { talenti: 0 } });
    });
    it('talenti: una casella con una condizione, sparita quando vale, mostrata quando non vale', { timeout: 300000 }, () => {
        for (const [id, k, da] of [['jalmeri-heavenseeker-dedication', 'feat', 4], ['instinct-ability', 'furyInstinct', 6]] as const) {
            delete difetti.caselle;
            const prova = () => falso.sottocaselleDeiDati(f => f.id === id);
            const eSua = (c: Character, i?: number) => i !== undefined && getFeatById(c.feats[i].featId)?.id === id;
            const cerca = (elenco: PlanChoice[]) => elenco.find(b => b.id.endsWith('-' + k));
            expect(prova()).toEqual({ errori: [], provati: { talenti: 1 } });
            let vera: PlanChoice | undefined;
            difetti.caselle = (c, elenco, i) => {
                if (!eSua(c, i)) return elenco;
                vera ??= cerca(elenco);
                return elenco.filter(b => b !== cerca(elenco));
            };
            expect(prova()).toEqual({ errori: [`talenti ${id} ${k} sparita con la sua condizione a ${da}-20`], provati: { talenti: 0 } });
            difetti.caselle = (c, elenco, i) => eSua(c, i) && c.feats[i!].level === da ? elenco.filter(b => b !== cerca(elenco)) : elenco;
            expect(prova()).toEqual({ errori: [`talenti ${id} ${k} sparita con la sua condizione a ${da}`], provati: { talenti: 1 } });
            // La casella vera, mostrata anche a chi non soddisfa la condizione: è il difetto di Jalmeri prima della correzione
            difetti.caselle = (c, elenco, i) => !eSua(c, i) || cerca(elenco) ? elenco : [...elenco, { ...vera!, id: `feat-${i}-${k}`, value: '' }];
            expect(prova()).toEqual({ errori: [`talenti ${id} ${k} mostrata senza la sua condizione`], provati: { talenti: 1 } });
        }
    });
});

it('legge dalla description il livello che vale al posto di quello della casella', () => {
    const di = (id: string, l: number) => tetto(getFeatById(id)!, l);
    expect(di('natural-ambition', 9)).toBe(9);
    expect(di('advanced-arcana', 9)).toBe(4);
    expect(di('advanced-mysteries', 12)).toBe(6);
    expect(di('signature-synergy', 14)).toBe(10);
    expect(di('elemental-overlap', 8)).toBe(7);
    expect(di('spell-trickster-dedication', 2)).toBe(4);
    expect(di('spell-trickster-dedication', 6)).toBe(6);
});
