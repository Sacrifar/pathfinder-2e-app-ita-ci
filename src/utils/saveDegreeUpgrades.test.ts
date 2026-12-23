import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import type { Character } from '../types/character';
import { getSaveDegreeAdjustments, adjustSaveDegree } from './saveDegreeUpgrades';
import { buildSaveRollDegree, saveRollOutcome } from './saveRollDegree';
import { secondaryClassModalView } from './secondaryClassView';

function make(cls: string, level: number) {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName(cls)!;
    c.level = level;
    return c;
}

describe('save degree upgrades', () => {
    it('Magus Spell-Tempered Body: Fortitude success -> critical success at 15', () => {
        expect(getSaveDegreeAdjustments(make('Magus', 14)).fortitude.successToCriticalSuccess).toBe(false);
        const adj = getSaveDegreeAdjustments(make('Magus', 15)).fortitude;
        expect(adj.successToCriticalSuccess).toBe(true);
        expect(adjustSaveDegree(adj, 2)).toBe(3);
        expect(adjustSaveDegree(adj, 1)).toBe(1);
    });
    it('Summoner Twin Juggernauts: Fortitude upgrade at 11', () => {
        expect(getSaveDegreeAdjustments(make('Summoner', 10)).fortitude.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(make('Summoner', 11)).fortitude.successToCriticalSuccess).toBe(true);
    });
    it('Wizard Prodigious Will: Will success -> critical success at 17', () => {
        expect(getSaveDegreeAdjustments(make('Wizard', 16)).will.successToCriticalSuccess).toBe(false);
        const adj = getSaveDegreeAdjustments(make('Wizard', 17)).will;
        expect(adj.successToCriticalSuccess).toBe(true);
        expect(adj.sources).toContain('Prodigious Will');
        expect(getSaveDegreeAdjustments(make('Wizard', 17)).fortitude.successToCriticalSuccess).toBe(false);
    });
    it('Rogue Resilience at 9; Fighter Bravery is conditional', () => {
        expect(getSaveDegreeAdjustments(make('Rogue', 9)).fortitude.successToCriticalSuccess).toBe(true);
        const f = getSaveDegreeAdjustments(make('Fighter', 3)).will;
        expect(adjustSaveDegree(f, 2)).toBe(f.successToCriticalSuccess ? 3 : 2);
        expect(adjustSaveDegree(f, 2, ['fear'])).toBe(3);
    });
    it('Inventor Churning Mind (Will, 11) and Anvils Hardness (Fortitude, 17)', () => {
        expect(getSaveDegreeAdjustments(make('Inventor', 10)).will.successToCriticalSuccess).toBe(false);
        const will = getSaveDegreeAdjustments(make('Inventor', 11)).will;
        expect(will.successToCriticalSuccess).toBe(true);
        expect(will.sources).toEqual(['Churning Mind']);
        expect(getSaveDegreeAdjustments(make('Inventor', 16)).fortitude.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(make('Inventor', 17)).fortitude.sources).toEqual(["Anvil's Hardness"]);
    });
    it('Champion Sacred Body (Fortitude, 9) and Divine Will (Will, 11)', () => {
        expect(getSaveDegreeAdjustments(make('Champion', 8)).fortitude.successToCriticalSuccess).toBe(false);
        const a = getSaveDegreeAdjustments(make('Champion', 9));
        expect(a.fortitude.successToCriticalSuccess).toBe(true);
        expect(a.fortitude.sources).toContain('Sacred Body');
        expect(a.will.successToCriticalSuccess).toBe(false);
        const b = getSaveDegreeAdjustments(make('Champion', 11));
        expect(b.will.successToCriticalSuccess).toBe(true);
        expect(b.will.sources).toContain('Divine Will');
        expect(b.reflex.successToCriticalSuccess).toBe(false);
    });
    it('legendary saves also lift critical failures', () => {
        const adj = { successToCriticalSuccess: true, criticalFailureToFailure: true, halfDamageOnFailure: true, conditional: [], sources: [] };
        expect(adjustSaveDegree(adj, 0)).toBe(1);
    });
    it('Kineticist: Kinetic Durability (Fortitude 7), Kinetic Quickness (Reflex 11), Greater Durability (15)', () => {
        expect(getSaveDegreeAdjustments(make('Kineticist', 6)).fortitude.successToCriticalSuccess).toBe(false);
        const f7 = getSaveDegreeAdjustments(make('Kineticist', 7)).fortitude;
        expect(f7.successToCriticalSuccess).toBe(true);
        expect(f7.sources).toEqual(['Kinetic Durability']);
        expect(getSaveDegreeAdjustments(make('Kineticist', 10)).reflex.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(make('Kineticist', 11)).reflex.sources).toEqual(['Kinetic Quickness']);
        const f15 = getSaveDegreeAdjustments(make('Kineticist', 15)).fortitude;
        expect(f15.criticalFailureToFailure).toBe(true);
        expect(f15.halfDamageOnFailure).toBe(true);
    });
    it('Exemplar: Mortality Reforged (15) and Unassailable Soul (7), legendary Will at 13', () => {
        expect(getSaveDegreeAdjustments(make('Exemplar', 6)).will.successToCriticalSuccess).toBe(false);
        const will7 = getSaveDegreeAdjustments(make('Exemplar', 7)).will;
        expect(will7.successToCriticalSuccess).toBe(true);
        expect(will7.sources).toContain('Unassailable Soul');
        expect(will7.criticalFailureToFailure).toBe(false);
        expect(getSaveDegreeAdjustments(make('Exemplar', 13)).will.criticalFailureToFailure).toBe(true);
        expect(getSaveDegreeAdjustments(make('Exemplar', 14)).fortitude.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(make('Exemplar', 15)).fortitude.sources).toContain('Mortality Reforged');
    });
});

describe('Druid Wild Willpower', () => {
    it('Will success -> critical success from level 11 (Will master)', () => {
        expect(getSaveDegreeAdjustments(make('Druid', 10)).will.successToCriticalSuccess).toBe(false);
        const adj = getSaveDegreeAdjustments(make('Druid', 11)).will;
        expect(adj.successToCriticalSuccess).toBe(true);
        expect(adj.sources).toEqual(['Wild Willpower']);
        expect(adjustSaveDegree(adj, 2)).toBe(3);
    });
});

describe('Commander save upgrades', () => {
    it('Commanding Will (Will, 11) and Battlefield Intuition (Reflex, 15): success -> critical success', () => {
        expect(getSaveDegreeAdjustments(make('Commander', 10)).will.successToCriticalSuccess).toBe(false);
        const will = getSaveDegreeAdjustments(make('Commander', 11)).will;
        expect(will.successToCriticalSuccess).toBe(true);
        expect(will.sources).toEqual(['Commanding Will']);
        expect(getSaveDegreeAdjustments(make('Commander', 14)).reflex.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(make('Commander', 15)).reflex.sources).toEqual(['Battlefield Intuition']);
        expect(getSaveDegreeAdjustments(make('Commander', 15)).fortitude.successToCriticalSuccess).toBe(false);
    });
});

/** Dual Class (GMG p. 192): «add everything from each class [...] class features»: i miglioramenti di grado di tutte e due le classi */
describe('Dual Class: miglioramenti di grado della seconda classe', () => {
    function dual(first: string, second: string, level: number, on = true): Character {
        const c = make(first, level);
        return { ...c, secondaryClassId: getClassIdByName(second)!, variantRules: { ...c.variantRules, dualClass: on } };
    }

    it('Mago + Ladro livello 9: Riflessi Evasivi e Tenacia del Ladro valgono sul tiro salvezza; spenta la variante no', () => {
        const c = dual('Wizard', 'Rogue', 9);
        const reflex = buildSaveRollDegree(c, 'reflex', []);
        expect(reflex.rules).toEqual([{ label: 'Evasive Reflexes', adjustments: { success: 'to-critical-success' } }]);
        expect(saveRollOutcome({ total: 20, d20: 12, saveRoll: reflex }, 20)).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(getSaveDegreeAdjustments(c).fortitude.sources).toEqual(['Rogue Resilience']);
        const off = dual('Wizard', 'Rogue', 9, false);
        expect(buildSaveRollDegree(off, 'reflex', []).rules).toEqual([]);
        expect(saveRollOutcome({ total: 20, d20: 12, saveRoll: buildSaveRollDegree(off, 'reflex', []) }, 20)).toMatchObject({ degree: 2 });
        expect(getSaveDegreeAdjustments(off).fortitude.successToCriticalSuccess).toBe(false);
    });

    it('ogni classe sul suo risultato: la Tenacia del Ladro si vede accanto a Temprato dalla Battaglia del Guerriero', () => {
        const fort = getSaveDegreeAdjustments(dual('Fighter', 'Rogue', 9)).fortitude;
        expect(fort.successToCriticalSuccess).toBe(true);
        expect(fort.sources).toEqual(['Battle Hardened', 'Rogue Resilience']);
    });

    it('il Coraggio del Guerriero come seconda classe (condizionale, contro la paura)', () => {
        const will = getSaveDegreeAdjustments(dual('Wizard', 'Fighter', 3)).will;
        expect(will.conditional).toEqual([{ condition: 'fear', source: 'Bravery' }]);
        expect(adjustSaveDegree(will, 2, ['fear'])).toBe(3);
    });

    it('dentro la finestra della seconda classe i miglioramenti non si contano due volte', () => {
        const view = secondaryClassModalView(dual('Wizard', 'Rogue', 9))!;
        const adj = getSaveDegreeAdjustments(view);
        expect(adj.reflex.sources).toEqual(['Evasive Reflexes']);
        expect(adj.fortitude.sources).toEqual(['Rogue Resilience']);
    });
});

describe('Runesmith save upgrades', () => {
    it('Runesmith Forged Endurance: Fortitude success -> critical success at 11', () => {
        expect(getSaveDegreeAdjustments(make('Runesmith', 10)).fortitude.successToCriticalSuccess).toBe(false);
        const adj = getSaveDegreeAdjustments(make('Runesmith', 11)).fortitude;
        expect(adj.successToCriticalSuccess).toBe(true);
        expect(adj.sources).toEqual(['Forged Endurance']);
        expect(adjustSaveDegree(adj, 2)).toBe(3);
    });
});
