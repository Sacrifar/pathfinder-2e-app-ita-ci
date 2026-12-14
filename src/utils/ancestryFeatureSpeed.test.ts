/**
 * Le Velocita' date dalle capacita' di stirpe (regola `BaseSpeed`): «Swim» dell'Azarketi, che la scheda non leggeva (audit BE-28 e K16
 * `stirpe:velocita-di-nuoto`). Manuale: Absalom, City of Lost Omens, voce Azarketi: Velocita' 20 piedi, nuoto 30; Azarketi Respiro di
 * Nebbia: terra 25, nuoto 15.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries } from '../data';
import { getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveRules } from './activeRules';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { AQUATIC_COMBAT_EFFECT_ID } from './rangeToggles';

const build = (ancestry: string, heritage?: string, over: Partial<Character> = {}): Character => {
    const a = ancestries.find(x => x.name === ancestry);
    if (!a) throw new Error(`ancestry ${ancestry} not found`);
    const h = heritage ? getHeritages().find(x => x.name === heritage) : undefined;
    if (heritage && !h) throw new Error(`heritage ${heritage} not found`);
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, ancestryId: a.id, heritageId: h?.id, ...over } as Character);
};

const aquatic = (): Partial<Character> => ({ activeEffects: [{ id: 'aq', effectId: AQUATIC_COMBAT_EFFECT_ID }] as Character['activeEffects'] });
const offGuard = (c: Character) => getActiveRules(c, ['FlatModifier']).filter(r => r.source.id === 'aquatic-combat' && r.rule.selector === 'ac');

describe('Velocita\' dalle capacita\' di stirpe', () => {
    it('Azarketi: terra 20 piedi, nuoto 30 piedi', () => {
        const c = build('Azarketi');
        expect(c.speed).toEqual({ land: 20, swim: 30 });
        expect(c.conditionalSpeeds).toBeUndefined();
    });

    it('Azarketi Respiro di Nebbia: terra 25, nuoto 15', () => {
        expect(build('Azarketi', 'Mistbreath Azarketi').speed).toEqual({ land: 25, swim: 15 });
    });

    it('il ricalcolo ripetuto non somma di nuovo', () => {
        const c = build('Azarketi', 'Mistbreath Azarketi');
        expect(recalculateCharacter(c).speed).toEqual({ land: 25, swim: 15 });
    });

    it('le altre stirpi non guadagnano il nuoto, e cambiando stirpe sparisce', () => {
        expect(build('Human').speed.swim).toBeUndefined();
        const human = ancestries.find(a => a.name === 'Human')!;
        expect(recalculateCharacter({ ...build('Azarketi'), ancestryId: human.id }).speed.swim).toBeUndefined();
    });

    it('Combattimento Acquatico: con la Velocita\' di nuoto niente Colto alla Sprovvista, senza si\'', () => {
        expect(offGuard(build('Human', undefined, aquatic()))).toHaveLength(1);
        expect(offGuard(build('Azarketi', undefined, aquatic()))).toHaveLength(0);
    });

    it('nessuna riga nel pannello situazionale: la Velocita\' e\' sempre sua', () => {
        const groups = groupsForPanel(collectSituationalEffects(build('Azarketi')).groups);
        expect(groups.filter(g => JSON.stringify(g).includes('Swim'))).toEqual([]);
    });
});
