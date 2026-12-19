import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo, useEffect } from 'react';
import { ancestries } from '../../data';
import { Character, AbilityName } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { abilityLabel } from '../../utils/uiLabels';
import { getEffectiveAncestryBoosts, isAlternateBoostsRedundant, sanitizeVoluntaryFlaws } from '../../utils/ancestryBoosts';
import {
    boostsFromSources, buildAncestryBoostSource, getBoostSources, previewBoostScores, toggleBoostSource,
    toggleVoluntaryFlaw, type BoostRuleOptions, type BoostSource,
} from '../../utils/boostActions';
import '../../styles/desktop.css';

interface AbilityBoostModalProps {
    character: Character;
    onClose: () => void;
    onApply: (
        updatedScores: Character['abilityScores'],
        boosts: Character['abilityBoosts'],
        options: BoostRuleOptions,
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

/** A boost source as the window shows it */
type LabelledSource = BoostSource & { label: string };

export const AbilityBoostModal: React.FC<AbilityBoostModalProps> = ({
    character,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();

    const ancestry = useMemo(() =>
        ancestries.find(a => a.id === character.ancestryId),
        [character.ancestryId]
    );

    // Optional rules
    const [alternate, setAlternate] = useState<boolean>(!!character.alternateAncestryBoosts);
    const [voluntaryFlaws, setVoluntaryFlaws] = useState<AbilityName[]>(() => sanitizeVoluntaryFlaws(
        character.voluntaryFlaws,
        getEffectiveAncestryBoosts(ancestries.find(a => a.id === character.ancestryId), character.alternateAncestryBoosts).flaws,
    ));

    // Build boost sources (rebuilt only when what they depend on changes, so the picks in the window are kept)
    const [boostSources, setBoostSources] = useState<LabelledSource[]>([]);
    const { ancestryId, backgroundId, classId, abilityBoosts, alternateAncestryBoosts, psychicSubconsciousMind } = character;
    const { classSpecializationId, eldritchTricksterArchetype } = character;

    useEffect(() => {
        const labels: Record<BoostSource['id'], string> = {
            ancestry: t('abilityBoostModal.ancestry'),
            background: t('abilityBoostModal.background'),
            class: t('abilityBoostModal.class'),
            free: t('abilityBoostModal.free'),
        };
        setBoostSources(getBoostSources({ ancestryId, backgroundId, classId, abilityBoosts, alternateAncestryBoosts,
            psychicSubconsciousMind, classSpecializationId, eldritchTricksterArchetype })
            .map(source => ({ ...source, label: labels[source.id] })));
    }, [ancestryId, backgroundId, classId, abilityBoosts, alternateAncestryBoosts, psychicSubconsciousMind,
        classSpecializationId, eldritchTricksterArchetype, language, t]);

    // Boosts as currently picked in the modal
    const draftBoosts = useMemo(
        () => boostsFromSources(boostSources, character.abilityBoosts.levelUp),
        [boostSources, character.abilityBoosts.levelUp]);

    // Final scores: the same calculation the sheet runs (rules options, caps, level-up boosts included)
    const calculateScores = useMemo(
        () => previewBoostScores(character, draftBoosts, { alternateAncestryBoosts: alternate, voluntaryFlaws }),
        [character, draftBoosts, alternate, voluntaryFlaws]);

    // Ancestry flaws in force (none with Alternate Ancestry Boosts): voluntary flaws can't use those attributes
    const ancestryFlawsNow = useMemo(() => getEffectiveAncestryBoosts(ancestry, alternate).flaws, [ancestry, alternate]);

    const handleToggleAlternate = (value: boolean) => {
        setAlternate(value);
        // The free picks of one setup make no sense in the other: start the ancestry source again
        if (ancestry) {
            setBoostSources(prev => prev.map(src => src.id === 'ancestry'
                ? { ...buildAncestryBoostSource(ancestry, value, []), label: src.label }
                : src));
        }
        setVoluntaryFlaws(prev => sanitizeVoluntaryFlaws(prev, getEffectiveAncestryBoosts(ancestry, value).flaws));
    };

    const handleToggleVoluntaryFlaw = (ability: AbilityName) => {
        setVoluntaryFlaws(prev => toggleVoluntaryFlaw(prev, ability, ancestryFlawsNow));
    };

    const toggleBoost = (sourceId: string, ability: AbilityName, slotIndex?: number) => {
        setBoostSources(prev => prev.map(source => source.id === sourceId ? toggleBoostSource(source, ability, slotIndex) : source));
    };

    const handleApply = () => {
        onApply(calculateScores, draftBoosts, { alternateAncestryBoosts: alternate, voluntaryFlaws });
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
                            if (source.id === 'background' && source.backgroundOptions) {
                                const backgroundOptions = source.backgroundOptions;
                                const hasFree = source.hasFreeBoost || false;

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
                                                        data-testid={`boost-background-0-${opt}`}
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
                                                            data-testid={`boost-background-1-${ability.key}`}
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
                                                    data-testid={`boost-${source.id}-${ability.key}`}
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
