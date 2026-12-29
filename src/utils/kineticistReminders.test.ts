import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getKineticistReminders } from './kineticistReminders';

const kineticist = classes.find(c => c.name === 'Kineticist')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const make = (feats: CharacterFeat[], level: number, con = 10): Character =>
    ({ ...createEmptyCharacter(), classId: kineticist.id, level, feats, abilityScores: { ...createEmptyCharacter().abilityScores, con } } as Character);

describe('getKineticistReminders', () => {
    it('nessun promemoria senza i talenti', () => {
        expect(getKineticistReminders(make([], 20))).toEqual([]);
    });
    it('Familiare elementale: modificatore di Costituzione', () => {
        const r = getKineticistReminders(make([feat('Elemental Familiar (Kineticist)', 1)], 1, 18));
        expect(r).toMatchObject([{ id: 'elementalFamiliar', value: 4 }]);
    });
    it('Rebirth in Living Stone: PF temporanei 40, 50 dal livello 20', () => {
        const f = feat('Rebirth in Living Stone', 18);
        expect(getKineticistReminders(make([f], 18))[0].value).toBe(40);
        expect(getKineticistReminders(make([f], 20))[0].value).toBe(50);
    });
    it('i talenti sopra il livello corrente non compaiono, ma restano nella lista', () => {
        const ch = make([feat('Kinetic Pinnacle', 20)], 12);
        expect(getKineticistReminders(ch)).toEqual([]);
        expect(getKineticistReminders({ ...ch, level: 20 })).toMatchObject([{ id: 'kineticPinnacle' }]);
    });
    it('Colpo Critico: promemoria per le junction critical scelte alla soglia, non oltre il livello', () => {
        const ch = { ...make([], 5), kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['fire_gate_critical_blast'] } } } as Character;
        expect(getKineticistReminders(ch)).toMatchObject([{ id: 'criticalBlastFire' }]);
        expect(getKineticistReminders({ ...ch, level: 4 })).toEqual([]);
    });
    it('junction di impulso e aura: valori da livello (meta livello, PF temporanei del legno)', () => {
        const ch = { ...make([], 10), kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['metal_gate_impulse_junction'] }, 9: { choice: 'expand_the_portal', junctionIds: ['wood_gate_aura_junction'] } } } as Character;
        const r = getKineticistReminders(ch);
        expect(r).toMatchObject([{ id: 'impulseJunctionMetal', value: 5 }, { id: 'auraJunctionWood', value: 2 }]);
    });
});
