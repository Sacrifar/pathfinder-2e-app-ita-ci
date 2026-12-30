import { formatMessage } from '../../utils/formatMessage';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { GMMonster } from '../../utils/gmMonsterStorage';
import {
    addEncounter, creatureLine, duplicateEncounter, readGMEncounters, MAX_ENCOUNTER_COUNT, MAX_ENCOUNTER_CREATURES, MAX_ENCOUNTER_HAZARDS,
    MAX_ENCOUNTER_NAME, MAX_ENCOUNTERS, planEncounterStart, removeEncounter, renameEncounter, saveGMEncounters, updateEncounter,
    GM_ENCOUNTER_LIBRARY_KEY, type EncounterDraft, type GMEncounter,
} from '../../utils/gmEncounterLibrary';
import { GM_ENCOUNTERS_SYNCED_EVENT } from '../../utils/gmEncounterLibrarySync';
import { listenGMArchive, mergeGMFields } from '../../utils/gmArchiveEditor';
import { MAX_HAZARD_LEVEL, MIN_HAZARD_LEVEL, validateBoundedInteger } from '../../utils/encounterBudget';
import { encounterRecovery, notifyGMEncountersChanged, syncGMEncountersThrottled } from '../../services/gmEncounterLibrary';
import { GMArchiveWarning } from './GMArchiveWarning';
import { subscribeToAuth } from '../../services/firebaseSync';
import { addSessionMonsterBatch } from '../../services/gmSession';
import { SESSION_MISSING } from '../../services/gmSessionBatch';
import { statblockStats } from '../../services/gmCombatantStats';
import { loadHazards, saveHazards } from '../../services/gmSessionCharacterParty';
import { countLabel } from '../../utils/gmEnclibLabels';
import { shownMonsterName } from '../../utils/summonLocalization';
import { shownEntryName, writtenMonsterName } from '../../utils/sessionNames';
import { GMEncounterLibraryBackup } from './GMEncounterLibraryBackup';
import { GMDeleteConfirm } from './GMDeleteConfirm';
import '../../styles/gm-encounters.css';

export interface GMEncounterLibraryProps {
    /** Codice della sessione GM in corso (solo a sessione caricata): senza, «Avvia nella sessione» non e' disponibile. */
    sessionCode?: string;
    /** Il bestiario del GM, riletto dal pannello a ogni sincronizzazione. */
    monsters: readonly GMMonster[];
    /** Dopo un avvio riuscito: il pannello aggiorna il riquadro della difficolta' (che legge i pericoli all'apertura) e mostra la tabella. */
    onStarted?: () => void;
}

interface StartReport {
    name: string;
    added: number;
    hazards: number;
    /** I pericoli non si sono potuti salvare su questo dispositivo (le creature sono state aggiunte). */
    hazardsFailed: boolean;
    missing: string[];
    droppedHazards: number;
}

const emptyDraft = (): EncounterDraft => ({ name: '', creatures: [], hazards: [], notes: '' });
const encounterDraft = ({ name, notes, creatures, hazards }: GMEncounter): EncounterDraft => ({ name, notes, creatures, hazards });

export function GMEncounterLibrary({ sessionCode, monsters, onStarted }: GMEncounterLibraryProps) {
    const { t, language } = useLanguage();
    const [{ encounters, ok }, setLibrary] = useState(readGMEncounters);
    const [editor, setEditor] = useState<{ id?: string; draft: EncounterDraft; deleted?: boolean; edited?: boolean } | null>(null);
    const [renaming, setRenaming] = useState<(GMEncounter & { edited?: boolean }) | null>(null);
    const deletedRename = ok && renaming && !encounters.some(e => e.id === renaming.id) ? renaming : null;
    const [deleting, setDeleting] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const markDirty = useCallback((changed: boolean) => {
        setDirty(changed);
        if (changed) setEditor(open => open && { ...open, edited: true });
    }, []);
    const [storageError, setStorageError] = useState(false);
    const [limitReached, setLimitReached] = useState(false);
    const [signedIn, setSignedIn] = useState(false);
    const [starting, setStarting] = useState(false);
    const startingRef = useRef(false);
    const [startError, setStartError] = useState<'failed' | 'missing' | null>(null);
    const [report, setReport] = useState<StartReport | null>(null);

    useEffect(() => {
        const unsubscribe = subscribeToAuth(user => {
            setSignedIn(!!user);
            if (user) void syncGMEncountersThrottled({ force: true });
        });
        const reload = () => {
            const latest = readGMEncounters();
            setLibrary(latest);
            if (!latest.ok) return;
            setRenaming(open => !open || open.edited ? open : latest.encounters.find(e => e.id === open.id) ?? null);
            setEditor(open => {
                if (!open?.id || open.edited || open.deleted) return open;
                const row = latest.encounters.find(e => e.id === open.id);
                if (!row) return null;
                const draft = encounterDraft(row);
                if (JSON.stringify(draft) === JSON.stringify(open.draft)) return open;
                return { id: row.id, draft };
            });
        };
        const resync = () => { void syncGMEncountersThrottled(); };
        const onVisibility = () => { if (document.visibilityState === 'visible') resync(); };
        const stop = listenGMArchive(GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTERS_SYNCED_EVENT, reload);
        window.addEventListener('online', resync);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            unsubscribe();
            stop();
            window.removeEventListener('online', resync);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    // The name that is SAVED in an encounter line and written in the session: as the GM wrote it (never the app's translation)
    const monsterName = (m: GMMonster) => writtenMonsterName(m, language) || t('gm.unnamed');
    // What is DRAWN: the reader's language (a creature copied from the archive reads in Italian; one made by hand stays as written)
    const monsterShown = (m: GMMonster) => shownMonsterName(m, language) || t('gm.unnamed');
    const handMadeIds = new Set(monsters.filter(m => !m.source?.trim()).map(m => m.id));
    const lineName = (line: { name: string; monsterId: string }) => shownEntryName({ name: line.name, isMonster: true, monsterId: line.monsterId }, language, handMadeIds);
    const knownIds = new Set(monsters.map(m => m.id));

    const published = (previous: GMEncounter[], next: GMEncounter[]) => {
        setStorageError(false);
        notifyGMEncountersChanged(previous, next);
        setLibrary({ encounters: next, ok: true });
    };

    const persist = (change: (current: GMEncounter[]) => GMEncounter[] | undefined) => {
        if (!ok) return;
        const latest = readGMEncounters();
        if (!latest.ok) { setLibrary(latest); return; }
        const next = change(latest.encounters);
        if (!next) {
            setLibrary(latest);
            setLimitReached(latest.encounters.length >= MAX_ENCOUNTERS);
            return;
        }
        // on failure the panel keeps the previous list: no notice whose retry would write `next`
        if (!saveGMEncounters(next, false)) {
            if (!readGMEncounters().ok) setLibrary({ encounters, ok: false });
            else setStorageError(true);
            return;
        }
        published(latest.encounters, next);
        return next;
    };

    /** Un nuovo incontro o una copia oltre il tetto non si salvano: lo si dice invece di non fare nulla. */
    const atLimit = (): boolean => {
        const full = encounters.length >= MAX_ENCOUNTERS;
        setLimitReached(full);
        return full;
    };

    const saveEditor = (draft: EncounterDraft) => {
        if (!editor) return;
        if (!editor.id && atLimit()) return;
        if (persist(current => {
            if (!editor.id || editor.deleted) return addEncounter(current, draft);
            const latest = current.find(e => e.id === editor.id);
            if (!latest) {
                setEditor({ ...editor, deleted: true });
                setStorageError(false);
                return;
            }
            const opened = { ...editor.draft, notes: editor.draft.notes ?? '' };
            return updateEncounter(current, editor.id, mergeGMFields<EncounterDraft>(opened, draft, latest));
        })) {
            setEditor(null);
            setLimitReached(false);
        }
    };

    const start = async (encounter: GMEncounter) => {
        if (!sessionCode || startingRef.current) return;
        startingRef.current = true;
        setStarting(true);
        setStartError(null);
        setReport(null);
        try {
            const plan = planEncounterStart(encounter, monsters, loadHazards(sessionCode).length);
            // Tutto o niente: una sola scrittura per tutte le creature (numerazione di F6 L1). Se fallisce, ne' creature ne' pericoli.
            const items = plan.copies.map(({ monster, count, note }) => ({
                monster: {
                    name: monsterName(monster), monsterId: monster.id, dex: monster.dex,
                    stats: { ...statblockStats(monster), ...(note ? { note } : {}) },
                    ...(monster.isNpc === true ? { isNpc: true } : {}),
                }, count,
            }));
            if (items.length > 0) await addSessionMonsterBatch(sessionCode, items);
            // I pericoli (locali) si scrivono solo a creature aggiunte; `saveHazards` non segnala errori, quindi si rilegge.
            let hazardsSaved = plan.hazards.length;
            if (plan.hazards.length > 0) {
                saveHazards(sessionCode, [...loadHazards(sessionCode), ...plan.hazards]);
                const stored = new Set(loadHazards(sessionCode).map(h => h.id));
                if (!plan.hazards.every(h => stored.has(h.id))) hazardsSaved = 0;
            }
            setReport({
                name: encounter.name,
                added: plan.copies.reduce((sum, copy) => sum + copy.count, 0),
                hazards: hazardsSaved,
                hazardsFailed: hazardsSaved < plan.hazards.length,
                missing: plan.missing.map(line => `${line.count}× ${lineName(line)}`),
                droppedHazards: plan.droppedHazards,
            });
            onStarted?.();
        } catch (err) {
            console.error('Starting the encounter failed:', err);
            setStartError(err instanceof Error && err.message === SESSION_MISSING ? 'missing' : 'failed');
        } finally {
            startingRef.current = false;
            setStarting(false);
        }
    };

    const summary = (encounter: GMEncounter) => t('gm.enclib.summary')
        .replace('{creatures}', countLabel(t, 'gm.enclib.n.creatures', encounter.creatures.reduce((sum, c) => sum + c.count, 0)))
        .replace('{hazards}', countLabel(t, 'gm.enclib.n.hazards', encounter.hazards.length));

    return (
        <section className="gm-session-card gm-enclib" aria-label={t('gm.enclib.title')}>
            <div className="gm-enclib-heading">
                <h2>{t('gm.enclib.title')}</h2>
                <button type="button" className="btn btn-primary" disabled={!!editor || !ok} onClick={() => { setStorageError(false); if (!atLimit()) setEditor({ draft: emptyDraft() }); }}>
                    {t('gm.enclib.new')}
                </button>
            </div>
            <p>{t('gm.enclib.description')}</p>
            <p className="gm-enclib-details">{signedIn ? t('gm.enclib.cloudOn') : t('gm.enclib.cloudOff')}</p>
            {!sessionCode && <p className="gm-enclib-details">{t('gm.enclib.noSession')}</p>}
            {!ok && <GMArchiveWarning source={encounterRecovery} signedIn={signedIn} message={t('gm.enclib.readError')}
                retry={() => setLibrary(readGMEncounters())} />}
            {storageError && <p className="gm-encounter-warning" role="alert">{t('gm.enclib.saveError')}</p>}
            {limitReached && <p className="gm-encounter-warning" role="alert">{t('gm.enclib.limit').replace('{max}', String(MAX_ENCOUNTERS))}</p>}
            {startError && <p className="gm-encounter-warning" role="alert">{t(startError === 'missing' ? 'gm.enclib.startMissing' : 'gm.enclib.startError')}</p>}
            {report && (
                <div className="gm-enclib-report" role="status">
                    <p>{formatMessage(t('gm.enclib.started'), {
                        name: report.name,
                        creatures: countLabel(t, 'gm.enclib.n.addedCreatures', report.added),
                        hazards: countLabel(t, 'gm.enclib.n.loadedHazards', report.hazards),
                    })}</p>
                    {report.missing.length > 0 && (
                        <p className="gm-encounter-warning">{t('gm.enclib.missingCreatures')} {report.missing.join(', ')}</p>
                    )}
                    {report.hazardsFailed && <p className="gm-encounter-warning" role="alert">{t('gm.enclib.hazardsError')}</p>}
                    {report.droppedHazards > 0 && (
                        <p className="gm-encounter-warning">{countLabel(t, 'gm.enclib.droppedHazards', report.droppedHazards, { max: MAX_ENCOUNTER_HAZARDS })}</p>
                    )}
                </div>
            )}

            {deletedRename && (
                <div className="gm-enclib-rename">
                    <p role="alert">{t('gm.deletedElsewhere')}</p>
                    <input aria-label={t('gm.enclib.rename')} maxLength={MAX_ENCOUNTER_NAME} value={deletedRename.name}
                        onChange={event => setRenaming({ ...deletedRename, name: event.target.value })} />
                    <button type="button" className="btn btn-primary" disabled={!deletedRename.name.trim()} onClick={() => {
                        if (persist(current => addEncounter(current, deletedRename))) setRenaming(null);
                    }}>{t('gm.saveAsNew')}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setRenaming(null)}>{t('actions.cancel')}</button>
                </div>
            )}
            {editor && (
                <EncounterEditor
                    key={editor.id ?? 'new'}
                    initial={editor.draft}
                    onDirty={markDirty}
                    monsters={monsters}
                    monsterName={monsterName}
                    monsterShown={monsterShown}
                    lineName={lineName}
                    isNew={!editor.id}
                    deleted={editor.deleted}
                    onSave={saveEditor}
                    onCancel={() => { setEditor(null); setStorageError(false); }}
                />
            )}

            {ok && encounters.length === 0 && !editor && <p>{t('gm.enclib.empty')}</p>}
            <ul className="gm-enclib-list">
                {encounters.map(encounter => {
                    const { id } = encounter;
                    return (
                        <li key={id}>
                            {renaming?.id === id ? (
                                <form className="gm-enclib-rename" onSubmit={event => {
                                    event.preventDefault();
                                    const next = persist(current => renameEncounter(current, id, renaming.name));
                                    if (next) {
                                        const name = next.find(e => e.id === id)!.name;
                                        if (editor?.id === id) setEditor({ ...editor, draft: { ...editor.draft, name } });
                                        setRenaming(null);
                                    }
                                }}>
                                    <label className="gm-encounter-field">
                                        {t('gm.enclib.rename')}
                                        <input type="text" maxLength={MAX_ENCOUNTER_NAME} value={renaming.name} autoFocus
                                            aria-invalid={!renaming.name.trim() || undefined}
                                            onChange={event => setRenaming({ ...renaming, name: event.target.value, edited: true })} />
                                    </label>
                                    <button type="submit" className="btn btn-primary" disabled={!renaming.name.trim()}>{t('actions.save')}</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => setRenaming(null)}>{t('actions.cancel')}</button>
                                </form>
                            ) : (
                                <div className="gm-enclib-main">
                                    <strong className="gm-enclib-name">{encounter.name}</strong>
                                    <span className="gm-enclib-details">{summary(encounter)}</span>
                                </div>
                            )}
                            {encounter.creatures.length > 0 && (
                                <ul className="gm-enclib-lines">
                                    {encounter.creatures.map((line, index) => (
                                        <li key={`${line.monsterId}-${index}`}>
                                            {line.count}× {lineName(line)}
                                            {line.level !== undefined && <span className="gm-enclib-details"> · {t('gm.level')} {line.level}</span>}
                                            {line.note && <span className="gm-enclib-details"> · {line.note}</span>}
                                            {!knownIds.has(line.monsterId) && <span className="gm-enclib-missing"> {t('gm.enclib.notInBestiary')}</span>}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {encounter.hazards.length > 0 && (
                                <p className="gm-enclib-details">
                                    {t('gm.encounter.hazards')}: {encounter.hazards.map(h => `${h.name ?? t('gm.encounter.hazardDefaultName')} (${t('gm.level')} ${h.level}, ${t(h.complex ? 'gm.encounter.hazardComplex' : 'gm.encounter.hazardSimple')})`).join('; ')}
                                </p>
                            )}
                            {encounter.notes && <p className="gm-enclib-notes">{encounter.notes}</p>}
                            {deleting === id ? (
                                <GMDeleteConfirm className="gm-enclib-actions" label={t('gm.enclib.delete')} name={encounter.name}
                                    warning={editor?.id === id && dirty ? t('gm.enclib.discardChanges') : undefined}
                                    onConfirm={() => {
                                        if (!persist(current => removeEncounter(current, id))) return;
                                        if (editor?.id === id) setEditor(null);
                                        if (renaming?.id === id) setRenaming(null);
                                        setDeleting(null);
                                    }}
                                    onCancel={() => setDeleting(null)} />
                            ) : (
                                <div className="gm-enclib-actions">
                                    <button type="button" className="btn btn-primary" disabled={!sessionCode || starting} title={sessionCode ? undefined : t('gm.enclib.noSession')}
                                        onClick={() => { void start(encounter); }}>
                                        {starting ? t('gm.enclib.starting') : t('gm.enclib.start')}
                                    </button>
                                    <button type="button" className="btn btn-secondary" disabled={!!editor} onClick={() => {
                                        setStorageError(false);
                                        setEditor({ id, draft: encounterDraft(encounter) });
                                    }}>{t('actions.edit')}</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => setRenaming(encounter)}>{t('gm.enclib.rename')}</button>
                                    <button type="button" className="btn btn-secondary"
                                        onClick={() => { if (!atLimit()) persist(current => duplicateEncounter(current, id, formatMessage(t('gm.enclib.copyName'), { name: encounter.name }))); }}>{t('gm.itemLibraryDuplicate')}</button>
                                    <button type="button" className="btn btn-secondary" onClick={() => setDeleting(id)}>{t('actions.delete')}</button>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>

            {ok && <GMEncounterLibraryBackup encounters={encounters} signedIn={signedIn} onEncountersChanged={published}
                onReadError={() => setLibrary(readGMEncounters())} />}
        </section>
    );
}

interface EncounterEditorProps {
    initial: EncounterDraft;
    onDirty: (dirty: boolean) => void;
    monsters: readonly GMMonster[];
    /** The name SAVED in a line (and written in the session). */
    monsterName: (monster: GMMonster) => string;
    /** The name DRAWN for a bestiary monster, and for a saved line. */
    monsterShown: (monster: GMMonster) => string;
    lineName: (line: { name: string; monsterId: string }) => string;
    isNew: boolean;
    deleted?: boolean;
    onSave: (draft: EncounterDraft) => void;
    onCancel: () => void;
}

/** Modulo di un incontro: nome, creature del bestiario con numero e nota, pericoli, appunti. Non salva finche' il GM non preme Salva. */
function EncounterEditor({ initial, onDirty, monsters, monsterName, monsterShown, lineName, isNew, deleted, onSave, onCancel }: EncounterEditorProps) {
    const { t } = useLanguage();
    const id = useId();
    // Keep only local edits in state. Until the first edit the parent refreshes
    // initial in place, so the focused input survives a library update.
    const [name = initial.name, setName] = useState<string>();
    const [notes = initial.notes ?? '', setNotes] = useState<string>();
    const [creatures = initial.creatures, setCreatures] = useState<EncounterDraft['creatures']>();
    const [hazards = initial.hazards, setHazards] = useState<EncounterDraft['hazards']>();
    const [pickId, setPickId] = useState('');
    const [pickCount, setPickCount] = useState('1');
    const [pickNote, setPickNote] = useState('');
    const [hazardLevel, setHazardLevel] = useState('');
    const [hazardComplex, setHazardComplex] = useState(false);
    const [hazardName, setHazardName] = useState('');
    const [hazardInvalid, setHazardInvalid] = useState(false);
    const [triedSave, setTriedSave] = useState(false);
    // A rename in the list replaces only the draft name. Keep the rest of the open form.
    useEffect(() => setName(undefined), [initial]);
    const dirty = name !== initial.name || notes !== (initial.notes ?? '')
        || JSON.stringify([creatures, hazards]) !== JSON.stringify([initial.creatures, initial.hazards])
        || !!pickId || !!pickNote || pickCount !== '1' || !!hazardLevel || !!hazardName || hazardComplex;
    useEffect(() => onDirty(dirty), [dirty, onDirty]);

    const sorted = [...monsters].sort((a, b) => monsterShown(a).localeCompare(monsterShown(b)));
    const picked = monsters.find(m => m.id === pickId);
    const countInput = validateBoundedInteger(pickCount, 1, MAX_ENCOUNTER_COUNT);
    const canAddCreature = !!picked && countInput.kind === 'valid' && creatures.length < MAX_ENCOUNTER_CREATURES;

    const addCreature = () => {
        if (!picked || countInput.kind !== 'valid' || creatures.length >= MAX_ENCOUNTER_CREATURES) return;
        setCreatures([...creatures, creatureLine(picked, monsterName(picked), countInput.value, pickNote)]);
        setPickId('');
        setPickCount('1');
        setPickNote('');
    };

    const addHazard = () => {
        const level = validateBoundedInteger(hazardLevel, MIN_HAZARD_LEVEL, MAX_HAZARD_LEVEL);
        if (hazards.length >= MAX_ENCOUNTER_HAZARDS) return;
        if (level.kind !== 'valid') { setHazardInvalid(true); return; }
        const trimmed = hazardName.trim().slice(0, 60);
        setHazards([...hazards, { level: level.value, complex: hazardComplex, ...(trimmed ? { name: trimmed } : {}) }]);
        setHazardLevel('');
        setHazardName('');
        setHazardComplex(false);
        setHazardInvalid(false);
    };

    const nameMissing = !name.trim();
    const save = () => {
        setTriedSave(true);
        if (nameMissing) return;
        if (picked && !window.confirm(formatMessage(t('gm.enclib.skipCreature'), { name: monsterShown(picked) }))) return;
        if ((hazardName.trim() || hazardLevel || hazardComplex) && !window.confirm(formatMessage(t('gm.enclib.skipHazard'), {
            name: hazardName.trim() || t('gm.encounter.hazardDefaultName'),
        }))) return;
        onSave({ name, creatures, hazards, notes });
    };

    return (
        <div className="gm-enclib-editor" role="group" aria-label={t(isNew ? 'gm.enclib.new' : 'gm.enclib.editTitle')}>
            <h3>{t(isNew ? 'gm.enclib.new' : 'gm.enclib.editTitle')}</h3>
            <label className="gm-encounter-field gm-enclib-wide" htmlFor={`${id}-name`}>
                {t('gm.enclib.name')}
                <input id={`${id}-name`} type="text" maxLength={MAX_ENCOUNTER_NAME} value={name} aria-invalid={(triedSave && nameMissing) || undefined}
                    onChange={event => setName(event.target.value)} />
            </label>
            {triedSave && nameMissing && <p className="gm-encounter-invalid" role="alert">{t('gm.enclib.nameRequired')}</p>}

            <h4 className="gm-encounter-subtitle">{t('gm.enclib.creatures')}</h4>
            {creatures.length > 0 && (
                <ul className="gm-enclib-lines">
                    {creatures.map((line, index) => (
                        <li key={`${line.monsterId}-${index}`}>
                            <span>{line.count}× {lineName(line)}{line.note ? ` · ${line.note}` : ''}</span>
                            <button type="button" className="btn btn-ghost" aria-label={`${t('gm.enclib.removeLine')}: ${lineName(line)}`}
                                onClick={() => setCreatures(creatures.filter((_, i) => i !== index))}>{t('gm.enclib.removeLine')}</button>
                        </li>
                    ))}
                </ul>
            )}
            {monsters.length === 0 ? (
                <p className="gm-enclib-details">{t('gm.enclib.noBestiary')}</p>
            ) : (
                <div className="gm-enclib-form">
                    <label className="gm-encounter-field">
                        {t('gm.enclib.pickCreature')}
                        <select value={pickId} onChange={event => setPickId(event.target.value)}>
                            <option value="">{t('gm.enclib.pickPlaceholder')}</option>
                            {sorted.map(m => <option key={m.id} value={m.id}>{monsterShown(m)} ({t('gm.level')} {m.level})</option>)}
                        </select>
                    </label>
                    <label className="gm-encounter-field">
                        {t('gm.enclib.count')}
                        <input type="number" inputMode="numeric" min={1} max={MAX_ENCOUNTER_COUNT} value={pickCount}
                            aria-invalid={countInput.kind !== 'valid' || undefined} onChange={event => setPickCount(event.target.value)} />
                    </label>
                    <label className="gm-encounter-field gm-enclib-grow">
                        {t('gm.enclib.note')}
                        <input type="text" maxLength={200} value={pickNote} onChange={event => setPickNote(event.target.value)} />
                    </label>
                    <button type="button" className="btn btn-secondary" disabled={!canAddCreature} onClick={addCreature}>{t('gm.enclib.addCreature')}</button>
                </div>
            )}
            {countInput.kind !== 'valid' && <p className="gm-encounter-invalid" role="alert">{t('gm.enclib.countInvalid').replace('{max}', String(MAX_ENCOUNTER_COUNT))}</p>}

            <h4 className="gm-encounter-subtitle">{t('gm.encounter.hazards')}</h4>
            {hazards.length > 0 && (
                <ul className="gm-enclib-lines">
                    {hazards.map((hazard, index) => (
                        <li key={index}>
                            <span>{hazard.name ?? t('gm.encounter.hazardDefaultName')} · {t('gm.level')} {hazard.level} · {t(hazard.complex ? 'gm.encounter.hazardComplex' : 'gm.encounter.hazardSimple')}</span>
                            <button type="button" className="btn btn-ghost" aria-label={`${t('gm.encounter.hazardRemove')}: ${hazard.name ?? t('gm.encounter.hazardDefaultName')}`}
                                onClick={() => setHazards(hazards.filter((_, i) => i !== index))}>{t('gm.encounter.hazardRemove')}</button>
                        </li>
                    ))}
                </ul>
            )}
            <div className="gm-enclib-form">
                <label className="gm-encounter-field">
                    {t('gm.encounter.hazardLevel')}
                    <input type="number" inputMode="numeric" min={MIN_HAZARD_LEVEL} max={MAX_HAZARD_LEVEL} value={hazardLevel} aria-invalid={hazardInvalid || undefined}
                        onChange={event => { setHazardLevel(event.target.value); setHazardInvalid(false); }} />
                </label>
                <label className="gm-encounter-field">
                    {t('gm.encounter.hazardType')}
                    <select value={hazardComplex ? 'complex' : 'simple'} onChange={event => setHazardComplex(event.target.value === 'complex')}>
                        <option value="simple">{t('gm.encounter.hazardSimple')}</option>
                        <option value="complex">{t('gm.encounter.hazardComplex')}</option>
                    </select>
                </label>
                <label className="gm-encounter-field gm-enclib-grow">
                    {t('gm.encounter.hazardName')}
                    <input type="text" maxLength={60} value={hazardName} onChange={event => setHazardName(event.target.value)} />
                </label>
                <button type="button" className="btn btn-secondary" disabled={hazards.length >= MAX_ENCOUNTER_HAZARDS} onClick={addHazard}>{t('gm.encounter.hazardAdd')}</button>
            </div>
            {hazardInvalid && (
                <p className="gm-encounter-invalid" role="alert">
                    {t('gm.encounter.hazardInvalid').replace('{min}', String(MIN_HAZARD_LEVEL)).replace('{max}', String(MAX_HAZARD_LEVEL))}
                </p>
            )}

            <label className="gm-encounter-field gm-enclib-wide" htmlFor={`${id}-notes`}>
                {t('gm.enclib.notes')}
                <textarea id={`${id}-notes`} rows={3} maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)} />
            </label>

            <div className="gm-enclib-actions">
                {deleted && <p role="alert">{t('gm.deletedElsewhere')}</p>}
                <button type="button" className="btn btn-primary" onClick={save}>{t(deleted ? 'gm.saveAsNew' : 'actions.save')}</button>
                <button type="button" className="btn btn-secondary" onClick={onCancel}>{t('actions.cancel')}</button>
            </div>
        </div>
    );
}
