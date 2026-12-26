import React from 'react';
import type { Character, EquippedItem } from '../../../types';
import { useLanguage } from '../../../hooks/useLanguage';
import { customTraitLabel } from '../../../utils/customTerms';
import { itemKey, matchesItemKey } from '../../../utils/equipmentInstance';
import {
    customMaterialName, getCustomMaterialEntryBlock, getCustomMaterialOfEntry, getCustomMaterialsInUse, materialActivationUsesLeft, materialActivationUsesSpent,
    resetCustomMaterialActivation, spendCustomMaterialActivation,
} from '../../../utils/customMaterials';
import type { CustomMaterialKind, CustomMaterialKindBlock } from '../../../types/customMaterials';
import { ActionIcon } from '../../../utils/actionIcons';

interface CustomMaterialBlockProps {
    character: Character;
    entry: EquippedItem | undefined;
    kind: CustomMaterialKind;
    onCharacterUpdate: (character: Character) => void;
}

// Homebrew material of a weapon / armor / shield: text of its grade block and its activations (use counter in customState)
export const CustomMaterialBlock: React.FC<CustomMaterialBlockProps> = ({ character, entry, kind, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const equipment = character.equipment || [];
    const updateCustomEntry = (key: string, change: (item: EquippedItem) => EquippedItem) => {
        onCharacterUpdate({ ...character, equipment: equipment.map(e => (matchesItemKey(e, key) ? change(e) : e)) });
    };

    const info = getCustomMaterialEntryBlock(entry, kind);
    // The material's name and grade show even when its grade has no text / effects / activations for this kind of item
    const base = info ?? getCustomMaterialOfEntry(entry);
    if (!entry || !base) return null;
    const { def, grade } = base;
    const block: CustomMaterialKindBlock = info?.block ?? { effects: [], activations: [] };
    const key = itemKey(entry);
    const inUse = getCustomMaterialsInUse(character).some(u => itemKey(u.item) === key);
    const text = (language === 'it' ? block.textIt : undefined) || block.text;
    return (
        <div className="custom-item-activations custom-material-block">
            <strong>{t('customMaterialUi.sheetTitle')}: {customMaterialName(def, language)} ({t(`customMaterialUi.grade.${grade}`)})</strong>
            {def.traits.length > 0 && (
                <div className="item-traits">{def.traits.map(trait => <span key={trait} className="trait-badge">{customTraitLabel(trait, language, t)}</span>)}</div>
            )}
            {text && <p className="item-description">{text}</p>}
            {!inUse && (block.effects.length > 0 || block.activations.length > 0) && <span className="custom-item-hint">{t('customMaterialUi.sheetNotInUse')}</span>}
            {block.activations.map(a => {
                const left = materialActivationUsesLeft(entry, a);
                const spent = materialActivationUsesSpent(entry, a.id);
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
                                {a.frequency && <span className="custom-item-uses">{left}/{a.frequency.max} · {t(`customItem.per.${a.frequency.per}`)}</span>}
                                {a.frequency && (
                                    <button className="btn-primary" disabled={left === 0} onClick={() => updateCustomEntry(key, e => spendCustomMaterialActivation(e, a.id))}>
                                        {t('customItem.use')}
                                    </button>
                                )}
                                {a.frequency && spent > 0 && (
                                    <button className="btn-secondary" onClick={() => updateCustomEntry(key, e => resetCustomMaterialActivation(e, a.id))}>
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
    );
};
