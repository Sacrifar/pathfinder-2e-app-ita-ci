import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { rageEntry } from './rageEntry';
import { getRageBlocker, getRageTempHP, hasActiveRageState, hasRevitalizingRage, hasSecondWind, startRaging } from '../../utils/barbarianRage';
import { clearRageTempHpLock, resetRageAfterTenMinutes } from '../../utils/rageTempHp';
import '../../styles/rage-toggle.css';

/**
 * Without the Barbarian class (Barbarian Dedication) the Rage is switched in the situational panel, so no second Rage button:
 * only what the notice says, while there is a Rage or the wait after it.
 */
export function ArchetypeRageNotice(props: { character: Character; onCharacterUpdate: (c: Character) => void }) {
    return props.character.activeRage || props.character.rageTempHpLock || props.character.rageHealingRounds ? <RageTempHpLockNotice {...props} /> : null;
}

/**
 * Next to the Rage button. Out of Rage, while the Rage action gives no temporary HP: how long is left, a way to say the time has
 * passed (rounds are counted only in initiative) and, with Second Wind, the Rage that takes them anyway. In a Rage: why it gave
 * no temporary HP, or that it ends in Fatigued (Second Wind). Fatigued or unconscious: why the Rage button is off.
 */
export function RageTempHpLockNotice({ character, onCharacterUpdate }: { character: Character; onCharacterUpdate: (c: Character) => void }) {
    const { t } = useLanguage();
    const line = (key: string) => <p className="rage-hp-lock" role="status">{t(key)}</p>;
    if (hasActiveRageState(character)) {
        if (character.activeRage?.secondWind) return line('barbarian.secondWindActive');
        return character.activeRage?.tempHP === 0 && getRageTempHP(character) > 0 ? line('barbarian.rageNoTempHp') : null;
    }
    const blocker = getRageBlocker(character);
    if (blocker) return line(blocker);
    return <>
        <TemporaryHpWait character={character} onCharacterUpdate={onCharacterUpdate} />
        {!!character.rageHealingRounds && (
            <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(resetRageAfterTenMinutes(character))}>
                {t('barbarian.healReady')}
            </button>
        )}
    </>;
}

function TemporaryHpWait({ character, onCharacterUpdate }: { character: Character; onCharacterUpdate: (c: Character) => void }) {
    const { t } = useLanguage();
    const lock = character.rageTempHpLock;
    if (!lock) return null;
    const oneTurn = hasRevitalizingRage(character);
    return (
        <div className="rage-hp-lock">
            <p role="status">{oneTurn ? t('barbarian.rageLockTurn') : t('barbarian.rageLock').replace('{n}', String(lock.roundsRemaining))}</p>
            <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(clearRageTempHpLock(character))}>
                {t(oneTurn ? 'barbarian.rageLockTurnPassed' : 'barbarian.rageLockPassed')}
            </button>
            {hasSecondWind(character) && (
                <>
                    <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(startRaging(character, rageEntry(character, t, true)))}>
                        {t('barbarian.secondWind')}
                    </button>
                    <p>{t('barbarian.secondWindHint')}</p>
                </>
            )}
        </div>
    );
}
