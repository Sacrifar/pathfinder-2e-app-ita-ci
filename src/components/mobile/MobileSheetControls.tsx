import { useRef, useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import { LANGUAGE_NAMES_IT } from '../../utils/characterChoices';
import { getBuffDisplayName } from '../../utils/buffDisplayName';
import { formatBuffDetail } from '../../utils/customBuff';
import { formatDistance } from '../../utils/formatDistance';
import { formatSpeedLine, formatTypedSpeed, hinderingSpeedLabel } from '../../utils/speedLabel';
import { getEquippedArmorPenalties } from '../../utils/inventorArmor';
import { localizeSourceName } from '../../utils/sourceNameLabel';
import { MobileDraftNumberField } from './MobileDraftNumberField';
import { moveInventoryItem } from '../../utils/equipmentOrder';
import { itemKey } from '../../utils/equipmentInstance';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import { shownEquipment } from '../../utils/grantedItemsActive';
import { updateCustomBuff } from '../../utils/mobileSheetUpdates';
import { Icon } from '../common/Icon';
import { countPendingChoices } from '../desktop/levelSections';
import { listMobileBuffCards } from '../../utils/mobileBuffCards';
import { getMaxHpBeforeDrained } from '../../utils/conditionModifiers';
import { getArmedModifiers, subscribeArmedModifiers } from '../../utils/optionalRollStore';
import { getAncestrySizeOptions, getCharacterSize } from '../../utils/recalcMovementSenses';

interface Props {
    character: Character;
    onCharacterUpdate: (next: Character) => void;
}

export function MobileMaxHP({ character, onCharacterUpdate }: Props) {
    const { t } = useLanguage();
    const updateMax = (value: number) => {
        if (!Number.isFinite(value)) return;
        onCharacterUpdate({ ...character, hitPoints: { ...character.hitPoints, maxOverride: Math.max(1, Math.trunc(value)) } });
    };
    return <div className="hp-controls-section custom">
        <MobileDraftNumberField label={t('mobileSheet.baseMaxHP')} value={character.hitPoints.maxOverride ?? getMaxHpBeforeDrained(character)} min={1}
            decreaseLabel={t('mobileSheet.decrease')} increaseLabel={t('mobileSheet.increase')} onChange={updateMax} />
        {character.hitPoints.maxOverride !== undefined && <button type="button" className="hp-btn temp" onClick={() => onCharacterUpdate({ ...character, hitPoints: { ...character.hitPoints, maxOverride: undefined } })}>{t('mobileSheet.resetMaxHP')}</button>}
    </div>;
}

export function MobileBuffCards({ character, onCharacterUpdate, order }: Props & { order?: React.MutableRefObject<string[]> }) {
    const { t, language } = useLanguage();
    const signed = (value: number) => new Intl.NumberFormat(language, { signDisplay: 'always' }).format(value);
    const localOrder = useRef<string[]>([]);
    const buffOrder = order ?? localOrder;
    const armedModifiers = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    // Same list as the desktop active effects: a conditional bonus is an optional roll modifier (ticked above), not a removable buff card.
    const customBuffs = listMobileBuffCards(character.buffs, character.pausedBuffs || [], armedModifiers.map(a => a.id));
    // Active and paused buffs live in separate arrays; keep each card where it first appeared so a toggle never reshuffles the list.
    customBuffs.forEach(({ buff }) => { if (!buffOrder.current.includes(buff.id)) buffOrder.current.push(buff.id); });
    const buffs = [...customBuffs].sort((a, b) => buffOrder.current.indexOf(a.buff.id) - buffOrder.current.indexOf(b.buff.id));
    const numberControl = (label: string, value: number, onChange: (value: number) => void, min = 0, max?: number) => <div className="mobile-number-field">
        <span>{label}</span><span className="mobile-number-controls">
            <button type="button" aria-label={`${t('mobileSheet.decrease')}: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
            <input aria-label={label} type="number" inputMode="numeric" min={min} max={max} value={value} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
            <button type="button" aria-label={`${t('mobileSheet.increase')}: ${label}`} disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>+</button>
        </span>
    </div>;
    return <>
        {buffs.map(({ buff, derived }) => <div className="mobile-buff" key={buff.id}>
            <label><input type="checkbox" disabled={derived} checked={character.buffs.some(entry => entry.id === buff.id)} onChange={() => onCharacterUpdate(updateCustomBuff(character, buff, 'toggle'))} /><span>{getBuffDisplayName(buff, language === 'it' ? 'it' : 'en')} {signed(buff.bonus)}{buff.selector === 'resistance' && <small className="mobile-buff-detail">{formatBuffDetail(buff, t, buff.source)}</small>}{buff.expiry === 'daily' && <small className="mobile-buff-detail">{t('effects.duration.dailyPreparations')}</small>}</span></label>
            {buff.duration !== undefined && numberControl(t('mobileSheet.rounds'), buff.duration, value => { if (Number.isFinite(value)) onCharacterUpdate(updateCustomBuff(character, buff, 'duration', value)); })}
            {!derived && <button type="button" aria-label={`${t('actions.remove')}: ${getBuffDisplayName(buff, language === 'it' ? 'it' : 'en')}`} onClick={() => onCharacterUpdate(updateCustomBuff(character, buff, 'remove'))}>×</button>}
        </div>)}
    </>;
}

export function MobileInventoryOrder({ character, onCharacterUpdate }: Props) {
    const { t, language } = useLanguage();
    // Same recomposed and numbered names as the rest of the inventory (runes, material, «· 2»)
    const shown = shownEquipment(character.equipment);
    const itemLabels = new Map(getInventoryEntryOptions(shown, language === 'it' ? 'it' : 'en').map(o => [o.value, o.label]));
    const itemLabel = (item: Character['equipment'][number]) => itemLabels.get(itemKey(item)) ?? item.name;
    // The place in the whole inventory: an entry that is not listed is stepped over
    const placeOf = (item: Character['equipment'][number]) => character.equipment.indexOf(item);
    const rows = shown.map((item, index) => (
        <div className="mobile-stat-row" key={itemKey(item)}>
            <span>{itemLabel(item)}</span>
            {([-1, 1] as const).map(direction => <button type="button" key={direction}
                aria-label={`${t(direction < 0 ? 'mobileSheet.moveUp' : 'mobileSheet.moveDown')}: ${itemLabel(item)}`}
                disabled={!shown[index + direction]}
                onClick={() => onCharacterUpdate({ ...character, equipment: moveInventoryItem(character.equipment, placeOf(item), placeOf(shown[index + direction])) })}>
                {direction < 0 ? '\u2191' : '\u2193'}
            </button>)}
        </div>
    ));
    return <details className="mobile-inventory-order">
        <summary>{t('mobileSheet.inventoryOrder')}</summary>
        {rows}
    </details>;
}

export function MobilePendingChoices({ character, sections, onClick, hint }: {
    hint?: string;
    character: Character; sections: Parameters<typeof countPendingChoices>[0]; onClick: () => void;
}) {
    const { t } = useLanguage();
    const pendingChoices = countPendingChoices(sections, character.level);
    if (!pendingChoices) return null;
    return <button type="button" className="mobile-wide-button mobile-pending-choices" title={hint ?? t('builder.choicesToMakeHint')} onClick={onClick}>
        <Icon name="warning" className="mobile-flag-icon" /> {pendingChoices === 1 ? t('builder.choicesToMakeOne') : t('builder.choicesToMakeMany').replace('{count}', String(pendingChoices))}
    </button>;
}

export function MobileProfileStats({ character, onCharacterUpdate }: Props) {
    const { t, language } = useLanguage();
    const characterSize = getCharacterSize(character);
    const sizeLabel = t(`pets.size.${characterSize.toLowerCase()}`);
    const ancestrySizeOptions = getAncestrySizeOptions(character.ancestryId);
    const dist = (feet: number) => formatDistance(feet, language);
    const tr = (key: string, fallback: string) => { const value = t(key); return value === key ? fallback : value; };
    const hindering = hinderingSpeedLabel(getEquippedArmorPenalties(character).hinderingPenalty, language);
    const situationalSpeeds = (character.conditionalSpeeds || []).map(entry => `${formatTypedSpeed(entry.type, entry.value, t, language)} (${localizeSourceName(entry.source, language)})`);
    const senseText = (detail: { type: string; acuity?: string; range?: number }) => {
        const extra = [detail.acuity ? tr(`senses.acuity.${detail.acuity}`, detail.acuity) : '', detail.range ? dist(detail.range) : ''].filter(Boolean).join(' ');
        return `${tr(`senses.${detail.type}`, detail.type)}${extra ? ` (${extra})` : ''}`;
    };
    const senseDetails = character.senseDetails;
    const senseLines = senseDetails ? senseDetails.filter(detail => !detail.conditional).map(senseText) : (character.senses || []).map(sense => tr(`senses.${sense}`, sense));
    const situationalSenses = (senseDetails || []).filter(detail => detail.conditional).map(detail => `${senseText(detail)} (${localizeSourceName(detail.source, language)})`);
    return <dl className="mobile-profile-stats">
        <dt>{t('builder.xp')}</dt><dd>{character.xp ?? 0}</dd>
        <dt>{t('stats.size')}</dt><dd>{ancestrySizeOptions.length > 1
            ? <select aria-label={t('stats.size')} value={character.ancestrySize || characterSize} onChange={event => onCharacterUpdate({ ...character, ancestrySize: event.currentTarget.value as Character['ancestrySize'] })}>{ancestrySizeOptions.map(size => <option value={size} key={size}>{t(`pets.size.${size.toLowerCase()}`)}</option>)}</select>
            : sizeLabel}</dd>
        <dt>{t('stats.speed')}</dt><dd>{formatSpeedLine(character.speed.land, character.speed, t, language)}
            {hindering && <small> · {hindering}</small>}
            {situationalSpeeds.length > 0 && <small className="mobile-situational"> {t('stats.situational')}: {situationalSpeeds.join(', ')}</small>}</dd>
        <dt>{t('stats.senses')}</dt><dd>{senseLines.join(', ') || '—'}{situationalSenses.length > 0 && <small className="mobile-situational"> {t('stats.situational')}: {situationalSenses.join(', ')}</small>}</dd>
        <dt>{t('stats.languages')}</dt><dd>{character.languages?.map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l).join(', ') || '—'}</dd>
    </dl>;
}
