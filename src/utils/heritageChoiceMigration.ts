/**
 * Sheets saved while an unmade heritage choice was a row of the situational panel: the player could tick the Speed row by hand
 * (Gnome Kijimuna, Swimming Animal) instead of picking. The row is gone and the pick alone decides the Speed, so the ticked row
 * becomes the pick. Imported by types/character.ts: leaf dependencies only.
 */
import type { Character } from '../types/character';
import type { LoadedHeritage } from '../data/pf2e-loader';
import type { FoundryRuleElement } from './activeRules';
import { isGameDataReady } from '../data/gameDataStore';
import { manualRuleKey } from './manualRuleKey';
import { defaultChoiceFlag } from './choiceFlag';

/** `heritageById` comes from the caller: importing the loader here would grow the import cycle types/character is part of */
export function migrateConfirmedHeritageSpeed(character: Character, heritageById: (id: string) => LoadedHeritage | undefined): Character {
    const toggles = character.activeToggles ?? [];
    // Without the game data nothing is read: the ticked row stays stored and the sheet is migrated when it is opened
    if (!character.heritageId || toggles.length === 0 || !isGameDataReady()) return character;
    const heritage = heritageById(character.heritageId);
    if (!heritage) return character;
    const rules = (heritage.rules ?? []) as FoundryRuleElement[];
    const speedRules = rules.filter(r => r.key === 'BaseSpeed');
    const consumed = new Set<string>();
    const picks: Record<string, string> = {};
    for (const choice of rules) {
        if (choice.key !== 'ChoiceSet' || typeof choice.rollOption !== 'string' || !Array.isArray(choice.choices)) continue;
        const flag = typeof choice.flag === 'string' ? choice.flag : defaultChoiceFlag(heritage.name);
        if (character.heritageChoices?.[flag]) continue;
        // For each option, the ticked Speed rows that waited for it; the option with most rows wins (a tie: the first offered)
        const ticked = (choice.choices as Array<{ value?: unknown }>).map(({ value }) => ({
            value,
            keys: speedRules.filter(r => Array.isArray(r.predicate) && r.predicate.length === 1 && r.predicate[0] === `${choice.rollOption as string}:${String(value)}`)
                .map(r => manualRuleKey({ kind: 'heritage', id: heritage.id, name: heritage.name, slug: '' }, r))
                .filter(key => toggles.includes(key)),
        }));
        const best = ticked.reduce((a, b) => (b.keys.length > a.keys.length ? b : a), { value: undefined as unknown, keys: [] as string[] });
        if (typeof best.value !== 'string') continue;
        picks[flag] = best.value;
        // every ticked row of this choice is used up, or it would decide the pick again once the pick is cleared
        for (const option of ticked) for (const key of option.keys) consumed.add(key);
    }
    if (Object.keys(picks).length === 0) return character;
    return { ...character, heritageChoices: { ...character.heritageChoices, ...picks }, activeToggles: toggles.filter(t => !consumed.has(t)) };
}
