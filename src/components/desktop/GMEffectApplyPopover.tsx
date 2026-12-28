import '../../styles/gm-session.css';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { getReceivedEffects, type EffectDef } from '../../data/effectLibrary';
import { effectChoiceOptions, effectChoiceTitle } from '../../utils/effectChoiceLabels';
import { defaultEffectChoices, effectMaxRank, normalizeEffectChoices, visibleEffectChoices } from '../../utils/effectInstances';
import {
    applyEffectToTarget, buildEffectPayload, effectDisplayName, effectNoteLines, searchReceivedEffects, EFFECT_APPLY_LIST_LIMIT,
    type EffectApplyHandlers,
} from '../../utils/gmEffectApply';
import { buildStrikeApplyTargets, type ApplyTarget, type StrikeApplyTargets } from '../../utils/strikeEffectApply';
import { hasWeaponChoice } from '../../utils/weaponChoiceEffects';

export interface GMEffectApplyPopoverProps extends EffectApplyHandlers {
    /** Righe-creatura del tracker (id della riga, nome, iniziativa) */
    rows: ReadonlyArray<{ id: string; name: string; total?: number }>;
    /** Giocatori presenti (uid del membro, nome del personaggio) */
    players: ReadonlyArray<{ uid: string; characterName: string }>;
    /** Solo per i test (nessun DOM per il clic): pannello gia' aperto */
    initialOpen?: boolean;
}

type Done = Record<string, 'done' | 'gone' | 'error'>;
const keyOf = (target: ApplyTarget) => `${target.kind}:${target.id}`;

/**
 * L-E5b-2. «Applica effetto…» nella barra del tracker del GM: ricerca tra gli effetti subiti (maledizioni, trappole, aure nemiche), grado e
 * scelte dove la voce li chiede, poi un clic sul bersaglio. Giocatore = l'effetto gli arriva come regalo e si accende da solo sulla sua scheda;
 * creatura = una riga nel commento della sua riga del tracker. Nessuna logica di scrittura qui (vedi `gmEffectApply.ts`).
 * Chi lo monta lo nasconde nelle sessioni senza GM: i giocatori non possono ricevere regali dal GM e non c'e' chi li invii.
 */
export function GMEffectApplyPopover({ rows, players, onPlayerEffect, onMonsterNote, initialOpen }: GMEffectApplyPopoverProps) {
    const { t, language } = useLanguage();
    const panelId = useId();
    const [open, setOpen] = useState(initialOpen ?? false);
    const [query, setQuery] = useState('');
    const [selectedId, setSelectedId] = useState<string | undefined>();
    const [rank, setRank] = useState(1);
    const [choices, setChoices] = useState<Record<string, string>>({});
    const [done, setDone] = useState<Done>({});
    const wrapRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const close = (refocus: boolean) => {
        setOpen(false);
        if (refocus) buttonRef.current?.focus?.();
    };
    useEffect(() => { if (open) searchRef.current?.focus?.(); }, [open]);
    // Clic fuori o Esc chiudono (come «+ Creatura»)
    useEffect(() => {
        const doc = wrapRef.current?.ownerDocument;
        if (!open || !doc) return;
        const onPointer = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target && !wrapRef.current?.contains(target)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(true); };
        doc.addEventListener('pointerdown', onPointer);
        doc.addEventListener('keydown', onKey);
        return () => { doc.removeEventListener('pointerdown', onPointer); doc.removeEventListener('keydown', onKey); };
    }, [open]);

    // Not the effects on a picked weapon (weaponChoiceEffects.ts): the GM does not have the player's inventory to choose from; the player switches them on
    const all = useMemo(() => getReceivedEffects().filter(def => !hasWeaponChoice(def)), []);
    // I nomi italiani si caricano dopo l'avvio: si ricalcola al cambio di lingua
    const results = useMemo(() => searchReceivedEffects(query, language, all), [query, language, all]);
    const shown = results.slice(0, EFFECT_APPLY_LIST_LIMIT);
    // Held by id over the whole catalog, not over the filtered list: changing the search must not drop the chosen effect
    const selected: EffectDef | undefined = useMemo(() => selectedId === undefined ? undefined : all.find(def => def.id === selectedId), [all, selectedId]);
    const targets = useMemo(() => buildStrikeApplyTargets({ rows, players }), [rows, players]);
    const payload = selected ? buildEffectPayload(selected, rank, choices) : undefined;
    const name = selected ? effectDisplayName(selected, language) : '';

    const select = (def: EffectDef) => {
        setSelectedId(def.id);
        setRank(def.rankable ? Math.min(effectMaxRank(def), def.level) : def.level);
        setChoices(defaultEffectChoices(def));
        setDone({});
    };
    const changeChoice = (def: EffectDef, flag: string, value: string) => { setChoices(normalizeEffectChoices(def, { ...choices, [flag]: value })); setDone({}); };

    const apply = async (target: ApplyTarget) => {
        if (!selected || !payload) return;
        try {
            const { line, alternatives } = effectNoteLines(selected, language);
            const written = await applyEffectToTarget({ onPlayerEffect, onMonsterNote }, target, payload, line, alternatives);
            setDone(prev => ({ ...prev, [keyOf(target)]: written ? 'done' : 'gone' }));
        } catch {
            setDone(prev => ({ ...prev, [keyOf(target)]: 'error' }));
        }
    };

    const group = (kind: ApplyTarget['kind'], labelKey: string, list: StrikeApplyTargets['monsters']) => list.length === 0 ? null
        : <div className="gm-effect-apply-group" role="group" aria-label={t(labelKey)}>
            <span className="gm-effect-apply-group-title">{t(labelKey)}</span>
            {list.map(row => {
                const state = done[keyOf({ kind, id: row.id })];
                return <button key={row.id} type="button" className={`gm-effect-apply-target${state ? ` is-${state}` : ''}`} disabled={!payload} onClick={() => void apply({ kind, id: row.id })}>
                    <span>{row.label}</span>
                    {state === 'done' && <span className="gm-effect-apply-state" role="status"><Icon name="check" /> {t(kind === 'player' ? 'gm.effectApply.sent' : 'gm.effectApply.noted')}</span>}
                    {state === 'gone' && <span className="gm-effect-apply-state" role="status">{t('gm.effectApply.gone')}</span>}
                    {state === 'error' && <span className="gm-effect-apply-state" role="alert">{t('gm.effectApply.error')}</span>}
                </button>;
            })}
        </div>;
    const noTargets = targets.monsters.length === 0 && targets.players.length === 0;

    return (
        <div className="gm-effect-apply" ref={wrapRef} onKeyDown={event => { if (open && event.key === 'Escape') { event.stopPropagation(); close(true); } }}>
            <button
                type="button"
                ref={buttonRef}
                className={`btn btn-secondary gm-effect-apply-btn${open ? ' open' : ''}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                title={t('gm.effectApply.label')}
                onClick={() => setOpen(current => !current)}
            >
                <Icon name="force" /> <span>{t('gm.effectApply.button')}</span>
            </button>
            {open && (
                <div id={panelId} className="gm-effect-apply-panel" role="dialog" aria-label={t('gm.effectApply.label')}>
                    <div className="gm-effect-apply-head">
                        <h4 className="gm-effect-apply-title">{t('gm.effectApply.title')} ({all.length})</h4>
                        <button type="button" className="btn btn-ghost gm-effect-apply-close" aria-label={t('actions.close')} title={t('actions.close')} onClick={() => close(true)}>
                            <Icon name="close" />
                        </button>
                    </div>
                    <input
                        ref={searchRef}
                        type="search"
                        className="gm-effect-apply-search"
                        aria-label={t('gm.effectApply.search')}
                        placeholder={t('gm.effectApply.search')}
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                    />
                    {results.length === 0 && <p className="gm-session-hint">{t('gm.effectApply.none')}</p>}
                    <ul className="gm-effect-apply-list" role="listbox" aria-label={t('gm.effectApply.title')}>
                        {shown.map(def => (
                            <li key={def.id} role="option" aria-selected={def.id === selectedId}>
                                <button type="button" className={`gm-effect-apply-row${def.id === selectedId ? ' selected' : ''}`} onClick={() => select(def)}>{effectDisplayName(def, language)}</button>
                            </li>
                        ))}
                    </ul>
                    {results.length > shown.length && <p className="gm-session-hint">{t('gm.effectApply.more').replace('{count}', String(results.length - shown.length))}</p>}
                    {selected && (
                        <div className="gm-effect-apply-detail">
                            <strong className="gm-effect-apply-selected">{name}</strong>
                            {selected.rankable && (
                                <label className="gm-effect-apply-field">
                                    <span>{t(selected.rankIsLevel ? selected.levelLabelKey ?? 'effects.kineticistLevel' : 'effects.rank')}</span>
                                    <select value={rank} onChange={event => { setRank(Number(event.target.value)); setDone({}); }}>
                                        {Array.from({ length: effectMaxRank(selected) - selected.level + 1 }, (_, i) => selected.level + i).map(r => (
                                            <option key={r} value={r}>{t(selected.rankIsLevel ? 'effects.levelOption' : 'effects.rankOption').replace('{rank}', String(r))}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            {visibleEffectChoices(selected, choices).map(c => (
                                <label className="gm-effect-apply-field" key={c.flag}>
                                    <span>{effectChoiceTitle(c, t)}</span>
                                    <select value={choices[c.flag] ?? ''} onChange={event => changeChoice(selected, c.flag, event.target.value)}>
                                        {!c.options.some(o => o.value === choices[c.flag]) && <option value="">{t('effects.choose')}</option>}
                                        {effectChoiceOptions(c, t, language).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </label>
                            ))}
                            <p className="gm-session-hint">{t('gm.effectApply.hint')}</p>
                            {noTargets && <p className="gm-session-hint">{t('gm.effectApply.noTargets')}</p>}
                            {group('player', 'gm.strikeApply.players', targets.players)}
                            {group('monster', 'gm.strikeApply.monsters', targets.monsters)}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
