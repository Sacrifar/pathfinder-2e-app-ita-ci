/**
 * Dual Class (Gamemastery Guide p. 193): "Classes with focus pools get all the Focus Points granted by all of them. These share one focus
 * pool as normal, with the standard cap of 3". La riserva e la Rifocalizzazione di una classe valgono anche quando è la seconda;
 * i recuperi di più fonti non si sommano (vale il più grande).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { hasDruidPrimalFocus } from './druidGaps';
import { hasBondedFocusActive } from './wizardBond';
import { getRefocusGain } from './psychicAmps';
import { getWizardArcaneSchools } from './wizardArcaneSchool';

// The Druid's order and the Wizard's school give the focus spell: without them neither has a focus pool. Same for the Champion's
// devotion spell (no deity here, so Shields of the Spirit is picked: Player Core, the pool holds as many points as focus spells)
const DEVOTION = { championDevotionChoice: 'shields' as const };
const specializationOf = (className: string): string | undefined => {
    if (className === 'Druid') return 'order_storm';
    if (className === 'Wizard') return Object.values(getWizardArcaneSchools()).find(s => s.schoolSpells.initial)!.id;
    return getSpecializationsForClass(getClassIdByName(className)!)[0]?.id;
};

function solo(className: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `solo-${className}`, level,
        classId: getClassIdByName(className)!,
        classSpecializationId: specializationOf(className),
        ...DEVOTION, ...extra,
    });
}

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `${first}-${second}`, level,
        classId: getClassIdByName(first)!,
        classSpecializationId: specializationOf(first),
        secondaryClassId: getClassIdByName(second)!,
        secondaryClassSpecializationId: specializationOf(second),
        variantRules: { ...c.variantRules, dualClass: on },
        ...DEVOTION, ...extra,
    });
}

const classFeat = (slug: string, level: number, slotType: 'class' | 'secondClass'): CharacterFeat => {
    const feat = getFeats().find(f => f.id === slug)!;
    return { featId: feat.rawId || feat.id, level, source: 'class', slotType };
};

describe('Riserva di Focalizzazione dalla seconda classe', () => {
    it.each(['Wizard', 'Druid', 'Psychic', 'Champion'])('Guerriero + %s: i punti della classe da sola; variante spenta, nessuno', (second) => {
        const alone = calculateMaxFocusPoints(solo(second, 5));
        expect(alone).toBeGreaterThan(0);
        const c = dual('Fighter', second, 5);
        expect(calculateMaxFocusPoints(c)).toBe(alone);
        expect(c.spellcasting?.focusPool).toEqual({ current: alone, max: alone });
        expect(calculateMaxFocusPoints(dual('Fighter', second, 5, {}, false))).toBe(0);
    });

    it('Campione + Guerriero resta come il Campione da solo, e Mago + Campione somma i due punti (tetto 3)', () => {
        const champion = calculateMaxFocusPoints(solo('Champion', 5));
        expect(calculateMaxFocusPoints(dual('Champion', 'Fighter', 5))).toBe(champion);
        const wizard = calculateMaxFocusPoints(solo('Wizard', 5));
        expect(calculateMaxFocusPoints(dual('Wizard', 'Champion', 5))).toBe(Math.min(3, wizard + champion));
    });
});

describe('Rifocalizzare dalla seconda classe', () => {
    it('Druido (Primal Focus) come seconda classe: come il Druido da solo; variante spenta no', () => {
        const feats = [classFeat('primal-focus', 12, 'secondClass')];
        expect(hasDruidPrimalFocus(solo('Druid', 12, { feats: [classFeat('primal-focus', 12, 'class')] }))).toBe(true);
        expect(hasDruidPrimalFocus(dual('Fighter', 'Druid', 12, { feats }))).toBe(true);
        expect(hasDruidPrimalFocus(dual('Fighter', 'Druid', 12, { feats }, false))).toBe(false);
    });

    it('Mago (Bonded Focus) come seconda classe: come il Mago da solo; variante spenta no', () => {
        const feats = [classFeat('bonded-focus', 14, 'secondClass')];
        expect(hasBondedFocusActive(solo('Wizard', 14, { feats: [classFeat('bonded-focus', 14, 'class')] }))).toBe(true);
        expect(hasBondedFocusActive(dual('Fighter', 'Wizard', 14, { feats }))).toBe(true);
        expect(hasBondedFocusActive(dual('Fighter', 'Wizard', 14, { feats }, false))).toBe(false);
    });

    const spent = (c: Character): Character => ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 3 } } });

    it('Psichico come seconda classe: 2 punti se spesi solo sugli amp, 1 altrimenti, tutti con Amp Focus', () => {
        const c = spent(dual('Fighter', 'Psychic', 12));
        expect(getRefocusGain(c, true)).toBe(2);
        expect(getRefocusGain(c, false)).toBe(1);
        const amp = spent(dual('Fighter', 'Psychic', 12, { feats: [classFeat('amp-focus', 12, 'secondClass')] }));
        expect(getRefocusGain(amp, false)).toBe(3);
        expect(getRefocusGain(spent(dual('Fighter', 'Psychic', 12, {}, false)), true)).toBe(1);
    });
});
