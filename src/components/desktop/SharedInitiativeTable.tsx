import { useState, type FormEvent } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { SessionPanel } from './SessionPanel';
import { MonsterEditNotice } from './MonsterEditNotice';
import { ClearInitiativeControl } from './ClearInitiativeControl';
import {
    addSessionMonster,
    changeSession,
    clearSessionInitiative,
    removeSessionMonster,
    setSessionCombatantNpc,
    updateSessionMonsterConditions,
    updateSessionMonsterInitiative,
    updateSessionPlayerInitiative,
    type InitiativeEntry,
    type Session,
    type SessionRoll
} from '../../services/gmSession';
import type { PublishedMinion } from '../../utils/sessionMinionsRead';
import { readPlayerConditions } from '../../services/gmCombatantConditions';

interface SharedInitiativeTableProps {
    code: string;
    session: Session;
    entries: InitiativeEntry[];
    rolls: SessionRoll[];
    manualOrder: boolean;
    manualIds?: string[];
    onMove: (id: string, delta: -1 | 1) => void;
    onResetOrder: () => void;
    run: (work: Promise<unknown>) => void;
    /** Come `SessionPanel.minions` */
    minions?: ReadonlyMap<string, PublishedMinion[]>;
}

/** Initiative table for everyone in a gmless session: members add monsters by hand, set initiative, advance turns and remove the dead. In a session with a GM it is read-only. */
export function SharedInitiativeTable({ code, session, entries, rolls, manualOrder, manualIds, onMove, onResetOrder, run, minions }: SharedInitiativeTableProps) {
    const { t } = useLanguage();
    const [quickName, setQuickName] = useState('');
    const [quickInit, setQuickInit] = useState<number | ''>('');
    const manage = session.gmless === true;

    const handleAdd = (e: FormEvent) => {
        e.preventDefault();
        if (!quickName.trim()) return;
        run(addSessionMonster(code, quickName.trim(), quickInit === '' ? 0 : quickInit));
        setQuickName('');
        setQuickInit('');
    };

    const updateInitiative = (id: string, isMonster: boolean, total: number) => {
        if (!isMonster) return run(updateSessionPlayerInitiative(code, id, total));
        const monster = entries.find(e => e.id === id);
        if (monster) run(updateSessionMonsterInitiative(code, { id, name: monster.name, dex: monster.dex }, total));
    };

    return (
        <>
            {manage && (
                <form className="gm-join-form" onSubmit={handleAdd} style={{ marginBottom: '12px' }}>
                    <input
                        value={quickName}
                        placeholder={t('gm.placeholderName')}
                        onChange={e => setQuickName(e.target.value)}
                    />
                    <input
                        type="number"
                        value={quickInit}
                        placeholder={t('gm.placeholderInit')}
                        onChange={e => setQuickInit(e.target.value === '' ? '' : Number(e.target.value))}
                    />
                    <button type="submit" className="btn btn-secondary" disabled={!quickName.trim()}>
                        <Icon name="plus" /> {t('gm.addPlaceholder')}
                    </button>
                </form>
            )}
            <MonsterEditNotice code={code} session={session} />
            <SessionPanel
                key={code}
                initiativeClearedAt={session.initiativeClearedAt}
                entries={entries}
                playerConditions={readPlayerConditions(session, entries.filter(e => !e.isMonster).map(e => e.id))}
                minions={minions}
                currentTurn={session.currentTurn}
                pendingTurn={session.pendingTurn}
                round={session.round || 1}
                gm={manage}
                onTurn={(id, newRound) => run(changeSession(code, { currentTurn: id, ...(newRound !== undefined ? { round: newRound } : {}) }))}
                onRoundChange={newRound => run(changeSession(code, { round: newRound }))}
                rolls={rolls}
                secretRollIds={[]}
                onMonsterRoll={() => {}}
                manualOrder={manualOrder}
                manualIds={manualIds}
                onMove={onMove}
                onResetOrder={onResetOrder}
                onRemoveMonster={manage ? id => {
                    const removal = removeSessionMonster(code, id, entries, manualIds?.includes(id));
                    run(removal);
                    return removal.catch(() => undefined);
                } : undefined}
                onConditions={manage ? (id, op) => run(updateSessionMonsterConditions(code, id, op)) : undefined}
                onNpc={manage ? (id, isNpc) => run(setSessionCombatantNpc(code, id, isNpc)) : undefined}
                onUpdateCombatantInitiative={manage ? updateInitiative : undefined}
            />
            {manage && (entries.length > 0 || (session.round || 1) > 1) && (
                <ClearInitiativeControl onClear={() => run(clearSessionInitiative(code))} />
            )}
        </>
    );
}
