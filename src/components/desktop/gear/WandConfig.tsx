import React, { useMemo } from 'react';
import type { Character } from '../../../types';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import { matchesItemKey } from '../../../utils/equipmentInstance';
import { wandInfo, wandSpellOptions } from '../../../utils/wands';
import { namedWandSpell } from '../../../utils/namedWands';
import { getSpells } from '../../../data/pf2e-loader';

interface Props {
    character: Character;
    itemId: string;
    instanceKey: string;
    onCharacterUpdate: (character: Character) => void;
}

/**
 * The spell a generic wand holds (lotto H8, GM Core «Wands»: «Each wand holds a spell of a certain rank, determined when the wand is created»): chosen on the item, among the spells that fit the
 * rank (and, for the Wand of Widening, its Craft Requirements). The row to cast it is in the Innate tab, with its daily use and the overcharge.
 */
export const WandConfig: React.FC<Props> = ({ character, itemId, instanceKey, onCharacterUpdate }) => {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const entry = (character.equipment ?? []).find(e => e.id === itemId && matchesItemKey(e, instanceKey));
    const info = wandInfo(entry?.name);
    const options = useMemo(() => (info ? wandSpellOptions(info) : []), [info?.kind, info?.rank]); // eslint-disable-line react-hooks/exhaustive-deps
    const named = entry ? namedWandSpell(entry.id) : undefined;
    if (!entry || (!info && !named)) return null;
    const state = entry.wand ?? {};
    const byId = new Map(getSpells().map(s => [s.id, s]));
    const update = (patch: NonNullable<typeof entry.wand>) => onCharacterUpdate({
        ...character,
        equipment: character.equipment.map(e => (e === entry ? { ...e, wand: { ...e.wand, ...patch } } : e)),
    });
    return (
        <div className="spell-granting-config wand-config" data-testid="wand-config" data-instance-key={instanceKey}>
            <h4>{t('wand.title')}</h4>
            {named ? (
                // Named wand: the spell and its rank are the item's own (nothing to choose)
                <p className="description-text" data-testid="wand-fixed-spell">
                    {t('wand.heldSpell')}: {byId.get(named.spellId) ? getName(byId.get(named.spellId)!) : named.spellId} ({named.rank})
                </p>
            ) : (
            <div className="choice-selector">
                <label>{t('wand.heldSpell')}:</label>
                <select
                    value={state.spellId ?? ''}
                    onChange={e => update({ spellId: e.target.value || undefined })}
                    disabled={!!state.destroyed}
                >
                    <option value="">{t('wand.chooseSpell')}</option>
                    {options.map(o => {
                        const s = byId.get(o.id);
                        return <option key={o.id} value={o.id}>{s ? getName(s) : o.name} ({o.rank})</option>;
                    })}
                </select>
            </div>
            )}
            <p className="description-text">{t('wand.rule')}</p>
            {(state.broken || state.destroyed) && (
                <p className="description-text" data-testid="wand-state">
                    {state.destroyed ? t('wand.destroyed') : t('wand.broken')}
                    {' '}
                    <button type="button" className="btn btn-ghost" onClick={() => update({ broken: false, destroyed: false, checkPending: false })}>{t('wand.restore')}</button>
                </p>
            )}
        </div>
    );
};
