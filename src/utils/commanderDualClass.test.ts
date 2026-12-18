/**
 * Ricontrollo del Comandante come seconda classe (Dual Class, Gamemastery Guide p. 192): CD di classe, folio e tattiche, talenti nella
 * finestra della seconda classe, Shield Block e stendardo. Ogni valore è confrontato col Comandante da solo e con la variante spenta.
 * Il resto sta in martialDualClass.test.ts (tattiche preparate, aura) e nei due oracoli.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getMaxPreparedTactics, getTacticsFolioSize } from './commanderTactics';
import { getCommanderFeats, getMaxSquadmates } from './commanderSimpleFeats';
import { secondaryClassModalView } from './secondaryClassView';
import { getInitiativeSkills } from './initiativeSkill';
import { getAllyOffers } from './allyOffers';
import { setSituationToggle } from './situationalToggles';

const classFeat = (name: string, level: number, slotType: 'class' | 'secondClass'): CharacterFeat => {
    const feat = getFeats().find(f => f.name === name)!;
    return { featId: feat.rawId || feat.id, level, source: 'class', slotType };
};

function solo(level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, id: 'solo-commander', level, classId: getClassIdByName('Commander')!, ...extra });
}

function dual(first: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `${first}-commander`, level,
        classId: getClassIdByName(first)!,
        secondaryClassId: getClassIdByName('Commander')!,
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    });
}

const ownDC = (c: Character) => c.classDCs?.find(d => d.classType === 'Commander');
const shieldBlocks = (c: Character) => {
    const feat = getFeats().find(f => f.name === 'Shield Block')!;
    return c.feats.filter(f => f.featId === feat.id || f.featId === feat.rawId).length;
};

describe('Comandante come seconda classe', () => {
    it.each([1, 9, 19])('livello %i: la CD di classe del Comandante ha caratteristica e grado del Comandante da solo', (level) => {
        const alone = solo(level);
        const dc = ownDC(dual('Fighter', level))!;
        expect(dc.ability).toBe('int');
        expect(dc.proficiency).toBe(alone.classDCProficiency);
        expect(ownDC(dual('Fighter', level, {}, false))).toBeUndefined();
    });

    it('folio e tattiche preparabili: Tactical Expansion nello slot della seconda classe conta come nel Comandante da solo', () => {
        const alone = solo(7, { feats: [classFeat('Tactical Expansion', 2, 'class')] });
        const c = dual('Fighter', 7, { feats: [classFeat('Tactical Expansion', 2, 'secondClass')] });
        expect(getTacticsFolioSize(c)).toBe(getTacticsFolioSize(alone));
        expect(getMaxPreparedTactics(c)).toBe(getMaxPreparedTactics(alone));
        expect(getMaxSquadmates(c)).toBe(Math.max(1, 2 + Math.floor((c.abilityScores.int - 10) / 2)));
    });

    it('la finestra della seconda classe elenca i talenti del Comandante, non quelli della prima classe', () => {
        const feats = [classFeat('Tactical Expansion', 2, 'secondClass'), classFeat('Sudden Charge', 1, 'class')];
        const view = secondaryClassModalView(dual('Fighter', 4, { feats }))!;
        expect(getCommanderFeats(view)).toEqual(['Tactical Expansion']);
    });

    it('Guerriero + Comandante: Shield Block una volta sola', () => {
        expect(shieldBlocks(dual('Fighter', 1))).toBe(1);
        expect(shieldBlocks(dual('Wizard', 1, {}, false))).toBe(0);
    });

    it('lo stendardo si offre agli alleati anche da seconda classe; spento, o con la variante spenta, no', () => {
        const offers = (c: Character) => getAllyOffers(c).map(o => o.key).filter(k => k === 'aura:commander:commanders-banner');
        expect(offers(solo(1))).toHaveLength(1);
        expect(offers(dual('Fighter', 1))).toHaveLength(1);
        expect(offers(recalculateCharacter(setSituationToggle(dual('Fighter', 1), 'commanders-banner', false)))).toEqual([]);
        expect(offers(dual('Fighter', 1, {}, false))).toEqual([]);
    });

    it('dal 3° l\'iniziativa può usare la Conoscenza Bellica; con la variante spenta no', () => {
        const offers = (c: Character) => getInitiativeSkills(c).some(o => o.id === 'warfare-lore');
        expect(offers(dual('Fighter', 3))).toBe(true);
        expect(offers(dual('Fighter', 3, {}, false))).toBe(false);
    });
});
