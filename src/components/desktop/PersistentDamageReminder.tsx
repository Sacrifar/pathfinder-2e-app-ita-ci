import { formatMessage } from '../../utils/formatMessage';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { Icon } from '../common/Icon';
import { DamageFormula } from '../common/DamageFormula';
import { flatCheckNeedsRoll, naturalD20 } from '../../data/gmCheatSheet';
import { flatNaturalFor, isRollFinal, PENDING_RESULT_MARK } from '../../utils/inlineRollResult';
import { persistentFlatCheckEnds, PERSISTENT_FLAT_DC, rollTotalFor, type PersistentDamageItem } from '../../utils/gmTurnEnd';
import type { DiceRoll } from '../../types/dice';

interface PersistentDamageReminderProps {
    /** The combatant whose turn just ended */
    name: string;
    /** The name DRAWN in the heading (the reader's language); the rolls of the reminder keep `name`, the stored one. */
    shownName?: string;
    /** Table id of a bestiary monster: its rolls carry it (and `name` as `monsterName`) so the log can name it in the reader's language. Absent for players. */
    monsterId?: string;
    items: readonly PersistentDamageItem[];
    /** One click ends that Persistent Damage (the flat check succeeded) */
    onEnd: (item: PersistentDamageItem) => void;
    /** Monsters only: takes that damage off the hit points. Players' hit points are on their own sheet (the reminder says so). */
    onApplyDamage?: (total: number) => void;
    onDismiss: () => void;
}

/**
 * B476. At the end of the turn of a combatant that has Persistent Damage: one block per damage, with a button that rolls it (a GM-only roll
 * in the session's log, like the other GM rolls) and one for the DC 15 flat check (DC 10 with suitable help). Nothing is applied by itself:
 * the damage goes to the hit points with its own click, and the condition is removed with one click after a successful flat check.
 */
export function PersistentDamageReminder({ name, shownName, monsterId, items, onEnd, onApplyDamage, onDismiss }: PersistentDamageReminderProps) {
    const { t } = useLanguage();
    if (items.length === 0) return null;
    const heading = formatMessage(t('gm.persistent.title'), { name: shownName ?? name });
    return (
        <section className="gm-persistent-reminder" role="status" aria-label={heading}>
            <header className="gm-persistent-head">
                <strong><Icon name="fire" />{heading}</strong>
                <button type="button" className="btn btn-ghost gm-persistent-dismiss" onClick={onDismiss} aria-label={t('gm.persistent.dismiss')} title={t('gm.persistent.dismiss')}>
                    <Icon name="close" />
                </button>
            </header>
            {items.map(item => (
                <PersistentDamageRow key={item.key} name={name} monsterId={monsterId} item={item} onEnd={() => onEnd(item)} onApplyDamage={onApplyDamage} />
            ))}
            {!onApplyDamage && <small className="gm-persistent-note">{t('gm.persistent.playerHp')}</small>}
        </section>
    );
}

type Tracked = { rollId: string; provisional: DiceRoll; seen?: number; dc?: number };

function PersistentDamageRow({ name, monsterId, item, onEnd, onApplyDamage }: { name: string; monsterId?: string; item: PersistentDamageItem; onEnd: () => void; onApplyDamage?: (total: number) => void }) {
    const { t, language } = useLanguage();
    const dice = useDiceRoller();
    // A monster's roll carries its table id and stored name, like the stat block's: the session log then draws the name in the reader's language
    const monsterTag = monsterId ? { monsterId, monsterName: name } : {};
    const [damage, setDamage] = useState<Tracked | null>(null);
    const [applied, setApplied] = useState(false);
    const [flat, setFlat] = useState<Tracked | null>(null);
    const [assisted, setAssisted] = useState(false);

    const typeName = item.damageType ? (t(`gm.damageType.${item.damageType}`) !== `gm.damageType.${item.damageType}` ? t(`gm.damageType.${item.damageType}`) : item.damageType) : '';
    const dc = assisted ? 10 : PERSISTENT_FLAT_DC;

    // The dice log is the authority: the roll is provisional until the 3D dice stop (then the total and the d20 are the real ones)
    const liveDamage = damage ? dice.rolls.find(r => r.id === damage.rollId) : undefined;
    const liveFlat = flat ? dice.rolls.find(r => r.id === flat.rollId) : undefined;
    const settledDamage = liveDamage && isRollFinal(liveDamage) ? liveDamage.total : undefined;
    const settledFlat = liveFlat && isRollFinal(liveFlat) ? naturalD20(liveFlat) : undefined;
    useEffect(() => {
        if (settledDamage !== undefined) setDamage(d => (d && d.seen !== settledDamage ? { ...d, seen: settledDamage } : d));
    }, [settledDamage]);
    useEffect(() => {
        if (settledFlat !== undefined) setFlat(f => (f && f.seen !== settledFlat ? { ...f, seen: settledFlat } : f));
    }, [settledFlat]);
    const total = damage ? rollTotalFor(liveDamage, damage.seen, damage.provisional) : undefined;
    const natural = flat ? flatNaturalFor(liveFlat, flat.seen, flat.provisional, naturalD20) : undefined;

    const rollDamage = () => {
        if (!item.formula) return;
        const rolled = dice.rollDiceWithResults(item.formula, `${name}: ${t('gm.persistent.rollLabel')} ${typeName}`.trim());
        // GM-only roll, like the other GM rolls of the table (never public, never under a player's name)
        const entry = { ...rolled, id: rolled.id ?? crypto.randomUUID(), visibility: 'gm' as const, ...monsterTag };
        dice.addRoll(entry);
        setDamage({ rollId: entry.id, provisional: entry });
        setApplied(false);
    };
    const rollFlat = () => {
        if (!flatCheckNeedsRoll(dc)) return;
        const rolled = dice.rollDiceWithResults('1d20', `${name}: ${t('gm.persistent.flat').replace('{dc}', String(dc))}`);
        const entry = { ...rolled, id: rolled.id ?? crypto.randomUUID(), visibility: 'gm' as const, ...monsterTag };
        dice.addRoll(entry);
        // The DC the dice were thrown against stays with the result, whatever the checkbox says afterwards
        setFlat({ rollId: entry.id, provisional: entry, dc });
    };

    const flatDc = flat?.dc ?? dc;
    const ended = natural !== undefined && persistentFlatCheckEnds(natural, flatDc === 10);
    return (
        <div className="gm-persistent-row">
            <div className="gm-persistent-what">
                <strong title={[item.formula, typeName].filter(Boolean).join(' ') || undefined}><DamageFormula text={[item.formula, typeName].filter(Boolean).join(' ') || t('gm.persistent.addTitle')} language={language} /></strong>
                {!item.formula && <small>{t('gm.persistent.noFormula')}</small>}
            </div>
            <div className="gm-persistent-actions">
                {item.formula && (
                    <button type="button" className="btn btn-secondary" onClick={rollDamage}>
                        <Icon name="dice-d20" /> {t('gm.persistent.roll').replace('{formula}', item.formula)}
                    </button>
                )}
                {damage && (
                    <span className="gm-persistent-result">
                        {total === undefined ? PENDING_RESULT_MARK : <DamageFormula text={t('gm.persistent.total').replace('{total}', String(total)).replace('{type}', typeName || t('gm.damageType.untyped'))} language={language} />}
                        {total !== undefined && onApplyDamage && (
                            <button type="button" className="btn btn-ghost" disabled={applied || total <= 0} onClick={() => { onApplyDamage(total); setApplied(true); }}>
                                {applied ? t('gm.persistent.applied') : t('gm.persistent.apply')}
                            </button>
                        )}
                    </span>
                )}
            </div>
            <div className="gm-persistent-actions">
                <button type="button" className="btn btn-secondary" onClick={rollFlat}>
                    <Icon name="dice-d20" /> {t('gm.persistent.flat').replace('{dc}', String(dc))}
                </button>
                <label className="gm-persistent-assist">
                    <input type="checkbox" checked={assisted} onChange={event => setAssisted(event.target.checked)} /> {t('gm.persistent.assisted')}
                </label>
                {flat && (
                    <span className="gm-persistent-result">
                        {natural === undefined
                            ? t('gm.persistent.rolling')
                            : <>{t('gmCheat.flat.outcome').replace('{roll}', String(natural)).replace('{dc}', String(flatDc))} <strong>{t(ended ? 'gm.persistent.ends' : 'gm.persistent.continues')}</strong></>}
                        {ended && <button type="button" className="btn btn-primary" onClick={onEnd}>{t('gm.persistent.remove')}</button>}
                    </span>
                )}
            </div>
        </div>
    );
}
