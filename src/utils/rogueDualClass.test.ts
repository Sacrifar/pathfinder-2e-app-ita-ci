/**
 * Dual Class (Gamemastery Guide p. 192): il Ladro come seconda classe ha il suo Attacco Furtivo, il suo racket (Ladro: Destrezza al danno;
 * Vendicatore: niente Surprise Attack), la specializzazione critica e i promemoria dei suoi talenti, come il Ladro prima classe.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { hasSneakAttack, getCharacterRacket, canUseDexToDamage, getSneakAttackDamageString, hasArchetypeSneakAttack } from './rogueRacket';
import { getSneakAttackStrikeModifiers, getRogueCriticalSpecializationModifiers } from './rogueSneakAttack';
import { getRogueManualStrikeModifiers } from './rogueManualTicks';
import { isAvenger, hasAvengerRacket } from './rogueAvenger';
import { getAdditionalStartingSkills } from './secondClassSkills';
import { hasSurpriseAttack } from './initiativeSkill';
import { checkPrerequisites } from './prereqValidator';
import { setSituationToggle } from './situationalToggles';
import { isHuntingPrey, getRangePenaltyReminders } from './weaponRange';
import { getHuntersEdgeType } from './rangerHuntersEdge';

function fighterRogue(level: number, racket: string, on = true, feats: CharacterFeat[] = []): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: 'fighter-rogue', level,
        classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName('Rogue')!, secondaryClassSpecializationId: racket,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: on },
        feats,
    });
}

const rapier = () => getWeapons().find(w => w.name === 'Rapier')!;
const longbow = () => getWeapons().find(w => w.name === 'Longbow')!;

describe('Ladro come seconda classe', () => {
    it('Guerriero + Ladro (racket del Ladro) al 5: Attacco Furtivo 2d6, racket del Ladro, Destrezza al danno', () => {
        const c = fighterRogue(5, 'racket_thief');
        expect(hasSneakAttack(c)).toBe(true);
        expect(getSneakAttackDamageString(c)).toBe('2d6');
        expect(getSneakAttackStrikeModifiers(c, rapier()).map(m => m.dice)).toEqual(['2d6']);
        expect(getCharacterRacket(c)?.id).toBe('racket_thief');
        expect(canUseDexToDamage(c)).toBe(true);
        // il Ladro della Classe Doppia non è un archetipo: niente dadi da 1d4
        expect(hasArchetypeSneakAttack(c)).toBe(false);
    });

    it('al 5 la specializzazione critica con le armi agili o accurate (Weapon Tricks)', () => {
        expect(getRogueCriticalSpecializationModifiers(fighterRogue(5, 'racket_thief'), rapier()).length).toBeGreaterThan(0);
        expect(getRogueCriticalSpecializationModifiers(fighterRogue(5, 'racket_thief', false), rapier())).toEqual([]);
    });

    it('variante spenta: niente Attacco Furtivo né racket', () => {
        const c = fighterRogue(5, 'racket_thief', false);
        expect(hasSneakAttack(c)).toBe(false);
        expect(getCharacterRacket(c)).toBeNull();
        expect(canUseDexToDamage(c)).toBe(false);
    });

    it('Vendicatore come seconda classe: è Vendicatore e non ha Surprise Attack (lo sostituisce Hunt Prey)', () => {
        const avenger = fighterRogue(1, 'racket_avenger');
        expect(hasAvengerRacket(avenger)).toBe(true);
        // isAvenger chiede di UNA classe: il Guerriero non è Vendicatore (le sue abilità aggiuntive restano le sue)
        expect(isAvenger(avenger)).toBe(false);
        expect(getAdditionalStartingSkills(fighterRogue(1, 'racket_avenger'))).toBe(3);
        expect(hasSurpriseAttack(avenger)).toBe(false);
        expect(hasSurpriseAttack(fighterRogue(1, 'racket_thief'))).toBe(true);
    });

    it('Vendicatore come seconda classe: soddisfa il requisito «Avenger» della dedica; Caccia alla Preda accesa toglie la penalità del 2° incremento, senza Masterful Hunter', () => {
        const avenger = fighterRogue(17, 'racket_avenger');
        const needsAvenger = { level: 1, prerequisites: ['Avenger'] };
        expect(checkPrerequisites(needsAvenger, avenger).met).toBe(true);
        expect(checkPrerequisites(needsAvenger, fighterRogue(17, 'racket_thief')).met).toBe(false);
        const hunting = recalculateCharacter(setSituationToggle(avenger, 'self:effect:hunt-prey', true));
        expect(isHuntingPrey(hunting)).toBe(true);
        expect(getRangePenaltyReminders(hunting, longbow()).map(r => r.id)).not.toContain('masterful-hunter');
    });

    it('Guerriero + Ranger: il vantaggio del cacciatore della seconda classe; Caccia alla Preda come Ranger', () => {
        const c = createEmptyCharacter();
        const ranger = recalculateCharacter({
            ...c, id: 'fighter-ranger', level: 5, classId: getClassIdByName('Fighter')!,
            secondaryClassId: getClassIdByName('Ranger')!, secondaryClassSpecializationId: 'edge_precision',
            variantRules: { ...c.variantRules, dualClass: true },
        });
        expect(getHuntersEdgeType(ranger)).toBe('precision');
        expect(isHuntingPrey(recalculateCharacter(setSituationToggle(ranger, 'self:effect:hunt-prey', true)))).toBe(true);
        expect(getHuntersEdgeType({ ...ranger, variantRules: { ...ranger.variantRules, dualClass: false } })).toBeNull();
    });

    it('Dread Striker preso in uno slot della seconda classe: il promemoria sul Colpo', () => {
        const feat: CharacterFeat = { featId: 'dread-striker', level: 4, source: 'class', slotType: 'secondClass' };
        const c = fighterRogue(5, 'racket_thief', true, [feat]);
        expect(getRogueManualStrikeModifiers(c).map(m => m.id)).toContain('rogue:dread-striker');
    });
});
