/**
 * Aure che il testo dà come continue, senza un'azione per accenderle (decisione dell'utente: «se le aure sono azioni del giocatore da dover fare
 * durante un turno devono partire spente»): partono accese, si possono sospendere e lo «spento» è salvato come `off:<atomo della riga>`.
 * Non si salva niente di «acceso»: si ricava dalla scheda a ogni lettura (sotto il livello della fonte non c'è, risalendo torna).
 *  - Aura del Campione (Player Core 2: «You can suppress or resume the aura as a single action [...] it ends if you fall unconscious»; anche la Dedizione);
 *  - Stendardo del Comandante (Battlecry!: «As long as your banner is visible and in your possession, it provides an aura»; anche la Dedizione);
 *  - Benedizione eterna (Player Core: «You're continuously surrounded by a bless spell»; congedata, torna da sola dopo 1 minuto).
 */
import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getAncestryById, getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getConditionSlug } from './conditionModifiers';

interface DefaultOnAura {
    /** The atom of the row of the panel: its `off:` switches the whole aura off */
    atom: string;
    /** Other roll options of the same aura in the data (the RollOption of `value: true`) */
    also: string[];
    className?: string;
    /** Loader slugs of the feats that have the aura (or an effect of it) */
    feats: (slug: string, auraSlugs: string[]) => boolean;
    endsUnconscious?: boolean;
    /** The sheet says the aura is not there now: nothing lights it, and it comes back by itself */
    lost?: (character: Character) => boolean;
    /** Ancestry whose characters all have it */
    ancestry?: string;
}

/** The roll option the Sarangay feats read (Warding Jewel, Deflecting Jewel) */
export const HEAD_GEM_ATOM = 'has-sarangay-head-gem';

/** The switch of the champion's aura (class, second class or Champion Dedication) */
export const CHAMPION_AURA_ATOM = 'self:effect:champions-aura';

const AURAS: DefaultOnAura[] = [
    // Not an aura, same rule: every sarangay has the Head Gem privilege («a gem that houses your soul»; Warding Jewel: «While you possess your head gem»),
    // with or without the item in the inventory (the app does not run the privilege's GrantItem). Suspended when the gem is removed or destroyed.
    { atom: HEAD_GEM_ATOM, also: [], ancestry: 'Sarangay', feats: () => false },
    // The Champion Dedication gives the aura too («gain the champion's aura»): its Oath of the Defender has an `Aura` rule without the slug
    { atom: CHAMPION_AURA_ATOM, also: ['champions-aura'], className: 'Champion', feats: (slug, auras) => slug === 'champion-dedication' || auras.includes('champions-aura'), endsUnconscious: true },
    // The banner gives it while «visible and in your possession»: stowed, removed, stolen or destroyed there is none (utils/bannerPosition.ts)
    { atom: 'commanders-banner', also: [], className: 'Commander', feats: slug => slug === 'commander-dedication', lost: c => c.commanderTactics?.bannerPosition === 'gone' },
    { atom: 'self:effect:eternal-blessing', also: ['eternal-blessing-active'], feats: slug => slug === 'eternal-blessing' },
];

/**
 * The roll option is one of these auras', whoever has it or has lost it (unconscious, below the level, Dual Class off): only its «off» is ever
 * stored, and an «on» found in an older save is ignored, or it would keep the aura lit after the sheet stopped giving it
 */
export function isAuraDefaultOnAtom(atom: string): boolean {
    return AURAS.some(aura => aura.atom === atom || aura.also.includes(atom));
}

function aurasOnSheet(character: Character): DefaultOnAura[] {
    const level = character.level || 1;
    const feats = getEffectiveFeats(character).filter(f => (f.level ?? 0) <= level).map(f => getFeatById(f.featId));
    const unconscious = (character.conditions ?? []).some(c => getConditionSlug(c.id) === 'unconscious');
    return AURAS.filter(aura => {
        if ((aura.endsUnconscious && unconscious) || aura.lost?.(character)) return false;
        if (aura.ancestry && character.ancestryId && getAncestryById(character.ancestryId)?.name === aura.ancestry) return true;
        // Dual Class: the class may be the second class
        if (aura.className && hasClassFeatureOf(character, aura.className)) return true;
        return feats.some(f => !!f && aura.feats(f.id, (f.rules ?? []).filter(r => r.key === 'Aura').map(r => String((r as { slug?: unknown }).slug ?? ''))));
    });
}

/** The roll options of the continuous auras of the sheet that the player has not suspended (`off:<atom of the row>`). */
export function getAuraDefaultOnToggles(character: Character, offPrefix: string): string[] {
    const stored = new Set(character.activeToggles ?? []);
    return aurasOnSheet(character).filter(a => !stored.has(offPrefix + a.atom)).flatMap(a => [a.atom, ...a.also]);
}

/** The atom is the switch of a continuous aura of the sheet (its «off» is saved explicitly). */
export function hasAuraDefaultOn(character: Character, atom: string): boolean {
    return aurasOnSheet(character).some(a => a.atom === atom);
}
