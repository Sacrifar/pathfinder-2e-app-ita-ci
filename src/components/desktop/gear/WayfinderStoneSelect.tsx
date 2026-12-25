import React from 'react';
import type { Character, EquippedItem } from '../../../types/character';
import { useLanguage } from '../../../hooks/useLanguage';
import { getContentNameIt } from '../../../data/translations';
import { itemKey } from '../../../utils/equipmentInstance';
import { activeEquipment } from '../../../utils/grantedItemsActive';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { isAeonStone, resonanceOf, setWayfinderStone, stonesIn, wayfinderOf, wayfinderSlots } from '../../../utils/wayfinderSlots';

interface Props {
    character: Character;
    wayfinder: EquippedItem;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * The aeon stone in each slot of a wayfinder (utils/wayfinderSlots.ts; fix-investiti-2): a menu per slot with the aeon stones of the inventory,
 * and under it whether the resonant power works (not invested, interference). The stone's resonant spells appear in the Innate tab only when it does.
 */
export const WayfinderStoneSelect: React.FC<Props> = ({ character, wayfinder, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const slots = wayfinderSlots(wayfinder);
    if (!slots) return null;
    const equipment = activeEquipment(character.equipment);
    const hostKey = itemKey(wayfinder);
    const inside = stonesIn(equipment, wayfinder);
    const stones = equipment.filter(isAeonStone);
    const nameOf = (name: string) => (language === 'it' ? getContentNameIt('equipment', name) ?? name : name);
    const label = (stone: EquippedItem) => {
        const elsewhere = wayfinderOf(equipment, stone);
        const notes = [elsewhere && itemKey(elsewhere) !== hostKey ? t('wayfinder.inOther') : '', stone.invested ? '' : t('wayfinder.notInvested')].filter(Boolean);
        return `${nameOf(stone.name)}${notes.length ? ` (${notes.join(', ')})` : ''}`;
    };
    return (
        <div className="choice-selector" data-testid="wayfinder-stones">
            {Array.from({ length: slots }, (_, slot) => {
                const current = inside[slot];
                const id = `wayfinder-${hostKey}-${slot}`;
                // a stone already in the other slot of this wayfinder is not offered twice
                const offered = stones.filter(s => s === current || !inside.includes(s));
                return (
                    <React.Fragment key={slot}>
                        <label htmlFor={id}>{slots > 1 ? t('wayfinder.slotN').replace('{n}', String(slot + 1)) : t('wayfinder.slot')}:</label>
                        <select
                            id={id}
                            data-testid="wayfinder-stone-select"
                            value={current ? itemKey(current) : ''}
                            onChange={e => onCharacterUpdate(recalculateCharacter(setWayfinderStone(character, hostKey, current && itemKey(current), e.target.value || undefined)))}
                        >
                            <option value="">{t('wayfinder.none')}</option>
                            {offered.map(s => <option key={itemKey(s)} value={itemKey(s)}>{label(s)}</option>)}
                        </select>
                        {current && <p className="description-text" data-testid="wayfinder-stone-status">{t(`wayfinder.status.${resonanceOf(equipment, current)}`)}</p>}
                    </React.Fragment>
                );
            })}
            <p className="description-text">{stones.length ? t('wayfinder.hint') : t('wayfinder.noStones')}</p>
        </div>
    );
};
