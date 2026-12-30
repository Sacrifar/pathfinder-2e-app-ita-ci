import { catalogNameMatches } from '../../data/formerCatalogNames';
import { matchesText } from '../../utils/searchText';
import { formatMessage } from '../../utils/formatMessage';
import '../../styles/gm-session.css';
import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import type { GMMonster } from '../../utils/gmMonsterStorage';
import { clampMonsterCopies, MAX_MONSTER_COPIES } from '../../services/gmSessionLogic';
import { shownMonsterName } from '../../utils/summonLocalization';

/** Bestiary monsters whose English or Italian name contains the text (case-insensitive); an empty text keeps them all. */
function filterMonsters(monsters: GMMonster[], query: string, language: string): GMMonster[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return monsters;
    // The name shown in Italian for a copy from the archive counts too (the search finds what the list says)
    return monsters.filter(m => catalogNameMatches('creatures', m, needle) || matchesText(shownMonsterName(m, language), needle));
}

export interface GMAddCreaturePopoverProps {
    monsters: GMMonster[];
    /** Monster shown in the stat block column (highlighted in the list) */
    selectedMonsterId?: string;
    onSelectMonster?: (id: string) => void;
    /** Adds `count` numbered copies of the monster to the initiative; resolves true when the write succeeded */
    onAddCopies: (monster: GMMonster, count: number) => Promise<boolean>;
    /** Rolls the monster's initiative (3D dice); `secret` = GM only */
    onRollInitiative: (monster: GMMonster, secret: boolean) => void;
    /** Adds a free-text combatant ("quick combatant"); resolves true when the write succeeded */
    onAddQuick: (name: string, initiative: number, isNpc?: boolean) => Promise<boolean>;
}

/**
 * F6 L16-6: «+ Creatura» button of the tracker bar and the popover under it (a sheet as wide as the card below 768 px): Bestiary with search,
 * «× N» + «Add» + «Roll initiative» + «GM only» per monster, and the quick combatant form. It replaces the «Bestiary monsters» block that used
 * to sit at the bottom of the column. Esc closes it and gives the focus back to the button; a click outside closes it too.
 */
export function GMAddCreaturePopover({ monsters, selectedMonsterId, onSelectMonster, onAddCopies, onRollInitiative, onAddQuick }: GMAddCreaturePopoverProps) {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    /** «× N» field text per monster id (raw while typing, normalized on blur / on «Add»; default 1) */
    const [copiesText, setCopiesText] = useState<Record<string, string>>({});
    const [quickName, setQuickName] = useState('');
    const [quickInit, setQuickInit] = useState<number | ''>('');
    /** «PNG» box of the quick combatant (off by default; the bestiary rows take it from the creature's own «PNG» setting) */
    const [quickNpc, setQuickNpc] = useState(false);
    /** Last thing added, read out by the live region */
    const [lastAdded, setLastAdded] = useState('');
    const wrapRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const quickNameRef = useRef<HTMLInputElement>(null);

    const focusOn = (element: HTMLElement | null) => { if (element && typeof element.focus === 'function') element.focus(); };
    const close = (refocus: boolean) => {
        setOpen(false);
        if (refocus) focusOn(buttonRef.current);
    };

    // The search field takes the focus when the popover opens
    useEffect(() => {
        if (open) focusOn(searchRef.current);
    }, [open]);

    // A click outside closes it (the focus goes where the click went); Esc closes it from anywhere (the focus may have been lost, e.g. on a button
    // that just got disabled). When the focus is inside, the wrapper's own onKeyDown handles Esc first and stops it here.
    useEffect(() => {
        const doc = wrapRef.current?.ownerDocument;
        if (!open || !doc) return;
        const onPointer = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target && !wrapRef.current?.contains(target)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close(true);
        };
        doc.addEventListener('pointerdown', onPointer);
        doc.addEventListener('keydown', onKey);
        return () => {
            doc.removeEventListener('pointerdown', onPointer);
            doc.removeEventListener('keydown', onKey);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` only touches state setters and refs
    }, [open]);

    // What is drawn: the Italian name in Italian (the GM's own, or the translation of a copy from the archive), the English one otherwise.
    // What the session receives is decided by `onAddCopies` (sessionNames.ts `writtenMonsterName`), never by this name.
    const displayName = (m: GMMonster) => shownMonsterName(m, language) || t('gm.unnamed');
    const visible = filterMonsters(monsters, query, language);
    const addedMessage = (name: string, count: number) => formatMessage(t('gm.addCreature.added'), { name, count });

    const handleAdd = async (m: GMMonster) => {
        const count = clampMonsterCopies(copiesText[m.id] ?? '1');
        setCopiesText(texts => ({ ...texts, [m.id]: String(count) }));
        const added = await onAddCopies(m, count);
        setLastAdded(added ? addedMessage(displayName(m), count) : t('gm.addCreature.failed'));
    };

    const handleQuick = async (event: React.FormEvent) => {
        event.preventDefault();
        const name = quickName.trim();
        if (!name) return;
        const initiative = quickInit === '' ? 0 : quickInit;
        const added = await (quickNpc ? onAddQuick(name, initiative, true) : onAddQuick(name, initiative));
        if (!added) { // the fields stay as they are so the GM can try again
            setLastAdded(t('gm.addCreature.failed'));
            return;
        }
        setLastAdded(addedMessage(name, 1));
        setQuickName('');
        setQuickInit('');
        setQuickNpc(false);
        focusOn(quickNameRef.current); // the submit button is disabled again: keep the focus in the form for the next one
    };

    return (
        <div
            className="gm-add-creature"
            ref={wrapRef}
            onKeyDown={event => {
                if (open && event.key === 'Escape') {
                    event.stopPropagation();
                    close(true);
                }
            }}
        >
            <button
                type="button"
                id="gm-add-creature-btn"
                ref={buttonRef}
                className={`btn btn-secondary gm-add-creature-btn${open ? ' open' : ''}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls="gm-add-creature-panel"
                aria-label={t('gm.addCreature.label')}
                title={t('gm.addCreature.label')}
                onClick={() => setOpen(current => !current)}
            >
                <Icon name="plus" /> <span>{t('gm.addCreature.button')}</span>
            </button>
            {open && (
                <div id="gm-add-creature-panel" className="gm-add-creature-panel" role="dialog" aria-label={t('gm.addCreature.label')}>
                    <div className="gm-add-creature-head">
                        <h4 className="gm-add-creature-title"><Icon name="monster" /> {t('gm.sessionBestiaryInit')} ({monsters.length})</h4>
                        <button type="button" className="btn btn-ghost gm-add-creature-close" aria-label={t('actions.close')} title={t('actions.close')} onClick={() => close(true)}>
                            <Icon name="close" />
                        </button>
                    </div>
                    <input
                        ref={searchRef}
                        type="search"
                        className="gm-add-creature-search"
                        aria-label={t('gm.addCreature.search')}
                        placeholder={t('gm.addCreature.search')}
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                    />
                    {monsters.length === 0 && <p className="gm-session-hint">{t('gm.sessionNoMonstersHint')}</p>}
                    {monsters.length > 0 && visible.length === 0 && <p className="gm-session-hint">{t('gm.addCreature.none')}</p>}
                    <ul className="gm-add-creature-list">
                        {visible.map(m => {
                            const isSelected = selectedMonsterId === m.id;
                            return (
                                <li key={m.id} className={`gm-add-creature-row${isSelected ? ' selected' : ''}`}>
                                    <div className="gm-add-creature-name">
                                        <strong>{displayName(m)}</strong>
                                        <span className="gm-add-creature-level">({t('gm.level')} {m.level})</span>
                                        {onSelectMonster && (
                                            <button
                                                type="button"
                                                className="btn btn-ghost gm-add-creature-view"
                                                aria-label={`${t('gm.viewStatBlock')}: ${displayName(m)}`}
                                                title={t('gm.viewStatBlock')}
                                                onClick={() => onSelectMonster(m.id)}
                                            >
                                                <Icon name="eye" />
                                            </button>
                                        )}
                                    </div>
                                    <div className="gm-add-creature-actions">
                                        <label className="gm-copies-field">
                                            ×
                                            <input
                                                className="gm-copies-input"
                                                aria-label={`${t('gm.sessionCopiesCount')}: ${displayName(m)}`}
                                                type="number"
                                                min={1}
                                                max={MAX_MONSTER_COPIES}
                                                value={copiesText[m.id] ?? '1'}
                                                onChange={event => setCopiesText(texts => ({ ...texts, [m.id]: event.target.value }))}
                                                onBlur={event => setCopiesText(texts => ({ ...texts, [m.id]: String(clampMonsterCopies(event.target.value)) }))}
                                            />
                                        </label>
                                        <button type="button" className="btn btn-primary gm-add-creature-add" title={t('gm.sessionAddCopiesHint')} onClick={() => handleAdd(m)}>
                                            <Icon name="plus" /> {t('actions.add')}
                                        </button>
                                        <button type="button" className="btn btn-secondary" title={t('l10n.initPublicTitle')} onClick={() => { close(true); onRollInitiative(m, false); }}>
                                            <Icon name="dice-d20" /> {t('gm.sessionRollPublic')}
                                        </button>
                                        <button type="button" className="btn btn-secondary" title={t('l10n.initSecretTitle')} onClick={() => { close(true); onRollInitiative(m, true); }}>
                                            <Icon name="lock" /> {t('gm.sessionSecret')}
                                        </button>
                                    </div>
                                    {/* UX-10: the quantity counts only for «Add»; say it where the GM sees both buttons */}
                                    {clampMonsterCopies(copiesText[m.id] ?? '1') > 1 && <p className="gm-session-hint gm-roll-one-hint">{t('gm.addCreature.rollOne')}</p>}
                                </li>
                            );
                        })}
                    </ul>
                    <form className="gm-add-creature-quick" onSubmit={handleQuick}>
                        <h4 className="gm-add-creature-subtitle">{t('gm.sessionQuickCombatant')}</h4>
                        <div className="gm-add-creature-quick-fields">
                            <input
                                ref={quickNameRef}
                                className="gm-quick-name"
                                aria-label={t('gm.quickName')}
                                placeholder={t('gm.quickName')}
                                value={quickName}
                                onChange={event => setQuickName(event.target.value)}
                            />
                            <label className="gm-add-creature-quick-init">
                                {t('gm.sessionInitiative')}
                                <input
                                    type="number"
                                    value={quickInit}
                                    placeholder="0"
                                    onChange={event => setQuickInit(event.target.value === '' ? '' : parseInt(event.target.value, 10))}
                                />
                            </label>
                            <label className="gm-add-creature-quick-npc" title={t('gm.npcToggleHint')}>
                                <input type="checkbox" aria-describedby="gm-quick-npc-hint" checked={quickNpc} onChange={event => setQuickNpc(event.target.checked)} />
                                {t('gm.npcTag')}
                            </label>
                            <button type="submit" className="btn btn-primary" disabled={!quickName.trim()}>
                                {t('gm.sessionAddCombatant')}
                            </button>
                        </div>
                        <p id="gm-quick-npc-hint" className="gm-session-hint">{t('gm.npcToggleHint')}</p>
                    </form>
                    <p className="gm-add-creature-status" role="status" aria-live="polite">{lastAdded}</p>
                </div>
            )}
        </div>
    );
}
