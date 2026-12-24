import { useState } from 'react';
import {
    BLAST_BASE_DAMAGE_TYPES, DEFAULT_BLAST_INFUSION, getBlastSelectableDamageTypes,
    WEAPON_INFUSION_MELEE_TRAITS, WEAPON_INFUSION_RANGED_KEYS, type BlastInfusionState,
} from '../../../utils/kineticistBlast';
import { MOBILE_SHEET_TAB_MAX_ENTRIES } from '../../../utils/mobileSheetTab';
import { setItemNoRetry } from '../../../utils/safeStorage';

const storageKey = 'pf2e-blast-preferences';
const elements = Object.keys(BLAST_BASE_DAMAGE_TYPES);

// The card has a single damage selector, including types granted by Weapon Infusion.
type Card = Omit<BlastInfusionState, 'damageType'> & { melee: boolean; damageType: string };
type Attack = Pick<Card, 'situational' | 'forcefulStep'>;
type SavedCard = Omit<Card, keyof Attack>;
const defaultCard: SavedCard = { melee: false, damageType: '', meleeTrait: '', rangedOption: '' };
type Preferences = { element: string; cards: Record<string, SavedCard> };

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Validate against all possible options here. Current gates and feat access only
// affect rendering, so lowering the level never destroys a saved choice.
function parsePreferences(value: Record<string, unknown>): Preferences {
    const cards: Record<string, SavedCard> = {};
    if (isRecord(value.cards)) {
        for (const element of elements) {
            for (const actions of ['one', 'two']) {
                const key = `${element}-${actions}`;
                const card = value.cards[key];
                if (!isRecord(card)) continue;
                cards[key] = {
                    melee: card.melee === true,
                    damageType: getBlastSelectableDamageTypes(element, true, true).find(dt => dt === card.damageType) ?? '',
                    meleeTrait: WEAPON_INFUSION_MELEE_TRAITS.find(tr => tr === card.meleeTrait) ?? '',
                    rangedOption: WEAPON_INFUSION_RANGED_KEYS.find(k => k === card.rangedOption) ?? '',
                };
            }
        }
    }
    return { element: elements.find(e => e === value.element) ?? '', cards };
}

function readEntries(): Map<string, Preferences> {
    const entries = new Map<string, Preferences>();
    try {
        const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
        if (Array.isArray(data)) {
            for (const pair of data.slice(-MOBILE_SHEET_TAB_MAX_ENTRIES)) {
                if (Array.isArray(pair) && typeof pair[0] === 'string' && pair[0] && isRecord(pair[1])) {
                    entries.set(pair[0], parsePreferences(pair[1]));
                }
            }
        }
    } catch {
        // Blocked storage or invalid JSON: the controls still work in memory.
    }
    return entries;
}

/** Mounted per character. Only user input writes to the device. */
export function useBlastPreferences(id: string) {
    const [prefs, setPrefs] = useState<Preferences>(() => readEntries().get(id) ?? { element: '', cards: {} });
    // Attack-specific modifiers live only for this mount, even for legacy saves.
    const [attacks, setAttacks] = useState<Record<string, Attack>>({});
    const save = (change: (current: Preferences) => Preferences) => {
        // Keep this panel on its own element, but merge the edit into the latest saved choices.
        setPrefs(change);
        if (!id) return;
        const entries = readEntries();
        const next = change(entries.get(id) ?? prefs);
        entries.delete(id);
        entries.set(id, next);
        setItemNoRetry(storageKey, JSON.stringify([...entries].slice(-MOBILE_SHEET_TAB_MAX_ENTRIES)));
    };
    const getCard = (key: string): Card => ({
        ...DEFAULT_BLAST_INFUSION, ...(prefs.cards[key] ?? defaultCard), ...attacks[key],
    });
    return {
        selectedElement: prefs.element,
        setSelectedElement: (element: string) => save(current => ({ ...current, element })),
        getCard,
        updateCard: (key: string, { situational, forcefulStep, ...patch }: Partial<Card>) => {
            if (situational !== undefined || forcefulStep !== undefined) {
                setAttacks(previous => ({
                    ...previous,
                    [key]: {
                        situational: situational ?? previous[key]?.situational ?? false,
                        forcefulStep: forcefulStep ?? previous[key]?.forcefulStep ?? 0,
                    },
                }));
            }
            if (Object.keys(patch).length) {
                save(current => ({
                    ...current,
                    cards: { ...current.cards, [key]: { ...(current.cards[key] ?? defaultCard), ...patch } },
                }));
            }
        },
    };
}
