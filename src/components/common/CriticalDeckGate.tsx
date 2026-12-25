/**
 * The deck of critical cards of the dice window, loaded only when the open sheet has the table option on: the window is part of the app shell
 * and the section brings the card renderer and its styles, which nobody else needs at startup.
 */
import { lazy, useSyncExternalStore } from 'react';
import { ChunkSuspense } from './ChunkBoundary';
import { getCriticalDeckHost, getCriticalDeckVersion, subscribeCriticalDeck } from '../../utils/criticalDeckHost';
import type { CriticalDeckSectionProps } from './CriticalDeckSection';

const CriticalDeckSection = lazy(() => import('./CriticalDeckSection').then(module => ({ default: module.CriticalDeckSection })));

export function CriticalDeckGate(props: CriticalDeckSectionProps) {
    useSyncExternalStore(subscribeCriticalDeck, getCriticalDeckVersion, getCriticalDeckVersion);
    if (!getCriticalDeckHost()) return null;
    // A missing chunk (old build after a deploy) stops here: the global notice says it, the dice window stays
    return <ChunkSuspense fallback={null}><CriticalDeckSection {...props} /></ChunkSuspense>;
}
