import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { getAC } from './sheetStats';
import { getClassIdByName } from '../data/classMetadata';
import { getGrantedFeatIdsForLevel } from '../data/classGrantedFeats';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from './classFeatureStrikes';
import { listOptionalRollModifiers, collectSituationalEffects } from './situationalEffects';
import { criticalNaturalOf, getWeaponDegreeStatics, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { resolveDegree } from './degreeOfSuccess';
import { getSwashbucklerStrikeModifiers, getVivaciousBravadoTempHp, getRevitalizingFinisherTempHp } from './swashbucklerStrike';
import { grantTimedTempHp } from './tempHpFromEffect';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { isRangedWeapon as isRanged } from './pf2e-math';
import { getPreciseStrikeDamage, getPreciseStrikeFinisherDice, getExemplaryFinisherEffect, getSwashbucklerStyle } from './swashbucklerPanache';

const swashId = classes.find(c => c.name === 'Swashbuckler')!.id;
const withPanache = (c: Character) => setSituationToggle(c, 'self:effect:panache', true);
const build = (level: number, extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: swashId, level, ...extra } as Character);

describe('Precise Strike progression (display helpers)', () => {
    it.each([[1, 2], [4, 2], [5, 3], [8, 3], [9, 4], [12, 4], [13, 5], [16, 5], [17, 6], [20, 6]])('level %i gives %i', (level, value) => {
        const c = build(level);
        expect(getPreciseStrikeDamage(c)).toBe(value);
        expect(getPreciseStrikeFinisherDice(c)).toBe(value);
    });
    it('matches the amount the Strike rules apply', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        for (const level of [1, 4, 5, 9]) {
            const c = recalculateCharacter(setSituationToggle(build(level), 'self:effect:panache', true));
            expect(getClassFeatureStrikeDamage(c, rapier).flat.map(f => f.value)).toEqual([getPreciseStrikeDamage(c)]);
        }
    });
});

describe('Flying Blade', () => {
    it('applies Precise Strike to an agile thrown ranged weapon only with the feat', () => {
        const dart = getWeapons().find(w => w.name === 'Dart')!;
        const withFeat = recalculateCharacter(setSituationToggle(build(1, { feats: [{ featId: 'flying-blade', level: 1 } as never] }), 'self:effect:panache', true));
        const without = recalculateCharacter(setSituationToggle(build(1), 'self:effect:panache', true));
        // «entro il primo incremento di gittata» e' una `totm` (bersaglio del momento): non e' mai nel danno fisso (la scheda non sa la distanza),
        // il Colpo Preciso del talento e' una spunta sul tiro con quella condizione (decisione utente, AGENTS.md «Effetti situazionali»)
        expect(getClassFeatureStrikeDamage(withFeat, dart).flat).toEqual([]);
        const tick = getClassFeatureStrikeDamage(withFeat, dart).optional.find(m => m.source === 'Precise Strike' && m.id.endsWith(':flat'));
        expect(tick?.bonus).toBe(2);
        expect(tick?.conditions).toEqual(['target:range-increment:1']);
        expect(getClassFeatureStrikeDamage(without, dart).flat).toEqual([]);
        expect(getClassFeatureStrikeDamage(without, dart).optional.find(m => m.source === 'Precise Strike')).toBeUndefined();
    });

    // Reviewer (sf2-totm): the finisher dice of the dart list the simple alternative only (first range increment), not the branch of a finisher
    // the character does not have (`finisher:twirling-throw` + range increment up to 3), which would read as a joint requirement
    it('the finisher dice tick of a dart lists [finisher, first range increment], also with Twirling Throw taken (no flattened alternative)', () => {
        const dart = getWeapons().find(w => w.name === 'Dart')!;
        const diceTick = (c: Character) => getClassFeatureStrikeDamage(c, dart).optional.find(m => m.source === 'Precise Strike' && m.id.endsWith(':dice'));
        const panache = (feats: unknown[]) => recalculateCharacter(setSituationToggle(build(1, { feats: feats as never }), 'self:effect:panache', true));
        const flying = panache([{ featId: 'flying-blade', level: 1 }]);
        expect(diceTick(flying)?.conditions).toEqual(['finisher', 'target:range-increment:1']);
        const twirling = panache([{ featId: 'flying-blade', level: 1 }, { featId: 'twirling-throw', level: 1 }]);
        // the alternatives of an `or` are not flattened into a joint list: the first admitted branch only, so the tick never reads as «all of these»
        expect(diceTick(twirling)?.conditions).toEqual(['finisher', 'target:range-increment:1']);
    });
});

describe('Rascal style', () => {
    const rascalId = 'XKhg55V7WmpLrvqL';
    it('resolves to Thievery and grants Dirty Trick', () => {
        const c = { classId: getClassIdByName('Swashbuckler'), classSpecializationId: rascalId, feats: [] } as unknown as Character;
        expect(getSwashbucklerStyle(c)?.skill).toBe('thievery');
        expect(getGrantedFeatIdsForLevel(c.classId, rascalId, 1)).toEqual(['dirty-trick']);
    });
    it('Wit grants Bon Mot, Battledancer Fascinating Performance', () => {
        expect(getGrantedFeatIdsForLevel(getClassIdByName('Swashbuckler')!, '4lGhbEjlEoGP4scl', 1)).toEqual(['bon-mot']);
        expect(getGrantedFeatIdsForLevel(getClassIdByName('Swashbuckler')!, '5HoEwzLDJGTCZtFa', 1)).toEqual(['fascinating-performance']);
    });
});

describe('Exemplary Finisher text', () => {
    const at = (spec: string, level = 9) => ({ classId: getClassIdByName('Swashbuckler'), classSpecializationId: spec, level, feats: [] } as unknown as Character);
    it('uses the Player Core 2 effects and is hidden before level 9', () => {
        expect(getExemplaryFinisherEffect(at('B7RMnrHwQHlezlJT'))).toMatch(/double the number of weapon damage dice/);
        expect(getExemplaryFinisherEffect(at('XKhg55V7WmpLrvqL'))).toMatch(/10-foot circumstance penalty/);
        expect(getExemplaryFinisherEffect(at('XKhg55V7WmpLrvqL'), 'it')).toMatch(/-3 m/);
        expect(getExemplaryFinisherEffect(at('B7RMnrHwQHlezlJT', 8))).toBeNull();
    });
});

describe('Elegant Buckler', () => {
    const bucklerId = getShields().find(s => s.name === 'Buckler')!.id;
    const withBuckler = (feats: unknown[], toggles: string[]) => recalculateCharacter({
        ...build(1), feats: feats as never, equippedShield: bucklerId, shieldState: { raised: true, currentHp: 6 }, activeToggles: toggles,
    } as Character);
    const noPenalties = {} as never;
    // LV-07 (QA giro 2): il testo del talento non lascia scelte, il +2 vale sempre col talento e il brocchiere alzato (l'interruttore non serve)
    it('raises the buckler bonus from +1 to +2 with the feat alone (no toggle), never without the feat', () => {
        const base = getAC(withBuckler([], []), noPenalties);
        const feat = [{ featId: 'elegant-buckler', level: 1 }];
        expect(getAC(withBuckler(feat, []), noPenalties)).toBe(base + 1);
        expect(getAC(withBuckler(feat, ['elegant-buckler']), noPenalties)).toBe(base + 1);
        expect(getAC(withBuckler([], ['elegant-buckler']), noPenalties)).toBe(base);
    });
    it('casi limite: brocchiere abbassato, rotto e scudo che non è un brocchiere non cambiano la CA', () => {
        const feat = [{ featId: 'elegant-buckler', level: 1 }];
        const make = (over: Partial<Character>) => recalculateCharacter({ ...build(1), feats: feat as never, equippedShield: bucklerId, shieldState: { raised: true, currentHp: 6 }, ...over } as Character);
        const noFeat = (over: Partial<Character>) => recalculateCharacter({ ...build(1), feats: [] as never, equippedShield: bucklerId, shieldState: { raised: true, currentHp: 6 }, ...over } as Character);
        const lowered = { shieldState: { raised: false, currentHp: 6 } } as Partial<Character>;
        const broken = { shieldState: { raised: true, currentHp: 0 } } as Partial<Character>;
        expect(getAC(make(lowered), noPenalties)).toBe(getAC(noFeat(lowered), noPenalties));
        expect(getAC(make(broken), noPenalties)).toBe(getAC(noFeat(broken), noPenalties));
        const steel = { equippedShield: getShields().find(s => s.name === 'Steel Shield')!.id } as Partial<Character>;
        expect(getAC(make(steel), noPenalties)).toBe(getAC(noFeat(steel), noPenalties));
    });
});

describe('Stylish Combatant (optional bravado bonus)', () => {
    const bravado = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Stylish Combatant' && m.selectors.includes('skill-*'));
    it('offers +1 circumstance on skill checks, +2 from Swashbuckler Expertise (level 9)', () => {
        const low = bravado(build(1));
        expect(low.map(m => m.bonus)).toEqual([1]);
        expect(low[0].conditions).toContain('item:trait:bravado');
        expect(bravado(build(9)).map(m => m.bonus)).toEqual([2]);
    });
});

describe('Stylish Combatant speed label', () => {
    const speedValue = (level: number) => collectSituationalEffects(build(level))
        .groups.find(g => g.toggle === 'self:effect:panache')?.effects.find(e => e.source.slug === 'stylish-combatant' && e.selectors?.includes('speed'))?.value;
    it('shows the extra speed panache adds over the always-on half (+5 at level 3, +10 at levels 7 and 11), not the raw +5 or the total', () => {
        expect(speedValue(3)).toBe(5);
        expect(speedValue(7)).toBe(10);
        expect(speedValue(11)).toBe(10);
    });
});

describe('Gymnast Exemplary Finisher (manual toggle)', () => {
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const gymnast = (level: number) => withPanache(build(level, { classSpecializationId: 'B7RMnrHwQHlezlJT' }));
    it('is offered from level 9 for the Gymnast, as double the weapon dice', () => {
        expect(getSwashbucklerStrikeModifiers(gymnast(8), rapier).some(m => m.id.includes('gymnast'))).toBe(false);
        const [m] = getSwashbucklerStrikeModifiers(gymnast(9), rapier);
        expect(m.bonus).toBe(2);
        expect(m.bonusType).toBe('circumstance');
        expect(getSwashbucklerStrikeModifiers(gymnast(9), rapier, { strikingRune: 'striking' } as never)[0].bonus).toBe(4);
        expect(getSwashbucklerStrikeModifiers(build(9, { classSpecializationId: 'Jgid6Ja6Y879COlN' }), rapier)).toEqual([]);
    });
});

describe('Flamboyant Cruelty and Deadly Grace (optional modifiers)', () => {
    const feat = (slug: string) => [{ featId: slug, level: 1 }] as never;
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const dart = getWeapons().find(w => w.name === 'Dart')!;
    it('offers Flamboyant Cruelty as +2..+6 circumstance damage on melee Strikes only with the feat', () => {
        expect(getSwashbucklerStrikeModifiers(build(2), rapier)).toEqual([]);
        const mods = getSwashbucklerStrikeModifiers(build(2, { feats: feat('flamboyant-cruelty') }), rapier);
        expect(mods.map(m => m.bonus)).toEqual([2, 3, 4, 5, 6]);
        expect(mods.every(m => m.bonusType === 'circumstance')).toBe(true);
        expect(getSwashbucklerStrikeModifiers(build(2, { feats: feat('flamboyant-cruelty') }), dart)).toEqual([]);
    });
    it('offers Deadly Grace as critical-only extra deadly dice (d8 for a weapon without deadly)', () => {
        const c = build(2, { feats: feat('deadly-grace') });
        const agileNoDeadly = getWeapons().find(w => w.traits.includes('agile') && !w.traits.some(t => t.startsWith('deadly')) && !isRanged(w))!;
        // The acquired trait is already on the Strike, never a second set of dice.
        expect(getSwashbucklerStrikeModifiers(c, agileNoDeadly)).toEqual([]);
        const [m] = getSwashbucklerStrikeModifiers(c, rapier);
        expect(m.critical).toBe(true);
        expect(m.dice).toBe('1d8');
        expect(getSwashbucklerStrikeModifiers(build(2), agileNoDeadly)).toEqual([]);
        expect(getSwashbucklerStrikeModifiers(c, getWeapons().find(w => w.name === 'Rapier')!)[0].dice).toBe('1d8');
    });
});

describe('Save degree tooltips (Confident/Assured Evasion, Reinforced Ego)', () => {
    it('upgrade Reflex at 7, add the failure effects at 13, and Will at 17', () => {
        expect(getSaveDegreeAdjustments(build(6)).reflex.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(build(7)).reflex.successToCriticalSuccess).toBe(true);
        expect(getSaveDegreeAdjustments(build(7)).reflex.halfDamageOnFailure).toBe(false);
        const l13 = getSaveDegreeAdjustments(build(13)).reflex;
        expect(l13.criticalFailureToFailure).toBe(true);
        expect(l13.halfDamageOnFailure).toBe(true);
        expect(getSaveDegreeAdjustments(build(16)).will.successToCriticalSuccess).toBe(false);
        expect(getSaveDegreeAdjustments(build(17)).will.successToCriticalSuccess).toBe(true);
    });
});

describe('Keen Flair (natural 19 is a critical success)', () => {
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const statics = (c: Character) => getWeaponDegreeStatics(c, rapier, undefined, false);
    it('applies from level 15 with master proficiency in the weapon, Swashbuckler only: one source for the die flag and the outcome', () => {
        expect(statics(build(14))).toEqual([]);
        expect(criticalNaturalOf(statics(build(14)))).toBeUndefined();
        const l15 = statics(build(15));
        expect(l15).toEqual([{ label: 'Keen Flair', adjustments: { success: 'to-critical-success' }, when: { natural: 19 } }]);
        expect(criticalNaturalOf(l15)).toBe(19);
        // the outcome agrees with the die flag: a 19 that hits is a critical success, a 19 that misses is not
        expect(resolveDegree({ total: 22, natural: 19, dc: 20 }, l15)).toMatchObject({ degree: 3 });
        expect(resolveDegree({ total: 15, natural: 19, dc: 20 }, l15)).toMatchObject({ degree: 1 });
        expect(statics(recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Rogue')!.id, level: 15 } as Character))).toEqual([]);
    });
    it('no tick on the weapon card (always on when the weapon qualifies)', () => {
        const mods = getWeaponOptionalModifiers(build(15), rapier, undefined, undefined, 'w1').filter(m => m.degreeRule);
        expect(mods).toEqual([]);
    });
});

describe('Finisher feats (optional modifiers)', () => {
    const feat = (slug: string) => [{ featId: slug, level: 8 }] as never;
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    it('Combination Finisher offers the reduced MAP (-4, agile -3) for a finisher', () => {
        const mods = getStrikeMapModifiers(withPanache(build(8, { feats: feat('combination-finisher') })), rapier);
        expect(mods.map(m => m.mapPenalty)).toEqual([4]);
        expect(mods[0].conditions).toContain('finisher');
    });
});

describe('Dual/Bleeding Finisher and temporary HP feats', () => {
    const feat = (slug: string) => [{ featId: slug, level: 8 }] as never;
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const shortsword = getWeapons().find(w => w.name === 'Shortsword')!;
    it('Dual Finisher offers -2 on the second Strike only for non-agile weapons', () => {
        const c = withPanache(build(8, { feats: feat('dual-finisher') }));
        expect(getSwashbucklerStrikeModifiers(c, rapier).find(m => m.id === 'swashbuckler:dual-finisher-second')?.bonus).toBe(-2);
        expect(getSwashbucklerStrikeModifiers(c, shortsword).find(m => m.id === 'swashbuckler:dual-finisher-second')).toBeUndefined();
    });
    it('Bleeding Finisher: a persistent bleed roll of the precise strike finisher dice, beside the tick that adds nothing', () => {
        const mods = getSwashbucklerStrikeModifiers(withPanache(build(8, { feats: feat('bleeding-finisher') })), rapier);
        expect(mods.find(x => x.id === 'swashbuckler:bleeding-finisher')).toMatchObject({ bonus: 0 });
        expect(mods.find(x => x.id === 'swashbuckler:bleeding-finisher:bleed')?.persistentRoll).toMatchObject({ base: '3d6', damageType: 'bleed', multiplies: true });
    });
    it('Vivacious Bravado is level + Cha; Revitalizing Finisher half level; temp HP do not stack', () => {
        const c = build(8);
        expect(getVivaciousBravadoTempHp(c)).toBe(8 + Math.floor((c.abilityScores.cha - 10) / 2));
        expect(getRevitalizingFinisherTempHp(build(16))).toBe(8);
        const withTemp = { ...c, hitPoints: { ...c.hitPoints, temporary: 12 } } as Character;
        expect(grantTimedTempHp(withTemp, 10, 'vivacious-bravado', 'turn-start').hitPoints.temporary).toBe(12);
        expect(grantTimedTempHp(c, 10, 'vivacious-bravado', 'turn-start').hitPoints.temporary).toBe(10);
    });
});
