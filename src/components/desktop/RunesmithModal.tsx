import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Runesmith Class Management Modal
 * Tabs: Overview (rune DC, limits) / Runes (repertoire + etched runes) / Feats
 */

import React, { useMemo, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { getActiveFeats } from '../../utils/featSlotUsage';
import '../../styles/runesmith-modal.css';
import { DetailModal } from './DetailModal';
import type { Character } from '../../types/character';
import { findRune, getRunesAvailableAtLevel } from '../../data/runesmithRunes';
import { getRuneInvocation, runeDamageTypeLabel } from '../../data/runesmithRunesIt';
import { getFeats } from '../../data/pf2e-loader';
import { getContentNameIt } from '../../data/translations';
import {
    addCatalogRune,
    canSwapLexiconRune,
    resetLexiconSwap,
    swapLexiconRune,
    applyDiacritic,
    getInvokedDiacritics,
    markDiacriticInvoked,
    resetInvokedDiacritic,
    resetAllInvokedDiacritics,
    removeDiacritic,
    etchRune,
    getInvokeRange,
    getInvokeRuneCount,
    getMaxEtchedRunes,
    getRepertoireSize,
    getRuneCounteractRank,
    getRuneDC,
    getRunesmithData,
    getRunicOptimizationDamage,
    removeEtchedRune,
    setTattooInvoked,
    removeRepertoireRune,
} from '../../utils/runesmithRunes';
import { getTraceWithSongFrequency, hasRunicTattoo } from '../../utils/runesmithSimpleFeats';
import { fadeAllTracedRunes, getRuneInvocationNumbers, getTracedRunes, removeTracedRune, traceRune } from '../../utils/runesmithTrace';
import { getRunesmithInvocationInfo } from '../../utils/runesmithInvocations';
import { hasLivingLexicon } from '../../utils/runesmithSimpleFeats';
import { getFormulaPicks, getFundamentalFormulas, getPropertyFormulaOptions, getPropertyFormulaSlots, setFormulaPick } from '../../utils/runesmithFormulas';

interface RunesmithModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    initialTab?: ModalTab;
}

type ModalTab = 'overview' | 'runes' | 'feats';

export const RunesmithModal: React.FC<RunesmithModalProps> = ({ isOpen, onClose, character, onCharacterUpdate, initialTab = 'overview' }) => {
    const { t, language } = useLanguage();
    const [tab, setTab] = useState<ModalTab>(initialTab);
    const [pickId, setPickId] = useState('');
    const [invoked, setInvoked] = useState<string | null>(null);
    const [swapOld, setSwapOld] = useState('');
    const [swapNew, setSwapNew] = useState('');

    const data = getRunesmithData(character);
    const level = character.level || 1;
    const repSize = getRepertoireSize(level, character);
    const maxEtched = getMaxEtchedRunes(level);
    const runeDC = getRuneDC(character);
    const invokeCount = getInvokeRuneCount(character);
    const song = getTraceWithSongFrequency(character);
    const tattooAvailable = hasRunicTattoo(character);
    const invocationInfo = getRunesmithInvocationInfo(character);

    const runesmithFeats = useMemo(() => {
        const owned = new Set(getActiveFeats(character).map(f => f.featId));
        return getFeats()
            .filter(f => f.traits.includes('runesmith') && (owned.has(f.id) || (f.rawId && owned.has(f.rawId))))
            .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getActiveFeats legge solo feats e variantRules
    }, [character.feats, character.variantRules]);

    const songLabel = song === 'at-will' ? t('runesmith.atWill')
        : song === 'once-per-round' ? t('runesmith.oncePerRound')
            : song === 'once-per-10-minutes' ? t('runesmith.oncePer10') : null;

    const learnable = useMemo(() => {
        const known = new Set(data.repertoire.map(r => r.name));
        return getRunesAvailableAtLevel(level).filter(r => !known.has(r.name));
    }, [data.repertoire, level]);

    const knownDiacritics = useMemo(
        () => data.repertoire.map(r => findRune(r.name)).filter((r): r is NonNullable<typeof r> => !!r?.diacritic),
        [data.repertoire],
    );

    const add = () => {
        if (!pickId) return;
        onCharacterUpdate(addCatalogRune(character, pickId));
        setPickId('');
    };

    const tabs: { id: ModalTab; label: string; badge?: string }[] = [
        { id: 'overview', label: t('runesmith.overview') },
        { id: 'runes', label: t('runesmith.runes'), badge: `${data.repertoire.length}/${repSize}` },
        { id: 'feats', label: t('runesmith.feats'), badge: String(runesmithFeats.length) },
    ];

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('runesmith.title')}
            actions={<button className="btn-primary class-modal-close" onClick={onClose}>{t('runesmith.close')}</button>}
        >
            <div className="runesmith-modal-content">
                <div className="runesmith-tabs">
                    {tabs.map(x => (
                        <button key={x.id} className={`runesmith-tab ${tab === x.id ? 'active' : ''}`} onClick={() => setTab(x.id)}>
                            {x.label}{x.badge && <span className="badge">({x.badge})</span>}
                        </button>
                    ))}
                </div>

                {tab === 'overview' && (
                    <div className="runesmith-overview">
                        <div className="runesmith-stat-grid">
                            <div className="runesmith-stat"><span>{t('runesmith.runeDC')}</span><strong>{runeDC ?? '-'}</strong></div>
                            <div className="runesmith-stat"><span>{t('runesmith.counteract')}</span><strong>{getRuneCounteractRank(level)}</strong></div>
                            <div className="runesmith-stat"><span>{t('runesmith.known')}</span><strong>{data.repertoire.length}/{repSize}</strong></div>
                            <div className="runesmith-stat"><span>{t('runesmith.maxEtched')}</span><strong>{maxEtched}</strong></div>
                            <div className="runesmith-stat"><span>{t('runesmith.invokeRange')}</span><strong>{formatDistance(getInvokeRange(character), language)}</strong></div>
                            <div className="runesmith-stat"><span>{t('runesmith.invokeCount')}</span><strong>{Number.isFinite(invokeCount) ? invokeCount : t('runesmith.unlimited')}</strong></div>
                            {songLabel && <div className="runesmith-stat"><span>{t('runesmith.traceSong')}</span><strong>{songLabel}</strong></div>}
                            {level >= 7 && (
                                <div className="runesmith-stat"><span>{t('runesmith.runicOpt')}</span>
                                    <strong>{[1, 2, 3].map(r => getRunicOptimizationDamage(level, r)).join(' / ')}</strong></div>
                            )}
                        </div>
                        <p className="runesmith-note">{t('runesmith.keyAbility')}. {t('runesmith.runeLevel')}.</p>
                        {invocationInfo.length > 0 && (
                            <div className="runesmith-invocation-numbers">
                                <h4>{t('runesmith.invocationNumbers')}</h4>
                                <ul className="runesmith-list">
                                    {invocationInfo.map(info => {
                                        const feat = getFeats().find(f => f.id === info.id);
                                        const name = (language === 'it' && feat?.nameIt) || feat?.name || info.id;
                                        const parts: string[] = [];
                                        if (info.kind === 'heal') parts.push(`${t('runesmith.num.heal')} ${info.dice}`);
                                        if (info.kind === 'damage') parts.push(`${info.dice} ${t('runesmith.num.force')}`);
                                        if (info.kind === 'runestone') parts.push(`${t('runesmith.num.runestone').replace('{hp}', info.dice || '')}`);
                                        if (info.save && info.dc) parts.push(`${info.basic ? t('runesmith.num.basic') + ' ' : ''}${t(`saves.${info.save}`)} ${t('runesmith.num.vsDC')} ${info.dc}`);
                                        if (info.condition) parts.push(t(`runesmith.num.${info.condition}`));
                                        return <li key={info.id}><span>{name}</span><small>{parts.join(' · ')}</small></li>;
                                    })}
                                </ul>
                            </div>
                        )}
                        {level >= 2 && (
                            <div className="runesmith-formulas">
                                <h4>{t('runesmith.formulas')}</h4>
                                <p className="runesmith-note">{t('runesmith.formulasNote')}</p>
                                <ul className="runesmith-list">
                                    {getFundamentalFormulas(level).map(f => (
                                        <li key={`${f.group}:${f.name}`}><span>{language === 'it' ? f.nameIt ?? f.name : f.name}</span><small>{t(`runesmith.formulaGroup.${f.group}`)} · {language === 'it' ? 'Liv.' : 'Lv.'} {f.level}</small></li>
                                    ))}
                                </ul>
                                {getPropertyFormulaSlots(level) > 0 && (
                                    <>
                                        <h4>{t('runesmith.propertyFormulas')} ({getPropertyFormulaSlots(level)})</h4>
                                        {Array.from({ length: getPropertyFormulaSlots(level) }, (_, i) => {
                                            const picks = getFormulaPicks(character);
                                            const options = getPropertyFormulaOptions(level);
                                            return (
                                                <select key={i} value={picks[i] ?? ''} onChange={e => onCharacterUpdate(setFormulaPick(character, i, e.target.value))}>
                                                    <option value="">{t('runesmith.formulaSlot').replace('{n}', String(i + 1))}</option>
                                                    {options.map(o => (
                                                        <option key={o.key} value={o.key} disabled={picks.some((k, j) => j !== i && k === o.key)}>
                                                            {language === 'it' ? o.nameIt ?? o.name : o.name} ({t(`runesmith.formulaGroup.${o.kind}`)}, {language === 'it' ? 'Liv.' : 'Lv.'} {o.level})
                                                        </option>
                                                    ))}
                                                </select>
                                            );
                                        })}
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {tab === 'runes' && (
                    <div className="runesmith-runes">
                        <p className="runesmith-note">{t('runesmith.runeNote')}</p>

                        <h3>{t('runesmith.etched')} ({data.etched.length}/{maxEtched})</h3>
                        <p className="runesmith-note">{t('runesmith.fade')}</p>
                        {data.etched.length === 0 ? <p className="runesmith-empty">{t('runesmith.noEtched')}</p> : (
                            <ul className="runesmith-list">
                                {data.etched.map(n => (
                                    <li key={n}>
                                        <span>
                                            {(language === 'it' ? findRune(n)?.nameIt : undefined) ?? n}
                                            {knownDiacritics.length > 0 && (
                                                <select
                                                    className="runesmith-diacritic-select"
                                                    title={t('runesmith.diacritic')}
                                                    value={data.diacritics?.[n] ?? ''}
                                                    onChange={e => onCharacterUpdate(e.target.value ? applyDiacritic(character, n, e.target.value) : removeDiacritic(character, n))}
                                                >
                                                    <option value="">{t('runesmith.diacritic')}: {t('runesmith.tattooNone')}</option>
                                                    {knownDiacritics.map(d => <option key={d.name} value={d.name} disabled={!!d.uniqueApplied && getInvokedDiacritics(character).includes(d.name)}>{language === 'it' ? d.nameIt : d.name}</option>)}
                                                </select>
                                            )}
                                        </span>
                                        {data.diacritics?.[n] && findRune(data.diacritics[n])?.uniqueApplied && (
                                            <button className="btn-secondary" title={t('runesmith.invokeDiacriticHint')} onClick={() => onCharacterUpdate(markDiacriticInvoked(character, data.diacritics![n]))}>{t('runesmith.invokeDiacritic')}</button>
                                        )}
                                        <button className="btn-secondary" disabled={getTracedRunes(character).includes(n)} onClick={() => onCharacterUpdate(traceRune(character, n))}>{t('runesmith.trace')}</button>
                                        <button className="btn-secondary" onClick={() => onCharacterUpdate(removeEtchedRune(character, n))}>{t('runesmith.unetch')}</button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <div className="runesmith-traced">
                            <h3>{t('runesmith.traced')} ({getTracedRunes(character).length})</h3>
                            <p className="runesmith-note">{t('runesmith.tracedNote')} {t('runesmith.invokeLimit').replace('{n}', Number.isFinite(invokeCount) ? String(invokeCount) : t('runesmith.unlimited'))}</p>
                            {getTracedRunes(character).length === 0 ? <p className="runesmith-empty">{t('runesmith.noTraced')}</p> : (
                                <ul className="runesmith-list">
                                    {getTracedRunes(character).map(n => (
                                        <li key={n}>
                                            <span>{language === 'it' ? findRune(n)?.nameIt ?? n : n}{data.diacritics?.[n] ? ` + ${language === 'it' ? findRune(data.diacritics[n])?.nameIt ?? data.diacritics[n] : data.diacritics[n]}` : ''}</span>
                                            <button className="btn-secondary" onClick={() => { setInvoked(n); onCharacterUpdate(removeTracedRune(character, n)); }}>{t('runesmith.invokeRune')}</button>
                                            <button className="btn-secondary" onClick={() => onCharacterUpdate(removeTracedRune(character, n))}>{t('runesmith.fadeRune')}</button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {getTracedRunes(character).length > 1 && (
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(fadeAllTracedRunes(character))}>{t('runesmith.fadeAll')}</button>
                            )}
                            {invoked && (() => {
                                const rune = findRune(invoked);
                                const nums = getRuneInvocationNumbers(character, invoked);
                                return (
                                    <div className="runesmith-invocation-result">
                                        <strong>{t('runesmith.invoked')}: {language === 'it' ? rune?.nameIt ?? invoked : invoked}</strong>
                                        {nums && <div>{nums.dice} {runeDamageTypeLabel(nums.type, t)} · {t('runesmith.num.basic')} {t(`saves.${nums.save}`)} {t('runesmith.num.vsDC')} {nums.dc ?? '-'}</div>}
                                        {rune?.invocation && <div className="runesmith-detail">{getRuneInvocation(rune, language)}</div>}
                                        <button className="btn-secondary" onClick={() => setInvoked(null)}>{t('runesmith.close')}</button>
                                    </div>
                                );
                            })()}
                        </div>

                        {getInvokedDiacritics(character).length > 0 && (
                            <div className="runesmith-invoked">
                                <h3>{t('runesmith.invokedDiacritics')}</h3>
                                <p className="runesmith-note">{t('runesmith.invokedNote')}</p>
                                <ul className="runesmith-list">
                                    {getInvokedDiacritics(character).map(d => {
                                        const rune = findRune(d);
                                        return (
                                            <li key={d}>
                                                <span>{language === 'it' ? rune?.nameIt ?? d : d}</span>
                                                <button className="btn-secondary" onClick={() => onCharacterUpdate(resetInvokedDiacritic(character, d))}>{t('runesmith.resetInvoked')}</button>
                                            </li>
                                        );
                                    })}
                                </ul>
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(resetAllInvokedDiacritics(character))}>{t('runesmith.resetAllInvoked')}</button>
                            </div>
                        )}

                        {tattooAvailable && <PlanChoiceSummary character={character} ids={['runic-tattoo-']} />}
                        {tattooAvailable && data.tattoo && (
                            <div className="runesmith-tattoo-state">
                                <span>{data.tattoo}: {data.tattooInvoked ? t('runesmith.tattooDrained') : t('runesmith.tattooReady')}</span>
                                <button className="btn-secondary" disabled={!!data.tattooInvoked || getTracedRunes(character).includes(data.tattoo)} onClick={() => onCharacterUpdate(traceRune(character, data.tattoo!))}>{t('runesmith.trace')}</button>
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(setTattooInvoked(character, !data.tattooInvoked))}>
                                    {data.tattooInvoked ? t('runesmith.tattooRestore') : t('runesmith.tattooInvoke')}
                                </button>
                            </div>
                        )}

                        <h3>{t('runesmith.repertoire')} ({data.repertoire.length}/{repSize})</h3>
                        {data.repertoire.length === 0 ? <p className="runesmith-empty">{t('runesmith.noRepertoire')}</p> : (
                            <ul className="runesmith-list">
                                {data.repertoire.map(r => (
                                    <li key={r.name}>
                                        <span>
                                            {(language === 'it' ? findRune(r.name)?.nameIt : undefined) ?? r.name} <small>({language === 'it' ? 'Liv.' : 'Lv.'} {r.level})</small>
                                            {findRune(r.name)?.diacritic && <small> [{t('runesmith.diacritic')}]</small>}
                                            {findRune(r.name)?.invocation && <small className="runesmith-detail">{getRuneInvocation(findRune(r.name)!, language)}</small>}
                                        </span>
                                        <span>
                                            <button
                                                className="btn-primary"
                                                disabled={data.etched.includes(r.name) || !!findRune(r.name)?.diacritic}
                                                onClick={() => onCharacterUpdate(etchRune(character, r.name))}
                                            >{t('runesmith.etch')}</button>{' '}
                                            <button className="btn-secondary" onClick={() => onCharacterUpdate(removeRepertoireRune(character, r.name))}>{t('runesmith.remove')}</button>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {hasLivingLexicon(character) && (
                            <div className="runesmith-swap">
                                <h4>{t('runesmith.lexiconSwap')}</h4>
                                <p className="runesmith-note">{t('runesmith.lexiconSwapNote')}</p>
                                {data.lexiconSwapUsed ? (
                                    <div className="runesmith-add-row">
                                        <span>{t('runesmith.lexiconSwapUsed')}</span>
                                        <button className="btn-secondary" onClick={() => onCharacterUpdate(resetLexiconSwap(character))}>{t('runesmith.lexiconSwapReset')}</button>
                                    </div>
                                ) : (
                                    <div className="runesmith-add-row">
                                        <select value={swapOld} onChange={e => { setSwapOld(e.target.value); setSwapNew(''); }}>
                                            <option value="">{t('runesmith.lexiconSwapOld')}</option>
                                            {data.repertoire.map(r => <option key={r.name} value={r.name}>{(language === 'it' ? findRune(r.name)?.nameIt : undefined) ?? r.name}</option>)}
                                        </select>
                                        <select value={swapNew} disabled={!swapOld} onChange={e => setSwapNew(e.target.value)}>
                                            <option value="">{t('runesmith.lexiconSwapNew')}</option>
                                            {(() => {
                                                const oldLevel = data.repertoire.find(r => r.name === swapOld)?.level;
                                                const known = new Set(data.repertoire.map(r => r.name));
                                                return getRunesAvailableAtLevel(20).filter(r => r.level === oldLevel && !known.has(r.name))
                                                    .map(r => <option key={r.id} value={r.id}>{language === 'it' ? r.nameIt : r.name}</option>);
                                            })()}
                                        </select>
                                        <button className="btn-primary" disabled={!swapOld || !swapNew || !canSwapLexiconRune(character)}
                                            onClick={() => { onCharacterUpdate(swapLexiconRune(character, swapOld, swapNew)); setSwapOld(''); setSwapNew(''); }}>{t('runesmith.lexiconSwapDo')}</button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="runesmith-add">
                            <h4>{t('runesmith.addRune')}</h4>
                            {data.repertoire.length >= repSize ? <p className="runesmith-empty">{t('runesmith.repertoireFull')}</p> : (
                                <div className="runesmith-add-row">
                                    <select value={pickId} onChange={e => setPickId(e.target.value)}>
                                        <option value="">{t('runesmith.runeName')}</option>
                                        {learnable.map(r => (
                                            <option key={r.id} value={r.id}>
                                                {(language === 'it' ? r.nameIt : r.name)} ({language === 'it' ? 'Liv.' : 'Lv.'} {r.level}{r.diacritic ? `, ${t('runesmith.diacritic')}` : ''})
                                            </option>
                                        ))}
                                    </select>
                                    <button className="btn-primary" onClick={add}>{t('runesmith.add')}</button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {tab === 'feats' && (
                    <div className="runesmith-feats">
                        {runesmithFeats.length === 0 ? <p className="runesmith-empty">{t('runesmith.noFeats')}</p> : (
                            <ul className="runesmith-list">
                                {runesmithFeats.map(f => (
                                    <li key={f.id}><span>{language === 'it' ? getContentNameIt('feat', f.name) || f.name : f.name}</span><small>{language === 'it' ? 'Liv.' : 'Lv.'} {f.level}</small></li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};

export default RunesmithModal;
