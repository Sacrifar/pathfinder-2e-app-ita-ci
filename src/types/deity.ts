/**
 * Deity Types for Pathfinder 2e (Remaster: no alignment; sanctification, edicts and anathema instead)
 */

export type DeityFont = 'heal' | 'harm' | 'both' | 'none';

export type DeityCategory = 'deity' | 'pantheon' | 'covenant' | 'philosophy';

/** One deity as generated from the Foundry pack (src/data/deitiesData.json). */
export interface DeityData {
    id: string;          // 'deity-<slug of name>' (stored in character.deityId)
    rawId: string;       // Foundry _id
    name: string;
    category: DeityCategory;
    group: string;       // Foundry folder, e.g. "Core Gods", "Empyreal Lords"
    source: string;
    remaster: boolean;

    // Remaster sanctification: clerics/champions of this deity can or must be holy/unholy
    sanctification?: { modal: 'can' | 'must'; what: Array<'holy' | 'unholy'> };

    // Divine mechanics
    font: DeityFont;
    domains?: string[];           // DOMAINS ids (clericDomainSystem), already mapped to remaster names
    alternateDomains?: string[];
    weapons?: Array<{ id: string; name: string }>;  // weapon slugs (several for pantheons)
    skills?: string[];            // skill ids, e.g. 'society'
    attributes?: string[];        // divine attribute options, e.g. ['con', 'int']
    spells?: Array<{ rank: number; name: string }>; // cleric spells

    // Flavor (plain text, as in the Foundry description)
    title?: string;
    areasOfConcern?: string;
    edicts?: string;
    anathema?: string;
    symbol?: string;
    sacredAnimal?: string;
    sacredColors?: string;
    members?: string;    // pantheon / covenant members
}

export interface DeityRef {
    id: string;
    name: string;
    nameIt?: string;
}

/** Deity as used by the app (deities.ts adds Italian names and resolved weapon/skill references). */
export interface Deity extends Omit<DeityData, 'weapons' | 'skills' | 'domains'> {
    nameIt?: string;
    categories: string[];
    domains: string[];
    favoredWeapons: DeityRef[];
    /** First favored weapon (kept for single-weapon consumers) */
    favoredWeapon?: DeityRef;
    skills: DeityRef[];
    /** First divine skill (kept for single-skill consumers) */
    skill?: DeityRef;
}
