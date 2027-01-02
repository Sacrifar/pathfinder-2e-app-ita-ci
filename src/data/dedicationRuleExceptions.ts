/**
 * Exceptions to the Dedication rule (Player Core 2 p.173, "Dedication Details"): after taking a Dedication feat you
 * can't take another Dedication until you have gained two other feats from that archetype.
 *
 * Keys are the archetype names in the same format as `character.archetypeDedications`: the Dedication feat name
 * without " dedication", lower case ("pathfinder agent", "familiar master"). Archetype names inside the values use
 * the same format. Source of each row: docs/audit/dedication-exceptions.md.
 *
 * The rule is a WARNING in the app, never a block (user decision 2026-11-08), so only exceptions that change what
 * counts as regular are listed here. Exceptions that the GM decides case by case (Cavalier's pledged cause) need no
 * entry: nothing is blocked, so the player can always take the Dedication.
 */

export interface DedicationRuleException {
    /** Feats OTHER than the Dedication required before another Dedication may be taken (default 2). */
    featsRequired?: number;
    /** Archetypes whose feats (their Dedication included) count as feats of this archetype for its requirement. */
    countsFromArchetypes?: string[];
    /** Dedications that may be taken while this archetype's requirement is still open. */
    exemptDedications?: string[];
    /** Feats (slug or Foundry _id) that do not count toward this archetype's requirement. */
    nonCountingFeats?: string[];
}

/** Archetypes that share one requirement and may be entered in any order (their feats all count for each other). */
function pooledGroup(archetypes: string[]): Record<string, DedicationRuleException> {
    return Object.fromEntries(archetypes.map(a => {
        const others = archetypes.filter(o => o !== a);
        return [a, { countsFromArchetypes: others, exemptDedications: others } satisfies DedicationRuleException];
    }));
}

export const DEDICATION_RULE_EXCEPTIONS: Record<string, DedicationRuleException> = {
    // Lost Omens Character Guide p.112 ("Pathfinder Society Archetypes"): a Pathfinder Agent can select one of the
    // Scrollmaster / Spellmaster / Swordmaster Dedications without completing Agent, and each feat of those archetypes
    // fulfils the Agent special requirement. User decision 2026-11-08: it holds for all three Dedications. Modelled as
    // one pooled group: the three PFS Dedications have no Special of their own in the data, so they share Agent's.
    ...pooledGroup(['pathfinder agent', 'scrollmaster', 'spellmaster', 'swordmaster']),
    // Character Guide p.93 ("Knights of Lastwall Archetypes"): same shape for Lastwall Sentry
    ...pooledGroup(['lastwall sentry', 'knight reclaimant', 'knight vigilant']),
    // Familiar Sage <-> Familiar Master (Tian Xia Character Guide); Familiar Master <-> Scion of Domora (Gatewalkers).
    // Sage and Scion are not declared mutually exempt (audit doubt B4), so they are two groups around Familiar Master.
    'familiar master': { countsFromArchetypes: ['familiar sage', 'scion of domora'], exemptDedications: ['familiar sage', 'scion of domora'] },
    'familiar sage': { countsFromArchetypes: ['familiar master'], exemptDedications: ['familiar master'] },
    'scion of domora': { countsFromArchetypes: ['familiar master'], exemptDedications: ['familiar master'] },
    // Character Guide p.101: Magaambyan Attendant can take Halcyon Speaker (L6, needs Attendant) at once; feats of both count
    'magaambyan attendant': { countsFromArchetypes: ['halcyon speaker'], exemptDedications: ['halcyon speaker'] },
    'halcyon speaker': { countsFromArchetypes: ['magaambyan attendant'] },
    // Guns & Gears (Remastered) p.140: "other than Beast Gunner Dedication until two other feats from Spellshot or Beast Gunner"
    'spellshot': { countsFromArchetypes: ['beast gunner'], exemptDedications: ['beast gunner'] },
    'beast gunner': { countsFromArchetypes: ['spellshot'] },
    // Guns & Gears (Remastered) p.54: Trapsmith Dedication even without the feats of Snarecrafter
    'snarecrafter': { exemptDedications: ['trapsmith'] },
    // Player Core 2 p.192: Cavalier's second Dedication closely tied to the pledged cause is the GM's call (no entry
    // needed, nothing is blocked); Hellfire Dispatches names Nidalese Horselord explicitly.
    'cavalier': { exemptDedications: ['nidalese horselord'] },
    // Lost Omens Divine Mysteries p.290: Cleric Dedication before taking two other Razmiran Priest feats
    'razmiran priest': { exemptDedications: ['cleric'] },
    // Pathfinder #151: Juggler needs one other feat instead of two
    'juggler': { featsRequired: 1 },
    // Feats that explicitly don't count toward the requirement. Both are granted class feats without the archetype
    // trait, which the tracking never counts anyway: listed so the rule stays correct if their data changes.
    'viking': { nonCountingFeats: ['sudden-charge'] }, // Viking Vindicator (Knights of Lastwall p.81)
    'pistol phenom': { nonCountingFeats: ['pistol-twirl'] }, // Pistol Phenom Dedication (Guns & Gears p.136)
    // TODO Spell Trickster (Grand Bazaar p.122): "the two feats you gain from the dedication don't count". The app does
    //      not grant those two feats yet; add their slugs to nonCountingFeats when it does.

    // Lost Omens Impossible Lands p.224 (AoN Archetypes ID=198): Jalmeri Heavenseeker Dedication can be taken without three
    // Student of Perfection feats; "two other feats from the Jalmeri Heavenseeker or Student of Perfection archetypes"
    'student of perfection': { countsFromArchetypes: ['jalmeri heavenseeker'], exemptDedications: ['jalmeri heavenseeker'] },
    'jalmeri heavenseeker': { countsFromArchetypes: ['student of perfection'] },
    // Hellfire Dispatches (p.32-37): Golden Legionnaire, Steel Falcon and Twilight Talon "even if you haven't taken more than
    // two non-dedication feats from the Eagle Knight archetype" = exempt from Eagle Knight's requirement (audit rows 10-12:
    // same sentence confirmed for the three in the manual and in the Foundry text; AoN checked for Golden Legionnaire).
    'eagle knight': { exemptDedications: ['golden legionnaire', 'steel falcon', 'twilight talon'] },

    // NOT implemented, waiting for a user decision (audit section B):
    // (Pistol Phenom, B6: resolved on AoN Feats ID=3251, Guns & Gears Remastered p.135: the "special entry" is the standard
    //  rule of two feats and the granted Pistol Twirl doesn't count: see 'pistol phenom' above.)
    // (Mythic destinies, B7: decided 2026-11-08 from War of Immortals: outside the rule of two feats, only a notice for
    //  a second destiny: see isMythicDestinyDedication / findExtraMythicDestinies in archetypeDedication.ts.)
    // Hellknight: nessuna eccezione (AoN Feats ID 8812, Hellfire Dispatches p.24): regola standard dei due talenti; Armiger/Signifer sono talenti dell'archetipo remaster
};

/** The rule exception of an archetype, if it has one (key: lower-case archetype name). */
export function getDedicationRuleException(archetypeNameLower: string): DedicationRuleException | undefined {
    return DEDICATION_RULE_EXCEPTIONS[archetypeNameLower];
}
