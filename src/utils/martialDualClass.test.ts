/**
 * Dual Class (Gamemastery Guide p. 192): i sistemi delle classi marziali anche dalla seconda classe, come dalla prima. Combat Flexibility del
 * Guerriero (e la sua riga nel piano), panache e Stylish Tricks dello Spadaccino, Powerful Fist del Monaco, via del Pistolero, Comandante,
 * Guardiano ed Esemplare. Chi scrive (talento temporaneo, panache) scrive sul personaggio: classe, seconda classe e caratteristica chiave restano.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats, getWeapons } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getCombatFlexibilityFeatCount, getEligibleFlexibilityFeats, setTemporaryFeat } from './fighterCombatFlexibility';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { hasPanache } from './swashbucklerPanache';
import { getStylishTricksIncreases } from './swashbucklerStylishTricks';
import { hasPowerfulFist } from './fistStrike';
import { getGunslingerWay, isGunslinger } from './gunslingerWay';
import { isCommander, getMaxPreparedTactics, getAvailableTacticsByLevel } from './commanderTactics';
import { togglePreparedTacticOnCharacter } from './sheetCharacterActions';
import { isGuardian } from './guardianTaunt';
import { isExemplarCharacter } from './exemplarStrikes';
import { getAuraDefaultOnToggles } from './auraDefaultOn';
import { getStrikeOutcomeNoteTicks } from './strikeOutcomeTicks';
import { getSpecializationsForClass } from '../data/classSpecializations';

const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };

function wizardPlus(second: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: `wizard-${second}`, level,
        classId: getClassIdByName('Wizard')!,
        secondaryClassId: getClassIdByName(second)!,
        abilityBoosts: { ...c.abilityBoosts, class: 'int', free: ['str', 'dex', 'con', 'wis'] },
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    });
}
const sameIdentity = (after: Character, before: Character) => {
    expect(after.classId).toBe(before.classId);
    expect(after.secondaryClassId).toBe(before.secondaryClassId);
    expect(after.classKeyAbility).toBe(before.classKeyAbility);
};

describe('Guerriero come seconda classe: Combat Flexibility', () => {
    it('Mago + Guerriero al 9: un talento temporaneo, la riga del piano, il talento scelto sulla scheda una volta; scrive sul personaggio', () => {
        const c = wizardPlus('Fighter', 9);
        expect(getCombatFlexibilityFeatCount(c)).toBe(1);
        expect(getFeaturePlanChoices(c, labels).some(p => p.id === 'fighter-flexibility-0')).toBe(true);
        const feat = getEligibleFlexibilityFeats(c, 0)[0];
        const after = recalculateCharacter(setTemporaryFeat(c, 0, feat.id));
        expect(after.feats.filter(f => f.featId === feat.id || getFeatById(f.featId)?.id === feat.id)).toHaveLength(1);
        sameIdentity(after, c);
        expect(getCombatFlexibilityFeatCount(wizardPlus('Fighter', 9, {}, false))).toBe(0);
    });
});

describe('Spadaccino come seconda classe', () => {
    it('Mago + Spadaccino: la spunta del panache dà il panache; scrive sul personaggio', () => {
        const c = wizardPlus('Swashbuckler', 3);
        const on = recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));
        expect(hasPanache(on)).toBe(true);
        sameIdentity(on, c);
    });

    it('Stylish Tricks al 3: l\'aumento di Acrobazia scelto conta, una volta (sulla scheda: lo stesso grado dello Spadaccino da solo)', () => {
        const c = wizardPlus('Swashbuckler', 3, { swashbucklerStylishTricks: ['Acrobatics'] } as Partial<Character>);
        expect(getStylishTricksIncreases(c)).toEqual([{ skill: 'Acrobatics', level: 3 }]);
        const e = createEmptyCharacter();
        const solo = recalculateCharacter({ ...e, id: 'swash', level: 3, classId: getClassIdByName('Swashbuckler')!, swashbucklerStylishTricks: ['Acrobatics'] } as Character);
        const acrobatics = (x: Character) => x.skills.find(s => s.name === 'Acrobatics')?.proficiency;
        expect(acrobatics(solo)).toBe('expert');
        expect(acrobatics(c)).toBe(acrobatics(solo));
        expect(getStylishTricksIncreases(wizardPlus('Swashbuckler', 3, { swashbucklerStylishTricks: ['Acrobatics'] } as Partial<Character>, false))).toEqual([]);
    });
});

describe('Monaco, Pistolero, Comandante, Guardiano, Esemplare come seconda classe', () => {
    it('Mago + Monaco: Powerful Fist (pugno d6)', () => {
        expect(hasPowerfulFist(wizardPlus('Monk', 1))).toBe(true);
        expect(hasPowerfulFist(wizardPlus('Monk', 1, {}, false))).toBe(false);
    });

    it('Mago + Pistolero (via del cecchino): la via della seconda classe', () => {
        const c = wizardPlus('Gunslinger', 1, { secondaryClassSpecializationId: 'way_sniper' });
        expect(isGunslinger(c)).toBe(true);
        expect(getGunslingerWay(c)?.id).toBe('sniper');
    });

    it('Mago + Comandante: Comandante con le tattiche preparate; Shield Block concesso una volta', () => {
        const id = getAvailableTacticsByLevel(1)[0].id;
        const c = wizardPlus('Commander', 1, { tactics: { known: [id], prepared: [] } });
        expect(isCommander(c)).toBe(true);
        expect(getMaxPreparedTactics(c)).toBeGreaterThan(0);
        // preparare una tattica scrive sul personaggio: classi e caratteristica chiave restano
        const prepared = togglePreparedTacticOnCharacter(c, id)!;
        expect(prepared.tactics?.prepared).toHaveLength(1);
        sameIdentity(prepared, c);
        const shieldBlock = getFeats().find(f => f.name === 'Shield Block')!;
        expect(c.feats.filter(f => f.featId === shieldBlock.id || f.featId === shieldBlock.rawId)).toHaveLength(1);
    });

    it('aure accese di partenza: l\'Aura del Campione e lo Stendardo del Comandante anche dalla seconda classe; spenta no', () => {
        expect(getAuraDefaultOnToggles(wizardPlus('Champion', 1), 'off:')).toContain('self:effect:champions-aura');
        expect(getAuraDefaultOnToggles(wizardPlus('Commander', 1), 'off:')).toContain('commanders-banner');
        expect(getAuraDefaultOnToggles(wizardPlus('Commander', 1, {}, false), 'off:')).not.toContain('commanders-banner');
    });

    it('Mago + Taumaturgo (implemento arma, adepto al 7): la spunta di Interruzione dell\'Implemento sul Colpo', () => {
        const weaponImplement = getSpecializationsForClass(getClassIdByName('Thaumaturge')!).flatMap(t => t.options).find(o => /weapon/i.test(o.name))!.id;
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const ticks = (c: Character) => getStrikeOutcomeNoteTicks({
            ...c, equipment: [{ id: longsword.id, name: longsword.name, bulk: longsword.bulk, instanceId: 'sword', wielded: { hands: 1 } }],
            thaumaturgeImplements: { implements: [], weaponInstanceId: 'sword' },
        }, longsword, { weaponDice: 1, instanceId: 'sword' }).map(m => m.id);
        expect(ticks(wizardPlus('Thaumaturge', 7, { secondaryClassSpecializationId: weaponImplement }))).toContain('strike-implements-interruption');
        expect(ticks(wizardPlus('Thaumaturge', 7, { secondaryClassSpecializationId: weaponImplement }, false))).not.toContain('strike-implements-interruption');
    });

    it('Mago + Guardiano e Mago + Esemplare; spenta no', () => {
        expect(isGuardian(wizardPlus('Guardian', 1))).toBe(true);
        expect(isExemplarCharacter(wizardPlus('Exemplar', 1))).toBe(true);
        expect(isGuardian(wizardPlus('Guardian', 1, {}, false))).toBe(false);
        expect(isExemplarCharacter(wizardPlus('Exemplar', 1, {}, false))).toBe(false);
    });
});
