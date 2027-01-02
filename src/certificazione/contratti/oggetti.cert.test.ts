// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getArmor, getFeatById } from '../../data';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type ClasseAttesa as Classe } from '../atteso.schema';
import { copione } from '../banco/azioni';
import { conOracolo } from '../oracolo/classi';
import { CLASSI_ATTESE } from '../atteso.schema';
import { personaggiDelBanco } from '../banco/classi';
import { Sessione } from '../banco/sessione';
import { modificatori } from '../oracolo/calcola';
import { armaDaiDati, armaturaDaiDati } from '../oracolo/oggetti';
import type { Scelte } from '../oracolo/tipi';
import { perPersonaggio } from '../parte';
import { progresso, registroVoci } from '../progresso';
import { costruisci, type Costruito } from '../strati/scelte';
import { esegui } from '../strati/proprieta';
import { senzaVolatili } from '../strati/volatili';
import { ARMATURE, ARMI, candidati, equipaggia, equipaggiato, forzaRaggiunta, gradoDaRegola, oggettoDi, penalitaCorretta } from './oggetti';
import { scheda } from './scenari';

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
const COMANDI = ['defenseEquip', 'inventorArmor', 'recalcDefenses', 'weaponFamiliarity', 'weaponInventory', 'prepareStoredCharacter', 'printStrikes',
    'recalcMovementSenses']
    .map(m => '../../utils/' + m);
afterAll(async () => {
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
    await dom.teardown(globalThis);
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const tutti = personaggiDelBanco();
const gruppo = tutti.filter((_, i) => i % parti === parte);
const atteso = caricaAtteso();
const registro = caricaEccezioni();
const nonDichiarati = (errori: string[], classe: Classe) => confrontaEccezioni(registro, 'oggetti', classe, errori).nonDichiarati;
/** L'unica categoria senza un oggetto comune e senza rune: le fasce portano tutte una runa. La prova il pugno. */
const SENZA_OGGETTO = { unarmed: 20 };

/** Quante armature di ogni categoria hanno la Forza richiesta raggiunta dal PG nel contratto, contate dal copione senza costruirlo */
function forzaNelPiano(classe: Classe, pg: typeof tutti[number]['pg']): number[] {
    const azioni = copione(atteso.classi[classe].class.name, pg);
    const inizio = azioni.find(a => a.a === 'aumenti iniziali');
    if (inizio?.a !== 'aumenti iniziali') throw new Error('Copione senza aumenti iniziali');
    const { stirpe, background, chiave, liberi } = inizio;
    const livelli = Object.fromEntries(azioni.flatMap(a => a.a === 'aumenti' ? [[a.livello, a.nomi]] : []));
    const scelte = { aumenti: { difetti: inizio.difetti, stirpe, background, classe: chiave, liberi, livelli } } as unknown as Scelte;
    return ARMATURE.map(c => Array.from({ length: 20 }, (_, i) => i + 1)
        .filter(l => forzaRaggiunta(armaturaDaiDati(oggettoDi(pg.id, 'armatura', c, l)!.file), modificatori(scelte, l).str)).length);
}

it('certifica armature e armi equipaggiate a ogni livello, contro il grado mostrato e contro l’oracolo', { timeout: 7200000 }, async () => {
    expect(gruppo.length).toBeGreaterThan(0);
    const finito = progresso('oggetti', gruppo.length);
    const { registra, viste } = registroVoci('oggetti');
    const interrotti = await perPersonaggio(gruppo, x => x.pg.id, ({ classe, inv, pg }) => {
        pulisci();
        const forza = forzaNelPiano(classe, pg);
        const costruito = costruisci(pg, inv, atteso, classe);
        const inizio = performance.now();
        const { errori, provati, conteggi } = equipaggiato(costruito);
        console.warn('K7', pg.id, pg.sottoclasse, JSON.stringify({ errori, provati, conteggi }), Math.round(performance.now() - inizio), 'ms');
        // Ogni categoria a ogni livello, il pugno compreso: un caso saltato in silenzio qui manca. Le armi con una regola del PG sono in più.
        // L'Animale Risvegliato non ha il pugno
        const pugno = (pg.origine ?? pg.assi?.origine)?.stirpe === 'Awakened Animal' ? 20 : 0;
        expect.soft(conteggi['senza oggetto'], pg.id).toEqual({ ...SENZA_OGGETTO, ...pugno && { pugno } });
        expect.soft(provati.armature, pg.id + ' armature').toBe(20 * ARMATURE.length);
        expect.soft(provati.armi, pg.id + ' armi').toBeGreaterThanOrEqual(20 * ARMI.length - pugno);
        expect.soft(conteggi['altri casi'], pg.id).toMatchObject({ scambio: 20 * ARMATURE.length, insieme: 20, presa: 20 });
        expect.soft(ARMATURE.map(c => conteggi['altri casi']['Forza raggiunta ' + c] ?? 0), pg.id + ' Forza raggiunta').toEqual(forza);
        // Ogni caso di ogni misura ha almeno un confronto vero, anche dove un talento maschera l'oracolo.
        const quante = (tipo: keyof typeof conteggi, misura: string) => Object.entries(conteggi[tipo])
            .reduce((n, [k, v]) => n + (k === misura || k.startsWith(misura + ' (') ? v : 0), 0);
        const oracolo = (misura: string) => quante('misure giudicate', misura) + quante('misure mascherate', misura);
        const colpi = provati.armi + 40;
        const casi = { 'armature grado': provati.armature, 'armature CA': provati.armature, 'armature Velocità': provati.armature,
            'armature abilità': oracolo('armature abilità'), 'armi grado': colpi, 'armi attack': colpi, 'armi damage': colpi, 'armi dice': colpi, 'armi faces': colpi, 'armi map': 3 * colpi };
        expect.soft(casi['armature abilità'], pg.id + ' abilità').toBeGreaterThanOrEqual(16 * provati.armature);
        // Senza la tabella della classe mancano il danno, il grado contro l'oracolo e i Colpi con l'arma preferita o del gruppo scelto; con la tabella niente
        const senzaTabella = Object.keys(conteggi['senza tabella di classe']).filter(k => k !== 'armi primaDelMinimo').sort();
        expect.soft(['armature grado', 'armi attack', 'armi damage', 'armi grado'], pg.id).toEqual(expect.arrayContaining(senzaTabella));
        if (classe === 'rogue' || classe === 'bard' || conOracolo(classe))
            expect.soft(conteggi['senza tabella di classe'], pg.id).toEqual({});
        for (const [misura, n] of Object.entries(casi)) {
            expect.soft(oracolo(misura), pg.id + ' ' + misura).toBe(n);
            // Grado e danno: l'atteso indipendente si conta solo dove l'oracolo non dice niente. Le altre misure l'hanno sempre.
            const soloDoveServe = misura.endsWith('grado') || misura.endsWith('damage');
            expect.soft(quante('confronti indipendenti', misura) + quante('senza tabella di classe', misura) + (soloDoveServe ? quante('misure giudicate', misura) + quante('misure ricalcolate', misura) : 0),
                pg.id + ' ' + misura + ', confronti').toBe(n);
        }
        registra(pg.id, classe, errori);
        const nuove = nonDichiarati(errori, classe);
        expect.soft(nuove, pg.id).toEqual([]);
        finito(pg.id, nuove.length);
    });
    expect.soft(interrotti).toEqual([]);
    // Con il giro diviso in parti le voci superate le dice il passo finale, sull'unione.
    if (parti === 1) for (const classe of CLASSI_ATTESE) {
        expect.soft(confrontaEccezioni(registro, 'oggetti', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
    }
});

// Tutto il piano in ogni parte del giro, perché il conteggio di una parte sola può essere zero: chi sono i PG non conta, basta che ci siano.
it('nel piano qualche PG raggiunge la Forza richiesta da un’armatura media e da una pesante', () => {
    // Le classi aggiunte non devono poter compensare un buco nelle prove del pilota.
    const pilota = tutti.filter(({ classe }) => classe === 'rogue' || classe === 'bard');
    const casi = pilota.map(({ classe, pg }) => forzaNelPiano(classe, pg));
    // Le leggere non bastano: chiedono 0 o +1, e le raggiungono quasi tutti
    for (const categoria of ['medium', 'heavy'] as const) {
        const j = ARMATURE.indexOf(categoria);
        console.warn('K7 Forza raggiunta', categoria, pilota.flatMap(({ pg }, i) => casi[i][j] ? [pg.id + ' ' + casi[i][j]] : []).join(', '));
        expect(casi.reduce((n, x) => n + x[j], 0), categoria).toBeGreaterThan(0);
    }
});

it('«equipaggia» eseguita dalla Sessione e da «esegui» è lo stesso comando', () => {
    const { pg } = tutti[0];
    const s = new Sessione();
    for (const azione of copione('Rogue', pg)) {
        s.esegui(azione);
        if (azione.a === 'salva') break;
    }
    for (const [tipo, categoria] of [['armatura', 'medium'], ['arma', 'martial']] as const) {
        const { nome, id } = oggettoDi(pg.id, tipo, categoria, 1)!;
        const prima = s.personaggio;
        const atteso = equipaggia(prima, tipo, nome);
        const azione = { a: 'equipaggia', tipo, nome, livello: 1 } as const;
        const dopo = s.esegui(azione);
        expect(senzaVolatili(dopo)).toEqual(senzaVolatili(atteso));
        expect(senzaVolatili(esegui(prima, { azione, prima, dopo }))).toEqual(senzaVolatili(atteso));
        // Non sono uguali perché non è successo niente
        expect([prima, dopo].map(c => c.equipment.some(e => e.id === id))).toEqual([false, true]);
        expect(dopo.feats).toEqual(prima.feats);
    }
    expect(s.personaggio.equippedArmor).toBe(oggettoDi(pg.id, 'armatura', 'medium', 1)!.id);
});

it('sceglie gli oggetti dai dati, comuni e senza rune, in ordine di nome', () => {
    const nomi = (tipo: 'armatura' | 'arma', c: Parameters<typeof candidati>[1]) => candidati(tipo, c).map(x => x.nome);
    expect(nomi('armatura', 'heavy')).toEqual(['Half Plate', 'Splint Mail']);
    expect(nomi('armatura', 'medium')).toEqual(expect.arrayContaining(['Breastplate', 'Lamellar Breastplate']));
    expect(nomi('arma', 'simple')).toEqual(expect.arrayContaining(['Dagger', 'Staff']));
    expect(nomi('arma', 'unarmed')).toEqual([]);
    for (const c of ARMATURE) expect(nomi('armatura', c).length, c).toBeGreaterThan(1);
    for (const c of ARMI.slice(1)) expect(nomi('arma', c).length, c).toBeGreaterThan(1);
});

it('Lamellar Breastplate: Hindering toglie altri 5 piedi di Velocità', () => {
    const pg = scheda('rogue', 'racket_thief');
    const corazze = ['breastplate', 'lamellar-breastplate'].map(f => armaturaDaiDati(f));
    // Stessa penalità e stessa Forza richiesta: le distingue solo il tratto
    expect(corazze.map(a => [a.penalitaVelocita, a.forza, a.tratti.includes('hindering')])).toEqual([[-5, 3, false], [-5, 3, true]]);
    const [comune, ingombrante] = ['Breastplate', 'Lamellar Breastplate'].map(nome => equipaggia(pg, 'armatura', nome).speed.land);
    expect(ingombrante).toBe(comune - 5);
});

describe('il grado che una regola del PG dà a un’arma', () => {
    const scelte = (altro: Partial<Scelte>) => ({ classe: 'rogue', sottoclasse: 'Thief', livello: 5, talenti: [], ...altro }) as unknown as Scelte;
    const mostrato = (c: string) => ({ unarmed: 2, simple: 2, martial: 2, advanced: 0 })[c]!;
    const grado = (arma: string, altro: Partial<Scelte>) => gradoDaRegola(scelte(altro), armaDaiDati(arma), mostrato);
    it('legge definizione, mani, livello e scelte dai JSON grezzi', () => {
        const mauler = [{ slug: 'mauler-dedication', livello: 2 }];
        expect(grado('broadspear', { talenti: mauler })).toBe(2);
        expect(grado('broadspear', { talenti: mauler, livello: 1 })).toBe(0);
        expect(grado('falcata', { talenti: mauler })).toBe(0);
        const viking = [{ slug: 'viking-shieldbearer', livello: 1, scelte: { weapon: 'longsword' } }];
        expect([grado('longsword', { talenti: viking }), grado('battle-axe', { talenti: viking })]).toEqual([1, 0]);
    });
    it('riconosce l’arma prediletta dell’Avenger', () => {
        expect(grado('glaive', { sottoclasse: 'Avenger', divinita: 'shelyn' })).toBe(2);
        expect(grado('longsword', { sottoclasse: 'Avenger', divinita: 'shelyn' })).toBe(0);
        expect(grado('glaive', { divinita: 'shelyn' })).toBe(0);
    });
});

it('la penalità di Furtività corretta da Armored Stealth si legge dai JSON grezzi', () => {
    const s = { classe: 'rogue', sottoclasse: 'Thief', livello: 8, talenti: [{ slug: 'armored-stealth', livello: 2 }] } as unknown as Scelte;
    // Corazza di maglia (rumorosa) e corazza di piastre pettorale (no), entrambe −2 di penalità e Forza 3
    const p = (file: string, abilita: string, grado: number, forza = 0, addestrato = true, chi = s) => penalitaCorretta(chi, armaturaDaiDati(file), abilita, forza, addestrato, () => grado);
    expect([1, 2, 3, 4].map(g => p('breastplate', 'stealth', g))).toEqual([-2, -1, 0, 0]);
    expect([p('breastplate', 'thievery', 3), p('breastplate', 'stealth', 3, 0, false)]).toEqual([-2, -2]);
    expect(p('breastplate', 'stealth', 3, 0, true, { ...s, livello: 1 })).toBe(-2);
    // Con la maglia il talento non riduce: toglie il rumore, e allora conta la Forza
    const forza = armaturaDaiDati('chain-mail').forza!;
    expect(armaturaDaiDati('chain-mail').tratti).toContain('noisy');
    expect([p('chain-mail', 'stealth', 3), p('chain-mail', 'stealth', 3, forza), p('chain-mail', 'stealth', 3, forza, true, { ...s, talenti: [] })]).toEqual([-2, 0, -2]);
});

/** I difetti sintetici: ognuno cambia il risultato di una funzione che i comandi o la scheda chiamano */
type Modulo = Record<string, (...a: never[]) => unknown>;
const difetti: Record<string, (reale: (...a: never[]) => unknown, ...a: never[]) => unknown> = {};
describe('un difetto sintetico fa diventare rossa la sua chiave', () => {
    let falso: typeof import('./oggetti');
    let campione: Costruito;
    const LIVELLI = [1, 13];
    beforeAll(async () => {
        vi.resetModules();
        for (const m of COMANDI) vi.doMock(m, async originale => {
            const reale = await originale<Modulo>();
            return Object.fromEntries(Object.entries(reale).map(([k, f]) => [k, typeof f !== 'function' ? f
                : (...a: never[]) => difetti[k] ? difetti[k](f, ...a) : f(...a)]));
        });
        // La copia fresca dei moduli ha bisogno dei dati di gioco.
        await import('../../gameDataTestSetup');
        falso = await import('./oggetti');
        // Lo stesso PG in ogni parte del giro.
        const { classe, inv, pg } = tutti[0];
        campione = costruisci(pg, inv, atteso, classe);
    });
    afterEach(() => { for (const k of Object.keys(difetti)) delete difetti[k]; });

    const rilievi = (chiave: string, c = campione, soli = LIVELLI) => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        return falso.equipaggiato(c, soli).errori.filter(e => e.startsWith(chiave + ' '));
    };
    /** Il nome dell'oggetto non conta: conta che cosa è rosso, e in quali categorie */
    const cosa = (voci: string[]) => [...new Set(voci.map(v => { const [, categoria, , ...resto] = v.split(' '); return categoria + ': ' + resto.join(' '); }))].sort();

    it('senza difetti non c’è nessun rilievo', () => {
        expect([...rilievi('armature'), ...rilievi('armi')]).toEqual([]);
    });
    it('origini: Martial Experience persa, e il pugno dato a un Animale Risvegliato', () => {
        const di = (id: string) => { const { classe, inv, pg } = tutti.find(x => x.pg.id === id)!; return costruisci(pg, inv, atteso, classe); };
        const elfo = di('bard-22'), animale = di('bard-24');
        expect([...rilievi('armi', elfo, [5]), ...rilievi('armi', animale, [1])]).toEqual([]);
        difetti.getWeaponProficiencyBonus = (reale, ...a) => (a as unknown[])[2] ? reale(...a) : 0;
        expect(cosa(rilievi('armi', elfo, [5]))).toEqual(['advanced: attack']);
        delete difetti.getWeaponProficiencyBonus;
        difetti.getStrikeRows = (reale, ...a) => {
            const righe = reale(...a) as { id: string; key: string }[];
            return [...righe, { ...righe[0], id: 'fist', key: 'fist-0' }];
        };
        expect(rilievi('armi', animale, [1])).toContain('armi pugno Colpo in più');
    });
    it('armature: il limite di Destrezza perso quando si indossa', () => {
        difetti.equipArmorFromInventory = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, armorClass: { ...c.armorClass, dexCap: 99 } };
        };
        expect(cosa(rilievi('armature'))).toEqual(expect.arrayContaining(['heavy: CA', 'medium: CA']));
    });
    it('armature: la categoria più pesante usa il grado di quella leggera', () => {
        difetti.syncArmorClassProficiency = (reale, ...a) => {
            const c = reale(...a) as Character;
            const leggera = c.armorProficiencies.find(p => p.category === 'light')!.proficiency;
            return c.equippedArmor ? { ...c, armorClass: { ...c.armorClass, proficiency: leggera } } : c;
        };
        const voci = cosa(rilievi('armature'));
        expect(voci).toEqual(expect.arrayContaining(['heavy: CA', 'heavy: grado dell’armatura indossata']));
        expect(voci.some(v => v.startsWith('light'))).toBe(false);
    });
    it('armature: la penalità di prova applicata e quella di Velocità no', () => {
        difetti.getEquippedArmorPenalties = (reale, ...a) => ({ ...reale(...a) as object, speedPenalty: 0 });
        const voci = cosa(rilievi('armature'));
        expect(voci.some(v => v.startsWith('heavy: Velocità +'))).toBe(true);
        expect(voci.some(v => v.includes('abilità'))).toBe(false);
    });
    it('armature: la penalità di Velocità vale a terra e non a nuoto', () => {
        // Un nuoto pari alla Velocità a terra, che il campione non ha: con la penalità anche lì non c'è nessun rilievo
        difetti.recalculateSpeed = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, speed: { ...c.speed, swim: c.speed.land } };
        };
        expect(rilievi('armature', campione, [1])).toEqual([]);
        // «Nessun rilievo» vale solo se il nuoto è arrivato al confronto
        expect(falso.equipaggiato(campione, [1]).conteggi['altri casi']).toHaveProperty('Velocità swim');
        difetti.recalculateSpeed = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, speed: { ...c.speed, swim: 25 } };
        };
        const voci = cosa(rilievi('armature', campione, [1]));
        expect(voci.some(v => v.startsWith('heavy: Velocità +'))).toBe(true);
    });
    it('armature: rileva un errore di Velocità sulla Lamellar Breastplate', () => {
        const lamellar = getArmor().find(x => x.name === 'Lamellar Breastplate')!.id;
        difetti.getEquippedArmorPenalties = (reale, ...a) => {
            const [c] = a as unknown as [Character];
            return { ...reale(...a) as object, ...c.equippedArmor === lamellar && { speedPenalty: 30 } };
        };
        const voci = rilievi('armature');
        expect(voci.length).toBeGreaterThan(0);
        expect(voci.every(v => v.startsWith('armature medium lamellar-breastplate Velocità +'))).toBe(true);
    });
    it('armature: indossata sopra un’altra, restano i valori della vecchia', () => {
        difetti.equipArmorFromInventory = (reale, ...a) => {
            const [prima] = a as unknown as [Character];
            const c = reale(...a) as Character;
            return prima.equippedArmor ? { ...c, armorClass: prima.armorClass } : c;
        };
        const voci = cosa(rilievi('armature', campione, [1]));
        expect(voci.length).toBeGreaterThan(0);
        expect(voci.every(v => v.includes(': scambio '))).toBe(true);
    });
    it('armature: la penalità di prova persa', () => {
        difetti.getEquippedArmorPenalties = (reale, ...a) => ({ ...reale(...a) as object, checkPenalty: 0 });
        expect(cosa(rilievi('armature')).some(v => v.startsWith('heavy: abilità '))).toBe(true);
    });
    it('armature: un bonus del livello in cui è stata indossata resta congelato', () => {
        difetti.equipArmorFromInventory = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, armorClass: { ...c.armorClass, acBonus: c.armorClass.acBonus! + Math.floor(c.level / 11) } };
        };
        // Al 1° la CA è giusta: lo dice solo il confronto con chi la indossa al 20°
        const voci = cosa(rilievi('armature', campione, [1]));
        expect(voci.length).toBeGreaterThan(0);
        expect(voci.every(v => v.includes('ordine col livello'))).toBe(true);
    });
    it('armature: togliendola la voce dell’inventario va persa', () => {
        difetti.keepEquippedDefenseItem = (reale, ...a) => {
            const c = reale(...a) as Character;
            return c.equippedArmor ? { ...c, equipment: c.equipment.filter(e => e.id !== c.equippedArmor) } : c;
        };
        expect(cosa(rilievi('armature'))).toEqual(expect.arrayContaining(['heavy: non tolta', 'light: non tolta', 'medium: non tolta', 'unarmored: non tolta']));
    });
    it('armi: le avanzate usano il grado di quelle da guerra', () => {
        difetti.getWeaponProficiencyRankForWeapon = (reale, ...a) => {
            const [c, w] = a as unknown as [Character, { category: string }];
            return (reale as (c: Character, w: object) => unknown)(c, w.category === 'advanced' ? { ...w, category: 'martial' } : w);
        };
        const voci = cosa(rilievi('armi'));
        expect(voci).toContain('advanced: attack');
        expect(voci.some(v => v.startsWith('simple'))).toBe(false);
    });
    /** Il campione con una Dedizione al posto del talento di classe di 2° */
    const conDedizione = (id: string): Costruito => ({ ...campione, livelli: campione.livelli.map(c => ({ ...c, feats: c.feats.map(f => f.level === 2 && f.slotType === 'class'
        ? { featId: getFeatById(id)!.rawId!, level: 2, source: f.source, slotType: f.slotType } : f) })) });
    it('armi: una regola su certi gruppi di armi non copre un grado di categoria troppo alto', () => {
        // Gunslinger Dedication: le armi da guerra dei gruppi arma da fuoco e balestra valgono come semplici, la categoria non sale
        const pistolero = conDedizione('gunslinger-dedication');
        expect(rilievi('armi', pistolero, [13])).toEqual([]);
        const gradi = Object.keys(falso.equipaggiato(pistolero, [13]).conteggi['confronti indipendenti']).filter(k => k.startsWith('armi grado'));
        expect(gradi).toEqual(['armi grado']);
        difetti.initializeWeaponProficiency = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, weaponProficiencies: c.weaponProficiencies!.map(p => p.category === 'martial' ? { ...p, proficiency: 'legendary' } : p) };
        };
        expect(cosa(rilievi('armi', pistolero, [13]))).toContain('martial: grado sopra il massimo');
    });
    it('armi: la regola di un talento cambia il grado, e l’atteso la segue', () => {
        // Le avanzate da mischia a due mani valgono come armi da guerra
        const mauler = conDedizione('mauler-dedication');
        expect(rilievi('armi', mauler, [13])).toEqual([]);
        expect(falso.equipaggiato(mauler, [13]).conteggi['grado da una regola del PG']).toHaveProperty('broadspear');
        difetti.getWeaponProficiencyRankForWeapon = (reale, ...a) => {
            const [c, w] = a as unknown as [Character, object];
            return (reale as (c: Character, w: object) => unknown)({ ...c, feats: [] }, w);
        };
        // Anche il danno, che l'oracolo qui maschera: la specializzazione segue il grado
        expect(rilievi('armi', mauler, [13])).toEqual(['armi advanced broadspear attack', 'armi advanced broadspear damage']);
    });
    it('armi: tolta, la copia resta riposta nell’inventario', () => {
        difetti.removeWeaponCopy = (_, ...a) => {
            const [equipment] = a as unknown as [Character['equipment']];
            return equipment.map(e => ({ ...e, wielded: undefined }));
        };
        expect(cosa(rilievi('armi'))).toEqual(expect.arrayContaining(['advanced: tolto, dati equipment', 'martial: tolto, dati equipment', 'simple: tolto, dati equipment']));
    });
    it('armi: la riapertura le ripone', () => {
        difetti.prepareStoredCharacter = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, equipment: c.equipment.map(e => ({ ...e, wielded: undefined })) };
        };
        expect(cosa(rilievi('armi')).filter(v => v.includes('riapertura')).length).toBeGreaterThan(0);
    });
    it('armi: impugnarne una fa sparire il pugno', () => {
        difetti.getStrikeRows = (reale, ...a) => {
            const righe = reale(...a) as { id: string }[];
            return righe.length > 1 ? righe.filter(r => r.id !== 'fist') : righe;
        };
        expect(cosa(rilievi('armi'))).toEqual(expect.arrayContaining(['simple: cambia attack:fist']));
    });
    /** Un difetto sulla sola riga delle armi impugnate */
    type Riga = { id: string; damage: string; attackBonus: number; attackWithMAP: string; traits: string[] };
    const sullaRiga = (cambia: (r: Riga, c: Character) => Partial<Riga>) => {
        difetti.getStrikeRows = (reale, ...a) => (reale(...a) as Riga[]).map(r => r.id === 'fist' ? r : { ...r, ...cambia(r, a[0] as unknown as Character) });
    };
    it('armi: il tipo di danno sbagliato', () => {
        sullaRiga(r => ({ damage: r.damage.replace(/piercing|slashing|bludgeoning/, 'fire') }));
        expect(cosa(rilievi('armi', campione, [1]))).toEqual(['advanced: tipo', 'insieme: tipo', 'martial: tipo', 'presa: tipo', 'simple: tipo']);
    });
    it('armi: un termine di danno in più', () => {
        sullaRiga(r => ({ damage: r.damage + ' + 1d6 fire' }));
        const voci = cosa(rilievi('armi', campione, [1]));
        expect(voci).toEqual(expect.arrayContaining(['advanced', 'insieme', 'martial', 'simple'].map(c => c + ': in più componente:0:+1d6fire')));
    });
    it('armi: con un’armatura addosso l’arma perde 2 al colpire', () => {
        sullaRiga((r, c) => c.equippedArmor ? { attackBonus: r.attackBonus - 2, attackWithMAP: r.attackWithMAP.split('/').map(n => Number(n) - 2).join('/') } : {});
        expect(cosa(rilievi('armi', campione, [1]))).toEqual(['insieme: attack', 'presa: attack']);
    });
    it('armi: la riga non mostra i tratti', () => {
        sullaRiga(() => ({ traits: [] }));
        expect(cosa(rilievi('armi', campione, [1]))).toEqual(expect.arrayContaining(['advanced: tratti', 'insieme: tratti', 'presa: tratti']));
    });
    it('armi: la portata senza numero, sbagliata o su un’arma che non ce l’ha', () => {
        // Al 13° il campione con Mauler impugna la broadspear, che ha il tratto Reach
        const mauler = conDedizione('mauler-dedication');
        const conPortata = () => rilievi('armi', mauler, [13]).filter(v => v.includes('broadspear'));
        const reach = (t: string) => /^reach\b/i.test(t);
        expect(conPortata()).toEqual([]);
        for (const scritta of ['Reach', 'Reach 5 ft', 'Reach 15 ft']) {
            sullaRiga(r => ({ traits: r.traits.map(t => reach(t) ? scritta : t) }));
            expect(conPortata(), scritta).toEqual([expect.stringMatching(/^armi advanced broadspear tratti/)]);
        }
        sullaRiga(r => ({ traits: r.traits.some(reach) ? r.traits : [...r.traits, 'Reach 10 ft'] }));
        const inPiu = rilievi('armi', mauler, [13]);
        expect(inPiu.length).toBeGreaterThan(0);
        expect(inPiu.every(v => v.includes(' tratti') && !v.includes('broadspear'))).toBe(true);
    });
    it('un PG con l’oracolo tutto mascherato: ogni misura sbagliata è rossa lo stesso', () => {
        // Situazione sintetica: Multitalented senza la scelta. La Dedizione concessa può essere una qualunque, non si risolve, e la maschera
        // copre ogni chiave. Le Dedizioni dei 57 PG invece si risolvono: quella dell'Evocatore, che stava qui, ora è giudicata.
        const mascherato = conDedizione('multitalented');
        expect(Object.keys(falso.equipaggiato(conDedizione('summoner-dedication'), [13]).conteggi['misure giudicate']))
            .toEqual(expect.arrayContaining(['armature grado', 'armature CA', 'armature Velocità', 'armi grado', 'armi attack', 'armi damage']));
        const prova = (chiave: string) => {
            const voci = cosa(rilievi(chiave, mascherato, [13]));
            for (const k of Object.keys(difetti)) delete difetti[k];
            return voci;
        };
        const { conteggi } = falso.equipaggiato(mascherato, [13]);
        expect(conteggi['misure giudicate']).toEqual({});
        // Multitalented da solo non nomina gradi, né Colpi: si ricalcolano senza la concessione, contro il valore esatto dell'oracolo
        expect(conteggi['misure ricalcolate']).toMatchObject({ 'armature grado': 4, 'armi grado': 6, 'armi damage': 6 });
        expect([...prova('armature'), ...prova('armi')]).toEqual([]);

        // Un grado troppo alto, coerente dappertutto: lo dice solo l'oracolo ricalcolato
        difetti.syncArmorClassProficiency = (reale, ...a) => {
            const [c] = a as unknown as [Character];
            return (reale as (c: Character) => unknown)({ ...c, armorProficiencies: [...c.armorProficiencies.filter(p => p.category !== 'heavy'), { category: 'heavy', proficiency: 'legendary' }] });
        };
        expect(prova('armature')).toContain('heavy: grado (oracolo)');
        difetti.syncArmorClassProficiency = (reale, ...a) => {
            const c = reale(...a) as Character;
            return { ...c, armorClass: { ...c.armorClass, proficiency: 'untrained' } };
        };
        expect(prova('armature')).toEqual(expect.arrayContaining(['light: CA', 'unarmored: CA']));
        difetti.getEquippedArmorPenalties = (reale, ...a) => ({ ...reale(...a) as object, speedPenalty: 0, checkPenalty: 0 });
        const penalita = prova('armature');
        for (const inizio of ['heavy: Velocità +', 'heavy: abilità ']) expect(penalita.some(v => v.startsWith(inizio)), inizio).toBe(true);

        sullaRiga(r => ({ attackBonus: r.attackBonus + 1, attackWithMAP: r.attackWithMAP.split('/').map(n => Number(n) + 1).join('/') }));
        expect(prova('armi')).toEqual(expect.arrayContaining(['advanced: attack', 'martial: attack', 'simple: attack']));
        sullaRiga(r => ({ attackWithMAP: r.attackWithMAP.split('/').map((n, i) => Number(n) + i).join('/') }));
        expect(prova('armi')).toEqual(expect.arrayContaining(['martial: map 1', 'martial: map 2']));
        sullaRiga(r => ({ damage: r.damage.replace(/^(\d+)d\d+/, (_, n) => `${Number(n) + 1}d20`) }));
        expect(prova('armi')).toEqual(expect.arrayContaining(['martial: dice', 'martial: faces']));
        sullaRiga(r => ({ damage: r.damage + ' + 2' }));
        expect(prova('armi').some(v => v.startsWith('martial: '))).toBe(true);
        sullaRiga(r => ({ damage: r.damage + ' + 1d6 fire' }));
        expect(prova('armi')).toContain('martial: in più componente:0:+1d6fire');
    });
    it('armi: cambiata la presa, il dado resta quello di prima', () => {
        const dado = new Map<string, string>();
        // La prima lettura della riga fissa il danno per sempre, come se la presa non lo ricalcolasse
        sullaRiga((r, c) => {
            const chiave = c.level + r.id + c.equippedArmor;
            if (!dado.has(chiave)) dado.set(chiave, r.damage);
            return { damage: dado.get(chiave)! };
        });
        expect(cosa(rilievi('armi', campione, [1]))).toEqual(expect.arrayContaining(['presa: faces']));
    });
});
