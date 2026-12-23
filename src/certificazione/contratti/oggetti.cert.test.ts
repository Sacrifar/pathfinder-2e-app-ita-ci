// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById } from '../../data';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type Classe } from '../atteso.schema';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { armaDaiDati, armaturaDaiDati } from '../oracolo/oggetti';
import type { Scelte } from '../oracolo/tipi';
import { progresso, registroVoci } from '../progresso';
import { costruisci, type Costruito } from '../strati/scelte';
import { ARMATURE, ARMI, candidati, equipaggia, equipaggiato, gradoDaRegola, penalitaCorretta } from './oggetti';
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
const COMANDI = ['defenseEquip', 'inventorArmor', 'recalcDefenses', 'weaponFamiliarity', 'weaponInventory', 'prepareStoredCharacter', 'printStrikes']
    .map(m => '../../utils/' + m);
afterAll(async () => {
    for (const m of COMANDI) vi.doUnmock(m);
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
const nonDichiarati = (errori: string[], classe: Classe) => confrontaEccezioni(registro, 'oggetti', classe, errori).nonDichiarati;
/** L'unica categoria senza un oggetto comune e senza rune: le fasce portano tutte una runa. La prova il pugno. */
const SENZA_OGGETTO = { unarmed: 20 };

it('certifica armature e armi equipaggiate a ogni livello, contro il grado mostrato e contro l’oracolo', { timeout: 7200000 }, () => {
    expect(gruppo.length).toBeGreaterThan(0);
    const finito = progresso('oggetti', gruppo.length);
    const { registra, viste } = registroVoci('oggetti');
    for (const { classe, inv, pg } of gruppo) {
        pulisci();
        const costruito = costruisci(pg, inv, atteso, classe);
        const inizio = performance.now();
        const { errori, provati, conteggi } = equipaggiato(costruito);
        console.warn('K7', pg.id, pg.sottoclasse, JSON.stringify({ errori, provati, conteggi }), Math.round(performance.now() - inizio), 'ms');
        // Ogni categoria a ogni livello, il pugno compreso: un caso saltato in silenzio qui manca. Le armi con una regola del PG sono in più.
        expect.soft(conteggi['senza oggetto'], pg.id).toEqual(SENZA_OGGETTO);
        expect.soft(provati.armature, pg.id + ' armature').toBe(20 * ARMATURE.length);
        expect.soft(provati.armi, pg.id + ' armi').toBeGreaterThanOrEqual(20 * ARMI.length);
        // L'oracolo giudica davvero qualcosa di entrambe: quanto, lo dicono i conteggi (un talento può mascherare una misura su tutti i livelli).
        for (const chiave of ['armature ', 'armi ']) expect.soft(Object.keys(conteggi['misure giudicate']).some(k => k.startsWith(chiave)), pg.id + ' ' + chiave).toBe(true);
        registra(pg.id, classe, errori);
        const nuove = nonDichiarati(errori, classe);
        expect.soft(nuove, pg.id).toEqual([]);
        finito(pg.id, nuove.length);
    }
    // Con il giro diviso in parti le voci superate le dice il passo finale, sull'unione.
    if (parti === 1) for (const classe of ['rogue', 'bard'] as const) {
        expect.soft(confrontaEccezioni(registro, 'oggetti', classe, viste(classe)).superate.map(e => e.id)).toEqual([]);
    }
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

// Prova dell'eccezione: diventa rossa quando il difetto dell'app è corretto, e allora la voce si toglie.
it('Lamellar Breastplate: il tratto Hindering non toglie i suoi 5 piedi di Velocità', () => {
    const pg = scheda('rogue', 'racket_thief');
    const corazze = ['breastplate', 'lamellar-breastplate'].map(f => armaturaDaiDati(f));
    // Stessa penalità e stessa Forza richiesta: le distingue solo il tratto
    expect(corazze.map(a => [a.penalitaVelocita, a.forza, a.tratti.includes('hindering')])).toEqual([[-5, 3, false], [-5, 3, true]]);
    const [comune, ingombrante] = ['Breastplate', 'Lamellar Breastplate'].map(nome => equipaggia(pg, 'armatura', nome).speed.land);
    expect(ingombrante).toBe(comune);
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
        const noti = registro.filter(e => e.controllo === 'oggetti').map(e => e.voce);
        return falso.equipaggiato(c, soli).errori.filter(e => e.startsWith(chiave + ' ') && !noti.includes(e));
    };
    /** Il nome dell'oggetto non conta: conta che cosa è rosso, e in quali categorie */
    const cosa = (voci: string[]) => [...new Set(voci.map(v => { const [, categoria, , ...resto] = v.split(' '); return categoria + ': ' + resto.join(' '); }))].sort();

    it('senza difetti non c’è nessun rilievo', () => {
        expect([...rilievi('armature'), ...rilievi('armi')]).toEqual([]);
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
        difetti.getEffectiveArmorPenalties = (reale, ...a) => ({ ...reale(...a) as object, speedPenalty: 0 });
        const voci = cosa(rilievi('armature'));
        expect(voci).toContain('heavy: Velocità');
        expect(voci.some(v => v.includes('abilità'))).toBe(false);
    });
    it('armature: la penalità di prova persa', () => {
        difetti.getEffectiveArmorPenalties = (reale, ...a) => ({ ...reale(...a) as object, checkPenalty: 0 });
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
    it('armi: la regola di un talento cambia il grado, e l’atteso la segue', () => {
        // Mauler Dedication al posto del talento di classe di 2°: le avanzate da mischia a due mani valgono come armi da guerra
        const mauler = { ...campione, livelli: campione.livelli.map(c => ({ ...c, feats: c.feats.map(f => f.level === 2 && f.slotType === 'class'
            ? { featId: getFeatById('mauler-dedication')!.rawId!, level: 2, source: f.source, slotType: f.slotType } : f) })) };
        expect(rilievi('armi', mauler, [13])).toEqual([]);
        expect(falso.equipaggiato(mauler, [13]).conteggi['grado da una regola del PG']).toHaveProperty('broadspear');
        difetti.getWeaponProficiencyRankForWeapon = (reale, ...a) => {
            const [c, w] = a as unknown as [Character, object];
            return (reale as (c: Character, w: object) => unknown)({ ...c, feats: [] }, w);
        };
        expect(rilievi('armi', mauler, [13])).toEqual(['armi advanced broadspear attack']);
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
});
