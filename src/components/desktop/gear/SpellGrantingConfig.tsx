import React from 'react';
import { Icon } from '../../common/Icon';
import type { Character } from '../../../types';
import { getSpellGrantingItem } from '../../../data';
import { pickLocalized } from '../../../data/spellGrantingItems';
import { useLanguage } from '../../../hooks/useLanguage';
import { nextInvestedAt } from '../../../utils/equipmentRules';
import { matchesItemKey } from '../../../utils/equipmentInstance';
import { affixRuleOf } from '../../../utils/spellheartAffix';
import { SpellheartAffixSelect } from './SpellheartAffixSelect';

interface SpellGrantingConfigProps {
    character: Character;
    itemId: string;
    instanceKey: string;
    onCharacterUpdate: (character: Character) => void;
}

// Spell-granting item configuration (choice, daily uses, investment notice); spellhearts and talismans: what they are affixed to
export const SpellGrantingConfig: React.FC<SpellGrantingConfigProps> = ({ character, itemId, instanceKey, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const equipment = character.equipment || [];
    const spellGrantingItem = getSpellGrantingItem(itemId);
    const rule = affixRuleOf(itemId);
    const talisman = rule === 'talisman';
    const equipmentItem = equipment.find(e => matchesItemKey(e, instanceKey));
    // A loose runestone casts nothing: its spells are on the weapon or armor it is etched on
    if (spellGrantingItem?.rune) return null;
    const affixSelect = rule && equipmentItem && <SpellheartAffixSelect character={character} spellheart={equipmentItem} onCharacterUpdate={onCharacterUpdate} />;
    if (!spellGrantingItem) {
        return talisman && affixSelect ? <div className="spell-granting-config"><h4>{t('talisman.title')}</h4>{affixSelect}</div> : null;
    }

    // An item with one fixed spell (Ring of Minor Arcana, ...) has its only choice selected, and nothing to choose
    const single = spellGrantingItem.choices.length === 1;
    const selectedChoice = equipmentItem?.spellGrant?.selectedChoice
        || (single ? spellGrantingItem.choices[0].value : undefined);
    const dailyUses = equipmentItem?.spellGrant?.dailyUses;

    const selectedChoiceData = spellGrantingItem.choices.find(c => c.value === selectedChoice);

    return (
        <div className="spell-granting-config">
            <h4>{talisman ? t('talisman.title') : t('gear.spellOptions') || 'Spell Options'}</h4>

            {/* Spellhearts and talismans: one fixed list of spells, active only while affixed */}
            {affixSelect}

            {/* Choice selector */}
            {!rule && !single && <div className="choice-selector">
                <label>{pickLocalized(language, spellGrantingItem.choiceLabel, spellGrantingItem.choiceLabelIt)}:</label>
                <select
                    value={selectedChoice || ''}
                    onChange={(e) => {
                        const newChoice = e.target.value;
                        const newEquipment = equipment.map(item => {
                            if (matchesItemKey(item, instanceKey)) {
                                return {
                                    ...item,
                                    spellGrant: {
                                        ...item.spellGrant,
                                        selectedChoice: newChoice,
                                    },
                                };
                            }
                            return item;
                        });
                        onCharacterUpdate({
                            ...character,
                            equipment: newEquipment,
                        });
                    }}
                >
                    <option value="">{t('ui.selectPlaceholder')}</option>
                    {spellGrantingItem.choices.map(choice => (
                        <option key={choice.value} value={choice.value}>
                            {pickLocalized(language, choice.label, choice.labelIt)}
                        </option>
                    ))}
                </select>
            </div>}

            {/* Selected spell info */}
            {selectedChoiceData && (
                <div className="selected-spell-info">
                    <h5>{pickLocalized(language, selectedChoiceData.label, selectedChoiceData.labelIt)}</h5>
                    <p className="spell-description">
                        {pickLocalized(language, selectedChoiceData.description, selectedChoiceData.descriptionIt)}
                    </p>
                    {spellGrantingItem.frequency === 'daily' && dailyUses && (
                        <div className="daily-uses">
                            <span>{t('gear.usesRemaining') || 'Uses'}: {dailyUses.current}/{dailyUses.max}</span>
                            <button
                                onClick={() => {
                                    const newEquipment = equipment.map(item => {
                                        if (matchesItemKey(item, instanceKey)) {
                                            return {
                                                ...item,
                                                spellGrant: {
                                                    ...item.spellGrant,
                                                    dailyUses: {
                                                        ...dailyUses,
                                                        current: Math.max(0, (dailyUses.current || 1) - 1),
                                                    },
                                                },
                                            };
                                        }
                                        return item;
                                    });
                                    onCharacterUpdate({
                                        ...character,
                                        equipment: newEquipment,
                                    });
                                }}
                                disabled={(dailyUses.current || 0) <= 0}
                                title={t('actions.use') || 'Use'}
                            >
                                {t('actions.use') || 'Use'}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Investment required notice */}
            {spellGrantingItem.requiresInvestment && !equipmentItem?.invested && (
                <div className="investment-notice">
                    <p><Icon name="warning" /> {t('gear.requiresInvestment') || 'This item must be invested to grant spells.'}</p>
                    <button
                        onClick={() => {
                            const newEquipment = equipment.map(item => {
                                if (matchesItemKey(item, instanceKey)) {
                                    return { ...item, invested: true, investedAt: nextInvestedAt(equipment) };
                                }
                                return item;
                            });
                            onCharacterUpdate({
                                ...character,
                                equipment: newEquipment,
                            });
                        }}
                    >
                        {t('actions.invest') || 'Invest'}
                    </button>
                </div>
            )}
        </div>
    );
};
