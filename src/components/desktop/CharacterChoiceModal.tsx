/**
 * Generic "pick one value per slot" modal used for the character choices that have no class modal of their own:
 * Fighter weapon group, Monk Path to Perfection, Psychic subconscious mind, free languages, background / heritage
 * skill, heritage / background ChoiceSets and Automatic Bonus Progression skill potency. Stores the result in the existing Character fields and
 * recalculates; nothing is ever cleared when the level goes down (builder-mode invariant).
 */
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useCallback, useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { skills as allSkills } from '../../data';
import { visibleOriginChoices } from '../../utils/originGrants';
import { originOptionLabel, originOptionList } from '../../utils/originOptionLabel';
import { foundryChoiceLabel } from '../../utils/featChoiceLabels';
import { Character } from '../../types/character';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { languageLabel } from '../../data/languages';
import { LanguageSlotModal } from './LanguagePickerModal';
import { abilityShortLabel } from '../../utils/customPackLabels';
import {
    ABP_SKILL_SLOTS, AbpSlotKind, LANGUAGE_NAMES_IT, PSYCHIC_SUBCONSCIOUS_MINDS,
    computeAbpSkillPotency, effectiveLegendGroup, weaponGroupLabel, getPsychicSubconsciousMind,
} from '../../utils/characterChoices';
import {
    applyCharacterChoice, canConfirmChoice, getChoiceSlots, getVisibleChoiceFlags, narrowChoiceOptions, originChoicesOf,
    type CharacterChoiceKind,
} from '../../utils/choiceActions';

export type { CharacterChoiceKind };

interface Option { value: string; label: string }

interface Slot { key: string; label: string; options: Option[]; value: string }

interface CharacterChoiceModalProps {
    kind: CharacterChoiceKind;
    /** Level the choice belongs to (monk path 7/11/15, ABP 3..20) */
    level?: number;
    slotIndex?: number;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onClose: () => void;
}

/** Human-readable summary of the current value of a choice (used by sidebar cards and class modals). */
export function useChoiceSummary() {
    const { language, t } = useLanguage();
    const getName = useLocalizedName();
    // Stable identity: DesktopCharacterLayout memoizes the (expensive) level plan on this function
    return useCallback((kind: CharacterChoiceKind, character: Character, level?: number): string => {
        switch (kind) {
            case 'fighterWeaponGroup':
                return character.fighterWeaponGroup ? weaponGroupLabel(character.fighterWeaponGroup, language) : '';
            case 'fighterWeaponLegend': {
                const g = effectiveLegendGroup(character);
                return g ? weaponGroupLabel(g, language) : '';
            }
            case 'fighterWarriorOfLegend':
                return character.fighterWarriorOfLegend ? t(`choice.fighterWarriorOfLegend.${character.fighterWarriorOfLegend}`) : t('choice.fighterWarriorOfLegend.none');
            case 'monkPath': {
                const idx = level === 7 ? 0 : level === 11 ? 1 : 2;
                const s = character.monkPathToPerfection?.[idx];
                return s ? t(`choice.${s}`) : '';
            }
            case 'psychicSubconscious': {
                const m = getPsychicSubconsciousMind(character);
                return m ? (language === 'it' ? m.nameIt : m.name) : '';
            }
            case 'languages': {
                const { unassignedSlots: left, chosenLanguages: chosen } = getLanguageChoices(character);
                return left > 0 ? `${left} ${t('choice.toChoose')}` : chosen.map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l).join(', ');
            }
            case 'backgroundSkill': {
                const id = character.backgroundSkillChoice;
                const sk = id ? allSkills.find(s => s.id === id) : undefined;
                return sk ? getName(sk) : '';
            }
            case 'heritageChoices':
            case 'backgroundChoices': {
                const { choices, stored } = originChoicesOf(kind, character);
                return visibleOriginChoices(choices, stored)
                    .flatMap(c => c.options.filter(o => o.value === stored[c.flag]).slice(0, 1)
                        .map(o => originOptionLabel(o, language === 'it' ? 'it' : 'en', t, getName, c.prompt)))
                    .join(', ');
            }
            case 'abpSkill': {
                const picks = (character.abpSkillChoices?.[level ?? 0] || []).filter(Boolean);
                return picks.map(p => { const sk = allSkills.find(s => s.id === p); return sk ? getName(sk) : p; }).join(', ');
            }
        }
    }, [language, t, getName]);
}

const ABP_KIND_KEY: Record<AbpSlotKind, string> = {
    new: 'choice.abpNew', to2: 'choice.abpTo2', to3: 'choice.abpTo3', to2from1: 'choice.abpTo2from1',
};

const GenericChoiceModal: React.FC<CharacterChoiceModalProps> = ({ kind, level, slotIndex, character, onCharacterUpdate, onClose }) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const languageChoices = useMemo(() => kind === 'languages' ? getLanguageChoices(character) : undefined, [kind, character]);

    const skillOptions = (ids: string[]): Option[] =>
        ids.map(id => {
            const sk = allSkills.find(s => s.id === id);
            return { value: id, label: sk ? getName(sk) : id };
        });

    // Initial slot values + metadata (computed once per open): keys, values and offered values come from choiceActions,
    // the window adds title and labels
    const initial = useMemo(() => {
        const slots = getChoiceSlots(character, kind, level);
        const lang = language === 'it' ? 'it' : 'en';
        const labelled = (label: (i: number) => string, option: (value: string) => string): Slot[] =>
            slots.map((s, i) => ({ key: s.key, value: s.value, label: label(i), options: s.options.map(value => ({ value, label: option(value) })) }));
        const single = (title: string, desc: string, option: (value: string) => string) => ({ title, desc, slots: labelled(() => title, option) });
        const skillName = (id: string) => skillOptions([id])[0].label;

        switch (kind) {
            case 'fighterWeaponGroup':
                return single(t('choice.fighterWeaponGroup'), t('choice.fighterWeaponGroup.desc'), g => weaponGroupLabel(g, language));
            case 'fighterWarriorOfLegend':
                return single(t('choice.fighterWarriorOfLegend'), t('choice.fighterWarriorOfLegend.desc'), v => t(`choice.fighterWarriorOfLegend.${v}`));
            case 'fighterWeaponLegend':
                return single(t('choice.fighterWeaponLegend'), t('choice.fighterWeaponLegend.desc'), g => weaponGroupLabel(g, language));
            case 'monkPath': {
                const lv = level === 11 || level === 15 ? level : 7;
                return {
                    title: `${t('choice.monkPath')} (${t('character.level')} ${lv})`, desc: t('choice.monkPath.desc'),
                    slots: labelled(() => t('choice.monkPath.save'), s => t(`choice.${s}`)),
                };
            }
            case 'psychicSubconscious':
                return single(t('choice.psychicSubconscious'), t('choice.psychicSubconscious.desc'), id => {
                    const m = PSYCHIC_SUBCONSCIOUS_MINDS.find(mind => mind.id === id)!;
                    return `${language === 'it' ? m.nameIt : m.name} (${t('choice.keyAttribute')}: ${abilityShortLabel(t, m.keyAbility)})`;
                });
            case 'languages':
                return {
                    title: t('choice.languages'), desc: t('choice.languages.desc'),
                    slots: labelled(i => `${t('choice.languageSlot')} ${i + 1}`, l => languageLabel(l, language, true)),
                };
            case 'backgroundSkill':
                return single(t('choice.backgroundSkill'), t('choice.backgroundSkill.desc'), skillName);
            case 'heritageChoices':
            case 'backgroundChoices': {
                const isHeritage = kind === 'heritageChoices';
                const title = t(isHeritage ? 'choice.heritageChoices' : 'choice.backgroundChoices');
                const { choices } = originChoicesOf(kind, character);
                return {
                    title, desc: t(isHeritage ? 'choice.heritageChoices.desc' : 'choice.backgroundChoices.desc'),
                    // Same values as the slot, listed as the window shows them
                    slots: choices.map((c, i): Slot => ({
                        key: slots[i].key, value: slots[i].value,
                        label: c.prompt ? foundryChoiceLabel(c.prompt, lang, t, getName) : title,
                        options: originOptionList(c, lang, t, getName),
                    })),
                };
            }
            case 'abpSkill': {
                const lv = level ?? 3;
                const kinds = ABP_SKILL_SLOTS[lv] || [];
                return {
                    title: `${t('choice.abpSkill')} (${t('character.level')} ${lv})`, desc: t('choice.abpSkill.desc'),
                    slots: labelled(i => t(ABP_KIND_KEY[kinds[i]]), skillName),
                };
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, level, language]);

    const [values, setValues] = useState<string[]>(() => initial.slots.map(s => s.value));

    // Heritage / background ChoiceSets: some are shown only after an earlier pick (Magical Experiment)
    const visibleOriginFlags = useMemo(
        () => getVisibleChoiceFlags(character, kind, initial.slots.map(s => s.key), values),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [kind, values, initial]);

    // Per-slot options (languages exclude picks in other slots; ABP slots depend on earlier slots)
    const slotsWithOptions: Slot[] = initial.slots.map((slot, i) => {
        if (kind !== 'languages' && kind !== 'abpSkill') return slot;
        const offered = narrowChoiceOptions(character, kind, level, values, i, slot.options.map(o => o.value));
        return { ...slot, options: kind === 'abpSkill' ? skillOptions(offered) : slot.options.filter(o => offered.includes(o.value)) };
    });

    const abpPreview = kind === 'abpSkill' && (level === 13 || level === 15);
    const canConfirm = canConfirmChoice(kind, values, slotIndex);

    const handleConfirm = () => {
        onCharacterUpdate(applyCharacterChoice(character, kind, level, values));
        onClose();
    };

    // Preview of ABP result after the picks (helps the player see the effect)
    const abpSummary = kind === 'abpSkill'
        ? Object.entries(computeAbpSkillPotency(level ?? 3, { ...(character.abpSkillChoices || {}), [level ?? 3]: values }))
            .map(([id, b]) => `${skillOptions([id])[0].label} +${b}`).join(', ')
        : '';

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="selection-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{initial.title}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>
                <div className="modal-content">
                    {initial.desc && <p style={{ marginTop: 0, color: 'var(--desktop-text-secondary)' }}>{initial.desc}</p>}
                    {!!languageChoices?.fixedLanguages.length && <p><strong>{t('choice.languagesAutomatic')}:</strong> {languageChoices.fixedLanguages.map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l).join(', ')}</p>}
                    {abpPreview && <p style={{ fontStyle: 'italic' }}>{t('choice.abpAuto')}</p>}
                    {slotsWithOptions.length === 0 && <p>{t('choice.notChosen')}</p>}
                    {slotsWithOptions.map((slot, i) => (slotIndex !== undefined && i !== slotIndex || visibleOriginFlags && !visibleOriginFlags.has(slot.key)) ? null : (
                        <div key={slot.key} className="feat-choice" style={{ marginBottom: 12 }}>
                            <label className="choice-label" style={{ display: 'block', marginBottom: 4 }}>{slot.label}</label>
                            <select
                                className="choice-select"
                                style={{ width: '100%' }}
                                value={values[i] || ''}
                                onChange={e => setValues(prev => {
                                    const next = [...prev];
                                    next[i] = e.target.value;
                                    // ABP: the options of later slots depend on this one (narrowChoiceOptions); a later pick that
                                    // became invalid is not removed: it stays listed, selected, until it is changed
                                    return next;
                                })}
                            >
                                <option value="">{t('choice.select')}</option>
                                {slot.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                    ))}
                    {abpSummary && <p><strong>{abpSummary}</strong></p>}
                </div>
                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>{t('actions.cancel') || 'Cancel'}</button>
                    <button className="modal-btn modal-btn-primary" onClick={handleConfirm} disabled={!canConfirm}>{t('choice.confirm')}</button>
                </div>
            </div>
        </div>
    );
};

/** A single free language slot opens the searchable picker; every other choice uses the generic slot modal above. */
export const CharacterChoiceModal: React.FC<CharacterChoiceModalProps> = props =>
    props.kind === 'languages' && props.slotIndex !== undefined
        ? <LanguageSlotModal slotIndex={props.slotIndex} character={props.character} onCharacterUpdate={props.onCharacterUpdate} onClose={props.onClose} />
        : <GenericChoiceModal {...props} />;

export default CharacterChoiceModal;

/** One-line "label: current value [Change]" row that opens the choice modal (used inside class modals). */
export const ChoiceRow: React.FC<{
    kind: CharacterChoiceKind;
    level?: number;
    label: string;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}> = ({ kind, level, label, character }) => {
    const { t } = useLanguage();
    const summary = useChoiceSummary()(kind, character, level);
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0', flexWrap: 'wrap' }}>
            <strong>{label}:</strong>
            <span>{summary || t('choice.notChosen')}</span>
            <span>{t('builder.choicesInPlan')}</span>
        </div>
    );
};
