/**
 * The ticks the player armed and the character they were armed on. A tick lives on outside the sheet (optionalRollStore): when its source is no
 * longer where the rule asks (put away, taken off, no longer invested, condition gone, another character), its checkbox goes away and the next roll
 * would still add it, or it would come back already armed. So on every change of the character each armed tick is looked up again in what is
 * offered now: found, it stays armed (with today's numbers); gone, it is switched off. A tick whose id moved with the list is found again by its
 * shape (tickIdentity.ts).
 *  - A tick of the sheet is looked up in the sheet's list.
 *  - A tick of a weapon card (`weapon:<card>|<tick>`, its own ones included: Backswing, the dice of the Oathbow) is looked up among the ticks of
 *    that card, as the dice window builds them (melee and thrown). A card that is gone (the weapon stowed) takes all its ticks with it.
 * Ticks that neither held before are left alone: those of a spell's window end with it (`castBound`).
 */
import type { Character, EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { clearArmedModifiers, getArmedModifiers, refreshArmedModifiers, reservedForWindow } from './optionalRollStore';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { itemKey } from './equipmentInstance';
import { findTickAgain } from './tickIdentity';

let last: Character | null = null;
/** The list of the last character it was worked out for: the next change compares with it without building it again */
let known: { of: Character; list: OptionalRollModifier[] } | null = null;

const offeredBy = (character: Character): OptionalRollModifier[] =>
    (known?.of === character ? known.list : listOptionalRollModifiers(character, { forStrike: true }));

/** The card of `weapon:<card>|<tick>` (the card's key may hold a `|`, the tick's id never does) */
function cardOf(id: string): string | undefined {
    const cut = id.lastIndexOf('|');
    return id.startsWith('weapon:') && cut > 0 ? id.slice('weapon:'.length, cut) : undefined;
}

/** The ticks of each weapon card asked for (undefined: the sheet has no such card), with the ids the card gives them */
function cardTicks(character: Character, keys: ReadonlySet<string>): Map<string, OptionalRollModifier[]> {
    const out = new Map<string, OptionalRollModifier[]>();
    for (const strike of getEquippedStrikeItems(character, getWeapons())) {
        const key = itemKey(strike);
        if (!keys.has(key) || out.has(key)) continue;
        const views = buildWeaponStrikeViews(character, strike.weaponData, strike as unknown as EquippedItem, strike.isTwoHanded, () => '');
        out.set(key, [...(views.view.optionalModifiers ?? []), ...(views.thrown?.optionalModifiers ?? [])]);
    }
    return out;
}

/** To call whenever the character on the sheet changes, the first time it is shown included */
export function syncArmedTicks(current: Character): void {
    const previous = last;
    last = current;
    if (!previous || previous === current) return;
    if (previous.id !== current.id) { clearArmedModifiers(); return; }
    const armed = getArmedModifiers();
    if (armed.length === 0) return;
    const cards = new Set(armed.flatMap(m => cardOf(m.id) ?? []));
    const cardsBefore = cards.size ? cardTicks(previous, cards) : new Map<string, OptionalRollModifier[]>();
    const cardsNow = cards.size ? cardTicks(current, cards) : new Map<string, OptionalRollModifier[]>();
    const sheetTicks = armed.some(m => cardOf(m.id) === undefined);
    const before = sheetTicks ? offeredBy(previous) : [];
    const offered = sheetTicks ? listOptionalRollModifiers(current, { forStrike: true }) : [];
    if (sheetTicks) known = { of: current, list: offered };
    refreshArmedModifiers(tick => {
        const card = cardOf(tick.id);
        const [was, is] = card === undefined ? [before, offered] : [cardsBefore.get(card), cardsNow.get(card)];
        // a card the sheet did not have is not a card: the scoped ticks of other windows are left alone
        if (!was) return tick;
        // the card is gone: every tick of it goes, also one its rebuilt views never listed
        if (card !== undefined && is === undefined) return null;
        // Only the reload leaves the sheet on opening. Furious Finish still follows the current Rage.
        if (tick.source === 'Crossbow Crack Shot' && reservedForWindow(tick)) return tick;
        // neither list ever held it: not this module's to judge
        if (!was.some(m => m.id === tick.id) && !(is ?? []).some(m => m.id === tick.id)) return tick;
        return findTickAgain(tick, is ?? []) ?? null;
    });
}

/** Forgets the character seen last (tests) */
export function resetArmedTickSync(): void { last = null; known = null; }
