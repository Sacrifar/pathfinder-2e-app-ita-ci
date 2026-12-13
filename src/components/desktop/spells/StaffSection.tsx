import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { Character } from '../../../types';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { getContentNameIt } from '../../../data/translations';
import { getDisplayedSpellDamage } from '../../../utils/spellDisplayDamage';
import { localizeSpellRange, applySpellcastingModifier, localizeSpellDuration } from '../../../utils/spellText';
import { getSpellcastingStats } from '../../../utils/spellStats';
import { consumeArmedSpellshape } from '../../../utils/spellshapeBar';
import { getRowSpellVariant, spellVariantKey } from '../../../utils/spellVariantKey';
import { getVariantCastRank, getVariantMaxActions } from '../../../utils/spellVariants';
import { spellDamageCellLabel, spellDamageCellTitle } from '../../../utils/spellHealingLabel';
import { summarizeDamageCell } from './spellTextRollFormulas';
import { getStaffViews, prepareStaff, unprepareStaff, spendStaffCast, recordStaffTrick, endStaffTurn, setStaffExternalCharges, staffQualifierText, staffRowReasonKey, type StaffRow, type StaffView } from '../../../utils/staves';
import { hasTrickMagicItem, getTrickStatsOverride } from '../../../utils/trickMagicItem';
import { TrickButtons } from './TrickButtons';
import { trickLineText } from './trickLineText';
import { getInnateSummonLaunch, type InnateSummonLaunch } from '../../../utils/summonRules';
import { DamageFormula } from '../../common/DamageFormula';
import { SummonPickerModal } from '../SummonPickerModal';
import { isStaffRowSummonable, staffRowStillThere, type SummonRowCheck } from '../summonPickerLogic';
import { renderSpellActionIcon } from '../spellActionIcon';
import { renderShapedArea } from '../spellshapeAreaCell';
import { SpellModificationSelect } from '../SpellModificationSelect';
import { SpellVariantSelect } from '../SpellVariantSelect';
import { formatModifier } from './spellFormat';

interface StaffSectionProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    keyMod: number;
    variantActions: Record<string, number>;
    onVariantActionsChange: (update: (prev: Record<string, number>) => Record<string, number>) => void;
    getHeightenedDisplay: (base: LoadedSpell, level: number) => LoadedSpell;
    spellDamageDisplay: (spell: LoadedSpell, damage: string | null | undefined, heightenedLevel?: number, healingNote?: string, omitLabel?: 'healing' | 'damage') => string;
    spellNeedsRoll: (spell: LoadedSpell, castRank?: number) => boolean;
    onViewSpellDetails: (spell: LoadedSpell, event: React.SyntheticEvent) => void;
    openDiceBoxForSpellAs: (character: Character, spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number, castSource?: 'slot' | 'other', innateEntry?: undefined, variantSourceKey?: string, statsOverride?: { keyMod: number; spellAttack: number; spellDC: number }) => void;
}

/**
 * Campo «Cariche (preparato da un altro)»: una bozza in stringa, così il campo si può svuotare per riscrivere il numero.
 * Il testo vuoto non si salva (non vale 0: toglierebbe il successo di Trick Magic Item del turno); al blur torna il valore salvato.
 */
const ExternalChargesInput: React.FC<{ saved: number; label: string; hint: string; onCommit: (charges: number) => void }> = ({ saved, label, hint, onCommit }) => {
    const [draft, setDraft] = useState(String(saved));
    const [lastSaved, setLastSaved] = useState(saved);
    // riallinea la bozza quando il valore salvato cambia da fuori (riposo, altro bastone, normalizzazione 0-99)
    if (lastSaved !== saved) { setLastSaved(saved); setDraft(String(saved)); }
    return (
        <input
            type="number" min={0} max={99} data-testid="staff-external" className="staff-external-input"
            aria-label={label} title={hint}
            value={draft}
            onChange={e => {
                const text = e.target.value;
                setDraft(text);
                if (text.trim() !== '') onCommit(Number(text));
            }}
            onBlur={() => { if (draft.trim() === '') setDraft(String(saved)); }}
        />
    );
};

/**
 * Bastoni del personaggio (GM Core, «Staves»): una scheda per bastone con le cariche, «Prepara» e le righe di incantesimi per rango, con il tasto Lancia
 * (e «1 + slot» per gli incantatori spontanei). Le regole e lo stato stanno in utils/staves.ts; qui solo la presentazione.
 */
export const StaffSection: React.FC<StaffSectionProps> = ({
    character, onCharacterUpdate, keyMod, variantActions, onVariantActionsChange, getHeightenedDisplay, spellDamageDisplay, spellNeedsRoll, onViewSpellDetails, openDiceBoxForSpellAs,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const views = useMemo(() => getStaffViews(character, name => getContentNameIt('equipment', name)), [character]);
    const [bonusPick, setBonusPick] = useState<Record<string, string>>({});
    const [summon, setSummon] = useState<(InnateSummonLaunch & { stillThere: SummonRowCheck }) | null>(null);
    const trickFeat = hasTrickMagicItem(character);
    const stats = getSpellcastingStats(character);
    const hasCaster = views.some(v => v.rows.some(r => r.status !== 'no-caster'));

    const renderRow = (view: StaffView, row: StaffRow) => {
        const base = row.spell;
        const fixedRank = row.rank === 0 ? undefined : row.rank;
        const spell = fixedRank && fixedRank > base.rank ? getHeightenedDisplay(base, fixedRank) : base;
        const variantKey = `staff:${view.castItemKey}:${row.spellId}:${row.rank}`;
        const variant = getRowSpellVariant(spell, variantActions, 'other', getVariantCastRank(spell, character.level || 1, fixedRank), variantKey);
        const damageText = variant
            ? spellDamageDisplay(spell, applySpellcastingModifier(variant.damage, keyMod), fixedRank, variant.extraHealing ? ` (+${variant.extraHealing} ${t('spell.healing')})` : '') || '—'
            : spellDamageDisplay(spell, applySpellcastingModifier(getDisplayedSpellDamage(spell, character.level || 1), keyMod), fixedRank) || '—';
        const note = staffQualifierText(row.qualifier, language === 'it' ? 'it' : 'en');
        const reasonKey = staffRowReasonKey(view, row);
        const reason = reasonKey ? t(reasonKey) : '';
        const trickLine = row.trick ? trickLineText(t, language, row.trick) : '';
        const trickNumbers = row.trick?.ready ? getTrickStatsOverride(character, row.trick.tradition) : undefined;
        const cast = (e: React.MouseEvent, mode: 'charges' | 'slot') => {
            e.stopPropagation();
            // Spends the charges (and the slot for «1 + slot») and consumes the armed generic spellshape: one update
            const afterCast = consumeArmedSpellshape(spendStaffCast(character, view.castItemKey, row.spellId, row.rank, mode), spell, 'item', fixedRank);
            if (afterCast !== character) onCharacterUpdate(afterCast);
            // Trick Magic Item: the spell attack and DC are the tricked ones (level as proficiency, best of Int / Wis / Cha), only in the dice window, never saved
            const trickStats = row.trick ? getTrickStatsOverride(afterCast, row.trick.tradition) : undefined;
            if (spellNeedsRoll(spell, fixedRank)) openDiceBoxForSpellAs(afterCast, spell, e, fixedRank, 'other', undefined, variantKey, trickStats);
        };
        return (
            <div key={`${view.castItemKey}|${row.spellId}|${row.rank}`} className="spell-row" data-testid="staff-spell-row" data-rank={row.rank} onClick={e => onViewSpellDetails(spell, e)}>
                <span className="spell-row-name">
                    <span className="spell-name-text" title={reason || undefined}>
                        {getName(spell)}{spell !== base ? ` (${fixedRank})` : ''}
                        {note && <small className="custom-item-hint"> · {note}</small>}
                        {reason && <small className="custom-item-hint"> · {reason}</small>}
                        {trickLine && <small className="custom-item-hint" data-testid="staff-trick-line"> · {trickLine}</small>}
                        {/* A tricked cast rolls with the numbers of Trick Magic Item (level as proficiency): written on the row, as the dice window rolls them */}
                        {row.trick?.ready && trickNumbers && (
                            <small className="custom-item-hint item-row-stats" data-testid="staff-trick-numbers" title={t('itemSpell.trickNumbers')}>
                                {' · '}<span>{t('stats.spellAttack')} {formatModifier(trickNumbers.spellAttack)}</span>{' · '}<span>{t('stats.spellDC')} {trickNumbers.spellDC}</span>
                            </small>
                        )}
                    </span>
                </span>
                <span className="spell-row-actions">{renderSpellActionIcon(spell.castTime, language)}</span>
                <span className="spell-row-duration" data-label={t('spell.duration')}>{localizeSpellDuration(spell.duration, language) || '—'}</span>
                <span className="spell-row-range" data-label={t('spell.range')}>{localizeSpellRange(spell.range, language) || '—'}</span>
                <span className="spell-row-damage" data-label={spellDamageCellLabel(spell, damageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })} title={spellDamageCellTitle(spell, damageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })}>
                    {variant && (
                        <SpellVariantSelect
                            value={variantActions[spellVariantKey(spell.id, 'other', variantKey)] || 1}
                            max={getVariantMaxActions(spell)}
                            onChange={n => onVariantActionsChange(prev => ({ ...prev, [spellVariantKey(spell.id, 'other', variantKey)]: n }))}
                        />
                    )}
                    <DamageFormula text={summarizeDamageCell(damageText, t)} language={language} />
                </span>
                <span className="spell-row-area" data-label={t('spell.area')}>{renderShapedArea(character, spell, language, t, 'item', variant ? variantActions[spellVariantKey(spell.id, 'other', variantKey)] || 1 : undefined)}</span>
                <span className="spell-row-uses" data-label={t('staff.charges')}>
                    <span title={row.rank === 0 ? t('staff.cantripHint') : undefined}>{row.rank === 0 ? t('staff.free') : `${row.cost} ${t(row.cost === 1 ? 'staff.chargeOne' : 'staff.chargeMany')}`}</span>
                </span>
                <span className="spell-row-cast spell-row-cast-tail">
                    <button
                        className={`spell-cast-btn innate-spell ${row.canCast ? '' : 'disabled'}`}
                        data-testid="staff-cast"
                        onClick={e => cast(e, 'charges')}
                        disabled={!row.canCast}
                        title={row.canCast ? t('actions.castInnateSpell') : t(`staff.status.${row.status}`)}
                    >
                        {t('actions.cast')}
                    </button>
                    {row.status === 'trick-needed' && row.trick && (
                        <TrickButtons spellName={getName(spell)} modifier={row.trick.modifier} testIdPrefix="staff-trick" hint={t('staff.trickHint')}
                            onRecord={outcome => onCharacterUpdate(recordStaffTrick(character, view.castItemKey, row.spellId, outcome))} />
                    )}
                    {(() => {
                        // «Summon…»: picks the creature (the Cast above spends the charges; the picker only adds the creature), at the rank the staff lists the spell
                        // Not prepared, not on the list, no Trick Magic Item success…: nothing to summon. Spent charges keep it (cast first, then pick)
                        const launch = isStaffRowSummonable(row) ? getInnateSummonLaunch({ spell: base, heightenedRank: fixedRank }) : undefined;
                        return launch && (
                            <button type="button" className="spell-cast-btn spell-summon-btn" data-testid="staff-summon" onClick={e => { e.stopPropagation(); setSummon({ ...launch, stillThere: staffRowStillThere(view.castItemKey, row.spellId, row.rank) }); }} title={t('summon.castTitle')}>
                                {t('summon.cast')}
                            </button>
                        );
                    })()}
                    {row.slotOption && (
                        <button
                            className={`spell-cast-btn innate-spell ${row.slotOption.canCast ? '' : 'disabled'}`}
                            data-testid="staff-cast-slot"
                            onClick={e => cast(e, 'slot')}
                            disabled={!row.slotOption.canCast}
                            title={t('staff.castSlotHint').replace(/\{rank\}/g, String(row.slotOption.slotRank))}
                        >
                            {t('staff.castSlot').replace(/\{rank\}/g, String(row.slotOption.slotRank))}
                        </button>
                    )}
                </span>
                <SpellModificationSelect character={character} spell={spell} rank={fixedRank} onCharacterUpdate={onCharacterUpdate} />
            </div>
        );
    };

    return (<>
        {views.length > 0 && <div className="spell-level-group staff-spells" data-testid="staff-section">
            <h4>{t('staff.title')}</h4>
            <p className="innate-spells-description">{t('staff.rule')}</p>
            {views.map(view => {
                const name = language === 'it' && view.nameIt ? view.nameIt : view.name;
                const pick = bonusPick[view.castItemKey] ?? '';
                return (
                    <div key={view.castItemKey} className="staff-block" data-testid="staff-block">
                        <div className="stat-breakdown innate-stats-strip item-stats-strip">
                            <span>{name}</span>
                            <span className="separator">|</span>
                            <span data-testid="staff-charges">
                                {view.external > 0 ? t('staff.externalLabel') : t('staff.charges')} {view.prepared || view.external > 0 ? `${view.left}/${view.max}` : t('staff.notPrepared')}
                            </span>
                            {/* «Preparato da un altro»: le cariche che ha messo il preparatore, scritte a mano; il bastone che hai preparato tu non le ha (un preparatore per bastone) */}
                            {!view.prepared && (
                                <label>
                                    {' '}
                                    {view.external > 0 ? null : <>{t('staff.externalLabel')}{' '}</>}
                                    <ExternalChargesInput
                                        saved={view.external} label={t('staff.externalLabel')} hint={t('staff.externalHint')}
                                        onCommit={n => onCharacterUpdate(setStaffExternalCharges(character, view.castItemKey, n))}
                                    />
                                </label>
                            )}
                            {hasCaster && view.external === 0 && <>
                                <span className="separator">|</span>
                                <span>{t('stats.spellAttack')} {formatModifier(stats.spellAttack)}</span>
                                <span className="separator">|</span>
                                <span>{t('stats.spellDC')} {stats.spellDC}</span>
                            </>}
                            {!view.prepared && !view.prepareBlocked && view.bonusRanks.length > 0 && (
                                <label>
                                    {' '}{t('staff.bonusLabel')}{' '}
                                    <select data-testid="staff-bonus" value={pick} onChange={e => setBonusPick(prev => ({ ...prev, [view.castItemKey]: e.target.value }))}>
                                        <option value="">{t('staff.bonusNone')}</option>
                                        {view.bonusRanks.map(rank => <option key={rank} value={String(rank)}>{t('staff.bonusRank').replace(/\{rank\}/g, String(rank))}</option>)}
                                    </select>
                                </label>
                            )}
                            {!view.prepared && (
                                <button
                                    type="button" className="spell-cast-btn" data-testid="staff-prepare"
                                    disabled={!!view.prepareBlocked}
                                    title={view.prepareBlocked ? t(`staff.blocked.${view.prepareBlocked}`) : t('staff.prepareHint')}
                                    onClick={() => onCharacterUpdate(prepareStaff(character, view.castItemKey, pick ? Number(pick) : undefined))}
                                >
                                    {t('staff.prepare')}
                                </button>
                            )}
                            {view.trickActive && (
                                <button type="button" className="spell-cast-btn" data-testid="staff-end-turn" title={t('staff.endTurnHint')} onClick={() => onCharacterUpdate(endStaffTurn(character))}>{t('staff.endTurn')}</button>
                            )}
                            {view.prepared && (
                                <button type="button" className="spell-cast-btn" data-testid="staff-unprepare" title={t('staff.unprepareHint')} onClick={() => onCharacterUpdate(unprepareStaff(character, view.castItemKey))}>
                                    {t('staff.unprepare')}
                                </button>
                            )}
                        </div>
                        {!view.prepared && view.prepareBlocked && <p className="innate-spells-description" data-testid="staff-blocked">{t(view.prepareBlocked === 'no-caster' && trickFeat ? 'staff.blocked.no-caster-trick' : `staff.blocked.${view.prepareBlocked}`)}</p>}
                        <div className="spell-rows">
                            {[...view.rows].sort((a, b) => a.rank - b.rank).map(row => renderRow(view, row))}
                        </div>
                    </div>
                );
            })}
        </div>}
        {summon && (
            <SummonPickerModal
                character={character} onCharacterUpdate={onCharacterUpdate} onClose={() => setSummon(null)}
                initialSpellSlug={summon.rule.slug} initialRank={summon.rank} fixedElement={summon.element} lockRank={summon.rankFixed} lockSpell
                sourceStillThere={summon.stillThere}
            />
        )}
    </>);
};
