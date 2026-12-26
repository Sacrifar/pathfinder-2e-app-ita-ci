import { Icon } from '../common/Icon';
import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useDraftNumber } from '../../hooks/useDraftNumber';
import { applyHPDelta } from '../../utils/hpAdjust';

/** Width of one number on the quick-adjust ruler (px); keep in sync with .hp-ruler-tick in desktop.css. */
const RULER_TICK_WIDTH = 44;

/** Quick buttons next to the ruler (negative = damage, positive = healing). */
const QUICK_HP_STEPS = [-10, -5, 5, 10];

interface HPManageModalProps {
    hp: { current: number; max: number };
    temporaryHP: number;
    /** `event` tells damage/healing applied by the modal (they wake an Unconscious character even if the HP stay the same); absent for temporary HP edits */
    onHPChange: (newHP: { current: number; temporary?: number }, event?: 'damage' | 'healing') => void;
    onClose: () => void;
    /** Extra content rendered at the end of the modal body (e.g. max HP override on mobile) */
    extra?: ReactNode;
    /** Penalty to the magical healing received (Oracle: Curse of Outpouring Life); 0/undefined hides the checkbox */
    magicalHealingPenalty?: number;
    /** Phone: the modal covers the HP bar, so it shows the current HP and what the last tap did */
    showLiveSummary?: boolean;
}

/** "Manage Hit Points" modal shared by the desktop survival header and the mobile sheet. */
export const HPManageModal: React.FC<HPManageModalProps> = ({ hp, temporaryHP, onHPChange, onClose, extra, magicalHealingPenalty = 0, showLiveSummary = false }) => {
    const { t } = useLanguage();
    useBackToClose(true, onClose);
    const [customHPValue, setCustomHPValue] = useState('');
    const [sliderValue, setSliderValue] = useState(0);
    const [magicalHealing, setMagicalHealing] = useState(false);
    // HP before the last damage / healing tap (the result shown is read from the props, as the parent saved it); `seq` restarts the flash
    const [lastTap, setLastTap] = useState<{ delta: number; current: number; temporary: number; seq: number } | null>(null);
    const rememberTap = (delta: number) => setLastTap(previous => ({ delta, current: hp.current, temporary: temporaryHP, seq: (previous?.seq ?? 0) + 1 }));
    const rulerRef = useRef<HTMLDivElement>(null);

    // Reset slider value when HP change externally
    const currentHp = hp.current;
    useEffect(() => {
        setSliderValue(0);
    }, [currentHp]);

    // Keep the ruler centred on the selected number (scrolling itself sets the value below).
    useEffect(() => {
        const ruler = rulerRef.current;
        if (!ruler) return;
        if (Math.round(ruler.scrollLeft / RULER_TICK_WIDTH) !== sliderValue + hp.max) {
            ruler.scrollLeft = (sliderValue + hp.max) * RULER_TICK_WIDTH;
        }
    }, [sliderValue, hp.max]);

    const clampRulerValue = (value: number) => Math.min(hp.max, Math.max(-hp.max, value));

    const handleRulerScroll = (e: React.UIEvent<HTMLDivElement>) => {
        setSliderValue(clampRulerValue(Math.round(e.currentTarget.scrollLeft / RULER_TICK_WIDTH) - hp.max));
    };

    // Mouse wheel scrolls the ruler sideways; a native listener is needed to call preventDefault.
    useEffect(() => {
        const ruler = rulerRef.current;
        if (!ruler) return;
        const onWheel = (e: WheelEvent) => {
            const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            if (delta === 0) return;
            e.preventDefault();
            ruler.scrollLeft += delta;
        };
        ruler.addEventListener('wheel', onWheel, { passive: false });
        return () => ruler.removeEventListener('wheel', onWheel);
    }, []);

    // Drag the ruler with the mouse (or touch) like a horizontal list.
    const dragRef = useRef<{ startX: number; startScroll: number } | null>(null);

    const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        dragRef.current = { startX: e.clientX, startScroll: e.currentTarget.scrollLeft };
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag) return;
        e.currentTarget.scrollLeft = drag.startScroll - (e.clientX - drag.startX);
    };

    const handleRulerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        dragRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    };

    const handleRulerKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        setSliderValue(value => clampRulerValue(value + step));
    };

    const handleDamage = (damage: number) => {
        rememberTap(-damage);
        onHPChange(applyHPDelta({ ...hp, temporary: temporaryHP }, -damage), 'damage');
    };

    // Not all healing is magical (rest, Treat Wounds): the penalty applies only while the box is ticked
    const healPenalty = magicalHealing && magicalHealingPenalty > 0 ? magicalHealingPenalty : 0;
    const handleHeal = (amount: number) => {
        const healed = Math.max(0, amount - healPenalty);
        rememberTap(healed); // the message reports the healing applied, not the one asked for
        onHPChange(applyHPDelta({ ...hp, temporary: temporaryHP }, healed), 'healing');
    };

    const handleSetTempHP = (amount: number) => {
        setLastTap(null); // a temporary HP edit is visible in its own field: the old message would mix it in
        onHPChange({ current: hp.current, temporary: Math.max(0, amount) });
    };
    // Only the final value is saved: «1» on the way to «17» would be read as another source of temporary HP (Rage)
    const tempField = useDraftNumber(temporaryHP, handleSetTempHP, { emptyValue: 0 });

    // «−5: HP 41 → 36», naming temporary HP when they changed too; a tap that changes nothing still answers
    const describeLastTap = (): string => {
        if (!lastTap) return '';
        const changes: string[] = [];
        if (lastTap.current !== hp.current) changes.push(`${t('stats.hpShort')} ${lastTap.current} → ${hp.current}`);
        if (lastTap.temporary !== temporaryHP) changes.push(`${t('hp.tempHP')} ${lastTap.temporary} → ${temporaryHP}`);
        const nothing = lastTap.delta > 0 && hp.current >= hp.max ? t('hp.liveFull') : t('hp.liveNoChange');
        return `${lastTap.delta < 0 ? '−' : '+'}${Math.abs(lastTap.delta)}: ${changes.join(' · ') || nothing}`;
    };

    const handleSliderApply = () => {
        if (sliderValue < 0) {
            handleDamage(Math.abs(sliderValue));
        } else if (sliderValue > 0) {
            handleHeal(sliderValue);
        }
        setSliderValue(0);
    };

    const handleCustomHP = () => {
        const value = parseInt(customHPValue);
        if (isNaN(value)) return;

        if (value < 0) {
            handleDamage(Math.abs(value));
        } else if (value > 0) {
            handleHeal(value);
        }
        setCustomHPValue('');
    };

    return (
        <div className="hp-modal-overlay" onClick={onClose}>
            <div className="hp-modal-content" role="dialog" aria-modal="true" aria-label={t('hp.manageTitle') || 'Manage Hit Points'} onClick={(e) => e.stopPropagation()}>
                <div className="hp-modal-header">
                    <h3>{t('hp.manageTitle') || 'Manage Hit Points'}</h3>
                    <button
                        className="hp-modal-close"
                        onClick={onClose}
                        title={t('actions.close') || 'Close'}
                        aria-label={t('ui.close')}
                    >
                        <Icon name="close" />
                    </button>
                </div>
                <div className="hp-modal-body">
                    {showLiveSummary && (
                        <div className="hp-live-summary" role="status">
                            <strong className="hp-live-value">
                                {t('stats.hpShort')} {hp.current}/{hp.max}{temporaryHP > 0 && <span className="hp-live-temp"> (+{temporaryHP})</span>}
                            </strong>
                            <span key={lastTap?.seq ?? 0} className={`hp-live-change${lastTap ? (lastTap.delta < 0 ? ' damage' : ' heal') : ''}`}>{describeLastTap()}</span>
                        </div>
                    )}
                    {magicalHealingPenalty > 0 && (
                        <label className="hp-controls-section hp-magical-healing">
                            <input type="checkbox" checked={magicalHealing} onChange={e => setMagicalHealing(e.target.checked)} />
                            {' '}{(t('hp.magicalHealingPenalty') || 'Magical healing (curse penalty -{n})').replace('{n}', String(magicalHealingPenalty))}
                        </label>
                    )}
                    <div className="hp-controls-section slider">
                        <span className="hp-controls-label">{t('hp.quickAdjust') || 'Quick Adjust'}</span>
                        <div className="hp-ruler-container">
                            {/* Numbers run left (negative: damage, red) and right (positive: healing, green) of 0 */}
                            <div
                                className="hp-ruler"
                                ref={rulerRef}
                                role="slider"
                                tabIndex={0}
                                aria-label={t('hp.quickAdjust') || 'Quick Adjust'}
                                aria-valuemin={-hp.max}
                                aria-valuemax={hp.max}
                                aria-valuenow={sliderValue}
                                onScroll={handleRulerScroll}
                                onKeyDown={handleRulerKey}
                                onPointerDown={handleRulerPointerDown}
                                onPointerMove={handleRulerPointerMove}
                                onPointerUp={handleRulerPointerUp}
                                onPointerCancel={handleRulerPointerUp}
                            >
                                <div className="hp-ruler-spacer" />
                                {Array.from({ length: hp.max * 2 + 1 }, (_, index) => {
                                    const value = index - hp.max;
                                    return (
                                        <div
                                            key={value}
                                            className={`hp-ruler-tick ${value < 0 ? 'damage' : 'heal'} ${value === sliderValue ? 'active' : ''}`}
                                        >
                                            <span className="hp-ruler-mark" />
                                            <span className="hp-ruler-number">{value}</span>
                                        </div>
                                    );
                                })}
                                <div className="hp-ruler-spacer" />
                            </div>
                            <div className="hp-ruler-pointer" aria-hidden="true" />
                            <button
                                className="hp-btn apply"
                                onClick={handleSliderApply}
                                disabled={sliderValue === 0}
                                style={{ marginTop: '8px', width: '100%' }}
                            >
                                {t('hp.apply') || 'Apply'}
                            </button>
                        </div>
                        {/* Fixed steps for big hits/heals: applied at once, same path as the ruler and the custom field */}
                        {showLiveSummary && <span className="hp-quick-hint">{t('hp.quickImmediate')}</span>}
                        <div className="hp-quick-buttons">
                            {QUICK_HP_STEPS.map(delta => {
                                const amount = Math.abs(delta);
                                const isDamage = delta < 0;
                                return (
                                    <button
                                        key={delta}
                                        type="button"
                                        className={`hp-btn ${isDamage ? 'damage' : 'heal'}`}
                                        onClick={() => (isDamage ? handleDamage(amount) : handleHeal(amount))}
                                        aria-label={(t(isDamage ? 'hp.quickDamage' : 'hp.quickHeal') || (isDamage ? 'Take {n} damage' : 'Heal {n} HP')).replace('{n}', String(amount))}
                                    >
                                        {isDamage ? '−' : '+'}{amount}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="hp-controls-section custom">
                        <span className="hp-controls-label">{t('hp.customHP') || 'Custom HP'}</span>
                        <input
                            type="number"
                            className="hp-custom-input"
                            aria-label={t('hp.customHP') || 'Custom HP'}
                            placeholder={t('hp.customValue') || 'Enter value'}
                            value={customHPValue}
                            onChange={(e) => setCustomHPValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    handleCustomHP();
                                }
                            }}
                        />
                        <button
                            className="hp-btn apply"
                            onClick={handleCustomHP}
                            disabled={!customHPValue}
                        >
                            {t('hp.apply') || 'Apply'}
                        </button>
                    </div>
                    {/* Fixed convention under the field: the placeholder alone was cut off on narrow screens */}
                    <span className="hp-temp-info">{t('hp.customHint') || '− damage, + healing'}</span>

                    <div className="hp-controls-section custom">
                        <span className="hp-controls-label">{t('hp.tempHP') || 'Temporary HP'}</span>
                        <div className="hp-temp-controls">
                            <input
                                type="number"
                                className="hp-custom-input"
                                aria-label={t('hp.tempHP') || 'Temporary HP'}
                                placeholder={t('hp.tempValue') || 'Set temp HP'}
                                {...tempField.inputProps}
                                min={0}
                            />
                            <button
                                className="hp-btn temp"
                                onClick={() => {
                                    tempField.discard();
                                    handleSetTempHP(0);
                                }}
                                disabled={temporaryHP <= 0}
                                title={t('ui.clearTempHP')}
                            >
                                {t('hp.clear') || 'Clear'}
                            </button>
                        </div>
                        {temporaryHP > 0 && (
                            <span className="hp-temp-info">{t('hp.currentTemp') || 'Current'}: {temporaryHP}</span>
                        )}
                    </div>
                    {extra}
                </div>
            </div>
        </div>
    );
};
