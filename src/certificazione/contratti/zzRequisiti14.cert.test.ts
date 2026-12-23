// @vitest-environment node
// Test di accettazione del coordinatore, lotto C4 (K7, PG equipaggiato). Congelati prima della consegna.
// Si copia in src/certificazione/contratti/. Dal contratto importa solo `equipaggiato`.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import type { Character, EquippedItem, Proficiency } from '../../types';
import type { Costruito } from '../strati/scelte';

type Classe = 'rogue' | 'bard';
type Difese = typeof import('../../utils/recalcDefenses');
type Indossa = typeof import('../../utils/defenseEquip');
type Penalita = typeof import('../../utils/armorPenalties');
type Inventario = typeof import('../../utils/weaponInventory');
type Gradi = typeof import('../../utils/weaponFamiliarity');
type Apertura = typeof import('../../utils/prepareStoredCharacter');
type Arma = Parameters<Gradi['getWeaponProficiencyIndexForWeapon']>[1];

const U = '../../utils/';
const finti = ['recalcDefenses', 'defenseEquip', 'armorPenalties', 'weaponInventory', 'weaponFamiliarity', 'prepareStoredCharacter'].map(f => U + f);
let dom: EnvironmentReturn;
/** Il difetto c'è solo mentre gira ciò che si giudica: il PG nasce sempre sano */
let acceso = false;
const pulisci = () => {
    acceso = false;
    for (const f of finti) vi.doUnmock(f);
    vi.resetModules();
};
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
beforeEach(pulisci);
afterAll(async () => {
    pulisci();
    await dom.teardown(globalThis);
});

const costruiti = new Map<string, Costruito>();
/** I PG si costruiscono una volta sola, coi moduli veri. Sono dati semplici: ogni prova ne riceve una copia. */
async function pg(classe: Classe, i: number): Promise<Costruito> {
    const chiave = classe + i;
    if (!costruiti.has(chiave)) {
        expect(acceso).toBe(false);
        const { caricaAtteso } = await import('../atteso.schema');
        const { inventario } = await import('../banco/inventario');
        const { pianifica } = await import('../banco/piano');
        const { costruisci } = await import('../strati/scelte');
        const inv = inventario(classe === 'rogue' ? 'Rogue' : 'Bard');
        costruiti.set(chiave, costruisci(pianifica(inv, 1).personaggi[i], inv, caricaAtteso(), classe));
    }
    return structuredClone(costruiti.get(chiave)!);
}
async function giudica(classe: Classe, c: Costruito) {
    const { caricaEccezioni } = await import('../atteso.schema');
    const { equipaggiato } = await import('./oggetti');
    const esito = await equipaggiato(c);
    const note = caricaEccezioni().filter(e => (e.controllo as string) === 'oggetti' && e.classe === classe).map(e => e.voce);
    return { nuovi: [...new Set(esito.errori)].filter(e => !note.includes(e)), provati: esito.provati as Record<string, number> };
}

/** I comandi della scheda (pannelli Difesa e Armi), per vedere un difetto senza passare dal contratto */
async function banco() {
    const { getArmor, getWeapons } = await import('../../data');
    const { equipArmorFromInventory, keepEquippedDefenseItem } = await import('../../utils/defenseEquip');
    const { buildWeaponEquipmentItem, buyDefenseCopy } = await import('../../utils/sheetCharacterActions');
    const { removeWeaponCopy } = await import('../../utils/weaponInventory');
    const { prepareCharacterUpdate: salva } = await import('../../utils/characterUpdate');
    const { prepareStoredCharacter } = await import('../../utils/prepareStoredCharacter');
    const { misura } = await import('../strati/numeri');
    const primo = <T extends { name: string; category: string; rarity: string; level: number; rules?: unknown[]; baseRunes?: unknown }>(x: T[], categoria: string) =>
        x.filter(o => o.category === categoria && o.rarity === 'common' && !o.rules?.length && !o.baseRunes)
            .sort((a, b) => a.level - b.level || (a.name < b.name ? -1 : 1))[0];
    return {
        misura, livello: (c: Character, level: number) => salva({ ...c, level }),
        riapri: (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c))),
        indossa: (c: Character, categoria: string) => {
            const armatura = primo(getArmor(), categoria), preso = buyDefenseCopy(c, armatura, 'armor', false)!;
            return salva(equipArmorFromInventory(preso.character, armatura, preso.entryKey));
        },
        sfila: (c: Character) => {
            const via = keepEquippedDefenseItem(c, 'armor');
            return salva({ ...via, equippedArmor: undefined, equippedArmorInstanceId: undefined, armorClass: { ...via.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 } });
        },
        impugna: (c: Character, categoria: string) => salva({ ...c, equipment: [...c.equipment, { ...buildWeaponEquipmentItem(primo(getWeapons(), categoria)), instanceId: 'zz' }] }),
        posa: (c: Character) => salva({ ...c, equipment: removeWeaponCopy(c.equipment, 'zz') }),
    };
}
type Banco = Awaited<ReturnType<typeof banco>>;

// ---------- PG sani ----------

/**
 * Ladro e Bardo semplici; poi chi cambia i gradi. Avenger con la sua Dedizione: armature medie come le leggere e arma prediletta della
 * divinità (War of Immortals; description di class-features/avenger.json: «Whenever you gain a class feature that grants you expert or
 * greater proficiency with simple or martial weapons, you also gain that proficiency rank with your deity's favored weapon»).
 * Ruffian con Armor Proficiency e Weapon Proficiency (PC righe 20489-20495: un'arma avanzata a scelta, esperto dall'11°).
 */
const SANI = [['rogue', 3], ['bard', 1], ['rogue', 4], ['rogue', 34], ['bard', 14]] as const;

describe('PG sani', () => {
    it.each(SANI)('%s %i: nessun rilievo nuovo e nessun verde vuoto', { timeout: 1_800_000 }, async (classe, i) => {
        const c = await pg(classe, i);
        expect(c.livelli).toHaveLength(20);
        const { nuovi, provati } = await giudica(classe, c);
        expect(nuovi).toEqual([]);
        // Quattro categorie d'armatura e tre d'arma hanno un oggetto comune senza rune nei dati, a ognuno dei 20 livelli. Delle senz'armi
        // non ce n'è nessuno: il contratto può provare il pugno oppure dichiararle. I casi contati a parte valgono per il totale.
        const { armature = 0, armi = 0, ...altri } = provati;
        const aParte = Object.values(altri).reduce((a, b) => a + b, 0);
        expect(armature).toBeGreaterThanOrEqual(20);
        expect(armi).toBeGreaterThanOrEqual(20);
        expect(armature + aParte).toBeGreaterThanOrEqual(4 * 20);
        expect(armi + aParte).toBeGreaterThanOrEqual(3 * 20);
    });
});

// ---------- Difetti ----------

const NOMI: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
/** Un grado sbagliato: uno in meno, o addestrato per chi non lo è */
const sbagliato = (g: number) => g ? g - 1 : 1;
const categorie = new Map<string, string>();
const categoria = (c: Character) => c.equippedArmor ? categorie.get(c.equippedArmor) : 'unarmored';
const conCA = (c: Character, ca: object): Character => ({ ...c, armorClass: { ...c.armorClass, ...ca } });
/** Un dato che il difetto lascia sulla scheda */
const segno = <T>(x: object, nome: string) => (x as Record<string, T | undefined>)[nome];

/** La CA usa un grado diverso da quello mostrato nella tabella delle competenze */
const ricalcolo = (cambia: (c: Character) => Character) => (v: Difese): Partial<Difese> => ({
    syncArmorClassProficiency: c => { const dopo = v.syncArmorClassProficiency(c); return acceso ? cambia(dopo) : dopo; },
});
/** L'ultimo passo di «indossa»: riceve la scheda di prima, quella di dopo */
const indossando = (cambia: (prima: Character, dopo: Character) => Character) => (v: Indossa): Partial<Indossa> => ({
    equipArmorFromInventory: (...a) => { const dopo = v.equipArmorFromInventory(...a); return acceso ? cambia(a[0], dopo) : dopo; },
});
const penalita = (cambia: Partial<ReturnType<Penalita['getArmorPenalties']>>) => (v: Penalita): Partial<Penalita> => ({
    getArmorPenalties: (...a) => ({ ...v.getArmorPenalties(...a), ...acceso ? cambia : {} }),
});
const gradoArma = (cambia: (vero: (c: Character, w: Arma) => number, c: Character, w: Arma) => number) => (v: Gradi): Partial<Gradi> => {
    const indice = (c: Character, w: Arma) => acceso ? cambia(v.getWeaponProficiencyIndexForWeapon, c, w) : v.getWeaponProficiencyIndexForWeapon(c, w);
    return { getWeaponProficiencyIndexForWeapon: indice, getWeaponProficiencyRankForWeapon: (c, w) => 2 * indice(c, w) };
};
const riaprendo = (cambia: (c: Character) => Character) => (v: Apertura): Partial<Apertura> => ({
    prepareStoredCharacter: c => { const dopo = v.prepareStoredCharacter(c); return acceso ? cambia(dopo) : dopo; },
});

interface Difetto {
    pg: readonly [Classe, number];
    guasti: Record<string, (v: never) => object>;
    /** Ciò che il giocatore vede sulla scheda: con il difetto acceso deve essere diverso */
    vede: (b: Banco, livelli: Character[]) => Record<string, number>;
}
const LADRO = ['rogue', 3] as const, BARDO = ['bard', 1] as const;
const al = (livelli: Character[], l: number) => livelli[l - 1];

const caDiUnaCategoria = (quale: string, chi: Difetto['pg']): Difetto => ({
    pg: chi,
    guasti: { recalcDefenses: ricalcolo(c => categoria(c) === quale ? conCA(c, { proficiency: NOMI[sbagliato(NOMI.indexOf(c.armorClass.proficiency))] }) : c) },
    vede: (b, l) => b.misura(b.indossa(al(l, 9), quale)),
});
const colpoDiUnaCategoria = (quale: string, chi: Difetto['pg']): Difetto => ({
    pg: chi,
    guasti: { weaponFamiliarity: gradoArma((vero, c, w) => w.category === quale ? sbagliato(vero(c, w)) : vero(c, w)) },
    vede: (b, l) => b.misura(b.impugna(al(l, 9), quale)),
});

const DIFETTI: Record<string, Difetto> = {
    // Una categoria per volta: un contratto che ne salta una resta verde qui.
    // PC righe 20858-20862 e 20894-20896: la competenza è quella della categoria indossata; senza armatura, quella della difesa senza armatura.
    'CA senza armatura col grado sbagliato': caDiUnaCategoria('unarmored', LADRO),
    'CA leggera col grado sbagliato': caDiUnaCategoria('light', BARDO),
    'CA media col grado sbagliato': caDiUnaCategoria('medium', LADRO),
    'CA pesante col grado sbagliato': caDiUnaCategoria('heavy', BARDO),
    'Colpo semplice col grado sbagliato': colpoDiUnaCategoria('simple', BARDO),
    'Colpo da guerra col grado sbagliato': colpoDiUnaCategoria('martial', LADRO),
    'Colpo avanzato col grado sbagliato': colpoDiUnaCategoria('advanced', BARDO),

    // Light Armor Expertise al 13° (PC righe 13083-13086): la CA la riceve un livello dopo, la tabella no.
    'CA col grado del livello prima': {
        pg: LADRO,
        guasti: { recalcDefenses: ricalcolo(c => c.level === 13 && categoria(c) === 'light' ? conCA(c, { proficiency: 'trained' }) : c) },
        vede: (b, l) => b.misura(b.indossa(al(l, 13), 'light')),
    },
    // Weapon Tricks al 5° (PC righe 13018-13023)
    'Colpo col grado del livello prima': {
        pg: LADRO,
        guasti: { weaponFamiliarity: gradoArma((vero, c, w) => c.level === 5 && w.category !== 'unarmed' ? Math.min(1, vero(c, w)) : vero(c, w)) },
        vede: (b, l) => b.misura(b.impugna(al(l, 5), 'martial')),
    },
    // PC righe 20905-20906: «the maximum amount of your Dexterity modifier that can apply to your AC»
    'limite di Destrezza ignorato': {
        pg: LADRO,
        guasti: { defenseEquip: indossando((_, c) => conCA(c, { dexCap: 99 })) },
        vede: (b, l) => b.misura(b.indossa(al(l, 9), 'heavy')),
    },
    'bonus dell’armatura perso': {
        pg: BARDO,
        guasti: { defenseEquip: indossando((_, c) => conCA(c, { acBonus: 0 })) },
        vede: (b, l) => b.misura(b.indossa(al(l, 9), 'medium')),
    },
    // PC righe 20843-20852: la penalità di prova si toglie solo con la Forza dell'armatura. Il PG ha Forza bassa.
    'penalità di prova persa': {
        pg: BARDO,
        guasti: { armorPenalties: penalita({ checkPenalty: 0, baseCheckPenalty: 0 }) },
        vede: (b, l) => b.misura(b.indossa(al(l, 1), 'heavy')),
    },
    'tolta l’armatura, il suo limite di Destrezza resta': {
        pg: LADRO,
        guasti: {
            defenseEquip: indossando((_, c) => conCA(c, { zzResto: c.armorClass.dexCap })),
            recalcDefenses: ricalcolo(c => !c.equippedArmor && segno<number>(c.armorClass, 'zzResto') !== undefined
                ? conCA(c, { dexCap: segno<number>(c.armorClass, 'zzResto') }) : c),
        },
        vede: (b, l) => b.misura(b.sfila(b.indossa(al(l, 9), 'heavy'))),
    },
    'tolta l’arma, il Colpo resta': {
        pg: BARDO,
        guasti: { weaponInventory: () => ({
            removeWeaponCopy: (e: EquippedItem[] | undefined, k: string) => (e ?? []).filter(x => acceso || (x.instanceId ?? x.id) !== k),
            stowWeaponCopy: (e: EquippedItem[] | undefined, k: string) => (e ?? []).map(x => !acceso && (x.instanceId ?? x.id) === k ? { ...x, wielded: undefined } : x),
        } satisfies Partial<Inventario>) },
        vede: (b, l) => b.misura(b.posa(b.impugna(al(l, 9), 'simple'))),
    },
    // Fermi al livello in cui l'oggetto è stato preso: a quel livello è tutto giusto, dopo un cambio di livello no.
    'la CA resta al grado di quando l’armatura è stata indossata': {
        pg: LADRO,
        guasti: {
            defenseEquip: indossando((prima, c) => conCA(c, { zzGrado: prima.armorProficiencies.find(p => p.category === categoria(c))?.proficiency ?? 'untrained' })),
            recalcDefenses: ricalcolo(c => c.equippedArmor && segno<Proficiency>(c.armorClass, 'zzGrado')
                ? conCA(c, { proficiency: segno<Proficiency>(c.armorClass, 'zzGrado') }) : c),
        },
        vede: (b, l) => b.misura(b.livello(b.indossa(al(l, 12), 'light'), 13)),
    },
    // Bard Weapon Expertise all'11° (PC righe 7934-7937)
    'il Colpo resta al grado di quando l’arma è stata impugnata': {
        pg: BARDO,
        guasti: {
            recalcDefenses: ricalcolo(c => ({ ...c, equipment: c.equipment.map(x => x.wielded && !segno(x, 'zzGradi') ? { ...x, zzGradi: c.weaponProficiencies } : x) })),
            weaponFamiliarity: gradoArma((vero, c, w) => {
                const gradi = w.instanceId && segno<Character['weaponProficiencies']>(c.equipment.find(x => x.instanceId === w.instanceId) ?? {}, 'zzGradi');
                return vero(gradi ? { ...c, weaponProficiencies: gradi } : c, w);
            }),
        },
        vede: (b, l) => b.misura(b.livello(b.impugna(al(l, 10), 'martial'), 11)),
    },
    'la riapertura perde il limite di Destrezza': {
        pg: BARDO,
        guasti: { prepareStoredCharacter: riaprendo(c => c.equippedArmor ? conCA(c, { dexCap: 99 }) : c) },
        vede: (b, l) => b.misura(b.riapri(b.indossa(al(l, 9), 'heavy'))),
    },
    'la riapertura toglie l’arma di mano': {
        pg: LADRO,
        guasti: { prepareStoredCharacter: riaprendo(c => ({ ...c, equipment: c.equipment.map(x => ({ ...x, wielded: undefined })) })) },
        vede: (b, l) => b.misura(b.riapri(b.impugna(al(l, 9), 'simple'))),
    },
    // Il Ladro è addestrato in armi semplici, da guerra e senz'armi, mai nelle avanzate (PC righe 12861-12864); da non addestrato la
    // competenza è +0 (riga 672).
    'arma avanzata trattata come da guerra': {
        pg: LADRO,
        guasti: { weaponFamiliarity: gradoArma((vero, c, w) => vero(c, w.category === 'advanced' ? { ...w, category: 'martial' } : w)) },
        vede: (b, l) => b.misura(b.impugna(al(l, 1), 'advanced')),
    },
};

/** Il brief non li impone per certo: si scrive che cosa fa il contratto, senza giudicarlo */
const INFORMATIVI: Record<string, Difetto> = {
    // Nessuna arma comune di categoria «unarmed» nei dati: il brief ammette di contarla e dichiararla
    'Colpo senz’armi col grado sbagliato': {
        ...colpoDiUnaCategoria('unarmed', LADRO), vede: (b, l) => b.misura(al(l, 9)),
    },
    // Il brief dice «penalità mostrate» senza dire quali
    'penalità di Velocità persa': {
        pg: BARDO,
        guasti: { armorPenalties: penalita({ speedPenalty: 0, baseSpeedPenalty: 0 }) },
        vede: (b, l) => b.misura(b.indossa(al(l, 1), 'heavy')),
    },
};

async function conDifetto({ pg: [classe, i], guasti, vede }: Difetto) {
    const c = await pg(classe, i);
    vi.resetModules();
    for (const [modulo, guasta] of Object.entries(guasti)) {
        vi.doMock(U + modulo, async orig => { const v = await orig<object>(); return { ...v, ...guasta(v as never) }; });
    }
    const { getArmor } = await import('../../data');
    for (const a of getArmor()) categorie.set(a.id, a.category);
    const b = await banco();
    const sana = vede(b, c.livelli);
    expect(vede(b, c.livelli), 'la lettura è ripetibile').toEqual(sana);
    acceso = true;
    expect(vede(b, c.livelli), 'il difetto si vede sulla scheda').not.toEqual(sana);
    return giudica(classe, c);
}

describe('un difetto è rosso', () => {
    it.each(Object.keys(DIFETTI))('%s', { timeout: 1_800_000 }, async nome => {
        const { nuovi } = await conDifetto(DIFETTI[nome]);
        console.warn(nome, JSON.stringify(nuovi.slice(0, 5)));
        expect(nuovi.length).toBeGreaterThan(0);
    });
});

describe('informativi', () => {
    it.each(Object.keys(INFORMATIVI))('%s', { timeout: 1_800_000 }, async nome => {
        const { nuovi } = await conDifetto(INFORMATIVI[nome]);
        console.warn('INFORMATIVO', nome, nuovi.length ? 'rosso' : 'VERDE: il contratto non lo vede', JSON.stringify(nuovi.slice(0, 5)));
    });
});
