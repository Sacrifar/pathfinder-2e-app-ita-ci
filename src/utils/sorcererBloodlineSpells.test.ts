import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { parseBloodlineSpells, getSorcererGiftSpells, getSorcererBloodlineFocusSpells } from './sorcererBloodlineSpells';
import { processClassSpellExtras } from './classSpellExtras';
import { getChampionDevotionSpellNames } from './championDevotion';
import { getDeities } from '../data/deities';
import { processDevotionSpells, updateFocusPool } from './characterRecalculator';

function sorc(level: number, extra: Partial<Character> = {}): Character {
    return {
        classId: getClassIdByName('Sorcerer') ?? '',
        classSpecializationId: 'bloodline_draconic',
        level,
        feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
        ...extra,
    } as unknown as Character;
}
const nameOf = (id: string) => getSpells().find(s => s.id === id)?.name;

describe('sorcerer bloodline spells', () => {
    it('parses both Sorcerous Gifts and Granted Spells formats', () => {
        const p = parseBloodlineSpells('<p><strong>Granted Spells</strong> cantrip @UUID[Compendium.pf2e.spells-srd.Item.Light], 1st: @UUID[Compendium.pf2e.spells-srd.Item.Heal], 2nd: see below</p><p><strong>Bloodline Spells</strong> initial: @UUID[Compendium.pf2e.spells-srd.Item.A]; advanced: @UUID[Compendium.pf2e.spells-srd.Item.B]</p>');
        expect(p.gifts).toEqual({ 0: 'Light', 1: 'Heal' });
        expect(p.initial).toBe('A');
        expect(p.advanced).toBe('B');
    });
    it('draconic L1: Shield + Fear gifts and Flurry of Claws focus spell', () => {
        const c = sorc(1);
        expect(getSorcererGiftSpells(c).map(g => nameOf(g.spellId))).toEqual(['Shield', 'Fear']);
        expect(getSorcererBloodlineFocusSpells(c).map(nameOf)).toEqual(['Flurry of Claws']);
        const out = processClassSpellExtras(c);
        expect(out.spellcasting!.focusSpells!.map(nameOf)).toContain('Flurry of Claws');
        expect(out.spellcasting!.knownSpells.map(nameOf)).toEqual(expect.arrayContaining(['Shield', 'Fear']));
    });
    it('higher ranks add gifts as the level grows', () => {
        expect(getSorcererGiftSpells(sorc(5)).map(g => g.rank).sort()).toEqual([0, 1, 3]);
    });
});

describe('oracle mystery spells', () => {
    it('ancestors L1: Guidance + Ill Omen, Ancestral Touch focus spell', () => {
        const c = sorc(1, { classId: getClassIdByName('Oracle') ?? '', classSpecializationId: 'mystery_ancestors' });
        expect(getSorcererGiftSpells(c).map(g => nameOf(g.spellId))).toEqual(['Guidance', 'Ill Omen']);
        expect(getSorcererBloodlineFocusSpells(c).map(nameOf)).toEqual(['Ancestral Touch']);
    });
});

describe('champion devotion spell', () => {
    it('non-champions and champions without a deity get none', () => {
        expect(getChampionDevotionSpellNames(sorc(1))).toEqual([]);
        const champ = { classId: getClassIdByName('Champion') ?? '', feats: [], level: 1 } as unknown as Character;
        expect(getChampionDevotionSpellNames(champ)).toEqual([]);
    });
});

describe('derived spells follow level / bloodline (builder-mode invariant)', () => {
    const names = (c: Character) => c.spellcasting!.knownSpells.map(nameOf);

    it('level down removes higher-rank gifts, level up restores them', () => {
        const high = processClassSpellExtras(sorc(5));
        expect(names(high)).toEqual(expect.arrayContaining(['Shield', 'Fear']));
        const giftsAt5 = getSorcererGiftSpells(sorc(5)).map(g => g.spellId);
        const low = processClassSpellExtras({ ...high, level: 1 });
        for (const id of giftsAt5.filter(id => !getSorcererGiftSpells(sorc(1)).some(g => g.spellId === id))) {
            expect(low.spellcasting!.knownSpells).not.toContain(id);
        }
        expect(names(low)).toEqual(expect.arrayContaining(['Shield', 'Fear']));
        const back = processClassSpellExtras({ ...low, level: 5 });
        expect([...back.spellcasting!.knownSpells].sort()).toEqual([...high.spellcasting!.knownSpells].sort());
    });

    it('changing bloodline removes the old gifts and keeps manually learned spells', () => {
        const manual = getSpells().find(s => s.name === 'Fireball')!.id;
        const start = sorc(1, { spellcasting: { ...sorc(1).spellcasting!, knownSpells: [manual] } });
        const draconic = processClassSpellExtras(start);
        expect(names(draconic)).toEqual(expect.arrayContaining(['Shield', 'Fear', 'Fireball']));
        const other = processClassSpellExtras({ ...draconic, classSpecializationId: 'bloodline_imperial' });
        expect(names(other)).not.toContain('Fear');
        expect(names(other)).toContain('Fireball');
    });
});

describe('champion devotion spell follows deity (no stale spell, no mutation)', () => {
    const champ = (deityId?: string, extra: Partial<Character> = {}) => ({
        classId: getClassIdByName('Champion') ?? '', level: 1, feats: [], deityId, ...extra,
    }) as unknown as Character;
    const healDeity = getDeities().find(d => d.font === 'heal');
    const harmDeity = getDeities().find(d => d.font === 'harm');
    const bothDeity = getDeities().find(d => d.font === 'both');

    it('adds the spell, replaces it on deity change, removes it with no deity', () => {
        expect(healDeity && harmDeity).toBeTruthy();
        const a = updateFocusPool(processDevotionSpells(champ(healDeity!.id)));
        expect(a.spellcasting!.focusSpells!.map(nameOf)).toEqual(['Lay on Hands']);
        const b = processDevotionSpells({ ...a, deityId: harmDeity!.id });
        expect(b.spellcasting!.focusSpells!.map(nameOf)).toEqual(['Touch of the Void']);
        const c = processDevotionSpells({ ...b, deityId: undefined });
        expect(c.spellcasting!.focusSpells).toEqual([]);
    });

    it('does not mutate the input character', () => {
        const input = champ(healDeity!.id, { spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } } as Character['spellcasting'] });
        const before = JSON.stringify(input);
        updateFocusPool(processDevotionSpells(input));
        expect(JSON.stringify(input)).toBe(before);
    });

    it('both-font deity uses the champion choice, not the cleric font; shields choice works', () => {
        expect(bothDeity).toBeTruthy();
        expect(getChampionDevotionSpellNames(champ(bothDeity!.id, { championDevotionChoice: 'harm' }))).toEqual(['Touch of the Void']);
        expect(getChampionDevotionSpellNames(champ(bothDeity!.id, { divineFontChoice: 'harm' }))).toEqual(['Lay on Hands']);
        expect(getChampionDevotionSpellNames(champ(healDeity!.id, { championDevotionChoice: 'shields' }))).toEqual(['Shields of the Spirit']);
    });
});

import { SORCERER_BLOODLINE_TRADITIONS, getSorcererTraditionForBloodline } from '../data/spellSlotProgression';
import { getSpecializationById } from '../data/classSpecializations';

describe('sorcerer bloodlines: all of them, exemplar / genie type', () => {
    it('tradition map and selectable specializations cover all bloodlines', () => {
        const slugs = ['aberrant', 'aesir', 'angelic', 'demonic', 'diabolic', 'draconic', 'elemental', 'fey', 'genie', 'hag', 'harrow',
            'imperial', 'nymph', 'phoenix', 'psychopomp', 'shadow', 'undead', 'wyrmblessed'];
        for (const s of slugs) {
            expect(SORCERER_BLOODLINE_TRADITIONS[`bloodline_${s}`], s).toBeDefined();
            expect(getSpecializationById(`bloodline_${s}`)?.className, s).toBe('Sorcerer');
        }
        expect(SORCERER_BLOODLINE_TRADITIONS.bloodline_diabolic).toBe('divine');
        expect(SORCERER_BLOODLINE_TRADITIONS.bloodline_genie).toBe('arcane');
    });
    it('draconic exemplar decides tradition and the 2nd/5th/8th rank gifts', () => {
        expect(getSorcererTraditionForBloodline('bloodline_draconic', 'primal')).toBe('primal');
        expect(getSorcererTraditionForBloodline('bloodline_draconic')).toBe('arcane');
        expect(getSorcererGiftSpells(sorc(3)).map(g => g.rank)).not.toContain(2);
        const arcane = getSorcererGiftSpells(sorc(3, { sorcererExemplar: 'arcane' })).map(g => nameOf(g.spellId));
        expect(arcane).toContain('Blazing Bolt');
        const divine = getSorcererGiftSpells(sorc(9, { sorcererExemplar: 'divine' })).map(g => nameOf(g.spellId));
        expect(divine).toEqual(expect.arrayContaining(['Augury', 'Divine Immolation']));
        expect(divine).not.toContain('Blazing Bolt');
    });
    it('genie type decides the variable gifts', () => {
        const base = { classSpecializationId: 'bloodline_genie' };
        expect(getSorcererGiftSpells(sorc(3, { ...base, sorcererExemplar: 'janni' })).some(x => x.rank === 2)).toBe(true);
        expect(getSorcererGiftSpells(sorc(3, base)).some(x => x.rank === 2)).toBe(false);
    });
    it('elemental influence decides cantrip / 1st / 3rd / 6th gifts', () => {
        const base = { classSpecializationId: 'bloodline_elemental' };
        const names = (ex: string | undefined, lvl: number) => getSorcererGiftSpells(sorc(lvl, { ...base, sorcererExemplar: ex })).map(g => `${g.rank}:${nameOf(g.spellId)}`);
        expect(names('fire', 1)).toEqual(expect.arrayContaining(['0:Ignition', '1:Breathe Fire']));
        expect(names('fire', 5)).toContain('3:Fireball');
        expect(names('water', 1)).toContain('0:Frostbite');
        expect(names('water', 1)).not.toContain('0:Ignition');
        expect(names(undefined, 1).some(n => n.startsWith('0:'))).toBe(false);
    });
});
