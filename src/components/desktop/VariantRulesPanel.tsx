import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Character } from '../../types/character';
import { shuffleDeck } from '../../utils/criticalDeck';
import { CriticalDeckStatus } from '../common/CriticalDeckStatus';
import '../../styles/critical-deck.css';

interface VariantRulesPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onClose: () => void;
}

interface VariantRuleOption {
    key: keyof Character['variantRules'];
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    level: 'basic' | 'advanced' | 'expert';
}

const VARIANT_RULES: VariantRuleOption[] = [
    {
        key: 'freeArchetype',
        name: 'Free Archetype',
        nameIt: 'Archetipo Gratuito',
        description: 'Gain an extra Class Feat at even levels (2, 4, 6, etc.) that must be used for Archetype feats.',
        descriptionIt: 'Ottieni un talento di classe extra ai livelli pari (2, 4, 6, ecc.) che deve essere usato per talenti di archetipo.',
        level: 'basic',
    },
    {
        key: 'gradualAbilityBoosts',
        name: 'Gradual Attribute Boosts',
        nameIt: 'Aumenti Graduali degli Attributi',
        description: 'Gain 1 attribute boost per level (2-20, except 6/11/16). The 4 boosts of each set of levels (2-5, 7-10, 12-15, 17-20) must go to different attributes: you cannot boost the same attribute again until 3 others have been boosted.',
        descriptionIt: 'Ottieni 1 aumento di attributo per livello (2-20, eccetto 6/11/16). I 4 aumenti di ogni gruppo di livelli (2-5, 7-10, 12-15, 17-20) vanno ad attributi diversi: non puoi aumentare di nuovo lo stesso finché non ne hai aumentati altri 3.',
        level: 'basic',
    },
    {
        key: 'automaticBonusProgression',
        name: 'Automatic Bonus Progression',
        nameIt: 'Progressione Automatica dei Bonus',
        description: 'Items grant fixed bonuses based on level. Ignore item bonuses on equipment.',
        descriptionIt: 'Gli oggetti concedono bonus fissi basati sul livello. Ignora i bonus degli oggetti sull\'equipaggiamento.',
        level: 'advanced',
    },
    {
        key: 'proficiencyWithoutLevel',
        name: 'Proficiency Without Level',
        nameIt: 'Competenza Senza Livello',
        description: 'Proficiency bonus is 0/2/4/6/8 based on rank, without adding level.',
        descriptionIt: 'Il bonus di competenza è 0/2/4/6/8 basato sul grado, senza aggiungere il livello.',
        level: 'advanced',
    },
    {
        key: 'ancestryParagon',
        name: 'Ancestry Paragon',
        nameIt: 'Eroe della Stirpe',
        description: 'Gain extra Ancestry Feats at levels 1, 3, 7, 11, 15, 19.',
        descriptionIt: 'Ottieni talenti della stirpe extra ai livelli 1, 3, 7, 11, 15, 19.',
        level: 'expert',
    },
    {
        key: 'dualClass',
        name: 'Dual Class',
        nameIt: 'Classe Doppia',
        description: 'Select two classes at level 1. Combine best HP and proficiencies.',
        descriptionIt: 'Seleziona due classi al livello 1. Combina i migliori PF e le competenze.',
        level: 'expert',
    },
];

/** Table option (not a Gamemastery Guide rule): the Critical Hit / Fumble Deck, with the cards left and the reshuffle */
function CriticalDeckOption({ enabled, deadly, deck, onToggle, onToggleDeadly, onShuffle, t }: {
    enabled: boolean;
    deadly: boolean;
    deck: Character['criticalDeck'];
    onToggle: () => void;
    onToggleDeadly: () => void;
    onShuffle: () => void;
    t: (key: string) => string;
}) {
    return (
        <div className="critical-deck-option">
            <h3 className="critical-deck-option-title">{t('criticalDeck.tableOptions')}</h3>
            <button type="button" className="critical-deck-option-toggle" aria-pressed={enabled} onClick={onToggle}>
                <span className="critical-deck-switch" aria-hidden="true" />
                <span className="critical-deck-option-text">
                    <span className="critical-deck-option-name">{t('criticalDeck.title')}</span>
                    <span className="critical-deck-option-desc">{t('criticalDeck.optionDescription')}</span>
                </span>
            </button>
            {/* «Deadly Variant» of the card «The Rules»: only with the deck on (it changes when the card is offered) */}
            {enabled && (
                <button type="button" className="critical-deck-option-toggle critical-deck-deadly" aria-pressed={deadly} onClick={onToggleDeadly}>
                    <span className="critical-deck-switch" aria-hidden="true" />
                    <span className="critical-deck-option-text">
                        <span className="critical-deck-option-name">{t('criticalDeck.deadlyName')}</span>
                        <span className="critical-deck-option-desc">{t('criticalDeck.deadlyDescription')}</span>
                    </span>
                </button>
            )}
            {enabled && <CriticalDeckStatus ownDeck={deck} onShuffleOwn={onShuffle} />}
        </div>
    );
}

export const VariantRulesPanel: React.FC<VariantRulesPanelProps> = ({
    character,
    onCharacterUpdate,
    onClose,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();

    const handleToggleRule = (ruleKey: keyof Character['variantRules']) => {
        const currentVariantRules = character.variantRules || {
            freeArchetype: false,
            freeArchetypeIgnoreDedicationRestriction: false,
            dualClass: false,
            ancestryParagon: false,
            automaticBonusProgression: false,
            gradualAbilityBoosts: false,
            proficiencyWithoutLevel: false,
        };

        const updatedCharacter = {
            ...character,
            variantRules: {
                ...currentVariantRules,
                [ruleKey]: !currentVariantRules[ruleKey],
            },
            updatedAt: new Date().toISOString(),
        };

        // Special handling for disabling Free Archetype - also disable sub-option
        if (ruleKey === 'freeArchetype' && currentVariantRules.freeArchetype) {
            updatedCharacter.variantRules.freeArchetypeIgnoreDedicationRestriction = false;
        }

        // Special handling for Dual Class
        if (ruleKey === 'dualClass' && !currentVariantRules.dualClass) {
            // Enabling dual class - reset secondary class if needed
            // This would be handled by a separate dual class selector
        }

        onCharacterUpdate(updatedCharacter);
    };

    // fondi del distintivo, sotto testo bianco: servono i toni scuri (>=4.5:1), non i colori del testo
    const getLevelColor = (level: string) => {
        switch (level) {
            case 'basic':
                return 'var(--desktop-accent-green-strong)';
            case 'advanced':
                return 'var(--desktop-accent-orange-strong)';
            case 'expert':
                return 'var(--desktop-accent-red)';
            default:
                return 'var(--color-neutral-700)';
        }
    };

    const getLevelLabel = (level: string) => {
        switch (level) {
            case 'basic':
                return language === 'it' ? 'Base' : 'Basic';
            case 'advanced':
                return language === 'it' ? 'Avanzato' : 'Advanced';
            case 'expert':
                return language === 'it' ? 'Esperto' : 'Expert';
            default:
                return level;
        }
    };

    // Count active variant rules (excluding the sub-option if Free Archetype is not enabled)
    const activeCount = Object.entries(character.variantRules || {})
        .filter(([key, value]) => {
            // The deck of critical cards is a table option, not a rule of the Gamemastery Guide
            if (key === 'criticalDeck' || key === 'criticalDeckDeadly') return false;
            if (key === 'freeArchetypeIgnoreDedicationRestriction') {
                // Only count this if Free Archetype is enabled
                return value && character.variantRules?.freeArchetype;
            }
            return Boolean(value);
        })
        .length;
    // Same rules as the count: the Free Archetype sub-option only exists while Free Archetype is on
    const totalCount = VARIANT_RULES.length + (character.variantRules?.freeArchetype ? 1 : 0);

    return (
        <div
            data-modal-overlay
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '20px',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: 'var(--bg-elevated, #1a1a1a)',
                    borderRadius: '16px',
                    maxWidth: '700px',
                    width: '100%',
                    maxHeight: '80vh',
                    overflow: 'auto',
                    border: `1px solid ${'var(--border-primary, #333)'}`,
                    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div
                    style={{
                        padding: '24px',
                        borderBottom: `1px solid ${'var(--border-primary, #333)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <div>
                        <h2
                            style={{
                                margin: 0,
                                fontSize: '24px',
                                color: 'var(--text-primary, #fff)',
                                fontFamily: 'var(--font-family-display)',
                            }}
                        >
                            {language === 'it' ? 'Regole Varianti' : 'Variant Rules'}
                        </h2>
                        <p
                            style={{
                                margin: '4px 0 0 0',
                                fontSize: '13px',
                                color: 'var(--text-secondary, #888)',
                            }}
                        >
                            {language === 'it'
                                ? `Opzioni dal Gamemastery Guide. Attive: ${activeCount}/${totalCount}`
                                : `Options from Gamemastery Guide. Active: ${activeCount}/${totalCount}`}
                        </p>
                    </div>
                    <button
                        data-modal-close
                        onClick={onClose}
                        aria-label={language === 'it' ? 'Chiudi' : 'Close'}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-secondary, #888)',
                            fontSize: '24px',
                            cursor: 'pointer',
                            padding: '8px',
                            borderRadius: '8px',
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--bg-hover, #2a2a2a)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'none';
                        }}
                    >
                        <Icon name="close" />
                    </button>
                </div>

                {/* Rules List */}
                <div style={{ padding: '16px 24px' }}>
                    {VARIANT_RULES.map((rule) => {
                        const variantRules = character.variantRules || {};
                        const isActive = variantRules[rule.key];
                        const ruleName = language === 'it' ? rule.nameIt : rule.name;
                        const ruleDesc = language === 'it' ? rule.descriptionIt : rule.description;

                        // Check if this is Free Archetype and the sub-option should be shown
                        const showFreeArchetypeSubOption = rule.key === 'freeArchetype' && isActive;
                        const subOptionActive = variantRules.freeArchetypeIgnoreDedicationRestriction;

                        return (
                            <div key={rule.key}>
                                <div
                                    {...selectionRow(isActive)}
                                    onClick={() => handleToggleRule(rule.key)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '16px',
                                        padding: '16px',
                                        marginBottom: '12px',
                                        background: isActive
                                            ? 'rgba(16, 185, 129, 0.1)'
                                            : 'var(--bg-secondary, #2a2a2a)',
                                        border: `1px solid ${isActive
                                            ? 'var(--color-success, #10b981)'
                                            : 'var(--border-primary, #333)'}`,
                                        borderRadius: '12px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) {
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'none';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    {/* Toggle Switch */}
                                    <div
                                        style={{
                                            position: 'relative',
                                            width: '48px',
                                            height: '26px',
                                            flexShrink: 0,
                                            marginTop: '2px',
                                        }}
                                    >
                                        <div
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                background: isActive
                                                    ? 'var(--color-success, #10b981)'
                                                    : 'var(--bg-tertiary, #333)',
                                                borderRadius: '13px',
                                                transition: 'background 0.3s',
                                            }}
                                        />
                                        <div
                                            style={{
                                                position: 'absolute',
                                                top: '3px',
                                                left: isActive ? '25px' : '3px',
                                                width: '20px',
                                                height: '20px',
                                                background: 'white',
                                                borderRadius: '50%',
                                                transition: 'left 0.3s',
                                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                                            }}
                                        />
                                    </div>

                                    {/* Content */}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                flexWrap: 'wrap',
                                                gap: '4px 8px',
                                                marginBottom: '4px',
                                            }}
                                        >
                                            <h4
                                                style={{
                                                    margin: 0,
                                                    fontSize: '15px',
                                                    fontWeight: 600,
                                                    color: isActive
                                                        ? 'var(--color-success, #10b981)'
                                                        : 'var(--text-primary, #fff)',
                                                }}
                                            >
                                                {ruleName}
                                            </h4>
                                            <span
                                                className="variant-rule-level"
                                                style={{
                                                    padding: '2px 8px',
                                                    borderRadius: '10px',
                                                    background: getLevelColor(rule.level),
                                                    color: 'white',
                                                    fontWeight: 600,
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.5px',
                                                }}
                                            >
                                                {getLevelLabel(rule.level)}
                                            </span>
                                        </div>
                                        <p
                                            style={{
                                                margin: 0,
                                                fontSize: '13px',
                                                lineHeight: '1.5',
                                                color: 'var(--text-secondary, #888)',
                                            }}
                                        >
                                            {ruleDesc}
                                        </p>
                                    </div>
                                </div>

                                {/* Free Archetype Sub-Option: Ignore Dedication Restriction */}
                                {showFreeArchetypeSubOption && (
                                    <div
                                        {...selectionRow(subOptionActive)}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleRule('freeArchetypeIgnoreDedicationRestriction');
                                        }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '16px',
                                            padding: '12px 16px',
                                            marginLeft: '64px', // Indent under parent
                                            marginBottom: '12px',
                                            background: subOptionActive
                                                ? 'rgba(139, 0, 0, 0.1)'
                                                : 'var(--bg-tertiary, #1f1f1f)',
                                            border: `1px solid ${subOptionActive
                                                ? 'var(--color-primary, #8B0000)'
                                                : 'var(--border-secondary, #444)'}`,
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                        }}
                                        onMouseEnter={(e) => {
                                            if (!subOptionActive) {
                                                e.currentTarget.style.transform = 'translateY(-1px)';
                                                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'none';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        {/* Smaller Toggle Switch */}
                                        <div
                                            style={{
                                                position: 'relative',
                                                width: '38px',
                                                height: '20px',
                                                flexShrink: 0,
                                                marginTop: '1px',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    left: 0,
                                                    right: 0,
                                                    bottom: 0,
                                                    background: subOptionActive
                                                        ? 'var(--color-primary, #8B0000)'
                                                        : '#444',
                                                    borderRadius: '10px',
                                                    transition: 'background 0.3s',
                                                }}
                                            />
                                            <div
                                                style={{
                                                    position: 'absolute',
                                                    top: '2px',
                                                    left: subOptionActive ? '18px' : '2px',
                                                    width: '16px',
                                                    height: '16px',
                                                    background: 'white',
                                                    borderRadius: '50%',
                                                    transition: 'left 0.3s',
                                                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
                                                }}
                                            />
                                        </div>

                                        {/* Sub-option Content */}
                                        <div style={{ flex: 1 }}>
                                            <h5
                                                style={{
                                                    margin: '0 0 2px 0',
                                                    fontSize: '13px',
                                                    fontWeight: 500,
                                                    color: subOptionActive
                                                        ? '#60a5fa'
                                                        : 'var(--text-primary, #fff)',
                                                }}
                                            >
                                                {language === 'it'
                                                    ? 'Ignora la restrizione sulle Dedizioni'
                                                    : 'Ignore Dedication Restriction'}
                                            </h5>
                                            <p
                                                style={{
                                                    margin: 0,
                                                    fontSize: '12px',
                                                    lineHeight: '1.4',
                                                    color: 'var(--text-secondary, #888)',
                                                }}
                                            >
                                                {language === 'it'
                                                    ? 'Permette di prendere più dedizioni di archetipo senza dover prendere prima 2 talenti da ogni archetipo.'
                                                    : 'Allows taking multiple archetype dedications without needing 2 feats from each archetype first.'}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <CriticalDeckOption
                        enabled={!!character.variantRules?.criticalDeck}
                        deadly={!!character.variantRules?.criticalDeckDeadly}
                        deck={character.criticalDeck}
                        onToggle={() => handleToggleRule('criticalDeck')}
                        onToggleDeadly={() => handleToggleRule('criticalDeckDeadly')}
                        onShuffle={() => onCharacterUpdate({ ...character, criticalDeck: shuffleDeck(character.criticalDeck), updatedAt: new Date().toISOString() })}
                        t={t}
                    />
                </div>

                {/* Footer */}
                <div
                    style={{
                        padding: '16px 24px',
                        borderTop: `1px solid ${'var(--border-primary, #333)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '12px',
                        color: 'var(--text-secondary, #888)',
                    }}
                >
                    <span>
                        <Icon name="warning" />{' '}
                        {language === 'it'
                            ? 'Le regole varianti cambiano la progressione del personaggio'
                            : 'Variant rules alter character progression'}
                    </span>
                    <button
                        className="variant-rules-close"
                        onClick={onClose}
                        style={{
                            padding: '10px 24px',
                            background: 'var(--desktop-accent-blue-strong)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 0, 0, 0.3)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = 'none';
                        }}
                    >
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VariantRulesPanel;
