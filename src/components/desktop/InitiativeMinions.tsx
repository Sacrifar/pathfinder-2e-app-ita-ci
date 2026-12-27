/**
 * Righe figlie sotto un PG nel tracciato dell'iniziativa: compagni, famiglio, costrutto, evocazioni. Sono tirapiedi (Player Core
 * p. 301): agiscono nel turno del padrone, quindi niente turno, frecce o numero d'iniziativa. Dati già pubblicati dal giocatore.
 */
import { formatMessage } from '../../utils/formatMessage';
import '../../styles/initiative-minions.css';
import { useLanguage } from '../../hooks/useLanguage';
import { minionKey, shownMinionName, type MinionHiding, type PublishedMinion, type SessionMinionKind } from '../../utils/sessionMinionsRead';

const KIND_KEY: Record<Exclude<SessionMinionKind, 'more'>, string> = {
    companion: 'gm.minion.companion',
    familiar: 'gm.minion.familiar',
    construct: 'gm.minion.construct',
    summon: 'gm.minion.summon',
    spirit: 'gm.minion.spirit',
};

export function InitiativeMinions({ minions, ownerId, owner, masterTurn, hiding }: {
    minions?: PublishedMinion[];
    /** uid del membro padrone, per la chiave delle righe nascoste */
    ownerId: string;
    /** Nome del padrone, per l'etichetta dell'elenco */
    owner: string;
    /** È il turno del padrone: solo allora «da sostenere» ha senso (a fine turno il segno si azzera) */
    masterTurn: boolean;
    /** Solo nella vista del GM: le righe che ha già tra i mostri */
    hiding?: MinionHiding;
}) {
    const { t, language } = useLanguage();
    if (!minions?.length) return null;
    const isHidden = (minion: PublishedMinion) => !!hiding?.keys.includes(minionKey(ownerId, minion));
    const hiddenCount = minions.filter(isHidden).length;
    return (
        <ul className="initiative-minions" aria-label={formatMessage(t('gm.minion.listOf'), { name: owner })}>
            {minions.filter(minion => !isHidden(minion)).map(minion => {
                if (minion.kind === 'more') {
                    return (
                        <li key="more" className="initiative-minion">
                            <span className="initiative-minion-kind">{t('gm.minion.more').replace('{count}', String(minion.count))}</span>
                        </li>
                    );
                }
                const kind = t(KIND_KEY[minion.kind]);
                const name = shownMinionName(minion, language, kind);
                return (
                    <li key={`${minion.kind}-${minion.id}`} className="initiative-minion">
                        <span className="initiative-minion-name">{name}</span>
                        {name !== kind && <span className="initiative-minion-kind">{kind}</span>}
                        {minion.maxHp !== undefined && (
                            <span className="initiative-minion-hp">
                                {t('gm.minion.hp')} {minion.hp}/{minion.maxHp}{minion.tempHp ? ` (+${minion.tempHp})` : ''}
                            </span>
                        )}
                        {minion.kind !== 'spirit' && minion.hp !== 0 && (
                            <span className="initiative-minion-actions" title={t('gm.minion.actionsHint')}>
                                {t('gm.minion.actions')}
                                {masterTurn && minion.sustained !== undefined && ` · ${t(minion.sustained ? 'gm.minion.sustained' : 'gm.minion.toSustain')}`}
                            </span>
                        )}
                        {/* L'incantesimo spirituale non è una creatura: non lo si trova fra i mostri */}
                        {hiding && minion.kind !== 'spirit' && (
                            <button type="button" className="initiative-minion-toggle" aria-label={`${t('gm.minion.hide')}: ${name}`}
                                onClick={() => hiding.set([minionKey(ownerId, minion)], true)}>
                                {t('gm.minion.hide')}
                            </button>
                        )}
                    </li>
                );
            })}
            {hiding && hiddenCount > 0 && (
                <li className="initiative-minion">
                    {/* Tutte le chiavi di quel PG: se ne vanno anche quelle di evocazioni già finite */}
                    <button type="button" className="initiative-minion-toggle"
                        onClick={() => hiding.set(hiding.keys.filter(key => key.startsWith(`${ownerId}:`)), false)}>
                        {t('gm.minion.showHidden').replace('{count}', String(hiddenCount))}
                    </button>
                </li>
            )}
        </ul>
    );
}
