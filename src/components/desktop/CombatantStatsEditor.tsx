import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { isPhoneWidth, placeHpPopover } from '../../utils/hpPopoverPlacement';
import {
    acFieldOperation, hpFieldOperation, isDowned, maxFieldOperation, noteFieldOperation, tempFieldOperation,
    type CombatantStats, type StatsOp,
} from '../../services/gmCombatantStats';
import { hpBarBand, hpBarPercent, hpQuickOperation, isHpStep, type HpSign } from '../../utils/gmTrackerRow';

interface CombatantStatsEditorProps {
    /** Name of the combatant (for the accessible labels) */
    name: string;
    /** What the row shows: the stored values, or those of the statblock when none were stored yet */
    stats: CombatantStats;
    /** One operation of the GM (applied by the service to the data read when it writes). A rejected promise = not saved: the editor says so. */
    onChange: (op: StatsOp) => void | Promise<unknown>;
    /** The database rules refused the stats document: the values live on this device only, and the editor says so */
    localOnly?: boolean;
    /** F6 L15: parts the GM chose to hide (a preference of the device); a missing key, or no prop at all, shows it */
    columns?: { hp?: boolean; ac?: boolean; note?: boolean };
    /**
     * F6 L16-5. `inline`: what the compact row shows (HP bar that opens the −/+ field, AC); `detail`: what the chevron expands
     * (temporary HP, maximum HP, comment); `all` (default): the whole editor in one block, as before.
     */
    part?: 'all' | 'inline' | 'detail';
    /** `inline` only: the HP field is open. The state lives in the panel so that one field is open at a time. Without `onHpToggle` the field is always shown. */
    hpOpen?: boolean;
    onHpToggle?: () => void;
}

/** F6 L2. GM-only hit points, AC and comment of a table combatant. The field of damage/heal reads `-7` as damage, `+4` as healing, `=12` as an exact value. */
export function CombatantStatsEditor({ name, stats, onChange, localOnly, columns, part = 'all', hpOpen, onHpToggle }: CombatantStatsEditorProps) {
    const { t } = useLanguage();
    const showHp = columns?.hp !== false, showAc = columns?.ac !== false, showNote = columns?.note !== false;
    const [expression, setExpression] = useState('');
    const [invalid, setInvalid] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    // Bumped when a save fails: the fields (uncontrolled) are rebuilt from the values on screen
    const [version, setVersion] = useState(0);
    const hp = stats.hp;
    const fieldRef = useRef<HTMLInputElement>(null);
    const barRef = useRef<HTMLButtonElement>(null);
    // The field is a popover of the compact row: shown when the panel says so; the full editor (no toggle) always shows it
    const collapsible = part === 'inline' && onHpToggle !== undefined;
    const fieldOpen = !collapsible || hpOpen === true;
    // QA #308: on the phone the box floats too. It is placed before paint (and before the focus below, which would scroll to a hidden field)
    const popoverRef = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => { if (collapsible && hpOpen && popoverRef.current) placeHpPopover(popoverRef.current); }, [collapsible, hpOpen]);
    // On the phone the focus must not scroll (the placement above already shows the box); on desktop it still brings a clipped box into view
    useEffect(() => { if (collapsible && hpOpen) fieldRef.current?.focus({ preventScroll: isPhoneWidth() }); }, [collapsible, hpOpen]);
    // On the phone a tap outside the open box (and its bar) closes it. A click, not a pointer press: scrolling the list must not close it.
    // Capture phase: a tap on another HP bar closes this box first and then that bar opens its own. The click always goes on to what was
    // tapped (on the phone a row's name and blank space are its stretched chevron: one tap closes the box and opens that row)
    const toggleRef = useRef(onHpToggle);
    toggleRef.current = onHpToggle;
    useEffect(() => {
        if (!collapsible || !hpOpen || typeof document === 'undefined') return;
        const outside = (event: MouseEvent) => {
            const cell = popoverRef.current?.parentElement;
            if (!isPhoneWidth() || !cell || !(event.target instanceof Node) || cell.contains(event.target)) return;
            toggleRef.current?.();
        };
        document.addEventListener('click', outside, true);
        return () => document.removeEventListener('click', outside, true);
    }, [collapsible, hpOpen]);

    const send = (op: StatsOp) => {
        setSaveFailed(false);
        void Promise.resolve(onChange(op)).catch(() => { setSaveFailed(true); setVersion(v => v + 1); });
    };
    // Closing hides the field the focus is in: the focus goes back to the HP bar that opened it, not to the page body.
    // preventScroll: the bar may have been scrolled off screen meanwhile, and closing must not move the page (QA #310)
    const closeField = () => {
        if (!collapsible || !hpOpen) return;
        barRef.current?.focus({ preventScroll: true });
        onHpToggle?.();
    };
    const applyExpression = () => {
        if (!expression.trim()) return;
        // The operation is applied to the data read when it is written; here it only has to make sense for what is on screen
        const op = hpFieldOperation(stats, expression);
        if (!op) { setInvalid(true); return; }
        setInvalid(false);
        setExpression('');
        send(op);
        closeField();
    };
    /** The «−» and «+» buttons: the number in the field is a plain amount of damage or healing; with an empty field, 1 HP */
    const applySigned = (sign: HpSign) => {
        // Empty field: a single step of 1 HP; the field stays open so the button can be pressed again
        if (isHpStep(expression)) {
            const step = hpQuickOperation(stats, expression, sign);
            setInvalid(false);
            if (step) send(step);
            return;
        }
        const op = hpQuickOperation(stats, expression, sign);
        if (!op) { setInvalid(true); return; }
        setInvalid(false);
        setExpression('');
        send(op);
        closeField();
    };
    // Number and text fields commit on blur or Enter; the key makes them follow a value that changed elsewhere.
    // No operation (invalid, unchanged, an emptied AC) puts the value on screen back.
    const commitOnEnter = (ev: KeyboardEvent<HTMLInputElement>) => { if (ev.key === 'Enter') ev.currentTarget.blur(); };
    const commit = (input: HTMLInputElement, operation: (stats: CombatantStats, text: string) => StatsOp | null, shown: string) => {
        const op = operation(stats, input.value);
        if (op) send(op); else input.value = shown;
    };
    const label = (text: string) => `${text}: ${name}`;
    const hpText = hp ? <>
        <strong>{t('gm.statsHp')}</strong>{' '}
        <span aria-label={t('gm.statsHpValue').replace('{cur}', String(hp.value)).replace('{max}', String(hp.max))}>
            {hp.value}/{hp.max}{(hp.temp ?? 0) > 0 && <small> {t('gm.statsHpTemp').replace('{n}', String(hp.temp))}</small>}
        </span>
    </> : <span className="gm-stats-none">
        <span className="gm-stats-none-full">{t('gm.statsHpNone')}</span>
        <strong aria-hidden="true">{t('gm.statsHp')} </strong><span className="gm-stats-none-short" aria-hidden="true">—</span>
    </span>;
    const downClass = isDowned(hp) ? ' gm-hp-down' : '';

    const expressionField = (
        <span className="gm-stats-field gm-hp-expression">
            {collapsible && (
                <button type="button" className="btn btn-secondary gm-hp-sign" disabled={!hp} onClick={() => applySigned('-')} title={t('gm.statsHpDamage')} aria-label={label(t('gm.statsHpDamage'))}>
                    − {t('gm.statsHpDamage')}
                </button>
            )}
            <input
                ref={fieldRef}
                type="text"
                inputMode="text"
                autoComplete="off"
                value={expression}
                placeholder={hp ? t('gm.statsHpAmountPlaceholder') : t('gm.statsHpSetPlaceholder')}
                aria-label={label(t('gm.statsHpField'))}
                aria-invalid={invalid}
                title={t('gm.statsHpFieldHint')}
                onChange={ev => { setExpression(ev.target.value); setInvalid(false); }}
                onKeyDown={ev => {
                    if (ev.key === 'Enter') {
                        // The focus moves to the HP bar while the key is still being handled: without this the browser delivers the
                        // Enter to that button, clicks it and the popover that just closed opens again
                        ev.preventDefault();
                        // UX-04: in the tracker popover a plain number + Enter is the damage the GM hears at the table (not a new HP value)
                        if (collapsible && /^\d+$/.test(expression.trim()) && hp) applySigned('-');
                        else applyExpression();
                    }
                    else if (ev.key === 'Escape') closeField();
                }}
            />
            {collapsible && (
                <button type="button" className="btn btn-secondary gm-hp-sign" disabled={!hp} onClick={() => applySigned('+')} title={t('gm.statsHpHeal')} aria-label={label(t('gm.statsHpHeal'))}>
                    + {t('gm.statsHpHeal')}
                </button>
            )}
            <button type="button" className="btn btn-secondary gm-stats-apply" onClick={applyExpression} disabled={!expression.trim()}>
                {collapsible ? t('gm.statsHpSetButton') : t('gm.statsApply')}
            </button>
        </span>
    );
    const alerts = (
        <>
            {showHp && invalid && <span className="gm-stats-invalid" role="alert">{t('gm.statsHpInvalid')}</span>}
            {saveFailed && <span className="gm-stats-invalid" role="alert">{t('gm.statsSaveFailed')}</span>}
        </>
    );
    const acField = showAc && (
        <label className="gm-stats-field gm-ac-field">
            <span>{t('gm.statsAc')}</span>
            <input
                key={`ac-${stats.ac ?? ''}-${version}`}
                type="number" min={0} max={99} inputMode="numeric"
                defaultValue={stats.ac ?? ''}
                aria-label={part === 'inline' ? label(t('gm.statsAc')) : undefined}
                onKeyDown={commitOnEnter}
                onBlur={ev => commit(ev.currentTarget, acFieldOperation, String(stats.ac ?? ''))}
            />
        </label>
    );
    const cloudNotice = localOnly && <p className="gm-stats-cloud-off" role="status">{t('gm.statsCloudOff')}</p>;
    const tempMaxFields = (
        <>
            {showHp && hp && (
                <label className="gm-stats-field">
                    <span>{t('gm.statsTemp')}</span>
                    <input
                        key={`temp-${hp.temp ?? 0}-${version}`}
                        type="number" min={0} inputMode="numeric"
                        defaultValue={hp.temp ?? 0}
                        onKeyDown={commitOnEnter}
                        onBlur={ev => commit(ev.currentTarget, tempFieldOperation, String(hp.temp ?? 0))}
                    />
                </label>
            )}
            {showHp && <label className="gm-stats-field">
                <span>{t('gm.statsMax')}</span>
                <input
                    key={`max-${hp?.max ?? ''}-${version}`}
                    type="number" min={1} inputMode="numeric"
                    defaultValue={hp?.max ?? ''}
                    onKeyDown={commitOnEnter}
                    onBlur={ev => commit(ev.currentTarget, maxFieldOperation, String(hp?.max ?? ''))}
                />
            </label>}
        </>
    );
    const noteField = showNote && (
        <label className="gm-stats-field gm-stats-note">
            <span>{t('gm.statsNote')}</span>
            <input
                key={`note-${stats.note ?? ''}-${version}`}
                type="text" maxLength={200}
                defaultValue={stats.note ?? ''}
                placeholder={t('gm.statsNotePlaceholder')}
                onKeyDown={commitOnEnter}
                onBlur={ev => commit(ev.currentTarget, noteFieldOperation, stats.note ?? '')}
            />
        </label>
    );

    if (part === 'detail') {
        return <div className="gm-stats-detail" role="group" aria-label={label(t('gm.statsGroup'))}>{tempMaxFields}{noteField}{alerts}</div>;
    }
    if (part === 'inline') {
        const band = hpBarBand(hp);
        return (
            <div className="gm-stats-inline" role="group" aria-label={label(t('gm.statsGroup'))}>
                {showHp && (
                    <span className="gm-hp-cell">
                        {collapsible ? (
                            <button
                                ref={barRef}
                                type="button"
                                className={`gm-hp-bar${downClass}${band ? ` gm-health-${band}` : ''}`}
                                aria-expanded={hpOpen === true}
                                aria-label={`${t('gm.statsHpField')}: ${name}${hp ? '' : ` (${t('gm.statsHpNone')})`}`}
                                title={hp ? t('gm.statsHpFieldHint') : `${t('gm.statsHpNone')} · ${t('gm.statsHpFieldHint')}`}
                                onClick={onHpToggle}
                            >
                                <span className="gm-hp-bar-text">{hpText}</span>
                                <span className="gm-hp-track" aria-hidden="true"><span className="gm-hp-fill" style={{ width: `${hpBarPercent(hp)}%` }} /></span>
                            </button>
                        ) : (
                            <span className={`gm-hp-display${downClass}`}>{hpText}</span>
                        )}
                        <span ref={popoverRef} className="gm-hp-popover" hidden={!fieldOpen}>{expressionField}</span>
                    </span>
                )}
                {acField}
                {alerts}
                {cloudNotice}
            </div>
        );
    }
    return (
        <div className="gm-stats-row" role="group" aria-label={label(t('gm.statsGroup'))}>
            {showHp && <span className={`gm-hp-display${downClass}`}>{hpText}</span>}
            {showHp && expressionField}
            {alerts}
            {cloudNotice}
            {tempMaxFields}
            {acField}
            {noteField}
        </div>
    );
}
