/**
 * Rilevatori delle famiglie SimpleFeats (monaco, guerriero, druido, ranger, guardiano) e talenti d'archetipo inattivi:
 * un talento reale della classe preso in slot 'archetype' (come farebbe una Dedizione multiclasse) con Archetipo Gratuito spento
 * non conta come posseduto (la voce resta in `feats`: invariante builder); con Archetipo Gratuito acceso conta.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { hasWolfStance, hasPathToPerfection } from './monkSimpleFeats';
import {
    hasExactingStrike, hasLunge, getAllFighterFeats, getFighterFeatsByLevel, countFighterFeatsByLevel,
} from './fighterSimpleFeats';
import {
    hasStormBorn, hasAnimalCompanion, getStormOrderFeats, getUntamedOrderFeats, getDruidFeatCount,
} from './druidSimpleFeats';
import {
    hasHuntersAim, hasFarShot, getFavoredTerrain, getRangerFeatCount, getRangerFeatsByLevel,
} from './rangerSimpleFeats';
import { hasBodyguard, hasShieldWarfare } from './guardianSimpleFeats';

const archetypeFeat = (featId: string, level = 2): CharacterFeat => ({ featId, level, source: 'class', slotType: 'archetype' });
const classFeat = (featId: string, level = 2): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class' });

/** PG con i talenti dati; `freeArchetype` undefined = oggetto `variantRules` senza il flag (equivale a spento). */
const hero = (feats: CharacterFeat[], freeArchetype: boolean | undefined): Character => {
    const base = createEmptyCharacter();
    const variantRules = { ...base.variantRules };
    if (freeArchetype === undefined) delete (variantRules as { freeArchetype?: boolean }).freeArchetype;
    else variantRules.freeArchetype = freeArchetype;
    return { ...base, level: 8, feats, variantRules };
};

describe('SimpleFeats: talento d\'archetipo inattivo (Archetipo Gratuito spento)', () => {
    it('monaco: Wolf Stance / Path to Perfection in slot archetipo', () => {
        const feats = [archetypeFeat('wolf-stance', 1), archetypeFeat('path-to-perfection', 6)];
        const off = hero(feats, false);
        expect(hasWolfStance(off)).toBe(false);
        expect(hasPathToPerfection(off)).toBe(false);
        expect(off.feats).toHaveLength(2);
        const on = hero(feats, true);
        expect(hasWolfStance(on)).toBe(true);
        expect(hasPathToPerfection(on)).toBe(true);
        // Foundry _id come in monkSimpleFeats
        expect(hasWolfStance(hero([archetypeFeat('AN9jY1JVcU20Qdw6', 1)], false))).toBe(false);
        expect(hasWolfStance(hero([archetypeFeat('AN9jY1JVcU20Qdw6', 1)], true))).toBe(true);
        // lo stesso talento in slot di classe resta attivo anche con la variante spenta
        expect(hasWolfStance(hero([classFeat('wolf-stance', 1)], false))).toBe(true);
    });

    it('guerriero: Exacting Strike / Lunge in slot archetipo, anche le liste e i conteggi', () => {
        const feats = [archetypeFeat('exacting-strike', 1), archetypeFeat('lunge', 2)];
        const off = hero(feats, false);
        expect(hasExactingStrike(off)).toBe(false);
        expect(hasLunge(off)).toBe(false);
        expect(getAllFighterFeats(off)).toEqual([]);
        expect(getFighterFeatsByLevel(off, 2)).toEqual([]);
        expect(countFighterFeatsByLevel(off)).toEqual({});
        const on = hero(feats, true);
        expect(hasExactingStrike(on)).toBe(true);
        expect(hasLunge(on)).toBe(true);
        expect(getAllFighterFeats(on)).toEqual(['exacting-strike', 'lunge']);
        expect(getFighterFeatsByLevel(on, 2)).toEqual(['lunge']);
        expect(countFighterFeatsByLevel(on)).toEqual({ 1: 1, 2: 1 });
    });

    it('druido: Storm Born / Animal Companion in slot archetipo, anche le liste d\'ordine e il conteggio', () => {
        const feats = [archetypeFeat('storm-born', 1), archetypeFeat('animal-companion', 1), archetypeFeat('untamed-form', 1)];
        const off = hero(feats, false);
        expect(hasStormBorn(off)).toBe(false);
        expect(hasAnimalCompanion(off)).toBe(false);
        expect(getStormOrderFeats(off)).toEqual([]);
        expect(getUntamedOrderFeats(off)).toEqual([]);
        expect(getDruidFeatCount(off)).toBe(0);
        const on = hero(feats, true);
        expect(hasStormBorn(on)).toBe(true);
        expect(hasAnimalCompanion(on)).toBe(true);
        expect(getStormOrderFeats(on)).toEqual(['storm-born']);
        expect(getUntamedOrderFeats(on)).toEqual(['untamed-form']);
        expect(getDruidFeatCount(on)).toBe(3);
    });

    it('ranger: Hunter\'s Aim / Far Shot in slot archetipo (flag assente = spento), Favored Terrain, conteggi', () => {
        const feats = [archetypeFeat('hunter\'s-aim', 2), archetypeFeat('far-shot', 4)];
        for (const flag of [false, undefined]) {
            const off = hero(feats, flag);
            expect(hasHuntersAim(off)).toBe(false);
            expect(hasFarShot(off)).toBe(false);
            expect(getRangerFeatCount(off)).toBe(0);
            expect(getRangerFeatsByLevel(off, 2)).toEqual([]);
        }
        const on = hero(feats, true);
        expect(hasHuntersAim(on)).toBe(true);
        expect(hasFarShot(on)).toBe(true);
        expect(getRangerFeatCount(on)).toBe(2);
        expect(getRangerFeatsByLevel(on, 4)).toEqual(['far-shot']);

        const terrain: CharacterFeat = { ...archetypeFeat('favored-terrain', 2), choiceMap: { terrain: 'forest' } };
        expect(getFavoredTerrain(hero([terrain], false))).toBeUndefined();
        expect(getFavoredTerrain(hero([terrain], true))).toBe('forest');
        // una voce attiva dello stesso talento basta (Dedizione inattiva + stessa voce in slot di classe)
        expect(hasHuntersAim(hero([archetypeFeat('hunter\'s-aim', 2), classFeat('hunter\'s-aim', 4)], false))).toBe(true);
    });

    it('guardiano: Bodyguard / Shield Warfare in slot archetipo (slug e _id)', () => {
        const feats = [archetypeFeat('bodyguard', 1), archetypeFeat('ixB3oIqCxKwW0VzG', 1)];
        const off = hero(feats, false);
        expect(hasBodyguard(off)).toBe(false);
        expect(hasShieldWarfare(off)).toBe(false);
        const on = hero(feats, true);
        expect(hasBodyguard(on)).toBe(true);
        expect(hasShieldWarfare(on)).toBe(true);
    });

    it('figlio concesso solo da una Dedizione inattiva: inattivo anche lui', () => {
        const child: CharacterFeat = { featId: 'wolf-stance', level: 1, source: 'bonus', slotType: 'archetype', grantedBy: 'monk-dedication' };
        const feats = [archetypeFeat('monk-dedication', 2), child];
        expect(hasWolfStance(hero(feats, false))).toBe(false);
        expect(hasWolfStance(hero(feats, true))).toBe(true);
    });
});
