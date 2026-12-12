/**
 * Temporary HP of feats and class abilities that are not library effects: they go when the duration their text states is over.
 * «until the start of your next turn» / «for 1 round» at the next turn; a duration in minutes with the long rest.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { applyHarvestBlood } from './bloodragerSpellFeatures';
import { applyPennantOfVictory } from './commanderSimpleFeats';
import { endTimedEffectsOnRest } from './compositionDuration';
import { applyImmortalTechniques } from './monkImmortalTechniques';
import { applyVampiricSpell, applyVoidSiphon } from './necromancerThralls';
import { grantTimedTempHp, reconcileEffectTempHp } from './tempHpFromEffect';
import { applyCombatResetEffects, applyTurnStartEffects } from './turnEffects';

const hero = (temporary = 0): Character => {
    const base = createEmptyCharacter();
    return {
        ...base,
        level: 12,
        abilityScores: { ...base.abilityScores, con: 16 },
        hitPoints: { current: 50, max: 100, temporary },
    };
};

const UNTIL_NEXT_TURN: Array<[string, (c: Character) => Character]> = [
    ['Immortal Techniques («until the start of your next turn»)', applyImmortalTechniques],
    ['Pennant of Victory («until the start of your next turn»)', applyPennantOfVictory],
    ['Void Siphon («for 1 round»)', applyVoidSiphon],
    ['Vivacious Bravado / ikon epithet', c => grantTimedTempHp(c, 15, 'vivacious-bravado', 'turn-start')],
];

const MINUTES: Array<[string, (c: Character) => Character]> = [
    ['Vampiric Spell («for 1 minute»)', c => applyVampiricSpell(c, 30)],
    ['Harvest Blood (1 minute)', applyHarvestBlood],
];

describe('PF temporanei di talenti e capacità: finiscono con la loro durata', () => {
    it.each(UNTIL_NEXT_TURN)('%s: se ne vanno all\'inizio del turno successivo', (_name, apply) => {
        const after = apply(hero());
        expect(after.hitPoints.temporary).toBeGreaterThan(0);
        expect(reconcileEffectTempHp(after).hitPoints.temporary).toBe(after.hitPoints.temporary);
        expect(applyTurnStartEffects(after).hitPoints.temporary).toBe(0);
        expect(applyCombatResetEffects(after).hitPoints.temporary).toBe(0);
        expect(endTimedEffectsOnRest(after).hitPoints.temporary).toBe(0);
    });

    it.each(MINUTES)('%s: restano tra i turni e finiscono col riposo lungo', (_name, apply) => {
        const after = apply(hero());
        expect(after.hitPoints.temporary).toBeGreaterThan(0);
        expect(applyTurnStartEffects(after).hitPoints.temporary).toBe(after.hitPoints.temporary);
        expect(endTimedEffectsOnRest(after).hitPoints.temporary).toBe(0);
    });

    it('la scadenza resta dopo aver salvato e ricaricato la scheda', () => {
        const stored = migrateCharacter(JSON.parse(JSON.stringify(applyPennantOfVictory(hero()))));
        expect(stored.hitPoints.temporary).toBe(40);
        expect(applyTurnStartEffects(stored).hitPoints.temporary).toBe(0);
    });

    it('il valore più alto già presente resta suo: non diventa della nuova fonte e non finisce con lei', () => {
        const typed = hero(50);
        const after = applyPennantOfVictory(typed);
        expect(after).toBe(typed);
        expect(applyTurnStartEffects(after).hitPoints.temporary).toBe(50);
    });

    it('spesi in parte, se ne va solo quello che resta; scritti più alti a mano, non sono più della fonte', () => {
        const after = applyPennantOfVictory(hero());
        const spent = reconcileEffectTempHp({ ...after, hitPoints: { ...after.hitPoints, temporary: 10 } });
        expect(applyTurnStartEffects(spent).hitPoints.temporary).toBe(0);
        const raised = reconcileEffectTempHp({ ...after, hitPoints: { ...after.hitPoints, temporary: 60 } });
        expect(applyTurnStartEffects(raised).hitPoints.temporary).toBe(60);
    });
});
