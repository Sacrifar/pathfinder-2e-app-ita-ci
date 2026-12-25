/**
 * I talenti offerti per un posto del builder: quali compaiono nel selettore (FeatBrowser), con che prerequisiti e quali si possono
 * prendere. Funzioni pure: il selettore le chiama (e ci mette sopra ricerca, filtri di vista, schede e ordine) e il banco di
 * certificazione fa lo stesso. L'elenco completo dei talenti arriva da fuori (`getFeats()`).
 */
import { getAncestryById, getClassById, getFeatById, getHeritageById } from '../data';
import { getAdditionalFeatOffer, isAnyAdditionalFeat } from '../data/archetypeAdditionalFeats';
import type { LoadedFeat } from '../data/pf2e-loader';
import type { Character, CharacterFeat } from '../types/character';
import { getActiveDedicationConstraint, isFeatOfArchetype } from './archetypeDedication';
import { characterAtLevel } from './characterAtLevel';
import { isMonkFormLock } from './dedicationRequirements';
import { viewForClass } from './classFeatureOf';
import { getCustomClassById, isCustomId } from './customPack';
import { isArchetypeFeat, isFeatAvailableForCharacter, isRepeatableFeat } from './featAvailability';
import { findOpenSlotFeatIndex } from './featSelection';
import { foundrySlug } from './foundrySlug';
import { isGeneralSlotFeat } from './generalSlotFeat';
import { getKineticistElements } from './kineticistElements';
import { getCountedAncestrySlugs } from './originGrants';
import { checkPrerequisites, type PrereqResult } from './prereqValidator';
import { withPermanentSkillRanks } from './recalcAbilitiesSkills';
import { getEffectiveFeatLevel } from './rogueEldritchTrickster';

export type FeatCategory = 'all' | 'ancestry' | 'class' | 'skill' | 'general' | 'archetype';
export type FeatSlotCategory = 'ancestry' | 'class' | 'skill' | 'general';

/** Il posto per cui si sceglie, come lo descrive il selettore */
export interface FeatSlotQuery {
    character?: Character;
    /** Categoria su cui è filtrato l'elenco (senza un posto si può cambiare a mano; 'all' = tutte) */
    category: FeatCategory;
    /** Categoria del posto che ha aperto il selettore */
    slotCategory?: FeatSlotCategory;
    /** Livello del posto */
    level: number;
    ancestryId?: string;
    heritageId?: string;
    classId?: string;
    /** Posto d'archetipo: solo talenti d'archetipo (e gli Additional Feat) */
    archetypeOnly?: boolean;
    /** Indice del talento da sostituire, escluso dalle fonti di offerte aggiuntive. */
    openSlotFeatIndex?: number;
    /** Si offrono solo questi (slug): categoria e livello non contano */
    allowedFeatIds?: string[];
}

/** Ogni Dedizione già presa offre una via indipendente. A parità di livello l'ordine è irrilevante. */
export function additionalOfferFor(character: Character | undefined, f: LoadedFeat, level = character?.level) {
    // Il registro Foundry usa il nome inglese, che non identifica gli omonimi dei pacchetti personalizzati.
    if (!character || isCustomId(f.id) || !isAnyAdditionalFeat(f.name)) return undefined;
    let best: ReturnType<typeof getAdditionalFeatOffer>;
    let nativeArchetype = false;
    for (const [name, info] of Object.entries(character.archetypeDedications ?? {})) {
        if (level !== undefined && info.dedicationLevel > level) continue;
        // Carica Calpestante appartiene al Cavaliere al 10° anche quando il Signore dei Mammut la offre al 12°.
        if (isArchetypeFeat(f) && isFeatOfArchetype(f, name, 0, false)) nativeArchetype = true;
        const offer = getAdditionalFeatOffer(f.name, [name]);
        if (offer && (!best || offer.level < best.level)) best = offer;
    }
    if (!best || !nativeArchetype) return best;
    const nativeLevel = getEffectiveFeatLevel(character, f);
    // La via nativa può bastare per il livello ma non per la categoria del posto.
    // Montata Rapida rimane un talento di abilità fuori dall'offerta del Signore dei Mammut.
    if (f.category === 'class' && nativeLevel <= best.level) return undefined;
    return { ...best, level: Math.min(nativeLevel, best.level) };
}

/** Level of a feat in the picker: an Additional Feat takes the archetype's level in the archetype slot */
export const featLevelFor = (character: Character | undefined, f: LoadedFeat, archetypeOnly?: boolean): number =>
    (archetypeOnly ? additionalOfferFor(character, f)?.level : undefined) ?? getEffectiveFeatLevel(character, f);

function atCustomLimit(character: Character | undefined, feat: LoadedFeat, level: number): boolean {
    return !!character && isCustomId(feat.id) && typeof feat.maxTakable === 'number' && feat.maxTakable > 1
        && isFeatAvailableForCharacter(character, feat, level).reason === 'taken';
}

export function classSlotVersion(f: LoadedFeat, character?: Character, classId?: string): LoadedFeat {
    if (!character || !classId || !isMonkFormLock(f.id, character, classId)) return f;
    return { ...f, traits: f.traits.filter(t => t !== 'archetype'), prerequisites: [], archetypeFolder: undefined };
}

/** I talenti del posto (categoria, classe o stirpe, disponibilità degli archetipi), prima di ricerca e filtri di vista */
export function getSlotFeats(allFeats: LoadedFeat[], query: FeatSlotQuery): LoadedFeat[] {
    const { character, category, slotCategory, level, ancestryId, heritageId, classId, archetypeOnly, allowedFeatIds } = query;
    const atSlot = character && archetypeOnly ? {
        ...character, archetypeDedications: Object.fromEntries(Object.entries(character.archetypeDedications ?? {})
            .filter(([, info]) => info.dedicationLevel <= level)),
    } : character;
    const activeDedicationConstraint = atSlot && archetypeOnly ? getActiveDedicationConstraint(atSlot) : null;

    // Anche un posto di classe può essere speso per un talento aggiuntivo. La copia per il
    // selettore porta livello e tratto dell'archetipo, senza alterare la via nativa della classe.
    const cls = classId && getClassById(classId);
    // FeatBrowser passa l'indice solo ai prerequisiti. Archetipo Gratuito ha un
    // unico posto per livello (levelingSchedule), anche con posti personalizzati.
    const occupant = query.openSlotFeatIndex ?? (archetypeOnly && character?.variantRules?.freeArchetype
        ? findOpenSlotFeatIndex(character, 'archetype', level, 0) : undefined);
    const offerCharacter = occupant === undefined ? character
        : getPrerequisiteCharacter(character, level, allowedFeatIds, occupant);
    const nativeTraits = cls ? [cls.name.toLowerCase(), ...(getCustomClassById(cls.id)?.additionalFeatTraits ?? [])] : [];
    const candidates = category === 'class' && (cls || archetypeOnly) && !allowedFeatIds ? allFeats.map(f => {
        if (!archetypeOnly) f = classSlotVersion(f, character, classId);
        const offer = additionalOfferFor(offerCharacter, f, level);
        if (!offer || (!archetypeOnly && f.category === 'class' && f.traits.some(t => nativeTraits.includes(t.toLowerCase()))
            && getEffectiveFeatLevel(character, f) <= offer.level)) return f;
        return { ...f, level: offer.level, category: 'class' as const,
            traits: f.traits.includes('archetype') ? f.traits : [...f.traits, 'archetype'] };
    }) : allFeats;

    let feats = candidates.filter(f => {
        // Il Set di id del pulsante non distingue le copie. Al tetto il talento esce dall'offerta.
        if (atCustomLimit(character, f, level)) return false;
        if (allowedFeatIds) return allowedFeatIds.includes(f.id);
        // When there's an active dedication constraint, allow showing all feats from that archetype
        // even if they're above character level (so user can see what's available for future levels)
        if (activeDedicationConstraint) {
            if (isFeatOfArchetype(f, activeDedicationConstraint.archetypeName)) {
                return true;
            }
        }

        // Standard filter: only show feats at or below character level
        return getEffectiveFeatLevel(character, f) <= level;
    });

    // Filter by category (the general slot also takes any feat with the General trait)
    if (category !== 'all' && !allowedFeatIds) {
        // Additional Feats can come from the skill category (Mammoth Lord's Quick Mount).
        feats = feats.filter(f => category === 'general' ? isGeneralSlotFeat(f) : f.category === category
            || (category === 'class' && f.category === 'archetype' && isCustomId(f.id) && isArchetypeFeat(f)));
    }

    // Additional filtering for ancestry/class specific feats
    if (category === 'ancestry' && ancestryId) {
        // Get the ancestry name from ID
        const ancestry = getAncestryById(ancestryId);
        if (!ancestry) {
            // If ancestry not found, show no feats
            feats = [];
        } else {
            // Feat traits are Foundry slugs («awakened-animal»): the ancestry name and the traits are compared as slugs
            const ancestrySlug = foundrySlug(ancestry.name || ancestryId);
            const adoptedAncestries = (character ? getCountedAncestrySlugs(character) : []).map(foundrySlug);

            // Get heritage traits if a versatile heritage is selected
            let heritageTraits: string[] = [];
            if (heritageId) {
                const heritage = getHeritageById(heritageId);
                if (heritage) {
                    // For versatile heritages, use the heritage name as a trait
                    // For example: "Changeling" heritage gives access to feats with "Changeling" trait
                    heritageTraits = [foundrySlug(heritage.name)];
                    // Also add any other traits the heritage might have
                    heritageTraits.push(...heritage.traits.map(foundrySlug));
                }
            }

            // Filter by ancestry trait OR heritage traits
            // This shows feats with the selected ancestry trait OR the selected heritage's traits
            feats = feats.filter(f => {
                const featTraits = f.traits.map(foundrySlug);

                // Check if feat has the selected ancestry as a trait
                const hasAncestryTrait = featTraits.includes(ancestrySlug);

                // Check if feat has any of the heritage traits
                const hasHeritageTrait = heritageTraits.length > 0 &&
                    heritageTraits.some(trait => featTraits.includes(trait));

                // Adopted Ancestry: the adopted ancestry's feats are available too
                const hasAdoptedTrait = adoptedAncestries.some(trait => featTraits.includes(trait));

                return hasAncestryTrait || hasHeritageTrait || hasAdoptedTrait;
            });
        }
    }

    if (category === 'class' && classId) {
        // Get the class name from ID
        if (!cls) {
            // If class not found, show no feats
            feats = [];
        } else {

            // Filter by class trait - show ONLY feats with matching trait
            // This excludes feats with other class traits and generic feats without specific class traits
            feats = feats.filter(f => {
                // Check if feat has the selected class as a trait
                // Multiclass: archetype feats (dedications and archetype feats) can also fill class feat slots
                // Custom class "Additional Feat Traits": feats carrying one of them are class feats too
                return f.traits.some(t => nativeTraits.includes(t.toLowerCase())) || isArchetypeFeat(f);
            });

            // For Kineticist, additionally filter by impulse element (Dual Class: the gates of the Kineticist, whichever of the two)
            const kineticist = cls.name === 'Kineticist' && character ? viewForClass(character, 'Kineticist') : undefined;
            if (kineticist?.classSpecializationId) {
                const elements = getKineticistElements(kineticist, level);

                // Filter impulse feats to only show those matching the character's elements
                if (elements.length > 0) {
                    feats = feats.filter(f => {
                        const hasImpulse = f.traits.some(t => t.toLowerCase() === 'impulse');

                        // Check for "two or more kinetic elements" prerequisite
                        const hasMultiElementPrereq = f.prerequisites.some(p =>
                            p.toLowerCase().includes('two or more kinetic elements') ||
                            p.toLowerCase().includes('two or more elements')
                        );

                        // If feat requires multiple elements, hide it for single gate
                        if (hasMultiElementPrereq && elements.length < 2) {
                            return false;
                        }

                        // If it's an impulse feat, check element requirements
                        if (hasImpulse) {
                            // Define all possible Kineticist elements
                            const kineticistElements = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];

                            // Find which elemental traits this feat has
                            const featElements = f.traits.filter(t => kineticistElements.includes(t));

                            // If feat has no elemental traits, show it (generic impulse)
                            if (featElements.length === 0) {
                                return true;
                            }

                            // If feat has elemental traits, character must have ALL of them
                            // For example: if feat requires ["air", "fire"], character must have both
                            return featElements.every(elem => elements.includes(elem));
                        }
                        // Non-impulse class feats are still shown (unless they have multi-element prereq)
                        return true;
                    });
                }
            }
        }
    }

    // Archetype-only mode: show only feats with the "archetype" trait
    // This is used for Free Archetype variant rule
    if (category === 'class' && !classId && archetypeOnly) {
        feats = feats.filter(f => {
            // Show only class-category feats that have the "archetype" trait
            return f.traits.some(t => t.toLowerCase() === 'archetype');
        });
    }

    // Class / archetype / skill slots: archetype feats need their dedication; a new dedication needs the previous archetype completed
    // (skill-category archetype feats, e.g. Medical Researcher, are offered in skill slots)
    const isSkillSlot = category === 'skill' || slotCategory === 'skill';
    if (atSlot && ((category === 'class' && (classId || archetypeOnly)) || isSkillSlot)) {
        feats = feats.filter(f => {
            if (!isArchetypeFeat(f)) return true;
            const res = isFeatAvailableForCharacter(atSlot, f, level, archetypeOnly ? null : classId);
            return res.available || res.reason === 'taken';
        });
    }

    return feats;
}

/**
 * Il personaggio su cui si giudicano i prerequisiti: com'è al livello del posto (grado preso a quel livello compreso, gradi e
 * talenti successivi esclusi), senza il talento che occupa il posto. Con un elenco chiuso (retaggio) il livello del posto è un
 * segnaposto e resta la scheda com'è.
 */
export function getPrerequisiteCharacter(
    character: Character | undefined,
    slotLevel: number | undefined,
    allowedFeatIds?: string[],
    openSlotFeatIndex?: number,
): Character | undefined {
    const view = character && slotLevel !== undefined && !allowedFeatIds ? characterAtLevel(character, slotLevel, openSlotFeatIndex) : character;
    // A daily preparation's temporary rank (Flexible Studies, the Tome) is no feat prerequisite: the view has the permanent one
    return view && withPermanentSkillRanks(view);
}

/** Prerequisiti di un talento nel posto: un Additional Feat in un posto d'archetipo vale al livello dell'archetipo */
export function checkSlotFeatPrerequisites(
    feat: LoadedFeat,
    character: Character | undefined,
    prerequisiteCharacter: Character,
    options: { archetypeOnly?: boolean; ignoreFeatLevelPrerequisite?: boolean; classId?: string } = {},
): PrereqResult {
    // Anche la preselezione del dettaglio, che non passa da getSlotFeats.
    if (atCustomLimit(character, feat, prerequisiteCharacter.level)) return { met: false, reasons: [] };
    // La copia del selettore ha già categoria e livello dell'offerta. Ricalcola le vie
    // dall'originale: la via di abilità non basta per un posto di classe o d'archetipo.
    const checkOffer = (options.archetypeOnly || (feat.category === 'class' && isArchetypeFeat(feat)))
        && !isCustomId(feat.id) && isAnyAdditionalFeat(feat.name);
    const original = checkOffer ? getFeatById(feat.rawId || feat.id) ?? feat : feat;
    const remaining = checkOffer && additionalOfferFor(prerequisiteCharacter, original);
    const additional = checkOffer && !remaining && additionalOfferFor(character, original, prerequisiteCharacter.level);
    if (additional && (original.category !== 'class' || !original.archetypeFolder)) {
        return checkPrerequisites({ ...feat, prerequisites: [...feat.prerequisites, `${additional.archetype} dedication`] }, prerequisiteCharacter);
    }
    if (checkOffer && !remaining && original.category !== 'class') return { met: false, reasons: [] };
    const effective = options.ignoreFeatLevelPrerequisite ? 0 : remaining ? remaining.level : getEffectiveFeatLevel(prerequisiteCharacter, original);
    return checkPrerequisites(effective !== feat.level ? { ...feat, level: effective } : feat, prerequisiteCharacter,
        options.archetypeOnly ? null : options.classId);
}

/**
 * Se «Seleziona» accetta il talento elencato: non già preso (salvo ripetibili), non sopra il livello del posto, prerequisiti
 * soddisfatti (`prerequisitesMet`; senza personaggio non si giudicano).
 */
export function isSlotFeatSelectable(
    feat: LoadedFeat,
    state: { ownedFeatIds: ReadonlySet<string>; aboveSlotLevel: boolean; prerequisitesMet: boolean },
): boolean {
    return !(state.ownedFeatIds.has(feat.id) && !isRepeatableFeat(feat)) && !state.aboveSlotLevel && state.prerequisitesMet;
}

/** La provenienza con cui si registra il talento scelto */
export function getPickedFeatSource(feat: LoadedFeat, slotCategory: FeatSlotCategory | undefined): CharacterFeat['source'] {
    if (slotCategory === 'general') return 'general';
    if (feat.category === 'ancestry') return 'ancestry';
    // Un talento personale di tipo «archetipo» è offerto anche dai posti di classe (getSlotFeats) e lì riempie il posto.
    // Scelto da «tutti» non ha un posto e resta un talento in più.
    if (feat.category === 'class' || (feat.category === 'archetype' && slotCategory === 'class')) return 'class';
    if (feat.category === 'general') return 'general';
    if (feat.category === 'skill') return 'skill';
    return 'bonus';
}
