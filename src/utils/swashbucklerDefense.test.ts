import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { applyEncounterEndEffects, endUntilTurnStartEffects } from './turnEffects';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';

const parry = 'self:effect:extravagant-parry';
const dance = 'stance:dueling-dance-swashbuckler';
const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));
const change = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));
const group = (c: Character, atom: string) => groupsForPanel(collectSituationalEffects(c).groups).find(g => g.toggle === atom);
const build = (level: number, raw = false) => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler'), level,
    feats: [{ featId: raw ? 'WcY7H7mRiK2VDquV' : 'extravagant-parry', level: 1, source: 'class' },
        { featId: raw ? '9VGmE7X4aK2W8YWj' : 'dueling-dance-swashbuckler', level: 10, source: 'class' }],
} as Character);
const hold = (c: Character, ...names: string[]) => recalculateCharacter({ ...c, equipment: names.map(name => ({
    name, id: getWeapons().find(w => w.name === name)!.id, instanceId: name, bulk: 1, wielded: { hands: 1 },
})) } as Character);

describe('Spadaccino, difesa e movimento', () => {
    it('S6: Parata Stravagante, presa, durata e perdita dell’ultima arma', () => {
        for (const raw of [false, true]) {
            const c = hold(build(1, raw), 'Rapier');
            expect(ac(c)).toBe(13);
            expect.soft(group(c, parry)).toMatchObject({ on: false, effects: [{ value: 2 }] });
            const active = change(c, parry);
            expect.soft(ac(active)).toBe(15);
            expect.soft(ac(hold(active, 'Rapier', 'Dagger'))).toBe(14);
            expect.soft(ac(hold(active, 'Rapier', 'Main-Gauche'))).toBe(15);
            expect.soft(group(active, 'held-object')).toBeDefined();
            expect.soft(ac(change(active, 'held-object'))).toBe(14);
            expect(ac(recalculateCharacter(endUntilTurnStartEffects(active)))).toBe(13);
            const empty = hold(active);
            expect(group(empty, parry)).toBeUndefined();
            expect(ac(hold(empty, 'Rapier'))).toBe(13);
            expect(group(hold(c, 'Greatsword'), parry)).toBeUndefined();
            expect(group(c, dance)).toBeUndefined();
        }
    });

    it('S6: Danza del Duellante continua, si sospende per livello e termina per presa o incontro', () => {
        for (const raw of [false, true]) {
            const c = hold(build(10, raw), 'Rapier');
            expect.soft(group(c, dance)).toMatchObject({ on: false });
            const active = change(c, dance);
            expect.soft(ac(active)).toBe(ac(c) + 2);
            expect.soft(ac(recalculateCharacter(endUntilTurnStartEffects(active)))).toBe(ac(c) + 2);
            expect(ac(recalculateCharacter(applyEncounterEndEffects(active)))).toBe(ac(c));
            expect(ac(hold(hold(active, 'Rapier', 'Dagger'), 'Rapier'))).toBe(ac(c));
            expect(group(hold(c, 'Dart'), dance)).toBeUndefined();
            const low = recalculateCharacter({ ...active, level: 9 });
            expect(ac(low)).toBe(ac(hold(build(9), 'Rapier')));
            expect.soft(ac(recalculateCharacter({ ...low, level: 10 }))).toBe(ac(c) + 2);
            expect.soft(ac(change(change(c, parry), dance))).toBe(ac(c) + 2);
        }
    });

    it('B1986: Parata tra i tratti personalizzati della seconda arma', () => {
        const c = change(hold(build(16), 'Rapier', 'Dagger'), parry);
        const custom = recalculateCharacter({ ...c, equipment: c.equipment.map(w => w.name === 'Dagger'
            ? { ...w, customization: { extraTraits: ['parry'] } } : w) });
        expect.soft(ac(custom)).toBe(ac(c) + 1);
        expect.soft(group(custom, parry)).toMatchObject({ effects: [{ value: 2 }] });
    });

    it('B1987: rimuovere e riprendere il talento non riattiva Parata o Danza', () => {
        for (const raw of [false, true]) for (const atom of [dance, parry]) {
            const c = hold(build(10, raw), 'Rapier');
            const active = change(c, atom);
            const removed = recalculateCharacter({ ...active, feats: [] });
            expect.soft(removed.activeToggles ?? []).not.toContain(atom);
            expect.soft(ac(recalculateCharacter({ ...removed, feats: c.feats }))).toBe(ac(c));
        }
    });

    it('S7: Azarketi, tutte le Velocità solo con Panache', () => {
        for (const [level, full, half] of [[1, 5, 0], [3, 10, 5], [7, 15, 5], [11, 20, 10], [15, 25, 10], [19, 30, 15]]) {
            const c = { ...build(level), ancestryId: ancestries.find(a => a.name === 'Azarketi')!.id };
            const on = change(c, 'self:effect:panache');
            expect.soft(on.speed).toEqual({ land: 20 + full, swim: 30 + full });
            expect(change(on, 'self:effect:panache', false).speed).toEqual({ land: 20 + half, swim: 30 });
        }
    });
});
