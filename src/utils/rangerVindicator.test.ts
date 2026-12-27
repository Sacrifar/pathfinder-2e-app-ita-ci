import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getOptionalRollModifiers } from './situationalEffects';
import { isVindicator } from './rangerHuntersEdge';
import { VINDICATOR_DEDICATION_GRANT } from './rangerVindicator';

const ranger = classes.find(c => c.name === 'Ranger')!;
const build = (edge: string, level: number, hunting = false): Character => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, classSpecializationId: edge } as Character);
    return hunting ? recalculateCharacter(setSituationToggle(c, 'self:effect:hunt-prey', true)) : c;
};
const rank = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill)?.proficiency;

describe('Ranger Vindicator (Vindication edge)', () => {
    it('is detected only with edge_vindication', () => {
        expect(isVindicator(build('edge_vindication', 1))).toBe(true);
        expect(isVindicator(build('edge_flurry', 1))).toBe(false);
    });

    it('Religion trained', () => {
        const v = build('edge_vindication', 1);
        expect(rank(v, 'religion')).toBe('trained');
        expect(rank(build('edge_flurry', 1), 'religion')).toBe('untrained');
    });

    it('divine warden spells, Vindicator\'s Mark and a focus point', () => {
        const v = build('edge_vindication', 1);
        expect(v.spellcasting?.tradition).toBe('divine');
        expect(v.spellcasting?.focusSpells?.length).toBe(1);
        expect(v.spellcasting?.focusPool?.max ?? 0).toBeGreaterThanOrEqual(1);
        expect(build('edge_flurry', 1).spellcasting?.tradition).not.toBe('divine');
    });

    it('+1 status to spell attack vs the prey, optional with Hunt Prey on; +2 at level 17', () => {
        expect(getOptionalRollModifiers(build('edge_vindication', 5), 'spell-attack')).toEqual([]);
        expect(getOptionalRollModifiers(build('edge_vindication', 16, true), 'spell-attack').map(m => m.bonus)).toEqual([1]);
        expect(getOptionalRollModifiers(build('edge_vindication', 17, true), 'spell-attack').map(m => m.bonus)).toEqual([2]);
    });
});

describe('Vindicator: deity favored weapon', () => {
    const withDeity = (deityId: string) => ({ ...build('edge_vindication', 1), deityId } as Character);
    it('trained in the favored weapon, Deadly Simplicity for a small simple die', async () => {
        const { getDeities } = await import('../data/deities');
        const { getWeaponProficiencyIndexForWeapon } = await import('./weaponFamiliarity');
        const { ensureWarpriestFeats } = await import('./clericDomainSystem');
        const d = getDeities().find(x => (x.favoredWeapons || []).some(f => f.id === 'dagger'));
        expect(d).toBeTruthy();
        const c = withDeity(d!.id);
        expect(getWeaponProficiencyIndexForWeapon(c, { name: 'Dagger', category: 'simple', traits: [] })).toBeGreaterThanOrEqual(1);
        expect(ensureWarpriestFeats(c, false).feats.some(f => f.featId === 'deadly-simplicity')).toBe(true);
        expect(ensureWarpriestFeats({ ...c, classSpecializationId: 'edge_flurry' } as Character, false).feats.some(f => f.featId === 'deadly-simplicity')).toBe(false);
    });
});

describe('Vindicator Dedication grant', () => {
    it('is granted with the edge and removed when the edge changes', () => {
        const v = build('edge_vindication', 2);
        expect(v.feats.some(f => f.featId === 'vindicator-dedication')).toBe(true);
        const back = recalculateCharacter({ ...v, classSpecializationId: 'edge_flurry' } as Character);
        expect(back.feats.some(f => f.featId === 'vindicator-dedication')).toBe(false);
    });

    // SF2 H2: «Vindication: you gain Vindicator Dedication as 2nd-level class feat»; the entry carries level 2, never a fixed 1
    it('level 1: no Dedication; level 2: entry at level 2; lowering back keeps it stored with level 2 (inactive below it)', () => {
        const dedications = (c: Character) => c.feats.filter(f => f.featId === 'vindicator-dedication');
        expect(dedications(build('edge_vindication', 1))).toHaveLength(0);
        const at2 = dedications(build('edge_vindication', 2));
        expect(at2).toHaveLength(1);
        expect(at2[0]).toMatchObject({ level: 2, source: 'class', slotType: 'class', grantedBy: VINDICATOR_DEDICATION_GRANT });
        const lowered = recalculateCharacter({ ...build('edge_vindication', 4), level: 1 } as Character);
        const kept = dedications(lowered);
        expect(kept).toHaveLength(1);
        expect(kept[0].level).toBe(2);
        expect(kept[0].level).toBeGreaterThan(lowered.level);
    });
});

describe('Ranger toggles: Monster Warden, Mimic Protections', () => {
    it('Monster Warden +2 AC / saves and Mimic Protections resistance 10 only while toggled', () => {
        const feat = (slug: string, level: number) => ({ featId: slug, level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
        const c0 = recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level: 20, feats: [feat('monster-warden', 2), feat('mimic-protections', 20)] } as Character);
        const buff = (c: Character, sel: string) => c.buffs.find(b => b.selector === sel && b.source?.includes('Monster Warden'))?.bonus;
        expect(buff(c0, 'ac')).toBeUndefined();
        expect((c0.resistances || []).length).toBe(0);
        const on = ['self:effect:monster-warden-ac', 'self:effect:monster-warden-save', 'self:effect:mimic-protections']
            .reduce((c, t) => recalculateCharacter(setSituationToggle(c, t, true)), c0);
        expect(buff(on, 'ac')).toBe(2);
        expect(on.buffs.some(b => b.source?.includes('Monster Warden') && b.selector !== 'ac' && b.bonus === 2)).toBe(true);
        expect((on.resistances || []).some(r => r.value === 10)).toBe(true);
    });
});

describe('Ranger strike reminders', () => {
    it('Superior Sight always, Hamstringing Strike only with its option on', async () => {
        const { getRangerStrikeReminders } = await import('./rangerWeaponEffects');
        const feat = (slug: string, level: number) => ({ featId: slug, level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level: 20, feats: [feat('superior-sight', 20), feat('hamstringing-strike', 8)] } as Character);
        expect(getRangerStrikeReminders(c)).toEqual(['superior-sight']);
        expect(getRangerStrikeReminders({ ...c, activeToggles: ['hamstringing-strike'] } as Character)).toEqual(['hamstringing-strike', 'superior-sight']);
    });
});

describe('Ranger Favored Terrain', () => {
    const feat = (extra: Record<string, unknown>) => ({ featId: 'favored-terrain', level: 2, source: 'class', slotType: 'class', ...extra }) as unknown as Character['feats'][number];
    const mk = (level: number, extra: Record<string, unknown>) => recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats: [feat(extra)] } as Character);
    const land = (c: Character) => (c.speed as unknown as Record<string, number>).land;

    it('legge il terreno scelto da choiceMap', async () => {
        const { getFavoredTerrain } = await import('./rangerSimpleFeats');
        expect(getFavoredTerrain(mk(2, { choiceMap: { terrain: 'forest' }, choices: ['forest'] }))).toBe('forest');
        expect(getFavoredTerrain(mk(2, {}))).toBeUndefined();
    });

    it('la scelta terreno e\' offerta dal planner', async () => {
        const { parseFeatChoices } = await import('./featChoiceParsing');
        const { getFeats } = await import('../data/pf2e-loader');
        const f = getFeats().find(x => x.id === 'favored-terrain')!;
        expect(parseFeatChoices(f).find(c => c.flag === 'terrain')?.options?.length).toBe(9);
    });

    it('pianura: +10 ft alla Velocita\' solo dal livello 11 con il toggle', () => {
        const t = 'self:effect:favored-terrain-plains';
        const base10 = mk(10, { choiceMap: { terrain: 'plains' } });
        expect(land(recalculateCharacter(setSituationToggle(base10, t, true)))).toBe(land(base10));
        const base11 = mk(11, { choiceMap: { terrain: 'plains' } });
        expect(land(recalculateCharacter(setSituationToggle(base11, t, true)))).toBe(land(base11) + 10);
    });
});
