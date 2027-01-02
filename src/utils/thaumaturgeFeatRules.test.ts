import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats, getShields, getWeapons } from '../data/pf2e-loader';
import { getSaveDegreeAdjustments, adjustSaveDegree } from './saveDegreeUpgrades';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { listOptionalRollModifiers } from './situationalEffects';
import { setTomeSkill, getAdeptImplementSlots, getParagonImplement, getThaumaturgeTierLevels, hasParagonBenefit, setAdeptImplement, setParagonImplement, addImplement, removeImplement, getThaumaturgeImplements, getThirdAdeptImplement, setThirdAdeptImplement, setThaumaturgicSkillIncrease } from './thaumaturgeImplement';
import { thaumaturgeImplementTranslations } from '../data/translations';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getChosenClassFeatures } from './classFeatureChoices';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const build = (level: number, featNames: string[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    classId: classes.find(c => c.name === 'Thaumaturge')!.id,
    level,
    ancestryId: ancestries[0].id,
    ...extra,
    feats: featNames.map(n => ({ featId: feat(n).rawId || feat(n).id, level: feat(n).level ?? 1, source: 'class' })),
} as unknown as Character);
const toggle = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));

describe('Thaumaturge feats (audit)', () => {
    it("Implement's Flight gives a fly Speed equal to the land Speed only while an implement is held", () => {
        const c = build(16, ["Implement's Flight"]);
        expect(c.speed.fly).toBeUndefined();
        const held = toggle(c, 'implement-held');
        expect(held.speed.fly).toBe(held.speed.land);
    });

    it('Esoteric Warden: +1 status to AC and saves, +2 on a critical success (no stacking)', () => {
        const c = build(2, ['Esoteric Warden']);
        const bonus = (x: Character, selector: string) => (x.buffs || []).filter(b => b.selector === selector).reduce((n, b) => n + b.bonus, 0);
        expect(bonus(c, 'ac')).toBe(0);
        const on = toggle(c, 'self:effect:esoteric-warden');
        const crit = toggle(on, 'self:effect:esoteric-warden-critical-success');
        expect(bonus(on, 'ac')).toBe(1);
        expect(bonus(on, 'will')).toBe(1);
        expect(bonus(crit, 'ac')).toBe(2);
        expect(bonus(crit, 'reflex')).toBe(2);
    });

    it('Divine Disharmony and Diverse Lore offer optional roll modifiers', () => {
        const dd = listOptionalRollModifiers(build(1, ['Divine Disharmony']));
        expect(dd.some(m => m.bonus === 2)).toBe(true);
        const dl = listOptionalRollModifiers(build(1, ['Diverse Lore']));
        expect(dl.some(m => m.bonus === -2)).toBe(true);
    });

    it('Initiate Benefit (Regalia/Tome): +1 circumstance only with that implement owned and held', () => {
        const withImplement = (id: string) => build(1, [], { thaumaturgeImplements: { implements: [id] } } as Partial<Character>);
        const bonus = (c: Character, selector: string) => (c.buffs || []).filter(b => b.selector === selector).reduce((n, b) => n + b.bonus, 0);
        const regalia = withImplement('regalia');
        expect(bonus(regalia, 'skill-deception')).toBe(0);
        const held = toggle(regalia, 'implement-held');
        expect(bonus(held, 'skill-deception')).toBe(1);
        expect(bonus(held, 'skill-intimidation')).toBe(1);
        expect(bonus(toggle(withImplement('amulet'), 'implement-held'), 'skill-deception')).toBe(0);
        const tome = toggle(withImplement('tome'), 'implement-held');
        expect(listOptionalRollModifiers(tome).some(m => m.bonus === 1 && /tome|Tome/.test(m.source ?? m.name ?? ''))).toBe(true);
    });

    it('Initiate Benefit (Lantern): +1 status to Perception only with lantern held and aura toggle on', () => {
        const base = build(1, [], { thaumaturgeImplements: { implements: ['lantern'] } } as Partial<Character>);
        const perception = (c: Character) => (c.buffs || []).filter(b => b.selector === 'perception').reduce((n, b) => n + b.bonus, 0);
        const held = toggle(base, 'implement-held');
        expect(perception(held)).toBe(0);
        const aura = toggle(held, 'self:effect:lantern-aura');
        expect(perception(aura)).toBe(0);
        expect(listOptionalRollModifiers(aura).some(m => m.selectors.includes('perception') && m.conditions.includes('item:trait:visual') && m.bonus === 1)).toBe(true);
        expect(listOptionalRollModifiers(aura).some(m => m.bonus === 1 && /lantern|Lantern/i.test(m.source ?? m.name ?? ''))).toBe(true);
    });
    it('Exploit Vulnerability: Personal Antithesis adds 2 + half level to Strikes only when toggled on', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const c = build(5, []);
        expect(getClassFeatureStrikeDamage(c, sword).flat.some(f => f.name === 'Exploit Vulnerability')).toBe(false);
        const on = toggle(c, 'self:effect:personal-antithesis');
        expect(getClassFeatureStrikeDamage(on, sword).flat.filter(f => f.name === 'Exploit Vulnerability').map(f => f.value)).toEqual([4]);
        expect(getClassFeatureStrikeDamage(toggle(build(10, []), 'self:effect:personal-antithesis'), sword).flat.find(f => f.name === 'Exploit Vulnerability')?.value).toBe(7);
    });

    it('Adept Benefit (Shield): status bonus to saves against magic = shield AC bonus, only raised and held', () => {
        const shield = getShields().find(s => s.acBonus === 2) ?? getShields()[0];
        const base = build(7, [], { thaumaturgeImplements: { implements: ['shield'] }, equippedShield: shield.id } as Partial<Character>);
        const mods = (c: Character) => listOptionalRollModifiers(c).filter(m => m.bonus === shield.acBonus && /shield/i.test(m.source ?? m.name ?? ''));
        expect(mods(base).length).toBe(0);
        const withRaised = (c: Character) => toggle({ ...c, shieldState: { raised: true } } as Character, 'implement-held');
        const raised = withRaised(base);
        expect(mods(raised).length).toBeGreaterThan(0);
        // below 7th level (Implement Adept) there is no adept benefit
        const low = withRaised(build(6, [], { thaumaturgeImplements: { implements: ['shield'] }, equippedShield: shield.id } as Partial<Character>));
        expect(mods(low).length).toBe(0);
    });

    it('Adept Benefit (Regalia): +2 status damage in the aura (+3 at 11th), toggle only', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const mk = (lvl: number) => build(lvl, [], { thaumaturgeImplements: { implements: ['regalia'] } } as Partial<Character>);
        const value = (c: Character) => getClassFeatureStrikeDamage(c, sword).flat.find(f => f.name === 'Adept Benefit (Regalia)')?.value;
        expect(value(toggle(mk(7), 'implement-held'))).toBeUndefined();
        const on = (lvl: number) => toggle(toggle(mk(lvl), 'implement-held'), 'self:effect:regalia-aura');
        expect(value(on(7))).toBe(2);
        expect(value(on(11))).toBe(3);
    });
    it('Adept Benefit (Regalia): +2 in the social skills needs master proficiency; mental saves get +1 status in the aura', () => {
        const c = toggle(toggle(build(7, [], { thaumaturgeImplements: { implements: ['regalia'] } } as Partial<Character>), 'implement-held'), 'self:effect:regalia-aura');
        const bonus = (selector: string) => (c.buffs || []).filter(b => b.selector === selector).reduce((n, b) => n + b.bonus, 0);
        expect(bonus('skill-deception')).toBe(1);
        expect(listOptionalRollModifiers(c).some(m => m.bonus === 1 && /Regalia/i.test(m.source ?? m.name ?? ''))).toBe(true);
    });
    it('Thaumaturgic Expertise / Mastery: extra skill increase only in Arcana/Nature/Occultism/Religion, from level 9 / 17', () => {
        const rank = (c: Character, n: string) => c.skills.find(s => s.name === n)?.proficiency;
        let c = build(9, []);
        const before = rank(c, 'Arcana');
        c = recalculateCharacter(setThaumaturgicSkillIncrease(c, 0, 'Arcana'));
        expect(rank(c, 'Arcana')).not.toBe(before);
        const bad = recalculateCharacter(setThaumaturgicSkillIncrease(build(9, []), 0, 'Athletics'));
        expect(rank(bad, 'Athletics')).toBe(rank(build(9, []), 'Athletics'));
        const low = recalculateCharacter({ ...c, level: 8 });
        expect(rank(low, 'Arcana')).toBe(before);
    });
    it('Disciplined Mind / Perfected Mind / Earned Resilience: save degree upgrades by level', () => {
        const adj = (lvl: number) => getSaveDegreeAdjustments(build(lvl, []));
        expect(adj(6).will.successToCriticalSuccess).toBe(false);
        expect(adj(7).will.successToCriticalSuccess).toBe(true);
        expect(adj(7).will.sources).toEqual(['Disciplined Mind']);
        expect(adj(7).will.criticalFailureToFailure).toBe(false);
        expect(adj(13).will.criticalFailureToFailure).toBe(true);
        expect(adj(13).will.halfDamageOnFailure).toBe(true);
        expect(adj(13).will.sources).toEqual(['Perfected Mind']);
        expect(adj(14).fortitude.successToCriticalSuccess).toBe(false);
        expect(adj(15).fortitude.successToCriticalSuccess).toBe(true);
        expect(adj(15).fortitude.sources).toEqual(['Earned Resilience']);
        expect(adjustSaveDegree(adj(15).fortitude, 2)).toBe(3);
        expect(adjustSaveDegree(adj(13).will, 0)).toBe(1);
    });

    it('Adept/Paragon tier levels come from the class features (7 / 11 / 17)', () => {
        expect(getThaumaturgeTierLevels()).toEqual({ adept: 7, secondAdept: 11, paragon: 17 });
    });

    it('Adept Benefit follows the chosen implement; unchosen falls back only when unambiguous', () => {
        const names = (c: Character) => getChosenClassFeatures(c).map(f => `${f.name}@${f.level}`).filter(n => /Adept|Paragon/.test(n));
        const two = build(11, [], { thaumaturgeImplements: { implements: ['shield', 'regalia'] } } as Partial<Character>);
        // two implements, nothing chosen: ambiguous, no adept benefit
        expect(names(two)).toEqual([]);
        const chosen = setAdeptImplement(two, 0, 'regalia');
        expect(names(chosen)).toEqual(['Adept Benefit (Regalia)@7', 'Adept Benefit (Shield)@11']);
        // picking the same implement for the other slot moves it
        expect(getAdeptImplementSlots(setAdeptImplement(chosen, 1, 'regalia'))).toEqual([undefined, 'regalia']);
    });

    it('a single implement keeps the adept benefit without an explicit choice', () => {
        const c = build(7, [], { thaumaturgeImplements: { implements: ['tome'] } } as Partial<Character>);
        expect(getAdeptImplementSlots(c)).toEqual(['tome', undefined]);
    });

    it('Implement Paragon is a single choice among the adept implements; choices survive level changes', () => {
        const base = build(17, [], { thaumaturgeImplements: { implements: ['shield', 'regalia', 'tome'] } } as Partial<Character>);
        let c = setAdeptImplement(setAdeptImplement(base, 0, 'shield'), 1, 'regalia');
        expect(getParagonImplement(c)).toBeUndefined();
        // a non-adept implement cannot be the paragon one
        expect(getParagonImplement(setParagonImplement(c, 'tome'))).toBeUndefined();
        c = setParagonImplement(c, 'regalia');
        expect(getParagonImplement(c)).toBe('regalia');
        expect(hasParagonBenefit(c, 'regalia')).toBe(true);
        expect(hasParagonBenefit(c, 'shield')).toBe(false);
        expect(getChosenClassFeatures(c).some(f => f.name === 'Paragon Benefit (Regalia)' && f.level === 17)).toBe(true);
        // lowering the level never deletes the choices
        const low = { ...c, level: 3 } as Character;
        expect(low.thaumaturgeImplements?.adeptImplements).toEqual(['shield', 'regalia']);
        expect(low.thaumaturgeImplements?.paragonImplement).toBe('regalia');
        expect(hasParagonBenefit(low, 'regalia')).toBe(false);
    });

    it('Adept Benefit (Tome): +1 circumstance to attack rolls only with the toggle on and the tome held', () => {
        const attack = (c: Character) => (c.buffs || []).filter(b => b.selector === 'attack').reduce((n, b) => n + b.bonus, 0);
        const mk = (lvl: number, impl: string[]) => build(lvl, [], { thaumaturgeImplements: { implements: impl } } as Partial<Character>);
        const held = toggle(mk(7, ['tome']), 'implement-held');
        expect(attack(held)).toBe(0);
        expect(attack(toggle(held, 'self:effect:tome-adept'))).toBe(1);
        // no adept benefit at level 6, nor when the adept implement is another one
        expect(attack(toggle(toggle(mk(6, ['tome']), 'implement-held'), 'self:effect:tome-adept'))).toBe(0);
        const other = setAdeptImplement(mk(7, ['tome', 'shield']), 0, 'shield');
        expect(attack(toggle(toggle(other, 'implement-held'), 'self:effect:tome-adept'))).toBe(0);
    });

    it('Paragon Benefit (Tome): the Recall Knowledge bonus of the tome goes from +1 to +2', () => {
        const rk = (c: Character) => Math.max(0, ...listOptionalRollModifiers(toggle(c, 'implement-held')).filter(m => /tome/i.test(m.source ?? m.name ?? '')).map(m => m.bonus));
        const base = build(17, [], { thaumaturgeImplements: { implements: ['tome', 'shield', 'regalia'] } } as Partial<Character>);
        const adept = setAdeptImplement(setAdeptImplement(base, 0, 'tome'), 1, 'shield');
        expect(rk(adept)).toBe(1);
        expect(rk(setParagonImplement(adept, 'tome'))).toBe(2);
        expect(rk(setParagonImplement(adept, 'shield'))).toBe(1);
    });

    it('Tome temporary skills: ranks by level, adept and paragon; never lower an existing rank', () => {
        const prof = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
        const pick = (c: Character) => recalculateCharacter(setTomeSkill(setTomeSkill(c, 0, 'Arcana'), 1, 'Society'));
        const mk = (lvl: number) => build(lvl, [], { thaumaturgeImplements: { implements: ['tome'] } } as Partial<Character>);
        const l1 = pick(mk(1));
        expect([prof(l1, 'Arcana'), prof(l1, 'Society')]).toEqual(['trained', 'trained']);
        const l5 = pick(mk(5));
        expect([prof(l5, 'Arcana'), prof(l5, 'Society')]).toEqual(['expert', 'expert']);
        // adept (level 7): first master; second master from level 9
        const l7 = pick(mk(7));
        expect([prof(l7, 'Arcana'), prof(l7, 'Society')]).toEqual(['master', 'expert']);
        const l9 = pick(mk(9));
        expect([prof(l9, 'Arcana'), prof(l9, 'Society')]).toEqual(['master', 'master']);
        // another implement than the tome: no temporary skills
        expect(prof(pick(build(5, [], { thaumaturgeImplements: { implements: ['shield'] } } as Partial<Character>)), 'Society')).toBe('untrained');
    });

    it('Second/Third Implement: extra implements stored, capped by level and kept when the level drops', () => {
        let c = build(15, [], { thaumaturgeImplements: { implements: [] } });
        c = addImplement(addImplement(c, 'tome'), 'mirror');
        expect(c.thaumaturgeImplements?.implements).toEqual(['tome', 'mirror']);
        expect(getThaumaturgeImplements(c)).toEqual(['tome', 'mirror']);
        const low = { ...c, level: 1 };
        expect(getThaumaturgeImplements(low)).toEqual(['tome']);
        expect(low.thaumaturgeImplements?.implements).toEqual(['tome', 'mirror']);
        expect(addImplement(low, 'bell')).toBe(low);
        expect(removeImplement(c, 'mirror').thaumaturgeImplements?.implements).toEqual(['tome']);
    });

    it('Intense Implement: third adept benefit goes to the implement without a first/second adept benefit', () => {
        let c = build(18, ['Intense Implement'], { thaumaturgeImplements: { implements: ['tome', 'mirror', 'bell'], adeptImplements: ['tome', 'mirror'] } });
        expect(getThirdAdeptImplement(c)).toBe('bell');
        c = setThirdAdeptImplement(c, 'bell');
        expect(getChosenClassFeatures(c).some(f => f.name === 'Adept Benefit (Bell)' && f.level === 18)).toBe(true);
        expect(getThirdAdeptImplement(build(18, [], { thaumaturgeImplements: { implements: ['tome', 'mirror', 'bell'] } }))).toBeUndefined();
    });

    it('Initiate Benefit (Shield): Shield Block is granted with the shield implement and removed without it', () => {
        const c = build(5, [], { thaumaturgeImplements: { implements: ['shield'] } });
        expect(c.feats.some(f => f.featId === 'shield-block')).toBe(true);
        const without = recalculateCharacter({ ...c, thaumaturgeImplements: { implements: ['tome'] } });
        expect(without.feats.some(f => f.featId === 'shield-block')).toBe(false);
    });

    it('il selettore del primo implemento offre tutti gli 11 implementi, Shield incluso, e concede Shield Block', () => {
        const opts = getSpecializationsForClass(classes.find(c => c.name === 'Thaumaturge')!.id)[0].options;
        expect(opts).toHaveLength(11);
        const shield = opts.find(o => o.name === 'Shield')!;
        expect(shield).toBeTruthy();
        expect(thaumaturgeImplementTranslations.Shield.nameIt).toBe('Scudo');
        const c = build(1, [], { classSpecializationId: shield.id } as Partial<Character>);
        expect(getThaumaturgeImplements(c)).toEqual(['shield']);
        expect(c.feats.some(f => f.featId === 'shield-block')).toBe(true);
    });
});

describe('Implementi Thaumaturge: nomi italiani nel selettore', () => {
    it('tutte le opzioni hanno un nome italiano, coerente con translations.ts', () => {
        const opts = getSpecializationsForClass(classes.find(c => c.name === 'Thaumaturge')!.id)[0].options;
        for (const o of opts) {
            expect(o.nameIt, o.name).toBeTruthy();
            expect(o.nameIt).not.toBe(o.name === 'Regalia' ? '' : o.name);
            const tr = thaumaturgeImplementTranslations[o.name];
            if (tr) expect(o.nameIt).toBe(tr.nameIt);
        }
    });
});
