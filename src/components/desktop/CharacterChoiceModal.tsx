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
import { skills as allSkills, backgrounds } from '../../data';
import { getWeapons } from '../../data/pf2e-loader';
import { getOriginChoices, visibleOriginChoices, type OriginChoice } from '../../utils/originGrants';
import { originOptionLabel } from '../../utils/originOptionLabel';
import { foundryChoiceLabel } from '../../utils/featChoiceLabels';
import { Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { withPsychicMindBoost } from '../../utils/psychicKeyBoost';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { DEFAULT_MONK_PATH_TO_PERFECTION } from '../../data/classProgressions';
import { languageLabel } from '../../data/languages';
import { LanguageSlotModal } from './LanguagePickerModal';
import { abilityShortLabel } from '../../utils/customPackLabels';
import {
    ABP_SKILL_SLOTS, AbpSlotKind, LANGUAGE_NAMES_IT, PSYCHIC_SUBCONSCIOUS_MINDS, SaveName,
    abpSkillSlotOptions, availableLanguages, computeAbpSkillPotency, effectiveLegendGroup, listWeaponGroups,
    monkPathOptions, setAbpSkillChoice, setMonkPathChoice, weaponGroupLabel, getPsychicSubconsciousMind,
} from '../../utils/characterChoices';

export type CharacterChoiceKind =
    | 'fighterWeaponGroup'
    | 'fighterWeaponLegend'
    | 'fighterWarriorOfLegend'
    | 'monkPath'
    | 'psychicSubconscious'
    | 'languages'
    | 'backgroundSkill'
    | 'heritageChoices'
    | 'backgroundChoices'
    | 'abpSkill';

interface Option { value: string; label: string }

function originChoicesOf(kind: 'heritageChoices' | 'backgroundChoices', character: Character): { choices: OriginChoice[]; stored: Record<string, string> } {
    return kind === 'heritageChoices'
        ? { choices: getOriginChoices('heritage', character.heritageId), stored: character.heritageChoices || {} }
        : { choices: getOriginChoices('background', character.backgroundId), stored: character.backgroundChoices || {} };
}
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

    // Initial slot values + metadata (computed once per open)
    const initial = useMemo(() => {
        const groups = listWeaponGroups(getWeapons());
        const saveOpts = (list: SaveName[]): Option[] => list.map(s => ({ value: s, label: t(`choice.${s}`) }));
        const skillIds = allSkills.filter(s => s.id !== 'lore').map(s => s.id);
        let title = '';
        let desc = '';
        let slots: Array<Omit<Slot, 'key'> & { key?: string }> = [];

        switch (kind) {
            case 'fighterWeaponGroup':
                title = t('choice.fighterWeaponGroup'); desc = t('choice.fighterWeaponGroup.desc');
                slots = [{ label: title, value: character.fighterWeaponGroup || '', options: groups.map(g => ({ value: g, label: weaponGroupLabel(g, language) })) }];
                break;
            case 'fighterWarriorOfLegend':
                title = t('choice.fighterWarriorOfLegend'); desc = t('choice.fighterWarriorOfLegend.desc');
                slots = [{ label: title, value: character.fighterWarriorOfLegend || 'none', options: ['none', 'bludgeoning', 'piercing', 'slashing'].map(v => ({ value: v, label: t(`choice.fighterWarriorOfLegend.${v}`) })) }];
                break;
            case 'fighterWeaponLegend':
                title = t('choice.fighterWeaponLegend'); desc = t('choice.fighterWeaponLegend.desc');
                slots = [{ label: title, value: effectiveLegendGroup(character) || '', options: groups.map(g => ({ value: g, label: weaponGroupLabel(g, language) })) }];
                break;
            case 'monkPath': {
                const lv = (level === 11 || level === 15 ? level : 7) as 7 | 11 | 15;
                const current = character.monkPathToPerfection?.length ? character.monkPathToPerfection : DEFAULT_MONK_PATH_TO_PERFECTION;
                title = `${t('choice.monkPath')} (${t('character.level')} ${lv})`; desc = t('choice.monkPath.desc');
                slots = [{ label: t('choice.monkPath.save'), value: current[lv === 7 ? 0 : lv === 11 ? 1 : 2] || '', options: saveOpts(monkPathOptions(current, lv)) }];
                break;
            }
            case 'psychicSubconscious':
                title = t('choice.psychicSubconscious'); desc = t('choice.psychicSubconscious.desc');
                slots = [{
                    label: title,
                    value: getPsychicSubconsciousMind(character)?.id || '',
                    options: PSYCHIC_SUBCONSCIOUS_MINDS.map(m => ({
                        value: m.id,
                        label: `${language === 'it' ? m.nameIt : m.name} (${t('choice.keyAttribute')}: ${abilityShortLabel(t, m.keyAbility)})`,
                    })),
                }];
                break;
            case 'languages': {
                title = t('choice.languages'); desc = t('choice.languages.desc');
                const { chosenLanguages: chosen, fixedLanguages: fixed, totalSlots: total } = languageChoices!;
                slots = Array.from({ length: total }, (_, i) => ({
                    key: `lang${i}`,
                    label: `${t('choice.languageSlot')} ${i + 1}`,
                    value: chosen[i] || '',
                    options: availableLanguages(fixed, chosen[i]).map(l => ({ value: l, label: languageLabel(l, language, true) })),
                }));
                break;
            }
            case 'backgroundSkill': {
                title = t('choice.backgroundSkill'); desc = t('choice.backgroundSkill.desc');
                const bg = backgrounds.find((b: { id: string }) => b.id === character.backgroundId) as { skillChoices?: string[] } | undefined;
                slots = [{ label: title, value: character.backgroundSkillChoice || '', options: skillOptions(bg?.skillChoices || []) }];
                break;
            }
            case 'heritageChoices':
            case 'backgroundChoices': {
                const isHeritage = kind === 'heritageChoices';
                title = t(isHeritage ? 'choice.heritageChoices' : 'choice.backgroundChoices');
                desc = t(isHeritage ? 'choice.heritageChoices.desc' : 'choice.backgroundChoices.desc');
                const { choices, stored } = originChoicesOf(kind, character);
                slots = choices.map(c => ({
                    key: c.flag,
                    label: c.prompt ? foundryChoiceLabel(c.prompt, language === 'it' ? 'it' : 'en', t, getName) : title,
                    value: stored[c.flag] || '',
                    options: c.options.map(o => ({ value: o.value, label: originOptionLabel(o, language === 'it' ? 'it' : 'en', t, getName, c.prompt) })),
                }));
                break;
            }
            case 'abpSkill': {
                const lv = level ?? 3;
                title = `${t('choice.abpSkill')} (${t('character.level')} ${lv})`; desc = t('choice.abpSkill.desc');
                const kinds = ABP_SKILL_SLOTS[lv] || [];
                slots = kinds.map((k, i) => ({
                    key: `abp${i}`,
                    label: t(ABP_KIND_KEY[k]),
                    value: character.abpSkillChoices?.[lv]?.[i] || '',
                    options: [],
                }));
                break;
            }
        }
        return { title, desc, slots: slots.map((s, i) => ({ ...s, key: s.key ?? `s${i}` })) as Slot[], skillIds };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, level, language]);

    const [values, setValues] = useState<string[]>(() => initial.slots.map(s => s.value));

    // Heritage / background ChoiceSets: some are shown only after an earlier pick (Magical Experiment)
    const isOriginKind = kind === 'heritageChoices' || kind === 'backgroundChoices';
    const visibleOriginFlags = useMemo(() => {
        if (kind !== 'heritageChoices' && kind !== 'backgroundChoices') return undefined;
        const picks: Record<string, string> = {};
        initial.slots.forEach((s, i) => { if (values[i]) picks[s.key] = values[i]; });
        return new Set(visibleOriginChoices(originChoicesOf(kind, character).choices, picks).map(c => c.flag));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, values, initial]);

    // Per-slot options (languages exclude picks in other slots; ABP slots depend on earlier slots)
    const slotsWithOptions: Slot[] = initial.slots.map((slot, i) => {
        if (kind === 'languages') {
            const others = values.filter((_, j) => j !== i).filter(Boolean);
            return { ...slot, options: slot.options.filter(o => !others.some(x => x.toLowerCase() === o.value.toLowerCase())) };
        }
        if (kind === 'abpSkill') {
            const lv = level ?? 3;
            const local = { ...(character.abpSkillChoices || {}), [lv]: values };
            const ids = abpSkillSlotOptions(lv, i, local, initial.skillIds);
            if (values[i] && !ids.includes(values[i])) ids.push(values[i]);
            return { ...slot, options: skillOptions(ids) };
        }
        return slot;
    });

    const abpPreview = kind === 'abpSkill' && (level === 13 || level === 15);
    const canConfirm = slotIndex !== undefined ? !!values[slotIndex] : kind === 'languages' || isOriginKind ? true : values.every(v => !!v);

    const handleConfirm = () => {
        let patch: Partial<Character> = {};
        switch (kind) {
            case 'fighterWeaponGroup': patch = { fighterWeaponGroup: values[0] || undefined }; break;
            case 'fighterWarriorOfLegend': patch = { fighterWarriorOfLegend: values[0] === 'bludgeoning' || values[0] === 'piercing' || values[0] === 'slashing' ? values[0] : undefined }; break;
            case 'fighterWeaponLegend': patch = { fighterWeaponLegendGroup: values[0] || undefined }; break;
            case 'monkPath': {
                const lv = (level === 11 || level === 15 ? level : 7) as 7 | 11 | 15;
                patch = { monkPathToPerfection: setMonkPathChoice(character.monkPathToPerfection, lv, values[0] as SaveName, DEFAULT_MONK_PATH_TO_PERFECTION) };
                break;
            }
            case 'psychicSubconscious':
                // The mind dictates the key attribute: the class boost follows it (still editable in the Ability Boosts modal)
                patch = { psychicSubconsciousMind: values[0] || undefined, abilityBoosts: withPsychicMindBoost(character, values[0] || undefined) };
                break;
            case 'languages': {
                const chosen = (character.chosenLanguages || []).filter(l => l && !languageChoices!.fixedLanguages.some(k => k.toLowerCase() === l.toLowerCase()));
                // Preserve choices beyond the currently active slots when the level/Intelligence drops.
                patch = { chosenLanguages: values.filter(Boolean).concat(chosen.slice(values.length)) };
                break;
            }
            case 'backgroundSkill': patch = { backgroundSkillChoice: values[0] || undefined }; break;
            case 'heritageChoices':
            case 'backgroundChoices': {
                const map: Record<string, string> = {};
                initial.slots.forEach((s, i) => { if (values[i] && visibleOriginFlags?.has(s.key)) map[s.key] = values[i]; });
                const stored = Object.keys(map).length > 0 ? map : undefined;
                patch = kind === 'heritageChoices' ? { heritageChoices: stored } : { backgroundChoices: stored };
                break;
            }
            case 'abpSkill': {
                let choices = character.abpSkillChoices;
                values.forEach((v, i) => { choices = setAbpSkillChoice(choices, level ?? 3, i, v); });
                patch = { abpSkillChoices: choices };
                break;
            }
        }
        onCharacterUpdate(recalculateCharacter({ ...character, ...patch }));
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
                                    // ABP: later slots of this level may depend on this one; drop picks that became invalid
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
