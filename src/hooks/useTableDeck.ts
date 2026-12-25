/** The deck of critical cards of the session the app is in, live (utils/criticalDeckTable.ts); `none` without a session */
import { useEffect, useState } from 'react';
import { hasTableSession, watchTable, type TableView } from '../utils/criticalDeckTable';

export function useTableDeck(): TableView {
    const [view, setView] = useState<TableView>(() => (hasTableSession() ? { status: 'loading', code: '' } : { status: 'none' }));
    useEffect(() => watchTable(setView), []);
    return view;
}
