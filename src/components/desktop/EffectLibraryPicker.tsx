import { foldName as normalize } from '../../utils/searchText';
import { formatMessage } from '../../utils/formatMessage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { ActiveEffect, Character } from '../../types';
import { getContentNameIt } from '../../data/translations';
import { getEffectLibrary, effectNameIt, compareEffectsForPicker, type EffectDef } from '../../data/effectLibrary';
import { effectChoiceOptions, effectChoiceTitle } from '../../utils/effectChoiceLabels';
import { effectMatchesFilter, type EffectPickerFilter } from '../../utils/effectPickerFilter';
import {
    effectMaxRank,
    effectFollowsSheetLevel,
    effectPickerSheetLevel,
    createActiveEffect,
    defaultEffectChoices,
    effectChoicesComplete,
    normalizeEffectChoices,
    visibleEffectChoices,
} from '../../utils/effectInstances';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { initialEffectRank } from '../../utils/effectPickerRank';
import { getSuggestedEffects, type EffectSuggestion } from '../../utils/effectSuggestions';
import { previewEffect } from '../../utils/effectDescribe';
import { generateId } from '../../utils/uuid';
import { withFollowExpertLores } from '../../utils/sheetSkillDefinitions';
import { withWeaponOptions } from '../../utils/weaponChoiceEffects';
import { formatEffectDuration } from '../../utils/effectDuration';
import { isItemEffectSpent } from '../../utils/itemEffectUse';

import { canEnterLibraryStance, guardianEffectRequirement } from '../../utils/effectActivation';

interface EffectLibraryPickerProps {
    character: Character;
    /** Called with the new switched-on effect (the caller adds it to the character and closes the browser) */
    onActivate: (effect: ActiveEffect) => void;
}

type CategoryFilter = EffectPickerFilter;
const CATEGORIES: CategoryFilter[] =['all', 'spell', 'item', 'feat', 'other', 'received'];


export const EffectLibraryPicker: React.FC<EffectLibraryPickerProps> = ({ character, onActivate }) => {
    const { t, language } = useLanguage();
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<CategoryFilter>('all');
    const [selectedId, setSelectedId] = useState<string | undefined>();
    const [rank, setRank] = useState(1);
    const [choices, setChoices] = useState<Record<string, string>>({});

    const displayName = (def: EffectDef): string => (language === 'it' ? effectNameIt(def) ?? def.name : def.name);

    const entries = useMemo(
        () => getEffectLibrary()
            .map(def => ({ def, label: normalize(`${def.name} ${effectNameIt(def) ?? ''}`) }))
            .sort((a, b) => compareEffectsForPicker(a.def, b.def)),
        // The Italian names load after start-up: recompute when the language changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [language],
    );
    const needle = normalize(query.trim());
    const matches = (def: EffectDef, label: string) => effectMatchesFilter(def, category) && (needle === '' || label.includes(needle))
        && canEnterLibraryStance(character, def.stanceSlug);
    const visible = entries.filter(e => matches(e.def, e.label));

    // Effects whose source the character owns (spell, item, feat): only suggested, never switched on by themselves
    const suggestions = useMemo(() => getSuggestedEffects(character), [character]);
    const labelByEffect = useMemo(() => new Map(entries.map(e => [e.def.id, e.label])), [entries]);
    const visibleSuggestions = suggestions.filter(s => matches(s.def, labelByEffect.get(s.def.id) ?? ''));
    // The detail follows the filters: an effect the search hides no longer keeps its panel open under the list
    const picked = entries.find(e => e.def.id === selectedId && (visible.some(v => v.def.id === e.def.id) || visibleSuggestions.some(v => v.def.id === e.def.id)))?.def;
    const withSheetOptions = (def: EffectDef): EffectDef =>
        withFollowExpertLores(withWeaponOptions(def, character, language, t('effects.weaponGone')), character, language);
    const selected = picked && withSheetOptions(picked);
    const noWeapon = !!selected && selected.choices.some(c => c.weapon && c.options.length === 0);
    const activeIds = new Set((character.activeEffects ?? []).map(e => e.effectId));

    const sourceText = (s: EffectSuggestion): string => {
        const names = s.sourceNames.map(n => {
            if (language !== 'it') return n;
            const order = s.sourceType === 'spell' ? ['spell'] : s.sourceType === 'item' ? ['equipment'] : ['feat'];
            for (const c of order) {
                const it = getContentNameIt(c as 'spell' | 'equipment' | 'feat', n);
                if (it) return it;
            }
            return n;
        });
        return formatMessage(t(`effects.suggestedFrom.${s.sourceType}`), { name: names.join(', ') });
    };

    // The detail sits below the long list: bring it into view when an effect is picked
    const detailRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (selectedId) detailRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }, [selectedId]);

    // The facts of this sheet (a feat's own roll options: Defensive Armaments' `weapon-parry`) decide which questions of an effect are asked: the same set in
    // every call below, so the select, the default pick, the completeness of the form and the saved picks agree
    const choiceFacts = useMemo(() => effectChoiceFacts(character), [character]);

    const select = (def: EffectDef) => {
        setSelectedId(def.id);
        // A number that is a creature level (Aura Junction (Water)) starts at this sheet's level only if the sheet has that junction (the player is the kineticist)
        setRank(initialEffectRank(def, character));
        setChoices(defaultEffectChoices(withSheetOptions(def), choiceFacts));
    };

    const changeChoice = (def: EffectDef, flag: string, value: string) => {
        // A later pick may depend on this one: drop the picks that stopped applying, start the ones that now do,
        // and move the picks that are no longer allowed (a colour already taken) to the first free option
        setChoices(normalizeEffectChoices(def, { ...choices, [flag]: value }, choiceFacts));
    };

    const activeEffect = useMemo(
        () => (selected ? createActiveEffect(selected, 'preview', { rank, choices }) : undefined),
        [selected, rank, choices],
    );
    const complete = !!selected && effectChoicesComplete(selected, choices, choiceFacts);
    const followsSheet = !!selected && effectFollowsSheetLevel(selected, character);
    const sheetLevel = selected && followsSheet ? effectPickerSheetLevel(selected, character) : undefined;
    const preview = useMemo(
        () => (selected && activeEffect && complete ? previewEffect(character, activeEffect, t, language) : []),
        [selected, activeEffect, complete, character, t, language],
    );

    // An effect that is one activation of an item (Cloak of the Bat's wings): not without the use of the day
    const itemSpent = !!selected && isItemEffectSpent(character, selected.id);
    const requirement = selected && guardianEffectRequirement(character, selected.name);
    const blocked = itemSpent || !!(selected && requirement && (!requirement.met || activeIds.has(selected.id)));

    const handleActivate = () => {
        if (!selected || !complete || blocked) return;
        onActivate(createActiveEffect(selected, generateId(), { rank, choices }));
    };

    const renderRow = (def: EffectDef, suggestion?: EffectSuggestion) => (
        <button
            key={`${suggestion ? 'suggested-' : ''}${def.id}`}
            type="button"
            role="option"
            aria-selected={def.id === selectedId}
            className={`buff-preset-card effect-library-row ${def.id === selectedId ? 'selected' : ''}`}
            onClick={() => select(def)}
        >
            <span className="preset-name">{displayName(def)}</span>
            <span className="preset-details">
                <span className="preset-type">{t(`effects.category.${def.category}`)}</span>
                {def.received && <span className="effect-library-row-received">{t('effects.receivedBadge')}</span>}
                <span className="preset-selector">{t('character.level')} {def.rankIsLevel ? `${def.level}-${effectMaxRank(def)}` : def.level}</span>
                {suggestion && activeIds.has(def.id) && <span className="effect-library-row-active">{t('effects.alreadyActive')}</span>}
            </span>
            {suggestion && <span className="effect-library-row-source">{sourceText(suggestion)}</span>}
        </button>
    );

    return (
        <div className="effect-library">
            <input
                type="search"
                className="effect-library-search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={t('effects.search')}
                aria-label={t('effects.searchLabel')}
            />
            <div className="effect-library-chips" role="group" aria-label={t('effects.searchLabel')}>
                {CATEGORIES.map(c => (
                    <button
                        key={c}
                        type="button"
                        className={`effect-library-chip ${category === c ? 'active' : ''}`}
                        aria-pressed={category === c}
                        onClick={() => setCategory(c)}
                    >
                        {t(`effects.category.${c}`)}
                    </button>
                ))}
            </div>
            {category === 'received' && <div className="effect-library-suggested-hint">{t('effects.receivedHint')}</div>}
            {visibleSuggestions.length > 0 && (
                <div className="effect-library-suggested">
                    <div className="effect-library-suggested-title">{t('effects.suggested')}</div>
                    <div className="effect-library-suggested-hint">{t('effects.suggestedHint')}</div>
                    <div className="effect-library-list effect-library-suggested-list" role="listbox" aria-label={t('effects.suggested')}>
                        {visibleSuggestions.map(s => renderRow(s.def, s))}
                    </div>
                </div>
            )}
            <div className="effect-library-count">{t(visible.length === 1 ? 'effects.countOne' : 'effects.count').replace('{count}', String(visible.length))}</div>

            <div className="effect-library-list" role="listbox" aria-label={t('effects.tab')}>
                {visible.length === 0 && <div className="effect-library-empty">{t('effects.none')}</div>}
                {visible.map(({ def }) => renderRow(def))}
            </div>

            {selected && (
                <div className="effect-library-detail" ref={detailRef}>
                    <h3 className="effect-library-detail-name">{displayName(selected)}</h3>
                    {selected.duration && <p className="effect-library-note effect-library-duration">{t('effects.duration')}: {formatEffectDuration(selected.duration, t)}</p>}
                    <div className="effect-library-controls">
                        {selected.rankable && followsSheet && (
                            // The character makes this effect itself: the recalculation takes the sheet level, so a select would be ignored
                            <div className="form-group effect-library-sheet-level">
                                <span>{t(selected.levelLabelKey ?? 'effects.kineticistLevel')}</span>
                                {sheetLevel && !sheetLevel.active
                                    ? <span>{t('effects.sheetLevelInactive').replace('{min}', String(sheetLevel.minLevel ?? ''))}</span>
                                    : <span>{t('effects.sheetLevel').replace('{level}', String(sheetLevel?.level ?? character.level))}</span>}
                            </div>
                        )}
                        {selected.rankable && !followsSheet && (
                            <label className="form-group">
                                <span>{t(selected.rankIsLevel ? selected.levelLabelKey ?? 'effects.kineticistLevel' : 'effects.rank')}</span>
                                <select value={rank} onChange={e => setRank(Number(e.target.value))}>
                                    {Array.from({ length: effectMaxRank(selected) - selected.level + 1 }, (_, i) => selected.level + i).map(r => (
                                        <option key={r} value={r}>{t(selected.rankIsLevel ? 'effects.levelOption' : 'effects.rankOption').replace('{rank}', String(r))}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                        {visibleEffectChoices(selected, choices, choiceFacts).map(c => (
                            <label className="form-group" key={c.flag}>
                                <span>{effectChoiceTitle(c, t)}</span>
                                <select value={choices[c.flag] ?? ''} onChange={e => changeChoice(selected, c.flag, e.target.value)}>
                                    {!c.options.some(o => o.value === choices[c.flag]) && <option value="">{t('effects.choose')}</option>}
                                    {effectChoiceOptions(c, t, language).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                </select>
                            </label>
                        ))}
                    </div>
                    {noWeapon && <p className="effect-library-note effect-library-no-weapon">{t('effects.noWeapon')}</p>}
                    <div className="effect-library-preview">
                        <strong>{t('effects.preview')}</strong>
                        {preview.length > 0
                            ? <ul>{preview.map((line, i) => <li key={i}>{line}</li>)}</ul>
                            : <p>{t('effects.previewNothing')}</p>}
                        {preview.some(l => l.startsWith(t('hp.tempHP'))) && <p className="effect-library-note">{t('effects.tempHpNote')}</p>}
                    </div>
                    {selected.description && (
                        <details className="effect-library-description">
                            <summary>{t('effects.originalText')}</summary>
                            <p lang="en">{selected.description}</p>
                        </details>
                    )}
                    {itemSpent && <p className="effect-library-note" data-testid="effect-item-spent">{t('effects.itemUseSpent')}</p>}
                    {requirement && <p className="effect-library-note">{t(requirement.note)}</p>}
                    <div className="form-actions">
                        <button
                            type="button"
                            className="add-btn"
                            disabled={!complete || blocked}
                            aria-label={formatMessage(t('effects.activateNamed'), { name: displayName(selected) })}
                            onClick={handleActivate}
                        >
                            {t('effects.activate')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
