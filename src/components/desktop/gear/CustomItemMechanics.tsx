import React from 'react';
import type { Character, CustomItemModifier, EquippedItem } from '../../../types';
import { getSpells } from '../../../data';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { customTraitLabel } from '../../../utils/customTerms';
import { formatDistance } from '../../../utils/formatDistance';
import { itemKey, matchesItemKey } from '../../../utils/equipmentInstance';
import {
    activationUsesLeft, activationUsesSpent, resetCustomActivation, spendCustomActivation, customBonusSelectorLabel,
    customItemSpellIsActive, customItemSpellMaxUses, customItemSpellUsesLeft, customSpellGrantKey, resetCustomItemSpell, spendCustomItemSpell,
} from '../../../utils/customItems';
import { ActionIcon } from '../../../utils/actionIcons';

interface CustomItemMechanicsProps {
    character: Character;
    entry: EquippedItem;
    onCharacterUpdate: (character: Character) => void;
}

// Structured activations (with use counter) and modifiers of a homebrew item
export const CustomItemMechanics: React.FC<CustomItemMechanicsProps> = ({ character, entry, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const equipment = character.equipment || [];

    // Uses of a custom item's activations are plain state: no recalculation needed
    const updateCustomEntry = (key: string, change: (item: EquippedItem) => EquippedItem) => {
        onCharacterUpdate({ ...character, equipment: equipment.map(e => (matchesItemKey(e, key) ? change(e) : e)) });
    };

    const customModifierLabel = (m: CustomItemModifier): string => {
        const signed = (n = 0) => (n > 0 ? `+${n}` : String(n));
        switch (m.kind) {
            case 'bonus': {
                const label = customBonusSelectorLabel(m.selector ?? '', language, t);
                return `${signed(m.value)} ${t(`customItem.bonusType.${m.bonusType ?? 'untyped'}`)} - ${label}`;
            }
            case 'resistance': return `${t('customItem.mod.resistance')} ${m.damageType} ${m.value}`;
            case 'weakness': return `${t('customItem.mod.weakness')} ${m.damageType} ${m.value}`;
            case 'sense': return `${t(`customItem.sense.${m.sense}`)}${m.range ? ` (${formatDistance(m.range, language)})` : ''}`;
            case 'speed': return `${t(`customItem.move.${m.move}`)} ${formatDistance(m.value as number, language)}`;
        }
    };

    const custom = entry.custom;
    if (!custom) return null;
    const key = itemKey(entry);
    const active = !!(entry.worn || entry.invested) && (!custom.investable || !!entry.invested);
    return (
        <>
            {custom.investable && (
                <div className="item-usage">{entry.invested ? t('gear.invested') : t('customItem.requiresInvestment')}</div>
            )}
            {!!custom.modifiers?.length && (
                <div className="custom-item-mods">
                    <strong>{t('customItem.modifiers')}</strong>
                    <ul>{custom.modifiers.map(m => <li key={m.id}>{customModifierLabel(m)}</li>)}</ul>
                    {!active && <span className="custom-item-hint">{t('customItem.modifiersInactive')}</span>}
                </div>
            )}
            {!!custom.grantedSpells?.length && (
                <div className="custom-item-activations">
                    <strong>{t('customItem.grantedSpells')}</strong>
                    {custom.grantedSpells.map(grant => {
                        const spell = getSpells().find(sp => sp.id === grant.spellId);
                        if (!spell) return null;
                        const spellKey = customSpellGrantKey(grant);
                        const left = customItemSpellUsesLeft(entry, grant);
                        const max = customItemSpellMaxUses(grant);
                        const enabled = customItemSpellIsActive(entry, grant);
                        const constant = grant.frequency === 'constant';
                        return (
                            <div className="custom-item-activation" key={spellKey}>
                                <div className="custom-item-activation-head">
                                    <strong>{ln(spell)} ({t('spell.rank')} {grant.rank ?? spell.rank})</strong>
                                    <span className="custom-item-activation-use">
                                        <span>{constant ? t('customItem.spellFrequency.constant') : max >= 999 ? '∞' : `${left}/${max}`}</span>
                                        {!constant && <button className="btn-primary" disabled={!enabled || left === 0}
                                            onClick={() => onCharacterUpdate(spendCustomItemSpell(character, JSON.stringify([key, spellKey])))}>
                                            {t('actions.cast')}
                                        </button>}
                                        {max < 999 && left < max && <button className="btn-secondary"
                                            onClick={() => onCharacterUpdate(resetCustomItemSpell(character, entry, grant))}>
                                            {t(grant.frequency === 'once-per-hour' ? 'spells.shape.restore' : 'customItem.resetUses')}
                                        </button>}
                                    </span>
                                </div>
                                <span>{t(`customItem.spellFrequency.${grant.frequency}`)} · {t(`traditions.${grant.tradition ?? spell.traditions[0] ?? 'arcane'}`)}</span>
                                {!enabled && <span className="custom-item-hint">{t('customItem.spellInactive')}</span>}
                            </div>
                        );
                    })}
                </div>
            )}
            {!!custom.activations?.length && (
                <div className="custom-item-activations">
                    <strong>{t('customItem.activations')}</strong>
                    {custom.activations.map(a => {
                        const left = activationUsesLeft(entry, a);
                        const spent = activationUsesSpent(entry, a.id);
                        return (
                            <div key={a.id} className="custom-item-activation">
                                <div className="custom-item-activation-head">
                                    <span className="custom-item-activation-name">
                                        {a.name}{' '}
                                        {a.actions === 'minutes'
                                            ? <span>({t('customItem.act.minutes')})</span>
                                            : a.actions !== 'none' && <ActionIcon cost={a.actions} />}
                                    </span>
                                    <span className="custom-item-activation-use">
                                        {a.frequency && (
                                            <span className="custom-item-uses">{left}/{a.frequency.max} · {t(`customItem.per.${a.frequency.per}`)}</span>
                                        )}
                                        <button
                                            className="btn-primary"
                                            disabled={left === 0}
                                            onClick={() => updateCustomEntry(key, e => spendCustomActivation(e, a.id))}
                                        >{t('customItem.use')}</button>
                                        {a.frequency && spent > 0 && (
                                            <button className="btn-secondary" onClick={() => updateCustomEntry(key, e => resetCustomActivation(e, a.id))}>
                                                {t(a.frequency.per === 'hour' ? 'spells.shape.restore' : 'customItem.resetUses')}
                                            </button>
                                        )}
                                    </span>
                                </div>
                                {a.traits.length > 0 && (
                                    <div className="item-traits">{a.traits.map(trait => <span key={trait} className="trait-badge">{customTraitLabel(trait, language, t)}</span>)}</div>
                                )}
                                {a.trigger && <div><strong>{t('customItem.trigger')}</strong> {a.trigger}</div>}
                                {a.requirements && <div><strong>{t('customItem.requirements')}</strong> {a.requirements}</div>}
                                {a.frequency && <div><strong>{t('customItem.frequency')}</strong> {a.frequency.max} / {t(`customItem.per.${a.frequency.per}`)}</div>}
                                {a.description && <p className="item-description">{a.description}</p>}
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
};
