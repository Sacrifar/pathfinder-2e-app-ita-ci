import type { Character, CharacterFeat } from '../types';
import { getFeatById, getSpellById, type LoadedSpell } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { damageTypeSlugsExcept } from '../data/damageTypes';
import { getEffectiveFeats } from './featSlotUsage';
import type { FeatDailyPick } from './featDailyPicks';

// War of Immortals p. 61, including the first printing errata. One pick replaces the whole loan.
const rows = [
    ['aberration', 'Aberration', 'Aberrazione', 'N1Z1oLPdBxaSgrEE'],
    ['animal', 'Animal or beast', 'Animale o bestia', '4YnON9JHYqtLzccu'],
    ['celestial', 'Celestial', 'Celestiale', 'DyiD239dNS7RIxZE'],
    ['dragon', 'Dragon', 'Drago', 'ZxHC7V7HtjUsB8zH'],
    ['fey', 'Fey', 'Fatato', 'KsWhliKfUs3IpW3c'],
    ['fiend', 'Fiend', 'Nefando', 'sRfSBHWHdbIa0aGc'],
    ['giant', 'Giant', 'Gigante', 'Rn2LkoSq1XhLsODV'],
    ['humanoid', 'Humanoid', 'Umanoide', '3x6eUCm17n6ROzUa'],
    ['monitor', 'Monitor', 'Osservatore', 'rfFZKfeCSweFv7P3'],
] as const;
const breathTypes = damageTypeSlugsExcept('precision', 'bleed', 'untyped');

export function bloodragerCasting(c: Character) {
    const sc = c.spellcasting;
    if (!sc) return;
    if (sc.archetypeCasting === 'Bloodrager Archetype') return sc;
    return [sc.archetypeEntry, ...(sc.archetypeEntries ?? [])].find(e => e?.archetypeSlug === 'bloodrager');
}

function ranksFor(c: Character) {
    const casting = bloodragerCasting(c);
    if (!casting) return [];
    const feats = getEffectiveFeats(c);
    const has = (id: string) => feats.some(f => getFeatById(f.featId)?.id === id);
    return [3, ...(has('surging-blood-magic') ? [4] : []), ...(has('exultant-blood-magic') ? [7] : [])]
        .filter(rank => casting.spellSlots?.[rank]?.max);
}

export function spelldrinkerPicks(c: Character, cf: CharacterFeat): FeatDailyPick[] {
    const optionLabels: NonNullable<FeatDailyPick['optionLabels']> = {};
    for (const rank of ranksFor(c)) {
        for (const [trait, en, it, id] of rows) {
            const spell = getSpellById(id);
            if (!spell) continue;
            optionLabels[trait + '-' + rank] = {
                en: `${en} · ${spell.name} (${rank})`,
                it: `${it} · ${getContentNameIt('spell', spell.name) ?? spell.name} (${rank}°)`,
            };
        }
    }
    const options = Object.keys(optionLabels);
    if (!options.length) return [];
    const stored = cf.choiceMap?.spelldrinker;
    const value = stored && options.includes(stored) ? stored : undefined;
    const base = { featId: cf.featId, featName: 'Spelldrinker', kind: 'daily' as const };
    const picks: FeatDailyPick[] = [{ ...base, flag: 'spelldrinker', options, optionLabels, value,
        slotLabel: { en: 'after Harvest Blood, once per hour, up to 24 hours', it: 'dopo Raccogliere il Sangue, una volta all’ora, massimo 24 ore' } }];
    if (value?.startsWith('dragon-')) picks.push({ ...base, flag: 'spelldrinkerBreath', options: breathTypes,
        slotLabel: { en: 'dragon breath damage', it: 'danno del soffio del drago' }, value: cf.choiceMap?.spelldrinkerBreath ?? 'fire', noPickIsDefault: true });
    return picks;
}

/** A cast copy only. Never write into knownSpells, spellRanks or the permanent repertoire limits. */
export function spelldrinkerLoan(c: Character): { spell: LoadedSpell; rank: number } | undefined {
    const casting = bloodragerCasting(c);
    if (!casting) return;
    const cf = getEffectiveFeats(c).find(f => f.choiceMap?.spelldrinker && getFeatById(f.featId)?.id === 'spelldrinker');
    const value = cf?.choiceMap?.spelldrinker;
    if (!cf || !value) return;
    const rank = ranksFor(c).find(r => value.endsWith('-' + r));
    const row = rows.find(([trait]) => value === trait + '-' + rank);
    if (!rank || !row) return;
    const spell = getSpellById(row[3]);
    if (!spell) return;
    const type = cf.choiceMap?.spelldrinkerBreath;
    // Only a different damage type needs a second row next to an already learned Blazing Bolt.
    const breath = row[0] === 'dragon' && type && type !== 'fire' && breathTypes.includes(type) ? type : undefined;
    return { spell: { ...spell, traditions: [casting.tradition], spelldrinker: { breath } }, rank };
}

export function endSpelldrinker(c: Character): Character {
    const pending = (f: CharacterFeat) => f.choiceMap?.spelldrinker && getFeatById(f.featId)?.id === 'spelldrinker';
    // feats-grezzo: i preparativi chiudono anche il prestito sospeso da un cambio di livello.
    if (!c.feats?.some(pending)) return c;
    // feats-grezzo: preserva il piano e cancella solo la scelta giornaliera.
    return { ...c, feats: c.feats.map(f => {
        if (!pending(f)) return f;
        const choiceMap = { ...f.choiceMap };
        delete choiceMap.spelldrinker;
        delete choiceMap.spelldrinkerBreath;
        return { ...f, choiceMap };
    }) };
}
