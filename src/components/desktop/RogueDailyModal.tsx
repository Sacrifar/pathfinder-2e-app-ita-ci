/**
 * Poison Weapon and Inspired Stratagem counters: the section of the Rogue modal, and a modal of its own for who has one of those feats without being a Rogue
 * (Assassin, Poisoner and Red Mantis Assassin give Poison Weapon; the Rogue multiclass takes rogue feats).
 */
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import '../../styles/rogue-modal.css';
import { DetailModal } from './DetailModal';
import type { Character } from '../../types/character';
import {
    hasPoisonWeapon, hasPoisonSupply, hasInspiredStratagem,getPoisonWeaponMax, getPoisonWeaponRemaining, applyPoisonWeapon, clearPoisonWeapon,
    getStratagemAllies, getStratagemUsed, setStratagemAllies, setStratagemUsed, MAX_STRATAGEM_ALLIES,
} from '../../utils/rogueDailyResources';

interface SectionProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** Nothing without one of the two feats */
export const RogueDailyResources: React.FC<SectionProps> = ({ character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    if (!hasPoisonSupply(character) && !hasInspiredStratagem(character)) return null;
    // Poisoned Sticks and Stones alone: its own name, and the poisons go only on sling bullets and blowgun darts
    const sticksOnly = !hasPoisonWeapon(character);
    return (
        <div className="racket-section">
            <h4>{t('rogue.daily.title')}</h4>
            {hasPoisonSupply(character) && (
                <div>
                    <strong>{t(sticksOnly ? 'rogue.daily.sticks' : 'rogue.daily.poison')}</strong>: {getPoisonWeaponRemaining(character)}/{getPoisonWeaponMax(character)}{' '}
                    {character.roguePoisonWeaponApplied ? (
                        <button type="button" onClick={() => onCharacterUpdate(clearPoisonWeapon(character))}>{t('rogue.daily.poisonClear')}</button>
                    ) : (
                        <button type="button" disabled={getPoisonWeaponRemaining(character) <= 0} onClick={() => onCharacterUpdate(applyPoisonWeapon(character))}>{t('rogue.daily.poisonApply')}</button>
                    )}
                    <p>{character.roguePoisonWeaponApplied ? t('rogue.daily.poisonOn') : t(sticksOnly ? 'rogue.daily.sticksHint' : 'rogue.daily.poisonHint')}</p>
                </div>
            )}
            {hasInspiredStratagem(character) && (
                <div>
                    <strong>{t('rogue.daily.stratagem')}</strong>
                    <div>
                        {t('rogue.daily.stratagemAllies')}: {getStratagemAllies(character)}/{MAX_STRATAGEM_ALLIES}{' '}
                        <button type="button" disabled={getStratagemAllies(character) <= 0} onClick={() => onCharacterUpdate(setStratagemAllies(character, getStratagemAllies(character) - 1))}>−</button>{' '}
                        <button type="button" disabled={getStratagemAllies(character) >= MAX_STRATAGEM_ALLIES} onClick={() => onCharacterUpdate(setStratagemAllies(character, getStratagemAllies(character) + 1))}>+</button>
                    </div>
                    <div>
                        {t('rogue.daily.stratagemUsed')}: {getStratagemUsed(character)}/{getStratagemAllies(character)}{' '}
                        <button type="button" disabled={getStratagemUsed(character) <= 0} onClick={() => onCharacterUpdate(setStratagemUsed(character, getStratagemUsed(character) - 1))}>−</button>{' '}
                        <button type="button" disabled={getStratagemUsed(character) >= getStratagemAllies(character)} onClick={() => onCharacterUpdate(setStratagemUsed(character, getStratagemUsed(character) + 1))}>+</button>
                    </div>
                    <p>{t('rogue.daily.stratagemHint')}</p>
                </div>
            )}
        </div>
    );
};

export const RogueDailyModal: React.FC<SectionProps & { isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose, character, onCharacterUpdate }) => {
    const { t } = useLanguage();
    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('rogue.daily.title')}
            actions={
                <div className="modal-actions">
                    <button className="btn-primary class-modal-close" onClick={onClose}>{t('rogue.close')}</button>
                </div>
            }
        >
            <div className="rogue-modal-content">
                <RogueDailyResources character={character} onCharacterUpdate={onCharacterUpdate} />
            </div>
        </DetailModal>
    );
};
