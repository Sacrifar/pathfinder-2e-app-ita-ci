import { useBackToClose } from '../../hooks/useBackToClose';
import {
    collectImpulseFeats,
    groupImpulsesByElement,
    getImpulseProficiencyRankForLevel,
    getConsumePowerBonus as getConsumePowerBonusFor,
    getImpulseDamageFormula as getImpulseDamageFormulaFor,
    getBlastDiceCount,
    type ElementalBlastEntry,
    type ImpulseFeatEntry,
    type ImpulseSecondaryRoll,
} from '../../utils/impulsePanelState';
import { computeBlastDamage, type ElementalStances } from '../../utils/impulseBlastDamage';
import { ImpulseStanceCheckbox } from './impulses/ImpulseStanceCheckbox';
import { ImpulseProficiencyHeader } from './impulses/ImpulseProficiencyHeader';
import { BlastCard } from './impulses/BlastCard';
import { BaseActionCard } from './impulses/BaseActionCard';
import { ImpulseElementGroup } from './impulses/ImpulseElementGroup';
import { ImpulseDetailModal } from './impulses/ImpulseDetailModal';
import { buildBlastRollData, buildImpulseRollData, buildSecondaryRollData } from './impulses/buildImpulseRollData';
import React, { useState, useMemo } from 'react';
import {
    getBlastDamageTypes,
    getBlastFeatAccess,
    hasSafeElementsFeat,
    resolveBlastInfusion,
    DEFAULT_BLAST_INFUSION,
    WEAPON_INFUSION_DAMAGE_TYPES,
    type BlastInfusionState,
    type BlastInfusionEffects,
} from '../../utils/kineticistBlast';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { Character } from '../../types';
import { getFeats, getActions } from '../../data/pf2e-loader';
import { getImpulseElements } from '../../utils/kineticistDedicationElements';
import { viewForClass } from '../../utils/classFeatureOf';
import { ProficiencyRank, getAbilityModifier } from '../../utils/pf2e-math';
import { getImpulseAttackBreakdown } from '../../utils/impulseRollModifiers';
import { getActiveFeats } from '../../utils/featSlotUsage';
import '../../styles/impulse-panel.css';

interface ImpulsePanelProps {
    character: Character;
    /** Receives the recalculated character when a stance toggle or a library effect is switched from the panel */
    onCharacterUpdate: (character: Character) => void;
}

// Importata anche da altri file: resta esportata da qui
export { ImpulseStanceCheckbox };

export const ImpulsePanel: React.FC<ImpulsePanelProps> = ({ character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const { openDiceBoxWithImpulse } = useDiceRoller();
    const [selectedImpulse, setSelectedImpulse] = useState<ImpulseFeatEntry | null>(null);
    const [selectedBlast, setSelectedBlast] = useState<ElementalBlastEntry | null>(null);

    useBackToClose(!!(selectedImpulse || selectedBlast), () => {
        setSelectedImpulse(null);
        setSelectedBlast(null);
    });

    // Blast options: melee and agile flags for each element (separate for 1-action and 2-action)
    const [blastOptions, setBlastOptions] = useState<Record<string, { melee: boolean }>>({});
    // Scelte di Weapon Infusion per card (chiave elemento-azioni)
    const [blastInfusion, setBlastInfusion] = useState<Record<string, BlastInfusionState>>({});

    // Tipo di danno scelto per ogni Esplosione (chiave elemento-azioni); se assente vale il primo tipo disponibile
    const [blastDamageType, setBlastDamageType] = useState<Record<string, string>>({});

    // Elemental stance options - tracks active bonuses for each element
    // Air: Crowned in Tempest's Fury (1d12 electricity): NOT here, it is the situational toggle (`isImpulseStanceOn`)
    // Fire: Ignite the Sun (1d6 fire), Furnace Form (extra die; also the situational toggle)
    // Earth: Rebirth in Living Stone (1d10)
    // Metal: Alloy Flesh and Steel (extra die)
    // Wood: Living Bonfire (variable fire damage based on level)
    const [elementalStanceActive, setElementalStanceActive] = useState<Record<string, ElementalStances>>({});
    const toggleElementalStance = (element: string, key: keyof ElementalStances) => {
        setElementalStanceActive(prev => ({
            ...prev,
            [element]: { ...prev[element], [key]: !prev[element]?.[key] }
        }));
    };

    // Load all data
    const allFeats = useMemo(() => getFeats(), []);
    const allActions = useMemo(() => getActions(), []);

    // Get character's kineticist elements (from gates)
    // (class gates from classSpecializationId, plus the kinetic element chosen with Kineticist Dedication)
    // The character as the Kineticist class sees it (Dual Class: it may be the second one). Only the readers use it: writes
    // (onCharacterUpdate) always start from the whole character
    const kineticist = useMemo(() => viewForClass(character, 'Kineticist'), [character]);
    const characterElements = useMemo(() => getImpulseElements(kineticist), [kineticist]);

    // Get ALL impulses for the character's elements
    // This includes both selected feats AND automatically granted impulses from class features
    // IMPORTANT: Only show impulses that are available at the character's CURRENT level
    const impulseFeats = useMemo(
        () => collectImpulseFeats(kineticist, allFeats, allActions, characterElements),
        [kineticist, allFeats, characterElements, allActions]
    );

    // Group impulses by element
    const impulsesByElement = useMemo(() => groupImpulsesByElement(impulseFeats), [impulseFeats]);

    // Safe Elements grants the Pacifying Infusion action (not a base action of every Kineticist)
    // (solo se il talento e' al livello del PG o sotto: slug e Foundry _id)
    // (talenti d'archetipo inattivi con Archetipo Gratuito spento esclusi: getActiveFeats)
    const hasSafeElements = useMemo(
        // il personaggio intero (variantRules compreso) con i soli talenti attivi: un lettore che filtra a sua volta non ri-filtra a vuoto
        () => hasSafeElementsFeat({ ...character, feats: getActiveFeats(character) }),
        [character.feats, character.level, character.variantRules]
    );

    // Find base Kineticist actions (all Kineticists have these)
    const baseKineticistActions = useMemo(() => {
        const baseActions = allActions.filter(action =>
            action.name === 'Base Kinesis' ||
            action.name === 'Channel Elements' ||
            (hasSafeElements && action.name === 'Pacifying Infusion')
        );

        // Find Elemental Blast action (single action that works for all elements)
        const elementalBlastAction = allActions.find(action =>
            action.name === 'Elemental Blast' ||
            action.name.toLowerCase().includes('elemental blast')
        );

        return { baseActions, elementalBlastAction };
    }, [allActions, hasSafeElements]);

    // Toggle melee flag for specific element-action key
    const toggleBlastMelee = (key: string) => {
        setBlastOptions(prev => ({ ...prev, [key]: { melee: !(prev[key]?.melee) } }));
    };

    const getBlastInfusionState = (key: string): BlastInfusionState => blastInfusion[key] || DEFAULT_BLAST_INFUSION;
    const updateBlastInfusion = (key: string, patch: Partial<BlastInfusionState>) => {
        setBlastInfusion(prev => ({ ...prev, [key]: { ...(prev[key] || DEFAULT_BLAST_INFUSION), ...patch } }));
    };

    // Opzioni dell'Esplosione abilitate solo da talenti posseduti (slug o rawId) con livello <= livello PG
    const blastAccess = useMemo(
        () => getBlastFeatAccess({ ...character, feats: getActiveFeats(character) }),
        [character.feats, character.level, character.variantRules]
    );
    const hasVersatileBlasts = blastAccess.versatileBlasts;
    const hasConsumePower = blastAccess.consumePower;
    const getSelectedBlastType = (element: string, blastKey: string): string => {
        const types = getBlastDamageTypes(element, hasVersatileBlasts);
        const chosen = blastDamageType[blastKey];
        return chosen && types.includes(chosen) ? chosen : (types[0] ?? '');
    };

    // Get options for element-action combination, initializing if needed
    const getBlastOptions = (element: string, isTwoActions: boolean) => {
        const key = `${element}-${isTwoActions ? 'two' : 'one'}`;
        return blastOptions[key] || { melee: false };
    };

    // Scelta del tipo di danno dal select della card
    const changeBlastDamageType = (element: string, blastKey: string, dt: string, infusionState: BlastInfusionState) => {
        // Infusione solo per un fisico che l'elemento non ha già; gli altri sono tipi dell'elemento (nessun badge)
        if (blastAccess.weaponInfusion
            && (WEAPON_INFUSION_DAMAGE_TYPES as readonly string[]).includes(dt)
            && !getBlastDamageTypes(element, hasVersatileBlasts).includes(dt)) {
            updateBlastInfusion(blastKey, { damageType: dt as BlastInfusionState['damageType'] });
        } else {
            setBlastDamageType(prev => ({ ...prev, [blastKey]: dt }));
            if (infusionState.damageType) updateBlastInfusion(blastKey, { damageType: '' });
        }
    };

    // Effetti di Weapon Infusion per una card (nessuno senza il talento)
    const getBlastInfusionEffects = (element: string, isTwoActions: boolean, isMelee: boolean): BlastInfusionEffects => {
        const key = `${element}-${isTwoActions ? 'two' : 'one'}`;
        const level = character.level || 1;
        return resolveBlastInfusion(getBlastInfusionState(key), {
            hasWeaponInfusion: blastAccess.weaponInfusion,
            isMelee,
            element,
            strMod: getAbilityModifier(character.abilityScores.str),
            diceCount: getBlastDiceCount(level),
        });
    };

    // Tipo di danno effettivo: quello imposto dall'infusione, altrimenti la scelta dell'elemento
    const getEffectiveBlastType = (element: string, blastKey: string, fx: BlastInfusionEffects): string =>
        fx.damageType || getSelectedBlastType(element, blastKey);

    // Get Impulse Attack proficiency based on Kineticist level
    const getImpulseProficiencyRank = (): ProficiencyRank => getImpulseProficiencyRankForLevel(character.level || 1);



    // Calculate Elemental Blast attack bonus
    const getBlastAttackBonus = (): number => {
        // L'attacco d'impulso usa il grado di competenza della CD di classe (Addestrato -> Esperto 7 -> Maestro 15 -> Leggendario 19);
        // Cos + competenza + bonus degli impulsi/attacco (Gate Attenuator, Inno) e penalità delle condizioni (Spaventato, Prosciugato…)
        return getImpulseAttackBreakdown(character, getImpulseProficiencyRank()).total;
    };

    /** Consume Power: bonus di stato pari a meta' livello al danno del prossimo impulso di metallo (0 altrimenti) */
    const getConsumePowerBonus = (elementLower: string): number =>
        getConsumePowerBonusFor(character, elementLower, !!elementalStanceActive['metal']?.consumePower, hasConsumePower);

    /** Consume Power vale per ogni impulso di metallo con danno ("il prossimo impulso di metallo"), non solo per l'Esplosione */
    const getImpulseConsumePower = (impulse: ImpulseFeatEntry): number =>
        impulse.elements.includes('metal') || impulse.data.traits.includes('metal') ? getConsumePowerBonus('metal') : 0;

    // Calculate Elemental Blast damage
    // Uses the isMelee parameter from checkbox instead of feat detection
    const getBlastDamage = (isTwoActions: boolean, isMelee: boolean, element: string, damageType: string | undefined, fx: BlastInfusionEffects): string => {
        const elementLower = element.toLowerCase();
        return computeBlastDamage({
            character,
            isTwoActions,
            isMelee,
            element,
            damageType,
            fx,
            hasVersatileBlasts,
            blastAccess,
            elementStances: elementalStanceActive[elementLower] || {},
            // Consume Power: bonus di stato pari a meta' livello al danno del prossimo impulso di metallo
            consumePowerBonus: getConsumePowerBonus(elementLower),
        });
    };

    // Formula del danno iniziale di un impulso: la stessa sulla card e nel tiro (Consume Power sugli impulsi di metallo)
    const getImpulseDamageFormula = (impulse: ImpulseFeatEntry): string =>
        getImpulseDamageFormulaFor(character, impulse, getImpulseConsumePower(impulse));

    // Handle opening dicebox with blast data (without auto-rolling)
    const handleOpenBlastDiceBox = (element: string, isTwoActions: boolean, isMelee: boolean, fx: BlastInfusionEffects, damageType?: string) => {
        openDiceBoxWithImpulse(buildBlastRollData({
            character, t, element, isTwoActions, isMelee, fx, damageType,
            attackBonus: getBlastAttackBonus() + fx.attackModifier,
            damage: getBlastDamage(isTwoActions, isMelee, element, damageType, fx),
            consumePowerBonus: getConsumePowerBonus(element.toLowerCase()),
        }));
    };

    // Handle opening dicebox with impulse data (without auto-rolling)
    const handleOpenImpulseDiceBox = (impulse: ImpulseFeatEntry) => {
        openDiceBoxWithImpulse(buildImpulseRollData({
            character, impulse,
            attackBonus: getBlastAttackBonus(),
            consumePower: getImpulseConsumePower(impulse),
        }));
    };

    // Tiro a parte di un impulso (danno del terreno, del mantenimento, cura, cura alternativa)
    const handleOpenImpulseSecondaryDiceBox = (impulse: ImpulseFeatEntry, secondary: ImpulseSecondaryRoll) => {
        openDiceBoxWithImpulse(buildSecondaryRollData(impulse, secondary, t));
    };

    return (
        <div className="impulse-panel">
            {/* Title removed or styled via CSS */}


            {/* ===== IMPULSE ATTACK PROFICIENCY ===== */}
            <ImpulseProficiencyHeader character={character} />

            {/* Base Kineticist Actions Section */}
            {(baseKineticistActions.baseActions.length > 0 || baseKineticistActions.elementalBlastAction) && (
                <div className="impulse-section">
                    <h4 className="impulse-section-title">
                        {t('impulse.baseActions')}
                    </h4>
                    <div className="impulse-grid">
                        {/* Base actions (Base Kinesis, Channel Elements) */}
                        {baseKineticistActions.baseActions.map((action) => (
                            <BaseActionCard
                                key={action.id}
                                action={action}
                                onOpen={() => setSelectedBlast({
                                    action,
                                    oneActionVersion: action.cost === '1' ? action : null,
                                    twoActionVersion: action.cost === '2' ? action : null,
                                    element: 'general',
                                })}
                            />
                        ))}

                        {/* Elemental Blast - two separate cards per element (1-action and 2-action) */}
                        {baseKineticistActions.elementalBlastAction && characterElements.flatMap((element) => {
                            // Create two separate cards: one for 1-action, one for 2-action
                            return [false, true].map((isTwoActions) => {
                                const blastKey = `${element}-${isTwoActions ? 'two' : 'one'}`;
                                const options = getBlastOptions(element, isTwoActions);
                                const isMelee = options.melee;
                                const infusionState = getBlastInfusionState(blastKey);
                                const fx = getBlastInfusionEffects(element, isTwoActions, isMelee);
                                const effectiveType = getEffectiveBlastType(element, blastKey, fx) || undefined;
                                const attackTotal = getBlastAttackBonus() + fx.attackModifier;
                                const damageText = getBlastDamage(isTwoActions, isMelee, element, effectiveType, fx);
                                const showSituational = blastAccess.weaponInfusion && (
                                    (isMelee && (infusionState.meleeTrait === 'backswing' || infusionState.meleeTrait === 'sweep')) ||
                                    (!isMelee && infusionState.rangedOption === 'volley-30')
                                );

                                return (
                                    <BlastCard
                                        key={blastKey}
                                        character={character}
                                        element={element}
                                        isTwoActions={isTwoActions}
                                        blastAction={baseKineticistActions.elementalBlastAction!}
                                        isMelee={isMelee}
                                        infusionState={infusionState}
                                        fx={fx}
                                        selectedDamageType={getEffectiveBlastType(element, blastKey, fx)}
                                        attackTotal={attackTotal}
                                        damageText={damageText}
                                        showSituational={showSituational}
                                        blastAccess={blastAccess}
                                        hasVersatileBlasts={hasVersatileBlasts}
                                        hasConsumePower={hasConsumePower}
                                        elementalStanceActive={elementalStanceActive}
                                        onToggleStance={toggleElementalStance}
                                        onCharacterUpdate={onCharacterUpdate}
                                        onOpenDetail={() => setSelectedBlast({
                                            action: baseKineticistActions.elementalBlastAction!,
                                            oneActionVersion: baseKineticistActions.elementalBlastAction!,
                                            twoActionVersion: baseKineticistActions.elementalBlastAction!,
                                            element,
                                        })}
                                        onToggleMelee={() => toggleBlastMelee(blastKey)}
                                        onUpdateInfusion={patch => updateBlastInfusion(blastKey, patch)}
                                        onDamageTypeChange={dt => changeBlastDamageType(element, blastKey, dt, infusionState)}
                                        onOpenDiceBox={() => handleOpenBlastDiceBox(element, isTwoActions, isMelee, fx, effectiveType)}
                                    />
                                );
                            });
                        })}
                    </div>
                </div>
            )}

            {/* Impulses by Element */}
            {Object.keys(impulsesByElement).length > 0 && (
                <div className="impulse-section">
                    <h4 className="impulse-section-title">
                        {t('impulse.learned')}
                    </h4>
                    {Object.entries(impulsesByElement)
                        .sort(([, a], [, b]) => b.length - a.length)
                        .map(([element, impulses]) => (
                            <ImpulseElementGroup
                                key={element}
                                character={character}
                                element={element}
                                impulses={impulses}
                                attackBonus={getBlastAttackBonus()}
                                getDamageFormula={getImpulseDamageFormula}
                                onSelect={setSelectedImpulse}
                                onRoll={handleOpenImpulseDiceBox}
                                onRollSecondary={handleOpenImpulseSecondaryDiceBox}
                                onCharacterUpdate={onCharacterUpdate}
                            />
                        ))}
                </div>
            )}

            {/* No impulses message */}
            {impulseFeats.length === 0 && baseKineticistActions.baseActions.length === 0 && !baseKineticistActions.elementalBlastAction && (
                <div className="empty-state">
                    <p>{t('impulse.noImpulses') || 'No impulses learned yet.'}</p>
                    <p className="empty-state-hint">
                        {t('impulse.noImpulsesHint') || 'Impulses are gained through class feats and gate thresholds.'}
                    </p>
                    {characterElements.length > 0 && (
                        <p className="empty-state-debug">
                            {t('impulse.debugElements') || 'Elements detected:'} {characterElements.join(', ')}
                        </p>
                    )}
                </div>
            )}

            {/* Impulse Detail Modal */}
            <ImpulseDetailModal
                character={character}
                selectedImpulse={selectedImpulse}
                selectedBlast={selectedBlast}
                onClose={() => {
                    setSelectedImpulse(null);
                    setSelectedBlast(null);
                }}
                blastAccess={blastAccess}
                hasConsumePower={hasConsumePower}
                elementalStanceActive={elementalStanceActive}
                onToggleStance={toggleElementalStance}
                onCharacterUpdate={onCharacterUpdate}
                attackBonus={getBlastAttackBonus()}
                getDamageFormula={getImpulseDamageFormula}
                onRoll={handleOpenImpulseDiceBox}
                onRollSecondary={handleOpenImpulseSecondaryDiceBox}
            />
        </div>
    );
};

export default ImpulsePanel;
