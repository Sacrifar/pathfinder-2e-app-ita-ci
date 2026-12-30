/**
 * Hellknight order benefits (Hellfire Dispatches p. 24-29).
 *  - Order Training: "You gain the lesser order benefit for the Hellknight order to which you belong."
 *  - Advanced Order Training: "You gain the greater order benefit ..."
 *  - Order Cross-Training: "the lesser order benefit of a Hellknight order other than the one to which you belong",
 *    a different order each time.
 * The benefits are feats rebuilt on every recalculation from the order picked on the Hellknight Dedication, tagged with
 * the feat that gives them (so removing that feat removes them) at its level (nothing is deleted because of level).
 */
import type { Character, CharacterFeat } from '../types/character';
import { HELLKNIGHT_ORDER_BENEFITS } from '../data/hellknightOrders';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { ensureGrantedFeats, type GrantedFeatSpec } from './ensureGrantedFeat';
import { grantTimedTempHp } from './tempHpFromEffect';
import { getEffectiveFeats, getOwnedFeatEntries } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';
import { getFeatChoiceValue } from './featChoiceParsing';
import { DOMAINS, splinterSpellRank } from './clericDomainSystem';

export const HELLKNIGHT_ORDER_FLAG = 'hellknightOrder';
export const HELLKNIGHT_CROSS_ORDER_FLAG = 'hellknightCrossOrder';
export const DEDICATION_FIVE_DOMAIN_FLAG = 'dedicationFiveDomain';

type FeatsOwner = Pick<Character, 'feats' | 'variantRules'>;

/** Stored entries of a feat (slug or Foundry id), whatever their level */
function entriesOf(feats: readonly CharacterFeat[], slug: string): CharacterFeat[] {
    const rawId = getFeatById(slug)?.rawId;
    return feats.filter(f => f.featId === slug || f.featId === rawId);
}

function pickOf(entry: CharacterFeat, slug: string, flag: string): string | undefined {
    const feat = getFeatById(slug);
    const value = feat ? getFeatChoiceValue(entry, feat, flag) : undefined;
    return value && value in HELLKNIGHT_ORDER_BENEFITS ? value : undefined;
}

/** The order picked on the Hellknight Dedication, if any */
export function getHellknightOrder(character: FeatsOwner): string | undefined {
    const entry = entriesOf(getOwnedFeatEntries(character), 'hellknight-dedication')[0];
    return entry ? pickOf(entry, 'hellknight-dedication', HELLKNIGHT_ORDER_FLAG) : undefined;
}

/** True when a feat of the sheet gives a benefit of your own order: the Dedication's order must then be picked */
export function needsHellknightOrder(character: FeatsOwner): boolean {
    const feats = getOwnedFeatEntries(character);
    return entriesOf(feats, 'order-training').length > 0 || entriesOf(feats, 'advanced-order-training').length > 0;
}

/** Rebuild the benefit feats. Pure: returns the same object when nothing changes. */
export function ensureHellknightOrderFeats(character: Character): Character {
    // feats-grezzo: rigenera le voci concesse sulla lista completa, anche sopra il livello (niente si perde per il livello)
    const feats = character.feats ?? [];
    const order = getHellknightOrder(character);
    const owned = getOwnedFeatEntries(character);

    const specsFor = (granter: string, benefitOf: (entry: CharacterFeat) => string | undefined): GrantedFeatSpec[] => {
        const bySlug = new Map<string, GrantedFeatSpec>();
        for (const entry of entriesOf(owned, granter).sort((a, b) => (a.level ?? 1) - (b.level ?? 1))) {
            const slug = benefitOf(entry);
            const benefit = slug ? getFeatById(slug) : undefined;
            if (!slug || !benefit || bySlug.has(slug)) continue;
            bySlug.set(slug, { slug, rawIds: benefit.rawId ? [benefit.rawId] : [], level: entry.level ?? 1, slotType: entry.slotType });
        }
        return [...bySlug.values()];
    };

    const grants: Array<[string, GrantedFeatSpec[]]> = [
        ['order-training', specsFor('order-training', () => order && HELLKNIGHT_ORDER_BENEFITS[order].lesser)],
        ['advanced-order-training', specsFor('advanced-order-training', () => order && HELLKNIGHT_ORDER_BENEFITS[order].greater)],
        ['order-cross-training', specsFor('order-cross-training', entry => {
            const other = pickOf(entry, 'order-cross-training', HELLKNIGHT_CROSS_ORDER_FLAG);
            return other && other !== order ? HELLKNIGHT_ORDER_BENEFITS[other].lesser : undefined;
        })],
    ];

    let next = feats;
    for (const [tag, wanted] of grants) {
        next = ensureGrantedFeats(next, tag, wanted, { variantRules: character.variantRules, feats: next });
    }
    return next === feats ? character : { ...character, feats: next };
}

/**
 * Blessing of the Five: "the 3-action version of heal, heightened to a rank one lower than half your level rounded up".
 * The roll appended to the action's text (the 3-action version heals 1d8 per rank).
 */
export function blessingOfTheFiveRoll(character: Pick<Character, 'level'>, language: 'en' | 'it'): string {
    const rank = Math.max(1, getAutoHeightenRank(character.level) - 1);
    const label = language === 'it' ? `<strong>Guarire</strong> a 3 azioni di grado ${rank}` : `3-action <strong>Heal</strong> at rank ${rank}`;
    return `<p>${label}: @Damage[${rank}d8[healing,vitality]]</p>`;
}

/**
 * Dedication to the Five: "Whenever you cast the focus spell gained from this feat, you gain temporary Hit Points equal
 * to twice the spell's rank that last for 1 round." A focus spell is heightened to half your level rounded up.
 * Temporary Hit Points don't stack: the higher value stays. Same object when nothing changes.
 */
export function applyDedicationToFiveTempHp(character: Character, spellId: string): Character {
    return grantTimedTempHp(character, getDedicationToFiveTempHp(character, spellId), 'dedication-to-the-five', 'turn-start');
}

/** The temporary Hit Points casting this spell gives (0 when it is not the Dedication to the Five domain spell) */
export function getDedicationToFiveTempHp(character: Character, spellId: string): number {
    const feat = getFeatById('dedication-to-the-five');
    if (!feat) return 0;
    const spell = getSpellById(spellId);
    const cast = spell?.id ?? spellId;
    const isOwnSpell = getEffectiveFeats(character).some(f => {
        if (f.featId !== feat.id && f.featId !== feat.rawId) return false;
        const domain = getFeatChoiceValue(f, feat, DEDICATION_FIVE_DOMAIN_FLAG);
        return !!domain && DOMAINS[domain]?.initialSpellId === cast;
    });
    if (!isOwnSpell) return 0;
    return 2 * ((spell && splinterSpellRank(character, spell)) ?? getAutoHeightenRank(character.level));
}
