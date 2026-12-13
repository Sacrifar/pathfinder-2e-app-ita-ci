/**
 * Option lists for archetype dedication choices that Foundry stores as class-feature items
 * (Druid Dedication order, Oracle Dedication mystery, Hybrid Study Spell study).
 * Values are the Foundry `_id` of the class feature (so `getClassFeatureSkills` also works on them).
 * Kept separate from archetypeSpellFeats.ts so featChoiceParsing can import it without a cycle.
 */

import { MAGUS_STUDIES } from './magusSpellcasting';
import { getActiveFeats } from './featSlotUsage';
import { DOMAINS, getSelectedDomains } from './clericDomainSystem';
import { getFeats } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { getClassFeatureFiles, topLevelFiles } from '../data/classFeatureFiles';

interface RawClassFeature {
    _id?: string;
    name?: string;
    system?: {
        description?: { value?: string };
        traits?: { otherTags?: string[] };
    };
}

// The top-level class-feature files, from the game-data blob (read inside the functions: throws before loadGameData() resolves)
const classFeatureModules = () => getClassFeatureFiles<RawClassFeature>('getClassFeatureOptions', topLevelFiles, 'top-level');

export interface ClassFeatureOption {
    id: string;
    name: string;
    slug: string;
    description: string;
}

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function featuresWithTag(tag: string): ClassFeatureOption[] {
    const out: ClassFeatureOption[] = [];
    for (const m of Object.values(classFeatureModules())) {
        const d = m.default;
        if (!d?._id || !d.name || !d.system?.traits?.otherTags?.includes(tag)) continue;
        out.push({ id: d._id, name: d.name, slug: slugify(d.name), description: d.system?.description?.value || '' });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
}

let orders: ClassFeatureOption[] | null = null;
let mysteries: ClassFeatureOption[] | null = null;

/** Every druidic order (Foundry tag druid-order) */
export function getDruidOrderFeatures(): ClassFeatureOption[] {
    return (orders ??= featuresWithTag('druid-order'));
}

/** Every oracle mystery (Foundry tag oracle-mystery) */
export function getOracleMysteryFeatures(): ClassFeatureOption[] {
    return (mysteries ??= featuresWithTag('oracle-mystery'));
}

/** Spell name of an order's "Order Spell" line (the initial order spell) */
export function parseOrderSpellName(description: string): string | undefined {
    const m = description.match(/Order Spell<\/strong>\s*@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\]/i);
    return m?.[1].trim();
}

/** Magus hybrid studies as choice options (value = Foundry _id of the study) */
export function getHybridStudyOptions(): Array<{ label: string; value: string }> {
    return MAGUS_STUDIES
        .map(s => ({ label: s.slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '), value: s.id }))
        .sort((a, b) => a.label.localeCompare(b.label));
}

/** Domain ids (DOMAINS keys) listed in an oracle mystery's "Domains" line (value: mystery Foundry _id or slug, with or without "mystery_") */
export function getOracleMysteryDomainIds(mysteryRef: string | undefined): string[] {
    if (!mysteryRef) return [];
    const ref = mysteryRef.replace(/^mystery[_-]/, '').toLowerCase();
    const m = getOracleMysteryFeatures().find(o => o.id === mysteryRef || o.slug === ref);
    const line = m?.description.match(/Domains?<\/strong>\s*([^<]+)/i)?.[1];
    if (!line) return [];
    return line.split(',').map(d => d.trim().toLowerCase()).filter(d => !!DOMAINS[d]);
}

const ORACLE_DOMAIN_FEATS = { acumen: 'Domain Acumen', fluency: 'Domain Fluency' } as const;

/** Domains stored by the character's copies of Domain Acumen (flag domainAcumen). */
export function getDomainAcumenDomains(character: Character): string[] {
    const acumen = getFeats().find(f => f.name === ORACLE_DOMAIN_FEATS.acumen);
    if (!acumen) return [];
    return getActiveFeats(character)
        .filter(f => f.featId === acumen.id || f.featId === acumen.rawId)
        .map(f => f.choiceMap?.domainAcumen || f.choices?.[0])
        .filter((d): d is string => !!d && !!DOMAINS[d]);
}

/**
 * Options for the oracle domain pickers. Domain Acumen: a domain of the mystery you don't have an initial spell for yet.
 * Domain Fluency: a domain you already have an initial spell for (from Domain Acumen or Domain Initiate).
 */
export function getOracleDomainOptions(character: Character | undefined, flag: string): string[] {
    const mystery = character ? getOracleMysteryDomainIds(character.classSpecializationId as string | undefined) : [];
    if (!character || mystery.length === 0) return Object.keys(DOMAINS);
    const owned = [...getDomainAcumenDomains(character), ...getSelectedDomains(character)];
    if (flag === 'domainFluency') {
        const have = mystery.filter(d => owned.includes(d));
        return have.length > 0 ? have : mystery;
    }
    return mystery.filter(d => !owned.includes(d));
}
