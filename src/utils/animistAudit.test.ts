import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { calculateMaxFocusPoints } from './focusCalculator';
import { ANIMIST_APPARITIONS } from './animistApparitions';
import { SPELLCASTER_CONFIG_BY_CLASS_ID, ANIMIST_PROGRESSION } from '../data/spellSlotProgression';

// With a primary apparition: its vessel spell is the focus spell the pool comes with (Player Core p. 298)
const make = (level: number) =>
    ({ level, classId: getClassIdByName('Animist'), feats: [], animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'], primaryApparition: 'crafter-in-the-vault' } } as unknown as Character);

describe('Animist audit fixes', () => {
    it('focus pool grows with Third (7) and Fourth (15) Apparition', () => {
        expect(calculateMaxFocusPoints(make(1))).toBe(1);
        expect(calculateMaxFocusPoints(make(6))).toBe(1);
        expect(calculateMaxFocusPoints(make(7))).toBe(2);
        expect(calculateMaxFocusPoints(make(15))).toBe(3);
        expect(calculateMaxFocusPoints(make(20))).toBe(3);
    });
    it('has all 14 apparitions, with unique ids and 10 spells each', () => {
        expect(ANIMIST_APPARITIONS).toHaveLength(14);
        expect(new Set(ANIMIST_APPARITIONS.map(a => a.id)).size).toBe(14);
        for (const a of ANIMIST_APPARITIONS) expect(a.spells).toHaveLength(10);
    });
    it('Impostor in Hidden Places uses Disappearance and Discomfiting Whispers', () => {
        const a = ANIMIST_APPARITIONS.find(x => x.id === 'impostor-in-hidden-places')!;
        expect(a.spells.find(s => s.rank === 8)?.id).toBe('disappearance');
        expect(a.vesselSpellName).toBe('Discomfiting Whispers');
    });
    it('is a divine prepared caster with 1 slot at level 1', () => {
        const cfg = SPELLCASTER_CONFIG_BY_CLASS_ID[getClassIdByName('Animist')!];
        expect(cfg.tradition).toBe('divine');
        expect(cfg.type).toBe('prepared');
        expect(ANIMIST_PROGRESSION[0]).toEqual([1]);
        expect(ANIMIST_PROGRESSION[1]).toEqual([2]);
        expect(ANIMIST_PROGRESSION[2]).toEqual([2, 1]);
        expect(ANIMIST_PROGRESSION[16]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1]);
    });
});

import { getApparitionSlotCounts, getApparitionRepertoire, processApparitionSpellcasting } from './animistApparitionCasting';
import { getSpellById } from '../data/pf2e-loader';
import { getCantripsKnown } from '../data/spellSlotProgression';

describe('Animist apparition spellcasting model', () => {
    const base = (level: number, feats: Array<{ featId: string; level: number }> = [], bound = ['crafter-in-the-vault', 'impostor-in-hidden-places']) =>
        ({
            level,
            classId: getClassIdByName('Animist'),
            feats,
            animistApparitions: { boundApparitions: bound },
            spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: { 1: { max: 1, used: 0 } }, knownSpells: [] },
        } as unknown as Character);

    it('slot counts follow the "Animist Spells per Day" table (number after the "+"): 1 per rank to level 9, then 2 in the lower ranks', () => {
        expect(getApparitionSlotCounts(1)).toEqual([1]);
        expect(getApparitionSlotCounts(4)).toEqual([1, 1]);
        expect(getApparitionSlotCounts(9)).toEqual([1, 1, 1, 1, 1]);
        expect(getApparitionSlotCounts(10)).toEqual([2, 2, 2, 1, 1]);
        expect(getApparitionSlotCounts(11)).toEqual([2, 2, 2, 2, 1, 1]);
        expect(getApparitionSlotCounts(18)).toEqual([2, 2, 2, 2, 2, 2, 2, 1, 1]);
        // 10th rank only with Supreme Incarnation (19)
        expect(getApparitionSlotCounts(19)).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1, 1]);
        expect(getApparitionSlotCounts(20)).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1, 1]);
    });
    it('the animist prepares 2 cantrips (WoI: "prepare one 1st-rank spell and 2 cantrips"), other casters keep 5', () => {
        const animist = getClassIdByName('Animist')!;
        expect(getCantripsKnown(animist, 1)).toBe(2);
        expect(getCantripsKnown(animist, 20)).toBe(2);
        expect(getCantripsKnown(getClassIdByName('Wizard')!, 1)).toBe(5);
        expect(getCantripsKnown(getClassIdByName('Psychic')!, 1)).toBe(3);
    });
    it('apparition cantrips are 2, 3 from level 7 and 4 from level 15', () => {
        const cantrips = (level: number) => processApparitionSpellcasting(base(level)).spellcasting!.apparitionEntry!.cantrips;
        expect(cantrips(1)).toBe(2);
        expect(cantrips(6)).toBe(2);
        expect(cantrips(7)).toBe(3);
        expect(cantrips(14)).toBe(3);
        expect(cantrips(15)).toBe(4);
        expect(cantrips(20)).toBe(4);
    });
    it('repertoire merges attuned apparitions and feat spells; all ids resolve to spells', () => {
        const c = base(8, [{ featId: 'embodiment-of-the-balance', level: 2 }, { featId: 'walk-the-wilds', level: 4 }, { featId: 'wind-seeker', level: 8 }]);
        const rep = getApparitionRepertoire(c);
        const names = rep.map(id => getSpellById(id)?.name);
        for (const n of ['Sigil', 'Telekinetic Hand', 'Heal', 'Harm', 'Animal Form', 'Aerial Form']) expect(names).toContain(n);
        expect(names.every(Boolean)).toBe(true);
    });
    it('builds a derived entry; feats above level are ignored; used slots are kept', () => {
        // level 10: rank 1 has 2 apparition slots (table "2+2"); the level-12 feat is above the character level
        let c = processApparitionSpellcasting(base(10, [{ featId: 'wind-seeker', level: 12 }]));
        const e = c.spellcasting!.apparitionEntry!;
        expect(e.knownSpells.map(id => getSpellById(id)?.name)).not.toContain('Aerial Form');
        expect(e.spellSlots[1]).toEqual({ max: 2, used: 0 });
        c = { ...c, spellcasting: { ...c.spellcasting!, apparitionEntry: { ...e, spellSlots: { ...e.spellSlots, 1: { max: 2, used: 1 } } } } };
        expect(processApparitionSpellcasting(c).spellcasting!.apparitionEntry!.spellSlots[1].used).toBe(1);
    });
    it('B396: Supreme Incarnation (19) puts Avatar in the 10th-rank apparition repertoire, not before', () => {
        const withAvatar = (level: number) => getApparitionRepertoire(base(level)).map(id => getSpellById(id)).filter(s => s?.name === 'Avatar');
        expect(withAvatar(18)).toHaveLength(0);
        const at19 = withAvatar(19);
        expect(at19).toHaveLength(1);
        expect(at19[0]!.rank).toBe(10);
        const entry = processApparitionSpellcasting(base(19)).spellcasting!.apparitionEntry!;
        expect(entry.spellSlots[10]).toEqual({ max: 1, used: 0 });
        expect(entry.knownSpells.map(id => getSpellById(id)?.name)).toContain('Avatar');
    });
    it('True Channel Spell adds a 10th-rank prepared slot at level 20 only', () => {
        const withFeat = processApparitionSpellcasting(base(20, [{ featId: 'true-channel-spell', level: 20 }]));
        expect(withFeat.spellcasting!.spellSlots[10]).toEqual({ max: 1, used: 0 });
        expect(processApparitionSpellcasting(base(20)).spellcasting!.spellSlots[10]).toBeUndefined();
    });
});

describe('Animist vessel spell', () => {
    it('primary apparition vessel becomes a focus spell, replaced when the primary changes', () => {
        const c = (primary: string) => ({
            level: 1, classId: getClassIdByName('Animist'), feats: [],
            animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'], primaryApparition: primary },
            spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: {}, knownSpells: [], focusSpells: [] },
        } as unknown as Character);
        const a = processApparitionSpellcasting(c('crafter-in-the-vault'));
        expect(a.spellcasting!.focusSpells!.map(id => getSpellById(id)?.name)).toEqual(['Traveling Workshop']);
        const b = processApparitionSpellcasting({ ...a, animistApparitions: { ...a.animistApparitions!, primaryApparition: 'impostor-in-hidden-places' } });
        expect(b.spellcasting!.focusSpells!.map(id => getSpellById(id)?.name)).toEqual(['Discomfiting Whispers']);
    });
});

import { getApparitionLoreProficiencies } from './animistApparitionCasting';
describe('Animist apparition Lore skills', () => {
    it('trained, then expert at 8 and master at 16', () => {
        const mk = (level: number) => ({ level, classId: getClassIdByName('Animist'), feats: [], animistApparitions: { boundApparitions: ['crafter-in-the-vault'] } } as unknown as Character);
        expect(getApparitionLoreProficiencies(mk(1)).map(s => [s.name, s.proficiency])).toEqual([['Architecture Lore', 'trained'], ['Engineering Lore', 'trained']]);
        expect(getApparitionLoreProficiencies(mk(8))[0].proficiency).toBe('expert');
        expect(getApparitionLoreProficiencies(mk(16))[0].proficiency).toBe('master');
    });

    it('Classe Doppia, Guerriero + Animista: le Lore delle apparizioni nella scheda ricalcolata; spenta la variante no', () => {
        const mk = (on: boolean) => {
            const base = createEmptyCharacter();
            return recalculateCharacter({
                ...base, level: 8, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Animist')!,
                variantRules: { ...base.variantRules, dualClass: on }, animistApparitions: { boundApparitions: ['crafter-in-the-vault'] },
            } as Character);
        };
        const lore = (c: Character) => c.skills.find(s => s.name === 'Architecture Lore')?.proficiency;
        expect(lore(mk(true))).toBe('expert');
        expect(lore(mk(false))).toBeUndefined();
    });
});

import { createEmptyCharacter } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';

describe('Animist feats with manual toggles', () => {
    const build = (names: string[], level = 16, toggles: string[] = []): Character => {
        let ch = {
            ...createEmptyCharacter(), level, classId: getClassIdByName('Animist'),
            feats: names.map(n => {
                const f = getFeats().find(x => x.name === n)!;
                return { featId: f.rawId || f.id, level: 1, source: 'class' as const };
            }),
        } as Character;
        ch = recalculateCharacter(ch);
        for (const t of toggles) ch = recalculateCharacter(setSituationToggle(ch, t, true));
        return ch;
    };
    const buff = (ch: Character, selector: string, src: string) => ch.buffs.find(b => b.selector === selector && b.source?.includes(src))?.bonus;

    it('Channeled Protection: +1 AC only with the toggle, +2 with the 7th-rank toggle', () => {
        expect(buff(build(['Channeled Protection']), 'ac', 'Channeled Protection')).toBeUndefined();
        expect(buff(build(['Channeled Protection'], 16, ['self:effect:channeled-protection']), 'ac', 'Channeled Protection')).toBe(1);
        expect(buff(build(['Channeled Protection'], 16, ['self:effect:channeled-protection-7th']), 'ac', 'Channeled Protection')).toBe(2);
    });
    it('Cardinal Guardians: +2 spell attack is optional/toggle, never always on', () => {
        expect(buff(build(['Cardinal Guardians']), 'spell-attack', 'Cardinal Guardians')).toBeUndefined();
        expect(buff(build(['Cardinal Guardians'], 16, ['self:effect:cardinal-guardians']), 'spell-attack', 'Cardinal Guardians')).toBe(2);
    });
    it('Wind Seeker: +1 Acrobatics with the form toggle', () => {
        expect(buff(build(['Wind Seeker']), 'skill-acrobatics', 'Wind Seeker')).toBeUndefined();
        expect(buff(build(['Wind Seeker'], 16, ['self:effect:wind-seeker-form']), 'skill-acrobatics', 'Wind Seeker')).toBe(1);
    });
    it('Fly on Shadowed Wings and Jester\'s Gambol give resistances only while toggled', () => {
        const off = build(['Fly on Shadowed Wings', "Jester's Gambol"]);
        const on = build(['Fly on Shadowed Wings', "Jester's Gambol"], 16, ['self:effect:fly-on-shadowed-wings', 'self:effect:jesters-gambol']);
        const has = (c: Character) => (c.resistances || []).some(r => r.source?.name === "Jester's Gambol" && r.conditional);
        expect((on.resistances || []).some(r => r.type === 'precision' && r.value === 16 )).toBe(true);
        expect((off.resistances || []).some(r => r.type === 'precision' )).toBe(false);
        expect(has(on)).toBe(true);
    });
    it('Relinquish Control: +4 saves with its own toggle', () => {
        const ch = build(['Relinquish Control'], 8, ['self:effect:relinquish-control-save']);
        expect(ch.buffs.some(b => b.source?.includes('Relinquish Control') && b.bonus === 4)).toBe(true);
    });
});

import { getSpecializationsForClass } from '../data/classSpecializations';

describe('Animist Seer practice', () => {
    const seerId = (() => {
        const types = getSpecializationsForClass(getClassIdByName('Animist')!);
        for (const t of types) for (const o of (t as any).options || []) if (o.name === 'Seer') return o.id as string;
        return undefined;
    })();
    const build = (level: number, toggles: string[] = []): Character => {
        let ch = { ...createEmptyCharacter(), level, classId: getClassIdByName('Animist'), classSpecializationId: seerId } as Character;
        ch = recalculateCharacter(ch);
        for (const t of toggles) ch = recalculateCharacter(setSituationToggle(ch, t, true));
        return ch;
    };
    it('finds the Seer practice', () => { expect(seerId).toBeTruthy(); });
    it('defence bonus vs spirits only with its toggle (+2 at level 9, +3 at 17)', () => {
        const bonus = (c: Character) => c.buffs.find(b => b.selector === 'ac' && b.source?.includes('Seer'))?.bonus;
        expect(bonus(build(10))).toBeUndefined();
        expect(bonus(build(10, ['self:effect:seer-defense']))).toBe(2);
        expect(bonus(build(17, ['self:effect:seer-defense']))).toBe(3);
    });
    it('spirit and void resistance (half level) from level 9', () => {
        expect(build(8).resistances?.some(r => r.type === 'spirit')).toBeFalsy();
        const r = build(10).resistances || [];
        expect(r.find(x => x.type === 'spirit')?.value).toBe(5);
        expect(r.find(x => x.type === 'void')?.value).toBe(5);
    });
});
