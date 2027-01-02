import { formatMessage } from '../../utils/formatMessage';
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSessionCharacterRole } from '../../hooks/useSessionCharacterRole';
import { useAuth } from '../../contexts/AuthContext';
import { activeSession, joinSession, type Member } from '../../services/gmSession';
import { getSessionCharacterStats } from '../../services/gmSessionCharacter';
import { sessionMemberSlot } from '../../utils/sessionMemberStorage';
import { memberNames, safeAccountName } from '../../utils/sessionPlayerNames';
import type { Character } from '../../types';

/**
 * In una sessione da giocatore parla un solo personaggio, quello con cui si è entrati (`sessionCharacterRole`). Aprire un'altra scheda non cambia
 * quello che i compagni e il GM vedono: invece di restare sulla vecchia senza dirlo, il menu lo scrive e offre di passare a questa scheda
 * («Usa questa scheda»: stessa sessione, stesso codice, membro con il personaggio aperto).
 */
export const SessionSheetSwitch: React.FC<{ character: Character }> = ({ character }) => {
    const { t } = useLanguage();
    const { user } = useAuth();
    const role = useSessionCharacterRole(character);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState(false);
    const session = role === 'other' ? activeSession() : null;
    if (!session || session.gm) return null;
    let stored: Partial<Member> | null = null;
    try { stored = JSON.parse(sessionMemberSlot().read() || 'null') as Partial<Member> | null; } catch { stored = null; }

    const useThisSheet = async () => {
        setBusy(true);
        setError(false);
        try {
            const savedName = stored?.uid === session.uid ? safeAccountName(stored.rollerName, session.uid) : '';
            const account = savedName && savedName !== stored?.characterName && !stored?.previousNames?.includes(savedName) ? savedName : user?.displayName;
            const member: Member = {
                uid: session.uid,
                characterId: character.id,
                ...getSessionCharacterStats(character),
                ...memberNames(session.uid, character.name, account),
                connected: true,
            };
            await joinSession(session.code, member);
        } catch (err) {
            console.error('Failed to switch the session character:', err);
            setError(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div role="status" style={{ padding: '8px 10px', marginTop: '10px', fontSize: '12px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '6px' }}>
            <div>{formatMessage(t('menu.sessionOtherSheet'), { name: stored?.characterName || t('character.unnamed') })}</div>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={useThisSheet} style={{ marginTop: '6px', padding: '6px 10px', fontSize: '12px' }}>
                {t('menu.sessionUseThisSheet')}
            </button>
            {error && <div style={{ marginTop: '4px', color: '#ef4444' }}>{t('gm.sessionError')}</div>}
        </div>
    );
};

export default SessionSheetSwitch;
