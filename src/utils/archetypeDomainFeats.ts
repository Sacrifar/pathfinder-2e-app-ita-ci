/**
 * Archetype feats that grant a domain spell from a domain picked on the feat itself (audit lotto B).
 * Data + option helpers only: featChoiceParsing declares the choice, featChoiceOptions asks `getArchetypeDomainOptions`,
 * archetypeSpellFeats turns the stored domain into the focus spell.
 *
 *  - 'initial': the text says "select the X, Y or Z domain, you gain an initial domain spell" (Blessing of the Sun Gods,
 *    Listener's Boon, Diabolic Usurpation, Liberty's Promise). Repeatable, a different domain each time.
 *  - 'advanced': "an advanced domain spell from one domain you selected with <base feat>" (Advanced Seeker of Truths,
 *    Archdiabolic Usurpation, Liberty's Devotion), a different domain each time.
 *  - Godling: the Dedication's domain plus up to three claimed with Claim Cardinal Domains. Each day ONE domain is active
 *    (its initial spell is available, the others lie dormant); the advanced spell of every claimed domain is learned.
 *    The Mythic Point overcharge (all claimed domains for a minute) is a pick of the moment (CLAIM_OVERCHARGE_FLAG). Claiming a
 *    domain with a Mythic Point (the open slot) is the same ChoiceSet left empty and filled later; the app keeps no Mythic Point
 *    counter, so neither spend is tracked.
 *
 * Import note: this module imports featChoiceParsing (getFeatChoiceValue needs parseFeatChoices) and featChoiceParsing
 * imports the constants below. The cycle is harmless: both sides only use the other's exports inside functions, never
 * while the module is evaluated.
 */

import type { Character } from '../types/character';
import { getFeatById, getFeats, getSpellById } from '../data/pf2e-loader';
import { DOMAINS, getSelectedDomains } from './clericDomainSystem';
import { getDeityById } from '../data/deities';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getActiveFeats, getOwnedFeatEntries } from './featSlotUsage';
import type { LoadedFeat } from '../data/pf2e-loader';
import { ARCHETYPE_SPELL_PICKS, ARCHETYPE_SPELL_PICK_FLAG } from './archetypeSpellPicks';

export interface ArchetypeDomainFeat {
    /** Feat name (English, as in the data) */
    feat: string;
    /** ChoiceSet flag the picked domain is stored under */
    flag: string;
    kind: 'initial' | 'advanced';
    /** initial: the domains listed in the text */
    domains?: string[];
    /** advanced: the feat whose domains can be picked */
    baseFeat?: string;
}

export const ARCHETYPE_DOMAIN_FEATS: ArchetypeDomainFeat[] = [
    { feat: 'Blessing of the Sun Gods', flag: 'sunGodsDomain', kind: 'initial',
        domains: ['ambition', 'cities', 'darkness', 'dreams', 'family', 'fire', 'freedom', 'healing', 'moon', 'passion', 'sun'] },
    { feat: "Listener's Boon", flag: 'listenersBoonDomain', kind: 'initial', domains: ['fire', 'knowledge', 'protection', 'travel'] },
    { feat: 'Diabolic Usurpation', flag: 'diabolicDomain', kind: 'initial', domains: ['fire', 'trickery', 'tyranny'] },
    { feat: "Liberty's Promise", flag: 'libertyDomain', kind: 'initial', domains: ['freedom', 'truth', 'zeal'] },
    { feat: 'Advanced Seeker of Truths', flag: 'advancedSeekerDomain', kind: 'advanced', baseFeat: 'Seeker of Truths' },
    { feat: 'Archdiabolic Usurpation', flag: 'archdiabolicDomain', kind: 'advanced', baseFeat: 'Diabolic Usurpation' },
    { feat: "Liberty's Devotion", flag: 'libertyAdvancedDomain', kind: 'advanced', baseFeat: "Liberty's Promise" },
    // Rose Warden: "Select the freedom or zeal domain" (a second copy takes the other one); Holy Flower: the advanced spell of
    // a domain chosen with Holy Bloom (a second copy needs two Holy Bloom picks, one domain each)
    { feat: 'Holy Bloom', flag: 'holyBloomDomain', kind: 'initial', domains: ['freedom', 'zeal'] },
    { feat: 'Holy Flower', flag: 'holyFlowerDomain', kind: 'advanced', baseFeat: 'Holy Bloom' },
    // Hellknight Order of the Godclaw (lesser order benefit, hellknightOrderBenefits)
    { feat: 'Dedication to the Five', flag: 'dedicationFiveDomain', kind: 'initial', domains: ['duty', 'might', 'perfection', 'protection'] },
    { feat: 'Unholy Pact', flag: 'unholyPactDomain', kind: 'initial', domains: ['fire', 'trickery', 'tyranny'] },
];

/**
 * Feats whose text gives the cleric's Domain Initiate feat with a restricted domain ("You gain the cleric's Domain Initiate feat
 * but must select …"). The domain is the one picked on the feat (Seeker of Truths: of the spell picked on it); the sheet holds
 * one granted Domain Initiate per copy (ensureDomainInitiateGrants). errataSystem drops their generic GrantItem.
 */
export const DOMAIN_INITIATE_FEATS: readonly string[] = [
    'Dedication to the Five', 'Diabolic Usurpation', "Liberty's Promise", "Listener's Boon", 'Seeker of Truths', 'Unholy Pact',
];

export const CLAIM_CARDINAL_FEAT = 'Claim Cardinal Domains';
export const CLAIM_CARDINAL_FLAGS = ['claimedDomain1', 'claimedDomain2', 'claimedDomain3'];
const CLAIM_CARDINAL_MAX = 4; // "to a total maximum of four" (the Godling's own domain counts as the first)
export const GODLING_DEDICATION_FEAT = 'Godling Dedication';
/** ChoiceSet flag of the domain claimed with Godling Dedication */
export const GODLING_DOMAIN_FLAG = 'godlingDomain';
/** Daily pick (choiceMap of Claim Cardinal Domains): the domain the Godling draws power from today */
export const CLAIM_ACTIVE_FLAG = 'activeGodlingDomain';
/**
 * Pick (choiceMap of Claim Cardinal Domains) for the Mythic Point overcharge: "gaining access to all the domains you have
 * claimed for the next minute". A choice of the moment, set while the minute lasts and cleared when it ends.
 */
export const CLAIM_OVERCHARGE_FLAG = 'godlingOvercharge';
export const CLAIM_OVERCHARGE_ON = 'yes';

export const ARCHETYPE_DOMAIN_FLAGS: string[] = [...ARCHETYPE_DOMAIN_FEATS.map(d => d.flag), ...CLAIM_CARDINAL_FLAGS];

export function getArchetypeDomainDef(featName: string): ArchetypeDomainFeat | undefined {
    return ARCHETYPE_DOMAIN_FEATS.find(d => d.feat === featName);
}

type StoredFeat = NonNullable<Character['feats']>[number];

function storedDomain(cf: StoredFeat, lf: LoadedFeat, flag: string): string | undefined {
    const v = getFeatChoiceValue(cf, lf, flag);
    return v && DOMAINS[v] ? v : undefined;
}

/** The character's ACTIVE copies (at or below its level; archetype-slot copies with Free Archetype off do not count) of the feat named `featName`. */
function copiesOf(character: Character, featName: string): Array<{ cf: StoredFeat; lf: LoadedFeat }> {
    const lf = getFeats().find(f => f.name === featName);
    if (!lf) return [];
    const level = character.level || 1;
    return getActiveFeats(character)
        .filter(cf => (cf.level ?? 1) <= level && (cf.featId === lf.id || cf.featId === lf.rawId))
        .map(cf => ({ cf, lf }));
}

/** Domains picked on every copy of `featName` (flag-keyed). */
export function getPickedDomains(character: Character, featName: string, flag: string): string[] {
    return copiesOf(character, featName).map(({ cf, lf }) => storedDomain(cf, lf, flag)).filter((d): d is string => !!d);
}

/** Seeker of Truths stores a spell, not a domain: the domain whose initial spell it is. */
function seekerDomain(cf: StoredFeat, lf: LoadedFeat): string | undefined {
    const pick = getFeatChoiceValue(cf, lf, ARCHETYPE_SPELL_PICK_FLAG);
    if (!pick || !(ARCHETYPE_SPELL_PICKS['Seeker of Truths'] || []).includes(pick)) return undefined;
    return Object.keys(DOMAINS).find(d => getSpellById(DOMAINS[d].initialSpellId)?.name === pick);
}

function seekerDomains(character: Character): string[] {
    return copiesOf(character, 'Seeker of Truths').map(({ cf, lf }) => seekerDomain(cf, lf)).filter((d): d is string => !!d);
}

const domainInitiateSources = (): LoadedFeat[] => getFeats().filter(f => DOMAIN_INITIATE_FEATS.includes(f.name));

/** A Domain Initiate that one of the DOMAIN_INITIATE_FEATS gave (`grantedBy` is that feat): its domain is picked on that feat */
export function isDomainInitiateFromFeat(entry: StoredFeat): boolean {
    if (!entry.grantedBy || entry.featId !== 'domain-initiate' && entry.featId !== getFeatById('domain-initiate')?.rawId) return false;
    return domainInitiateSources().some(f => f.id === entry.grantedBy || f.rawId === entry.grantedBy);
}

/**
 * One granted Domain Initiate for every copy of the DOMAIN_INITIATE_FEATS, whatever its level (the readers filter by level).
 * Replaces the copies the data's GrantItem used to create, whose domain was picked from the unrestricted menu. Domain Initiate
 * can be taken more than once, so another copy on the sheet does not make these redundant. Same object when nothing changes.
 */
export function ensureDomainInitiateGrants(character: Character): Character {
    const feats = character.feats ?? [];
    const sources = domainInitiateSources();
    const wanted: StoredFeat[] = [];
    // Include future sources, but not suspended ones. Retain the full list for the write.
    for (const cf of getOwnedFeatEntries(character)) {
        const lf = sources.find(f => cf.featId === f.id || cf.featId === f.rawId);
        if (!lf) continue;
        const def = getArchetypeDomainDef(lf.name);
        const stored = def ? storedDomain(cf, lf, def.flag) : seekerDomain(cf, lf);
        const domain = stored && (!def?.domains || def.domains.includes(stored)) ? stored : undefined;
        wanted.push({
            featId: 'domain-initiate', level: cf.level ?? 1, source: 'bonus', slotType: cf.slotType, grantedBy: lf.id,
            ...(domain ? { choices: [domain], choiceMap: { domain } } : {}),
        });
    }
    const current = feats.filter(isDomainInitiateFromFeat);
    const signature = (list: StoredFeat[]) => list.map(f => `${f.grantedBy}|${f.level}|${f.slotType}|${f.choices?.[0] ?? ''}`).sort().join();
    if (signature(current) === signature(wanted)) return character;
    return { ...character, feats: [...feats.filter(f => !isDomainInitiateFromFeat(f)), ...wanted] };
}

/** Domains the character picked with the base feat of an 'advanced' feat. */
export function getBaseFeatDomains(character: Character, def: ArchetypeDomainFeat): string[] {
    if (def.baseFeat === 'Seeker of Truths') return seekerDomains(character);
    const base = def.baseFeat ? getArchetypeDomainDef(def.baseFeat) : undefined;
    return base ? getPickedDomains(character, base.feat, base.flag) : [];
}

/**
 * Options of the domain choice with this flag. `character` is the character without the feat being edited, like the other
 * pickers (a domain already used by another copy of the same feat is not offered again).
 */
export function getArchetypeDomainOptions(character: Character | undefined, flag: string): string[] {
    if (flag.startsWith('claimedDomain')) {
        if (!character) return Object.keys(DOMAINS);
        const taken = getGodlingPortfolio(character);
        return Object.keys(DOMAINS).filter(d => !taken.includes(d));
    }
    if (flag === GODLING_DOMAIN_FLAG) {
        const claimed = character ? getClaimedDomains(character) : [];
        return Object.keys(DOMAINS).filter(d => !claimed.includes(d));
    }
    const def = ARCHETYPE_DOMAIN_FEATS.find(d => d.flag === flag);
    if (!def) return [];
    const listed = def.kind === 'initial' ? (def.domains || []).filter(d => !!DOMAINS[d]) : undefined;
    if (!character) return listed ?? [];
    const taken = getPickedDomains(character, def.feat, def.flag);
    const pool = listed ?? getBaseFeatDomains(character, def).filter((d, i, a) => a.indexOf(d) === i && !!DOMAINS[d]?.advancedSpellId);
    // These feats give a Domain Initiate ("a different domain each time"): not a domain another Domain Initiate already holds.
    // The copies this same feat granted do not count (its other picks are in `taken`)
    const own = DOMAIN_INITIATE_FEATS.includes(def.feat) ? getFeats().find(f => f.name === def.feat) : undefined;
    // feats-grezzo: getSelectedDomains filtra da sé le copie attive al livello; qui si tolgono solo le copie concesse da questo talento
    const held = own
        ? getSelectedDomains({ ...character, feats: (character.feats ?? []).filter(f => !(isDomainInitiateFromFeat(f) && f.grantedBy === own.id)) })
        : [];
    return pool.filter(d => !taken.includes(d) && !held.includes(d));
}

// ---- Devout Magic (Champion Dedication): "a devotion spell of your choice listed in the devotion spells class feature,
// following the same restrictions": Shields of the Spirit, or the spell of the deity's divine font.
export const DEVOUT_MAGIC_FEAT = 'Devout Magic';
export const DEVOUT_MAGIC_FLAG = 'devoutMagicSpell';
export const DEVOUT_MAGIC_SPELLS = ['Shields of the Spirit', 'Lay on Hands', 'Touch of the Void'];

/** Devotion spells the deity's font does not allow (none without a deity: the restriction cannot be applied). */
export function getDevoutMagicBlocked(character: Character | undefined): string[] {
    const deity = character?.deityId ? getDeityById(character.deityId) : undefined;
    if (!deity) return [];
    if (deity.font === 'both') return [];
    if (deity.font === 'heal') return ['Touch of the Void'];
    if (deity.font === 'harm') return ['Lay on Hands'];
    return ['Lay on Hands', 'Touch of the Void'];
}

/**
 * Is the stored Devout Magic spell granted? It must be in the list and allowed by the deity's font as it is NOW: the choice
 * stays stored when the deity changes (builder invariant), but a spell the new deity forbids is not granted.
 */
export function isDevoutMagicSpellAllowed(character: Character | undefined, spell: string): boolean {
    return DEVOUT_MAGIC_SPELLS.includes(spell) && !getDevoutMagicBlocked(character).includes(spell);
}

/** The domain picked with Godling Dedication ("Choose one domain to claim"), if any. */
export function getGodlingDomain(character: Character): string | undefined {
    return getPickedDomains(character, GODLING_DEDICATION_FEAT, GODLING_DOMAIN_FLAG)[0];
}

/**
 * Domains laid claim to with Claim Cardinal Domains: at most three, none repeated, and never the Godling Dedication's own
 * domain ("a total maximum of four" counts it; a domain already owned cannot be claimed again).
 */
export function getClaimedDomains(character: Character): string[] {
    const own = getGodlingDomain(character);
    const out: string[] = [];
    for (const { cf, lf } of copiesOf(character, CLAIM_CARDINAL_FEAT)) {
        for (const flag of CLAIM_CARDINAL_FLAGS) {
            const d = getFeatChoiceValue(cf, lf, flag);
            if (d && DOMAINS[d] && d !== own && !out.includes(d) && out.length < CLAIM_CARDINAL_MAX - 1) out.push(d);
        }
    }
    return out;
}

/** Every domain of the Godling's portfolio: the dedication's own, then the claimed ones. */
export function getGodlingPortfolio(character: Character): string[] {
    const own = getGodlingDomain(character);
    return [...(own ? [own] : []), ...getClaimedDomains(character)];
}

/**
 * The domain the Godling draws power from today ("each day ... decide which of your domains you are currently drawing
 * from"): the daily pick stored on Claim Cardinal Domains when it is one of the portfolio, else the dedication's own
 * domain (or the first claimed one). Without Claim Cardinal Domains the only domain is the dedication's.
 */
export function getActiveGodlingDomain(character: Character): string | undefined {
    const portfolio = getGodlingPortfolio(character);
    const claim = copiesOf(character, CLAIM_CARDINAL_FEAT)[0];
    const picked = claim?.cf.choiceMap?.[CLAIM_ACTIVE_FLAG];
    if (picked && portfolio.includes(picked)) return picked;
    return portfolio[0];
}

/**
 * The Godling has spent a Mythic Point to overcharge ("gaining access to all the domains you have claimed for the next
 * minute"): every domain of the portfolio gives its initial spell, not only the day's active one. Needs Claim Cardinal
 * Domains with at least one domain claimed (without it there is no other domain to open).
 */
export function isGodlingOvercharged(character: Character): boolean {
    if (getClaimedDomains(character).length === 0) return false;
    const claim = copiesOf(character, CLAIM_CARDINAL_FEAT)[0];
    return claim?.cf.choiceMap?.[CLAIM_OVERCHARGE_FLAG] === CLAIM_OVERCHARGE_ON;
}

/**
 * Long rest / daily preparations: "access to only one domain until your next daily preparations", so a stored overcharge
 * (a choice of the moment the player switched on) ends. The minute itself is not timed: the flag stays until then and can
 * be switched off by hand. Returns the same object when nothing is stored.
 */
export function resetGodlingOverchargeOnRest(character: Character): Character {
    const lf = getFeats().find(f => f.name === CLAIM_CARDINAL_FEAT);
    if (!lf || !(character.feats || []).some(cf => (cf.featId === lf.id || cf.featId === lf.rawId) && cf.choiceMap?.[CLAIM_OVERCHARGE_FLAG] !== undefined)) return character;
    return {
        ...character,
        feats: character.feats.map(cf => {
            if (!(cf.featId === lf.id || cf.featId === lf.rawId) || cf.choiceMap?.[CLAIM_OVERCHARGE_FLAG] === undefined) return cf;
            const { [CLAIM_OVERCHARGE_FLAG]: _ended, ...choiceMap } = cf.choiceMap;
            return { ...cf, choiceMap };
        }),
    };
}
