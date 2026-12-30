/**
 * Display data for a Remaster sorcerer bloodline, read from the Foundry class feature
 * ("Bloodline: <Name>") and the existing bloodline tables. No hard-coded legacy values.
 */
import { getClassFeatureByName } from '../data/classFeatures';
import { getSorcererTraditionForBloodline, type SpellcastingTradition } from '../data/spellSlotProgression';
import { getBloodlineSkillIds } from './bloodlineSkills';

export interface BloodMagicInfo {
    title: string;
    text: string;
}

function stripFoundryHtml(html: string): string {
    return html
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\.Item\.(?:Effect: )?([^\]]*)\]/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

/** "Blood Magic" paragraph of the bloodline feature (English source text). */
export function getBloodMagic(bloodline: string): BloodMagicInfo | null {
    const name = bloodline.charAt(0).toUpperCase() + bloodline.slice(1);
    const feature = getClassFeatureByName(`Bloodline: ${name}`);
    if (!feature) return null;
    const m = feature.description.match(/<strong>Blood Magic([^<]*)<\/strong>\s*([\s\S]*?)<\/p>/i);
    if (!m) return null;
    const text = stripFoundryHtml(m[2]);
    if (!text) return null;
    return { title: m[1].replace(/^[^A-Za-z]+/, '').trim(), text };
}

/** Tradition, same map recalculation uses (Draconic follows the chosen exemplar). */
export function getBloodlineTradition(bloodline: string, exemplar?: string): SpellcastingTradition | undefined {
    return getSorcererTraditionForBloodline(`bloodline_${bloodline}`, exemplar);
}

export { getBloodlineSkillIds };
