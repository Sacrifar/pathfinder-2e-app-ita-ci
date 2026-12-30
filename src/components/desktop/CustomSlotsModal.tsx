import React, { useState } from 'react';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { getFeatById } from '../../data/pf2e-loader';
import type { Character } from '../../types/character';
import { CUSTOM_ABILITIES, nextCustomSlotId, type ExtraFeatSlot } from '../../utils/customSlots';
import { findFeatInExtraSlot, removeExtraFeatSlot } from '../../utils/customSlotRemoval';

interface CustomSlotsModalProps {
    character: Character;
    onClose: () => void;
    /** Receives only the changed extra* fields; the caller recalculates and saves */
    onChange: (patch: Partial<Pick<Character, 'extraAbilityIncreases' | 'extraFeatSlots' | 'extraSkillIncreases' | 'feats' | 'archetypeDedications' | 'previousAlchemicalCraftingFormulas'>>) => void;
}

type Tab = 'abilities' | 'feats' | 'skills';
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const VALUES = Array.from({ length: 11 }, (_, i) => i);
const SLOT_TYPES: ExtraFeatSlot['type'][] = ['general', 'class', 'ancestry', 'skill'];

/** Pathbuilder-style "Custom" menu: manual ability modifier increases, extra feat slots and extra skill increases. */
export const CustomSlotsModal: React.FC<CustomSlotsModalProps> = ({ character, onClose, onChange }) => {
    useBackToClose(true, onClose);
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const [tab, setTab] = useState<Tab>('abilities');
    const [slotType, setSlotType] = useState<ExtraFeatSlot['type']>('general');
    const [slotLevel, setSlotLevel] = useState(1);

    const setAbility = (level: number, ability: typeof CUSTOM_ABILITIES[number], value: number) => {
        const all = { ...(character.extraAbilityIncreases ?? {}) };
        all[level] = { ...(all[level] ?? {}), [ability]: value };
        onChange({ extraAbilityIncreases: all });
    };
    const setSkillCount = (level: number, value: number) => {
        onChange({ extraSkillIncreases: { ...(character.extraSkillIncreases ?? {}), [level]: value } });
    };
    const slots = character.extraFeatSlots ?? [];
    // Removing a slot removes the feat inside it too (explicit action only; never because of the level)
    const removeSlot = (index: number) => {
        const next = removeExtraFeatSlot(character, index);
        onChange({ extraFeatSlots: next.extraFeatSlots ?? [], feats: next.feats, archetypeDedications: next.archetypeDedications,
            previousAlchemicalCraftingFormulas: next.previousAlchemicalCraftingFormulas });
    };
    const slotLabel = (type: ExtraFeatSlot['type']) => t(`builder.${type}FeatCustom`);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 720 }}>
                <div className="modal-header">
                    <h2>{t('customSlots.title')}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>
                <div className="modal-content">
                    <div role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                        {(['abilities', 'feats', 'skills'] as Tab[]).map(id => (
                            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                                className={`modal-btn ${tab === id ? 'modal-btn-primary' : 'modal-btn-secondary'}`}>
                                {t(`customSlots.tab.${id}`)}
                            </button>
                        ))}
                    </div>
                    <p style={{ fontSize: 12, opacity: 0.8 }}>{t(`customSlots.help.${tab}`)}</p>

                    {tab === 'abilities' && (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ borderCollapse: 'collapse' }}>
                                <thead><tr><th>{t('builder.level')}</th>{CUSTOM_ABILITIES.map(a => <th key={a} style={{ padding: '2px 6px' }}>{t(`ability.${a}`)}</th>)}</tr></thead>
                                <tbody>
                                    {LEVELS.map(level => (
                                        <tr key={level}>
                                            <td style={{ textAlign: 'center' }}>{level}</td>
                                            {CUSTOM_ABILITIES.map(a => (
                                                <td key={a} style={{ padding: '2px 6px' }}>
                                                    <select aria-label={`${t(`ability.${a}`)} ${level}`}
                                                        value={character.extraAbilityIncreases?.[level]?.[a] ?? 0}
                                                        onChange={e => setAbility(level, a, Number(e.target.value))}>
                                                        {VALUES.map(v => <option key={v} value={v}>+{v}</option>)}
                                                    </select>
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'feats' && (
                        <div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                <select aria-label={t('customSlots.slotType')} value={slotType} onChange={e => setSlotType(e.target.value as ExtraFeatSlot['type'])}>
                                    {SLOT_TYPES.map(type => <option key={type} value={type}>{t(`builder.${type}Feat`)}</option>)}
                                </select>
                                <select aria-label={t('builder.level')} value={slotLevel} onChange={e => setSlotLevel(Number(e.target.value))}>
                                    {LEVELS.map(l => <option key={l} value={l}>{t('builder.level')} {l}</option>)}
                                </select>
                                <button className="modal-btn modal-btn-primary"
                                    onClick={() => onChange({ extraFeatSlots: [...slots, { type: slotType, level: slotLevel, slotId: nextCustomSlotId(slots) }] })}>
                                    {t('customSlots.add')}
                                </button>
                            </div>
                            <ul style={{ listStyle: 'none', padding: 0, marginTop: 12 }}>
                                {slots.length === 0 && <li style={{ opacity: 0.7 }}>{t('customSlots.noSlots')}</li>}
                                {slots.map((slot, i) => {
                                    const entry = character.feats[findFeatInExtraSlot(character, i)]; // feats-grezzo: anche un posto futuro si può rimuovere
                                    const feat = entry && getFeatById(entry.featId);
                                    const label = !entry ? t('builder.notSelected') : feat ? getName(feat)
                                        : `${t('customPackUi.missing')} · ${entry.featId}`;
                                    return <li key={slot.slotId ?? `legacy-${i}`} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '4px 0' }}>
                                        <span>{i + 1}. {t('builder.level')} {slot.level}: {slotLabel(slot.type)} — {label}</span>
                                        <button className="modal-btn modal-btn-secondary" onClick={() => removeSlot(i)}>
                                            {t('customSlots.remove')}
                                        </button>
                                    </li>;
                                })}
                            </ul>
                        </div>
                    )}

                    {tab === 'skills' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }}>
                            {LEVELS.map(level => (
                                <label key={level} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                    <span>{t('builder.level')} {level}</span>
                                    <select value={character.extraSkillIncreases?.[level] ?? 0} onChange={e => setSkillCount(level, Number(e.target.value))}>
                                        {VALUES.map(v => <option key={v} value={v}>{v}</option>)}
                                    </select>
                                </label>
                            ))}
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    <button className="modal-btn modal-btn-primary" onClick={onClose}>{t('ui.close')}</button>
                </div>
            </div>
        </div>
    );
};

export default CustomSlotsModal;
