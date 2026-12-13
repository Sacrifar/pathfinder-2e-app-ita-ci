import React from 'react';
import type { Character } from '../../../types';
import { useLanguage } from '../../../hooks/useLanguage';
import { getItemDefaultPicks, getItemRuleChoices } from '../../../utils/itemRuleChoices';
import { localizeChoiceValue } from '../../../utils/choiceLabel';
import { matchesItemKey } from '../../../utils/equipmentInstance';
import { getGear, getShields } from '../../../data/pf2e-loader';
import { isItemActive } from '../../../utils/ruleValues';
import { DESIGNATED_SHIELD_KEY, isShieldAdjustment } from '../../../utils/strikePropertyRules';

interface ItemRuleChoicesProps {
    character: Character;
    rules: unknown;
    instanceKey: string;
    onCharacterUpdate: (character: Character) => void;
}

// Choices an item's rules ask for (Druid's Crown type, Essence Charm skill, Broadleaf Shield resistance)
export const ItemRuleChoices: React.FC<ItemRuleChoicesProps> = ({ character, rules, instanceKey, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const equipment = character.equipment || [];
    const choices = getItemRuleChoices(rules);
    const defaults = getItemDefaultPicks(rules);
    // Shield Augmentation: the shield that bears the adjustment is designated here (the traits apply to its Shield Bash only)
    const bearsShield = isShieldAdjustment(rules);
    if (choices.length === 0 && !bearsShield) return null;
    const entry = equipment.find(e => matchesItemKey(e, instanceKey));
    if (!entry) return null;
    const shields = bearsShield ? equipment.filter(e => !!e.instanceId && getShields().some(s => s.id === e.id)) : [];
    const designated = entry.ruleChoices?.[DESIGNATED_SHIELD_KEY] ?? '';
    const shieldName = (e: typeof equipment[number]) => { const s = getShields().find(x => x.id === e.id); return language === 'it' && s?.nameIt ? s.nameIt : (s?.name ?? e.name); };
    const optionLabel = (value: string) => localizeChoiceValue(value, language, t);
    const flagLabel = (flag: string) => {
        const key = `gear.itemChoice.${flag}`;
        const tr = t(key);
        return tr !== key ? tr : t('gear.itemChoice.default');
    };
    return (
        <div className="spell-granting-config">
            <h4>{t('gear.itemChoices')}</h4>
            {bearsShield && (
                <div className="choice-selector">
                    <label>{t('gear.itemChoice.designatedShield')}:</label>
                    <select
                        value={designated}
                        onChange={(e) => {
                            const value = e.target.value;
                            onCharacterUpdate({
                                ...character,
                                equipment: equipment.map(item => {
                                    if (!matchesItemKey(item, instanceKey)) return item;
                                    const next = { ...(item.ruleChoices || {}) };
                                    if (value) next[DESIGNATED_SHIELD_KEY] = value; else delete next[DESIGNATED_SHIELD_KEY];
                                    return { ...item, ruleChoices: next };
                                }),
                            });
                        }}
                    >
                        <option value="">{designated && !shields.some(s => s.instanceId === designated) ? t('designated.noneShield') : t('ui.selectPlaceholder')}</option>
                        {shields.map(s => <option key={s.instanceId} value={s.instanceId}>{shieldName(s)}</option>)}
                    </select>
                    {/* The item's rules only count while it is worn (isItemActive: no invested trait, so «worn» is enough): say so instead of doing nothing silently */}
                    {!isItemActive(entry, getGear().find(g => g.id === entry.id)?.traits) && <span className="custom-item-hint">{t('gear.itemChoice.augmentationNotWorn')}</span>}
                </div>
            )}
            {choices.map(choice => (
                <div className="choice-selector" key={choice.flag}>
                    <label>{flagLabel(choice.flag)}:</label>
                    <select
                        value={entry.ruleChoices?.[choice.flag] ?? defaults[choice.flag] ?? ''}
                        onChange={(e) => {
                            const value = e.target.value;
                            onCharacterUpdate({
                                ...character,
                                equipment: equipment.map(item => {
                                    if (!matchesItemKey(item, instanceKey)) return item;
                                    const next = { ...(item.ruleChoices || {}) };
                                    if (value) next[choice.flag] = value; else delete next[choice.flag];
                                    return { ...item, ruleChoices: next };
                                }),
                            });
                        }}
                    >
                        {/* An item with a starting pick always has one: no empty option */}
                        {!defaults[choice.flag] && <option value="">{t('ui.selectPlaceholder')}</option>}
                        {choice.options.map(option => (
                            <option key={option} value={option}>{optionLabel(option)}</option>
                        ))}
                    </select>
                </div>
            ))}
        </div>
    );
};
