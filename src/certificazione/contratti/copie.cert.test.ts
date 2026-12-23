// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { backgrounds, getFeatById } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { applyBackgroundSelection } from '../../utils/characterSelections';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import type { ensureGrantedFeats } from '../../utils/ensureGrantedFeat';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { chooseEldritchArchetype } from '../../utils/rogueChoices';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type Classe } from '../atteso.schema';
import type { Azione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { progresso, registroVoci } from '../progresso';
import { slug } from '../strati/proprieta';
import { costruisci, enLabels, type Costruito } from '../strati/scelte';
import { copieAMano, passoDellaFonte } from './copie';
import * as scenari from './scenari';
import { scheda, talento } from './scenari';
import { concessa } from './tipiDiVoce';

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
const COMANDI = ['featActions', 'characterRecalculator', 'redundantFeatCopies', 'ensureGrantedFeat', 'specializationGrantedFeats', 'backgroundItemFeats', 'featPlanChoices'].map(m => '../../utils/' + m);
afterAll(async () => {
    await dom.teardown(globalThis);
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
    const inv = inventario(classe === 'rogue' ? 'Rogue' : 'Bard');
    return pianifica(inv, 1).personaggi.map(pg => ({ classe, inv, pg }));
});
const registro = caricaEccezioni().filter(e => e.controllo === 'copie');
const MOMENTI = ['prima', 'soglia', 'dopo', 'venti'];

/** I soli motivi per cui il giocatore non può mettere la copia, o la fonte dopo la copia. Uno nuovo è un rilievo, non un silenzio. */
const MOTIVI = ['talento non offerto a quel livello', 'talento già preso: il selettore blocca la copia',
    'il selettore del retaggio non offre la voce già presa', 'la casella della fonte non offre la voce già presa'];
const SENZA_COMANDO = 'fonte senza comando di rimozione';
/** Preceduto dal comando, retaggio o background: conta destinazioni, non copie */
const MAI_PROVATE = ', destinazione che il turno non raggiunge';

/** I verdi vuoti di un PG: copie sparite dal conto, motivi nuovi, nessuna prova dove una fonte arriva col proprio passo */
function vuote({ livelli, passi }: Costruito, { errori, provati, nonProvati }: ReturnType<typeof copieAMano>): string[] {
    const concesse = livelli[19].feats.filter(concessa);
    const saltate = Object.entries(nonProvati).filter(([k]) => k !== SENZA_COMANDO && !k.endsWith(MAI_PROVATE));
    const contate = [...Object.values(provati), ...saltate.map(([, n]) => n)].reduce((a, b) => a + b, 0);
    const libere = concesse.filter(f => ['talento', 'livello'].includes(passoDellaFonte(passi, livelli[19], f)?.azione.a ?? ''));
    return [
        ...concesse.length ? [] : ['nessuna voce concessa'],
        ...errori.length || contate === concesse.length * 20 ? [] : ['copie fuori dal conto'],
        ...saltate.filter(([k]) => !MOTIVI.includes(k.slice(k.indexOf(', ') + 2))).map(([k]) => 'motivo nuovo ' + k),
        ...libere.length && !Object.values(provati).some(n => n) ? ['nessuna copia provata'] : [],
    ];
}

it('prende a mano ogni voce concessa di ogni PG, a ogni livello, e toglie la copia e la fonte', { timeout: 7200000 }, () => {
    expect(Number.isInteger(parti) && Number.isInteger(parte) && parte >= 0 && parte < parti).toBe(true);
    const gruppo = tutti.filter((_, i) => i % parti === parte);
    expect(gruppo.length).toBeGreaterThan(0);
    const atteso = caricaAtteso();
    const finito = progresso('copie', gruppo.length);
    const { registra, viste } = registroVoci('copie');
    const totali: Record<string, number> = {};
    for (const { classe, inv, pg } of gruppo) {
        pulisci();
        const inizio = performance.now();
        const c = costruisci(pg, inv, atteso, classe);
        const meta = performance.now();
        const esito = copieAMano(c);
        const { provati, nonProvati, dettagli } = esito;
        console.warn('K4', pg.id, pg.sottoclasse, JSON.stringify(provati), 'non provati', JSON.stringify(nonProvati),
            Math.round(meta - inizio) + '+' + Math.round(performance.now() - meta) + ' ms', ...dettagli.map(d => '\n    ' + d));
        for (const [k, n] of Object.entries(provati)) totali[k] = (totali[k] ?? 0) + n;
        const errori = [...esito.errori, ...vuote(c, esito)];
        registra(pg.id, classe, errori);
        const nuovi = confrontaEccezioni(registro, 'copie', classe, errori).nonDichiarati;
        expect.soft(nuovi, pg.id).toEqual([]);
        finito(pg.id, nuovi.length);
    }
    // Diviso in parti, le voci superate le dice finale.mjs sull'unione degli elenchi
    if (parti === 1) {
        for (const k of MOMENTI) expect.soft(totali[k], k).toBeGreaterThan(0);
        for (const classe of ['rogue', 'bard'] as const) {
            expect.soft(confrontaEccezioni(registro, 'copie', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
        }
    }
});

// ---------- Il caso più piccolo: una fonte sola, su una scheda senza altri talenti ----------

type Posto = Parameters<typeof talento>[0];
const SPECIALIZZAZIONE: Record<Classe, string> = { rogue: 'racket_thief', bard: 'muse_maestro' };
function minimo(aiuti: { scheda: typeof scheda; talento: typeof talento }, classe: Classe, posto: Posto, id: string, voce: string,
    prima = aiuti.scheda(classe, SPECIALIZZAZIONE[classe])): Costruito {
    const dopo = aiuti.talento(posto, id).metti(prima)!;
    const presa = dopo.feats.find(f => slug(f.featId) === id)!;
    // Le sole voci concesse che si provano: `voce`. Quelle della sottoclasse hanno la loro prova nei PG del giro
    const finale = { ...dopo, feats: dopo.feats.filter(f => !f.grantedBy || slug(f.featId) === voce) };
    expect(finale.feats.filter(f => f.grantedBy).map(f => slug(f.featId))).toEqual([voce]);
    const nome = getFeatById(id)!.name;
    return { livelli: Array.from({ length: 20 }, () => finale), caselle: 0, errori: [], mancanti: [],
        passi: [{ azione: { a: 'talento', posto: presa.slotType, nome, livello: posto.livello } as Azione, prima, dopo }] };
}
const scudo = (aiuti: Parameters<typeof minimo>[0], classe: Classe = 'rogue') => minimo(aiuti, classe, { tipo: 'ancestry', livello: 9 }, 'viking-shieldbearer', 'shield-block');
/** Una copia per momento: prima della fonte del 9°, insieme, dopo, al 20° */
const UNA_PER_MOMENTO = [3, 9, 14, 20];

const NON_TORNA = ['prima talento tolta la copia concessione non scritta', 'soglia talento tolta la copia concessione non scritta'];

const una = (azione: unknown, prima: Character, dopo: Character, finale = dopo): Costruito =>
    ({ livelli: Array.from({ length: 20 }, () => finale), caselle: 0, errori: [], mancanti: [], passi: [{ azione: azione as Azione, prima, dopo }] });

/** Le fonti che la scheda rigenera a ogni ricalcolo, una per funzione che ridà la voce: talento, racket, musa, background */
function rigenerate(aiuti: typeof scenari, scegli: typeof chooseEldritchArchetype): Record<'talento' | 'racket' | 'musa' | 'background', { c: Costruito; copie: number[]; dichiarati: string[] }> {
    const etichetta = 'talento predictive-purchase-rogue tolta la copia voce.grantedBy,voce.slotType';
    const ladro = aiuti.scheda('rogue', 'racket_eldritch_trickster', ['cha']);
    const nudo = aiuti.origine('bard');
    return {
        talento: { c: minimo(aiuti, 'rogue', { tipo: 'class', livello: 12 }, 'predictive-purchase-rogue', 'prescient-planner'), copie: [3, 12, 14],
            dichiarati: ['prima ' + etichetta, 'soglia ' + etichetta] },
        racket: { c: una({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte: 'Eldritch Trickster', flag: 'eldritchTrickster', valore: 'psychic', variante: 0 } },
            ladro, salva(scegli(ladro, 'psychic')!)), copie: [2, 10], dichiarati: [] },
        musa: { c: una({ a: 'specializzazione', livello: 1, nome: 'Zoophonia' }, nudo, aiuti.conSottoclasse('muse_zoophonia')(nudo)!), copie: [8, 20],
            dichiarati: PER_MUSA },
        background: { c: accademico(aiuti), copie: [1, 5, 20], dichiarati: [] },
    };
}
/** Un Bardo col background che dà Arcane Sense: la voce propria del background non ha `grantedBy` */
function accademico({ scheda: nuova }: Pick<typeof scenari, 'scheda'>): Costruito {
    const { id, name } = backgrounds.find(b => b.name === 'Academic Scion')!;
    const prima = nuova('bard', 'muse_maestro');
    const dopo = salva(applyBackgroundSelection(prima, id, undefined, undefined)!);
    const finale = { ...dopo, feats: dopo.feats.filter(f => !f.grantedBy) };
    expect(finale.feats.map(f => [slug(f.featId), f.source, f.level])).toEqual([['arcane-sense', 'bonus', 1]]);
    return una({ a: 'background', livello: 1, nome: name }, prima, dopo, finale);
}
const PER_MUSA = ['dopo sottoclasse copia futura talento preso per la musa', 'venti sottoclasse copia futura talento preso per la musa'];

it('tolta la copia a mano presa prima della fonte o insieme, la voce che il talento concede ancora non torna', { timeout: 600000 }, () => {
    for (const classe of ['rogue', 'bard'] as const) {
        const { errori, provati } = copieAMano(scudo({ scheda, talento }, classe), UNA_PER_MOMENTO);
        expect(provati, classe).toEqual({ prima: 1, soglia: 1, dopo: 1, venti: 1 });
        expect(errori, classe).toEqual(NON_TORNA);
    }
});

it('tolta la copia a mano di Prescient Planner, quella di Predictive Purchase torna con un’altra etichetta', { timeout: 600000 }, () => {
    const { c, copie, dichiarati } = rigenerate(scenari, chooseEldritchArchetype).talento;
    const { errori, provati } = copieAMano(c, copie);
    expect(provati).toEqual({ prima: 1, soglia: 1, dopo: 1, venti: 0 });
    expect(errori).toEqual(dichiarati);
});

it('il talento della musa in una scheda senza musa dà il posto della musa, anche prima del suo livello', { timeout: 600000 }, () => {
    const { c, copie } = rigenerate(scenari, chooseEldritchArchetype).musa;
    // Il selettore non lo offre a chi non ha la musa: la copia è quella di una scheda importata
    const { errori, provati, nonProvati } = copieAMano(c, copie);
    expect(nonProvati).toEqual({});
    expect(provati).toEqual({ prima: 0, soglia: 0, dopo: 1, venti: 1 });
    expect(errori).toEqual(PER_MUSA);
});

it('di un talento ripetibile la copia nel posto Custom si distingue da quella che il PG ha già allo stesso livello', { timeout: 600000 }, () => {
    const conAssurance = talento({ tipo: 'skill', livello: 2 }, 'assurance').metti(scheda('rogue', 'racket_thief'))!;
    const c = minimo({ scheda, talento }, 'rogue', { tipo: 'ancestry', livello: 17 }, 'quah-bond', 'assurance', conAssurance);
    const { errori, provati } = copieAMano(c, [2, 17, 19]);
    expect(provati).toEqual({ prima: 1, soglia: 1, dopo: 1, venti: 0 });
    expect(errori).toEqual([]);
});

it('una casella che non offre più la voce si conta come copia non provata, col suo motivo', { timeout: 600000 }, () => {
    const posto = { tipo: 'ancestry', livello: 5 } as const;
    const prima = talento(posto, 'general-training').metti(scheda('bard', 'muse_maestro'))!;
    const dopo = talento(posto, 'general-training', 'toughness').metti(scheda('bard', 'muse_maestro'))!;
    const finale = { ...dopo, feats: dopo.feats.filter(f => !f.grantedBy || slug(f.featId) === 'toughness') };
    const c = { livelli: Array.from({ length: 20 }, () => finale), caselle: 0, errori: [], mancanti: [],
        passi: [{ azione: { a: 'scelta', livello: 5, copia: 0, riservati: [], scelta: { fonte: 'General Training', flag: 'feat', valore: 'toughness', variante: 0 } } as Azione, prima, dopo }] };
    const esito = copieAMano(c);
    expect(esito.errori).toEqual([]);
    expect(Object.values(esito.provati).every(n => n === 0)).toBe(true);
    expect(Object.keys(esito.nonProvati).map(k => k.slice(k.indexOf(', ') + 2))).toContain(MOTIVI[3]);
    expect(vuote(c, esito)).toEqual([]);
    // Un conto che non torna e un motivo mai visto non passano in silenzio
    expect(vuote(c, { ...esito, nonProvati: {} })).toEqual(['copie fuori dal conto']);
    expect(vuote(c, { ...esito, nonProvati: { 'dopo, altro': 20 } })).toEqual(['motivo nuovo dopo, altro']);
});

it('la voce propria del background si prova come le altre, e le destinazioni che il turno non raggiunge si contano', { timeout: 600000 }, () => {
    const c = accademico(scenari);
    const { errori, provati, nonProvati } = copieAMano(c, [1, 5, 20]);
    expect(errori).toEqual([]);
    expect(provati).toEqual({ prima: 0, soglia: 1, dopo: 1, venti: 1 });
    // Tre copie per 20 livelli: 60 background provati, gli altri si dichiarano
    expect(nonProvati).toEqual({ ['background' + MAI_PROVATE]: backgrounds.length - 1 - 60 });
});

/** Un Bardo che da Multifarious Muse, al 2°, prende il talento di un'altra musa: ogni musa ne ha uno solo, e senza quello la casella è vuota */
function altraMusa(aiuti: typeof scenari, musa: string, voce: string): Costruito {
    const rispondi = (c: Character, casella: string, valore: string) => {
        const box = getFeatPlanChoices(c, enLabels).find(b => b.id.endsWith('-' + casella))!;
        return salva(box.select(c, box.options.find(o => slug(o.value) === valore)!.value));
    };
    const prima = rispondi(aiuti.talento({ tipo: 'class', livello: 2 }, 'multifarious-muse').metti(aiuti.scheda('bard', 'muse_enigma'))!, 'muse', musa);
    const dopo = rispondi(prima, 'feat', voce);
    const finale = { ...dopo, feats: dopo.feats.filter(f => !f.grantedBy || slug(f.featId) === voce) };
    return una({ a: 'scelta', livello: 2, copia: 0, riservati: [], scelta: { fonte: 'Multifarious Muse', flag: 'feat', valore: voce, variante: 0 } }, prima, dopo, finale);
}
/** Un talento senza risposte né magia, e uno che dà un incantesimo di focalizzazione */
const MUSE = [['zoophonia', 'zoophonic-communication'], ['maestro', 'lingering-composition']] as const;

it('la casella della musa offre la voce anche a chi ne ha una copia più in alto', { timeout: 600000 }, () => {
    for (const [musa, voce] of MUSE) {
        const { errori, provati, nonProvati } = copieAMano(altraMusa(scenari, musa, voce), [1, 2, 5, 20]);
        expect(errori, voce).toEqual([]);
        expect(provati, voce).toEqual({ prima: 0, soglia: 0, dopo: 1, venti: 1 });
        expect(nonProvati, voce).toEqual({ ['prima, ' + MOTIVI[3]]: 1, ['soglia, ' + MOTIVI[3]]: 1 });
    }
});

// ---------- Prove positive: difetti inventati, almeno uno per chiave ----------

type Difetto = 'attive due volte' | 'effetto doppio' | 'residuo' | 'fonte con copia' | 'fonte a metà' | 'livello della fonte' | 'copia coperta' | 'copia insieme' | 'fonte coperta'
    | 'residuo dalla riga al 20°' | 'scritta e persa' | 'copia futura attiva' | 'copia più alta copre' | 'casella chiusa';
let attivo: Difetto | undefined;
let banco: { prova: () => string[]; muse: () => string[][]; rigenera: () => Record<string, { trovati: string[]; dichiarati: string[] }> } | undefined;

async function difettosi() {
    if (banco) return banco;
    vi.resetModules();
    const voce = (f: CharacterFeat) => f.featId === 'shield-block' || slug(f.featId) === 'shield-block';
    vi.doMock('../../utils/redundantFeatCopies', async originale => {
        const m = await originale<typeof import('../../utils/redundantFeatCopies')>();
        return { ...m, redundantFeatCopies: (...a: Parameters<typeof m.redundantFeatCopies>) => attivo === 'attive due volte' ? new Set() : m.redundantFeatCopies(...a) };
    });
    vi.doMock('../../utils/characterRecalculator', async originale => {
        const m = await originale<typeof import('../../utils/characterRecalculator')>();
        // Ogni copia attiva oltre la prima dà ancora il suo effetto: qui un punto ferita
        return { ...m, recalculateCharacter: (...a: Parameters<typeof m.recalculateCharacter>) => {
            const r = m.recalculateCharacter(...a);
            // La copia conta già prima del suo livello
            if (attivo === 'copia futura attiva' && r.feats.some(f => voce(f) && f.level > r.level && !f.grantedBy)) return { ...r, hitPoints: { ...r.hitPoints, max: r.hitPoints.max + 1 } };
            const doppie = r.feats.filter(f => voce(f) && f.level <= r.level).length - 1;
            return attivo !== 'effetto doppio' || doppie < 1 ? r : { ...r, hitPoints: { ...r.hitPoints, max: r.hitPoints.max + doppie } };
        } };
    });
    // Chi ridà una voce si ferma se ne vede un'altra copia, a qualunque livello
    vi.doMock('../../utils/ensureGrantedFeat', async originale => {
        const m = await originale<typeof import('../../utils/ensureGrantedFeat')>();
        return { ...m, ensureGrantedFeats: ((feats, da, volute, chi) => m.ensureGrantedFeats(feats, da, attivo !== 'copia più alta copre' ? volute
            : volute.filter(v => !feats.some(f => f.grantedBy !== da && slug(f.featId) === v.slug)), chi)) satisfies typeof ensureGrantedFeats };
    });
    vi.doMock('../../utils/specializationGrantedFeats', async originale => {
        const m = await originale<typeof import('../../utils/specializationGrantedFeats')>();
        return { ...m, ensureSpecializationGrantedFeats: (c: Character) => {
            const r = m.ensureSpecializationGrantedFeats(c);
            const coperta = r.feats.some(f => !c.feats.includes(f) && c.feats.some(x => slug(x.featId) === slug(f.featId)));
            return attivo === 'copia più alta copre' && coperta ? c : r;
        } };
    });
    vi.doMock('../../utils/backgroundItemFeats', async originale => {
        const m = await originale<typeof import('../../utils/backgroundItemFeats')>();
        return { ...m, ensureBackgroundItemFeats: (c: Character) => {
            const r = m.ensureBackgroundItemFeats(c);
            const coperta = r.feats.some(f => !c.feats.includes(f) && c.feats.some(x => slug(x.featId) === slug(f.featId)));
            return attivo === 'copia più alta copre' && coperta ? c : r;
        } };
    });
    // La casella non guarda il livello della copia: toglie dalle opzioni ogni talento che la scheda ha già
    vi.doMock('../../utils/featPlanChoices', async originale => {
        const m = await originale<typeof import('../../utils/featPlanChoices')>();
        return { ...m, getFeatPlanChoices: (...a: Parameters<typeof m.getFeatPlanChoices>) => {
            const caselle = m.getFeatPlanChoices(...a);
            return attivo !== 'casella chiusa' ? caselle : caselle.map(b => !b.grantsFeat ? b
                : { ...b, options: b.options.filter(o => o.value === b.value || !a[0].feats.some(f => slug(f.featId) === slug(o.value))) });
        } };
    });
    vi.doMock('../../utils/featActions', async originale => {
        const m = await originale<typeof import('../../utils/featActions')>();
        return { ...m,
            removeFeat: (...a: Parameters<typeof m.removeFeat>) => {
                const r = m.removeFeat(...a);
                if (!r) return r;
                const copia = slug(a[2]) === 'shield-block';
                // Un comando solo, a un livello solo, con una copia sola: quello che un campione salta
                const questa = attivo === 'residuo dalla riga al 20°' && a[1].entryIndex !== null && a[0].level === 20 && a[0].feats[a[1].entryIndex].level === 9;
                // La concessione era scritta, e se ne va con la copia: stesso sintomo di quella mai scritta, un'altra causa
                if (attivo === 'scritta e persa' && copia) return { ...r, feats: r.feats.filter(f => !voce(f)) };
                if ((attivo === 'residuo' || questa) && copia) return { ...r, manualSkillTraining: [...r.manualSkillTraining ?? [], 'Performance'] };
                if (attivo === 'fonte con copia' && !copia) return { ...r, feats: r.feats.filter(f => !voce(f)) };
                // Se ne va il talento e resta un suo bonus, ma solo per chi ha anche la copia
                if (attivo === 'fonte a metà' && !copia && r.feats.some(voce)) return { ...r, buffs: [...r.buffs,
                    { id: 'resto', name: 'Resto', bonus: 1, type: 'status' as const, selector: 'perception', source: 'Viking Shieldbearer' }] };
                return r;
            },
            pickFeat: (...a: Parameters<typeof m.pickFeat>) => {
                const r = m.pickFeat(...a);
                const { selectionLevel: livello } = a[1];
                const copia = a[0].feats.find(voce);
                if (!r || !copia) return r;
                const via = (f: CharacterFeat) => voce(f) && !f.grantedBy;
                if (attivo === 'scritta e persa' && !r.feats.some(f => voce(f) && f.grantedBy)) return { ...r, feats: [...r.feats,
                    { featId: 'shield-block', level: livello!, source: 'bonus' as const, slotType: 'ancestry' as const, grantedBy: 'viking-shieldbearer' }] };
                if (attivo === 'copia coperta' && copia.level < livello!) return { ...r, feats: r.feats.filter(f => !via(f)) };
                if (attivo === 'livello della fonte') return { ...r, feats: r.feats.map(f => via(f) ? { ...f, level: livello! } : f) };
                if (attivo === 'copia insieme' && copia.level === livello) return { ...r, feats: r.feats.filter(f => !via(f)) };
                if (attivo === 'fonte coperta' && copia.level > livello!) return { ...r, feats: r.feats.filter(f => !voce(f) || via(f)) };
                return r;
            } };
    });
    const { copieAMano: contratto } = await import('./copie');
    const aiuti = await import('./scenari');
    const c = scudo(aiuti);
    const fonti = rigenerate(aiuti, (await import('../../utils/rogueChoices')).chooseEldritchArchetype);
    const muse = MUSE.map(([musa, voce]) => altraMusa(aiuti, musa, voce));
    return banco = {
        muse: () => muse.map(una => contratto(una, [1, 2, 5, 20]).errori),
        prova: () => {
            const { errori, provati } = contratto(c, UNA_PER_MOMENTO);
            if (!attivo) expect(provati).toEqual({ prima: 1, soglia: 1, dopo: 1, venti: 1 });
            return errori;
        },
        rigenera: () => Object.fromEntries(Object.entries(fonti).map(([k, { c: una, copie, dichiarati }]) => [k, { trovati: contratto(una, copie).errori, dichiarati }])),
    };
}

it('dopo e venti: una voce che non torna più per una copia presa più in alto fa diventare rosso il contratto, da ogni fonte che rigenera', { timeout: 600000 }, async () => {
    const { rigenera } = await difettosi();
    attivo = undefined;
    for (const [fonte, { trovati, dichiarati }] of Object.entries(rigenera())) expect(trovati, fonte).toEqual(dichiarati);
    attivo = 'copia più alta copre';
    try {
        for (const [fonte, { trovati, dichiarati }] of Object.entries(rigenera())) {
            const nuovi = trovati.filter(e => !dichiarati.includes(e));
            expect.soft(nuovi.join('\n'), fonte).toMatch(/^(dopo|venti) .*(voce che torna da sola mancante|voci attive mancanti)/m);
            for (const e of nuovi) expect.soft(e, fonte).toMatch(/^(dopo|venti) /);
        }
    } finally { attivo = undefined; }
});

it('dopo e venti: la casella che resta vuota per una copia presa più in alto fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    const { muse } = await difettosi();
    attivo = undefined;
    expect(muse()).toEqual(MUSE.map(() => []));
    attivo = 'casella chiusa';
    try { expect(muse()).toEqual(MUSE.map(() => ['dopo talento casella della fonte svuotata dalla copia più in alto', 'venti talento casella della fonte svuotata dalla copia più in alto'])); }
    finally { attivo = undefined; }
});

/** Senza difetto restano i soli rilievi dichiarati; col difetto se ne aggiungono, nei soli momenti indicati */
async function positiva(difetto: Difetto, momenti: string[]) {
    const { prova } = await difettosi();
    attivo = undefined;
    expect(prova()).toEqual(NON_TORNA);
    attivo = difetto;
    try {
        const nuovi = prova().filter(e => !NON_TORNA.includes(e));
        expect([...new Set(nuovi.map(e => e.split(' ')[0]))].sort()).toEqual([...momenti].sort());
        return nuovi.join('\n');
    } finally { attivo = undefined; }
}

// Prima della fonte e insieme la voce resta una sola: applyGrantedFeats non scrive la concessione. Due voci ci sono solo dopo
it('dopo e venti: la voce contata due volte fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('attive due volte', ['dopo', 'venti'])).toContain('voci attive in più');
});

it('dopo e venti: l’effetto dato da entrambe le copie fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('effetto doppio', ['dopo', 'venti'])).toContain('effetti derivati.');
});

it('un residuo lasciato dalla copia tolta fa diventare rosso il contratto in ogni momento', { timeout: 600000 }, async () => {
    expect(await positiva('residuo', MOMENTI)).toContain('tolta la copia');
});

it('soglia: il residuo di un comando solo, a un livello solo, fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('residuo dalla riga al 20°', ['soglia'])).toContain('tolta la copia');
});

it('la concessione scritta che se ne va con la copia non passa per quella mai scritta', { timeout: 600000 }, async () => {
    const errori = await positiva('scritta e persa', MOMENTI);
    for (const m of MOMENTI) expect.soft(errori).toContain(m + ' talento tolta la copia voce persa');
});

it('la copia che conta prima del suo livello fa diventare rosso il contratto in ogni momento', { timeout: 600000 }, async () => {
    expect(await positiva('copia futura attiva', MOMENTI)).toContain('copia futura derivati.');
});

it('la copia che se ne va con la fonte fa diventare rosso il contratto in ogni momento', { timeout: 600000 }, async () => {
    expect(await positiva('fonte con copia', MOMENTI)).toContain('tolta la fonte voce persa');
});

it('un bonus della fonte che resta solo a chi ha la copia fa diventare rosso il contratto in ogni momento', { timeout: 600000 }, async () => {
    expect(await positiva('fonte a metà', MOMENTI)).toMatch(/tolta la fonte .*buffs/);
});

it('la copia che prende il livello della fonte fa diventare rosso il contratto ovunque i due livelli siano diversi', { timeout: 600000 }, async () => {
    expect(await positiva('livello della fonte', ['prima', 'dopo', 'venti'])).toContain('copie a mano 0');
});

it('prima: la copia che la fonte cancella arrivando fa diventare rosso il solo momento di prima', { timeout: 600000 }, async () => {
    expect(await positiva('copia coperta', ['prima'])).toContain('copie a mano');
});

it('soglia: la copia persa solo quando ha il livello della fonte fa diventare rosso il solo momento della soglia', { timeout: 600000 }, async () => {
    expect(await positiva('copia insieme', ['soglia'])).toContain('copie a mano');
});

it('dopo e venti: la concessione che aspetta il livello della copia fa diventare rossi i soli momenti dopo la fonte', { timeout: 600000 }, async () => {
    expect(await positiva('fonte coperta', ['dopo', 'venti'])).toContain('voci attive mancanti');
});

it('la scheda di prova concede la voce col proprio passo, e senza passo il contratto lo dice', { timeout: 300000 }, () => {
    const c = scudo({ scheda, talento });
    expect(copieAMano({ ...c, passi: [] }, [3]).errori).toEqual(['fonte assente nel copione']);
    const pg: Character = c.livelli[19];
    expect(copieAMano({ ...c, livelli: c.livelli.map(() => ({ ...pg, feats: [] })) }, [3]).provati).toEqual({ prima: 0, soglia: 0, dopo: 0, venti: 0 });
    expect(vuote({ ...c, livelli: c.livelli.map(() => ({ ...pg, feats: [] })) }, { errori: [], provati: {}, nonProvati: {}, dettagli: [] })).toEqual(['nessuna voce concessa']);
});
