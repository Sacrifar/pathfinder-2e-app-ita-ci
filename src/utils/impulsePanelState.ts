// Funzioni pure del pannello Impulsi (ImpulsePanel): raccolta e raggruppamento degli impulsi, colori e icone degli elementi,
// grado di competenza d'attacco, numero di dadi dell'Esplosione. Estratte da ImpulsePanel.tsx a comportamento identico.
import { getClassIdByName } from '../data/classMetadata';
import { getProgressionValue } from '../data/classAbilityProgressions';
import type { IconName } from '../icons/names';
import { ProficiencyRank, simplifyFoundryFormula } from './pf2e-math';
import {
    getImpulseDamageBuffs,
    extractImpulseDamageParts,
    extractTypedImpulseDamageParts,
    isHealingOnlyRoll,
    buildImpulseDamageFormula,
    getImpulseSecondaryDamage,
    cleanImpulseFormula,
    type ImpulseDamagePart,
    type ImpulseSecondaryDamage,
} from './impulseRollModifiers';
import type { Character, CharacterFeat } from '../types';
import type { LoadedAction, LoadedFeat } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

export interface ElementalBlastEntry {
    action: LoadedAction;
    oneActionVersion: LoadedAction | null;
    twoActionVersion: LoadedAction | null;
    element: string;
}

export interface ImpulseFeatEntry {
    feat: CharacterFeat;
    data: LoadedFeat;
    elements: string[];
}

const ELEMENT_TRAITS = ['air', 'earth', 'fire', 'water', 'wood', 'metal', 'aether', 'void'];

/**
 * Tutti gli impulsi del personaggio: i talenti scelti (con trait impulse o slot impulso) e le azioni di classe
 * che sono impulsi (es. Extract Element), solo se disponibili al livello CORRENTE.
 */
export function collectImpulseFeats(
    character: Character,
    allFeats: LoadedFeat[],
    allActions: LoadedAction[],
    characterElements: string[],
): ImpulseFeatEntry[] {
    const impulses: ImpulseFeatEntry[] = [];
    const currentLevel = character.level || 1;

    // First, get all impulse feats from character.feats (manually selected)
    const selectedFeatIds = new Set<string>();

    for (const feat of getEffectiveFeats(character)) {
        // Archetype feats that are inactive (Free Archetype off) give no impulse: getEffectiveFeats leaves them out
        // Filter out feats that are above the character's current level
        // This ensures that when leveling down, higher-level impulses are hidden
        if (feat.level > currentLevel) continue;

        // Include class impulses, archetype impulses (for dedication), and explicit impulse slot type
        const isFromClassFeat = feat.source === 'class' || feat.source === 'general';
        const isFromArchetypeSlot = feat.slotType === 'archetype';
        const isFromImpulseSlot = feat.slotType === 'impulse';

        if (!isFromClassFeat && !isFromArchetypeSlot && !isFromImpulseSlot) continue;

        // Try to find by ID first, then by rawId (Foundry UUID), then by name as fallback
        let featData = allFeats.find(f => f.id === feat.featId);
        if (!featData) {
            // Fallback 1: try to find by rawId (Foundry UUID)
            featData = allFeats.find(f => f.rawId === feat.featId);
        }
        if (!featData) {
            // Fallback 2: try to find by name (exact match)
            featData = allFeats.find(f => f.name.toLowerCase() === feat.featId.toLowerCase());
        }
        if (!featData) {
            // Fallback 3: try fuzzy name matching (for UUIDs that don't match)
            // This handles cases where featId is a UUID and we need to match by name
            const featIdLower = feat.featId.toLowerCase();
            featData = allFeats.find(f => {
                const nameLower = f.name.toLowerCase();
                const idFromName = nameLower.replace(/\s+/g, '-');
                return idFromName === featIdLower ||
                    nameLower === featIdLower ||
                    nameLower.includes(featIdLower) ||
                    featIdLower.includes(nameLower.replace(/\s+/g, ''));
            });
        }
        if (!featData) continue;

        // Track selected feat IDs
        selectedFeatIds.add(featData.id);
        if (featData.rawId) selectedFeatIds.add(featData.rawId);

        // Check if this feat is an impulse (by trait or by slotType)
        const isImpulse = featData.traits.includes('impulse') || feat.slotType === 'impulse';
        if (!isImpulse) continue;

        // Extract elements from traits
        const elementTraits = featData.traits.filter(trait => ELEMENT_TRAITS.includes(trait));

        // If no element trait found, group under "General" or use first character element
        const elements = elementTraits.length > 0 ? elementTraits : (characterElements[0] ? [characterElements[0]] : ['general']);

        impulses.push({
            feat,
            data: featData,
            elements
        });
    }

    // Second, add class actions that are impulses (e.g., Extract Element)
    // These are automatically granted to Kineticists at certain levels
    if (!!character.classId && character.classId === getClassIdByName('Kineticist')) {
        for (const action of allActions) {
            // Only include actions with the 'impulse' trait
            if (!action.traits.includes('impulse')) continue;

            // Skip base actions that are already shown separately
            if (action.name === 'Base Kinesis' ||
                action.name === 'Channel Elements' ||
                action.name === 'Elemental Blast') {
                continue;
            }

            // Determine at what level this action becomes available
            // Extract Element is level 3, other class actions may have different levels
            let actionLevel = 1;
            if (action.name.toLowerCase().includes('extract element')) {
                actionLevel = 3;
            }

            // Filter out actions that are above the character's current level
            if (actionLevel > currentLevel) continue;

            // Check if this action is already in the list (from feats)
            const actionId = action.id || action.name.toLowerCase();
            if (selectedFeatIds.has(actionId)) continue;

            // Extract elements from traits
            const elementTraits = action.traits.filter(trait => ELEMENT_TRAITS.includes(trait));

            // If no element trait found, group under "General" or use first character element
            const elements = elementTraits.length > 0 ? elementTraits : (characterElements[0] ? [characterElements[0]] : ['general']);

            // Create a synthetic feat entry for this action
            // Map LoadedAction fields to LoadedFeat format
            impulses.push({
                feat: {
                    featId: action.id || action.name,
                    level: actionLevel,
                    source: 'class',
                    slotType: 'impulse',
                },
                data: {
                    id: action.id,
                    rawId: action.id,
                    name: action.name,
                    nameIt: action.nameIt,
                    description: action.description,
                    rawDescription: action.rawDescription,
                    descriptionIt: action.descriptionIt,
                    rawDescriptionIt: action.rawDescriptionIt,
                    traits: action.traits,
                    level: actionLevel,
                    category: 'class' as const,
                    actionType: action.cost === 'reaction' ? 'reaction' :
                        action.cost === 'free' ? 'free' : 'action',
                    actionCost: action.cost === '1' ? 1 :
                        action.cost === '2' ? 2 :
                            action.cost === '3' ? 3 : null,
                    prerequisites: [],
                    rarity: 'common',
                    rules: undefined,
                    remaster: true,
                    source: '',
                } as LoadedFeat,
                elements
            });
        }
    }

    return impulses;
}

/** Raggruppa gli impulsi per elemento (un impulso con più elementi compare in ogni gruppo) */
export function groupImpulsesByElement(impulseFeats: ImpulseFeatEntry[]): Record<string, ImpulseFeatEntry[]> {
    const groups: Record<string, ImpulseFeatEntry[]> = {};

    for (const impulse of impulseFeats) {
        for (const element of impulse.elements) {
            if (!groups[element]) {
                groups[element] = [];
            }
            groups[element].push(impulse);
        }
    }

    return groups;
}

/** Colore dell'elemento per i bordi delle card e i badge */
export function getElementColor(element: string): string {
    const colors: Record<string, string> = {
        air: '#87CEEB',
        earth: '#8B4513',
        fire: '#FF4500',
        water: '#1E90FF',
        wood: '#228B22',
        metal: '#C0C0C0',
        aether: '#9370DB',
        void: '#2F4F4F',
        general: '#888888',
    };
    return colors[element] || '#666';
}

/** Icona dell'elemento */
export function getElementIcon(element: string): IconName {
    const icons: Record<string, IconName> = {
        air: 'air',
        earth: 'earth',
        fire: 'fire',
        water: 'water',
        wood: 'wood',
        metal: 'metal',
        aether: 'sparkles',
        void: 'void',
        general: 'lightning',
    };
    return icons[element] || 'star';
}

/** Modificatore con segno (es. -2, +5) */
export function formatModifier(value: number): string {
    return value >= 0 ? `+${value}` : `${value}`;
}

/** Grado di competenza d'attacco d'impulso del Cinetista: Addestrato, Esperto dal 7, Maestro dal 15, Leggendario dal 19 */
export function getImpulseProficiencyRankForLevel(level: number): ProficiencyRank {
    switch (getProgressionValue<string>('impulse-proficiency', level)) {
        case 'legendary': return ProficiencyRank.Legendary;
        case 'master': return ProficiencyRank.Master;
        case 'expert': return ProficiencyRank.Expert;
        default: return ProficiencyRank.Trained;
    }
}

/** Un tiro a parte di un impulso (terreno, mantenimento, cura, alternativa) con la chiave di traduzione dell'etichetta */
export type ImpulseSecondaryRoll = ImpulseSecondaryDamage & { labelKey: string };

/** Check if an impulse is an attack (has 'attack' trait) */
export function isAttackImpulse(impulse: ImpulseFeatEntry): boolean {
    return impulse.data.traits.includes('attack');
}

/** Un impulso ha un tiro di danno (o cura) se ne ha parti estratte: un @Damage che è l'extra di altri tiri (Falò Vivente,
 *  Esplosioni) non conta, altrimenti la card resterebbe con "Tira" e formula vuota */
export function isDamageImpulse(impulse: ImpulseFeatEntry): boolean {
    return extractImpulseDamageParts(impulse.data.rawDescription || impulse.data.description).length > 0;
}

/** Il tiro principale dell'impulso è solo cura (Balsamo dell'Oceano): le sue etichette dicono «Guarigione» */
export function isHealingImpulse(impulse: ImpulseFeatEntry): boolean {
    return isHealingOnlyRoll(extractImpulseDamageParts(impulse.data.rawDescription || impulse.data.description));
}

/** Parti di danno di un impulso con le formule valutate sul personaggio (senza spazi né "+0" finale), col tipo di danno
 *  per il titolo dei bottoni della finestra dadi */
export function getImpulseDamageParts(character: Character, impulse: ImpulseFeatEntry): ImpulseDamagePart[] {
    return extractTypedImpulseDamageParts(impulse.data.rawDescription || impulse.data.description)
        .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, character)) }));
}

/** Bonus di Consume Power: bonus di stato pari a meta' livello al danno del prossimo impulso di metallo (0 altrimenti) */
export function getConsumePowerBonus(character: Character, elementLower: string, consumePowerOn: boolean, hasConsumePower: boolean): number {
    return elementLower === 'metal' && consumePowerOn && hasConsumePower
        ? Math.floor((character.level || 1) / 2) : 0;
}

/** Formula del danno iniziale: la stessa sulla card e nel tiro. Buff ai danni (un solo pool tipizzato, con Consume Power
 *  sugli impulsi di metallo) sul danno iniziale, non su persistente, cure, terreno, mantenimento né alternative: quelli
 *  sono tiri a parte (getImpulseSecondaryRolls); la cura di un impulso con anche danno è un tiro a parte */
export function getImpulseDamageFormula(character: Character, impulse: ImpulseFeatEntry, consumePower: number): string {
    return buildImpulseDamageFormula(getImpulseDamageParts(character, impulse), getImpulseDamageBuffs(character, consumePower));
}

export function secondaryLabelKey(s: ImpulseSecondaryDamage): string {
    return s.kind === 'healing' ? 'impulse.healing'
        : s.kind === 'terrain' ? 'impulse.damageTerrain'
            : s.kind === 'sustain' ? 'impulse.damageSustain'
                : s.healing ? 'impulse.healingAlternative' : 'impulse.damageAlternative';
}

/** Tiri a parte dell'impulso (terreno pericoloso, mantenimento, cura, cura alternativa): visibili sulla card, tirati da
 *  soli. I buff ai danni sempre attivi valgono su ogni tiro per i danni (stesso pool del tiro iniziale), ma senza Consume
 *  Power, che vale solo per l'impulso usato; le cure non li ricevono */
export function getImpulseSecondaryRolls(character: Character, impulse: ImpulseFeatEntry): ImpulseSecondaryRoll[] {
    return getImpulseSecondaryDamage(getImpulseDamageParts(character, impulse), getImpulseDamageBuffs(character))
        .map(s => ({ ...s, labelKey: secondaryLabelKey(s) }));
}

/** Dadi di danno dell'Esplosione: +1 dado ogni 4 livelli dal 1 (livelli 5/9/13/17) */
export function getBlastDiceCount(level: number): number {
    return Math.max(1 + Math.floor((level - 1) / 4), 1);
}
