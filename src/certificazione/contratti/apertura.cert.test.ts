// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById, getHeritagesForAncestry } from '../../data';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { pickFeat, pickHeritageFeat, selectHeritage } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { chooseEldritchArchetype } from '../../utils/rogueChoices';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni } from '../atteso.schema';
import type { Azione } from '../banco/azioni';
import { inventario } from '../banco/inventario';
import { pianoCompleto } from '../banco/vari';
import { progresso, registroVoci } from '../progresso';
import { apri, slug } from '../strati/proprieta';
import { costruisci, enLabels, type Costruito } from '../strati/scelte';
import { apertura } from './apertura';
import * as scenari from './scenari';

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
const COMANDI = ['prepareStoredCharacter', 'featActions', 'featSelection', 'classArchetypeDedication', 'archetypeDomainFeats', 'grantOwnership', 'rogueGrantedFeats'].map(m => '../../utils/' + m);
afterAll(async () => {
    await dom.teardown(globalThis);
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
    const inv = inventario(classe === 'rogue' ? 'Rogue' : 'Bard');
    return pianoCompleto(inv).personaggi.map(pg => ({ classe, inv, pg }));
});
const registro = caricaEccezioni().filter(e => e.controllo === 'apertura');
/** Le copie a mano che la UI non permette, con e senza riapertura: il conto intero è di K4 (copie.cert.test.ts) */
const VIETATE = /^copia a mano, (talento non offerto a quel livello|talento già preso: il selettore blocca la copia)$|^fonte dopo la copia a mano, (il selettore del retaggio|la casella della fonte) non offre la voce già presa$/;

it('riapre ogni PG attorno a ogni gesto, e da un salvataggio senza le voci che si rigenerano', { timeout: 7200000 }, () => {
    expect(Number.isInteger(parti) && Number.isInteger(parte) && parte >= 0 && parte < parti).toBe(true);
    const gruppo = tutti.filter((_, i) => i % parti === parte);
    expect(gruppo.length).toBeGreaterThan(0);
    const atteso = caricaAtteso();
    const finito = progresso('apertura', gruppo.length);
    const { registra, viste } = registroVoci('apertura');
    for (const { classe, inv, pg } of gruppo) {
        pulisci();
        const inizio = performance.now();
        const c = costruisci(pg, inv, atteso, classe);
        const meta = performance.now();
        const { errori, provati, nonProvati, dettagli } = apertura(c);
        console.warn('K3', pg.id, pg.sottoclasse, JSON.stringify(provati), 'non provati', JSON.stringify(nonProvati),
            Math.round(meta - inizio) + '+' + Math.round(performance.now() - meta) + ' ms', ...dettagli.map(d => '\n    ' + d));
        // Ogni passo del copione, i 19 livelli in giù e in su e i 38 salti si provano sempre; una voce rigenerabile ce l'ha solo chi la possiede
        const vuote = [
            ...provati.passi > c.passi.length + 38 + 38 ? [] : ['nessuna prova passi'],
            ...c.livelli[19].feats.some(f => f.grantedBy && f.slotType === 'class' && f.source === 'class') && !provati.minimo ? ['nessuna prova minimo'] : [],
            // Un gesto rifiutato, una voce che non si riprende o una fonte senza comando non sono fra le cose che la UI vieta: fanno rumore
            ...Object.keys(nonProvati).filter(k => !VIETATE.test(k)).map(k => 'motivo nuovo ' + k),
        ];
        registra(pg.id, classe, [...errori, ...vuote]);
        const nuovi = confrontaEccezioni(registro, 'apertura', classe, [...errori, ...vuote]).nonDichiarati;
        expect.soft(nuovi, pg.id).toEqual([]);
        finito(pg.id, nuovi.length);
    }
    // Diviso in parti, le voci superate le dice finale.mjs sull'unione degli elenchi
    if (parti === 1) for (const classe of ['rogue', 'bard'] as const) {
        expect.soft(confrontaEccezioni(registro, 'apertura', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
    }
});

// ---------- Il caso più piccolo ----------

/**
 * Un Vendicatore di 20° con la Dedizione che la scheda rigenera (2°) e Shield Block concesso da un talento (9°): una voce di ogni genere,
 * coi passi che le portano. Le schede degli scenari non sono mai passate dalla pagina, che le apre appena create: qui si aprono una volta.
 */
function minimo({ origine, conSottoclasse, scheda, talento }: typeof scenari, aggiorna: typeof salva, pagina: typeof apri): Costruito {
    const primo = pagina(conSottoclasse('racket_avenger')(origine('rogue'))!);
    const prima = pagina(scheda('rogue', 'racket_avenger'));
    const dopo = talento({ tipo: 'ancestry', livello: 9 }, 'viking-shieldbearer').metti(prima)!;
    expect(dopo.feats.filter(f => f.grantedBy).map(f => slug(f.featId)).sort()).toEqual(['avenger-dedication', 'shield-block']);
    return { livelli: Array.from({ length: 20 }, () => dopo), caselle: 0, errori: [], mancanti: [], passi: [
        { azione: { a: 'livello', livello: 2 } as Azione, prima: primo, dopo: aggiorna({ ...primo, level: 2 }) },
        { azione: { a: 'talento', livello: 9, posto: 'ancestry', nome: getFeatById('viking-shieldbearer')!.name } as Azione, prima, dopo },
    ] };
}
const COPIE = [4, 14];
const NON_SI_RIGENERA = ['minimo tipo talento senza rigenerazione voce persa'];

it('la voce concessa da un talento vive solo nel salvataggio: la riapertura non la ridà', { timeout: 600000 }, () => {
    const c = minimo(scenari, salva, apri);
    const { errori, provati } = apertura(c, COPIE);
    expect(provati.passi).toBeGreaterThan(76);
    // La Dedizione del Vendicatore a ogni livello: al 1° non c'è ancora, e si prova risalendo al 2°
    expect(provati.minimo).toBe(20);
    expect(errori).toEqual(NON_SI_RIGENERA);
    // La stessa causa sul Bardo
    const prima = apri(scenari.scheda('bard', 'muse_maestro'));
    const dopo = scenari.talento({ tipo: 'ancestry', livello: 9 }, 'viking-shieldbearer').metti(prima)!;
    const scudo = { ...dopo, feats: dopo.feats.filter(f => !f.grantedBy || slug(f.featId) === 'shield-block') };
    expect(apertura({ livelli: Array.from({ length: 20 }, () => scudo), passi: [{ azione: c.passi[1].azione, prima, dopo }], caselle: 0, errori: [], mancanti: [] }, []).errori)
        .toEqual(NON_SI_RIGENERA);
});

it('il talento scelto dal retaggio vive solo nel salvataggio: la riapertura non lo ridà', { timeout: 600000 }, () => {
    for (const classe of ['rogue', 'bard'] as const) {
        const nudo = apri(scenari.origine(classe));
        const versatile = getHeritagesForAncestry(nudo.ancestryId).find(h => h.name === 'Versatile Human')!;
        const prima = salva(selectHeritage(nudo, versatile.id)!);
        const feat = getFeatById('fast-recovery')!;
        const dopo = salva({ ...salva(pickHeritageFeat(prima, feat.id, { feat, grantedItems: parseGrantedItems(feat) })!), level: 20 });
        const c = { livelli: Array.from({ length: 20 }, () => dopo), caselle: 0, errori: [], mancanti: [],
            passi: [{ azione: { a: 'talento retaggio', livello: 1, nome: feat.name } as Azione, prima, dopo: salva({ ...dopo, level: 1 }) }] };
        expect(apertura(c, []).errori, classe).toEqual(['minimo tipo scelta del retaggio senza rigenerazione voce persa']);
    }
});

/** Un Ladro col solo talento di classe indicato, preso senza guardare i prerequisiti, e le voci che concede */
function ladroCon({ scheda }: typeof scenari, { salva: aggiorna, apri: pagina, pickFeat: prendi }: { salva: typeof salva; apri: typeof apri; pickFeat: typeof pickFeat },
    livello: number, id: string, voci: string[]): Costruito {
    const feat = getFeatById(id)!;
    const prima = pagina(scheda('rogue', 'racket_thief'));
    const dopo = aggiorna(prendi(prima, { selectionType: 'classFeat', selectionLevel: livello, selectionSlotIndex: 0, entryIndex: null },
        { feat, source: 'class', grantedItems: parseGrantedItems(feat) })!);
    expect(dopo.feats.filter(f => f.grantedBy).map(f => slug(f.featId)).sort()).toEqual(voci);
    return { livelli: Array.from({ length: 20 }, () => dopo), caselle: 0, errori: [], mancanti: [],
        passi: [{ azione: { a: 'talento', livello, posto: 'class', nome: feat.name } as Azione, prima, dopo }] };
}
const PRESCIENT = 'minimo talento predictive-purchase-rogue voce.grantedBy,voce.slotType';

it('Prescient Planner e Prescient Consumable, tolti dal salvataggio, tornano da Predictive Purchase con un’altra etichetta', { timeout: 600000 }, () => {
    const c = ladroCon(scenari, { salva, apri, pickFeat }, 12, 'predictive-purchase-rogue', ['prescient-consumable', 'prescient-planner']);
    const { errori, provati } = apertura(c, []);
    expect(provati.minimo).toBeGreaterThan(0);
    expect(errori).toEqual([PRESCIENT]);
});

it('il talento della musa in una scheda senza musa non dà posti prima o dopo la riapertura', { timeout: 600000 }, () => {
    const prima = apri(scenari.origine('bard'));
    const dopo = scenari.conSottoclasse('muse_zoophonia')(prima)!;
    const c = { livelli: Array.from({ length: 20 }, () => dopo), caselle: 0, errori: [], mancanti: [],
        passi: [{ azione: { a: 'specializzazione', livello: 1, nome: 'Zoophonia' } as Azione, prima, dopo }] };
    expect(apertura(c, [8]).errori).toEqual([]);
});

/** Risponde a una casella del piano, trovata dalla fine del suo nome; senza valore prende la prima voce offerta */
function rispondi(c: Character, casella: string, valore?: string): Character {
    const box = getFeatPlanChoices(c, enLabels).find(b => b.id.endsWith('-' + casella))!;
    return salva(box.select(c, valore ?? box.options[0].value));
}

/** Due Assurance: una del giocatore al 2°, l'altra concessa da Quah Bond al 17° */
function dueGemelle(aiuti: typeof scenari, pagina: typeof apri): Costruito {
    const prima = aiuti.talento({ tipo: 'skill', livello: 2 }, 'assurance').metti(pagina(aiuti.scheda('rogue', 'racket_thief')))!;
    const dopo = rispondi(aiuti.talento({ tipo: 'ancestry', livello: 17 }, 'quah-bond').metti(prima)!, 'quahSkill', 'religion');
    // L'abilità della seconda la scrive il ricalcolo, e solo dal 17°
    expect(dopo.feats.filter(f => slug(f.featId) === 'assurance').map(f => [f.level, f.grantedBy ? f.choices?.length : 'sua'])).toEqual([[2, 'sua'], [17, 1]]);
    return { livelli: Array.from({ length: 20 }, () => dopo), passi: [], caselle: 0, errori: [], mancanti: [] };
}

it('la voce ripetibile concessa a chi ne ha un’altra torna alla riapertura', { timeout: 600000 }, () => {
    const { errori, provati } = apertura(dueGemelle(scenari, apri), []);
    expect(provati.minimo).toBeGreaterThan(0);
    // Senza il passo della fonte le copie non si provano: qui conta la voce tolta dal salvataggio
    expect(errori.filter(e => e.startsWith('minimo'))).toEqual([]);
});

/** Minor Magic prima di una Dedizione che lancia: la base dell'archetipo ricorda la sua tradizione */
function conMinorMagic(aiuti: typeof scenari, { salva: aggiorna, apri: pagina, pickFeat: prendi }: Parameters<typeof ladroCon>[1]): Costruito {
    const magia = aiuti.talento({ tipo: 'class', livello: 2 }, 'minor-magic').metti(pagina(aiuti.scheda('rogue', 'racket_thief')))!;
    const con = rispondi(rispondi(rispondi(magia, 'tradition', 'primal'), 'cantrip1'), 'cantrip2');
    const druido = getFeatById('druid-dedication')!;
    const dopo = aggiorna(prendi(con, { selectionType: 'classFeat', selectionLevel: 4, selectionSlotIndex: 0, entryIndex: null },
        { feat: druido, source: 'class', grantedItems: parseGrantedItems(druido) })!);
    expect(dopo.spellcasting?.archetypeBaseline?.tradition).toBe('primal');
    return { livelli: Array.from({ length: 20 }, () => dopo), passi: [], caselle: 0, errori: [], mancanti: [] };
}

/** Con Multitalented al 13°, che dà l'Alchemist Dedication, che dà Alchemical Crafting */
function alchimista(c: Character, aiuti: typeof scenari): Character {
    const dopo = aiuti.talento({ tipo: 'ancestry', livello: 13 }, 'multitalented', 'alchemist-dedication').metti(c)!;
    expect(dopo.feats.filter(f => f.level === 13).map(f => [slug(f.featId), f.grantedBy && slug(f.grantedBy)])).toEqual([
        ['multitalented', undefined], ['alchemist-dedication', 'multitalented'], ['alchemical-crafting', 'alchemist-dedication']]);
    return dopo;
}

it('tolta Minor Magic, la base dell’archetipo dimentica la tradizione già prima di riaprire', { timeout: 600000 }, () => {
    expect(apertura(conMinorMagic(scenari, { salva, apri, pickFeat }), []).errori).toEqual([]);
});

it('le risposte che la scheda tiene anche fuori dalla voce tornano nella voce rigenerata', { timeout: 600000 }, () => {
    // La mente cosciente del Truffatore Mistico resta in psychicArchetype: la casella si vede già risposta, ma il giocatore la può ridare
    const ladro = apri(scenari.scheda('rogue', 'racket_eldritch_trickster', ['cha']));
    const con = salva(chooseEldritchArchetype(ladro, 'psychic')!);
    const casella = (c: Character) => getFeatPlanChoices(c, enLabels).find(b => b.id.includes('consciousMind'))!;
    const dopo = salva(casella(con).select(con, casella(con).options[0].value));
    expect(Object.keys(dopo.feats.find(f => slug(f.featId) === 'psychic-dedication')!.choiceMap ?? {}).join()).toContain('consciousMind');
    const { errori, provati } = apertura({ livelli: Array.from({ length: 20 }, () => dopo), passi: [], caselle: 0, errori: [], mancanti: [] }, []);
    expect(provati.minimo).toBe(20);
    expect(errori.filter(e => e.startsWith('minimo'))).toEqual([]);
});

// ---------- Prove positive: difetti inventati, almeno uno per chiave ----------

type Difetto = 'livelli tagliati' | 'scelta persa' | 'voce doppia' | 'concessa persa' | 'togli dopo la riapertura' | 'non rigenera' | 'rigenera due volte'
    | 'rigenera a un altro livello' | 'rigenera con un’altra fonte' | 'talenti non rigenerati' | 'ripetibile non recuperata' | 'base riscritta'
    | 'catena interrotta';
let attivo: Difetto | undefined;
let banco: { prova: () => string[]; catena: () => string[]; talenti: () => Record<string, string[]>; gemelle: () => string[]; base: () => string[] } | undefined;

async function difettosi() {
    if (banco) return banco;
    vi.resetModules();
    vi.doMock('../../utils/prepareStoredCharacter', async originale => {
        const m = await originale<typeof import('../../utils/prepareStoredCharacter')>();
        return { ...m, prepareStoredCharacter: (...a: Parameters<typeof m.prepareStoredCharacter>) => {
            const r = m.prepareStoredCharacter(...a);
            const scudi = r.feats.filter(f => slug(f.featId) === 'shield-block');
            // L'apertura toglie i talenti dei livelli futuri, o una risposta del giocatore, o ripete una concessione
            if (attivo === 'livelli tagliati') return { ...r, feats: r.feats.filter(f => f.level <= r.level) };
            if (attivo === 'base riscritta' && r.spellcasting?.archetypeBaseline) return { ...r, spellcasting: { ...r.spellcasting,
                archetypeBaseline: { ...r.spellcasting.archetypeBaseline, tradition: 'divine' as const } } };
            if (attivo === 'scelta persa') return { ...r, manualSkillTraining: r.manualSkillTraining?.slice(1) };
            if (attivo === 'voce doppia' && scudi.length === 1) return { ...r, feats: [...r.feats, ...scudi.filter(f => f.grantedBy)] };
            // Con una copia a mano la migrazione crede di troppo la voce concessa
            if (attivo === 'concessa persa' && scudi.length > 1) return { ...r, feats: r.feats.filter(f => !scudi.includes(f) || !f.grantedBy) };
            return r;
        } };
    });
    vi.doMock('../../utils/featActions', async originale => {
        const m = await originale<typeof import('../../utils/featActions')>();
        // «Rimuovi» riconosce le voci concesse solo finché la scheda ha gli _id di Foundry: riaperta ha gli slug
        return { ...m, removeFeat: (...a: Parameters<typeof m.removeFeat>) => {
            const r = m.removeFeat(...a);
            const riaperta = a[0].feats.every(f => slug(f.featId) === f.featId);
            return attivo !== 'togli dopo la riapertura' || !r || !riaperta ? r
                : { ...r, feats: [...r.feats, ...a[0].feats.filter(f => slug(f.featId) === 'shield-block' && !r.feats.some(x => slug(x.featId) === 'shield-block'))] };
        } };
    });
    vi.doMock('../../utils/classArchetypeDedication', async originale => {
        const m = await originale<typeof import('../../utils/classArchetypeDedication')>();
        return { ...m, ensureClassArchetypeDedication: (c: Character) => {
            const r = m.ensureClassArchetypeDedication(c);
            const nuove = r.feats.filter(f => !c.feats.includes(f) && slug(f.featId) === 'avenger-dedication');
            if (!nuove.length) return r;
            if (attivo === 'non rigenera') return c;
            if (attivo === 'rigenera due volte') return { ...r, feats: [...r.feats, ...nuove.map(f => ({ ...f }))] };
            const cambia = (dati: object) => ({ ...r, feats: r.feats.map(f => nuove.includes(f) ? { ...f, ...dati } : f) });
            if (attivo === 'rigenera a un altro livello') return cambia({ level: 1 });
            if (attivo === 'rigenera con un’altra fonte') return cambia({ slotType: 'general' });
            return r;
        } };
    });
    vi.doMock('../../utils/featSelection', async originale => {
        const m = await originale<typeof import('../../utils/featSelection')>();
        return { ...m, addMissingRepeatableGrants: (...a: Parameters<typeof m.addMissingRepeatableGrants>) => attivo === 'ripetibile non recuperata' ? a[0] : m.addMissingRepeatableGrants(...a) };
    });
    // Il ricalcolo smette di ridare le voci di un talento
    vi.doMock('../../utils/archetypeDomainFeats', async originale => {
        const m = await originale<typeof import('../../utils/archetypeDomainFeats')>();
        return { ...m, ensureDomainInitiateGrants: (c: Character) => attivo === 'talenti non rigenerati' ? c : m.ensureDomainInitiateGrants(c) };
    });
    // Il ricalcolo smette di dare ciò che concedono i talenti concessi
    vi.doMock('../../utils/grantOwnership', async originale => {
        const m = await originale<typeof import('../../utils/grantOwnership')>();
        return { ...m, completeFeatGrants: (...a: Parameters<typeof m.completeFeatGrants>) => attivo === 'catena interrotta' ? a[0] : m.completeFeatGrants(...a) };
    });
    vi.doMock('../../utils/rogueGrantedFeats', async originale => {
        const m = await originale<typeof import('../../utils/rogueGrantedFeats')>();
        return { ...m, ensureRogueGrantedFeats: (c: Character) => attivo === 'talenti non rigenerati' ? c : m.ensureRogueGrantedFeats(c) };
    });
    const { apertura: contratto } = await import('./apertura');
    const aiuti = await import('./scenari');
    const pagina = { salva: (await import('../../utils/characterUpdate')).prepareCharacterUpdate, apri: (await import('../strati/proprieta')).apri,
        pickFeat: (await import('../../utils/featActions')).pickFeat };
    const c = minimo(aiuti, pagina.salva, pagina.apri);
    const prova = () => contratto(c, COPIE).errori;
    attivo = undefined;
    expect(prova()).toEqual(NON_SI_RIGENERA);
    const fonti = { 'diabolic-usurpation': ladroCon(aiuti, pagina, 8, 'diabolic-usurpation', ['domain-initiate']),
        'predictive-purchase-rogue': ladroCon(aiuti, pagina, 12, 'predictive-purchase-rogue', ['prescient-consumable', 'prescient-planner']) };
    const [due, magia] = [dueGemelle(aiuti, pagina.apri), conMinorMagic(aiuti, pagina)];
    const conCatena = { ...fonti['predictive-purchase-rogue'], livelli: Array.from({ length: 20 }, () => alchimista(fonti['predictive-purchase-rogue'].livelli[19], aiuti)) };
    return banco = { prova, catena: () => contratto({ ...conCatena, passi: [] }, []).errori.filter(e => e.startsWith('minimo')), talenti: () => Object.fromEntries(Object.entries(fonti).map(([k, una]) => [k, contratto(una, []).errori])),
        gemelle: () => contratto(due, []).errori.filter(e => e.startsWith('minimo')), base: () => contratto(magia, []).errori };
}

it('minimo: la voce ripetibile che la riapertura non recupera più non passa per una che vive solo nel salvataggio', { timeout: 600000 }, async () => {
    const { gemelle } = await difettosi();
    attivo = undefined;
    expect(gemelle()).toEqual([]);
    attivo = 'ripetibile non recuperata';
    try { expect(gemelle()).toEqual(['minimo tipo talento con un’altra copia senza rigenerazione voce persa']); }
    finally { attivo = undefined; }
});

it('passi: una base dell’archetipo cambiata per altra via non passa per quella di un innato tolto', { timeout: 600000 }, async () => {
    const { base } = await difettosi();
    attivo = undefined;
    expect(base()).toEqual([]);
    attivo = 'base riscritta';
    try { expect(base().join('\n')).toMatch(/^passi .*spellcasting\.archetypeBaseline$/m); }
    finally { attivo = undefined; }
});

it('minimo: il talento che smette di ridare la sua voce non passa per uno che non l’ha mai ridata', { timeout: 600000 }, async () => {
    const { talenti } = await difettosi();
    attivo = undefined;
    expect(talenti()).toEqual({ 'diabolic-usurpation': [], 'predictive-purchase-rogue': [PRESCIENT] });
    attivo = 'talenti non rigenerati';
    try {
        // Domain Initiate la dà il solo ricalcolo; Prescient Planner anche i dati, e il tipo lo dichiara RIDATE
        for (const [id, errori] of Object.entries(talenti())) {
            expect.soft(errori, id).toContain('minimo tipo talento ' + id + ' senza rigenerazione voce persa');
            expect.soft(errori, id).not.toContain(NON_SI_RIGENERA[0]);
        }
    } finally { attivo = undefined; }
});

it('minimo: la voce data da una voce concessa torna da sola, e se non torna più non passa per una che vive solo nel salvataggio', { timeout: 600000 }, async () => {
    const { catena } = await difettosi();
    attivo = undefined;
    // Tolte insieme, lo scarto dichiarato di Predictive Purchase non prende il nome di Alchemical Crafting, che torna intera
    expect(catena()).toEqual([PRESCIENT, NON_SI_RIGENERA[0]].sort());
    attivo = 'catena interrotta';
    try { expect(catena()).toContain('minimo tipo talento di una voce concessa senza rigenerazione voce persa'); }
    finally { attivo = undefined; }
});

/** I rilievi che il difetto aggiunge a quelli dichiarati, tutti sotto le chiavi indicate */
async function positiva(difetto: Difetto, chiavi: string[]) {
    const { prova } = await difettosi();
    attivo = difetto;
    try {
        const nuovi = prova().filter(e => !NON_SI_RIGENERA.includes(e));
        expect([...new Set(nuovi.map(e => e.split(' ')[0]))].sort()).toEqual([...chiavi].sort());
        return nuovi.join('\n');
    } finally { attivo = undefined; }
}

it('passi: i talenti dei livelli futuri persi riaprendo in basso fanno diventare rosso il contratto', { timeout: 600000 }, async () => {
    const errori = await positiva('livelli tagliati', ['passi']);
    for (const gesto of ['livello scendere', 'livello salire', 'livello salto']) expect(errori).toContain('passi ' + gesto);
});

it('passi: una scelta del giocatore persa riaprendo fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    // Anche il salvataggio minimo passa dalla riapertura
    expect(await positiva('scelta persa', ['minimo', 'passi'])).toContain('manualSkillTraining');
});

it('passi: una voce concessa ripetuta dalla riapertura fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('voce doppia', ['passi'])).toContain('passi talento');
});

it('passi: la concessione persa solo con una copia a mano fa diventare rosse le sole copie', { timeout: 600000 }, async () => {
    const errori = await positiva('concessa persa', ['passi']);
    for (const e of errori.split('\n')) expect(e).toMatch(/^passi (copia|fonte)/);
});

it('passi: un «Rimuovi» che dopo la riapertura lascia la voce concessa fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('togli dopo la riapertura', ['passi'])).toContain('passi togliere');
});

it('minimo: la voce che la scheda non rigenera più fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('non rigenera', ['minimo'])).toContain('minimo tipo archetipo di classe senza rigenerazione voce persa');
});

it('minimo: la voce rigenerata due volte fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('rigenera due volte', ['minimo'])).toContain('voci in più');
});

it('minimo: la voce rigenerata a un altro livello fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('rigenera a un altro livello', ['minimo'])).toContain('minimo tipo archetipo di classe senza rigenerazione voce persa');
});

it('minimo: la voce rigenerata con un’altra fonte fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    expect(await positiva('rigenera con un’altra fonte', ['minimo'])).toContain('slotType');
});
