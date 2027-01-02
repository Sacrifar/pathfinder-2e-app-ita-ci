import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeatById, getSpellById } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { applyBloodragerCast, applyHarvestBlood, getDrainedValue, isBloodragerRepertoireSpell } from './bloodragerSpellFeatures';
import { mainSpellRepertoire } from './mainSpellRepertoire';
import { getArchetypeEntryView } from './spellListData';
import { getSpellTextRolls } from './spellTextRolls';
import { getSummonSpellSources } from './summonSources';
import { hasCompanionSource } from './sheetTabs';
import { endEncounterStatesOnRest } from './longRest';
import { applyEncounterEndEffects } from './turnEffects';

function build(level = 8, raw = false) {
    const feats: CharacterFeat[] = ['bloodrager-dedication', 'rising-blood-magic', 'spelldrinker', 'surging-blood-magic', 'exultant-blood-magic']
        .map((id, i) => ({ featId: raw ? getFeatById(id)!.rawId! : id, source: 'class', level: [2, 4, 8, 12, 18][i], ...(i === 0 && { choices: ['arcana'] }) }));
    return applyHarvestBlood(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!,
        classSpecializationId: 'instinct_bloodrager', level, feats } as Character));
}
const menu = (c: Character) => listFeatDailyPicks(c).find(p => p.flag === 'spelldrinker');
const choose = (c: Character, value: string, flag = 'spelldrinker') => recalculateCharacter(
    setFeatDailyPick(c, c.feats.find(f => getFeatById(f.featId)?.id === 'spelldrinker')!.featId, flag, value));
const view = (c: Character) => mainSpellRepertoire(c, c.spellcasting!.knownSpells, getSpellById);
const crisis = '3x6eUCm17n6ROzUa';
const boltId = 'ZxHC7V7HtjUsB8zH';
function separateEntry(c: Character) {
    const sc = c.spellcasting!;
    const entry = { ...sc, archetypeSlug: 'bloodrager', archetype: 'Bloodrager', cantrips: 2 };
    return { ...c, spellcasting: { ...sc, archetypeCasting: undefined, archetypeEntry: entry } } as Character;
}

describe('B2062 · Spelldrinker', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('dopo Harvest Blood una delle nove righe, anche fuori tradizione, con Risucchiato al lancio', () => {
        const c = build(8, true);
        expect(menu(c)?.options).toHaveLength(9);
        expect(menu(c)?.optionLabels?.['humanoid-3'].it).toContain('Umanoide');
        expect(menu(c)?.optionLabels?.['humanoid-3'].it).toContain('Crisi Mistica');
        const chosen = choose(c, 'humanoid-3');
        expect(view(chosen).extraAtRank(3)).toMatchObject([{ id: crisis, rank: 3, traditions: ['arcane'] }]);
        expect(view(chosen).placesAt(3)).toBe(0);
        expect(getDrainedValue(applyBloodragerCast(chosen, { id: crisis }))).toBe(1);
        expect(chosen.spellcasting!.knownSpells).not.toContain(crisis);
        expect(view(chosen).extraAtRank(4)).toEqual([]);
        expect(view(choose(chosen, 'animal-3')).extraAtRank(3)).toMatchObject([{ name: 'Summon Animal', rank: 3, baseRank: 1 }]);
        expect(view(choose(c, 'humanoid-4')).extraAtRank(4)).toEqual([]);
    });

    it('ogni tratto concede al 3° la magia della tabella, con nome italiano nel menu', () => {
        const c = build();
        const labels = menu(c)!.optionLabels!;
        for (const [trait, name] of Object.entries({
            aberration: 'Vampiric Feast', animal: 'Summon Animal', celestial: 'Holy Light',
            dragon: 'Blazing Bolt', fey: 'Wall of Thorns', fiend: 'Chilling Darkness',
            giant: 'Pummeling Rubble', humanoid: 'Crisis of Faith', monitor: 'Impending Doom',
        })) {
            const option = trait + '-3';
            expect(labels[option].en).toContain(name);
            expect(labels[option].it).not.toContain(name);
            expect(view(choose(c, option)).extraAtRank(3)).toMatchObject([{ name, rank: 3 }]);
        }
    });

    it('4° e 7° solo con i talenti, cambio, sospensione e riposo', () => {
        const c = build(18);
        expect(menu(c)?.options).toHaveLength(27);
        const first = choose(c, 'giant-4');
        expect(view(first).extraAtRank(4)).toMatchObject([{ name: 'Pummeling Rubble', rank: 4 }]);
        const high = choose(first, 'humanoid-7');
        expect(view(high).extraAtRank(4)).toEqual([]);
        expect(view(high).extraAtRank(7)).toMatchObject([{ id: crisis }]);
        const low = recalculateCharacter({ ...high, level: 12 });
        expect(menu(low)?.options).toHaveLength(18);
        expect(isBloodragerRepertoireSpell(low, crisis)).toBe(false);
        expect(menu(recalculateCharacter({ ...low, level: 7 }))).toBeUndefined();
        const back = recalculateCharacter({ ...low, level: 18 });
        expect(isBloodragerRepertoireSpell(applyEncounterEndEffects(back), crisis)).toBe(true);
        expect(isBloodragerRepertoireSpell(endEncounterStatesOnRest(back), crisis)).toBe(false);
        expect(isBloodragerRepertoireSpell(choose(back, ''), crisis)).toBe(false);
    });

    it('preserva la copia imparata e non raddoppia la riga, anche nella voce separata', () => {
        const c = choose(build(), 'humanoid-3');
        const sc = c.spellcasting!;
        const permanent = { ...c, spellcasting: { ...sc, knownSpells: [crisis] } };
        expect(view(permanent).byRank[3]).toHaveLength(1);
        expect(view(permanent).extraAtRank(3)).toEqual([]);
        expect(view(choose(permanent, '')).byRank[3]).toHaveLength(1);
        const secondary = separateEntry(c);
        expect(view(secondary).extraAtRank(3)).toEqual([]);
        expect(getArchetypeEntryView(secondary.spellcasting!.archetypeEntry!, getSpellById, undefined, secondary)
            .spellsAtRank(3)).toMatchObject([{ id: crisis }]);
    });

    it('Animale apre la linguetta Compagni anche senza altre fonti', () => {
        const c = choose(build(), 'animal-3');
        expect(hasCompanionSource(c)).toBe(true);
        expect(hasCompanionSource(separateEntry(c))).toBe(true);
        expect(hasCompanionSource(choose(c, ''))).toBe(false);
    });

    it('Animale è fonte di evocazione solo al grado prestato e solo finché dura', () => {
        const sources = (c: Character) => getSummonSpellSources(c).filter(s => s.slug === 'summon-animal');
        const c = choose(build(18), 'animal-3');
        expect(sources(c)).toMatchObject([{ origin: 'repertoire', ranks: [3] }]);
        expect(sources(choose(c, 'animal-4'))).toMatchObject([{ ranks: [4] }]);
        const high = choose(c, 'animal-7');
        expect(sources(high)).toMatchObject([{ ranks: [7] }]);
        expect(sources(separateEntry(high))).toMatchObject([{ origin: 'archetype', ranks: [7] }]);
        expect(sources(recalculateCharacter({ ...high, level: 8 }))).toEqual([]);
        expect(sources(choose(high, 'humanoid-3'))).toEqual([]);
        expect(sources(endEncounterStatesOnRest(high))).toEqual([]);
        const animal = '4YnON9JHYqtLzccu';
        const permanent = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: [animal], spellRanks: { [animal]: 3 } } };
        expect(sources(permanent)).toMatchObject([{ ranks: [3] }]);
        expect(sources(endEncounterStatesOnRest(permanent))).toMatchObject([{ ranks: [3] }]);
    });

    it('il soffio diverso resta accanto al Dardo appreso allo stesso grado senza costare posti', () => {
        const c = choose(choose(build(), 'dragon-3'), 'cold', 'spelldrinkerBreath');
        const both = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: [boltId], spellRanks: { [boltId]: 3 } } };
        const main = view(both);
        expect(main.placesAt(3)).toBe(1);
        const secondary = separateEntry(both);
        const entry = getArchetypeEntryView(secondary.spellcasting!.archetypeEntry!, getSpellById, undefined, secondary);
        for (const spells of [[...main.byRank[3], ...main.extraAtRank(3)], entry.spellsAtRank(3)]) {
            expect(spells.map(s => getSpellTextRolls(both, s, 3).map(r => r.damage)))
                .toEqual([['3d6 fire', '6d6 fire'], ['3d6 cold', '6d6 cold']]);
        }
        expect(view(endEncounterStatesOnRest(both)).extraAtRank(3)).toEqual([]);
        expect(view(endEncounterStatesOnRest(both)).placesAt(3)).toBe(1);
        expect(view(choose(both, 'fire', 'spelldrinkerBreath')).extraAtRank(3)).toEqual([]);
        const heightened = view({ ...both, spellcasting: { ...both.spellcasting, spellRanks: {},
            heightenedSpells: [{ spellId: boltId, heightenedLevel: 3 }] } });
        expect(heightened.extraAtRank(3).map(s => s.spelldrinker?.breath)).toEqual([undefined, 'cold']);
        expect(heightened.placesAt(3)).toBe(1);
    });

    it('drago, entrambi i tiri del Dardo usano il soffio solo sulla copia', () => {
        const c = choose(choose(build(), 'dragon-3'), 'cold', 'spelldrinkerBreath');
        const [spell] = view(c).extraAtRank(3);
        expect(spell?.name).toBe('Blazing Bolt');
        const rolls = (s: typeof spell) => getSpellTextRolls(c, s, 3).map(r => r.damage);
        expect(rolls(spell)).toEqual(['3d6 cold', '6d6 cold']);
        expect(rolls(getSpellById(spell.id)!)).toEqual(['3d6 fire', '6d6 fire']);
        const high = choose(choose(build(18), 'dragon-7'), 'sonic', 'spelldrinkerBreath');
        const [bolt] = view(high).extraAtRank(7);
        expect(getSpellTextRolls(high, bolt, 7).map(r => r.damage)).toEqual(['7d6 sonic', '14d6 sonic']);
    });
});
