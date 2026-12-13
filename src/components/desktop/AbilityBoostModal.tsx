import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo, useEffect } from 'react';
import { ancestries, classes, backgrounds } from '../../data';
import { Character, AbilityName } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { abilityLabel } from '../../utils/uiLabels';
import { getClassKeyAbilityOptions } from '../../utils/classKeyAbility';
import { getEffectiveAncestryBoosts, isAlternateBoostsRedundant, sanitizeVoluntaryFlaws } from '../../utils/ancestryBoosts';
import { recalculateAbilityScores } from '../../utils/recalcAbilitiesSkills';
import { getPsychicSuggestedClassBoost } from '../../utils/psychicKeyBoost';
import '../../styles/desktop.css';

interface AbilityBoostModalProps {
    character: Character;
    onClose: () => void;
    onApply: (
        updatedScores: Character['abilityScores'],
        boosts: Character['abilityBoosts'],
        options: { alternateAncestryBoosts: boolean; voluntaryFlaws: AbilityName[] },
    ) => void;
}

const ABILITIES: { key: AbilityName; name: string; nameIt: string }[] = [
    { key: 'str', name: 'Strength', nameIt: 'Forza' },
    { key: 'dex', name: 'Dexterity', nameIt: 'Destrezza' },
    { key: 'con', name: 'Constitution', nameIt: 'Costituzione' },
    { key: 'int', name: 'Intelligence', nameIt: 'Intelligenza' },
    { key: 'wis', name: 'Wisdom', nameIt: 'Saggezza' },
    { key: 'cha', name: 'Charisma', nameIt: 'Carisma' },
];

interface BoostSource {
    id: string;
    label: string;
    boosts: (AbilityName | 'free')[];
    flaws?: AbilityName[];
    selected: AbilityName[];
    required: number;
    /** When set, only these attributes can be picked (class key attribute with several options) */
    choices?: AbilityName[];
    /** Boosts the source always gives (ancestry fixed boosts): part of `selected`, never replaced by a pick */
    locked?: AbilityName[];
}

/** Ancestry source: fixed boosts + the saved free picks (Alternate Ancestry Boosts: two free boosts) */
function buildAncestrySource(
    ancestry: { abilityBoosts: string[]; abilityFlaws: string[] },
    alternate: boolean,
    savedPicks: AbilityName[],
    label: string,
): BoostSource {
    const effective = getEffectiveAncestryBoosts(ancestry, alternate);
    const boosts = effective.boosts as (AbilityName | 'free')[];
    const fixed = boosts.filter(b => b !== 'free') as AbilityName[];
    return {
        id: 'ancestry',
        label,
        boosts,
        flaws: effective.flaws,
        selected: [...fixed, ...savedPicks.filter(b => !!b && !fixed.includes(b))].slice(0, boosts.length),
        required: boosts.length,
        locked: fixed,
    };
}

export const AbilityBoostModal: React.FC<AbilityBoostModalProps> = ({
    character,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();

    // Get ancestry, background, class data
    const ancestry = useMemo(() =>
        ancestries.find(a => a.id === character.ancestryId),
        [character.ancestryId]
    );
    const background = useMemo(() =>
        backgrounds.find(b => b.id === character.backgroundId),
        [character.backgroundId]
    );
    const classData = useMemo(() =>
        classes.find(c => c.id === character.classId),
        [character.classId]
    );

    // Optional rules
    const [alternate, setAlternate] = useState<boolean>(!!character.alternateAncestryBoosts);
    const [voluntaryFlaws, setVoluntaryFlaws] = useState<AbilityName[]>(() => sanitizeVoluntaryFlaws(
        character.voluntaryFlaws,
        getEffectiveAncestryBoosts(ancestries.find(a => a.id === character.ancestryId), character.alternateAncestryBoosts).flaws,
    ));

    // Psychic: key attribute of the chosen subconscious mind, proposed for the class boost
    const psychicSuggested = getPsychicSuggestedClassBoost({ classId: character.classId, psychicSubconsciousMind: character.psychicSubconsciousMind });

    // Build boost sources
    const [boostSources, setBoostSources] = useState<BoostSource[]>([]);

    useEffect(() => {
        const sources: BoostSource[] = [];

        // Ancestry boosts
        if (ancestry) {
            sources.push(buildAncestrySource(
                ancestry,
                !!character.alternateAncestryBoosts,
                character.abilityBoosts.ancestry,
                t('abilityBoostModal.ancestry'),
            ));
        }

        // Background boosts - special handling
        // Background gives: 1 boost from 2 options, 1 free boost (not from those 2)
        if (background) {
            const backgroundBoosts = background.abilityBoosts as (AbilityName | 'free')[];
            const backgroundOptions = backgroundBoosts.filter(b => b !== 'free') as AbilityName[];
            const hasFree = backgroundBoosts.includes('free');
            let bgBoosts = character.abilityBoosts.background;
            // A single fixed option (e.g. Con only) is not a choice: propose it
            if (backgroundOptions.length === 1 && !bgBoosts[0]) bgBoosts = [backgroundOptions[0], bgBoosts[1] ?? ('' as AbilityName)];

            // bgBoosts[0] is chosen from the 2 options
            // bgBoosts[1] is free (but can't be one of the 2 options)

            // Rare backgrounds (Amnesiac, Discarded Duplicate) give three completely free boosts
            const freeCount = backgroundBoosts.filter(b => b === 'free').length;
            if (backgroundOptions.length === 0 && freeCount >= 2) {
                sources.push({
                    id: 'background',
                    label: t('abilityBoostModal.background'),
                    boosts: ['free'],
                    selected: bgBoosts,
                    required: freeCount,
                });
            } else
            sources.push({
                id: 'background',
                label: t('abilityBoostModal.background'),
                boosts: [...backgroundOptions, ...(hasFree ? ['free' as const] : [])],
                selected: bgBoosts,
                required: hasFree ? 2 : 1, // A background without a free boost gives a single boost
                // Store metadata for custom rendering
                backgroundOptions: backgroundOptions,
                hasFreeBoost: hasFree,
            } as BoostSource & { backgroundOptions?: AbilityName[]; hasFreeBoost?: boolean });
        }

        // Class boost
        if (classData) {
            // Psychic has no key attribute in the data: Intelligence or Charisma
            const keyAbility = getClassKeyAbilityOptions(classData.id, classData.keyAbility) as (AbilityName | 'free')[];

            // Validate saved class boost against current class options
            const savedClassBoost = character.abilityBoosts.class;
            const suggestedBoost = psychicSuggested;
            let validSelected: AbilityName[];

            if (savedClassBoost && keyAbility.includes(savedClassBoost as AbilityName)) {
                // Saved boost is valid for this class
                validSelected = [savedClassBoost];
            } else if (keyAbility.length === 1 && keyAbility[0] !== 'free') {
                // Class has only one key ability option - auto-select it
                validSelected = [keyAbility[0] as AbilityName];
            } else if (suggestedBoost && keyAbility.includes(suggestedBoost)) {
                // Psychic: propose the key attribute of the chosen subconscious mind (still editable)
                validSelected = [suggestedBoost];
            } else {
                // Class has multiple options (free choice) - no auto-selection
                validSelected = [];
            }

            sources.push({
                id: 'class',
                label: t('abilityBoostModal.class'),
                boosts: keyAbility.length > 1 ? ['free' as const] : keyAbility,
                // Several options (Fighter, Psychic): only those can be picked, not any attribute
                choices: keyAbility.length > 1 ? (keyAbility as AbilityName[]) : undefined,
                selected: validSelected,
                required: 1,
            });
        }

        // 4 Free boosts at level 1
        sources.push({
            id: 'free',
            label: t('abilityBoostModal.free'),
            boosts: ['free', 'free', 'free', 'free'],
            selected: character.abilityBoosts.free,
            required: 4,
        });

        setBoostSources(sources);
    }, [ancestry, background, classData, character.abilityBoosts, character.alternateAncestryBoosts, psychicSuggested, language, t]);

    // Boosts as currently picked in the modal
    const draftBoosts = useMemo<Character['abilityBoosts']>(() => {
        const picked = (id: string) => boostSources.find(src => src.id === id)?.selected ?? [];
        return {
            ancestry: picked('ancestry'),
            background: picked('background'),
            class: (picked('class')[0] ?? '') as AbilityName,
            free: picked('free'),
            levelUp: character.abilityBoosts.levelUp,
        };
    }, [boostSources, character.abilityBoosts.levelUp]);

    // Final scores: the same calculation the sheet runs (rules options, caps, level-up boosts included)
    const calculateScores = useMemo(() => recalculateAbilityScores({
        ...character,
        abilityBoosts: draftBoosts,
        alternateAncestryBoosts: alternate,
        voluntaryFlaws,
    }).abilityScores, [character, draftBoosts, alternate, voluntaryFlaws]);

    // Ancestry flaws in force (none with Alternate Ancestry Boosts): voluntary flaws can't use those attributes
    const ancestryFlawsNow = useMemo(() => getEffectiveAncestryBoosts(ancestry, alternate).flaws, [ancestry, alternate]);

    const handleToggleAlternate = (value: boolean) => {
        setAlternate(value);
        // The free picks of one setup make no sense in the other: start the ancestry source again
        if (ancestry) {
            setBoostSources(prev => prev.map(src => src.id === 'ancestry'
                ? buildAncestrySource(ancestry, value, [], src.label)
                : src));
        }
        setVoluntaryFlaws(prev => sanitizeVoluntaryFlaws(prev, getEffectiveAncestryBoosts(ancestry, value).flaws));
    };

    const handleToggleVoluntaryFlaw = (ability: AbilityName) => {
        setVoluntaryFlaws(prev => prev.includes(ability)
            ? prev.filter(a => a !== ability)
            : sanitizeVoluntaryFlaws([...prev, ability], ancestryFlawsNow));
    };

    const toggleBoost = (sourceId: string, ability: AbilityName, slotIndex?: number) => {
        setBoostSources(prev => prev.map(source => {
            if (source.id !== sourceId) return source;

            // Special handling for background
            if (sourceId === 'background' && (source as BoostSource & { backgroundOptions?: AbilityName[] }).backgroundOptions) {
                const bgSource = source as BoostSource & { backgroundOptions?: AbilityName[]; hasFreeBoost?: boolean };
                const backgroundOptions = bgSource.backgroundOptions || [];
                const hasFree = bgSource.hasFreeBoost || false;

                // Determine which slot is being modified
                if (slotIndex === 0) {
                    // First slot: choose from the 2 background options
                    if (!backgroundOptions.includes(ability)) return source; // Not a valid option
                    return { ...source, selected: [ability, source.selected[1] || ('' as AbilityName)] };
                } else if (slotIndex === 1 && hasFree) {
                    // Second slot: free boost (can't be the one selected in first slot)
                    if (ability === source.selected[0]) return source; // Not allowed: same as first slot selection
                    return { ...source, selected: [source.selected[0] || ('' as AbilityName), ability] };
                }
                return source;
            }

            // Locked boosts (ancestry fixed ones) always stay: only the picks beside them change
            const locked = source.locked ?? [];
            if (locked.includes(ability)) return source;
            const picks = source.selected.filter(a => !locked.includes(a));
            const limit = source.required - locked.length;
            if (limit <= 0) return source;
            let newPicks: AbilityName[];

            if (picks.includes(ability)) {
                // Remove boost
                newPicks = picks.filter(a => a !== ability);
            } else if (picks.length >= limit) {
                // At the limit: the oldest pick is replaced
                newPicks = [...picks.slice(1), ability];
            } else {
                newPicks = [...picks, ability];
            }

            return { ...source, selected: [...locked, ...newPicks] };
        }));
    };

    const handleApply = () => {
        const ancestryBoosts = boostSources.find(s => s.id === 'ancestry')?.selected || [];
        const backgroundBoosts = boostSources.find(s => s.id === 'background')?.selected || [];
        // No choice yet (several key attributes, none picked): leave it unset rather than inventing 'str'
        const classBoost = (boostSources.find(s => s.id === 'class')?.selected[0] ?? '') as AbilityName;
        const freeBoosts = boostSources.find(s => s.id === 'free')?.selected || [];

        onApply(calculateScores, {
            ancestry: ancestryBoosts,
            background: backgroundBoosts,
            class: classBoost,
            free: freeBoosts,
            levelUp: character.abilityBoosts.levelUp,
        }, { alternateAncestryBoosts: alternate, voluntaryFlaws });
    };

    const getMod = (score: number) => {
        const mod = Math.floor((score - 10) / 2);
        return mod >= 0 ? `+${mod}` : `${mod}`;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal ability-boost-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.abilityBoosts') || 'Ability Boosts'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="ability-boost-content">
                    {/* Final Scores Display */}
                    <div className="ability-scores-display">
                        {ABILITIES.map(ability => (
                            <div key={ability.key} className="ability-score-box">
                                <span className="ability-name">{abilityLabel(t, ability.key)}</span>
                                <span className="ability-value">{calculateScores[ability.key]}</span>
                                <span className="ability-mod">{getMod(calculateScores[ability.key])}</span>
                            </div>
                        ))}
                    </div>

                    {/* Boost Sources */}
                    <div className="boost-sources">
                        {boostSources.map(source => {
                            // Special rendering for background
                            if (source.id === 'background' && (source as BoostSource & { backgroundOptions?: AbilityName[] }).backgroundOptions) {
                                const bgSource = source as BoostSource & { backgroundOptions?: AbilityName[]; hasFreeBoost?: boolean };
                                const backgroundOptions = bgSource.backgroundOptions || [];
                                const hasFree = bgSource.hasFreeBoost || false;

                                return (
                                    <div key={source.id} className="boost-source">
                                        <div className="boost-source-header">
                                            <span className="source-label">{source.label}</span>
                                            <span className="source-count">
                                                {source.selected.filter(s => s).length}/{source.required}
                                            </span>
                                        </div>

                                        {/* First boost: choose from the 2 background options */}
                                        <div className="boost-slot">
                                            <div className="slot-label">
                                                {t('abilityBoostModal.chooseOne')}
                                            </div>
                                            <div className="boost-options">
                                                {backgroundOptions.map(opt => (
                                                    <button
                                                        key={opt}
                                                        className={`boost-option ${source.selected[0] === opt ? 'selected' : ''}`}
                                                        onClick={() => toggleBoost(source.id, opt, 0)}
                                                    >
                                                        {abilityLabel(t, opt)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Second boost: free (can't be the selected one from first slot) */}
                                        {hasFree && (
                                            <div className="boost-slot">
                                                <div className="slot-label">
                                                    {t('abilityBoostModal.chooseFree')}
                                                </div>
                                                <div className="boost-hint">
                                                    {t('abilityBoostModal.notSelected')}
                                                </div>
                                                <div className="boost-options">
                                                    {ABILITIES.filter(a => a.key !== source.selected[0]).map(ability => (
                                                        <button
                                                            key={ability.key}
                                                            className={`boost-option ${source.selected[1] === ability.key ? 'selected' : ''}`}
                                                            onClick={() => toggleBoost(source.id, ability.key, 1)}
                                                        >
                                                            {abilityLabel(t, ability.key)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            // Standard rendering for other sources
                            return (
                                <div key={source.id} className="boost-source">
                                    <div className="boost-source-header">
                                        <span className="source-label">{source.label}</span>
                                        <span className="source-count">
                                            {source.selected.length}/{source.required}
                                        </span>
                                    </div>
                                    <div className="boost-options">
                                        {ABILITIES.map(ability => {
                                            const isSelected = source.selected.includes(ability.key);
                                            const isFixed = !source.choices && source.boosts.includes(ability.key as (AbilityName | 'free'));
                                            const isFlaw = source.flaws?.includes(ability.key);
                                            const canSelect = source.choices
                                                ? source.choices.includes(ability.key)
                                                : source.boosts.includes('free') || source.boosts.includes(ability.key as (AbilityName | 'free'));

                                            return (
                                                <button
                                                    key={ability.key}
                                                    className={`boost-option ${isSelected ? 'selected' : ''} ${isFixed ? 'fixed' : ''} ${isFlaw ? 'flaw' : ''}`}
                                                    onClick={() => !isFixed && canSelect && toggleBoost(source.id, ability.key)}
                                                    disabled={isFixed || !canSelect}
                                                >
                                                    {abilityLabel(t, ability.key)}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {source.flaws && source.flaws.length > 0 && (
                                        <div className="flaw-note">
                                            {t('abilityBoostModal.flaw')}: {source.flaws.map(f => abilityLabel(t, f)).join(', ')}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Optional rules (Player Core): alternate ancestry boosts, voluntary flaws */}
                    <div className="boost-source boost-optional-rules">
                        <div className="boost-source-header">
                            <span className="source-label">{t('abilityBoostModal.optionalRules')}</span>
                        </div>
                        {ancestry && !isAlternateBoostsRedundant(ancestry) && (
                            <label className="boost-rule-toggle" title={t('abilityBoostModal.alternateHint')}>
                                <input
                                    type="checkbox"
                                    checked={alternate}
                                    onChange={e => handleToggleAlternate(e.target.checked)}
                                />
                                <span>{t('abilityBoostModal.alternate')}</span>
                            </label>
                        )}
                        {ancestry && !isAlternateBoostsRedundant(ancestry) && (
                            <div className="boost-hint">{t('abilityBoostModal.alternateHint')}</div>
                        )}
                        <div className="slot-label">{t('abilityBoostModal.voluntaryFlaws')}</div>
                        <div className="boost-hint">{t('abilityBoostModal.voluntaryFlawsHint')}</div>
                        <div className="boost-options">
                            {ABILITIES.map(ability => {
                                const isAncestryFlaw = ancestryFlawsNow.includes(ability.key);
                                const isSelected = voluntaryFlaws.includes(ability.key);
                                return (
                                    <button
                                        key={ability.key}
                                        className={`boost-option ${isSelected ? 'selected' : ''} flaw voluntary-flaw`}
                                        onClick={() => handleToggleVoluntaryFlaw(ability.key)}
                                        disabled={isAncestryFlaw}
                                        aria-pressed={isSelected}
                                    >
                                        {abilityLabel(t, ability.key)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button className="modal-btn modal-btn-primary" onClick={handleApply}>
                        {t('actions.apply') || 'Apply'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AbilityBoostModal;
