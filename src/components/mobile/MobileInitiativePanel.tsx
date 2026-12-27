import { useEffect, useState, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { InitiativeMoveButtons } from '../desktop/InitiativeMoveButtons';
import { SharedInitiativeTable } from '../desktop/SharedInitiativeTable';
import { CombatantConditions } from '../desktop/CombatantConditions';
import { CombatantHealthBadge } from '../desktop/CombatantHealthBadge';
import { readPlayerConditions } from '../../services/gmCombatantConditions';
import { isReportedMonsterEdit, saveManualOrder, watchManualOrder, watchMembers, watchRolls, watchSession } from '../../services/gmSession';
import { reportSessionListenerFailure } from '../../services/sessionFeedback';
import type { ActiveSession, Member, Session } from '../../services/gmSession';
import { applyManualOrder, initiativeOrder, moveVisibleEntry, visibleRolls, type InitiativeEntry, type SessionRoll } from '../../services/gmSessionLogic';
import { shownEntryName } from '../../utils/sessionNames';
import { sessionMinionsByUid } from '../../utils/sessionMinionsRead';
import { InitiativeMinions } from '../desktop/InitiativeMinions';
import { gmMinionHiding } from '../../utils/gmMinionHiding';
import { SessionClosedNotice } from '../common/SessionClosedNotice';

interface MobileInitiativePanelProps {
    active: ActiveSession;
    controls: ReactNode;
}

/** Initiative of the connected session on the phone. In a gmless session the whole table is managed here; with a GM, players see the order and turn, roll their own initiative and reorder. */
export function MobileInitiativePanel({ active, controls }: MobileInitiativePanelProps) {
    const { t, language } = useLanguage();
    // Stored names stay as written; only what is drawn is in the reader's language (sessionNames.ts)
    // A player's sheet without a name is published as '' (FL-A3)
    const nameOf = (e: InitiativeEntry) => (!e.isMonster && !e.name ? t('character.unnamed') : shownEntryName(e, language));
    const [session, setSession] = useState<Session | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [rolls, setRolls] = useState<SessionRoll[]>([]);
    const [manualIds, setManualIds] = useState<string[]>([]);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const fail = (e: Error) => void reportSessionListenerFailure(active.code, e, 'Session initiative unavailable', () => setFailed(true));
        const stops = [
            watchSession(active.code, setSession, fail),
            watchMembers(active.code, setMembers, fail),
            watchRolls(active.code, false, setRolls, fail),
            watchManualOrder(active.code, setManualIds, fail),
        ];
        return () => stops.forEach(stop => stop());
    }, [active.code]);

    if (!session) return <p role="status">{t('sheet.loadingPanel')}</p>;

    const order = applyManualOrder(initiativeOrder(members, rolls, session.monsters || [], session.manualPlayerInitiatives, session.initiativeClearedAt, session.rolledPlayerInitiatives, session.initiativeClearedAtServer), manualIds);
    // F6 L17-10: informative conditions the GM put on the player rows (read-only on the phone; none in a gmless session)
    const playerConditions = readPlayerConditions(session, members.map(m => m.uid));
    const minions = sessionMinionsByUid(members);
    const currentCombatant = order.find(entry => entry.id === session.currentTurn);
    const save = (ids: string[]) => {
        saveManualOrder(active.code, ids).catch(e => { console.error('Initiative order not saved', e); setFailed(true); });
    };
    const run = (work: Promise<unknown>) => {
        work.catch(e => {
            console.error('Session table operation failed', e);
            if (!isReportedMonsterEdit(e)) setFailed(true);
        });
    };

    return (
        <section className="mobile-initiative" aria-label={t('gm.sessionInitiative')}>
            {controls}
            <SessionClosedNotice closed={session.closed} />
            {session.gmless ? (
                <>
                    <SharedInitiativeTable
                    code={active.code}
                    session={session}
                    entries={order}
                    rolls={visibleRolls(rolls, false, session.showRolls, session.hiddenPlayers, session.rollsClearedAt, session.rollsClearedAtServer)}
                    manualOrder={manualIds.length > 0}
                    manualIds={manualIds}
                    onMove={(id, delta) => save(moveVisibleEntry(order, id, delta))}
                    onResetOrder={() => save([])}
                    run={run}
                    minions={minions}
                />
                </>
            ) : (
                <>
                    <div className="mobile-initiative-head">
                        <strong>{t('gm.sessionRound')} {session.round || 1}</strong>
                        {currentCombatant && <span><Icon name="play" /> {t('gm.sessionActiveTurn')}: {nameOf(currentCombatant) || t('character.unnamed')}</span>}
                    </div>
                    {order.length ? <ol className="mobile-initiative-list">
                        {order.map((entry, index) => {
                            const isCurrent = entry.id === session.currentTurn;
                            const isMe = entry.id === active.uid;
                            return <li key={entry.id} aria-current={isCurrent ? 'step' : undefined} className={`mobile-initiative-row${isMe ? ' me' : ''}${isCurrent ? ' current' : ''}${entry.isMonster && entry.isNpc ? ' npc' : ''}`}>
                                <span className="mobile-initiative-name">{nameOf(entry) || t('character.unnamed')}{isMe && <small> · {t('mobileSheet.you')}</small>}{entry.tiebreakFirst && <small title={t('gm.sessionTiebreakFirstHint')}> · {t('gm.sessionTiebreakFirst')}</small>}{entry.isMonster && entry.isNpc && <small className="mobile-initiative-npc-tag"> · {t('gm.npcTag')}</small>}{entry.isMonster && <CombatantHealthBadge band={entry.healthBand} />}{entry.isMonster && <CombatantConditions name={nameOf(entry)} conditions={entry.conditions} />}{!entry.isMonster && playerConditions[entry.id] && <CombatantConditions name={nameOf(entry)} conditions={playerConditions[entry.id]} nextTurnReminder />}</span>
                                <strong>{entry.total}</strong>
                                <InitiativeMoveButtons index={index} count={order.length} onMove={delta => save(moveVisibleEntry(order, entry.id, delta))} />
                                {!entry.isMonster && <InitiativeMinions minions={minions.get(entry.id)} ownerId={entry.id} owner={nameOf(entry) || t('character.unnamed')} masterTurn={isCurrent} hiding={gmMinionHiding(active.gm, active.code, session, run)} />}
                            </li>;
                        })}
                    </ol> : <p>{t('gm.sessionInitiativeEmpty')}</p>}
                    {manualIds.length > 0 && <button type="button" className="mobile-wide-button" onClick={() => save([])}><Icon name="reset" /> {t('gm.sessionResetOrder')}</button>}
                </>
            )}
            {failed && <p role="alert">{t('gm.sessionError')}</p>}
        </section>
    );
}
