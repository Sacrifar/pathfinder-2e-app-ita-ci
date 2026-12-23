// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { ancestries, classes, getConditions, getFeatById } from '../../data';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { applyAncestrySelection, applyClassSelection } from '../../utils/characterSelections';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { remainingCards } from '../../utils/criticalDeck';
import { pickFeat } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { addConditionToCharacter } from '../../utils/sheetCharacterActions';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type Classe } from '../atteso.schema';
import { copione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { Sessione } from '../banco/sessione';
import { progresso, registroVoci } from '../progresso';
import { rimettili, togli } from '../strati/proprieta';
import { costruisci, type Costruito } from '../strati/scelte';
import { senzaVolatili } from '../strati/volatili';
import { pgSpeso, risorse, spendi } from './stato';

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
    await dom.teardown(globalThis);
    vi.resetModules();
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
const nonDichiarati = (errori: string[], classe: Classe) => confrontaEccezioni(registro, 'stato', classe, errori).nonDichiarati;
/** Tutto speso con i PF a zero, poco speso con Risucchiato e pochi PF persi, poco speso con PF intermedi e senza Risucchiato. */
const SEMI = [1, 2, 3];

it('certifica il PG speso su livelli, salti, ricarica e ripresa', { timeout: 7200000 }, async () => {
    expect(gruppo.length).toBeGreaterThan(0);
    const { registra, viste } = registroVoci('stato');
    const finito = progresso('stato', gruppo.length);
    for (const { classe, inv, pg } of gruppo) {
        pulisci();
        const costruito = costruisci(pg, inv, atteso, classe);
        const errori = new Set<string>();
        for (const seme of SEMI) {
            const inizio = performance.now();
            const esito = await pgSpeso(costruito, seme);
            console.warn('K5', pg.id, 'seme', seme, JSON.stringify(esito), Math.round(performance.now() - inizio), 'ms');
            for (const e of esito.errori) errori.add(e);
            for (const [k, n] of Object.entries(esito.provati)) expect.soft(n, pg.id + ' ' + k).toBeGreaterThan(0);
        }
        registra(pg.id, classe, errori);
        const nuove = nonDichiarati([...errori], classe);
        expect.soft(nuove, pg.id).toEqual([]);
        finito(pg.id, nuove.length);
    }
    // Con il giro diviso in parti le voci superate le dice il passo finale, sull'unione.
    if (parti === 1) for (const classe of ['rogue', 'bard'] as const) {
        expect.soft(confrontaEccezioni(registro, 'stato', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
    }
});

/** Un umano di 20° della classe data, con i soli talenti indicati. */
function umano(classe: string, talenti: Array<[id: string, livello: number, tipo: 'class' | 'ancestry' | 'general']>): Character {
    let c = salva({ ...createEmptyCharacter(), name: classe + ' minimo' });
    c = salva(applyAncestrySelection(c, ancestries.find(a => a.name === 'Human')!.id));
    c = salva(applyClassSelection(c, classes.find(k => k.name === classe)!.id));
    c = salva({ ...c, level: 20 });
    for (const [id, level, tipo] of talenti) {
        const feat = getFeatById(id)!;
        c = salva(pickFeat(c, { selectionType: tipo + 'Feat', selectionLevel: level, selectionSlotIndex: 0, entryIndex: null },
            { feat, source: tipo, grantedItems: parseGrantedItems(feat) })!);
    }
    return c;
}
/**
 * Un Bardo con slot, un secondo punto focalizzazione da un talento, un incantesimo innato dal 9°, la risorsa di Studious Capacity dal 16°
 * e un talento che alza i PF massimi.
 */
const bardo = () => umano('Bard', [['toughness', 3, 'general'], ['fortissimo-composition', 8, 'class'], ['shory-aeromancer', 9, 'ancestry'], ['studious-capacity', 16, 'class']]);
/** `pgSpeso` parte dal PG di 20°: i livelli intermedi li ricava lui. */
const minimo = (pg = bardo()): Costruito => ({ livelli: Array.from({ length: 20 }, () => pg), passi: [], caselle: 0, errori: [], mancanti: [] });

// Nessun copione prende un talento «Basic … Spellcasting»: senza questo PG gli slot d'archetipo resterebbero senza prova.
it('gli slot d’archetipo spesi seguono le stesse regole', async () => {
    // Chi non lancia incantesimi li ha nel blocco principale, un incantatore in una voce separata.
    for (const [classe, dove] of [['Rogue', 'slot/'], ['Bard', 'slot archetipo/']] as const) {
        const pg = umano(classe, [['wizard-dedication', 2, 'class'], ['basic-wizard-spellcasting', 4, 'class'],
            ['expert-wizard-spellcasting', 12, 'class'], ['master-wizard-spellcasting', 18, 'class']]);
        expect([...risorse(pg).keys()].filter(k => k.startsWith(dove)).length, classe).toBeGreaterThan(3);
        for (const seme of SEMI) {
            const { errori } = await pgSpeso(minimo(pg), seme);
            expect.soft(nonDichiarati(errori, classe === 'Bard' ? 'bard' : 'rogue'), classe + ' seme ' + seme).toEqual([]);
        }
    }
});

it('«spendi» dipende solo dal seme e si esegue come ogni altra azione del copione', () => {
    const c = bardo();
    const spesi = [1, 2, 3].map(seme => spendi(c, seme));
    for (const [i, x] of spesi.entries()) expect(senzaVolatili(spendi(c, i + 1))).toEqual(senzaVolatili(x));
    const drenato = getConditions().find(x => x.name === 'Drained')!.id;
    expect(spesi.map(x => [Math.round(4 * x.hitPoints.current / x.hitPoints.max), x.conditions.some(y => y.id === drenato)]))
        .toEqual([[0, true], [4, true], [2, false]]);
    expect(spesi.map(x => remainingCards(x.criticalDeck, 'hit') + remainingCards(x.criticalDeck, 'fumble'))).toEqual([0, expect.any(Number), expect.any(Number)]);
    for (const x of spesi) for (const mazzo of ['hit', 'fumble'] as const) expect(remainingCards(x.criticalDeck, mazzo)).toBeLessThan(remainingCards(undefined, mazzo));
    for (const x of spesi) for (const [k, r] of risorse(x)) expect(r.rimasti, k).toBeLessThan(r.max);

    const s = new Sessione();
    for (const azione of copione('Bard', tutti.find(x => x.classe === 'bard')!.pg)) {
        s.esegui(azione);
        if (azione.a === 'salva') break;
    }
    const prima = s.personaggio;
    const dopo = s.esegui({ a: 'spendi', seme: 1, livello: 1 });
    expect(dopo.hitPoints.current).toBe(0);
    expect(dopo.spellcasting!.spellSlots[1].used).toBe(prima.spellcasting!.spellSlots[1].max);
    expect(dopo.feats).toEqual(prima.feats);
});

// Prove delle eccezioni: la riproduzione minima di un difetto dell'app. Diventano rosse quando è corretto: allora la voce si toglie.
const a = (c: Character, ...livelli: number[]) => livelli.reduce((pg, level) => salva({ ...pg, level }), c);

const conPf = (c: Character, current: number) => salva({ ...c, hitPoints: { ...c.hitPoints, current } });
const robustezza = (c: Character) => c.feats.find(f => getFeatById(f.featId)?.id === 'toughness')!;
/** Robustezza tolta e ripresa nello stesso posto. */
const tolta = (c: Character) => rimettili(c, robustezza(c), salva(togli(c, robustezza(c))!));
it('con Risucchiato i PF tagliati da un livello basso tornano al massimo risalendo', () => {
    const c = salva(addConditionToCharacter(bardo(), getConditions().find(x => x.name === 'Drained')!, 1)!);
    const { max } = c.hitPoints;
    const al19 = a(c, 19).hitPoints.max;
    // Al 19° il massimo senza Risucchiato contiene ancora i PF rimasti: `dormantCurrent` non li mette da parte e il taglio va perso.
    expect(a(conPf(c, al19 + 1), 19, 20).hitPoints).toMatchObject({ current: max, max });
    // Al 1° i PF rimasti superano anche il massimo intero: la stessa ferita torna.
    expect(a(conPf(c, al19 + 1), 1, 20).hitPoints.current).toBe(al19 + 1);
    // Senza Risucchiato la stessa strada restituisce le ferite.
    const sano = bardo();
    const sotto = a(sano, 19).hitPoints.max + 1;
    expect(a(conPf(sano, sotto), 19, 20).hitPoints.current).toBe(sotto);
    // Togliere e riprendere un talento che alza i PF è la stessa strada: perde la ferita solo con Risucchiato.
    const senza = salva(togli(c, robustezza(c))!).hitPoints.max;
    expect(tolta(conPf(c, senza + 1)).hitPoints).toMatchObject({ current: max, max });
    expect(tolta(conPf(sano, sano.hitPoints.max - 1)).hitPoints.current).toBe(sano.hitPoints.max - 1);
});

it('i PF pari al massimo di un livello basso tornano al massimo risalendo', () => {
    const c = bardo();
    const { max } = c.hitPoints;
    const al19 = a(c, 19).hitPoints.max;
    expect([al19 - 1, al19, al19 + 1].map(pf => a(conPf(c, pf), 19, 20).hitPoints.current)).toEqual([al19 - 1, max, al19 + 1]);
    const senza = salva(togli(c, robustezza(c))!).hitPoints.max;
    expect([senza - 1, senza, senza + 1].map(pf => tolta(conPf(c, pf)).hitPoints.current)).toEqual([senza - 1, max, senza + 1]);
});

it('la risorsa di Studious Capacity rinasce piena dopo un livello sotto il talento', () => {
    const c = bardo();
    const id = 'bard-studious-capacity';
    const usi = (pg: Character) => pg.customResources?.find(r => r.id === id)?.current;
    const spesa = salva({ ...c, customResources: c.customResources!.map(r => r.id === id ? { ...r, current: 0 } : r) });
    expect([usi(c), usi(spesa), usi(a(spesa, 17, 20)), usi(a(spesa, 15)), usi(a(spesa, 15, 20))]).toEqual([1, 0, 0, undefined, 1]);
});

const riserva = (pg: Character) => [pg.spellcasting!.focusPool!.current, pg.spellcasting!.focusPool!.max];
it('a metà risalita la riserva di focalizzazione ha un punto speso in più di quanti ne aveva scendendo', async () => {
    const c = umano('Bard', [['fortissimo-composition', 8, 'class'], ['soothing-ballad', 14, 'class']]);
    const spesa = salva({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 2 } } });
    expect([[], [8], [8, 1], [8, 1, 8], [8, 1, 8, 20]].map(strada => riserva(a(spesa, ...strada)))).toEqual([[2, 3], [2, 2], [1, 1], [1, 2], [2, 3]]);
    // Il contratto la riconosce con la sua chiave sola, senza «usi tolti».
    const { errori } = await pgSpeso(minimo(c), 3);
    expect(errori.filter(e => e.includes('focalizzazione') && !e.startsWith('ritorno '))).toEqual(['focalizzazione già spesa risalendo']);
});

it('un punto focalizzazione speso in basso torna dopo un passaggio a un livello con più punti', () => {
    const basso = a(bardo(), 1);
    const speso = salva({ ...basso, spellcasting: { ...basso.spellcasting!, focusPool: { ...basso.spellcasting!.focusPool!, current: 0 } } });
    const [, massimo] = riserva(a(speso, 20));
    expect(massimo).toBeGreaterThan(1);
    expect([riserva(speso), riserva(a(speso, 20)), riserva(a(speso, 20, 1))]).toEqual([[0, 1], [massimo - 1, massimo], [1, 1]]);
});

type Difetto = (dopo: Character, prima: Character) => Character;
const difetti: { salva?: Difetto; apri?: Difetto; togli?: Difetto; prendi?: Difetto; importa?: Difetto } = {};
/**
 * Difetto dell'app da correggere: `keepInnateUses` (utils/innateRows.ts) non ricorda gli usi di un innato la cui fonte è sopra il livello.
 * Nessun copione ha innati a usi limitati da un talento, quindi in eccezioni.json queste voci risulterebbero superate: le tiene la prova
 * «un innato a usi limitati torna pieno dopo un livello sotto la sua fonte».
 */
const INNATI = ['livelli', 'ricarica', 'salti'].map(k => k + ' innati rinascono dopo l’assenza');
describe('un difetto sintetico fa diventare rossa la sua chiave', () => {
    let falso: typeof import('./stato');
    /** I rilievi del PG senza difetti sintetici, per seme: tutti dichiarati, o degli innati. */
    const sani = new Map<number, string[]>();
    async function senzaDifetti(seme: number) {
        if (!sani.has(seme)) sani.set(seme, (await falso.pgSpeso(minimo(), seme)).errori);
        const errori = sani.get(seme)!;
        expect(nonDichiarati(errori, 'bard').filter(e => !INNATI.includes(e)), 'PG senza difetti, seme ' + seme).toEqual([]);
        return errori;
    }
    beforeAll(async () => {
        vi.resetModules();
        vi.doMock('../../utils/characterUpdate', async originale => {
            const reale = await originale<typeof import('../../utils/characterUpdate')>();
            return { ...reale, prepareCharacterUpdate: (c: Character) => difetti.salva?.(reale.prepareCharacterUpdate(c), c) ?? reale.prepareCharacterUpdate(c) };
        });
        vi.doMock('../../utils/prepareStoredCharacter', async originale => {
            const reale = await originale<typeof import('../../utils/prepareStoredCharacter')>();
            return { ...reale, prepareStoredCharacter: (c: Character) => {
                const aperto = reale.prepareStoredCharacter(c);
                return difetti.apri?.(aperto, c) ?? aperto;
            } };
        });
        vi.doMock('../../utils/featActions', async originale => {
            const reale = await originale<typeof import('../../utils/featActions')>();
            return { ...reale,
                removeFeat: (...a: Parameters<typeof reale.removeFeat>) => {
                    const c = reale.removeFeat(...a);
                    return c && (difetti.togli?.(c, a[0]) ?? c);
                },
                pickFeat: (...a: Parameters<typeof reale.pickFeat>) => {
                    const c = reale.pickFeat(...a);
                    return c && (difetti.prendi?.(c, a[0]) ?? c);
                } };
        });
        vi.doMock('../../utils/characterExport', async originale => {
            const reale = await originale<typeof import('../../utils/characterExport')>();
            return { ...reale, importCharacterFileAsNew: async (file: File) => {
                const esito = await reale.importCharacterFileAsNew(file);
                return difetti.importa ? { ...esito, character: difetti.importa(esito.character, esito.character) } : esito;
            } };
        });
        // La copia fresca dei moduli ha bisogno dei dati di gioco.
        await import('../../gameDataTestSetup');
        falso = await import('./stato');
    });
    afterEach(() => { for (const k of Object.keys(difetti)) delete difetti[k as keyof typeof difetti]; });
    afterAll(() => {
        for (const m of ['characterUpdate', 'prepareStoredCharacter', 'featActions', 'characterExport']) vi.doUnmock('../../utils/' + m);
        vi.resetModules();
    });
    async function rilievi(difetto: typeof difetti, seme = 1) {
        const base = await senzaDifetti(seme);
        Object.assign(difetti, difetto);
        const { errori } = await falso.pgSpeso(minimo(), seme);
        for (const k of Object.keys(difetto)) delete difetti[k as keyof typeof difetti];
        return errori.filter(e => !base.includes(e));
    }
    it('un innato a usi limitati torna pieno dopo un livello sotto la sua fonte', async () => {
        expect((await senzaDifetti(1)).filter(e => e.includes(' innati ')).sort()).toEqual(INNATI);
    });
    it('PF messi da parte e persi: rossi senza Risucchiato, e con Risucchiato nei salti che li avevano messi da parte', async () => {
        const salva: Difetto = c => {
            const { dormantCurrent: _persi, ...hitPoints } = c.hitPoints;
            return { ...c, hitPoints };
        };
        expect(await rilievi({ salva }, 3)).toEqual(expect.arrayContaining(['livelli PF usi regalati', 'salti PF usi regalati', 'ricarica PF usi regalati']));
        expect(await rilievi({ salva }, 2)).toContain('salti PF usi regalati');
    });
    it('ricarica: il personaggio restituito dall’importazione ha perso una condizione', async () => {
        const trovati = await rilievi({ importa: c => ({ ...c, conditions: c.conditions.slice(1) }) });
        expect(trovati.length).toBeGreaterThan(0);
        expect(trovati.filter(e => !e.startsWith('ricarica importazione restituita conditions'))).toEqual([]);
    });
    const pieno = (c: Character): Character => ({ ...c, hitPoints: { ...c.hitPoints, current: c.hitPoints.max } });

    it('livelli: cura a metà della discesa e punti eroe persi in basso', async () => {
        expect(await rilievi({ salva: c => c.level === 10 && c.feats.length ? pieno(c) : c })).toContain('livelli PF usi regalati');
        expect(await rilievi({ salva: c => c.level < 4 ? { ...c, heroPoints: 1 } : c })).toContain('livelli heroPoints cambia col livello');
    });
    it('livelli: la focalizzazione svuotata a metà strada resta «usi tolti»', async () => {
        const vuota = (c: Character): Character => ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } });
        expect(await rilievi({ salva: c => c.level === 12 && c.spellcasting?.focusPool ? vuota(c) : c }, 3)).toContain('livelli focalizzazione usi tolti');
    });
    it('salti: gli slot tornano solo salendo di più livelli insieme', async () => {
        let ultimo = 20;
        const trovati = await rilievi({ salva: c => {
            const salto = c.level - ultimo > 1;
            ultimo = c.level;
            if (!salto || !c.spellcasting) return c;
            return { ...c, spellcasting: { ...c.spellcasting, spellSlots: Object.fromEntries(Object.entries(c.spellcasting.spellSlots).map(([k, s]) => [k, { ...s, used: 0 }])) } };
        } });
        expect(trovati).toContain('salti slot usi regalati');
        expect(trovati.filter(e => e.startsWith('livelli'))).toEqual([]);
    });
    it('ricarica: l’apertura toglie le condizioni o ridà la focalizzazione', async () => {
        expect((await rilievi({ apri: c => ({ ...c, conditions: [] }) })).some(e => e.startsWith('ricarica conditions'))).toBe(true);
        const magia = (c: Character): Character => c.spellcasting?.focusPool
            ? { ...c, spellcasting: { ...c.spellcasting, focusPool: { ...c.spellcasting.focusPool, current: c.spellcasting.focusPool.max } } } : c;
        expect(await rilievi({ apri: magia })).toContain('ricarica focalizzazione usi regalati');
    });
    it('ripresa: togliere un talento cura, riprenderlo spegne le condizioni', async () => {
        expect(await rilievi({ togli: pieno })).toContain('ripresa PF usi regalati');
        expect((await rilievi({ prendi: c => ({ ...c, conditions: [] }) })).some(e => e.startsWith('ripresa conditions'))).toBe(true);
    });
});
