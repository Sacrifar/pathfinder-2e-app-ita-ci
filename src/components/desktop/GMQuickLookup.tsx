import { formatMessage } from '../../utils/formatMessage';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { shouldFocusLookupOnSlash } from '../../utils/gmFollowTurn';
import { BrowseItemDetailBody, BrowseItemHeading } from '../browse/BrowseItemDetailModal';
import { lookupView, lookupDisplayName, LOOKUP_LIMIT, type LookupResult } from '../../services/quickLookup';
import { formerNameCategory } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import '../../styles/gm-quick-lookup.css';

const VISIBLE_OTHERS = 6;

const keyOf = (r: LookupResult) => `${r.category}:${r.id}`;

/**
 * Ricerca rapida del pannello GM (F6 L16-7): una casella compatta in riga con le azioni passate in `actions` (es. «Cheat sheet»);
 * primo risultato aperto nel dettaglio e lista degli altri in un popover sovrapposto allo statblock, chiuso con Esc o clic fuori.
 * `/` mette il fuoco sulla casella quando non si sta scrivendo in un campo.
 * La vista deriva solo dal testo cercato (nessun «ultimo percorso» memorizzato).
 */
export function GMQuickLookup({ actions }: { actions?: ReactNode }) {
    const { t, language } = useLanguage();
    const listId = useId();
    const rootRef = useRef<HTMLElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [popoverOpen, setPopoverOpen] = useState(true);
    const [query, setQuery] = useState('');
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    const [highlight, setHighlight] = useState(-1);
    const [expanded, setExpanded] = useState(false);
    const deferredQuery = useDeferredValue(query);
    const listRef = useRef<HTMLUListElement>(null);

    // Con l'interfaccia in inglese le traduzioni italiane non vengono caricate (~3,9 MB): la ricerca usa i nomi
    // inglesi e i vecchi nomi pre-remaster. In italiano le carica useLanguage prima di mostrare la pagina.
    const findFormer = useFormerNames();
    const view = useMemo(() => lookupView(deferredQuery, language, findFormer), [deferredQuery, language, findFormer]);
    const formerNote = (r: LookupResult) => {
        const category = formerNameCategory(r.category);
        return category && <FormerNameNote find={findFormer} category={category} item={r} query={deferredQuery} />;
    };

    const all = useMemo(() => (view.first ? [view.first, ...view.others] : []), [view]);
    const shown = (selectedKey && all.find(r => keyOf(r) === selectedKey)) || view.first;
    const others = all.filter(r => r !== shown);
    const visibleOthers = expanded ? others : others.slice(0, VISIBLE_OTHERS);
    const hidden = others.length - visibleOthers.length;
    const rowId = (i: number) => `${listId}-row-${i}`;

    const typeLabel = (r: LookupResult) => t(`gm.lookup.type.${r.category}`);

    const update = (value: string) => {
        setQuery(value);
        setSelectedKey(null);
        setHighlight(-1);
        setExpanded(false);
        setPopoverOpen(true);
    };

    const showPopover = popoverOpen && (view.status === 'results' || view.status === 'none');

    // `/` porta il fuoco sulla casella (non mentre si scrive in un campo né con una finestra modale aperta)
    useEffect(() => {
        const onKey = (e: globalThis.KeyboardEvent) => {
            const modalOpen = !!document.querySelector('[role="dialog"][aria-modal="true"]');
            if (!shouldFocusLookupOnSlash(e, e.target as HTMLElement | null, modalOpen)) return;
            // Ricerca nascosta (es. da telefono nella vista Mostro): il tasto non si assorbe, `/` resta quello della pagina
            const input = inputRef.current;
            if (!input || input.offsetParent === null) return;
            e.preventDefault();
            input.focus();
            input.select();
            setPopoverOpen(true);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    // Popover aperto: Esc o un clic fuori dalla ricerca lo chiudono (il testo cercato resta)
    useEffect(() => {
        if (!showPopover) return;
        const onKey = (e: globalThis.KeyboardEvent) => {
            if (e.key !== 'Escape' || e.defaultPrevented) return;
            setPopoverOpen(false);
            setHighlight(-1);
        };
        const onDown = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setPopoverOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onDown);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onDown);
        };
    }, [showPopover]);

    const choose = (r: LookupResult) => {
        setSelectedKey(keyOf(r));
        setHighlight(-1);
    };

    useEffect(() => {
        if (highlight < 0) return;
        document.getElementById(rowId(highlight))?.scrollIntoView?.({ block: 'nearest' });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [highlight]);

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            // Primo Esc: chiude il popover; secondo Esc: svuota la casella
            if (showPopover) { e.preventDefault(); e.stopPropagation(); setPopoverOpen(false); setHighlight(-1); }
            else if (query) { e.preventDefault(); e.stopPropagation(); update(''); setPopoverOpen(false); }
        } else if (e.key === 'ArrowDown') {
            if (!visibleOthers.length) return;
            e.preventDefault();
            setHighlight(h => Math.min(h + 1, visibleOthers.length - 1));
        } else if (e.key === 'ArrowUp') {
            if (!visibleOthers.length) return;
            e.preventDefault();
            setHighlight(h => Math.max(h - 1, -1));
        } else if (e.key === 'Enter') {
            const row = visibleOthers[highlight];
            if (row) { e.preventDefault(); choose(row); }
        }
    };

    return (
        <section className="gm-quick-lookup" aria-label={t('gm.lookup.title')} ref={rootRef}>
            <div className="gm-quick-lookup-bar">
                <div className="gm-quick-lookup-field">
                    <input
                        ref={inputRef}
                        type="search"
                        role="combobox"
                        aria-expanded={showPopover && visibleOthers.length > 0}
                        aria-controls={listId}
                        aria-activedescendant={highlight >= 0 ? rowId(highlight) : undefined}
                        aria-autocomplete="list"
                        aria-keyshortcuts="/"
                        aria-label={t('gm.lookup.title')}
                        title={`${t('gm.lookup.hint')} ${t('gm.lookup.shortcut')}`}
                        placeholder={`${t('gm.lookup.title')}… (/)`}
                        value={query}
                        onChange={e => update(e.target.value)}
                        onFocus={() => setPopoverOpen(true)}
                        onClick={() => setPopoverOpen(true)}
                        onKeyDown={onKeyDown}
                        autoComplete="off"
                        spellCheck={false}
                    />
                    {query && (
                        <button type="button" className="gm-quick-lookup-clear" onClick={() => { update(''); inputRef.current?.focus(); }} aria-label={t('gm.lookup.clear')} title={t('gm.lookup.clear')}>×</button>
                    )}
                </div>
                {actions}
            </div>
            {showPopover && (
            <div className="gm-quick-lookup-popover">
            {view.status === 'none' && (
                <p className="gm-quick-lookup-none" role="status">{formatMessage(t('gm.lookup.none'), { query: deferredQuery.trim() })}</p>
            )}
            {view.status === 'results' && shown && (
                <>
                    <article className="gm-quick-lookup-detail">
                        <span className="gm-quick-lookup-type">{typeLabel(shown)}</span>
                        <BrowseItemHeading item={shown.item} category={shown.category} />
                        {formerNote(shown)}
                        <div className="gm-quick-lookup-body">
                            <BrowseItemDetailBody item={shown.item} category={shown.category} />
                        </div>
                    </article>
                    {others.length > 0 && (
                        <>
                            <h3 className="gm-quick-lookup-others-title">{t('gm.lookup.others')}</h3>
                            <ul className="gm-quick-lookup-list" id={listId} role="listbox" aria-label={t('gm.lookup.others')} ref={listRef}>
                                {visibleOthers.map((r, i) => (
                                    <li key={keyOf(r)} id={rowId(i)} role="option" aria-selected={i === highlight}
                                        className={`gm-quick-lookup-row${i === highlight ? ' is-active' : ''}`}
                                        onClick={() => choose(r)}>
                                        <span className="gm-quick-lookup-row-name">{lookupDisplayName(r, language)}{formerNote(r)}</span>
                                        <span className="gm-quick-lookup-row-type">{typeLabel(r)}{r.level !== undefined && r.category !== 'spells' ? ` · ${t('ui.levelShort')} ${r.level}` : ''}</span>
                                    </li>
                                ))}
                            </ul>
                            {(hidden > 0 || expanded) && others.length > VISIBLE_OTHERS && (
                                <button type="button" className="btn btn-secondary gm-quick-lookup-more" onClick={() => { setExpanded(x => !x); setHighlight(-1); }}>
                                    {expanded ? t('gm.lookup.showFewer') : t('gm.lookup.showMore').replace('{n}', String(hidden))}
                                </button>
                            )}
                        </>
                    )}
                    {view.total > all.length && (
                        <p className="gm-quick-lookup-hint">{t('gm.lookup.capped').replace('{total}', String(view.total)).replace('{shown}', String(LOOKUP_LIMIT))}</p>
                    )}
                </>
            )}
            </div>
            )}
        </section>
    );
}
