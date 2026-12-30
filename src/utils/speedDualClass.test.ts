/**
 * Dual Class (Gamemastery Guide p. 192): le velocità di classe arrivano anche dalla seconda classe. Incredible Movement del Monaco (bonus di stato,
 * senza armatura) e Stylish Combatant / Vivacious Speed dello Spadaccino (bonus di stato; senza panache metà). Due bonus di stato non si sommano:
 * vale il più alto (Player Core, «Stacking»).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getClassSpeedBonus } from './classSpeedBonus';
import { collectSituationalEffects } from './situationalEffects';

function build(first: string, second: string | undefined, level: number, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `${first}-${second ?? 'solo'}`, level,
        // la velocità si ricalcola solo con l'ascendenza
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        classId: getClassIdByName(first)!,
        secondaryClassId: second ? getClassIdByName(second)! : undefined,
        variantRules: { ...c.variantRules, dualClass: on && !!second },
    });
}
const panache = (c: Character) => recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));
const land = (c: Character) => c.speed.land;

describe('velocità di classe con la Classe Doppia', () => {
    it('Guerriero + Monaco al 3, senza armatura: +10 di Incredible Movement, come il Monaco da solo; spenta no', () => {
        expect(getClassSpeedBonus(build('Fighter', 'Monk', 3), false)).toBe(10);
        expect(land(build('Fighter', 'Monk', 3))).toBe(land(build('Fighter', undefined, 3)) + 10);
        expect(land(build('Fighter', 'Monk', 3, false))).toBe(land(build('Fighter', undefined, 3)));
    });

    it('Guerriero + Spadaccino al 3: +5 senza panache, +10 con panache (Vivacious Speed), come lo Spadaccino da solo', () => {
        const dual = build('Fighter', 'Swashbuckler', 3);
        const fighter = land(build('Fighter', undefined, 3));
        expect(land(dual)).toBe(fighter + 5);
        expect(land(panache(dual))).toBe(fighter + 10);
    });

    it('Monaco + Spadaccino al 3 con panache: due bonus di stato, vale il più alto (+10), non la somma', () => {
        const monkSolo = land(build('Monk', undefined, 3));
        expect(land(panache(build('Monk', 'Swashbuckler', 3)))).toBe(monkSolo);
        expect(land(panache(build('Swashbuckler', 'Monk', 3)))).toBe(monkSolo);
    });

    it('pannello situazionale al 7: la spunta del panache mostra +10 (quello che aggiunge alla metà sempre attiva), come per lo Spadaccino da solo', () => {
        const value = (c: Character) => collectSituationalEffects(c)
            .groups.find(g => g.toggle === 'self:effect:panache')?.effects.find(e => e.source.slug === 'stylish-combatant' && e.selectors?.includes('speed'))?.value;
        expect(value(build('Swashbuckler', undefined, 7))).toBe(10);
        expect(value(build('Fighter', 'Swashbuckler', 7))).toBe(10);
    });
});
