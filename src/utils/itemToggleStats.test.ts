import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getFeats, getGear, getShields } from '../data/pf2e-loader';
import { getShieldStatsWithReinforcing } from '../data/shieldRunes';
import { getClassIdByName } from '../data/classMetadata';
import { equipShieldFromInventory } from './defenseEquip';
import { recalculateCharacter } from './characterRecalculator';
import { getAC, getEquippedShieldMaxHp } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getBulkStatus } from './encumbrance';
import { getShieldDisplayStats, getShieldDraftStats } from './shieldStats';
import { getEquippedShieldEntry } from './equippedDefense';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { isItemStatAlterationRead } from './itemToggleStats';

// Lotto H2, L8. Scudo di Virgulto (Sapling Shield, Pathfinder Treasure Vault Remastered, campo `publication` del JSON): «The buckler expands […]. The buckler becomes a tower shield, gaining the corresponding
// AC bonus, Speed penalty, and ability to Take Cover. It keeps the same Hit Points and Broken Threshold, but its Hardness and Bulk increase by 2 in this form.»
// (dati: CA dello scudo +1, Durezza +2, Ingombro 4, Velocità -5 ft, con l'interruttore «expanded-buckler».)
// Calderone Ambulante (Walking Cauldron, GM Core): «As a single action […] you can command the cauldron to either follow you or to stand in place.» (dati: Ingombro 0 mentre cammina.)

const human = ancestries.find(a => a.name === 'Human')!.id;
const fighter = getClassIdByName('Fighter')!;
const sapling = getShields().find(s => s.name === 'Sapling Shield (Minor)')!;
const cauldron = getGear().find(g => g.name === 'Walking Cauldron')!;
const penalties = calculateConditionPenalties([]);

function withSapling(on: boolean): Character {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter, ancestryId: human, level: 3,
        equipment: [{ id: sapling.id, instanceId: 'sap', name: sapling.name, bulk: sapling.bulk, worn: true }],
    } as Character);
    let c = equipShieldFromInventory(base, sapling, 'sap');
    c = { ...c, shieldState: { currentHp: getEquippedShieldMaxHp({ ...c }) || sapling.maxHp, raised: true } } as Character;
    if (on) c = setSituationToggle(c, 'expanded-buckler', true);
    return recalculateCharacter(c);
}
const withCauldron = (opts: { toggle: boolean; invested: boolean }): Character => {
    let c = recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter, ancestryId: human, level: 3,
        equipment: [{ id: cauldron.id, instanceId: 'cau', name: cauldron.name, bulk: cauldron.bulk, worn: true, invested: opts.invested }],
    } as Character);
    if (opts.toggle) c = setSituationToggle(c, 'walking-cauldron-walking', true);
    return recalculateCharacter(c);
};

describe('Scudo di Virgulto (L8): quello che il giocatore vede con lo scudo espanso', () => {
    it('CA con lo scudo alzato: +1 da buckler, +2 espanso (scudo torre)', () => {
        expect(getAC(withSapling(true), penalties) - getAC(withSapling(false), penalties)).toBe(1);
    });
    it('Durezza: 3, espanso 5; i PF restano gli stessi', () => {
        const off = withSapling(false);
        const on = withSapling(true);
        const stats = (c: Character) => getShieldDisplayStats(c, sapling, getEquippedShieldEntry(c));
        expect(stats(off).hardness).toBe(sapling.hardness);
        expect(stats(on).hardness).toBe(sapling.hardness + 2);
        expect(stats(on).maxHp).toBe(stats(off).maxHp);
    });
    it('Ingombro: 2, espanso 4 (e non resta salvato nell\'inventario)', () => {
        expect(getBulkStatus(withSapling(false)).currentBulk).toBe(2);
        const on = withSapling(true);
        expect(getBulkStatus(on).currentBulk).toBe(4);
        expect(on.equipment.find(e => e.id === sapling.id)!.bulk).toBe(sapling.bulk);
        // spento: torna come prima, senza somme doppie
        expect(getBulkStatus(recalculateCharacter(setSituationToggle(on, 'expanded-buckler', false))).currentBulk).toBe(2);
        expect(getBulkStatus(recalculateCharacter(on)).currentBulk).toBe(4);
    });
    it('Velocità: -5 ft solo con lo scudo espanso', () => {
        expect(withSapling(false).speed.land - withSapling(true).speed.land).toBe(5);
    });
    it('il pannello situazionale ha UNA riga per l\'interruttore con i numeri che cambia', () => {
        const groups = collectSituationalEffects(withSapling(false)).groups.filter(g => g.toggle === 'expanded-buckler');
        expect(groups).toHaveLength(1);
        const stat = groups[0].effects.find(e => e.itemStats);
        expect(stat?.itemStats).toEqual({ acBonus: 1, hardness: 2, bulk: 4 });
    });
});

describe('Scudo di Virgulto (I4): Andare in Copertura dello scudo torre e Durezza effettiva', () => {
    const gsm = (c: Character): Character => {
        const f = getFeats().find(x => x.name === 'Great Shield Mastery')!;
        return recalculateCharacter({ ...c, level: 20, feats: [{ featId: f.rawId || f.id, level: 20, source: 'class' as const }] } as Character);
    };
    const tower = getShields().find(s => s.name === 'Tower Shield')!;
    it('con Great Shield Mastery lo scudo espanso dà la CA dello scudo torre con Andare in Copertura (+4); chiuso resta +1', () => {
        const ac = (c: Character) => getAC(c, penalties);
        // espanso: +4 (non +2 dell'espansione); chiuso (buckler, +1): Great Shield Mastery non cambia nulla
        expect(ac(gsm(withSapling(true))) - ac(gsm(withSapling(false)))).toBe(3);
    });
    // Player Core, tabella scudi: «Getting the higher bonus for a tower shield requires using the Take Cover action while the shield is raised» (non serve nessun talento)
    it('Andare in Copertura da solo (senza Great Shield Mastery): scudo torre vero +4, Virgulto espanso +4, Virgulto chiuso nessuna riga', () => {
        const ac = (c: Character) => getAC(c, penalties);
        const rawTower = recalculateCharacter({ ...withSapling(false), equippedShield: tower.id, equippedShieldInstanceId: undefined, shieldState: { currentHp: tower.maxHp, raised: true } } as Character);
        const cover = (c: Character): Character => recalculateCharacter(setSituationToggle(c, 'take-cover', true));
        expect(ac(cover(rawTower)) - ac(rawTower)).toBe(2);
        expect(ac(cover(withSapling(true))) - ac(withSapling(true))).toBe(2);
        expect(ac(cover(withSapling(false))) - ac(withSapling(false))).toBe(0);
        const row = (c: Character) => collectSituationalEffects(c).groups.find(g => g.toggle === 'take-cover');
        expect(row(rawTower)?.on).toBe(false);
        expect(row(cover(rawTower))?.on).toBe(true);
        expect(row(withSapling(true))).toBeDefined();
        expect(row(withSapling(false))).toBeUndefined();
        // scudo non alzato: nessuna riga e nessun bonus
        expect(row({ ...rawTower, shieldState: { ...rawTower.shieldState!, raised: false } })).toBeUndefined();
    });
    it('abbassando lo scudo la spunta «Andare in Copertura» si spegne e non torna al prossimo «Alzare lo Scudo»', () => {
        const ac = (c: Character) => getAC(c, penalties);
        const on = recalculateCharacter(setSituationToggle(withSapling(true), 'take-cover', true));
        expect(on.activeToggles).toContain('take-cover');
        const lowered = recalculateCharacter({ ...on, shieldState: { ...on.shieldState!, raised: false } });
        expect(lowered.activeToggles ?? []).not.toContain('take-cover');
        const raisedAgain = recalculateCharacter({ ...lowered, shieldState: { ...lowered.shieldState!, raised: true } });
        expect(ac(raisedAgain)).toBe(ac(withSapling(true)));
        // l'interruttore dell'espansione resta (è dell'oggetto, non dell'azione)
        expect(lowered.activeToggles).toContain('expanded-buckler');
    });
    it('il bonus con Andare in Copertura è quello dello scudo torre vero', () => {
        const ac = (c: Character) => getAC(c, penalties);
        const real = recalculateCharacter({ ...gsm(withSapling(false)), equippedShield: tower.id, shieldState: { currentHp: tower.maxHp, raised: true } } as Character);
        expect(ac(real) - ac(gsm(withSapling(false)))).toBe(3);
    });
    it('ShieldOptionsModal: la Durezza mostrata è quella del pannello difesa (con l\'interruttore)', () => {
        const on = withSapling(true);
        const entry = getEquippedShieldEntry(on)!;
        expect(getShieldDraftStats(on, sapling, entry).hardness).toBe(getShieldDisplayStats(on, sapling, entry).hardness);
        expect(getShieldDraftStats(on, sapling, entry).hardness).toBe(sapling.hardness + 2);
        // una runa di rinforzo scelta nel modale (bozza) conta insieme all'interruttore
        const draft = getShieldDraftStats(on, sapling, { ...entry, runes: { reinforcingRune: 1 } as never });
        expect(draft.hardness).toBe(getShieldStatsWithReinforcing(sapling.hardness, sapling.maxHp, 1).hardness + 2);
    });
});

describe('audit: il rilevatore conta letto solo ciò che i lettori applicano', () => {
    const rule = (extra: Record<string, unknown> = {}) => ({ key: 'ItemAlteration', itemId: '{item|id}', mode: 'add', property: 'hardness', value: 2, predicate: ['expanded-buckler'], ...extra });
    it('Scudo di Virgulto e Calderone Ambulante: letti', () => {
        expect(isItemStatAlterationRead(rule(), 'Sapling Shield (Minor)')).toBe(true);
        expect(isItemStatAlterationRead(rule({ property: 'bulk', mode: 'override', value: 0, predicate: ['walking-cauldron-walking', 'item:slug:walking-cauldron'], itemId: undefined, itemType: 'equipment' }), 'Walking Cauldron')).toBe(true);
    });
    it('un\'armatura o un\'arma che altera se stessa NON è coperta', () => {
        expect(isItemStatAlterationRead(rule(), 'Chain Mail')).toBe(false);
        expect(isItemStatAlterationRead(rule(), 'Longsword')).toBe(false);
    });
    it('più interruttori nel predicato o un modo che il lettore non conosce: non letto', () => {
        expect(isItemStatAlterationRead(rule({ predicate: ['a', 'b'] }), 'Sapling Shield (Minor)')).toBe(false);
        expect(isItemStatAlterationRead(rule({ mode: 'multiply' }), 'Sapling Shield (Minor)')).toBe(false);
        expect(isItemStatAlterationRead(rule({ property: 'bulk', mode: 'add' }), 'Sapling Shield (Minor)')).toBe(false);
    });
});

describe('Calderone Ambulante (L8): Ingombro con l\'interruttore «cammina»', () => {
    it('investito cammina da solo (RollOption `value: true` dei dati): Ingombro 0 senza toccare nulla', () => {
        const c = withCauldron({ toggle: false, invested: true });
        expect(c.activeToggles ?? []).toEqual([]);
        expect(getBulkStatus(c).currentBulk).toBe(0);
        expect(getBulkStatus(withCauldron({ toggle: true, invested: true })).currentBulk).toBe(0);
        // la riga del pannello lo mostra acceso
        expect(collectSituationalEffects(c).groups.find(g => g.toggle === 'walking-cauldron-walking')?.on).toBe(true);
    });
    it('spegnerlo (resta fermo) salva uno spento esplicito: Ingombro 4; riaccenderlo torna a 0; un secondo ricalcolo non cambia nulla', () => {
        const c = withCauldron({ toggle: false, invested: true });
        const off = recalculateCharacter(setSituationToggle(c, 'walking-cauldron-walking', false));
        expect(off.activeToggles).toContain('off:walking-cauldron-walking');
        expect(getBulkStatus(off).currentBulk).toBe(cauldron.bulk);
        expect(getBulkStatus(recalculateCharacter(off)).currentBulk).toBe(cauldron.bulk);
        expect(collectSituationalEffects(off).groups.find(g => g.toggle === 'walking-cauldron-walking')?.on).toBe(false);
        const on = recalculateCharacter(setSituationToggle(off, 'walking-cauldron-walking', true));
        expect(on.activeToggles ?? []).not.toContain('off:walking-cauldron-walking');
        expect(getBulkStatus(on).currentBulk).toBe(0);
    });
    it('gli altri interruttori di oggetti restano spenti di default (Scudo di Virgulto: nessun default nei dati)', () => {
        expect(getBulkStatus(withSapling(false)).currentBulk).toBe(2);
    });
    it('non investito l\'oggetto non funziona: l\'interruttore non cambia l\'Ingombro', () => {
        expect(getBulkStatus(withCauldron({ toggle: true, invested: false })).currentBulk).toBe(cauldron.bulk);
    });
    it('il pannello situazionale ha la riga con l\'Ingombro 0, solo con l\'oggetto in inventario', () => {
        const groups = collectSituationalEffects(withCauldron({ toggle: false, invested: true })).groups.filter(g => g.toggle === 'walking-cauldron-walking');
        expect(groups).toHaveLength(1);
        expect(groups[0].effects[0].itemStats).toEqual({ bulk: 0 });
        expect(collectSituationalEffects(recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, ancestryId: human } as Character))
            .groups.some(g => g.toggle === 'walking-cauldron-walking')).toBe(false);
    });
});
