import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useMemo } from 'react';
import { ancestries } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { Character, AbilityName } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { abilityLabel } from '../../utils/uiLabels';
import { getEffectiveAncestryBoosts, isAlternateBoostsRedundant, sanitizeVoluntaryFlaws } from '../../utils/ancestryBoosts';
import {
    boostsFromSources, getBoostSources, previewBoostScores, toggleBoostSource,
    toggleVoluntaryFlaw, type BoostRuleOptions, type BoostSource,
} from '../../utils/boostActions';
import { getAbilityModifier } from '../../utils/abilityModifier';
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

type SourceId = BoostSource['id'];
type Draft = Partial<Record<SourceId, { key: string; picks: AbilityName[] }>>;

export const AbilityBoostModal: React.FC<AbilityBoostModalProps> = ({
    character,
    onClose,
    onApply,
}) => {
    useBackToClose(true, onClose);
    const { t } = useLanguage();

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

    // Keep edits per source. A new sign or deity changes the interpretation of the same draft,
    // whereas replacing the background or loading different saved picks starts a new draft.
    const [edits, setEdits] = useState<Draft>({});
    const keys = useMemo(() => {
        const { id, ancestryId, classId, backgroundId, abilityBoosts: b } = character;
        return {
            ancestry: JSON.stringify([id, ancestryId, b.ancestry]),
            background: JSON.stringify([id, backgroundId, b.background]),
            class: JSON.stringify([id, classId, character.classSpecializationId, character.eldritchTricksterArchetype, character.psychicSubconsciousMind, b.class]),
            free: JSON.stringify([id, b.free]),
        };
    }, [character]);
    // Discard the old draft even if the player switches back before making a new edit.
    if (edits.background && edits.background.key !== keys.background) {
        setEdits({ ...edits, background: undefined });
    }
    const boostSources = useMemo(() => {
        const { classId, abilityBoosts: b } = character;
        const picks = (id: SourceId) => edits[id]?.key === keys[id] ? edits[id]?.picks : undefined;
        const abilityBoosts = { ...b, ancestry: picks('ancestry') ?? b.ancestry, background: picks('background') ?? b.background };
        const labels: Record<SourceId, string> = {
            ancestry: t('abilityBoostModal.ancestry'),
            background: t('abilityBoostModal.background'),
            class: classId && classId === getClassIdByName('Psychic')
                ? `${t('abilityBoostModal.class')} (${t('choice.psychicSubconscious')})`
                : t('abilityBoostModal.class'),
            free: t('abilityBoostModal.free'),
        };
        return getBoostSources({ ...character, alternateAncestryBoosts: alternate, abilityBoosts })
            .map(source => {
                // A cleared class pick must stay empty even when opening the window would suggest a key.
                const selected = source.id === 'class' || source.id === 'free' ? picks(source.id) : undefined;
                return { ...source, selected: selected ?? source.selected, label: labels[source.id] };
            });
    }, [character, alternate, edits, keys, t]);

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
        setEdits(prev => ({ ...prev, ancestry: { key: keys.ancestry, picks: [] } }));
        setVoluntaryFlaws(prev => sanitizeVoluntaryFlaws(prev, getEffectiveAncestryBoosts(ancestry, value).flaws));
    };

    const handleToggleVoluntaryFlaw = (ability: AbilityName) => {
        setVoluntaryFlaws(prev => toggleVoluntaryFlaw(prev, ability, ancestryFlawsNow));
    };

    const toggleBoost = (source: BoostSource, ability: AbilityName, slotIndex?: number) => {
        const next = toggleBoostSource(source, ability, slotIndex);
        const edit = { key: keys[source.id], picks: next.savedBackground ?? next.selected };
        setEdits(prev => ({ ...prev, [source.id]: edit }));
    };

    const handleApply = () => {
        onApply(calculateScores, draftBoosts, { alternateAncestryBoosts: alternate, voluntaryFlaws });
    };

    const getMod = (score: number) => {
        const mod = getAbilityModifier(score);
        return mod >= 0 ? `+${mod}` : `${mod}`;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal ability-boost-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('builder.abilityBoosts') || 'Attribute Boosts'}</h2>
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

                                        {/* First boost: choose from the background options */}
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
                                                        onClick={() => toggleBoost(source, opt, 0)}
                                                    >
                                                        {abilityLabel(t, opt)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {source.required === 2 && (
                                            <div className="boost-slot">
                                                <div className="slot-label">
                                                    {t(hasFree ? 'abilityBoostModal.chooseFree' : 'abilityBoostModal.chooseOne')}
                                                </div>
                                                <div className="boost-hint">
                                                    {t('abilityBoostModal.notSelected')}
                                                </div>
                                                <div className="boost-options">
                                                    {(hasFree ? ABILITIES.map(a => a.key) : backgroundOptions).filter(a => a !== source.selected[0]).map(ability => (
                                                        <button
                                                            key={ability}
                                                            className={`boost-option ${source.selected[1] === ability ? 'selected' : ''}`}
                                                            data-testid={`boost-background-1-${ability}`}
                                                            onClick={() => toggleBoost(source, ability, 1)}
                                                        >
                                                            {abilityLabel(t, ability)}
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
                                                    onClick={() => !isFixed && canSelect && toggleBoost(source, ability.key)}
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
