/**
 * Cards left in the two decks of critical cards, with the reshuffle: the deck of the table while in a session (the same for everyone, and
 * the reshuffle too), otherwise the deck of this device. Used by the variant rules of the sheet and by the GM panel.
 */
import { useState } from 'react';
import type { CriticalDeckState } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useTableDeck } from '../../hooks/useTableDeck';
import { DECK_SIZE, remainingCards } from '../../utils/criticalDeck';
import { shuffleTable } from '../../utils/criticalDeckTable';
import '../../styles/critical-deck.css';

export interface CriticalDeckStatusProps {
    /** The deck of this device (sheet or GM panel) */
    ownDeck: CriticalDeckState | undefined;
    onShuffleOwn: () => void;
}

const full = (deck: CriticalDeckState | undefined) => remainingCards(deck, 'hit') === DECK_SIZE && remainingCards(deck, 'fumble') === DECK_SIZE;

export function CriticalDeckStatus({ ownDeck, onShuffleOwn }: CriticalDeckStatusProps) {
    const { t } = useLanguage();
    const table = useTableDeck();
    const [shuffling, setShuffling] = useState(false);
    const [failed, setFailed] = useState(false);

    if (table.status === 'loading') {
        return <div className="critical-deck-option-status" role="status">{t('criticalDeck.tableLoading')}</div>;
    }

    const shared = table.status === 'ok';
    const deck = table.status === 'ok' ? table.deck : ownDeck;
    const left = (kind: 'hit' | 'fumble') => `${remainingCards(deck, kind)}/${DECK_SIZE}`;
    const shuffleShared = () => {
        setShuffling(true);
        setFailed(false);
        shuffleTable()
            .catch(error => { console.warn('Table deck not shuffled', error); setFailed(true); })
            .finally(() => setShuffling(false));
    };

    return (
        <div className="critical-deck-option-status">
            {table.status === 'closed' && <span className="critical-deck-note critical-deck-status-line">{t('criticalDeck.tableClosed')}</span>}
            {table.status === 'unreachable' && <span className="critical-deck-note critical-deck-status-line">{t('criticalDeck.tableUnreachable')}</span>}
            <span>{t(shared ? 'criticalDeck.tableStatus' : 'criticalDeck.optionStatus').replace('{hit}', left('hit')).replace('{fumble}', left('fumble'))}</span>
            <button
                type="button"
                className="critical-deck-link critical-deck-shuffle"
                onClick={shared ? shuffleShared : onShuffleOwn}
                disabled={shuffling || full(deck)}
            >
                {t(shared ? 'criticalDeck.shuffleTable' : 'criticalDeck.shuffle')}
            </button>
            {failed && <span className="critical-deck-note critical-deck-status-line" role="alert">{t('criticalDeck.shuffleFailed')}</span>}
        </div>
    );
}
