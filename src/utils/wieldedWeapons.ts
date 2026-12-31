import type { Character, EquippedItem } from '../types';
import { getFeatById, type LoadedWeapon } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue } from './featChoiceParsing';
import { activeEquipment } from './grantedItemsActive';

export const FOURBERIE_STANCE = 'stance:fanes-fourberie';

/** A card uses a real weapon profile only while the stance is active. */
export function getFourberie(character: Character) {
    // Prefer the enchanted deck. Its inventory id, runes and customizations survive stance changes.
    const decks = activeEquipment(character.equipment).filter(item => item.id === 'EsqFTJXcmzfngRgL' || item.id === 'Q4KkKGGXq4bNGHh2');
    const deck = decks.find(item => item.runes) ?? decks[0];
    if (!deck) return;
    const feat = getFeatById('80CEAB05TP5ki9iW');
    const entry = feat && getEffectiveFeats(character).find(f => f.featId === feat.id || f.featId === feat.rawId);
    if (!entry || !feat) return;
    const choice = getFeatChoiceValue(entry, feat, 'cardWeapon');
    const active = character.activeToggles?.includes(FOURBERIE_STANCE);
    return { deck, feat, entry, choice, active };
}

/** The card takes one hand for both Strikes and sheet predicates. Keep the
 * inventory id for runes and actions, and never write the grip to the deck. */
export function wieldedWeapons(character: Character, weapons: LoadedWeapon[], entries = activeEquipment(character.equipment)) {
    const cards = character.activeToggles?.includes(FOURBERIE_STANCE) ? getFourberie(character) : undefined;
    const profile = cards && (cards.choice === 'dagger' || cards.choice === 'dart')
        ? weapons.find(w => w.name.toLowerCase() === cards.choice) : undefined;
    const held: { item: EquippedItem; def: LoadedWeapon | undefined }[] = [];
    for (const item of entries) {
        if (profile && item === cards?.deck) held.push({ item: { ...item, wielded: { hands: 1 } }, def: profile });
        else if (item.wielded) {
            const base = weapons.find(w => w.id === item.id);
            const melee = item.wielded.melee && base?.meleeUsage;
            const def = base && melee ? {
                ...base, rangedGroup: base.group, group: melee.group, traits: melee.traits ?? [],
                // Treasure Vault: Bow Staff and Mikazuki need both hands as melee weapons.
                ...(base.usage === 'held-in-one-plus-hands' && base.group === 'bow'
                    && (melee.group === 'club' || melee.group === 'flail') && { hands: 2, usage: 'held-in-two-hands' }),
                damage: '1' + melee.damage.die, damageType: melee.damage.type, range: null, reload: '-',
            } : base && item.wielded.stabilized ? { ...base, stabilized: true } : base;
            held.push({ item, def });
        }
    }
    return held;
}
