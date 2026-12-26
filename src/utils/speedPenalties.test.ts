/**
 * Penalità alle Velocità: scudo impugnato (Player Core p. 274: «A shield's Speed penalty applies whenever your character is holding the shield, whether they have
 * raised it or not»), postura e Ingombrato anche sulle Velocità situazionali, minimo di 1,5 m (p. 420: «Penalties can't reduce your Speeds below 5 feet unless stated otherwise»).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getArmor, getFeats, getShields } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { resetCustomGearCache, sanitizeCustomShield, upsertCustomGear } from './customGear';
import { resetCustomPackCache } from './customPack';
import * as activeRules from './activeRules';
import { equipShieldFromInventory } from './defenseEquip';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { buildPrintPage1 } from './printSheet';

const shield = (name: string) => getShields().find(s => s.name === name)!;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const pg = (cls: string, level: number, over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...over,
} as Character);
const holding = (c: Character, name: string): Character => {
    const s = shield(name);
    return recalculateCharacter(equipShieldFromInventory({ ...c, equipment: [...c.equipment, { id: s.id, instanceId: `t:${s.id}`, name: s.name, bulk: 0 }] }, s));
};
const effect = (name: string, id = name) => ({ id, effectId: getEffectByName(name)!.id });
const fly = (c: Character) => c.conditionalSpeeds?.find(s => s.type === 'fly')?.value;

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    resetCustomGearCache();
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); resetCustomPackCache(); resetCustomGearCache(); });

describe('scudo impugnato', () => {
    it.each([
        ['Fighter', 'Tower Shield', 25, 20, '6 m'],
        ['Fighter', 'Fortress Shield', 25, 15, '4,5 m'],
        ['Barbarian', 'Tower Shield', 30, 25, '7,5 m'],
        ['Monk', 'Tower Shield', 35, 30, '9 m'],
        ['Fighter', 'Steel Shield', 25, 25, '7,5 m'],
        ['Fighter', 'Buckler', 25, 25, '7,5 m'],
    ])('%s con %s: da %i a %i, anche in stampa', (cls, name, before, after, printed) => {
        const bare = pg(cls, 5);
        expect(bare.speed.land).toBe(before);
        const held = holding(bare, name);
        expect(held.speed.land).toBe(after);
        expect(buildPrintPage1(held, 'it').speed.land).toBe(printed);
        // alzato o rotto, è sempre in mano
        expect(recalculateCharacter({ ...held, shieldState: { currentHp: 1, raised: false } }).speed.land).toBe(after);
        expect(recalculateCharacter({ ...held, shieldState: { ...held.shieldState!, raised: true } }).speed.land).toBe(after);
        // riaperta la scheda resta; nello zaino torna quella di prima
        expect(prepareStoredCharacter(JSON.parse(JSON.stringify(held))).speed.land).toBe(after);
        expect(recalculateCharacter({ ...held, equippedShield: undefined, shieldState: undefined }).speed.land).toBe(before);
    });

    it('ogni scudo dei dati con una penalità la applica, e solo quelli', () => {
        const bare = pg('Fighter', 5);
        const slowed = getShields().filter(s => s.speedPenalty);
        expect(slowed).toHaveLength(12);
        for (const s of slowed) expect(recalculateCharacter({ ...bare, equippedShield: s.id }).speed.land, s.name).toBe(25 + s.speedPenalty);
    });

    it('si somma all\'armatura: Full Plate con Forza sufficiente 20, con lo scudo 15; tutte le Velocità, minimo 5', () => {
        const plate = getArmor().find(a => a.name === 'Full Plate')!.id;
        const armored = pg('Fighter', 5, { equippedArmor: plate, abilityBaseScores: { str: 18, con: 10, dex: 10, cha: 10, int: 10, wis: 10 } });
        expect(armored.speed.land).toBe(20);
        expect(holding(armored, 'Tower Shield').speed.land).toBe(15);
        const merfolk = pg('Fighter', 5, { ancestryId: ancestries.find(a => a.name === 'Merfolk')!.id });
        expect(merfolk.speed).toEqual({ land: 5, swim: 25 });
        expect(holding(merfolk, 'Fortress Shield').speed).toEqual({ land: 5, swim: 15 });
    });

    it('scudo personalizzato con una penalità', () => {
        const def = sanitizeCustomShield({ id: 'custom:muro', name: 'Muro', acBonus: 2, hardness: 5, hp: 20, speedPenalty: -5, bulk: 3, level: 1 })!;
        upsertCustomGear('shields', def);
        expect(recalculateCharacter({ ...pg('Fighter', 5), equippedShield: def.id }).speed.land).toBe(20);
    });

    it('Unburdened Iron: lo scudo non è un\'armatura, è «some other reason»: 5 piedi in meno su una sola penalità', () => {
        const dwarf = pg('Fighter', 5, { ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id, feats: [feat('Unburdened Iron')] });
        expect(dwarf.speed.land).toBe(20);
        expect(holding(dwarf, 'Tower Shield').speed.land).toBe(20);
        expect(holding(dwarf, 'Fortress Shield').speed.land).toBe(15);
        // con Ingombrato (-10) si riduce una penalità sola: 20 - 5 - 5
        expect(recalculateCharacter({ ...holding(dwarf, 'Tower Shield'), conditions: [{ id: 'encumbered', name: 'Encumbered' }] } as unknown as Character).speed.land).toBe(10);
    });

    it('in forma da battaglia l\'equipaggiamento è assorbito: nessuna penalità dello scudo', () => {
        const held = holding(pg('Druid', 5), 'Tower Shield');
        expect(held.speed.land).toBe(20);
        expect(recalculateCharacter({ ...held, manualBattleForm: true }).speed.land).toBe(25);
    });
});

describe('Velocità situazionali', () => {
    const monk = () => {
        // A free-text custom condition now disables the grant. Use a situational BaseSpeed instead.
        const getRules = activeRules.getActiveRules;
        vi.spyOn(activeRules, 'getActiveRules').mockImplementation((character, keys) => {
            const rules = getRules(character, keys);
            if (keys?.includes('BaseSpeed')) rules.push({
                rule: { key: 'BaseSpeed', selector: 'fly', value: 20, predicate: ['target:trait:dragon'] },
                source: { kind: 'feat', name: 'Ali', id: 'ali', slug: 'ali' }, selections: {},
            });
            return rules;
        });
        return pg('Monk', 5, { feats: [feat('Mountain Stance')] });
    };
    const encumber = (c: Character, on: boolean) => recalculateCharacter({ ...c, conditions: on ? [{ id: 'encumbered', name: 'Encumbered' }] : [] } as unknown as Character);

    it('la Posizione della Montagna toglie 5 anche al volo situazionale, Ingombrato 10; tolti, tornano', () => {
        const c = monk();
        expect([c.speed.land, fly(c)]).toEqual([35, 20]);
        const stance = recalculateCharacter(setStrikeStance(c, 'stance:mountain-stance', true));
        expect([stance.speed.land, fly(stance)]).toEqual([30, 15]);
        const heavy = encumber(c, true);
        expect([heavy.speed.land, fly(heavy)]).toEqual([25, 10]);
        const both = encumber(stance, true);
        expect([both.speed.land, fly(both)]).toEqual([20, 5]);
        const back = encumber(recalculateCharacter(setStrikeStance(both, 'stance:mountain-stance', false)), false);
        expect([back.speed.land, fly(back)]).toEqual([35, 20]);
    });

    it('anche lo scudo', () => {
        const held = holding(monk(), 'Tower Shield');
        expect([held.speed.land, fly(held)]).toEqual([30, 15]);
    });
});

describe('minimo di 5 piedi a terra', () => {
    const dwarf = (names: string[]) => pg('Fighter', 5, { ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id, activeEffects: names.map(n => effect(n)) } as Partial<Character>);

    it('due effetti che toglierebbero tutto lasciano 5 piedi, in stampa 1,5 m; spenti, torna 20', () => {
        const c = dwarf(['Wish-Twisted Form (Failure)', "Arboreal's Revenge (Speed Penalty)"]);
        expect(c.speed.land).toBe(5);
        expect(buildPrintPage1(c, 'it').speed.land).toBe('1,5 m');
        expect(recalculateCharacter({ ...c, activeEffects: [] }).speed.land).toBe(20);
    });
    // Una Velocità azzerata da una regola (squalo mannaro) resta 0: WerecreatureShape.dom.test.tsx
});
