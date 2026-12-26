import { formatMessage } from '../../utils/formatMessage';
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FocusEvent } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useCreatureTexts } from '../../hooks/useCreatureTexts';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { getCreatureIndex, loadCreature, type CreatureIndexEntry } from '../../data/creatureIndex';
import type { GMMonster } from '../../data/gmMonsters';
import { withNpcDefault } from '../../data/creatureNpcDefaults';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';
import {
    hasActiveFilters,
    getFilterOptions,
    loadBrowserState,
    normalizeFilters,
    queryCreatures,
    resetFilters,
    saveBrowserState,
    visibleRange,
    type CreatureBrowserState,
    type CreatureFilters,
} from '../../services/creatureSearch';
import { detailIsBelowList, focusLeavesLevelPair, swapReversedLevels } from './gmCreatureBrowserLogic';
import { localizeTrait } from '../../utils/traitLabel';
import { localizeArchiveAbilities, localizeMonsterForDisplay, localizedCreatureName, shownMonsterName } from '../../utils/summonLocalization';
import { MAX_PARTY_LEVEL, MIN_PARTY_LEVEL, relativeLevelBand, validateBoundedInteger, type RelativeLevelBand } from '../../utils/encounterBudget';
import { loadStoredParty, saveStoredParty } from '../../services/gmSessionCharacterParty';
import '../../styles/gm-creatures.css';

/** Altezza di una riga in px: deve coincidere con `--gm-creature-row` in gm-creatures.css (lista a righe fisse). */
const ROW_HEIGHT = 40;
/** Sul telefono la riga è un bersaglio di tocco: 44 px, nella stessa media query del CSS. */
const ROW_HEIGHT_PHONE = 44;
const PHONE_QUERY = '(max-width: 767.98px)';

const SIZE_KEYS: Record<string, string> = {
    tiny: 'gm.tiny', sm: 'gm.small', med: 'gm.medium', lg: 'gm.large', huge: 'gm.huge', grg: 'gm.gargantuan',
};

function parseLevelInput(text: string): number | null {
    if (text.trim() === '') return null;
    const value = Number(text);
    return Number.isFinite(value) ? Math.max(-1, Math.min(25, Math.round(value))) : null;
}

/**
 * Archivio creature: ricerca, filtri e lista scorrevole (virtualizzata) delle creature dei pack Foundry.
 * L'indice si carica solo quando la sezione viene aperta (il componente stesso e' caricato a richiesta dalla pagina).
 */
export interface GMCreatureBrowserProps {
    /** Crea una copia modificabile nel bestiario del GM. Chiamata solo dal pulsante: nessuna copia automatica. */
    onCopyToBestiary: (monster: GMMonster) => void | boolean;
}

const BAND_KEYS: Record<RelativeLevelBand, string> = {
    'too-weak': 'gm.archive.band.tooWeak',
    below: 'gm.archive.band.below',
    even: 'gm.archive.band.even',
    above: 'gm.archive.band.above',
    'too-strong': 'gm.archive.band.tooStrong',
};
const BAND_ORDER: readonly RelativeLevelBand[] = ['too-weak', 'below', 'even', 'above', 'too-strong'];

type DetailState ={ status: 'loading' } | { status: 'error' } | { status: 'ready'; monster: GMMonster };

export function GMCreatureBrowser({ onCopyToBestiary }: GMCreatureBrowserProps) {
    const { t, language } = useLanguage();
    useCreatureTexts(); // the Italian texts of abilities and descriptions load on demand: draw again when they arrive
    const [entries, setEntries] = useState<readonly CreatureIndexEntry[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<CreatureBrowserState>(loadBrowserState);
    const [selectedId, setSelectedId] = useState('');
    const deferredQuery = useDeferredValue(state.query);
    const hintId = useId();

    useEffect(() => {
        let cancelled = false;
        setLoadError(false);
        getCreatureIndex().then(
            loaded => { if (!cancelled) setEntries(loaded); },
            () => { if (!cancelled) setLoadError(true); },
        );
        return () => { cancelled = true; };
    }, [attempt]);

    useEffect(() => { saveBrowserState(state); }, [state]);

    // Livello del gruppo per i colori: la correzione scritta qui (condivisa con la tabella dell'incontro) o l'ultimo livello
    // derivato dai PG collegati. Senza nessuno dei due la lista resta senza colori.
    const [storedParty, setStoredParty] = useState(loadStoredParty);
    const [partyText, setPartyText] = useState(() => String(storedParty.override.level ?? ''));
    const [partyInvalid, setPartyInvalid] = useState(false);
    const partyLevel = storedParty.override.level ?? storedParty.derivedLevel ?? null;
    // Un valore non valido non cancella la correzione precedente: si segnala accanto al campo e i colori restano com'erano.
    const handlePartyLevel = (text: string) => {
        setPartyText(text);
        const input = validateBoundedInteger(text, MIN_PARTY_LEVEL, MAX_PARTY_LEVEL);
        if (input.kind === 'invalid') { setPartyInvalid(true); return; }
        setPartyInvalid(false);
        const next = { ...storedParty, override: { ...(input.kind === 'valid' ? { level: input.value } : {}), ...(storedParty.override.size !== undefined ? { size: storedParty.override.size } : {}) } };
        setStoredParty(next);
        saveStoredParty(next);
    };

    const options = useMemo(() => (entries ? getFilterOptions(entries) : null), [entries]);
    // «Scambiati»: o la coppia e' ancora al contrario nello stato (caricato dal browser), o li ha appena scambiati l'uscita dal campo
    const [swapAnnounced, setSwapAnnounced] = useState(false);
    const swapped = normalizeFilters(state.filters).swapped || swapAnnounced;
    const results = useMemo(
        () => (entries ? queryCreatures(entries, deferredQuery, state.filters, language) : []),
        [entries, deferredQuery, state.filters, language],
    );
    const selected = useMemo(() => entries?.find(entry => entry.id === selectedId) ?? null, [entries, selectedId]);

    // Statblock completo: il JSON della creatura (un solo shard) si carica al clic e si converte; le risposte vecchie si scartano.
    const [detail, setDetail] = useState<DetailState>({ status: 'loading' });
    const [detailAttempt, setDetailAttempt] = useState(0);
    const [copiedName, setCopiedName] = useState<string | null>(null);
    useEffect(() => {
        setCopiedName(null);
        if (!selectedId) return;
        let cancelled = false;
        setDetail({ status: 'loading' });
        loadCreature(selectedId).then(
            creature => {
                if (cancelled) return;
                setDetail(creature
                    ? { status: 'ready', monster: withNpcDefault(foundryCreatureToGMMonster(creature, { id: `db:${selectedId}` }), selectedId) }
                    : { status: 'error' });
            },
            () => { if (!cancelled) setDetail({ status: 'error' }); },
        );
        return () => { cancelled = true; };
        // I tratti restano slug nello statblock: la lingua si applica alla resa, non serve ricaricare al cambio lingua.
    }, [selectedId, detailAttempt]);

    const handleCopy = (monster: GMMonster) => {
        if (onCopyToBestiary(monster) === false) { setCopiedName(null); return; }
        // Lo stesso nome che la copia mostra nel bestiario; la copia salvata resta in inglese
        setCopiedName(shownMonsterName(monster, language));
    };

    // Lista virtualizzata: si disegnano solo le righe visibili.
    const listRef = useRef<HTMLDivElement>(null);
    const [view, setView] = useState({ scrollTop: 0, height: 480 });
    const updateView = useCallback(() => {
        const el = listRef.current;
        if (el) setView({ scrollTop: el.scrollTop, height: el.clientHeight });
    }, []);
    useEffect(() => {
        updateView();
        window.addEventListener('resize', updateView);
        return () => window.removeEventListener('resize', updateView);
    }, [updateView, entries]);
    useEffect(() => {
        if (listRef.current) listRef.current.scrollTop = 0;
        updateView();
    }, [results, updateView]);

    const rowHeight = useMediaQuery(PHONE_QUERY) ? ROW_HEIGHT_PHONE : ROW_HEIGHT;
    const { start, end } = visibleRange(view.scrollTop, view.height, rowHeight, results.length);

    const setFilter = (patch: Partial<CreatureFilters>) =>
        setState(current => ({ ...current, filters: { ...current.filters, ...patch } }));
    const setLevel = (patch: Partial<Pick<CreatureFilters, 'minLevel' | 'maxLevel'>>) => { setSwapAnnounced(false); setFilter(patch); };
    // Uscendo da uno dei due campi di livello, una coppia al contrario viene scambiata anche nei campi (non solo nella ricerca)
    // Non si scambia passando da un campo all'altro (si sta ancora scrivendo la coppia): solo quando il focus esce da entrambi.
    const minLevelRef = useRef<HTMLInputElement>(null);
    const maxLevelRef = useRef<HTMLInputElement>(null);
    const handleLevelBlur = (e: FocusEvent<HTMLInputElement>) => {
        if (!focusLeavesLevelPair(e.relatedTarget, [minLevelRef.current, maxLevelRef.current])) return;
        if (!swapReversedLevels(state.filters).swapped) return;
        setSwapAnnounced(true);
        setState(current => ({ ...current, filters: swapReversedLevels(current.filters).filters }));
    };

    // Su mobile il dettaglio sta sotto la lista: dopo il clic su una creatura lo si porta in vista (affiancato non si muove nulla).
    const listBoxRef = useRef<HTMLElement>(null);
    const detailRef = useRef<HTMLElement>(null);
    // Due scorrimenti per ogni clic: subito (il browser lo limita alla fine della pagina, che finche' c'e' solo «Caricamento…» e' corta)
    // e di nuovo a statblock pronto, quando la pagina e' abbastanza lunga da portare il dettaglio in cima.
    // La seconda tappa non parte se nel frattempo l'utente ha scorso o toccato la pagina (es. e' risalito alla lista).
    const detailReady = detail.status === 'ready' && detail.monster.id === `db:${selectedId}`;
    const userMovedRef = useRef(false);
    const scrolledForRef = useRef('');
    useEffect(() => {
        const mark = () => { userMovedRef.current = true; };
        const events = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
        events.forEach(name => window.addEventListener(name, mark, { passive: true }));
        return () => events.forEach(name => window.removeEventListener(name, mark));
    }, []);
    useEffect(() => {
        const list = listBoxRef.current;
        const detailEl = detailRef.current;
        if (!selectedId || !list || !detailEl) return;
        if (scrolledForRef.current !== selectedId) { scrolledForRef.current = selectedId; userMovedRef.current = false; }
        else if (userMovedRef.current) return;
        if (!detailIsBelowList(list.getBoundingClientRect().bottom, detailEl.getBoundingClientRect().top)) return;
        const reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        detailEl.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
    }, [selectedId, detailReady]);

    const rarityLabel = (rarity: string) => { const key = `gm.${rarity}`; const label = t(key); return label === key ? rarity : label; };
    const sizeLabel = (size: string) => (SIZE_KEYS[size] ? t(SIZE_KEYS[size]) : size);
    const traitLabel = (slug: string) => localizeTrait(slug, language, t, true);

    if (loadError) {
        return (
            <div className="gm-panel gm-creatures-message" role="alert">
                <p>{t('gm.archive.loadError')}</p>
                <button type="button" className="btn btn-secondary" onClick={() => setAttempt(n => n + 1)}>{t('gm.retry')}</button>
            </div>
        );
    }
    if (!entries || !options) {
        return <div className="gm-panel gm-creatures-message" role="status">{t('gm.archive.loading')}</div>;
    }

    const filters = state.filters;
    return (
        <div className="gm-creatures">
            <section className="gm-panel gm-creatures-controls" aria-label={t('gm.archive.title')}>
                <label className="gm-creatures-search">
                    {t('gm.archive.search')}
                    <input
                        type="search"
                        value={state.query}
                        placeholder={t('gm.archive.searchPlaceholder')}
                        aria-describedby={hintId}
                        onChange={e => setState(current => ({ ...current, query: e.target.value }))}
                    />
                </label>
                <p id={hintId} className="gm-creatures-hint">{t('gm.archive.searchHint')}</p>
                <div className="gm-creatures-filters">
                    <label>
                        {t('gm.archive.minLevel')}
                        <input
                            type="number"
                            min={options.minLevel}
                            max={options.maxLevel}
                            value={filters.minLevel ?? ''}
                            ref={minLevelRef}
                            onChange={e => setLevel({ minLevel: parseLevelInput(e.target.value) })}
                            onBlur={handleLevelBlur}
                        />
                    </label>
                    <label>
                        {t('gm.archive.maxLevel')}
                        <input
                            type="number"
                            min={options.minLevel}
                            max={options.maxLevel}
                            value={filters.maxLevel ?? ''}
                            ref={maxLevelRef}
                            onChange={e => setLevel({ maxLevel: parseLevelInput(e.target.value) })}
                            onBlur={handleLevelBlur}
                        />
                    </label>
                    <label>
                        {t('gm.rarity')}
                        <select value={filters.rarity ?? ''} onChange={e => setFilter({ rarity: e.target.value })}>
                            <option value="">{t('gm.archive.any')}</option>
                            {options.rarities.map(value => <option key={value} value={value}>{rarityLabel(value)}</option>)}
                        </select>
                    </label>
                    <label>
                        {t('gm.size')}
                        <select value={filters.size ?? ''} onChange={e => setFilter({ size: e.target.value })}>
                            <option value="">{t('gm.archive.any')}</option>
                            {options.sizes.map(value => <option key={value} value={value}>{sizeLabel(value)}</option>)}
                        </select>
                    </label>
                    <label>
                        {t('gm.archive.type')}
                        <select value={filters.creatureType ?? ''} onChange={e => setFilter({ creatureType: e.target.value })}>
                            <option value="">{t('gm.archive.any')}</option>
                            {options.creatureTypes.map(value => <option key={value} value={value}>{traitLabel(value)}</option>)}
                        </select>
                    </label>
                    <label>
                        {t('gm.archive.source')}
                        <select value={filters.source ?? ''} onChange={e => setFilter({ source: e.target.value })}>
                            <option value="">{t('gm.archive.any')}</option>
                            {options.sources.map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </label>
                </div>
                <div className="gm-creatures-party">
                    <label>
                        {t('gm.archive.partyLevel')}
                        <input
                            type="number"
                            inputMode="numeric"
                            min={MIN_PARTY_LEVEL}
                            max={MAX_PARTY_LEVEL}
                            value={partyText}
                            placeholder={storedParty.derivedLevel !== undefined ? String(storedParty.derivedLevel) : '—'}
                            aria-describedby={`${hintId}-party`}
                            aria-invalid={partyInvalid || undefined}
                            onChange={e => handlePartyLevel(e.target.value)}
                        />
                    </label>
                    {partyInvalid && (
                        <p className="gm-creatures-invalid" role="alert">
                            {t('gm.encounter.invalidNumber')
                                .replace('{min}', String(MIN_PARTY_LEVEL))
                                .replace('{max}', String(MAX_PARTY_LEVEL))
                                .replace('{current}', partyLevel === null ? t('gm.archive.partyLevelNone') : String(partyLevel))}
                        </p>
                    )}
                    <p id={`${hintId}-party`} className="gm-creatures-hint">
                        {partyLevel === null ? t('gm.archive.partyLevelNone') : t('gm.archive.partyLevelAuto').replace('{value}', String(partyLevel))}
                        {' · '}{t('gm.archive.partyLevelHint')}
                    </p>
                    {partyLevel !== null && (
                        <ul className="gm-creatures-legend">
                            {BAND_ORDER.map(band => (
                                <li key={band} className="gm-creature-level" data-band={band}>{t(BAND_KEYS[band])}</li>
                            ))}
                        </ul>
                    )}
                </div>
                <div className="gm-creatures-toolbar">
                    {/* Il conteggio deriva dalla ricerca differita; finche' la lista non e' aggiornata e' "occupato" e non viene annunciato a ogni tasto. */}
                    <span className="gm-creatures-count" role="status" aria-busy={state.query !== deferredQuery}>
                        {t(results.length === 1 ? 'gm.archive.count.one' : 'gm.archive.count').replace('{shown}', String(results.length)).replace('{total}', String(entries.length))}
                    </span>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!hasActiveFilters(filters)}
                        onClick={() => { setSwapAnnounced(false); setState(current => resetFilters(current)); }}
                    >
                        {t('gm.archive.reset')}
                    </button>
                </div>
                {swapped && <p className="gm-creatures-note" role="status">{t('gm.archive.swapped')}</p>}
            </section>

            <div className="gm-creatures-body">
                <section ref={listBoxRef} className="gm-panel gm-creatures-listbox" aria-label={t('gm.archive.listLabel')}>
                    {results.length === 0 ? (
                        <p className="gm-creatures-message" role="status">{t('gm.archive.noResults')}</p>
                    ) : (
                        <div ref={listRef} className="gm-creatures-scroll" onScroll={updateView}>
                            <ul
                                className="gm-creatures-rows"
                                style={{ paddingTop: start * rowHeight, paddingBottom: (results.length - end) * rowHeight }}
                            >
                                {results.slice(start, end).map(entry => {
                                    const band = partyLevel !== null ? relativeLevelBand(partyLevel, entry.level) : undefined;
                                    return (
                                    <li key={entry.id}>
                                        <button
                                            type="button"
                                            className={`gm-creature-row${entry.id === selectedId ? ' selected' : ''}`}
                                            aria-pressed={entry.id === selectedId}
                                            onClick={() => setSelectedId(entry.id)}
                                        >
                                            <span className="gm-creature-level" data-band={band} title={band ? t(BAND_KEYS[band]) : undefined}>{t('gm.archive.levelShort')} {entry.level}</span>
                                            {/* Solo il nome mostrato: l'ordine dell'elenco resta quello di `queryCreatures` */}
                                            <span className="gm-creature-name">{localizedCreatureName(entry.name, language)}</span>
                                            <span className="gm-creature-source">{entry.source}</span>
                                        </button>
                                    </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </section>

                <aside ref={detailRef} className="gm-creatures-detail" aria-live="polite">
                    {!selected && <p className="gm-panel gm-creatures-hint">{t('gm.archive.selectHint')}</p>}
                    {selected && (detail.status === 'loading' || (detail.status === 'ready' && detail.monster.id !== `db:${selectedId}`)) && <p className="gm-panel gm-creatures-message" role="status">{t('gm.archive.statblockLoading')}</p>}
                    {selected && detail.status === 'error' && (
                        <div className="gm-panel gm-creatures-message" role="alert">
                            <p>{t('gm.archive.statblockError')}</p>
                            <button type="button" className="btn btn-secondary" onClick={() => setDetailAttempt(n => n + 1)}>{t('gm.retry')}</button>
                        </div>
                    )}
                    {selected && detail.status === 'ready' && detail.monster.id === `db:${selectedId}` && (
                        <>
                            <div className="gm-creatures-detail-bar">
                                <button type="button" className="btn btn-primary" onClick={() => handleCopy(detail.monster)}>
                                    {t('gm.archive.copy')}
                                </button>
                                {language === 'it' && <p className="gm-creatures-hint">{t('gm.archive.englishContent')}</p>}
                            </div>
                            {copiedName !== null && <p className="gm-creatures-copied" role="status">{formatMessage(t('gm.archive.copied'), { name: copiedName })}</p>}
                            {/* Élite / Debole: il risultato e' una copia nuova nel bestiario (stesso percorso del pulsante di copia), l'archivio non cambia */}
                            <GMMonsterStatBlock monster={localizeMonsterForDisplay(detail.monster, language)} adjustSource={detail.monster}
                                logMonster={localizeArchiveAbilities(detail.monster, language)} onSaveAdjusted={handleCopy} />
                        </>
                    )}
                </aside>
            </div>
        </div>
    );
}
