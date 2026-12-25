/**
 * Investment toggle shared by the gear list, the weapon cards and the armor slot (class `invest-toggle-btn`,
 * styles in desktop.css). The pure part (`toggleItemInvestment`) enforces the investiture limit and recalculates
 * the sheet, so apex items (equipmentRules.applyApexItem), spell-granting items and item rules follow.
 */

import React from 'react';
import type { AbilityName, Character, EquippedItem } from '../../types';
import { itemKey } from '../../utils/equipmentInstance';
import { useLanguage } from '../../hooks/useLanguage';
import { getHeroicApexDefault, setApexChoice, toggleItemInvestment } from './InvestToggleLogic';

const APEX_ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

interface InvestToggleProps {
    item: EquippedItem;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const InvestToggle: React.FC<InvestToggleProps> = ({ item, character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const heroicDefault = getHeroicApexDefault(item);
    return (
        <>
        {heroicDefault && (
            // «Heroic» artifacts: the apex attribute is chosen once, default = the item's own (system.apex.attribute)
            <span className="choice-selector">
                <select
                    value={item.apexChoice ?? heroicDefault}
                    aria-label={t('gear.apexAttribute') || 'Apex attribute'}
                    title={t('gear.apexAttribute') || 'Apex attribute'}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onCharacterUpdate(setApexChoice(character, itemKey(item), e.target.value as AbilityName))}
                >
                    {APEX_ABILITIES.map(a => <option key={a} value={a}>{t(`ability.short.${a}`)}</option>)}
                </select>
            </span>
        )}
        <button
            type="button"
            className={`invest-toggle-btn ${item.invested ? 'invested' : ''}`}
            aria-pressed={!!item.invested}
            onClick={(e) => {
                e.stopPropagation();
                const result = toggleItemInvestment(character, itemKey(item));
                if (result.status === 'limit') {
                    alert((t('gear.investedLimitReachedN') || 'Invested limit ({n}) reached. Uninvest an item first.').replace('{n}', String(result.limit)));
                } else if (result.status === 'toggled') {
                    onCharacterUpdate(result.character);
                }
            }}
            title={item.invested ? (t('gear.uninvest') || 'Uninvest') : (t('gear.invest') || 'Invest')}
        >
            {item.invested ? (t('gear.invested') || 'Invested') : (t('gear.investable') || 'Investable')}
        </button>
        </>
    );
};
