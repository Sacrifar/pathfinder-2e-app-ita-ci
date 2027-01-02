import React from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { formatResolvedSpellDamage, getSpellDamageRank, resolveSpellDamage } from '../../utils/spellRollModifiers';
import { withPersistentBonuses } from '../../utils/persistentDamageBonus';
import { getQiSpellDamageTypes, getChosenQiDamageType, applyQiDamageType, setQiSpellDamageType, qiDamageTypeLabel } from '../../utils/qiSpellDamageTypes';
import { spellDamageCellLabel, spellDamageCellTitle, stripHealingUntyped } from '../../utils/spellHealingLabel';
import { getSpellTextCell, summarizeDamageCell } from './spells/spellTextRollFormulas';
import { getDisplayedSpellDamage } from '../../utils/spellDisplayDamage';
import { localizeSpellRange, localizeSpellDamage, applySpellcastingModifier } from '../../utils/spellText';
import { SpellDuration } from './spells/SpellDuration';
import { Character } from '../../types';
import { LoadedSpell } from '../../data/pf2e-loader';
import { hasActionVariants, getSpellVariant, getVariantCastRank, getVariantMaxActions } from '../../utils/spellVariants';
import { spellVariantKey } from '../../utils/spellVariantKey';
import { SpellVariantSelect } from './SpellVariantSelect';
import { getBardMuseSpell } from '../../data/classGrantedSpells';
import { getFocusSpellStats, spellRowTraditionMismatch, spellRowTradition } from '../../utils/spellPanelStats';
import { renderSpellActionIcon } from './spellActionIcon';
import { Icon } from '../common/Icon';
import { DamageFormula } from '../common/DamageFormula';
import {
    getAvailableHeightenedLevels,
    getMaxCastRank,
    hasRepertoireSlot,
    getAutoHeightenedSpellData,
    getAutoHeightenRank,
    canSpellBeHeightened,
    isSignatureSpell,
} from '../../utils/spellHeightening';
import { isFacelessTricksterSpell } from '../../utils/facelessTrickster';
import { getSignatureRefusal, type SignatureRefusal } from '../../utils/signatureSpellRules';
import { hasUltimatePolymath } from '../../utils/ultimatePolymath';
import { isSacredPick } from '../../utils/sacredSpells';
import { getDeepLoreSpellsForRepertoire } from '../../utils/deepLore';
import { polymathPreparation } from '../../utils/esotericPolymath';
import { isArcaneLoan } from '../../utils/sorcererEvolutions';
import { isReanimatorSignature } from '../../utils/reanimatorFeats';
import { clearPreparedSlot, castPreparedSlot, restorePreparedSlot, isPreparedCaster, getPreparationSource } from '../../utils/preparedSlots';
import { applySpellshapesOnCast } from '../../utils/spellshapeBar';
import { castRestrictedSlotOf } from '../../utils/spellsPanelState';
import { applySpellshapeDamageType } from '../../utils/spellshapeEffects';
import { renderShapedArea } from './spellshapeAreaCell';
import { hasBloodragerRageTrait } from '../../utils/bloodragerSpellFeatures';
import { getSummonRuleForSpell } from '../../utils/summonRules';
import { getSummonSourceSlugs, getSummonSpellSources } from '../../utils/summonSources';
import { SummonPickerModal } from './SummonPickerModal';
import { SpellModificationSelect } from './SpellModificationSelect';
import { getAbilityModifier } from '../../utils/abilityModifier';


/** SpellsPanel callbacks used by a row (made stable by useLatestHandlers, so rows can be memoized). */
export interface SpellRowHandlers {
    handleViewSpellDetails: (spell: LoadedSpell, event: React.SyntheticEvent) => void;
    handleOpenDiceBoxForSpell: (spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number) => void;
    handleConsumeFocusPoint: (event: React.MouseEvent, spell?: LoadedSpell) => void;
    handleConsumeSpellSlot: (spellRank: number, event: React.MouseEvent, spell?: LoadedSpell) => void;
    handleRemoveHeightenedVersion: (spellId: string, heightenedLevel: number, event: React.MouseEvent) => void;
    handleRemoveSpell: (spellId: string, event: React.MouseEvent) => void;
    handleToggleSignatureSpell: (spellId: string, event: React.MouseEvent | React.ChangeEvent<HTMLInputElement>) => void;
    handleAddHeightenedVersion: (spellId: string, heightenedLevel: number) => void;
    getKnownHeightenedLevels: (spellId: string) => number[];
    onCharacterUpdate: (character: Character) => void;
    setVariantActions: React.Dispatch<React.SetStateAction<Record<string, number>>>;
    setBrowserSlotRank: React.Dispatch<React.SetStateAction<number | null>>;
    setRankFilter: React.Dispatch<React.SetStateAction<number | 'all'>>;
    setShowBrowser: React.Dispatch<React.SetStateAction<boolean>>;
}

/** Suggerimento della casella «distintivo» disabilitata, per motivo del rifiuto */
const SIGNATURE_REFUSAL_KEY: Record<SignatureRefusal, string> = {
    total: 'spell.signatureLimitReached',
    rank: 'spell.signatureRankTaken',
    extra: 'spell.signatureRankLimit',
    locked: 'spell.signatureRankLocked',
};

interface SpellRowProps {
    repertoireEntry?: { spell: LoadedSpell; placed?: number; learned: ReadonlySet<number> };
    fullRanks?: ReadonlySet<number>;
    spell: LoadedSpell | null;
    isPlaceholder?: boolean;
    heightenedLevel?: number;
    slotRank?: number;
    // Prepared slot of the row (rank, index, expended), as primitives so the memo comparison holds
    prepRank?: number;
    prepIndex?: number;
    prepExpended?: boolean;
    /** Riga di uno slot ristretto (Fonte divina…): indice in `spellcasting.restrictedSlots`; si lancia da lì e non si rimuove né si potenzia */
    restrictedIndex?: number;
    character: Character;
    spellcasting: NonNullable<Character['spellcasting']>;
    focusSpells: LoadedSpell[];
    variantActions: Record<string, number>;
    canMakeSignature: (spellId: string) => boolean;
    handlers: SpellRowHandlers;
}

// Render a spell row in Pathbuilder style
export const SpellRow = React.memo(function SpellRow({
    fullRanks,
    repertoireEntry,
    spell,
    isPlaceholder = false,
    heightenedLevel,
    slotRank,
    prepRank,
    prepIndex,
    prepExpended,
    restrictedIndex,
    character,
    spellcasting,
    focusSpells,
    variantActions,
    canMakeSignature,
    handlers,
}: SpellRowProps) {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const {
        handleViewSpellDetails, handleOpenDiceBoxForSpell, handleConsumeFocusPoint, handleConsumeSpellSlot,
        handleRemoveHeightenedVersion, handleRemoveSpell, handleToggleSignatureSpell, handleAddHeightenedVersion,
        getKnownHeightenedLevels, onCharacterUpdate, setVariantActions, setBrowserSlotRank, setRankFilter, setShowBrowser,
    } = handlers;
    const prep = prepRank !== undefined && prepIndex !== undefined ? { rank: prepRank, index: prepIndex, expended: !!prepExpended } : undefined;
    const [showSummonPicker, setShowSummonPicker] = React.useState(false);


    // Handle placeholder rendering first to avoid null access errors
    if (isPlaceholder || !spell) {
        return (
            <div className="spell-row placeholder" onClick={() => {
                if (slotRank && slotRank > 0) {
                    setBrowserSlotRank(slotRank);
                    // Spontaneous repertoire slots hold a spell of exactly that rank; prepared slots accept lower ranks too
                    setRankFilter(spellcasting.spellcastingType === 'spontaneous' ? slotRank : 'all');
                }
                setShowBrowser(true);
            }}>
                <span className="spell-row-name">{t('spell.notSelected') || 'Not Selected'}</span>
                <span className="spell-row-actions">—</span>
                <span className="spell-row-duration">—</span>
                <span className="spell-row-range">—</span>
                <span className="spell-row-damage">—</span>
                <span className="spell-row-area">—</span>
                <span className="spell-row-cast"></span>
                <span></span>
                <span className="spell-row-signature"></span>
                <span className="spell-row-heightened"></span>
            </div>
        );
    }

    const museSpellId = getBardMuseSpell(character);
    const isMuseSpell = spell.id === museSpellId;
    // Faceless Trickster: granted spells that sit outside the repertoire choices can't be removed or un-signed (a copy the player learned normally stays removable)
    const facelessSpell = isFacelessTricksterSpell(character, spell.id);
    const isFacelessGrant = facelessSpell && !spellcasting.knownSpells.includes(spell.id);
    // Sacred Spells: come sopra, il sacro scelto nel talento si cambia dal planner e non da qui
    const sacredPick = isSacredPick(character, spell.id);
    const isSacredGrant = sacredPick && !spellcasting.knownSpells.includes(spell.id);
    const preparation = polymathPreparation(character, spell.id);
    const borrowed = preparation?.isInRepertoire === false || !!spell.spelldrinker;
    const arcaneLoan = isArcaneLoan(character, spell.id);
    const isLockedSpell = isMuseSpell || isFacelessGrant || isSacredGrant || borrowed;
    // Deep Lore owns the base, not its signature choice or separately learned heightened versions.
    const deepLoreBase = !!character.spellbook?.deepLore && getDeepLoreSpellsForRepertoire(character).includes(spell.id);
    const lockLabel = spell.spelldrinker ? t('spell.spelldrinker') : borrowed ? t('esotericPolymath.title') : isMuseSpell ? t('ui.grantedByMuse') : isSacredGrant ? t('ui.grantedBySacredSpells') : t('ui.grantedByFacelessTrickster');
    const isCantrip = spell.rank === 0;
    // Summon spells that pick a creature from the archive get a "Summon…" button next to Cast
    // ... but only when the character can really cast it (prepared, in the repertoire, focus, from an item): a spell only in the spellbook can't summon
    const summonRuleOfSpell = getSummonRuleForSpell(spell);
    const summonRule = summonRuleOfSpell && getSummonSourceSlugs(getSummonSpellSources(character)).includes(summonRuleOfSpell.slug) ? summonRuleOfSpell : undefined;
    const restricted = restrictedIndex !== undefined ? spellcasting.restrictedSlots?.[restrictedIndex] : undefined;
    // Check if this is a focus spell (from focusSpells array)
    const isFocusSpell = !restricted && focusSpells.some(fs => fs?.id === spell.id);
    // Archetype casting: a spell picked under another dedication tradition stays but is flagged. SR17: the tradition is the one of the
    // row's source (a focus spell reads the source that grants it), not the single spellcasting block.
    const traditionMismatch = spellRowTraditionMismatch(character, spell, isFocusSpell);
    const rowTradition = spellRowTradition(character, spell.id, isFocusSpell);
    const isSignature = isSignatureSpell(character, spell.id);
    // La firma del Rianimatore viene dal talento: la casella resta spuntata e non si tocca
    const isReanimatorGrant = isReanimatorSignature(character, spell.id);
    // La stella include i preparativi di oggi. La casella mostra solo concessioni permanenti e scelte salvate.
    const savedSignature = !!spellcasting.signatureSpells?.includes(spell.id);
    // Se la scelta precede la concessione si può ancora liberare il posto, poi resta la firma del talento.
    const fixedSignature = isReanimatorGrant || (!savedSignature && (facelessSpell || sacredPick));
    const signatureChecked = fixedSignature || savedSignature;
    // Un prestito dal libro è lanciabile oggi, ma non fa parte del repertorio.
    const signatureRow = !borrowed && !arcaneLoan && !restricted && !isCantrip && spellcasting.spellcastingType === 'spontaneous' && !hasUltimatePolymath(character);
    const canChoose = signatureRow && !signatureChecked && canMakeSignature(spell.id);
    const suspended = signatureRow && savedSignature && !isSignature ? t('spell.signatureInactive') : '';
    // Le scelte libere mantengono il suggerimento sul limite anche a posti esauriti.
    const granted = isLockedSpell || deepLoreBase || spellcasting.grantedSpells?.includes(spell.id);
    const knownHeightenedLevels = getKnownHeightenedLevels(spell.id);
    const original = repertoireEntry?.spell ?? spell;
    const selectorRow = !heightenedLevel || (repertoireEntry && heightenedLevel === Math.min(...repertoireEntry.learned));
    const canBeHeightened = selectorRow && canSpellBeHeightened(original);
    const availableHeightenedLevels = canBeHeightened
        ? getAvailableHeightenedLevels(original, character.level || 1, knownHeightenedLevels, getMaxCastRank(character, original))
            .filter(rank => !repertoireEntry?.learned.has(rank) && !fullRanks?.has(rank) && hasRepertoireSlot(character, original, rank))
        : [];

    // Shield cantrip has no damage: show its Hardness (5, +5 per two ranks)
    const shieldHardness = isCantrip && spell.name === 'Shield'
        ? `${t('ui.hardness')} ${5 * (1 + Math.floor((getAutoHeightenRank(character.level || 1) - 1) / 2))}`
        : null;

    // Spells scaling with the number of actions spent (Force Barrage, Heal, Harm, Heal Animal)
    const variant = hasActionVariants(spell)
        ? getSpellVariant(spell, variantActions[spellVariantKey(spell.id)] || 1, getVariantCastRank(spell, character.level || 1, heightenedLevel))
        : null;

    // Damage column: same function as the roll (resolveSpellDamage): damage buffs + Unleash Psyche in one status pool,
    // and for "damage + healing" spells (Heal, Harm...) the healing without the damage bonuses next to the damage
    const damageRank = getSpellDamageRank(character, isFocusSpell ? { ...spell, traits: [...spell.traits, 'focus'] } : spell, heightenedLevel);
    // Spiritual Secret (lot 4): a Witch's class spell cast with it shows its damage as spirit (the type only; the healing branch stays)
    const showFormula = (f: string) => stripHealingUntyped(spell, localizeSpellDamage(f, language));
    const showDamage = (formula: string | null | undefined, healingNote = ''): string => {
        // (a spell with no `damage` in the data rolls what its text says: the cell says the same, not «—»)
        const textCell = formula ? undefined : getSpellTextCell(character, spell, damageRank, { show: showFormula, labels: { damage: t('spell.damage'), healing: t('spell.healingLabel') }, shape: { classSpell: true } });
        if (textCell) return textCell;
        const resolved = resolveSpellDamage(character, spell, formula, damageRank);
        const typed = { ...resolved, damage: applySpellshapeDamageType(character, spell, withPersistentBonuses(character, resolved.damage), { classSpell: true }) };
        return formatResolvedSpellDamage(typed, showFormula, t('spell.damage'), healingNote, t('spell.healingLabel'));
    };

    // Check if spell slot available for this rank (for regular spells)
    const slotData = spellcasting.spellSlots[spell.rank];
    const hasSlotAvailable = restricted ? restricted.used < restricted.max
        : prep ? !prep.expended : (isCantrip || (slotData && slotData.used < slotData.max));

    // Check if focus point available (for focus spells). A focus cantrip (composition, link, grave, hex cantrip) costs none
    const spendsFocusPoint = isFocusSpell && !isCantrip;
    const hasFocusPointAvailable = spellcasting.focusPool && spellcasting.focusPool.current > 0;

    // Text of the damage cell (the select of the variant / Qi type sits next to it) and its tooltip «Damage: …», same wording as the Damage buttons of the dice window
    const qiTypes = variant ? [] : getQiSpellDamageTypes(character, spell.name);
    const qiType = qiTypes.length > 1 ? getChosenQiDamageType(character, spell.name) : undefined;
    let damageText: string;
    if (variant) {
        damageText = showDamage(variant.damage, variant.extraHealing ? ` (+${variant.extraHealing} ${t('spell.healing')})` : '');
    } else {
        // Stessa regola del tiro (getDisplayedSpellDamage): trucchetti e incantesimi con tratto «focus» si alzano da soli a metà livello,
        // anche se la riga non è nell'elenco dei focus (es. Guarire Animale messa in uno slot); uno già alzato a un rango esplicito no.
        const baseDamage = isCantrip || isFocusSpell ? getAutoHeightenedSpellData(spell, character.level || 1).damage : getDisplayedSpellDamage(spell, character.level || 1, heightenedLevel);
        if (qiType) {
            damageText = baseDamage ? showDamage(applyQiDamageType(baseDamage, qiType)) : '';
        } else {
            // A "0" initial partial is the spellcasting modifier (Ancient Dust): show the modifier, not 0
            // A focus spell reads the attribute of its source (Lay on Hands: Charisma), the other rows the block's
            const keyMod = isFocusSpell
                ? getFocusSpellStats(character, spell.id).keyMod
                : getAbilityModifier(character.abilityScores[spellcasting.keyAbility]);
            damageText = showDamage(applySpellcastingModifier(baseDamage, keyMod)) || shieldHardness || '—';
        }
    }
    // Name of the spell cell for the title and the accessible name (same string: one announcement), with the labels of the icons it carries
    const freeRank = repertoireEntry && !repertoireEntry.learned.has(spell.rank);
    const protectedByDeepLore = deepLoreBase && (!heightenedLevel || isSignature);
    const nameLabel = [`${getName(spell)} — ${t('actions.viewSpellDetails') || 'View spell details'}`,
        isLockedSpell ? lockLabel : '',
        protectedByDeepLore ? t('grantedItem.grantedBy').replace('{source}', t('deepLore.title')) : '',
        traditionMismatch ? t('spells.traditionMismatch') : '',
        isSignature ? t('ui.signatureSpell') : suspended,
        hasBloodragerRageTrait(character, spell.id) ? t('bloodrager.rageTraitBadge') : ''].filter(Boolean).join('. ');
    // La durezza di Scudo non e' un danno: nessun «Danni: Durezza 5»
    const damageCellTitle = damageText === shieldHardness ? undefined : spellDamageCellTitle(spell, damageText,{ damage: t('spell.damage'), healing: t('spell.healingLabel') });

    return (
        <React.Fragment>
            <div className={`spell-row ${isLockedSpell ? 'locked-spell' : ''} ${prep?.expended ? 'expended' : ''}`}>
                {/* Spell name - click to view description */}
                <span
                    className="spell-row-name clickable"
                    onClick={(e) => handleViewSpellDetails(spell, e)}
                    // Ruolo di pulsante + tastiera: senza ruolo l'aria-label su uno span non verrebbe letto (RK-37)
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); handleViewSpellDetails(spell, e); } }}
                    // La cella del nome tiene l'ellissi (CSS-MAPPA: niente testo lungo a capo qui): il nome intero sta nel title e nel nome accessibile, STESSA stringa
                    // (con le etichette delle icone che l'aria-label del pulsante altrimenti coprirebbe: bloccato, tradizione, distintivo, furia): niente doppio annuncio
                    title={nameLabel}
                    aria-label={nameLabel}
                >
                    <span className="spell-name-text">{getName(spell)}</span>
                    {suspended && <small className="custom-item-hint">{suspended}</small>}
                    {isLockedSpell && <span className="locked-icon" title={lockLabel}><Icon name="lock" label={lockLabel} /></span>}
                    {traditionMismatch && (
                        <span className="locked-icon" title={`${t('spells.traditionMismatch')}: ${t('traditions.' + rowTradition) || rowTradition}`}> <Icon name="warning" label={t('spells.traditionMismatch')} /></span>
                    )}
                    {isSignature && <span className="signature-icon" title={t('ui.signatureSpell')}><Icon name="star" label={t('ui.signatureSpell')} /></span>}
                    {hasBloodragerRageTrait(character, spell.id) && (
                        <span className="locked-icon" data-testid="spell-rage-trait" title={t('bloodrager.rageTraitBadge')}> <Icon name="blood" />{language === 'it' ? 'furia' : 'rage'}</span>
                    )}
                </span>

                {/* Actions - click to open dicebox */}
                <span
                    className="spell-row-actions clickable"
                    onClick={(e) => handleOpenDiceBoxForSpell(spell, e, heightenedLevel || spell.heightenedLevel)}
                    title={t('actions.openDiceBox') || 'Open dice box'}
                >
                    {renderSpellActionIcon(spell.castTime, language)}
                </span>

                {/* data-label: mobile cards show it before the value (the column headers of the desktop table are hidden there) */}
                <SpellDuration duration={spell.duration} />
                <span className="spell-row-range" data-label={t('spell.range')}>{localizeSpellRange(spell.range, language) || '—'}</span>
                <span className="spell-row-damage" data-label={spellDamageCellLabel(spell, damageText, { damage: t('spell.damage'), healing: t('spell.healingLabel') })} title={damageCellTitle}>
                    {variant && (
                        <SpellVariantSelect
                            value={variantActions[spellVariantKey(spell.id)] || 1}
                            max={getVariantMaxActions(spell)}
                            onChange={n => setVariantActions(prev => ({ ...prev, [spellVariantKey(spell.id)]: n }))}
                        />
                    )}
                    {!variant && qiType && (
                        <select
                            value={qiType}
                            onChange={e => onCharacterUpdate(setQiSpellDamageType(character, spell.name, e.target.value))}
                            onClick={e => e.stopPropagation()}
                            title={t('spell.qiDamageType')}
                            style={{ marginRight: 4 }}
                        >
                            {qiTypes.map(ty => <option key={ty} value={ty}>{qiDamageTypeLabel(ty, language)}</option>)}
                        </select>
                    )}
                    <DamageFormula text={summarizeDamageCell(damageText, t)} language={language} persistentWords />
                </span>
                <span className="spell-row-area" data-label={t('spell.area')}>{renderShapedArea(character, spell, language, t, 'class', variant ? variantActions[spellVariantKey(spell.id)] || 1 : undefined)}</span>

                {/* Cast button - consumes spell slot for regular spells, Focus Point for focus spells */}
                <span className="spell-row-cast">
                    <button
                        className={`spell-cast-btn ${spendsFocusPoint ? 'focus-spell' : ''} ${!hasSlotAvailable && !spendsFocusPoint ? 'disabled' : ''} ${spendsFocusPoint && !hasFocusPointAvailable ? 'disabled' : ''}`}
                        onClick={(e) => {
                            if (restricted) { e.stopPropagation(); const cast = castRestrictedSlotOf(character, restrictedIndex!, spell); if (cast) onCharacterUpdate(cast); return; }
                            if (prep) { e.stopPropagation(); const cast = castPreparedSlot(character, prep.rank, prep.index); onCharacterUpdate(cast === character ? cast : applySpellshapesOnCast(cast, spell, prep.rank)); return; }
                            return spendsFocusPoint ? handleConsumeFocusPoint(e, spell) : handleConsumeSpellSlot(spell.rank, e, spell);
                        }}
                        disabled={spendsFocusPoint ? !hasFocusPointAvailable : !hasSlotAvailable}
                        title={spendsFocusPoint
                            ? (hasFocusPointAvailable
                                ? (t('actions.castFocusSpell') || 'Cast focus spell (1 Focus Point)')
                                : (t('spell.noFocusPointsAvailable') || 'No Focus Points available'))
                            : (isCantrip
                                ? (t('actions.castCantrip') || 'Cast cantrip')
                                : hasSlotAvailable
                                    ? (t('actions.castSpell') || 'Cast spell')
                                    : (t('spell.noSlotsAvailable') || 'No spell slots available'))
                        }
                    >
                        {t('actions.cast') || 'Cast'}
                    </button>
                    {summonRule && (
                        <button
                            type="button" className="spell-cast-btn spell-summon-btn"
                            onClick={e => { e.stopPropagation(); setShowSummonPicker(true); }}
                            title={t('summon.castTitle')}
                        >
                            {t('summon.cast')}
                        </button>
                    )}
                </span>

                {showSummonPicker && summonRule && (
                    <SummonPickerModal
                        character={character}
                        // The modal's confirm only adds the summoned creature (it spends no slot: the Cast next to «Summon…» does, and consumes the armed generic spellshape)
                        onCharacterUpdate={onCharacterUpdate}
                        onClose={() => setShowSummonPicker(false)}
                        initialSpellSlug={summonRule.slug}
                        initialRank={Math.max(summonRule.minRank, restricted?.rank ?? prep?.rank ?? heightenedLevel ?? spell.heightenedLevel ?? spell.rank)}
                    />
                )}

                {/* Restore an expended prepared slot */}
                {prep?.expended && (
                    <button
                        className="spell-restore-btn"
                        onClick={(e) => { e.stopPropagation(); onCharacterUpdate(restorePreparedSlot(character, prep.rank, prep.index)); }}
                        title={t('spell.restoreSlot') || 'Restore this prepared spell'}
                        aria-label={t('spell.restoreSlot') || 'Restore this prepared spell'}
                    >
                        <Icon name="reset" />
                    </button>
                )}

                {/* Remove button */}
                {!isLockedSpell && !arcaneLoan && !restricted && !protectedByDeepLore && !freeRank
                    && !(isCantrip && isPreparedCaster(character) && getPreparationSource(character) === 'book') && (
                    <button
                        className="spell-remove-btn"
                        onClick={(e) => {
                            if (prep) { e.stopPropagation(); onCharacterUpdate(clearPreparedSlot(character, prep.rank, prep.index)); return; }
                            if (heightenedLevel && repertoireEntry?.placed !== heightenedLevel) handleRemoveHeightenedVersion(spell.id, heightenedLevel, e);
                            else handleRemoveSpell(spell.id, e);
                        }}
                        title={t('actions.removeSpell') || 'Remove Spell'}
                        aria-label={t('actions.removeSpell') || 'Remove Spell'}
                    >
                        <Icon name="close" />
                    </button>
                )}

                {/* Signature spell checkbox */}
                {signatureRow && (!granted || signatureChecked || isSignature || canChoose) && (
                    // <label>: tutta l'area del contenitore (24 px su desktop, 44 su mobile) attiva la casella, non solo i 16 px del quadratino
                    <label className="spell-row-signature">
                        <input
                            type="checkbox"
                            aria-label={`${t('spell.signatureSpell')}: ${getName(spell)}`}
                            checked={signatureChecked}
                            data-testid={`signature-${spell.id}`}
                            onChange={(e) => handleToggleSignatureSpell(spell.id, e)}
                            disabled={fixedSignature || (!signatureChecked && !canChoose)}
                            title={isReanimatorGrant
                                ? t('reanimator.signature')
                                : fixedSignature ? t('spell.signatureGranted')
                                : signatureChecked ? t('spell.removeSignature')
                                : canChoose
                                    ? t('spell.makeSignature')
                                    : t(SIGNATURE_REFUSAL_KEY[getSignatureRefusal(character, spell.id) ?? 'total'])
                            }
                        />
                    </label>
                )}

                {/* Heightened versions display/add */}
                {canBeHeightened && !borrowed && !arcaneLoan && !restricted && !isCantrip && spellcasting.spellcastingType === 'spontaneous' && !isSignature && (
                    <span className="spell-row-heightened">
                        <div className="heightened-versions">
                            {knownHeightenedLevels.filter(level => level !== heightenedLevel).map(level => (
                                <span key={level} className="heightened-badge">
                                    {level}
                                    <button
                                        className="heightened-remove"
                                        onClick={(e) => handleRemoveHeightenedVersion(spell.id, level, e)}
                                        title={t('actions.removeHeightened') || 'Remove heightened version'}
                                        aria-label={t('actions.removeHeightened') || 'Remove heightened version'}
                                    >
                                        <Icon name="close" />
                                    </button>
                                </span>
                            ))}
                            {availableHeightenedLevels.length > 0 && (
                                <select
                                    className="heightened-add-select"
                                    onChange={(e) => {
                                        const level = parseInt(e.target.value);
                                        if (level) handleAddHeightenedVersion(spell.id, level);
                                    }}
                                    value=""
                                    title={t('spell.addHeightened') || 'Add heightened version'}
                                >
                                    <option value="">+{t('spell.heightened') || 'Heightened'}</option>
                                    {availableHeightenedLevels.map(level => (
                                        <option key={level} value={level}>{t('spell.rank') || 'Rank'} {level}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </span>
                )}
                {/* Spell Trickster: a full-width line under the row (the name cell cuts long text), at the rank this row casts the spell at */}
                <SpellModificationSelect character={character} spell={spell} rank={damageRank} onCharacterUpdate={onCharacterUpdate} />
            </div>
        </React.Fragment>
    );
});
