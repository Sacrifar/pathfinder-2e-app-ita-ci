/**
 * Scudi con Durezza e PF dei dati di Foundry diversi dal testo (SHIELD_STAT_FIXES in errataSystem.ts). Con gli zeri e' uno solo:
 * Worldscale Shield (Pathfinder #218: Titanbane), «(Hardness 9, HP 60, BT 30)». Portato in mano mostrava 0/0 e un Blocco con lo Scudo da 0.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { equipShieldFromInventory, keepEquippedDefenseItem } from '../utils/defenseEquip';
import { getCatalogShieldStats, getShieldDisplayStats, isHeldShieldBroken } from '../utils/shieldStats';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { getClassIdByName } from './classMetadata';
import { getShields } from './pf2e-loader';

const json = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const worldscale = () => getShields().find(s => s.name === 'Worldscale Shield')!;
const carried = (): Character => recalculateCharacter(equipShieldFromInventory({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8,
    equipment: [{ id: worldscale().id, instanceId: 'inst-worldscale', name: 'Worldscale Shield', bulk: 0.1, quantity: 1 }],
} as Character, worldscale(), 'inst-worldscale'));

describe('scudi senza Durezza e PF nei dati', () => {
    it('Worldscale Shield: Durezza 9, PF 60, soglia 30, come dice il suo testo', () => {
        expect(worldscale().rawDescription).toContain('(Hardness 9, HP 60, BT 30)');
        expect(worldscale()).toMatchObject({ hardness: 9, hp: 60, maxHp: 60 });
        expect(getCatalogShieldStats(worldscale())).toEqual({ hardness: 9, maxHp: 60, brokenThreshold: 30 });
    });

    it('in mano: 60/60, Rotto a 30 e non a 31', () => {
        const c = carried();
        expect(c.shieldState?.currentHp).toBe(60);
        expect(getShieldDisplayStats(c, worldscale(), c.equipment[0])).toMatchObject({ hardness: 9, maxHp: 60, brokenThreshold: 30 });
        const at = (currentHp: number) => isHeldShieldBroken({ ...c, shieldState: { currentHp, raised: true } } as Character);
        expect([60, 31, 30].map(at)).toEqual([false, false, true]);
    });

    /** La scheda come la salvava l'app quando lo scudo valeva 0/0: senza il segno della correzione */
    const old = (c: Character, over: Partial<Character> = {}): Character => {
        const equipment = json(c).equipment.map(({ shieldStatsCorrected: _mark, ...entry }) => entry);
        return { ...json(c), equipment, ...over } as Character;
    };
    const open = (c: Character) => prepareStoredCharacter(json(c));

    it('scheda vecchia con lo scudo in mano a 0 PF: si apre intero, e resta com\'è alle aperture seguenti', () => {
        const opened = open(old(carried(), { shieldState: { currentHp: 0, raised: true } }));
        expect(opened.shieldState).toEqual({ currentHp: 60, raised: true, statsCorrected: true });
        expect(isHeldShieldBroken(opened)).toBe(false);
        expect(open(open(opened)).shieldState).toEqual({ currentHp: 60, raised: true, statsCorrected: true });
        // Un segno perso durante il gioco lo rimette il ricalcolo, senza toccare i PF
        const hurt = recalculateCharacter({ ...opened, equipment: [], shieldState: { currentHp: 0, raised: false } });
        expect(hurt.shieldState).toEqual({ currentHp: 0, raised: false, statsCorrected: true });
        expect(open(hurt).shieldState?.currentHp).toBe(0);
    });

    it('scheda vecchia con lo scudo in mano senza la voce nell\'inventario: intero; distrutto dopo e riposto, la voce nuova resta a 0', () => {
        const opened = open(old(carried(), { shieldState: { currentHp: 0, raised: false }, equipment: [], equippedShieldInstanceId: undefined }));
        expect(opened.shieldState?.currentHp).toBe(60);
        const destroyed = open(recalculateCharacter({ ...opened, shieldState: { ...opened.shieldState!, currentHp: 0 } }));
        expect(destroyed.shieldState?.currentHp).toBe(0);
        const put = open(recalculateCharacter({ ...keepEquippedDefenseItem(destroyed, 'shield'), equippedShield: undefined, shieldState: undefined }));
        expect(put.equipment.map(e => (e.customization as { currentHP?: number }).currentHP)).toEqual([0]);
        expect(equipShieldFromInventory(put, worldscale(), put.equipment[0].instanceId).shieldState?.currentHp).toBe(0);
    });

    it('due copie: ognuna si corregge una volta sola, anche se la seconda arriva da una scheda vecchia più tardi', () => {
        const first = open(old(carried(), { shieldState: { currentHp: 0, raised: false } }));
        const destroyed = recalculateCharacter({ ...first, shieldState: { ...first.shieldState!, currentHp: 0 } });
        const second = { ...old(carried()).equipment[0], instanceId: 'inst-2', customization: { currentHP: 0 } };
        const both = open({ ...destroyed, equipment: [...destroyed.equipment, second] } as Character);
        expect(both.shieldState?.currentHp).toBe(0);
        expect(both.equipment.map(e => (e.customization as { currentHP?: number } | undefined)?.currentHP)).toEqual([undefined, 60]);
    });

    it('distrutto davvero dopo la correzione: resta a 0, anche riaprendo più volte', () => {
        for (const start of [carried(), open(old(carried(), { shieldState: { currentHp: 0, raised: false } }))]) {
            const destroyed = recalculateCharacter({ ...start, shieldState: { currentHp: 0, raised: false } });
            expect(open(open(destroyed)).shieldState?.currentHp).toBe(0);
        }
    });

    it('scheda vecchia con lo scudo nello zaino a 0 PF: ripreso in mano è intero; con un massimo scritto a mano lo 0 era un danno', () => {
        const stowed = (customization: object) => {
            const c = old(carried());
            return open({ ...c, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined, equipment: c.equipment.map(e => ({ ...e, customization })) } as unknown as Character);
        };
        const inHand = (c: Character) => equipShieldFromInventory(c, worldscale(), 'inst-worldscale').shieldState?.currentHp;
        expect(inHand(stowed({ currentHP: 0 }))).toBe(60);
        expect(inHand(stowed({}))).toBe(60);
        expect(inHand(stowed({ currentHP: 0, maxHPOverride: 60 }))).toBe(0);
        expect(inHand(stowed({ currentHP: 12, maxHPOverride: 60 }))).toBe(12);
    });

    it('gli altri scudi non portano il segno', () => {
        const steel = getShields().find(s => s.name === 'Steel Shield')!;
        const c = recalculateCharacter(equipShieldFromInventory({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!,
            equipment: [{ id: steel.id, instanceId: 'inst-steel', name: steel.name, bulk: 1, quantity: 1 }] } as Character, steel, 'inst-steel'));
        expect(c.equipment[0]).not.toHaveProperty('shieldStatsCorrected');
        expect(c.shieldState).toEqual({ currentHp: 20, raised: false });
    });

    it('nessuno scudo del catalogo ha Durezza o PF a zero', () => {
        expect(getShields().filter(s => !(s.hardness > 0) || !(s.maxHp > 0) || !(s.hp > 0)).map(s => s.name)).toEqual([]);
    });

    it('ogni scudo del catalogo ha Durezza, PF e soglia che il suo testo scrive', () => {
        const wrong = getShields().flatMap(shield => {
            const texts = [...(shield.rawDescription ?? '').replace(/<[^>]+>/g, '').matchAll(/Hardness (\d+),? HP (\d+),? (?:and )?BT (\d+)/g)].map(m => m.slice(1).join('/'));
            const { hardness, maxHp, brokenThreshold } = getCatalogShieldStats(shield);
            const shown = `${hardness}/${maxHp}/${brokenThreshold}`;
            return texts.length && !texts.includes(shown) ? [`${shield.name}: ${shown}, testo ${texts.join(' o ')}`] : [];
        });
        // Energized Shield (Battlecry! p. 124): il testo scrive i numeri una volta sola, per la runa Minore, e delle versioni superiori dice solo danni e CD;
        // i dati danno a quelle una runa piu' alta. Non corretto: aperto
        expect(wrong.filter(line => !/^Energized Shield \((Moderate|Greater|Major)\)/.test(line))).toEqual([]);
        expect(wrong).toHaveLength(3);
    });
});

/**
 * Forge Warden (GM Core p. 234): «lesser reinforcing steel shield (Hardness 8, HP 72, BT 36)»; i dati danno 10/40, i numeri del Core Rulebook.
 * Vambrace of Gorum (Battlecry! p. 125): «supreme reinforcing high-grade adamantine shield (Hardness 20, HP 160, BT 80)»; i dati hanno la runa ma la base
 * dello scudo d'acciaio. Archives of Nethys (Equipment 2821 e 3834) dà gli stessi numeri del testo.
 */
describe.each([
    { name: 'Forge Warden', rune: 2, hardness: 8, max: 72, oldMax: 40, oldRunes: undefined },
    { name: 'Vambrace of Gorum', rune: 6, hardness: 20, max: 160, oldMax: 128, oldRunes: { reinforcingRune: 6 } },
])('$name: i numeri del testo', ({ name, rune, hardness, max, oldMax, oldRunes }) => {
    const shield = () => getShields().find(s => s.name === name)!;
    const sheet = () => recalculateCharacter(equipShieldFromInventory({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20,
        equipment: [{ id: shield().id, instanceId: 'inst', name, bulk: 1, quantity: 1 }],
    } as Character, shield(), 'inst'));
    const open = (c: Character) => prepareStoredCharacter(json(c));
    /** Salvata prima della correzione: niente segno, la runa solo se i dati l'avevano */
    const old = (currentHp: number, over: Partial<Character> = {}) => {
        const entry = { id: shield().id, instanceId: 'inst', name, bulk: 1, quantity: 1, ...(oldRunes ? { runes: oldRunes, baseRunesApplied: true } : {}) };
        return { ...json(sheet()), equipment: [entry], shieldState: { currentHp, raised: false }, ...over } as unknown as Character;
    };
    const shown = (c: Character) => {
        const { hardness: h, maxHp, brokenThreshold } = getShieldDisplayStats(c, shield(), c.equipment[0]);
        return `${c.shieldState?.currentHp}/${maxHp}, ${h}, ${brokenThreshold}`;
    };

    it('catalogo e scheda: la runa rinforzante del testo è incorporata', () => {
        expect(shield().baseRunes).toEqual({ reinforcingRune: rune });
        expect(getCatalogShieldStats(shield())).toEqual({ hardness, maxHp: max, brokenThreshold: max / 2 });
        expect(shown(sheet())).toBe(`${max}/${max}, ${hardness}, ${max / 2}`);
        expect(shown(open(sheet()))).toBe(`${max}/${max}, ${hardness}, ${max / 2}`);
    });

    it('scheda vecchia: intero resta intero, danneggiato tiene i suoi PF, anche riaprendo', () => {
        for (const [saved, now] of [[oldMax, max], [oldMax - 1, oldMax - 1], [20, 20], [0, 0]] as const) {
            const opened = open(old(saved));
            expect(shown(opened), `${saved}`).toBe(`${now}/${max}, ${hardness}, ${max / 2}`);
            expect(shown(open(open(opened))), `${saved}, riaperta`).toBe(shown(opened));
        }
        const stowed = open(old(0, { equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined,
            equipment: [{ ...old(0).equipment[0], customization: { currentHP: oldMax } }] } as unknown as Partial<Character>));
        expect(equipShieldFromInventory(stowed, shield(), 'inst').shieldState?.currentHp).toBe(max);
    });

    it('dopo la correzione, sceso al vecchio massimo: è un danno e resta tale', () => {
        const hurt = recalculateCharacter({ ...sheet(), shieldState: { currentHp: oldMax, raised: false } });
        expect(open(open(hurt)).shieldState?.currentHp).toBe(oldMax);
    });
});

describe('schede vecchie: rune, massimi a mano e Scudo Benedetto', () => {
    const opened = (name: string, currentHp: number, entry: object, over: object = {}) => {
        const shield = getShields().find(s => s.name === name)!;
        const c = prepareStoredCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, equippedShield: shield.id, equippedShieldInstanceId: 'inst',
            equipment: [{ id: shield.id, instanceId: 'inst', name, bulk: 1, quantity: 1, ...entry }], shieldState: { currentHp, raised: false }, ...over,
        } as unknown as Character);
        return `${c.shieldState?.currentHp}/${getShieldDisplayStats(c, shield, c.equipment[0]).maxHp}`;
    };
    const rune = (reinforcingRune: number) => ({ runes: { reinforcingRune } });

    it.each([
        ['runa Superiore', rune(4), {}, 120, 100],
        ['runa Suprema', rune(6), {}, 148, 128],
        ['massimo a mano 100', { customization: { maxHPOverride: 100 } }, {}, 100, 72],
        ...[[7, 80, 72], [10, 104, 84], [16, 124, 104]].map(([level, was, now]) => [`Campione con Scudo Benedetto, livello ${level}`, {},
            { classId: getClassIdByName('Champion')!, level, championData: { blessingSelections: ['blessed-shield'] } }, was, now] as const),
    ] as const)('Forge Warden, %s: mai più PF del massimo nuovo, e un danno resta un danno', (_label, entry, over, was, now) => {
        expect(opened('Forge Warden', was, entry, over)).toBe(`${now}/${now}`);
        expect(opened('Forge Warden', was - 1, entry, over)).toBe(`${now - 1}/${now}`);
        expect(opened('Forge Warden', 12, entry, over)).toBe(`12/${now}`);
        expect(opened('Forge Warden', 0, entry, over)).toBe(`0/${now}`);
    });

    it.each([
        ['tolta', undefined, 20, 52], ['Superiore', 4, 100, 120], ['quella dei dati', 6, 128, 160],
    ] as const)('Vambrace of Gorum con la runa %s da «Opzioni scudo»: intera resta intera, un danno resta un danno', (_label, reinforcingRune, was, now) => {
        const entry = { runes: { reinforcingRune }, baseRunesApplied: true };
        expect(opened('Vambrace of Gorum', was, entry)).toBe(`${now}/${now}`);
        expect(opened('Vambrace of Gorum', was - 1, entry)).toBe(`${was - 1}/${now}`);
    });

    it('Vambrace of Gorum senza la voce nell\'inventario: conta la runa incorporata', () => {
        expect(opened('Vambrace of Gorum', 128, {}, { equipment: [], equippedShieldInstanceId: undefined })).toBe('160/160');
        expect(opened('Vambrace of Gorum', 127, {}, { equipment: [], equippedShieldInstanceId: undefined })).toBe('127/160');
    });
});

it('Forge Warden con una runa rinforzante più alta: vale quella, sulla base d\'acciaio (Superiore: 10/100)', () => {
    const forge = getShields().find(s => s.name === 'Forge Warden')!;
    const c = recalculateCharacter(equipShieldFromInventory({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20,
        equipment: [{ id: forge.id, instanceId: 'inst', name: forge.name, bulk: 1, quantity: 1, runes: { reinforcingRune: 4 } }],
    } as unknown as Character, forge, 'inst'));
    expect(getShieldDisplayStats(c, forge, c.equipment[0])).toMatchObject({ hardness: 10, maxHp: 100, reinforcingRune: 4 });
});
