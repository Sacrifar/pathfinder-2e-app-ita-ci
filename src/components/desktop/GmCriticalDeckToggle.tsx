/**
 * Switch of the critical decks of the GM panel (off by default, remembered on the device). While on, the dice window offers a card on the
 * attack rolls of the monsters; without a session the cards come from the deck of this device. «Deadly Variant» (in the cards panel) is
 * per device too: it is not shared with the players' sheets.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { CriticalDeckStatus } from '../common/CriticalDeckStatus';
import { loadCriticalDeckIt, shuffleDeck } from '../../utils/criticalDeck';
import { setCriticalDeckHost } from '../../utils/criticalDeckHost';
import { loadGmCriticalDeck, saveGmCriticalDeck, type GmCriticalDeck } from '../../utils/gmCriticalDeck';
import type { CriticalDeckState } from '../../types/character';
import '../../styles/critical-deck.css';

export function GmCriticalDeckToggle({ targetLevels = [] }: {
    /** Levels of the PCs at the table (session members; undefined = a member without a level). Empty: target unknown, a monster's card is drawn by hand */
    targetLevels?: ReadonlyArray<number | undefined>;
} = {}) {
    const { t } = useLanguage();
    const [saved, setSaved] = useState(loadGmCriticalDeck);
    // read at the moment of the draw: two draws before the next render see each other
    const latest = useRef(saved);
    // read by the dice window when it draws its buttons: the members of the session change without registering the host again
    const levels = useRef(targetLevels);
    levels.current = targetLevels;

    const keep = useCallback((next: GmCriticalDeck) => {
        latest.current = next;
        saveGmCriticalDeck(next);
        setSaved(next);
    }, []);
    const writeDeck = useCallback((deck: CriticalDeckState) => keep({ ...latest.current, deck }), [keep]);

    const deadly = saved.deadly === true;
    useEffect(() => {
        if (!saved.enabled) return;
        // fetched at once, so that the first card is there at a table without network
        loadCriticalDeckIt().catch(error => console.warn('Critical deck translation not loaded yet', error));
        // `deadly` in the dependencies: a change registers the host again and an open dice window sees it at once
        return setCriticalDeckHost({ characterId: 'gm', read: () => latest.current.deck, write: writeDeck, deadly, targetLevels: () => levels.current });
    }, [saved.enabled, deadly, writeDeck]);

    return (
        <div className="gm-critical-deck">
            <label className="gm-critical-deck-switch" title={t('criticalDeck.gmHint')}>
                <input type="checkbox" checked={saved.enabled} onChange={event => keep({ ...latest.current, enabled: event.target.checked })} />
                <span>{t('criticalDeck.title')}</span>
            </label>
            {/* The header stays on one row: cards left and reshuffle open under a small button */}
            {saved.enabled && (
                <details className="gm-critical-deck-cards">
                    <summary className="critical-deck-link">{t('criticalDeck.gmCards')}</summary>
                    <div className="gm-critical-deck-panel">
                        <label className="gm-critical-deck-switch" title={t('criticalDeck.deadlyDescription')}>
                            <input type="checkbox" className="critical-deck-deadly" checked={deadly} onChange={event => keep({ ...latest.current, deadly: event.target.checked })} />
                            <span>{t('criticalDeck.deadlyName')}</span>
                        </label>
                        <CriticalDeckStatus ownDeck={saved.deck} onShuffleOwn={() => writeDeck(shuffleDeck(latest.current.deck))} />
                    </div>
                </details>
            )}
        </div>
    );
}
