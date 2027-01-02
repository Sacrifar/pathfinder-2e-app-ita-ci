/**
 * Investigator Methodology System
 * Handles the 4 Investigator methodologies and their benefits
 */

import { lookupBySpecialization } from './specializationKeys';
import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// METHODOLOGY DATA
// ============================================

export interface InvestigatorMethodology {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt?: string;
    trainedSkill?: string;        // Skill granted by this methodology
    grantedFeats: string[];       // Feats granted by this methodology
    grantedActions: string[];     // Actions granted by this methodology
    keyAbility: 'int';            // All use Intelligence
}

export const INVESTIGATOR_METHODOLOGIES: Record<string, InvestigatorMethodology> = {
    'alchemical-sciences': {
        id: 'alchemical-sciences',
        name: 'Alchemical Sciences',
        nameIt: 'Scienze Alchemiche',
        description: 'Your methodology emphasizes chemical and alchemical analysis. You are trained in Crafting and gain Alchemical Crafting. You can create versatile vials during daily preparations equal to your Intelligence modifier.',
        descriptionIt: "Il tuo metodo privilegia l'analisi chimica e alchemica. Sei addestrato in Artigianato e ottieni Fabbricare Oggetti Alchemici. Durante i preparativi giornalieri puoi creare fiale versatili pari al tuo modificatore di Intelligenza.",
        trainedSkill: 'crafting',
        grantedFeats: ['alchemical-crafting'],
        grantedActions: ['quick-tincture'],
        keyAbility: 'int',
    },
    'empiricism': {
        id: 'empiricism',
        name: 'Empiricism',
        nameIt: 'Empirismo',
        description: 'Everything comes down to data. You are trained in one Intelligence-based skill of your choice. You gain That\'s Odd feat and Expeditious Inspection free action.',
        descriptionIt: "Tutto si riduce ai dati. Sei addestrato in un'abilità basata su Intelligenza a tua scelta. Ottieni il talento È Strano e l'azione gratuita Ispezione Rapida.",
        trainedSkill: 'choice', // Player chooses an Int-based skill
        grantedFeats: ["that's-odd"],
        grantedActions: ['expeditious-inspection'],
        keyAbility: 'int',
    },
    'forensic-medicine': {
        id: 'forensic-medicine',
        name: 'Forensic Medicine',
        nameIt: 'Medicina Forense',
        description: 'Criminals leave evidence on the body. You are trained in Medicine and gain Forensic Acumen and Battle Medicine skill feats. Your Battle Medicine grants additional HP equal to your level.',
        descriptionIt: "I criminali lasciano prove sul corpo. Sei addestrato in Medicina e ottieni i talenti di abilità Acume Forense e Medicina di Combattimento. La tua Medicina di Combattimento concede PF aggiuntivi pari al tuo livello.",
        trainedSkill: 'medicine',
        grantedFeats: ['forensic-acumen', 'battle-medicine'],
        grantedActions: [],
        keyAbility: 'int',
    },
    'interrogation': {
        id: 'interrogation',
        name: 'Interrogation',
        nameIt: 'Interrogatorio',
        description: 'People trust you and talk. You are trained in Diplomacy and gain No Cause for Alarm feat. You can Pursue a Lead while Making an Impression, and you gain the Pointed Question action.',
        descriptionIt: "Le persone si fidano di te e parlano. Sei addestrato in Diplomazia e ottieni il talento Non C'È Motivo di Allarmarsi. Puoi Seguire una Pista mentre Impressioni e ottieni l'azione Domanda Mirata.",
        trainedSkill: 'diplomacy',
        grantedFeats: ['no-cause-for-alarm'],
        grantedActions: ['pointed-question'],
        keyAbility: 'int',
    },
    // Palatine Detective class archetype: replaces the other methodologies. The skill (Occultism or Religion) is chosen: see Character.esoterica
    'esoterica': {
        id: 'esoterica',
        name: 'Esoterica',
        nameIt: 'Esoterica',
        description: 'Palatine Detective only. You become trained in Occultism or Religion and gain the Quick Identification skill feat. Choose one common cantrip from the divine list and one from the occult list: you cast them at will as innate spells, with Intelligence as your spellcasting attribute.',
        descriptionIt: 'Solo per il Detective Palatino. Diventi addestrato in Occultismo o Religione e ottieni il talento di abilità Identificazione Rapida. Scegli un trucchetto comune dalla lista divina e uno dalla lista occulta: puoi lanciarli a volontà come incantesimi innati, usando Intelligenza come attributo da incantatore.',
        trainedSkill: 'choice',
        grantedFeats: ['quick-identification'],
        grantedActions: [],
        keyAbility: 'int',
    },
};

// ============================================
// METHODOLOGY HELPER FUNCTIONS
// ============================================

/**
 * Get the Investigator's methodology
 */
export function getInvestigatorMethodology(character: Character): InvestigatorMethodology | null {
    const selected = lookupBySpecialization(character, INVESTIGATOR_METHODOLOGIES);
    const legacy = character.investigatorMethodology;
    return selected ?? (legacy && INVESTIGATOR_METHODOLOGIES[legacy]) ?? null;
}

/**
 * Get the methodology name
 */
export function getMethodologyName(character: Character, language: 'en' | 'it' = 'en'): string {
    const methodology = getInvestigatorMethodology(character);
    if (!methodology) return '';
    return language === 'it' ? methodology.nameIt : methodology.name;
}

export function getMethodologyDescription(methodology: InvestigatorMethodology, language: 'en' | 'it'): string {
    return language === 'it' ? methodology.descriptionIt || methodology.description : methodology.description;
}

/** Localize display only: persisted innate source strings also identify usage state. */
export function getEsotericaSourceLabel(source: string, language: 'en' | 'it'): string {
    if (language === 'it') {
        if (source === 'Esoterica (Occult)') return 'Esoterica (Occulto)';
        if (source === 'Esoterica (Divine)') return 'Esoterica (Divino)';
    }
    return source;
}

/**
 * Get the trained skill from methodology
 */
export function getMethodologySkill(character: Character): string | null {
    const methodology = getInvestigatorMethodology(character);
    if (!methodology) return null;

    if (methodology.id === 'esoterica') return character.esoterica?.skill ?? null;

    if (methodology.id === 'empiricism') return character.empiricismSkill === 'Lore' ? null : character.empiricismSkill ?? null;

    return methodology.trainedSkill || null;
}

/**
 * Check if character has the Alchemical Sciences Methodology
 */
export function hasAlchemicalSciences(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'alchemical-sciences';
}

/**
 * Check if character has the Empiricism Methodology
 */
export function hasEmpiricism(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'empiricism';
}

/**
 * Check if character has the Forensic Medicine Methodology
 */
export function hasForensicMedicine(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'forensic-medicine';
}

/**
 * Check if character has the Interrogation Methodology
 */
export function hasInterrogation(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'interrogation';
}

/**
 * Get versatile vials count for Alchemical Sciences Methodology:
 * your Intelligence modifier, +1/+2/+3 with Alchemical Discoveries (expert/master/legendary Crafting).
 */
export function getVersatileVialsCount(character: Character): number {
    if (!hasAlchemicalSciences(character)) return 0;

    const intMod = getAbilityModifier(character.abilityScores?.int || 10);

    let bonus = 0;
    if (getEffectiveFeats(character).some(f => f.featId === 'alchemical-discoveries' || f.featId === '0FNLI8APwj9NsBDa')) {
        const prof = (character.skills || []).find(s => s.name.toLowerCase() === 'crafting')?.proficiency;
        bonus = prof === 'expert' ? 1 : prof === 'master' ? 2 : prof === 'legendary' ? 3 : 0;
    }

    return Math.max(0, intMod + bonus);
}

/**
 * Two initial formulas. The extra formula starts on the level that grants Discoveries,
 * never retroactively and never on the initial two.
 */
export function getAlchemicalFormulasCount(character: Character): number {
    if (!hasAlchemicalSciences(character)) return 0;
    const gained = Math.max(0, (character.level || 1) - 1);
    const discoveries = getEffectiveFeats(character).find(f => f.featId === 'alchemical-discoveries' || f.featId === '0FNLI8APwj9NsBDa');
    const extra = discoveries ? Math.max(0, character.level - Math.max(2, discoveries.level) + 1) : 0;
    return 2 + gained + extra;
}

/** Actions granted only by one methodology (Foundry action name -> methodology id). Other Investigator actions are for everyone. */
const METHODOLOGY_ACTIONS: Record<string, string> = {
    'Quick Tincture': 'alchemical-sciences',
    'Expeditious Inspection': 'empiricism',
    'Pointed Question': 'interrogation',
};

/** False when the action belongs to a methodology the Investigator did not choose. */
export function isInvestigatorActionAvailable(character: Character, actionName: string): boolean {
    const required = METHODOLOGY_ACTIONS[actionName];
    return !required || getInvestigatorMethodology(character)?.id === required;
}

/**
 * Check if character can use Quick Tincture action
 */
export function canUseQuickTincture(character: Character): boolean {
    return hasAlchemicalSciences(character);
}

/**
 * Get Battle Medicine healing bonus for Forensic Medicine Methodology
 */
export function getBattleMedicineBonus(character: Character): number {
    if (!hasForensicMedicine(character)) return 0;
    return character.level || 0; // Additional HP equal to level
}

/**
 * Check if character can use Pointed Question action
 */
export function canUsePointedQuestion(character: Character): boolean {
    return hasInterrogation(character);
}

/**
 * Check if character can Pursue a Lead while Making an Impression (Interrogation)
 */
export function canPursueWithImpression(character: Character): boolean {
    return hasInterrogation(character);
}

/**
 * Get all methodologies for display
 */
export function getAllMethodologies(): InvestigatorMethodology[] {
    return Object.values(INVESTIGATOR_METHODOLOGIES);
}

/**
 * Set the investigator's methodology
 */
export function setInvestigatorMethodology(
    character: Character,
    methodologyId: string
): Character {
    return {
        ...character,
        investigatorMethodology: methodologyId as Character['investigatorMethodology'],
    };
}

/**
 * Esoterica (Palatine Detective): the chosen divine and occult cantrips as at-will innate spells keyed to Intelligence.
 * Empty unless the Esoterica methodology is selected.
 */
export function getEsotericaCantrips(character: Character): Array<{ spellId: string; source: string; sourceType: 'feat'; tradition: 'divine' | 'occult'; keyAbility: 'int' }> {
    if (getInvestigatorMethodology(character)?.id !== 'esoterica') return [];
    const out: Array<{ spellId: string; source: string; sourceType: 'feat'; tradition: 'divine' | 'occult'; keyAbility: 'int' }> = [];
    const e = character.esoterica;
    if (e?.occultCantrip) out.push({ spellId: e.occultCantrip, source: 'Esoterica (Occult)', sourceType: 'feat', tradition: 'occult', keyAbility: 'int' });
    if (e?.divineCantrip) out.push({ spellId: e.divineCantrip, source: 'Esoterica (Divine)', sourceType: 'feat', tradition: 'divine', keyAbility: 'int' });
    return out;
}
