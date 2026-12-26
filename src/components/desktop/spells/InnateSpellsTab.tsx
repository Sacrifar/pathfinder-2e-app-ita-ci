import React from 'react';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { InnateSpell } from '../../../types';
import type { Character } from '../../../types';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { getDisplayedSpellDamage } from '../../../utils/spellDisplayDamage';
import { localizeSpellRange, applySpellcastingModifier, localizeSpellDuration } from '../../../utils/spellText';
import { getSpellcastingStats } from '../../../utils/spellStats';
import { getInnateOwnStripRows, getInnateStripRows, getItemRowStats, showsItemCasterStats } from '../../../utils/spellPanelStats';
import { getInnateDamageRank, getInnateEntryStats, getInnateRowSpell } from '../../../utils/innateSpellStats';
import { getInnateSummonLaunch, type InnateSummonLaunch } from '../../../utils/summonRules';
import { getEsotericaSourceLabel } from '../../../utils/investigatorMethodology';
import { spendItemGrantedSpell, restoreItemGrantedSpell, getBrokenWandActions, recordItemSpellTrick } from '../../../utils/itemGrantedSpellList';
import { isRestoredByHand, isShortFrequency, itemFrequencyLabelKey } from '../../../data/spellGrantingItems';
import { isInnateSpellSource } from '../../../data/innateSpellSources';
import { consumeArmedSpellshape } from '../../../utils/spellshapeBar';
import { getRowSpellVariant, spellVariantKey } from '../../../utils/spellVariantKey';
import { getVariantCastRank, getVariantMaxActions } from '../../../utils/spellVariants';
import { getInnateUsesDisplay, getItemUsesDisplay, type InnateSpellRow, type ItemSpellRow } from '../../../utils/spellListData';
import { innateRowKey, restoreInnateUse } from '../../../utils/innateRows';
import { restoreCustomItemSpell } from '../../../utils/customItems';
import { getInnateSourceName, needsInnateSourceName } from '../../../utils/innateSourceLabel';
import { effectNameIt, getEffectById } from '../../../data/effectLibrary';
import { spellDamageCellLabel, spellDamageCellTitle } from '../../../utils/spellHealingLabel';
import { summarizeDamageCell } from './spellTextRollFormulas';
import { DamageFormula } from '../../common/DamageFormula';
import { renderSpellActionIcon } from '../spellActionIcon';
import { renderShapedArea } from '../spellshapeAreaCell';
import { SpellModificationSelect } from '../SpellModificationSelect';
import { SpellVariantSelect } from '../SpellVariantSelect';
import { SummonPickerModal } from '../SummonPickerModal';
import { customItemRowStillThere } from '../summonPickerLogic';
import { WandOverchargeButtons } from './WandOverchargeButtons';
import { WandRollButtons } from './WandRollButtons';
import { TrickButtons } from './TrickButtons';
import { trickLineText } from './trickLineText';
import { endTrickTurn } from '../../../utils/trickMagicItem';
import { StaffSection } from './StaffSection';
import { getUsableStaffDefinition } from '../../../utils/staves';
import { wideningActions } from '../../../utils/wands';
import { abilityAbbrev, formatModifier } from './spellFormat';
import { getFixedRankSpell } from '../../../utils/spellHeightening';

type InnateEntry = Pick<InnateSpell, 'keyAbility' | 'mythicProficiency'> & { tradition?: InnateSpell['tradition'] };

interface InnateSpellsTabProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    innateSpells: InnateSpellRow[];
    itemSpellRows: ItemSpellRow[];
    hasClassSpellcasting: boolean;
    /** La striscia dei numeri innati compare per i lanciatori di classe e per chi ha l'intestazione di incantesimi non innata (Monaco/Campione solo focus) */
    showInnateStrip: boolean;
    /** Intestazione con le statistiche d'incantesimo del pannello (solo se non c'e' la striscia e non c'e' un lanciatore di classe) */
    renderStatsHeader: () => React.ReactNode;
    keyMod: number;
    variantActions: Record<string, number>;
    onVariantActionsChange: (update: (prev: Record<string, number>) => Record<string, number>) => void;
    getHeightenedDisplay: (base: LoadedSpell, level: number) => LoadedSpell;
    spellDamageDisplay: (spell: LoadedSpell, damage: string | null | undefined, heightenedLevel?: number, healingNote?: string, omitLabel?: 'healing' | 'damage') => string;
    spellNeedsRoll: (spell: LoadedSpell, castRank?: number) => boolean;
    onViewSpellDetails: (spell: LoadedSpell, event: React.SyntheticEvent) => void;
    onOpenDiceBox: (spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number, castSource?: 'slot' | 'other', innateEntry?: InnateEntry, variantSourceKey?: string) => void;
    onConsumeInnateUse: (row: InnateSpellRow, event: React.MouseEvent) => Character | undefined;
    openDiceBoxForSpellAs: (character: Character, spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number, castSource?: 'slot' | 'other', innateEntry?: InnateEntry, variantSourceKey?: string, statsOverride?: { keyMod: number; spellAttack: number; spellDC: number }) => void;
    innateSummon: InnateSummonLaunch | null;
    onInnateSummonChange: (launch: InnateSummonLaunch | null) => void;
}

/** Tab Incantesimi innati e da oggetti (lotto C5, estratta senza cambiare il markup; lo stato di variante e dell'evocazione resta nel pannello) */
export const InnateSpellsTab: React.FC<InnateSpellsTabProps> = ({
    character, onCharacterUpdate, innateSpells, itemSpellRows, hasClassSpellcasting, showInnateStrip, renderStatsHeader, keyMod, variantActions, onVariantActionsChange,
    getHeightenedDisplay, spellDamageDisplay, spellNeedsRoll, onViewSpellDetails, onOpenDiceBox, onConsumeInnateUse, openDiceBoxForSpellAs, innateSummon, onInnateSummonChange,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    // Ring of Spell Turning: the rank of the spell to reflect, per row (what the cast spends from the pool); not saved
    const [poolRanks, setPoolRanks] = React.useState<Record<string, number>>({});
    const brokenWandActions = getBrokenWandActions(character);
    const hasStaves = (character.equipment ?? []).some(i => !i.custom && !i.grantedInactive && !!getUsableStaffDefinition(i));
    const brokenWandRows = brokenWandActions.map(b => {
        const wandLabel = language === 'it' && b.itemNameIt ? b.itemNameIt : b.itemName;
        return (
            <div key={`broken-${b.itemId}`} className="spell-row" data-testid="broken-wand-action-row">
                <span className="spell-row-name">
                    <span className="spell-name-text">
                        {language === 'it' && b.action.nameIt ? b.action.nameIt : b.action.name}
                        <small className="custom-item-hint"> · {wandLabel} ({t('wand.brokenShort')})</small>
                    </span>
                </span>
                <span className="spell-row-cast" style={{ gridColumn: '2 / span 9' }}>
                    <WandRollButtons wandName={b.itemName} wandNameIt={b.itemNameIt} rolls={b.action.rolls} action={b.action} />
                </span>
            </div>
        );
    });
    return (
        <div className="spells-tab-content">
            {!showInnateStrip && !hasClassSpellcasting && renderStatsHeader()}
            {showInnateStrip && (() => {
                // The dice window of an innate row uses the same function (getSpellcastingStats, 'innate' + tradition), so strip and roll always agree.
                // SR17: when the traditions of the innate spells give different ranks (Perfect Ki raises only the occult ones) there is one strip per rank.
                const rows = getInnateStripRows(character, innateSpells);
                return rows.map(row => (
                    <div key={row.key} className="stat-breakdown innate-stats-strip">
                        <span>{t('spells.innateStats') || 'Innate spells'}{rows.length > 1 ? ` (${row.traditions.map(tr => t('traditions.' + tr) || tr).join(', ')})` : ''}</span>
                        <span className="separator">|</span>
                        <span>{abilityAbbrev(row.stats.keyAbility, t)} {formatModifier(row.stats.keyMod)}</span>
                        <span className="separator">|</span>
                        <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(row.stats.spellAttack)}</span>
                        <span className="separator">|</span>
                        <span>{t('stats.spellDC') || 'Spell DC'} {row.stats.spellDC}</span>
                        <span className="separator">|</span>
                        <span>{t(`proficiency.${row.stats.proficiency}`)}</span>
                    </div>
                ));
            })()}
            {/* Innate spells with numbers of their own: another attribute than Charisma (Esoterica: Int) or mythic proficiency (Avenging Runelord) */}
            {getInnateOwnStripRows(character, innateSpells).map(({ key, row, mythic, stats: st }) => (
                <div key={key} className="stat-breakdown innate-stats-strip" data-testid={mythic ? 'innate-mythic-strip' : undefined}>
                    <span>{t('spells.innateStats') || 'Innate spells'} ({mythic ? t('spells.innate.mythicStrip') : getEsotericaSourceLabel(row.source, language)})</span>
                    <span className="separator">|</span>
                    <span>{abilityAbbrev(st.keyAbility, t)} {formatModifier(st.keyMod)}</span>
                    <span className="separator">|</span>
                    <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(st.spellAttack)}</span>
                    <span className="separator">|</span>
                    <span>{t('stats.spellDC') || 'Spell DC'} {st.spellDC}</span>
                    <span className="separator">|</span>
                    <span>{t(mythic ? 'proficiency.mythic' : `proficiency.${st.proficiency}`)}</span>
                </div>
            ))}
            <div className="innate-spells-header">
                <p className="innate-spells-description">
                    {t('builder.innateSpellsDescription') || 'Spells granted by your background, feats, or items that can be cast a limited number of times per day.'}
                </p>
            </div>

            {innateSpells.length > 0 ? (
                <div className="spell-level-group">
                    <div className="spell-rows">
                        <div key="innate-spells-header" className="spell-row-header">
                            <span className="spell-row-name">{t('spell.name') || 'Spell'}</span>
                            <span className="spell-row-actions">{t('spell.actions') || 'Actions'}</span>
                            <span className="spell-row-duration">{t('spell.duration') || 'Duration'}</span>
                            <span className="spell-row-range">{t('spell.range') || 'Range'}</span>
                            <span className="spell-row-damage">{t('spell.damage') || 'Damage'}</span>
                            <span className="spell-row-area">{t('spell.area') || 'Area'}</span>
                            <span className="spell-row-uses">{t('spell.uses') || 'Uses'}</span>
                            <span className="spell-row-cast spell-row-cast-tail">{t('actions.cast') || 'Cast'}</span>
                        </div>
                        {innateSpells.map(savedRow => {
                            const rowKey = innateRowKey(savedRow);
                            // A rank picked at each casting (castRanks) lives in the panel, not in the saved sheet: the row below is the one at that rank
                            const rankStateKey = `rank:${rowKey}`;
                            const innateRow = savedRow.castRanks ? { ...savedRow, heightenedRank: variantActions[rankStateKey] ?? savedRow.heightenedRank } : savedRow;
                            const { spell: base, uses, maxUses, heightenedRank, itemGrantKey, itemFrequency, source, tradition, keyAbility, usesGroup, castRanks, castCost, conditionKey, period } = innateRow;
                            // As the item rows: the short frequencies are written by the name (and can be given back), the week is the uses' tooltip
                            // (an item made by the player has its frequency on `itemFrequency`: the hourly one is a short period too)
                            const shortPeriod = period ?? (itemFrequency === 'once-per-hour' ? 'hour' as const : undefined);
                            const periodLabel = shortPeriod === 'hour' ? t('customItem.spellFrequency.once-per-hour') : shortPeriod === '10min' ? t('spells.shape.frequency.10min')
                                : shortPeriod === 'week' ? t(`customItem.spellFrequency.${maxUses === 2 ? 'twice-per-week' : 'once-per-week'}`) : '';
                            const isShortPeriod = isShortFrequency(shortPeriod);
                            const noMythicPoint = !!castCost && (character.heroPoints ?? 1) <= 0;
                            // A state of the character the casting needs: a library effect (sentinel form) or, without one, the row's own checkbox
                            const neededEffect = innateRow.requiresEffectId && !(character.activeEffects ?? []).some(e => e.effectId === innateRow.requiresEffectId)
                                ? getEffectById(innateRow.requiresEffectId) : undefined;
                            const needsEffectText = neededEffect ? t('spells.innate.needsEffect').replace('{name}', (language === 'it' ? effectNameIt(neededEffect) : undefined) ?? neededEffect.name) : '';
                            const { stateToggle } = innateRow;
                            const inState = !!stateToggle && !!character.activeToggles?.includes(stateToggle);
                            const waitingState = !!neededEffect || (!!stateToggle && !inState);
                            // The source is written when another row has the same spell, or the use is shared with other rows
                            const showSource = needsInnateSourceName(savedRow, innateSpells);
                            const rankedPick = innateRow.sourceType === 'feat' && !itemGrantKey && innateRow.sourceKey
                                && !isInnateSpellSource(innateRow.sourceKey) && base.rank > 0 && !heightenedRank;
                            const spell = getInnateRowSpell(base, { heightenedRank, itemGrantKey }, getHeightenedDisplay);
                            const hasUseAvailable = uses > 0;
                            // Stats of this innate row (same as its strip and its dice window)
                            const innateEntry = { tradition, keyAbility, mythicProficiency: innateRow.mythicProficiency };
                            const rowKeyMod = getInnateEntryStats(character, innateEntry).keyMod; // keyMod doesn't depend on the tradition
                            // State key of this row's actions selector: item copies and second sources have their own, so two rows of one spell never share it
                            const variantKey = itemGrantKey ?? (showSource ? rowKey : undefined);
                            // Rank of the row for the damage: the row and the roll use the same one (cantrips and focus spells heighten with the level instead)
                            const damageRank = getInnateDamageRank(base, heightenedRank);
                            // Heal / Harm / Force Barrage: own actions selector (state key of the innate row), same variant as the roll
                            const innateVariant = getRowSpellVariant(spell, variantActions, 'other', getVariantCastRank(spell, character.level || 1, damageRank), variantKey);
                            // Unlimited / display values (also flawed data such as maxUses = -1 on a rank 1 spell): spellListData.ts
                            const { isUnlimited, displayUses, displayMax } = getInnateUsesDisplay({ uses, maxUses, itemGrantKey, spell });
                            const isConstant = itemFrequency === 'constant';
                            const innateDamageText = innateVariant
                                ? spellDamageDisplay(spell, applySpellcastingModifier(innateVariant.damage, rowKeyMod), damageRank, innateVariant.extraHealing ? ` (+${innateVariant.extraHealing} ${t('spell.healing')})` : '') || '—'
                                : spellDamageDisplay(spell, applySpellcastingModifier(getDisplayedSpellDamage(spell, character.level || 1, damageRank), rowKeyMod), damageRank) || '—';
                            // The detail opened from this row writes the damage with the attribute of the row
                            const viewDetails = (shown: LoadedSpell, e: React.MouseEvent) => onViewSpellDetails({ ...shown, rowKeyMod } as LoadedSpell, e);

                            return (
                                <div key={rowKey} className="spell-row" onClick={(e) => itemGrantKey ? viewDetails(spell, e) : onOpenDiceBox(spell, e, damageRank, 'other', innateEntry, variantKey)}>
                                    <span className="spell-row-name">
                                        <span
                                            className="spell-name-text"
                                            title={itemGrantKey ? `${source} · ${t(`traditions.${tradition}`)}` : undefined}
                                            style={itemGrantKey ? undefined : { cursor: 'pointer' }}
                                            onClick={itemGrantKey ? undefined : (e) => viewDetails(heightenedRank && heightenedRank > base.rank ? getHeightenedDisplay(base, heightenedRank) : spell, e)}
                                        >
                                            {getName(spell)}{heightenedRank ? ` (${heightenedRank})` : ''}
                                            {rankedPick && tradition &&
                                                <small className="custom-item-hint"> · {t('spell.rank')} {base.rank} · {t(`traditions.${tradition}`)}</small>}
                                            {itemGrantKey && <small className="custom-item-hint"> · {source}</small>}
                                            {showSource && <small className="custom-item-hint" data-testid="innate-source"> · {getInnateSourceName(innateRow, language)}{usesGroup ? ` · ${t('spells.innate.sharedUse')}` : ''}</small>}
                                            {isShortPeriod && <small className="custom-item-hint" data-testid="innate-spell-frequency"> · {periodLabel}</small>}
                                            {castCost && <small className="custom-item-hint" title={t('spells.innate.mythicCostHint')}> · {t('spells.innate.mythicCost')}</small>}
                                            {conditionKey && !stateToggle && <small className="custom-item-hint" data-testid="innate-condition"> · {t(conditionKey)}</small>}
                                            {needsEffectText && <small className="custom-item-hint" data-testid="innate-needs-effect"> · {needsEffectText}</small>}
                                        </span>
                                        {conditionKey && stateToggle && (
                                            <label className="custom-item-hint" data-testid="innate-state" onClick={e => e.stopPropagation()}>
                                                <input
                                                    type="checkbox" checked={inState}
                                                    onChange={e => {
                                                        const rest = (character.activeToggles ?? []).filter(id => id !== stateToggle);
                                                        onCharacterUpdate({ ...character, activeToggles: e.target.checked ? [...rest, stateToggle] : rest });
                                                    }}
                                                />
                                                {' '}{t(conditionKey)}
                                            </label>
                                        )}
                                        {castRanks && (
                                            <select
                                                data-testid="innate-cast-rank" value={heightenedRank} title={t('spell.rank')} style={{ marginLeft: 4 }}
                                                onClick={e => e.stopPropagation()}
                                                onChange={e => { const rank = Number(e.target.value); onVariantActionsChange(prev => ({ ...prev, [rankStateKey]: rank })); }}
                                            >
                                                {castRanks.map(rank => <option key={rank} value={rank}>{t('spell.rank')} {rank}</option>)}
                                            </select>
                                        )}
                                    </span>
                                    <span className="spell-row-actions">{renderSpellActionIcon(spell.castTime, language)}</span>
                                    <span className="spell-row-duration" data-label={t('spell.duration')}>{localizeSpellDuration(spell.duration, language) || '—'}</span>
                                    <span className="spell-row-range" data-label={t('spell.range')}>{localizeSpellRange(spell.range, language) || '—'}</span>
                                    <span className="spell-row-damage" data-label={spellDamageCellLabel(spell, innateDamageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })} title={spellDamageCellTitle(spell, innateDamageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })}>
                                        {innateVariant && (
                                            <SpellVariantSelect
                                                value={variantActions[spellVariantKey(spell.id, 'other', variantKey)] || 1}
                                                max={getVariantMaxActions(spell)}
                                                onChange={n => onVariantActionsChange(prev => ({ ...prev, [spellVariantKey(spell.id, 'other', variantKey)]: n }))}
                                            />
                                        )}
                                        <DamageFormula text={summarizeDamageCell(innateDamageText, t)} language={language} persistentWords />
                                    </span>
                                    <span className="spell-row-area" data-label={t('spell.area')}>{renderShapedArea(character, spell, language, t, itemGrantKey ? 'item' : 'innate', innateVariant ? variantActions[spellVariantKey(spell.id, 'other', variantKey)] || 1 : undefined)}</span>
                                    <span className="spell-row-uses" data-label={t('spell.uses')}>
                                        <span title={itemFrequency ? t(`customItem.spellFrequency.${itemFrequency}`) : periodLabel ||
                                            (rankedPick && displayMax === 1 ? t('customItem.spellFrequency.once-per-day') : undefined)}>
                                            {isConstant ? t('customItem.spellFrequency.constant') : isUnlimited ? '∞' : `${displayUses}/${displayMax}`}
                                        </span>
                                    </span>
                                    <span className="spell-row-cast spell-row-cast-tail">
                                        <button
                                            className={`spell-cast-btn innate-spell ${(!hasUseAvailable && !isUnlimited) || noMythicPoint || waitingState ? 'disabled' : ''}`}
                                            onClick={(e) => {
                                                const afterCast = onConsumeInnateUse(innateRow, e);
                                                // the window is built from the character AFTER the cast (an armed spellshape consumed, or the chip taken away)
                                                if (itemGrantKey && spellNeedsRoll(spell, damageRank)) openDiceBoxForSpellAs(afterCast ?? character, spell, e, damageRank, 'other', innateEntry, variantKey);
                                            }}
                                            disabled={isConstant || (!hasUseAvailable && !isUnlimited) || noMythicPoint || waitingState}
                                            title={needsEffectText ? needsEffectText : waitingState && conditionKey ? t(conditionKey) : noMythicPoint
                                                ? t('spells.innate.noMythicPoints')
                                                : castCost ? t('spells.innate.mythicCostHint') : isUnlimited
                                                ? (t('actions.castInnateSpell') || 'Cast innate spell')
                                                : hasUseAvailable
                                                    ? (t('actions.castInnateSpell') || `Cast innate spell (1 use)`)
                                                    : (t('spell.noUsesAvailable') || 'No uses available')}
                                        >
                                            {t('actions.cast') || 'Cast'}
                                        </button>
                                        {/* The hour (or the 10 minutes) is kept at the table: the player gives the use back */}
                                        {isShortPeriod && !hasUseAvailable && (
                                            <button
                                                type="button"
                                                className="spell-cast-btn innate-spell"
                                                data-testid="innate-spell-restore"
                                                aria-label={`${t('spells.shape.restore')}: ${getName(spell)}`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // The uses of a player-made item are kept on the item, not on the row
                                                    if (itemGrantKey) { onCharacterUpdate(restoreCustomItemSpell(character, itemGrantKey)); return; }
                                                    const sc = character.spellcasting!;
                                                    onCharacterUpdate({ ...character, spellcasting: { ...sc, innateSpells: restoreInnateUse(sc.innateSpells ?? [], rowKey) } });
                                                }}
                                            >
                                                {t('spells.shape.restore')}
                                            </button>
                                        )}
                                        {(() => {
                                            const launch = getInnateSummonLaunch({ spell: base, heightenedRank, source });
                                            return launch && (
                                                <button
                                                    type="button" className="spell-cast-btn spell-summon-btn"
                                                    onClick={e => { e.stopPropagation(); onInnateSummonChange(itemGrantKey ? { ...launch, itemGrantKey } : launch); }}
                                                    title={t('summon.castTitle')}
                                                >
                                                    {t('summon.cast')}
                                                </button>
                                            );
                                        })()}
                                    </span>
                                    {/* Spell Trickster: a full-width line under the row, at the rank this row casts the spell at */}
                                    <SpellModificationSelect character={character} spell={spell} rank={damageRank} onCharacterUpdate={onCharacterUpdate} />
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : itemSpellRows.length === 0 && brokenWandActions.length === 0 && !hasStaves ? (
                <div className="empty-innate-state">
                    <p>{t('builder.noInnateSpells') || 'No innate spells yet.'}</p>
                </div>
            ) : null}

            {/* Chromatic Armor Burst after the wand broke: the action is the armor wearer's, so it stays (reduced row, no cast button) */}
            {itemSpellRows.length === 0 && brokenWandActions.length > 0 && (
                <div className="spell-level-group item-granted-spells">
                    <h4>{t('spells.itemGranted') || 'Granted by items'}</h4>
                    <div className="spell-rows">{brokenWandRows}</div>
                </div>
            )}

            {itemSpellRows.length > 0 && (
                <div className="spell-level-group item-granted-spells">
                    <h4>{t('spells.itemGranted') || 'Granted by items'}</h4>
                    {/* The rows with no numbers of their own are cast with the caster's spell attack and DC (GM Core, «Casting Spells from a Wand»): written here
                        whenever the tab does not already show them in the panel header, so the dice window never rolls a number the tab does not write */}
                    {/* The caster's numbers are for the rows the character casts with them: not for a row that cannot be cast, nor one tricked (those write their own numbers) */}
                    {/* A constant row (Forgotten Shell: Veil of Privacy) is never cast: it does not call for the caster's numbers */}
                    {showsItemCasterStats(character, itemSpellRows.filter(r => r.frequency !== 'constant' && (!r.access || (r.access.canCast && !r.access.trick))), !showInnateStrip && !hasClassSpellcasting) && (() => {
                        const st = getSpellcastingStats(character);
                        return (
                            <div className="stat-breakdown innate-stats-strip item-stats-strip">
                                <span>{t('spells.itemGranted') || 'Granted by items'}</span>
                                <span className="separator">|</span>
                                <span>{abilityAbbrev(st.keyAbility, t)} {formatModifier(st.keyMod)}</span>
                                <span className="separator">|</span>
                                <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(st.spellAttack)}</span>
                                <span className="separator">|</span>
                                <span>{t('stats.spellDC') || 'Spell DC'} {st.spellDC}</span>
                                <span className="separator">|</span>
                                <span>{t(`proficiency.${st.proficiency}`)}</span>
                            </div>
                        );
                    })()}
                    <div className="spell-rows">
                        {itemSpellRows.map(({ spell: base, rank, itemId, itemName, itemNameIt, note, noteIt, spellId, castItemKey, useKey, castsLeft, maxCasts, frequency, rankPool, wand, wandRolls, wandAction, scroll, access, useFromFormTab, consumed, useFromSummonPicker, noRolls }) => {
                            // Items cast their spell at a fixed rank (Greater Primeval Mistletoe: rank 6). A cantrip registered with rank 0
                            // heightens with the character level; one whose item states a rank (Dawnlight) stays there, like a focus spell
                            const fixedRank = base.rank === 0 ? rank || undefined : rank;
                            const ownRank = !!fixedRank && (base.rank === 0 || base.traits.includes('focus'));
                            const spell = ownRank ? getFixedRankSpell(base, fixedRank!) : fixedRank && fixedRank > base.rank ? getHeightenedDisplay(base, fixedRank) : base;
                            const { isUnlimited, left } = getItemUsesDisplay({ castsLeft, maxCasts });
                            // Always on while the item is invested (Third Eye: Detect Magic): nothing to cast or count
                            const isConstantRow = frequency === 'constant';
                            const freqKey = rankPool ? 'itemSpell.frequency.rankPool' : itemFrequencyLabelKey(frequency, maxCasts);
                            const freqLabel = freqKey ? t(freqKey).replace('{n}', String(maxCasts)) : '';
                            // Ring of Spell Turning: the rank chosen to reflect, at most what is left (an attempt over the limit fails and spends nothing)
                            const poolKey = `${castItemKey}|${spellId}`;
                            const poolRank = rankPool ? Math.min(poolRanks[poolKey] ?? 1, Math.max(1, castsLeft ?? 1)) : 1;
                            const sourceName = language === 'it' && itemNameIt ? itemNameIt : itemName;
                            // Own actions state per item row (same spell from another item or the innate row never shares it)
                            const itemVariantKey = useKey ? `item:${itemId}:${useKey}` : `item:${itemId}`;
                            const itemVariant = getRowSpellVariant(spell, variantActions, 'other', getVariantCastRank(spell, character.level || 1, fixedRank), itemVariantKey);
                            // The numbers the item prints (Gate Attenuator, Troubadour's Cap) or the innate ones (Hunter's Brooch): the ones its dice window rolls
                            const printedStats = getItemRowStats(character, itemId, base.id);
                            const itemKeyMod = printedStats?.keyMod ?? keyMod;
                            const itemDamageText = itemVariant
                                ? spellDamageDisplay(spell, applySpellcastingModifier(itemVariant.damage, itemKeyMod), fixedRank, itemVariant.extraHealing ? ` (+${itemVariant.extraHealing} ${t('spell.healing')})` : '') || '—'
                                : spellDamageDisplay(spell, applySpellcastingModifier(getDisplayedSpellDamage(spell, character.level || 1), itemKeyMod), fixedRank) || '—';
                            // Wands and scrolls: «it must be on your spell list» (GM Core), or Trick Magic Item (utils/itemSpellAccess.ts)
                            const cannotCast = !!access && !access.canCast;
                            const accessReason = !access || access.canCast ? '' : access.status === 'no-list' ? t('itemSpell.status.no-list') : access.status === 'trick-needed' ? '' : t(`staff.status.${access.status}`);
                            const blocked = cannotCast ? (accessReason || t('staff.status.trick-needed')) : '';
                            const rowNote = (language === 'it' ? noteIt : note) || '';
                            // The detail opened from this row carries what only the row knows (read by SpellsPanel): the item's note, since a `title`
                            // does not open on touch, and the area a Wand of Widening gives (at the table the area is read there)
                            const detailSpell = {
                                ...spell,
                                rowKeyMod: itemKeyMod,
                                ...(rowNote ? { itemNote: { source: sourceName, text: rowNote } } : {}),
                                ...(wand?.kind === 'widening' ? { wideningWand: itemName } : {}),
                            } as LoadedSpell;
                            return (
                            <div key={`${itemId}-${base.id}-${rank ?? ''}-${castItemKey ?? ''}-${useKey ?? ''}`} className="spell-row" onClick={(e) => onViewSpellDetails(detailSpell, e)}>
                                <span className="spell-row-name">
                                    <span className="spell-name-text" title={rowNote}>
                                        {getName(spell)}{spell !== base && fixedRank !== base.rank ? ` (${fixedRank})` : ''}
                                        <small className="custom-item-hint"> · {sourceName}</small>
                                        {(isRestoredByHand(frequency) || rankPool) && <small className="custom-item-hint" data-testid="item-spell-frequency"> · {freqLabel}</small>}
                                        {accessReason && <small className="custom-item-hint" data-testid="item-spell-reason"> · {accessReason}</small>}
                                        {access?.trick && <small className="custom-item-hint" data-testid="item-trick-line"> · {trickLineText(t, language, access.trick)}</small>}
                                        {access?.trick?.ready && access.stats && (
                                            <small className="custom-item-hint item-row-stats" data-testid="item-trick-numbers" title={t('itemSpell.trickNumbers')}>
                                                {' · '}<span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(access.stats.spellAttack)}</span>{' · '}<span>{t('stats.spellDC') || 'Spell DC'} {access.stats.spellDC}</span>
                                            </small>
                                        )}
                                        {printedStats && (
                                            <small className="custom-item-hint item-row-stats">
                                                {printedStats.attack !== undefined && <> · <span>{t('stats.spellAttack') || 'Spell Attack'} {formatModifier(printedStats.attack)}</span></>}
                                                {' · '}<span>{t('stats.spellDC') || 'Spell DC'} {printedStats.dc}</span>
                                            </small>
                                        )}
                                    </span>
                                </span>
                                {/* Wand of Widening: «the activation takes 2 actions if the spell normally takes 1 to cast, or 3 if the spell normally takes 2» */}
                                <span className="spell-row-actions">{renderSpellActionIcon(wand?.kind === 'widening' ? String(wideningActions(spell.castTime) ?? spell.castTime) : spell.castTime, language)}</span>
                                <span className="spell-row-duration" data-label={t('spell.duration')}>{localizeSpellDuration(spell.duration, language) || '—'}</span>
                                <span className="spell-row-range" data-label={t('spell.range')}>{localizeSpellRange(spell.range, language) || '—'}</span>
                                <span className="spell-row-damage" data-label={spellDamageCellLabel(spell, itemDamageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })} title={spellDamageCellTitle(spell, itemDamageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })}>
                                    {itemVariant && (
                                        <SpellVariantSelect
                                            value={variantActions[spellVariantKey(spell.id, 'other', itemVariantKey)] || 1}
                                            max={getVariantMaxActions(spell)}
                                            onChange={n => onVariantActionsChange(prev => ({ ...prev, [spellVariantKey(spell.id, 'other', itemVariantKey)]: n }))}
                                        />
                                    )}
                                    <DamageFormula text={summarizeDamageCell(itemDamageText, t)} language={language} persistentWords />
                                </span>
                                <span className="spell-row-area" data-label={t('spell.area')}>{renderShapedArea(character, spell, language, t, 'item', itemVariant ? variantActions[spellVariantKey(spell.id, 'other', itemVariantKey)] || 1 : undefined, wand?.kind === 'widening' ? itemName : undefined)}</span>
                                <span className="spell-row-uses" data-label={t('spell.uses')}>
                                    <span title={freqLabel || undefined}>{isConstantRow ? t('customItem.spellFrequency.constant') : isUnlimited ? '∞' : `${left}/${maxCasts}`}</span>
                                </span>
                                <span className="spell-row-cast spell-row-cast-tail">
                                    {rankPool && castItemKey && left > 0 && (
                                        <select
                                            data-testid="item-rank-pool"
                                            aria-label={t('itemSpell.rankPoolPick')}
                                            title={t('itemSpell.rankPoolPick')}
                                            value={poolRank}
                                            onClick={e => e.stopPropagation()}
                                            onChange={e => setPoolRanks(prev => ({ ...prev, [poolKey]: Number(e.target.value) }))}
                                        >
                                            {Array.from({ length: Math.min(10, left) }, (_, i) => i + 1).map(n => <option key={n} value={n}>{t('itemSpell.rankPoolOption').replace('{n}', String(n))}</option>)}
                                        </select>
                                    )}
                                    {/* A scroll or consumable with a battle form is used up where the form is taken: no second Cast here */}
                                    {isConstantRow ? null : useFromFormTab && !cannotCast ? <small className="custom-item-hint" data-testid="item-spell-use-from-tab">{t('battleForm.useFromTab')}</small> : useFromSummonPicker && !cannotCast ? <small className="custom-item-hint" data-testid="item-spell-use-from-summon">{t('itemSpell.useFromSummon')}</small> : <button
                                        className={`spell-cast-btn innate-spell ${(left <= 0 && !isUnlimited) || cannotCast ? 'disabled' : ''}`}
                                        data-testid="item-spell-cast"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            // Spends the item's use (if limited) and consumes the armed generic spellshape: one update
                                            const afterCast = consumeArmedSpellshape(castItemKey && !isUnlimited ? spendItemGrantedSpell(character, castItemKey, spellId, useKey ?? spellId, poolRank) : character, spell, 'item', fixedRank);
                                            if (afterCast !== character) onCharacterUpdate(afterCast);
                                            // Tricked wand / scroll: the spell attack and DC of Trick Magic Item (level as proficiency), only in the dice window, never saved
                                            if (!noRolls && spellNeedsRoll(spell, fixedRank)) openDiceBoxForSpellAs(afterCast, spell, e, fixedRank, 'other', undefined, itemVariantKey, access?.stats);
                                        }}
                                        disabled={(left <= 0 && !isUnlimited) || cannotCast}
                                        title={cannotCast ? blocked : left > 0 || isUnlimited ? (scroll ? t('scroll.castHint') : consumed ? t('itemSpell.useConsumeHint') : (t('actions.castInnateSpell') || 'Cast innate spell')) : (t('spell.noUsesAvailable') || 'No uses available')}
                                    >
                                        {scroll ? t('scroll.castConsume') : consumed ? t('itemSpell.useConsume') : (t('actions.cast') || 'Cast')}
                                    </button>}
                                    {/* The hour (the 30 or 10 minutes, the minute, the round) is kept at the table: the player gives the use back; a one-time use too, after a wrong click */}
                                    {isRestoredByHand(frequency) && left <= 0 && castItemKey && (
                                        <button
                                            type="button"
                                            className="spell-cast-btn innate-spell"
                                            data-testid="item-spell-restore"
                                            aria-label={`${t('spells.shape.restore')}: ${getName(spell)}`}
                                            onClick={(e) => { e.stopPropagation(); onCharacterUpdate(restoreItemGrantedSpell(character, castItemKey, spellId, useKey ?? spellId)); }}
                                        >
                                            {t('spells.shape.restore')}
                                        </button>
                                    )}
                                    {wandRolls && wandRolls.length > 0 && <WandRollButtons wandName={itemName} wandNameIt={itemNameIt} rolls={wandRolls} />}
                                    {wandAction && <WandRollButtons wandName={itemName} wandNameIt={itemNameIt} rolls={wandAction.rolls} action={wandAction} />}
                                    {access?.status === 'trick-needed' && access.trick && castItemKey && (
                                        <TrickButtons spellName={getName(spell)} modifier={access.trick.modifier} testIdPrefix="item-trick" hint={t('itemSpell.trickHint')}
                                            onRecord={outcome => onCharacterUpdate(recordItemSpellTrick(character, castItemKey, spellId, outcome))} />
                                    )}
                                    {access?.trick && (access.trick.ready || access.status === 'trick-failed') && (
                                        <button type="button" className="spell-cast-btn" data-testid="item-trick-end-turn" title={t('staff.endTurnHint')} onClick={e => { e.stopPropagation(); onCharacterUpdate(endTrickTurn(character)); }}>{t('staff.endTurn')}</button>
                                    )}
                                    {wand && castItemKey && (
                                        <WandOverchargeButtons
                                            character={character} castItemKey={castItemKey} wandName={sourceName} spent={left <= 0} overcharged={wand.overcharged} checkPending={wand.checkPending}
                                            onCharacterUpdate={onCharacterUpdate} cannotCast={cannotCast}
                                            onExtraCast={(e, next) => { if (spellNeedsRoll(spell, fixedRank)) openDiceBoxForSpellAs(next, spell, e, fixedRank, 'other', undefined, itemVariantKey, access?.stats); }}
                                        />
                                    )}
                                </span>
                                {/* Spell Trickster: a full-width line under the row, at the rank of the item's spell */}
                                <SpellModificationSelect character={character} spell={spell} rank={fixedRank} onCharacterUpdate={onCharacterUpdate} />
                            </div>
                            );
                        })}
                        {brokenWandRows}
                    </div>
                </div>
            )}

            {/* Staves (GM Core, «Staves»): charges, preparation and one row per spell and rank (utils/staves.ts).
                Always mounted (empty without staves): its summon picker outlives the last staff, to say the item is gone */}
            <StaffSection
                character={character} onCharacterUpdate={onCharacterUpdate} keyMod={keyMod}
                variantActions={variantActions} onVariantActionsChange={onVariantActionsChange}
                getHeightenedDisplay={getHeightenedDisplay} spellDamageDisplay={spellDamageDisplay} spellNeedsRoll={spellNeedsRoll}
                onViewSpellDetails={onViewSpellDetails}
                openDiceBoxForSpellAs={openDiceBoxForSpellAs}
            />

            {/* Outside the innate list: the picker stays when the item of its row, the last one, is removed */}
            {innateSummon && (
                <SummonPickerModal
                    character={character}
                    // The modal's confirm only adds the summoned creature (it spends nothing: the Cast of the innate row does, and consumes the armed generic spellshape)
                    onCharacterUpdate={onCharacterUpdate}
                    onClose={() => onInnateSummonChange(null)}
                    initialSpellSlug={innateSummon.rule.slug}
                    initialRank={innateSummon.rank}
                    fixedElement={innateSummon.element}
                    requiredTraits={innateSummon.requiredTraits}
                    lockRank={innateSummon.rankFixed}
                    lockSpell
                    sourceStillThere={innateSummon.itemGrantKey ? customItemRowStillThere(innateSummon.itemGrantKey) : undefined}
                />
            )}
        </div>
    );
};
