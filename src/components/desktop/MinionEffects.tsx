/**
 * What is on a minion (animal companion, familiar, construct, summoned creature): its conditions and effects, plus the auras and the
 * «you and your allies» effects of the character. The numbers of the card above already include them (utils/minionView.ts).
 */
import { formatMessage } from '../../utils/formatMessage';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useRollAtomFormatter } from '../../hooks/useRollAtomFormatter';
import type { Character } from '../../types/character';
import type { LoadedCondition } from '../../data/pf2e-loader';
import { getConditionSlug } from '../../utils/conditionModifiers';
import { formatSelectors } from '../../utils/selectorLabel';
import {
    activateMinionEffect, getMinionNumbers, minionCardName, minionConditionName,
    type MinionCard, type MinionModifier, type MinionNature,
} from '../../utils/minionModifiers';
import {
    addMinionCondition, removeMinionCondition, removeMinionEffect, setMinionConditionValue, toggleMinionTick,
} from '../../utils/minionStates';
import { cardDefenseLines } from '../../utils/minionDefenses';
import { resolveConditionValue } from '../../utils/conditionValue';
import { getAllyBuffEntry } from '../../data/allyBuffCatalog';
import { allyEffectId } from '../../utils/allyEffects';
import type { ReceivedOffer } from '../../utils/allyOffers';
import { acceptMinionAllyOffer } from '../../utils/minionAllyOffers';
import { useAllyOffers } from '../../hooks/useAllyOffers';
import { useSessionCharacterRole } from '../../hooks/useSessionCharacterRole';
import { ConditionBrowser } from './ConditionBrowser';
import { EffectLibraryPicker } from './EffectLibraryPicker';
import '../../styles/minion-effects.css';

interface MinionEffectsProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    minionId: string;
    nature: MinionNature;
    /** Who receives what is added, under the title of the condition browser */
    name: string;
}

const signed = (value: number) => (value < 0 ? `${value}` : `+${value}`);

export const MinionEffects: React.FC<MinionEffectsProps> = ({ character, onCharacterUpdate, minionId, nature, name }) => {
    const { t, language } = useLanguage();
    const formatAtoms = useRollAtomFormatter();
    const [adding, setAdding] = useState<'condition' | 'effect' | null>(null);
    // Only the effects window: ConditionBrowser takes its own «back» entry, and a second one would be left behind in the history
    useBackToClose(adding === 'effect', () => setAdding(null));

    const { cards, conditions } = getMinionNumbers(character, minionId, nature);

    // Offers of the session allies this minion can take: not already taken, and not one it is immune to (mindless, no language).
    // As on the situational panel, only the character joined to the session talks to the allies
    const sessionRole = useSessionCharacterRole(character);
    const { offers: received } = useAllyOffers();
    const offers = (sessionRole === 'none' || sessionRole === 'self' ? received : []).filter(offer => {
        const accepted = acceptMinionAllyOffer(character, minionId, offer);
        if (accepted === character) return false;
        const id = allyEffectId(offer.fromUid, offer.key);
        return !getMinionNumbers(accepted, minionId, nature).cards.find(card => card.key === id)?.blocked;
    });
    const offerLine = (offer: ReceivedOffer): string => {
        const entry = getAllyBuffEntry(offer.key)!;
        return formatMessage(t('situational.allyOfferLine'), {
            name: language === 'it' ? entry.nameIt : entry.name,
            ally: offer.fromName || t('character.player'),
            range: language === 'it' ? entry.rangeIt : entry.range,
        });
    };

    const origin = (card: MinionCard): string | undefined => {
        if (card.kind === 'aura') return t('minion.aura');
        if (card.kind === 'offer') return t('minion.fromMaster');
        return card.effect?.fromAlly ? formatMessage(t('minion.fromAlly'), { name: card.effect.fromAlly.name || t('character.player') }) : undefined;
    };
    const modifierText = (modifier: MinionModifier, source: string): string => {
        const atoms = formatAtoms(modifier.atoms ?? [], source, 'or', undefined, modifier.selectors);
        const what = `${signed(modifier.value)} ${formatSelectors(modifier.selectors, { t })}`;
        return atoms ? `${what} (${t('minion.onlyIf')} ${atoms})` : what;
    };
    const addCondition = (condition: LoadedCondition, chosen?: number) => {
        const value = resolveConditionValue(condition.isValued, chosen, condition.value);
        onCharacterUpdate(addMinionCondition(character, minionId, { id: condition.id, ...(value !== undefined ? { value } : {}) }));
        setAdding(null);
    };

    // With a function: the name is the player's text, and `$&` in a replacement string means something else
    const effectTitle = t('minion.effectFor').replace('{name}', () => name);

    return (
        <section className="minion-effects">
            <div className="minion-effects-head">
                <h4>{t('minion.title')}</h4>
                <button type="button" className="minion-effects-add" onClick={() => setAdding('condition')}>{t('minion.addCondition')}</button>
                <button type="button" className="minion-effects-add" onClick={() => setAdding('effect')}>{t('minion.addEffect')}</button>
            </div>

            {(conditions.length > 0 || cards.length > 0) && (
                <ul className="minion-effects-list">
                    {conditions.map(row => {
                        const label = minionConditionName(row.id, language);
                        const value = row.value;
                        return (
                            <li key={row.id} className="minion-effects-row">
                                <span className="minion-effects-name">{label}{value ? ` ${value}` : ''}</span>
                                {value !== undefined && (
                                    <>
                                        <button type="button" className="minion-effects-icon" aria-label={formatMessage(t('minion.lower'), { name: label })}
                                            onClick={() => onCharacterUpdate(setMinionConditionValue(character, minionId, row.id, value - 1))}>−</button>
                                        <button type="button" className="minion-effects-icon" aria-label={formatMessage(t('minion.raise'), { name: label })}
                                            onClick={() => onCharacterUpdate(setMinionConditionValue(character, minionId, row.id, value + 1))}>+</button>
                                    </>
                                )}
                                <button type="button" className="minion-effects-icon minion-effects-remove" aria-label={formatMessage(t('minion.remove'), { name: label })}
                                    onClick={() => onCharacterUpdate(removeMinionCondition(character, minionId, row.id))}>×</button>
                                {row.immune && <p className="minion-effects-warning">{t('minion.immune')}</p>}
                                {!row.immune && getConditionSlug(row.id) === 'drained' && <p className="minion-effects-note">{t('minion.drainedNote')}</p>}
                            </li>
                        );
                    })}
                    {cards.map(card => {
                        const label = minionCardName(card, language);
                        const rounds = card.effect?.roundsRemaining;
                        const from = origin(card);
                        const conditional = card.modifiers.filter(m => m.tickKey);
                        return (
                            <li key={card.key} className="minion-effects-row">
                                <span className="minion-effects-name">
                                    {label}
                                    {from && <span className="minion-effects-from"> · {from}</span>}
                                    {!!rounds && <span className="minion-effects-from"> · {t('minion.rounds').replace('{n}', String(rounds))}</span>}
                                </span>
                                {card.kind === 'card' && (
                                    <button type="button" className="minion-effects-icon minion-effects-remove" aria-label={formatMessage(t('minion.remove'), { name: label })}
                                        onClick={() => onCharacterUpdate(removeMinionEffect(character, minionId, card.key))}>×</button>
                                )}
                                {card.blocked && <p className="minion-effects-warning">{t(card.blocked === 'mindless' ? 'minion.mindless' : 'minion.language')}</p>}
                                {cardDefenseLines(card.defenses, t, language).map(line => <p key={line} className="minion-effects-note">{line}</p>)}
                                {conditional.map(modifier => (
                                    <label key={modifier.tickKey} className="minion-effects-tick">
                                        <input type="checkbox" checked={!!modifier.ticked}
                                            onChange={() => onCharacterUpdate(toggleMinionTick(character, minionId, modifier.tickKey!))} />
                                        <span>{modifierText(modifier, card.name)}</span>
                                    </label>
                                ))}
                            </li>
                        );
                    })}
                </ul>
            )}

            {offers.length > 0 && (
                <div className="minion-effects-offers">
                    <strong>{t('situational.fromAllies')}</strong>
                    {offers.map(offer => (
                        <label key={`${offer.fromUid}:${offer.key}`} className="minion-effects-tick">
                            <input type="checkbox" checked={false} onChange={() => onCharacterUpdate(acceptMinionAllyOffer(character, minionId, offer))} />
                            <span>{offerLine(offer)}</span>
                        </label>
                    ))}
                </div>
            )}

            {/* On the page body: the pet card moves on hover, and a `position: fixed` window drawn inside it is cut to the card */}
            {adding === 'condition' && createPortal(<ConditionBrowser onClose={() => setAdding(null)} onAdd={addCondition} subtitle={name} />, document.body)}
            {adding === 'effect' && createPortal(
                <div className="modal-overlay" onClick={() => setAdding(null)}>
                    <div className="feat-browser-modal buff-browser-modal" role="dialog" aria-modal="true" aria-label={effectTitle} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{effectTitle}</h2>
                            <button type="button" className="modal-close" onClick={() => setAdding(null)} aria-label={t('ui.close')}>×</button>
                        </div>
                        <div className="browser-content">
                            <EffectLibraryPicker character={character} onActivate={effect => {
                                onCharacterUpdate(activateMinionEffect(character, minionId, effect));
                                setAdding(null);
                            }} />
                        </div>
                    </div>
                </div>,
                document.body,
            )}
        </section>
    );
};
