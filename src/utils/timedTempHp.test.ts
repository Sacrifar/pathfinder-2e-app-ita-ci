/**
 * Temporary HP of feats and class abilities that are not library effects: they go when the duration their text states is over.
 * «until the start of your next turn» / «for 1 round» at the next turn; «for 1 minute» after 10 rounds or with the encounter; an
 * «encounter» duration with the encounter. The long rest ends them all.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { applyHarvestBlood } from './bloodragerSpellFeatures';
import { applyPennantOfVictory } from './commanderSimpleFeats';
import { endTimedEffectsOnRest } from './compositionDuration';
import { applyImmortalTechniques } from './monkImmortalTechniques';
import { applyVampiricSpell, applyVoidSiphon } from './necromancerThralls';
import { grantTimedTempHp, reconcileEffectTempHp } from './tempHpFromEffect';
import { applyRevitalizingFinisher } from './swashbucklerStrike';
import { applyCombatResetEffects, applyEncounterEndEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';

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
const turns = (c: Character, n: number): Character => (n ? turns(applyTurnStartEffects(c), n - 1) : c);

describe('PF temporanei di talenti e capacità: finiscono con la loro durata', () => {
    it.each(UNTIL_NEXT_TURN)('%s: se ne vanno all\'inizio del turno successivo', (_name, apply) => {
        const after = apply(hero());
        expect(after.hitPoints.temporary).toBeGreaterThan(0);
        expect(reconcileEffectTempHp(after).hitPoints.temporary).toBe(after.hitPoints.temporary);
        expect(applyTurnStartEffects(after).hitPoints.temporary).toBe(0);
        expect(applyCombatResetEffects(after).hitPoints.temporary).toBe(0);
        expect(endTimedEffectsOnRest(after).hitPoints.temporary).toBe(0);
    });

    it.each(MINUTES)('%s: 10 round, o fino alla fine dello scontro dopo un tuo turno', (_name, apply) => {
        const after = apply(hero());
        expect(after.hitPoints.temporary).toBeGreaterThan(0);
        expect(turns(after, 9).hitPoints.temporary).toBe(after.hitPoints.temporary);
        expect(turns(after, 10).hitPoints.temporary).toBe(0);
        for (const end of [applyCombatResetEffects, applyEncounterEndEffects]) {
            // Presi per prepararsi, prima di un tuo turno: restano
            expect(end(after).hitPoints.temporary).toBe(after.hitPoints.temporary);
            for (const turn of [applyTurnStartEffects, tickTurnEffects]) expect(end(turn(after)).hitPoints.temporary).toBe(0);
        }
        const stored = migrateCharacter(JSON.parse(JSON.stringify(tickTurnEffects(after))));
        expect(applyCombatResetEffects(stored).hitPoints.temporary).toBe(0);
        // Ripresa la capacità, è una riserva nuova che non ha ancora visto un turno
        const again = apply(tickTurnEffects(after));
        expect(applyCombatResetEffects(again).hitPoints.temporary).toBe(again.hitPoints.temporary);
        expect(endTimedEffectsOnRest(after).hitPoints.temporary).toBe(0);
    });

    it('Revitalizing Finisher (effetto «encounter»): resta per tutto lo scontro e finisce con esso', () => {
        const after = applyRevitalizingFinisher(hero());
        expect(after.hitPoints.temporary).toBe(6);
        expect(turns(after, 12).hitPoints.temporary).toBe(6);
        expect(applyCombatResetEffects(after).hitPoints.temporary).toBe(0);
        expect(endTimedEffectsOnRest(after).hitPoints.temporary).toBe(0);
    });

    it('riusata la capacità con la riserva ancora piena, il minuto riparte', () => {
        const again = applyHarvestBlood(turns(applyHarvestBlood(hero()), 5));
        expect(turns(again, 9).hitPoints.temporary).toBe(3);
        expect(turns(again, 10).hitPoints.temporary).toBe(0);
    });

    it('il conto dei round resta dopo aver salvato e ricaricato la scheda', () => {
        const stored = migrateCharacter(JSON.parse(JSON.stringify(turns(applyVampiricSpell(hero(), 30), 4))));
        expect(turns(stored, 5).hitPoints.temporary).toBe(15);
        expect(turns(stored, 6).hitPoints.temporary).toBe(0);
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
