import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import {
    archetypeGainPanache, archetypeLosePanache, archetypeHasPanache, getArchetypeSummary, getSpeedBonus, getSpeedBonuses,
} from './swashbucklerArchetype';
import { gainPanache } from './swashbucklerPanache';
import { isToggleOn } from './situationalToggles';

/**
 * Swashbuckler Dedication (Player Core 2): «You gain the Panache and Stylish Combatant class features, and you apply the bravado trait to
 * Tumble Through and any actions indicated in your swashbuckler style, allowing you to gain panache.» Chi ha solo la Dedizione ha il panache:
 * `hasPanache` (che guarda la classe Spadaccino) restituiva sempre falso, così anche Swashbuckler's Speed (+3 m con panache, +1,5 m senza) nel riepilogo.
 */
const sheet = (className: string, level: number, featIds: string[], over: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, // la velocità si ricalcola solo con un'ascendenza
        feats: featIds.map((featId, i) => ({ featId, level: i === 0 ? 2 : 8, source: 'archetype' as const })),
        ...over,
    } as unknown as Character);

const DEDICATION = 'swashbuckler-dedication';
const SPEED = 'swashbuckler\'s-speed';

describe('panache della Swashbuckler Dedication (Guerriero con la Dedizione)', () => {
    it('senza panache acceso: falso; col percorso vero della modale (archetypeGainPanache): vero', () => {
        const c = sheet('Fighter', 8, [DEDICATION]);
        expect(archetypeHasPanache(c)).toBe(false);
        const on = archetypeGainPanache(c, 'manual', 'encounter');
        expect(on.swashbucklerPanache?.hasPanache).toBe(true);
        expect(archetypeHasPanache(on)).toBe(true);
        expect(getArchetypeSummary(on).panache.hasPanache).toBe(true);
    });

    it('spegnere il panache (archetypeLosePanache) lo toglie di nuovo', () => {
        const c = sheet('Fighter', 8, [DEDICATION]);
        const off = archetypeLosePanache(archetypeGainPanache(c, 'manual'));
        expect(archetypeHasPanache(off)).toBe(false);
    });

    it('la Dedizione per _id Foundry vale come per slug', () => {
        const c = archetypeGainPanache(sheet('Fighter', 8, [getFeatById(DEDICATION)!.rawId!]), 'manual');
        expect(archetypeHasPanache(c)).toBe(true);
    });

    it('senza la Dedizione il panache non c\'è, anche con uno stato residuo nella scheda (Guerriero puro, o Dedizione sopra il livello)', () => {
        const stale = { swashbucklerPanache: gainPanache(createEmptyCharacter() as Character, 'manual').swashbucklerPanache } as Partial<Character>;
        expect(archetypeHasPanache(sheet('Fighter', 8, [], stale))).toBe(false);
        const above = sheet('Fighter', 1, [DEDICATION], stale); // talento del 2°, personaggio di 1° livello
        expect(archetypeHasPanache(above)).toBe(false);
    });

    it('la scadenza (legacy expiresAt nel passato) vale anche qui', () => {
        const c = sheet('Fighter', 8, [DEDICATION], { swashbucklerPanache: { hasPanache: true, encounterOnly: true, expiresAt: '2000-01-01T00:00:00.000Z' } } as unknown as Partial<Character>);
        expect(archetypeHasPanache(c)).toBe(false);
        const future = sheet('Fighter', 8, [DEDICATION], { swashbucklerPanache: { hasPanache: true, encounterOnly: true, expiresAt: '2999-01-01T00:00:00.000Z' } } as unknown as Partial<Character>);
        expect(archetypeHasPanache(future)).toBe(true);
    });

    it('Swashbuckler\'s Speed nel riepilogo: +10 ft con panache, +5 ft senza (Guerriero con Dedizione e Speed)', () => {
        const c = sheet('Fighter', 8, [DEDICATION, SPEED]);
        expect(getSpeedBonus(c)).toBe(5);
        const on = archetypeGainPanache(c, 'manual');
        expect(getSpeedBonus(on)).toBe(10);
        expect(getSpeedBonuses(on)).toMatchObject({ fromFeat: 10, hasPanache: true });
        expect(getArchetypeSummary(on).bonuses.speedBonus).toBe(10);
    });

    it('la velocità vera della scheda segue lo stesso panache (toggle situazionale «panache» e velocità ricalcolata: +5 senza, +10 con)', () => {
        const c = sheet('Fighter', 8, [DEDICATION, SPEED]);
        const none = sheet('Fighter', 8, [DEDICATION]).speed.land;
        expect(c.speed.land - none).toBe(5);
        const on = recalculateCharacter(archetypeGainPanache(c, 'manual'));
        expect(isToggleOn(on, 'self:effect:panache')).toBe(true);
        expect(on.speed.land - none).toBe(10);
    });

    it('lo Spadaccino di classe funziona come prima', () => {
        const sw = sheet('Swashbuckler', 8, [], { swashbucklerPanache: { hasPanache: true, encounterOnly: true } } as unknown as Partial<Character>);
        expect(archetypeHasPanache(sw)).toBe(true);
    });
});
