/**
 * Sheets saved while the ChoiceSets of a background shared one flag (Season of Ghosts «variant», Magical Experiment): the sheet
 * kept only the last value picked ("bitter", "scent"). It moves to the flag of the set that offers it, and the first set gets the
 * option that opens that one ("foundling", "enhanced-senses"). Imported by types/character.ts: leaf dependencies only.
 */
import type { Character } from '../types/character';
import type { LoadedBackground } from '../data/pf2e-loader';
import type { FoundryRuleElement } from './activeRules';
import { isGameDataReady } from '../data/gameDataStore';
import { manualRuleKey } from './manualRuleKey';

const offers = (rule: FoundryRuleElement, value: string): boolean =>
    Array.isArray(rule.choices) && (rule.choices as Array<{ value?: unknown }>).some(c => c?.value === value);

/** The rules the situational panel offered to tick by hand while a choice of the background was unmade */
const CONFIRMABLE_KEYS = new Set(['Sense', 'Resistance']);

/**
 * Sheets saved while an unmade background choice left rows to confirm by hand in the situational panel (Magical Experiment: senses,
 * resistance). The rows are gone and the pick alone decides, so a ticked row becomes the pick (as the heritage Speed rows do,
 * heritageChoiceMigration.ts). Read in rule order: the sense is asked only once «Sensi Potenziati» is picked.
 */
export function migrateConfirmedBackgroundRows(character: Character, backgroundById: (id: string) => LoadedBackground | undefined): Character {
    const toggles = character.activeToggles ?? [];
    if (!character.backgroundId || toggles.length === 0 || !isGameDataReady()) return character;
    const background = backgroundById(character.backgroundId);
    const rules = (background?.rules ?? []) as FoundryRuleElement[];
    if (!background) return character;
    const source = { kind: 'background' as const, id: background.id, name: background.name, slug: '' };
    const ticked = rules.filter(r => CONFIRMABLE_KEYS.has(String(r.key)) && Array.isArray(r.predicate))
        .map(r => ({ atoms: (r.predicate as unknown[]).filter((p): p is string => typeof p === 'string'), key: manualRuleKey(source, r) }))
        .filter(row => toggles.includes(row.key));
    if (ticked.length === 0) return character;
    const picks: Record<string, string> = { ...character.backgroundChoices };
    const consumed = new Set<string>();
    for (const set of rules) {
        if (set.key !== 'ChoiceSet' || typeof set.flag !== 'string' || typeof set.rollOption !== 'string' || !Array.isArray(set.choices) || picks[set.flag]) continue;
        // For each option, the ticked rows that waited for it or for a choice under it; the option with most rows wins (a tie: the first offered)
        const options = (set.choices as Array<{ value?: unknown }>).map(({ value }) => {
            const atom = `${set.rollOption as string}:${String(value)}`;
            return { value, keys: ticked.filter(row => row.atoms.some(a => a === atom || a.startsWith(`${atom}:`))).map(row => row.key) };
        });
        const best = options.reduce((a, b) => (b.keys.length > a.keys.length ? b : a), { value: undefined as unknown, keys: [] as string[] });
        if (typeof best.value !== 'string') continue;
        picks[set.flag] = best.value;
        // every ticked row of this choice is used up, or it would decide the pick again once the pick is cleared
        for (const option of options) for (const key of option.keys) consumed.add(key);
    }
    if (consumed.size === 0) return character;
    return { ...character, backgroundChoices: picks, activeToggles: toggles.filter(t => !consumed.has(t)) };
}

/** `backgroundById` comes from the caller: importing the loader here would grow the import cycle types/character is part of */
export function migrateSharedBackgroundChoice(character: Character, backgroundById: (id: string) => LoadedBackground | undefined): Character {
    const stored = character.backgroundChoices;
    // Without the game data nothing is read: the value stays stored and the sheet is migrated when it is opened
    if (!character.backgroundId || !stored || !isGameDataReady()) return character;
    const sets = ((backgroundById(character.backgroundId)?.rules ?? []) as FoundryRuleElement[]).filter(r => r.key === 'ChoiceSet');
    const [first, ...others] = sets;
    if (!first || typeof first.flag !== 'string' || typeof first.rollOption !== 'string') return character;
    const value = stored[first.flag];
    if (typeof value !== 'string' || offers(first, value)) return character;
    const prefix = `${first.rollOption}:`;
    for (const set of others) {
        if (typeof set.flag !== 'string' || !offers(set, value) || !Array.isArray(set.predicate)) continue;
        const parent = set.predicate.find((p): p is string => typeof p === 'string' && p.startsWith(prefix))?.slice(prefix.length);
        if (!parent || !offers(first, parent)) continue;
        return { ...character, backgroundChoices: { ...stored, [first.flag]: parent, [set.flag]: value } };
    }
    return character;
}
