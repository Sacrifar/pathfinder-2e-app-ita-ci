import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { migrateCharacter } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getStrikeRows } from './printStrikes';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { toggleCombinationMode, toggleWeaponSupport } from './weaponInventory';
import { setSituationToggle } from './situationalToggles';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { armedDamageType } from './optionalRollStore';
import { formatTypedDamageNote } from './classFeatureStrikes';
import { validateProgressions } from '../data/classAbilityProgressions';
import { wieldedWeapons } from './wieldedWeapons';

import { afterEach } from 'vitest';
import { armedStrikeDamage, applyArmedModifiers, clearArmedModifiers, getArmedForScope, previewMissDamageModifier, setArmedModifier, takeHalfOnMissModifier, withoutReplacedDice } from './optionalRollStore';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';

afterEach(clearArmedModifiers);
const options = (c: Character, name: string, key = 'a') => (strike(c, key).view.optionalModifiers ?? []).filter(m => m.source === name || m.source.startsWith(name + ' ('));
const panel = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups);
const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));
function roll(c: Character, key = 'a', factor: 1 | 2 | 3 = 1) {
    const { view: v } = strike(c, key);
    const base = withoutReplacedDice(v.damage, v.extraTypedDice, key, v.diceGroupTypes);
    return armedStrikeDamage('ranged-damage', base.damage.replace(/\s/g, ''), v.existingBonuses?.damage ?? [], key, factor, () => true, true, 'piercing', [], v.fatalDie);
}

import { applyEncounterEndEffects } from './turnEffects';
import { getHandsFree } from './handsFree';
import { resolveWeaponStrike } from './thrownStrike';

describe('Ritocco 1', () => {
    it('R01 shares fundamentals but checks property runes on each usage after reopening', () => {
        for (const cls of ['Gunslinger', 'Fighter', 'Ranger']) {
            const a = { ...held('Triggerbrand'), runes: { potencyRune: 2, strikingRune: 'striking' as const, propertyRunes: ['keen', 'wounding'] } };
            const c = sheet(13, [a, held('Triggerbrand', 'b')], {}, cls);
            const sword = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify({ ...c, equipment: toggleCombinationMode(c.equipment, 'a') }))));
            const shot = { ...sword, equipment: toggleCombinationMode(sword.equipment, 'a') };
            expect(strike(sword).view.critOnNatural).toBe(19);
            expect(row(sword, 'it').persistentNotes.join()).toContain('Ferimento');
            expect.soft(strike(shot).view.critOnNatural).not.toBe(19);
            expect.soft(strike(shot).view.optionalModifiers?.some(m => m.persistentRoll?.damageType === 'bleed')).toBe(false);
            expect.soft(row(shot, 'it').persistentNotes).toEqual([]);
            expect(strike(shot).weaponRunes?.strikingRune).toBe('striking');
            expect(shot.equipment[0].runes).toEqual(a.runes);
            expect(row(sword, 'en', 'b').persistentNotes).toEqual([]);
        }
    });
    it('R02 uses the melee grip on the card and in hand requirements', () => {
        for (const cls of ['Fighter', 'Monk', 'Gunslinger']) {
            for (const name of ['Bow Staff', 'Mikazuki', 'Triggerbrand', 'Gun Sword']) {
                const c = sheet(7, [held(name)], {}, cls);
                const melee = { ...c, equipment: toggleCombinationMode(c.equipment, 'a') };
                const two = name !== 'Triggerbrand';
                expect.soft(getHandsFree(melee), name).toBe(two ? 0 : 1);
                expect.soft(getEquippedStrikeItems(melee, getWeapons()).find(i => i.name === name)?.isTwoHanded, name).toBe(two);
                expect(getHandsFree(c)).toBe(name === 'Gun Sword' ? 0 : 1);
            }
        }
    });
    it('R03 uses granted parry for Living Fortification', () => {
        const c = sheet(3, [held('Arquebus')], { classSpecializationId: 'way_vanguard', feats: [feat('Defensive Armaments', true)] });
        expect(strike(c).weapon.traits).toContain('parry');
        expect.soft(panel(c).some(g => g.toggle === 'living-fortification-parry')).toBe(true);
        expect(ac(recalculateCharacter(setSituationToggle(c, 'living-fortification-parry', true)))).toBe(ac(c) + 2);
    });
    it('R04 direct encounter end clears turn activations and preserves context', () => {
        for (const [weapon, atom] of [['Gauntlet Bow', 'living-fortification-parry'], ['Dueling Pistol', 'living-fortification']]) {
            const c = sheet(3, [held(weapon)], { classSpecializationId: 'way_vanguard' });
            const active = recalculateCharacter({ ...c, activeToggles: [atom, 'hunters-aim', 'incredible-aim', 'snipers-aim', 'change-shape:wolf', 'unknown-custom'] });
            expect(active.activeToggles).toEqual(expect.arrayContaining(['hunters-aim', 'incredible-aim']));
            expect(ac(active)).toBeGreaterThan(ac(c));
            const end = recalculateCharacter(applyEncounterEndEffects(active));
            expect.soft(end.activeToggles).toEqual(['change-shape:wolf', 'unknown-custom']);
            expect.soft(ac(end)).toBe(ac(c));
        }
    });
});

import { resetArmedTickSync, syncArmedTicks } from './armedTickSync';
import { beginWeaponWindow, beginStrike, endAllStrikes, expireTurnStrikeTicks, markStrikeAttackRolled } from './optionalRollStore';
import { getClassFeatureGrantedActionNames } from './featGrantedActions';
afterEach(resetArmedTickSync);
afterEach(endAllStrikes);

function attack(key: string) {
    beginStrike(key);
    applyArmedModifiers('ranged-attack', 0, [], key);
    markStrikeAttackRolled(key);
}

describe('B2037 — cambio di turno a finestra aperta', () => {
    it.each(['Gunslinger', 'Fighter', 'Ranger'])('keeps the reload before attack and before damage for %s', cls => {
        const c = sheet(5, [held('Hand Crossbow', 'a', true), held('Hand Crossbow', 'b')], {
            feats: [feat('Crossbow Crack Shot', cls !== 'Gunslinger')],
        }, cls);
        for (const beforeAttack of [true, false]) {
            const a = setSituationToggle(c, 'crossbow-crack-shot', true);
            syncArmedTicks(a);
            const window = strike(a);
            beginWeaponWindow('a', window.view.optionalModifiers ?? []);
            const spent = spendSingleUseStrikeToggles(a, window.weapon)!;
            syncArmedTicks(spent);
            setArmedModifier(options(a, 'Crossbow Crack Shot')[0], true);
            if (!beforeAttack) attack('a');
            expireTurnStrikeTicks();
            syncArmedTicks(tickTurnEffects(spent));
            if (beforeAttack) attack('a');
            expect(window.range?.incrementFt).toBe(70);
            expect(getArmedForScope('b')).toEqual([]);
            expect.soft(roll(a).formula).toBe(cls === 'Gunslinger' ? '2d6+2+2' : '2d6+2');
            expect(getArmedForScope('a')).toEqual([]);
            endAllStrikes();
        }
    });
});

describe('Ritocco 1 — un solo Colpo', () => {
    it('separa Colpo Preciso sullo stocco da Colpo Fulminante sulla pistola', () => {
        const c = setSituationToggle(sheet(12, [held('Rapier'), held('Dueling Pistol', 'b')], {
            classSpecializationId: 'way_spellshot', secondaryClassId: getClassIdByName('Swashbuckler'),
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            feats: [feat('Fulminating Shot')],
        }), 'self:effect:panache', true);
        const precise = options(c, 'Precise Strike').find(m => m.dice)!;
        const shot = options(c, 'Fulminating Shot', 'b');
        expect(precise).toBeDefined();
        expect(shot).toHaveLength(4);
        setArmedModifier(precise, true, 'a');
        for (const tick of shot) setArmedModifier(tick, true, 'b');
        expect(getArmedForScope('a')).toEqual([precise]);
        expect(getArmedForScope('b')).toEqual([shot[3]]);
        tickTurnEffects(c);
        expect(getArmedForScope('b')).toEqual([]);
        expect(getArmedForScope('a')).toEqual([precise]);
    });

    it('la fine del turno e l’inizio del prossimo hanno scadenze distinte', () => {
        const ward = { ...feat('Energy Ward'), choiceMap: { wardEnergy: 'fire', wardRank: '3' } };
        const c = { ...sheet(12, []), feats: [ward], activeToggles: ['raise-haft', 'self:effect:extravagant-parry', 'living-fortification'] };
        const end = tickTurnEffects(setSituationToggle(c, 'living-fortification-parry', true));
        expect(end.activeToggles).toEqual(['raise-haft', 'self:effect:extravagant-parry']);
        expect(end.feats[0].choiceMap).toEqual(ward.choiceMap);
        const start = applyTurnStartEffects(end);
        expect(start.activeToggles ?? []).toEqual([]);
        expect(start.feats[0].choiceMap).toEqual({});
    });

    it('R05 keeps the tick armed on the card until the damage of this Strike', () => {
        const c = sheet(5, [held('Hand Crossbow', 'a', true), held('Hand Crossbow', 'b')], { feats: [feat('Crossbow Crack Shot')] });
        const a = setSituationToggle(c, 'crossbow-crack-shot', true);
        syncArmedTicks(a);
        setArmedModifier(options(a, 'Crossbow Crack Shot')[0], true);
        beginWeaponWindow('a', strike(a).view.optionalModifiers ?? []);
        const after = spendSingleUseStrikeToggles(a, strike(a).weapon)!;
        syncArmedTicks(after);
        attack('a');
        expect(roll(a).formula).toBe('2d6+2+2');
        expect(getArmedForScope('a')).toEqual([]);
        expect(strike(after).range?.incrementFt).toBe(60);
    });
    it('R06 spends Fulminating Shot even on a miss, on the next eligible weapon', () => {
        const c = sheet(12, [held('Dueling Pistol'), held('Hand Crossbow', 'b')], {
            feats: [feat('Fulminating Shot')], classSpecializationId: 'way_spellshot',
        });
        for (const key of ['a', 'b']) {
            setArmedModifier(options(c, 'Fulminating Shot')[0], true);
            beginWeaponWindow(key, strike(c, key).view.optionalModifiers ?? []);
            attack(key);
            expect.soft(getArmedForScope(key).some(m => m.diceType === 'acid')).toBe(true);
            endAllStrikes();
            beginWeaponWindow('a', strike(c).view.optionalModifiers ?? []);
            expect.soft(roll(c).formula).toBe('1d6+3+1d4');
            endAllStrikes();
        }
    });
    it('R06 damage lasts until the next attack in this window or the end of the turn', () => {
        const c = sheet(12, [held('Dueling Pistol')], { feats: [feat('Fulminating Shot')], classSpecializationId: 'way_spellshot' });
        const tick = options(c, 'Fulminating Shot')[0];
        setArmedModifier(tick, true);
        beginWeaponWindow('a', strike(c).view.optionalModifiers ?? []);
        attack('a');
        attack('a');
        expect(roll(c).formula).toBe('1d6+3+1d4');
        setArmedModifier(tick, true);
        expireTurnStrikeTicks();
        expect(getArmedForScope('a')).toEqual([]);
    });
    it('R07 spends Aim together with the kickback exemption', () => {
        const c = sheet(6, [held('Arquebus')], { feats: [feat("Sniper's Aim", true)], classSpecializationId: 'way_sniper' });
        const aim = recalculateCharacter(setSituationToggle(c, 'snipers-aim', true));
        const first = strike(aim);
        expect(first.view.attackBonus).toBe(row(c).attackBonus + 4);
        const spent = spendSingleUseStrikeToggles(aim, first.weapon) ?? aim;
        expect.soft(row(spent).attackBonus).toBe(row(c).attackBonus);
        const data = { ...first.view, weaponId: first.weapon.id, weaponName: first.weapon.name, isTwoHanded: true,
            isAgile: false, damageType: 'piercing', subsequentAttack: strike(spent).view };
        expect(resolveWeaponStrike(data, 1).attackBonus).toBe(row(c).attackBonus + 4);
        expect(resolveWeaponStrike(data, 1, true).attackBonus).toBe(row(c).attackBonus);
        expect.soft(tickTurnEffects(aim).activeToggles ?? []).not.toContain('snipers-aim');
    });
    it('R09 gives the panel to holders of the initial deed, not just the dedication', () => {
        for (const cls of ['Fighter', 'Alchemist']) {
            const c = sheet(7, [held('Arquebus')], { feats: [
                { ...feat('Gunslinger Dedication', true), choiceMap: { way: 'vanguard' } }, feat('Basic Shooting'), feat("Slinger's Readiness"),
            ] }, cls);
            const reopened = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
            for (const level of [7, 5, 7]) {
                const a = recalculateCharacter({ ...reopened, level });
                expect(getClassFeatureGrantedActionNames(a).has('living fortification')).toBe(level >= 6);
                expect.soft(panel(a).some(g => g.toggle === 'living-fortification')).toBe(level >= 6);
                expect.soft(ac(recalculateCharacter(setSituationToggle(a, 'living-fortification', true)))).toBe(ac(a) + Number(level >= 6));
            }
        }
    });
});

import { it as italian } from '../i18n/it';
it('S3 uses the same Italian name on the Energy Shot note and tick', () => {
    const c = sheet(3, [held('Dueling Pistol')], { classSpecializationId: 'way_spellshot' });
    expect(italian['gunslinger.energyShotNote']).toContain(options(c, 'Energy Shot')[0].sourceIt);
});
it('S1 cannot reload empty-handed or leave a stale activation after removing the weapon', () => {
    const c = sheet(5, [], { feats: [feat('Crossbow Crack Shot')] });
    const atom = 'crossbow-crack-shot';
    expect.soft(panel(c).some(g => g.toggle === atom)).toBe(false);
    const b = recalculateCharacter({ ...setSituationToggle(c, atom, true), equipment: [held('Hand Crossbow', 'b')] });
    expect.soft(strike(b, 'b').range?.incrementFt).toBe(60);
    const a = setSituationToggle({ ...c, equipment: [held('Hand Crossbow'), ...b.equipment] }, atom, true);
    const removed = recalculateCharacter({ ...a, equipment: b.equipment });
    expect.soft(removed.crackShotInstanceId).toBeUndefined();
    expect.soft(removed.activeToggles).not.toContain(atom);
});

describe('Gunslinger actions', () => {
    it('T13 only the reloaded crossbow gets range and damage, even after switching', () => {
        for (const cls of ['Gunslinger', 'Fighter', 'Ranger']) {
            const c = sheet(5, [held('Hand Crossbow', 'a', true), held('Hand Crossbow', 'b')], {
                feats: [feat('Crossbow Crack Shot', cls !== 'Gunslinger')],
            }, cls);
            const toggle = 'crossbow-crack-shot';
            const a = setSituationToggle(c, toggle, true);
            const bonus = (c: Character, key: string) => options(c, 'Crossbow Crack Shot', key).map(m => m.bonus);
            expect(strike(a).range?.incrementFt).toBe(70);
            expect.soft(strike(a, 'b').range?.incrementFt).toBe(60);
            expect(bonus(a, 'a')).toContain(2);
            expect.soft(bonus(a, 'b')).toEqual([]);
            const switched = recalculateCharacter({ ...a, equipment: a.equipment.slice(1) });
            expect.soft(strike(switched, 'b').range?.incrementFt).toBe(60);
            const b = { ...a, crackShotInstanceId: 'b' };
            expect(strike(b).range?.incrementFt).toBe(60);
            expect(bonus(b, 'a')).toEqual([]);
            expect(bonus(b, 'b')).toContain(1);
            expect(spendSingleUseStrikeToggles(b, strike(b).weapon)).toBeNull();
            const spent = spendSingleUseStrikeToggles(b, strike(b, 'b').weapon)!;
            expect(strike(spent, 'b').range?.incrementFt).toBe(60);
        }
    });
    it.each([['Lesser', '1d6'], ['Greater', '2d6'], ['Major', '3d6']])('T11 uses bomb level for %s fire', (grade, dice) => {
        const bomb = { ...held(`Alchemist's Fire (${grade})`, 'bomb'), wielded: undefined, worn: true };
        const c = sheet(4, [held('Dueling Pistol', 'a', true), held('Shortbow', 'b'), bomb], { feats: [feat('Alchemical Shot', grade === 'Major')] });
        const mods = options(c, 'Alchemical Shot');
        expect(mods.find(m => m.persistentRoll)?.persistentRoll).toMatchObject({ base: dice, damageType: 'fire', multiplies: true });
        const fire = mods.find(m => m.setsDamageType === 'fire')!;
        setArmedModifier(fire, true);
        expect(armedDamageType('b')).toBeUndefined();
        expect(armedDamageType('a')).toBe('fire');
        expect(roll(c).formula).toBe('2d6+1d4');
        expect(armedDamageType('a')).toBeUndefined();
        expect(options(c, 'Alchemical Shot', 'b')).toEqual([]);
        expect(options({ ...c, equipment: c.equipment.slice(0, 2) }, 'Alchemical Shot')).toEqual([]);
    });
    it('T5 chosen weapon determines AC until end of first turn', () => {
        const c = sheet(1, [held('Dueling Pistol'), held('Gauntlet Bow', 'b')], { classSpecializationId: 'way_vanguard' });
        const rows = panel(c).filter(g => g.toggle.startsWith('living-fortification'));
        expect(rows).toHaveLength(2);
        const first = recalculateCharacter(setSituationToggle(c, 'living-fortification', true));
        expect(ac(first)).toBe(ac(c) + 1);
        const parry = recalculateCharacter(setSituationToggle(first, 'living-fortification-parry', true));
        expect(ac(parry)).toBe(ac(c) + 2);
        expect(ac({ ...parry, shieldState: { raised: true, currentHp: 10 } })).toBe(ac(c) + 2);
        expect(parry.activeToggles).not.toContain('living-fortification');
        expect(ac(recalculateCharacter(tickTurnEffects(parry)))).toBe(ac(c));
        expect(ac(recalculateCharacter({ ...parry, equipment: [held('Dueling Pistol')] }))).toBe(ac(c));
        expect(ac(recalculateCharacter({ ...parry, classSpecializationId: 'way_sniper' }))).toBe(ac(c));
    });
    it('T6 Vital Shot adds one weapon die, fatal on a critical, bleed separately', () => {
        const c = sheet(9, [held('Dueling Pistol', 'a', true), held('Dagger', 'b')], { classSpecializationId: 'way_sniper' });
        const vital = options(c, 'Vital Shot');
        expect(vital.find(m => m.persistentRoll)?.persistentRoll).toMatchObject({ base: '2d6', damageType: 'bleed', multiplies: true });
        const die = vital.find(m => m.dice)!;
        setArmedModifier(die, true);
        expect(roll(c).formula).toBe('2d6+3+1d4+1d6');
        setArmedModifier(die, true);
        expect(roll(c, 'a', 2).formula).toMatch(/\+1d10$/);
        expect(options(c, 'Vital Shot', 'b')).toHaveLength(0);
        expect(options(recalculateCharacter({ ...c, level: 8 }), 'Vital Shot')).toHaveLength(0);
        expect(options(recalculateCharacter({ ...c, level: 15 }), 'Vital Shot').find(m => m.persistentRoll)?.persistentRoll?.base).toBe('3d6');
    });
    it('T7 Flesh Wound gives one die and only specialization on ordinary failure', () => {
        for (const raw of [false, true]) {
            const c = sheet(12, [held('Hand Crossbow', 'a', true), held('Dueling Pistol', 'b')], { feats: [feat('Flesh Wound', raw)] });
            for (const key of ['a','b']) {
                const [miss] = options(c, 'Flesh Wound', key);
                setArmedModifier(miss, true);
                expect(previewMissDamageModifier('ranged-damage', key, 1)?.dice).toBe('1d6+3');
                expect(takeHalfOnMissModifier('ranged-damage', key, false, true)).toBeUndefined();
                setArmedModifier(miss, true);
                expect(roll(c, key).formula).toBe(key === 'a' ? '2d6+5' : '1d6+3+1d4');
                expect(takeHalfOnMissModifier('ranged-damage', key)?.dice).toBe('1d6+3');
            }
            expect(panel(c).some(g => g.toggle === 'flesh-wound')).toBe(false);
            expect(options(recalculateCharacter({ ...c, level: 11 }), 'Flesh Wound')).toHaveLength(0);
        }
    });
    it('T8 challenge takes the chosen skill rank and stacks as status', () => {
        const name = "Pistolero's Challenge";
        const c = sheet(15, [held('Dueling Pistol', 'a', true)], { feats: [feat(name)], classSpecializationId: 'way_pistolero', pistoleroSkill: 'deception' });
        for (const [rank, bonus] of [['trained', 2], ['master', 3], ['legendary', 4]] as const) {
            const skills = c.skills.map(s => s.name.toLowerCase() === 'deception' ? { ...s, proficiency: rank } : s);
            const mods = options({ ...c, skills }, name);
            const chosen = mods.length === 1 ? mods[0] : mods.find(m => m.name.includes('Deception'))!;
            if (mods.length === 1) expect.soft(chosen.name).toBe(name);
            expect(chosen).toMatchObject({ bonus, bonusType: 'status' });
            mods.forEach(m => setArmedModifier(m, true));
            setArmedModifier(chosen, true);
            expect(getArmedForScope('a')).toHaveLength(1);
            expect(applyArmedModifiers('ranged-damage', 0, [{ selector: 'damage', type: 'status', bonus: 2 }], 'a').modifier).toBe(bonus - 2);
        }
    });
    it('T9 Energy Shot allows one element per weapon', () => {
        const c = sheet(1, [held('Dueling Pistol', 'a', true), held('Hand Crossbow', 'b')], { classSpecializationId: 'way_spellshot' });
        for (const k of ['a', 'b']) options(c, 'Energy Shot', k).forEach(m => setArmedModifier(m, true));
        expect.soft(options(c, 'Energy Shot').every(m => m.sourceIt === 'Colpo di Energia')).toBe(true);
        expect(roll(c).typedExtras).toHaveLength(1);
        expect(roll(c, 'b').typedExtras).toHaveLength(1);
    });
    it('A3 Fulminating Shot has its own exclusive element and progression', () => {
        const name = 'Fulminating Shot';
        for (const raw of [false, true]) {
            let c = sheet(6, [held('Dueling Pistol', 'a', true)], { feats: [feat(name, raw)], classSpecializationId: 'way_spellshot' });
            for (const level of [6, 12, 18, 5, 6]) {
                c = recalculateCharacter({ ...c, level });
                const mods = options(c, name);
                expect(mods).toHaveLength(level < 6 ? 0 : 4);
                if (!mods.length) continue;
                mods.forEach(m => setArmedModifier(m, true));
                setArmedModifier(options(c, 'Energy Shot')[0], true);
                expect(getArmedForScope('a')).toHaveLength(2);
                const result = roll(c);
                expect(result.formula.endsWith('+' + Math.floor(level / 6) + 'd6')).toBe(true);
                expect(result.typedExtras).toHaveLength(1);
            }
        }
    });
    it.each(['Fake Out', 'Cover Fire'])('T12/T18 %s applies only on the chosen ranged roll', name => {
        for (const raw of [false, true]) {
            const c = sheet(2, [held('Dueling Pistol'), held('Hand Crossbow', 'b')], { feats: [feat(name, raw)] });
            const [mod] = options(c, name);
            setArmedModifier(mod, true);
            expect(applyArmedModifiers('ranged-attack', 6, [], 'b').modifier).toBe(6);
            expect(applyArmedModifiers('ranged-attack', 6, [], 'a').modifier).toBe(7);
            expect(applyArmedModifiers('ranged-attack', 6, [], 'a').modifier).toBe(6);
            expect(options(c, name, 'b')[0]).toMatchObject({ bonusType: 'circumstance', bonus: 1 });
            expect(options({ ...c, equipment: [held('Dagger')] }, name)).toHaveLength(0);
        }
    });
    it('T17 Paired Shots can omit the precision of either hit only', () => {
        const c = sheet(4, [held('Dueling Pistol'), held('Hand Crossbow', 'b')], { feats: [feat('Paired Shots')] });
        for (const key of ['a','b']) {
            setArmedModifier(options(c, 'Paired Shots', key)[0], true);
            const armed = getArmedForScope(key);
            const result = roll(c, key);
            expect(result.formula).toBe(key === 'a' ? '1d6' : '1d6+2-2');
            const label = strike(c, key).view.labelTypedDamage;
            expect.soft(formatTypedDamageNote(label, false, 2, armed)).toBe('');
            expect.soft(formatTypedDamageNote(label, true, 2, armed)).toBe('');
            if (key === 'b') expect(formatTypedDamageNote(label, true)).toBe('+4 precision');
            expect(roll(c, key).formula).toBe(key === 'a' ? '1d6+1d4' : '1d6+2');
        }
        expect(options({ ...c, equipment: c.equipment.slice(0, 1) }, 'Paired Shots')).toHaveLength(0);
    });
});

beforeAll(async () => { await loadContentTranslations(); });

function held(name: string, instanceId = 'a', striking = false): EquippedItem {
    const w = getWeapons().find(w => w.name === name)!;
    return { name, instanceId, id: w.id, bulk: w.bulk, wielded: { hands: w.hands === 2 ? 2 : 1 },
        ...(striking && { runes: { potencyRune: 1, strikingRune: 'striking' as const } }) };
}
function sheet(level: number, equipment: EquippedItem[], extra: Partial<Character> = {}, cls = 'Gunslinger') {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, equipment, ...extra });
}
function feat(name: string, raw = false) {
    const f = getFeats().find(f => f.name === name)!;
    return { featId: raw ? f.rawId! : f.id, level: f.level, source: 'class' as const };
}
const row = (c: Character, language: 'en' | 'it' = 'en', key = 'a') => getStrikeRows(c, { language }).find(r => r.key === key)!;
function strike(c: Character, key = 'a') {
    const i = getEquippedStrikeItems(c, getWeapons()).find(i => 'instanceId' in i && i.instanceId === key)!;
    return buildWeaponStrikeViews(c, i.weaponData, i, i.isTwoHanded, () => '');
}

describe('Gunslinger weapons', () => {
    it('T11 uses valid progression levels for bombs', () => {
        expect(validateProgressions().errors.filter(e => e.includes('alchemical-shot-bomb'))).toEqual([]);
    });
    it('T1/T4 projects both usages and a removable support across the catalog', () => {
        const c = sheet(1, []);
        const weapons = getWeapons();
        for (const w of weapons.filter(w => w.meleeUsage || w.traits.includes('kickback'))) {
            const item = { id: w.id, name: w.name, instanceId: 'w', bulk: w.bulk, wielded: { hands: 2 as const } };
            const held = [item];
            if (w.meleeUsage) {
                const melee = toggleCombinationMode(held, 'w');
                const profile = wieldedWeapons(c, weapons, melee)[0].def;
                expect(profile, w.name).toMatchObject({ group: w.meleeUsage.group, range: null, damageType: w.meleeUsage.damage.type,
                    damage: '1' + w.meleeUsage.damage.die, traits: w.meleeUsage.traits ?? [] });
                expect(wieldedWeapons(c, weapons, toggleCombinationMode(melee, 'w'))[0].def).toBe(w);
            }
            if (w.traits.includes('kickback')) {
                const base = { ...c, equipment: held };
                const supported = { ...base, equipment: toggleWeaponSupport(held, 'w') };
                expect(row(supported, 'it', 'w').attackBonus, w.name).toBe(row(base, 'it', 'w').attackBonus + 2);
            }
        }
    });
    it('T1 melee usage keeps the copy, proficiency and runes but changes the Strike', () => {
        for (const cls of ['Gunslinger', 'Fighter', 'Monk']) {
            const c = sheet(1, [held('Triggerbrand'), held('Triggerbrand', 'b', true)], cls === 'Gunslinger' ? { classSpecializationId: 'way_triggerbrand' } : {}, cls);
            const melee = { ...c, equipment: c.equipment.map(i => i.instanceId === 'a' ? { ...i, wielded: { hands: 1 as const, melee: true } } : i) };
            // Fighter and Monk start with a Strength boost in this fixture.
            const str = Math.floor((c.abilityScores.str - 10) / 2);
            const dex = Math.floor((c.abilityScores.dex - 10) / 2);
            const bonus = str ? '+' + str : '';
            expect(row(melee)).toMatchObject({ kind: 'melee', damage: '1d6' + bonus + ' piercing', attackBonus: row(c).attackBonus + Math.max(0, str - dex) });
            expect(strike(melee).weapon).toMatchObject({ group: 'sword', traits: expect.arrayContaining(['finesse', 'versatile-s']) });
            expect(strike(melee).view.damage.replace(/\s/g, '')).toBe('1d6' + bonus);
            expect(strike(melee).view.isRanged).toBe(false);
            expect(row(melee, 'it', 'b').kind).toBe('ranged');
            const switched = { ...melee, equipment: toggleCombinationMode(melee.equipment, 'b') };
            const opened = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(switched))));
            expect(strike(opened, 'b').view.damage.replace(/\s/g, '')).toBe('2d6' + bonus);
            expect(row(opened, 'it', 'b').damage).toContain('2d6' + bonus + ' perforante');
            expect(row({ ...opened, equipment: toggleCombinationMode(opened.equipment, 'a') })).toEqual(row(c));
            expect(row(c).kind).toBe('ranged');
        }
    });
    it('T2 mastery enables the group critical effect even for repeating weapons', () => {
        for (const name of ['Dueling Pistol', 'Hand Crossbow', 'Air Repeater', 'Repeating Hand Crossbow']) {
            const c = sheet(5, [held(name), held('Dagger', 'b')]);
            expect(row(c).critSpecEnabled).toBe(true);
            expect(row(c, 'it').critSpecEffect).toBeTruthy();
            expect(row(c, 'en', 'b').critSpecEnabled).toBe(false);
            expect(row(recalculateCharacter({ ...c, level: 4 })).critSpecEnabled).toBe(false);
            expect(row(recalculateCharacter({ ...c, level: 13 })).critSpecEnabled).toBe(true);
        }
    });
    it('T14 names the precision die in print and in the dice box', () => {
        for (const [level, die] of [[5, '1d4'], [13, '1d6']] as const) {
            const c = sheet(level, [held('Dueling Pistol'), held('Hand Crossbow', 'b')]);
            expect(row(c, 'it').damage).toContain('+' + die + ' precisione');
            expect(row(c).damage).toContain('+' + die + ' precision');
            expect(strike(c).view.extraTypedDice).toContainEqual({ dice: die, damageType: 'precision' });
            expect(row(c, 'it', 'b').damage).toContain(level === 5 ? '+2 precisione' : '+3 precisione');
        }
    });
    it('T4 kickback applies once, ability and aim suppress only the penalty', () => {
        for (const cls of ['Gunslinger', 'Fighter', 'Ranger']) {
            const c = sheet(1, [held('Arquebus')], {}, cls);
            const strong = { ...c, abilityScores: { ...c.abilityScores, str: 14 } };
            expect(row(c).attackBonus).toBe(row(strong).attackBonus - 2);
            expect(strike(c).view.damage.replace(/\s/g, '')).toBe(cls === 'Gunslinger' ? '1d8+1+1d4' : '1d8+1');
            expect(row(strong).damage).toContain('1d8+1');
            expect(row({ ...c, equipment: toggleWeaponSupport(c.equipment, 'a') }).attackBonus).toBe(row(strong).attackBonus);
        }
        const c = sheet(6, [held('Arquebus', 'a', true)], { feats: [feat("Sniper's Aim", true)], classSpecializationId: 'way_sniper' });
        const aim = recalculateCharacter(setSituationToggle(c, 'snipers-aim', true));
        expect(strike(aim).view.attackBonus).toBe(row(c).attackBonus + 4);
        expect(row(aim).damage).toContain('2d8+1');
    });
});
