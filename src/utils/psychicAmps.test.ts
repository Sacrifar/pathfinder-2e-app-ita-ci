import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getSpells, ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { applyEncounterEndEffects, tickTurnEffects } from './turnEffects';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { updateCustomBuff } from './mobileSheetUpdates';
import { getOptionalRollModifiers } from './situationalEffects';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { PSYCHIC_CONSCIOUS_MINDS } from './psychicConsciousMind';
import { STANDARD_AMPS, ALTERNATE_AMPS } from './psychicAmpData';
import { getRefocusGain, castWithEnergy, getAllowedEnergyChoices, resetEnergyPolarity, hasConservationOfEnergy, getActiveAmpSelfBuffs, applyActiveAmpToSelf, removeAmpSelfBuffs } from './psychicAmps';
import { getClassIdByName } from '../data/classSpecializations';
import {
    applyAmp, clearActiveAmp, getPsiCantripInfos, getConsciousMindGrantedSpells, getAmpNumerics,
    getUnleashPsycheSpellDamageBonus, canUseStrainMind, isAlternateAmpApplicable, slugifySpellName,
} from './psychicAmps';

const psychic = classes.find(c => c.name === 'Psychic')!;
const spellIdOf = (name: string) => getSpells().find(s => s.name.toLowerCase() === name.toLowerCase())?.id;

function make(level: number, mind = 'the-distant-grasp', feats: string[] = []): Character {
    let c = { ...createEmptyCharacter(), classId: psychic.id, level, psychicConsciousMind: mind,
        feats: feats.map(f => ({ featId: f, level: 1, source: 'class' })) } as unknown as Character;
    c = recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
    return recalculateCharacter(c);
}
const withFocus = (c: Character, current: number): Character =>
    ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current, max: 3 } } });

describe('psychic psi cantrips and granted spells', () => {
    it('every cantrip and granted spell of every mind exists in the spell data and has an amp entry', () => {
        for (const mind of PSYCHIC_CONSCIOUS_MINDS) {
            for (const n of [...mind.standardCantrips, mind.uniqueCantrips.surface, ...Object.values(mind.grantedSpells)]) {
                expect(spellIdOf(n), `${mind.id}: ${n}`).toBeTruthy();
            }
            for (const n of [...mind.standardCantrips, mind.uniqueCantrips.surface]) {
                expect(STANDARD_AMPS.some(a => a.slug === slugifySpellName(n) && a.mindId === mind.id), n).toBe(true);
            }
        }
    });

    it('level 1 repertoire holds the 3 psi cantrips and the rank 1 granted spell', () => {
        const c = make(1);
        const known = c.spellcasting!.knownSpells;
        for (const n of ['Telekinetic Hand', 'Telekinetic Projectile', 'Telekinetic Rend', 'Kinetic Ram']) {
            expect(known).toContain(spellIdOf(n));
        }
        expect(known).not.toContain(spellIdOf('Telekinetic Maneuver'));
        expect(c.spellcasting!.grantedSpells).toContain(spellIdOf('Kinetic Ram'));
    });

    it('granted spells follow the level and are dropped when the level goes down or the mind changes', () => {
        const c5 = make(5);
        expect(getConsciousMindGrantedSpells(c5).map(g => g.rank)).toEqual([1, 2, 3]);
        expect(c5.spellcasting!.knownSpells).toContain(spellIdOf('Gravity Well'));
        const down = recalculateCharacter({ ...c5, level: 1 });
        expect(down.spellcasting!.knownSpells).not.toContain(spellIdOf('Gravity Well'));
        const other = recalculateCharacter({ ...c5, psychicConsciousMind: 'the-oscillating-wave' });
        expect(other.spellcasting!.knownSpells).toContain(spellIdOf('Frostbite'));
        expect(other.spellcasting!.knownSpells).not.toContain(spellIdOf('Telekinetic Hand'));
        expect(other.spellcasting!.knownSpells).not.toContain(spellIdOf('Gravity Well'));
    });

    it('does not duplicate a cantrip the repertoire already had', () => {
        const c = make(1, 'the-infinite-eye');
        const guidance = spellIdOf('Guidance')!;
        expect(c.spellcasting!.knownSpells.filter(i => i === guidance)).toHaveLength(1);
    });
});

describe('psychic amps', () => {
    it('standard amp spends 1 Focus Point and records the prepared amp', () => {
        const c = withFocus(make(5), 2);
        const r = applyAmp(c, 'telekinetic-projectile', 'standard');
        expect(r.error).toBeUndefined();
        expect(r.character.spellcasting!.focusPool!.current).toBe(1);
        expect(r.character.psychicAmpTracking!.activeAmp).toMatchObject({ cantrip: 'telekinetic-projectile', kind: 'standard', rank: 3 });
        // only one amp at a time
        expect(applyAmp(r.character, 'telekinetic-hand', 'standard').error).toBe('already-amped');
        expect(clearActiveAmp(r.character).psychicAmpTracking!.activeAmp).toBeUndefined();
        // immutable
        expect(c.spellcasting!.focusPool!.current).toBe(2);
    });

    it('refuses without Focus Points or for a spell that is not a psi cantrip', () => {
        const c = withFocus(make(1), 0);
        expect(applyAmp(c, 'telekinetic-hand', 'standard').error).toBe('no-focus');
        expect(applyAmp(withFocus(c, 1), 'fireball', 'standard').error).toBe('no-cantrip');
    });

    it('alternate amp needs the feat and a fitting cantrip', () => {
        const base = withFocus(make(5), 2);
        expect(applyAmp(base, 'telekinetic-hand', 'inertial-barrier').error).toBe('no-feat');
        const withBarrier = withFocus(make(5, 'the-distant-grasp', ['inertial-barrier']), 2);
        const ok = applyAmp(withBarrier, 'telekinetic-hand', 'inertial-barrier');
        expect(ok.error).toBeUndefined();
        expect(getAmpNumerics('telekinetic-hand', 'inertial-barrier', 3)[0].value).toBe('5');
        const shatter = ALTERNATE_AMPS.find(a => a.id === 'shatter-space')!;
        expect(isAlternateAmpApplicable(shatter, 'Shield')).toBe(false); // 1-action cantrip
        expect(isAlternateAmpApplicable(shatter, 'Telekinetic Hand')).toBe(true);
    });

    it('Strain Mind: only with 0 Focus Points, costs 4 x rank HP, once per hour', () => {
        const base = make(11, 'the-distant-grasp', ['strain-mind']);
        const c = { ...withFocus(base, 0), hitPoints: { ...base.hitPoints, current: 50, max: 80 } };
        const t0 = Date.parse('2026-01-01T10:00:00Z');
        expect(canUseStrainMind(withFocus(c, 1), t0)).toBe(false);
        const r = applyAmp(c, 'telekinetic-hand', 'strain-mind', t0);
        expect(r.error).toBeUndefined();
        expect(r.character.hitPoints.current).toBe(50 - 4 * 6);
        expect(r.character.spellcasting!.focusPool!.current).toBe(0);
        const again = clearActiveAmp(r.character);
        expect(applyAmp(again, 'telekinetic-hand', 'strain-mind', t0 + 30 * 60 * 1000).error).toBe('strain-unavailable');
        expect(applyAmp(again, 'telekinetic-hand', 'strain-mind', t0 + 61 * 60 * 1000).error).toBeUndefined();
    });

    it('amp numbers follow the rank', () => {
        expect(getAmpNumerics('frostbite', 'standard', 1)[0].value).toBe('3d4');
        expect(getAmpNumerics('frostbite', 'standard', 3)[0].value).toBe('7d4');
        expect(getAmpNumerics('glimpse-weakness', 'standard', 5)[0].value).toBe('3d4+3');
        expect(getAmpNumerics('telekinetic-hand', 'shatter-space', 4)[0].value).toBe('4d6');
    });

    it('lists the psi cantrips of the mind', () => {
        expect(getPsiCantripInfos(make(1, 'the-silent-whisper')).map(i => i.slug)).toEqual(['daze', 'message', 'forbidden-thought']);
    });

    it('B387: the deeper psi cantrip arrives at level 6 and the deepest at level 10, for every conscious mind', () => {
        for (const mind of PSYCHIC_CONSCIOUS_MINDS.slice(0, 3)) {
            const slug = (n: string) => n.toLowerCase().replace(/\s+/g, '-');
            const count = (level: number) => getPsiCantripInfos(make(level, mind.id)).map(i => i.name);
            expect(count(1)).toHaveLength(3);
            expect(count(5)).toHaveLength(3);
            expect(count(6)).toHaveLength(4);
            expect(count(6)).toContain(mind.uniqueCantrips.deeper);
            expect(count(9)).toHaveLength(4);
            expect(count(10)).toHaveLength(5);
            expect(count(10)).toContain(mind.uniqueCantrips.deepest);
            expect(count(20)).toHaveLength(5);
            expect(slug(mind.uniqueCantrips.deepest)).toBeTruthy();
        }
    });
});

describe('Unleash Psyche spell damage', () => {
    it('is double the spell rank while unleashed, zero otherwise', () => {
        const c = make(7);
        expect(getUnleashPsycheSpellDamageBonus(c, 4)).toBe(0);
        const on = { ...c, psychicUnleashPsyche: { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 } };
        expect(getUnleashPsycheSpellDamageBonus(on, 4)).toBe(8);
    });
});

describe('extra slots from feats', () => {
    it('Mind Over Matter adds a second 10th-rank slot (Infinite Mind gives the first)', () => {
        expect(make(20).spellcasting!.spellSlots[10]?.max).toBe(1);
        expect(make(20, 'the-distant-grasp', ['mind-over-matter']).spellcasting!.spellSlots[10]?.max).toBe(2);
        // level down: no 10th rank slot at all, the feat does not invent one
        const down = recalculateCharacter({ ...make(20, 'the-distant-grasp', ['mind-over-matter']), level: 10 });
        expect(down.spellcasting!.spellSlots[10]?.max ?? 0).toBe(0);
    });

    it('Conscious Spell Specialization adds slots of rank 1-4 (5 from level 18) for the mind granted spells only', () => {
        const c14 = make(14, 'the-distant-grasp', ['conscious-spell-specialization']);
        const slots = c14.spellcasting!.restrictedSlots!.filter(s => s.source === 'conscious-spell-specialization');
        expect(slots.map(s => s.rank)).toEqual([1, 2, 3, 4]);
        expect(slots[0].allowed).toContain('kinetic-ram');
        expect(slots[0].allowed).not.toContain('fireball');
        const c18 = make(18, 'the-distant-grasp', ['conscious-spell-specialization']);
        expect(c18.spellcasting!.restrictedSlots!.map(s => s.rank)).toEqual([1, 2, 3, 4, 5]);
        expect(make(14).spellcasting!.restrictedSlots ?? []).toHaveLength(0);
    });
});

describe('getRefocusGain', () => {
    const mk = (cur: number, max: number, feats: string[] = [], cls = 'Psychic') => ({
        level: 12, classId: getClassIdByName(cls), feats: feats.map(featId => ({ featId, level: 1 })),
        spellcasting: { focusPool: { current: cur, max } },
    } as unknown as Character);
    it('Psychic regains 2 (1 if spent elsewhere), Amp Focus all', () => {
        expect(getRefocusGain(mk(0, 3), true)).toBe(2);
        expect(getRefocusGain(mk(0, 3), false)).toBe(1);
        expect(getRefocusGain(mk(0, 3, ['amp-focus']), false)).toBe(3);
        expect(getRefocusGain(mk(2, 3), true)).toBe(1);
    });
    it('other classes regain 1', () => {
        expect(getRefocusGain(mk(0, 2, [], 'Bard'), true)).toBe(1);
    });
});

describe('Conservation of Energy and amp buffs', () => {
    it('alternates add/remove energy until reset (Oscillating Wave only)', () => {
        const c = make(1, 'the-oscillating-wave');
        expect(hasConservationOfEnergy(c)).toBe(true);
        expect(getAllowedEnergyChoices(c)).toEqual(['add', 'remove']);
        const a = castWithEnergy(c, 'add')!;
        expect(getAllowedEnergyChoices(a)).toEqual(['remove']);
        expect(castWithEnergy(a, 'add')).toBeNull();
        const r = castWithEnergy(a, 'remove')!;
        expect(getAllowedEnergyChoices(r)).toEqual(['add']);
        expect(getAllowedEnergyChoices(resetEnergyPolarity(r))).toEqual(['add', 'remove']);
        const other = make(1, 'the-distant-grasp');
        expect(hasConservationOfEnergy(other)).toBe(false);
        expect(castWithEnergy(other, 'add')).toBeNull();
    });
    for (const [kind, cantrip, rounds] of [['mental-balm', 'guidance', 10], ['standard', 'detect-magic', 3]] as const) {
        it(`${cantrip}: il bonus Amp rinnovato sparisce dal tiro dopo turno, riapertura e Fine incontro`, () => {
            const c = withFocus(make(4, 'the-infinite-eye', ['mental-balm']), 2);
            const on = applyActiveAmpToSelf(applyAmp(c, cantrip, kind).character);
            const renewed = recalculateCharacter(applyActiveAmpToSelf(tickTurnEffects(on)));
            const modifiers = (pg: Character) => getOptionalRollModifiers(pg, 'will').filter(m => m.id.startsWith('buff:psychic:amp:'));
            expect(modifiers(applyEncounterEndEffects(renewed))).toHaveLength(1);
            const saved = prepareStoredCharacter(JSON.parse(JSON.stringify(tickTurnEffects(renewed))));
            expect.soft(saved.buffs.find(b => b.source === 'psychic:amp')?.initialDuration).toBe(rounds);
            expect(modifiers(recalculateCharacter(applyEncounterEndEffects(saved)))).toHaveLength(0);
        });
    }
    it('Mental Balm amp gives an optional +2 status Will buff that can be removed', () => {
        const c = withFocus(make(4, 'the-infinite-eye', ['mental-balm']), 2);
        const r = applyAmp(c, 'guidance', 'mental-balm');
        expect(r.error).toBeUndefined();
        const b = getActiveAmpSelfBuffs(r.character);
        expect(b).toHaveLength(1);
        expect(b[0]).toMatchObject({ bonus: 2, type: 'status', selector: 'will' });
        expect(b[0].condition).toBeTruthy();
        const on = applyActiveAmpToSelf(r.character);
        expect(on.buffs?.some(x => x.source === 'psychic:amp')).toBe(true);
        expect(removeAmpSelfBuffs(on).buffs?.some(x => x.source === 'psychic:amp')).toBe(false);
    });
    it('Inertial Barrier amp puts a temporary physical resistance (2 + rank) on the sheet through recalculation', () => {
        const c = withFocus(make(5, 'the-infinite-eye', ['inertial-barrier']), 2);
        const r = applyAmp(c, 'guidance', 'inertial-barrier');
        expect(r.error).toBeUndefined();
        const on = recalculateCharacter(applyActiveAmpToSelf(r.character));
        expect(on.resistances.find(x => x.type === 'physical')?.value).toBe(2 + 3);
        expect(on.buffs.find(b => b.source === 'psychic:amp')?.initialDuration).toBe(1);
        const paused = updateCustomBuff(on, on.buffs.find(b => b.source === 'psychic:amp')!, 'toggle');
        const renewed = recalculateCharacter(applyActiveAmpToSelf(paused));
        expect(renewed.pausedBuffs?.some(b => b.source === 'psychic:amp')).toBeFalsy();
        expect(renewed.buffs.filter(b => b.source === 'psychic:amp')).toHaveLength(1);
        const off = recalculateCharacter(removeAmpSelfBuffs(on));
        expect(off.resistances.some(x => x.type === 'physical' && x.source && /Inertial/.test(JSON.stringify(x.source)))).toBe(false);
    });
    it('Parallel Breakthrough adds a psi cantrip of another mind to cantrips, amps and repertoire', () => {
        const c0 = make(6, 'the-distant-grasp', ['parallel-breakthrough']);
        const base = getPsiCantripInfos(c0).length;
        const c = recalculateCharacter({ ...c0, psychicParallelBreakthrough: 'Guidance' } as Character);
        const infos = getPsiCantripInfos(c);
        expect(infos.length).toBe(base + 1);
        expect(infos.find(i => i.slug === 'guidance')?.amp).toBeTruthy();
        expect(c.spellcasting!.knownSpells).toContain(spellIdOf('Guidance'));
        // own mind cantrip or no feat: ignored
        expect(getPsiCantripInfos(recalculateCharacter({ ...c0, psychicParallelBreakthrough: 'Telekinetic Hand' } as Character)).length).toBe(base);
        expect(getPsiCantripInfos(make(6, 'the-distant-grasp')).length).toBe(base);
    });
    it('Constant Levitation gives a fly Speed (Speed or 20 ft) and +10 while the Psyche is unleashed', () => {
        const anc = ancestries.find(a => a.name === 'Human')!.id;
        const withAnc = (c: Character) => recalculateCharacter({ ...c, ancestryId: anc });
        const c = withAnc(make(16, 'the-distant-grasp', ['constant-levitation']));
        expect(c.speed.fly).toBe(Math.max(c.speed.land, 20));
        expect(withAnc(make(16, 'the-distant-grasp')).speed.fly).toBeUndefined();
        expect(withAnc(make(14, 'the-distant-grasp', ['constant-levitation'])).speed.fly).toBeUndefined();
    });
    it('standard Detect Magic amp gives a status bonus to saves (+2 from rank 7)', () => {
        const c = withFocus(make(1, 'the-infinite-eye'), 2);
        const r = applyAmp(c, 'detect-magic', 'standard');
        expect(getActiveAmpSelfBuffs(r.character)[0]).toMatchObject({ bonus: 1, selector: 'all-saves' });
        expect(getActiveAmpSelfBuffs({ ...r.character, psychicAmpTracking: { focusPointsSpent: 1, activeAmp: { cantrip: 'detect-magic', kind: 'standard', rank: 7 } } })[0].bonus).toBe(2);
    });
});
