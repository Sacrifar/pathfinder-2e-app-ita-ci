/**
 * Materiali dei Colpi concessi, da regole `AdjustStrike` (materials, add) la cui `definition` nomina il Colpo (lotto C4, passo 3).
 * Numeri dal testo/regole del talento: Slag May (1° livello) da' l'artiglio `slag-may-claw` 1d6 tagliente e un'AdjustStrike che lo fa di ferro freddo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { alterStrike } from './grantedStrikeAlterations';
import { getActiveRules } from './activeRules';

const build = (featNames: string[]): Character => {
    const feats = featNames.map(name => {
        const f = getFeats().find(x => x.name === name);
        if (!f) throw new Error(`feat ${name} not found`);
        return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
    });
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 16, feats } as unknown as Character);
};

describe('materiali dei Colpi concessi da AdjustStrike con la definizione che nomina il Colpo', () => {
    it('Slag May: l\'artiglio e\' di ferro freddo', () => {
        const claw = getRuleGrantedStrikes(build(['Slag May'])).find(w => w.id === 'granted-slag-may-claw');
        expect(claw).toBeTruthy();
        expect(claw!.materials).toEqual(['cold-iron']);
    });

    it('senza il talento il Colpo non esiste e nessun altro Colpo prende il materiale', () => {
        const none = getRuleGrantedStrikes(build([]));
        expect(none.some(w => (w.materials ?? []).includes('cold-iron'))).toBe(false);
    });

    it('alterStrike: stonestrike con Ore Fists prende ferro freddo e argento, con Adamantine Fists anche adamantio; un altro Colpo nulla', () => {
        const c = build(['Ore Fists', 'Adamantine Fists']);
        const rules = getActiveRules(c, ['ItemAlteration', 'DamageDice', 'AdjustStrike']);
        const stone = { id: 'granted-x-stonestrike', name: 'Stonestrike', group: 'brawling', category: 'unarmed', traits: ['unarmed'], damage: '1d6', damageType: 'bludgeoning', range: null } as never;
        const claw = { id: 'granted-x-claw', name: 'Claw', group: 'brawling', category: 'unarmed', traits: ['unarmed'], damage: '1d4', damageType: 'slashing', range: null } as never;
        const facts = {} as never;
        expect(alterStrike(stone, 'stonestrike', new Set(), rules, facts).materials).toEqual(expect.arrayContaining(['cold-iron', 'silver', 'adamantine']));
        expect(alterStrike(claw, 'claw', new Set(), rules, facts).materials ?? []).toEqual([]);
    });
});
