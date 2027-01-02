import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { playerNames } from '../../utils/sessionPlayerNames';
import { Icon } from '../common/Icon';
import type { EquippedItem } from '../../types/character';
import { sendSessionGift, type Member } from '../../services/gmSession';
import { applyCustomItemValues, createCustomEquippedItem, customItemToFormValues, type CustomItemFormValues } from '../../utils/customItems';
import {
    addGMItemLibraryEntry, copyGMItem, GM_ITEM_LIBRARY_KEY, readGMItemLibrary, removeGMItemLibraryEntry,
    saveGMItemLibrary, updateGMItemLibraryEntry, type GMItemLibraryEntry,
} from '../../utils/gmItemLibrary';
import { formatBulk } from '../../utils/bulk';
import { itemRecovery, notifyGMItemLibraryChanged, syncGMItemLibraryThrottled } from '../../services/gmItemLibraryCloud';
import { GMArchiveWarning } from './GMArchiveWarning';
import { subscribeToAuth } from '../../services/firebaseSync';
import { GM_ITEM_LIBRARY_SYNCED_EVENT } from '../../utils/gmItemLibrarySync';
import { listenGMArchive, mergeGMFields } from '../../utils/gmArchiveEditor';
import { CustomItemModal } from './CustomItemModal';
import { GMDeleteConfirm } from './GMDeleteConfirm';
import '../../styles/gm-item-library.css';

interface GMItemLibraryProps {
    sessionCode?: string;
    /** Only currently connected session members. */
    members: Member[];
    roster?: Member[];
    giftMember: Member | null;
    /** The gift window closed; `delivered` after a successful delivery. */
    onGiftClose: (delivered?: boolean) => void;
}

export function GMItemLibrary({ sessionCode, members, roster = members, giftMember, onGiftClose }: GMItemLibraryProps) {
    const { t } = useLanguage();
    const playerName = playerNames(roster, t('character.player'));
    const [{ entries, ok }, setLibrary] = useState(readGMItemLibrary);
    const [editor, setEditor] = useState<{ entry?: GMItemLibraryEntry; forGift?: boolean; deleted?: boolean; edited?: boolean } | null>(null);
    const [storageError, setStorageError] = useState(false);
    const [giving, setGiving] = useState(false);
    const [selectedId, setSelectedId] = useState('');
    const [draft, setDraft] = useState<EquippedItem | null>(null);
    const [recipients, setRecipients] = useState<string[]>([]);
    const [quantity, setQuantity] = useState(1);
    const [busy, setBusy] = useState(false);
    const sending = useRef(false);
    const [sendError, setSendError] = useState(false);
    const [sent, setSent] = useState(false);
    const [deleting, setDeleting] = useState<string | null>(null);

    useEffect(() => {
        if (!giftMember) return;
        setGiving(true);
        setRecipients([giftMember.uid]);
        setSelectedId('');
        setDraft(null);
        setQuantity(1);
        setSendError(false);
        setSent(false);
    }, [giftMember]);

    const [signedIn, setSignedIn] = useState(false);

    useEffect(() => {
        const unsubscribe = subscribeToAuth(user => {
            setSignedIn(!!user);
            if (user) void syncGMItemLibraryThrottled({ force: true });
        });
        const reload = () => {
            const latest = readGMItemLibrary();
            setLibrary(latest);
            setStorageError(false);
            if (latest.ok) setEditor(open => {
                if (!open?.entry || open.edited || open.deleted) return open;
                const { id } = open.entry;
                const entry = latest.entries.find(e => e.id === id);
                return entry ? { entry } : null;
            });
        };
        const resync = () => { void syncGMItemLibraryThrottled(); };
        const onVisibility = () => { if (document.visibilityState === 'visible') resync(); };
        const stop = listenGMArchive(GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_SYNCED_EVENT, reload);
        window.addEventListener('online', resync);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            unsubscribe();
            stop();
            window.removeEventListener('online', resync);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    const persist = (change: (current: GMItemLibraryEntry[]) => GMItemLibraryEntry[] | undefined) => {
        if (!ok) return false;
        const latest = readGMItemLibrary();
        if (!latest.ok) { setLibrary(latest); return false; }
        const next = change(latest.entries);
        if (!next) { setLibrary(latest); return false; }
        const saved = saveGMItemLibrary(next, false);
        setStorageError(!saved);
        if (saved) {
            notifyGMItemLibraryChanged(latest.entries, next);
            setLibrary({ entries: next, ok: true });
        } else if (!readGMItemLibrary().ok) setLibrary({ entries, ok: false });
        return saved;
    };

    const closeGift = () => {
        if (sending.current) return;
        setGiving(false);
        setDraft(null);
        setSendError(false);
        onGiftClose();
    };

    const startGift = (entry: GMItemLibraryEntry) => {
        setSelectedId(entry.id);
        setQuantity(entry.item.quantity ?? 1);
        setDraft(null);
        setRecipients([]);
        setSendError(false);
        setSent(false);
        setGiving(true);
    };

    const saveEditor = (values: CustomItemFormValues, _pay: boolean, saveToLibrary: boolean) => {
        const item = editor?.entry
            ? applyCustomItemValues(editor.entry.item, values) : createCustomEquippedItem(values);
        if (!editor?.forGift || saveToLibrary) {
            if (!persist(current => {
                if (!editor?.entry || editor.deleted) return addGMItemLibraryEntry(current, item);
                const { entry } = editor;
                const latest = current.find(e => e.id === entry.id);
                if (!latest) {
                    setStorageError(false);
                    setEditor({ ...editor, deleted: true });
                    return;
                }
                const merged = mergeGMFields(customItemToFormValues(entry.item), values, customItemToFormValues(latest.item));
                return updateGMItemLibraryEntry(current, latest.id, applyCustomItemValues(latest.item, merged));
            })) return;
        }
        if (editor?.forGift) {
            setDraft(item);
            setSelectedId('');
            setQuantity(item.quantity ?? 1);
        }
        setEditor(null);
    };

    const selectedItem = draft ?? entries.find(entry => entry.id === selectedId)?.item;
    const eligibleRecipients = members.filter(member => recipients.includes(member.uid));
    const canSend = !!sessionCode && !!selectedItem && eligibleRecipients.length > 0
        && Number.isSafeInteger(quantity) && quantity > 0;

    const give = async () => {
        if (!canSend || !sessionCode || !selectedItem || sending.current) return;
        sending.current = true;
        setBusy(true);
        setSendError(false);
        setSent(false);
        const delivered = new Set<string>();
        try {
            for (const member of eligibleRecipients) {
                await sendSessionGift(sessionCode, member.uid, copyGMItem(selectedItem, quantity));
                delivered.add(member.uid);
            }
            setGiving(false);
            setDraft(null);
            onGiftClose(true);
            // From a player row the confirmation belongs to the Session tab, not to this hidden one
            setSent(!giftMember);
        } catch (err) {
            console.error('Session gift failed:', err);
            // Retrying a partial delivery must not send another copy to successful recipients.
            setRecipients(current => current.filter(uid => !delivered.has(uid)));
            setSendError(true);
        } finally {
            sending.current = false;
            setBusy(false);
        }
    };

    const warning = !ok ? <GMArchiveWarning source={itemRecovery} signedIn={signedIn} message={t('gm.itemLibraryReadError')} retry={() => {
        setLibrary(readGMItemLibrary()); setStorageError(false);
    }} /> : undefined;
    return (
        <section className="gm-session-card gm-item-library">
            <div className="gm-item-library-heading">
                <h2>{t('gm.itemLibrary')}</h2>
                <button type="button" className="btn btn-primary" disabled={busy || !ok} onClick={() => {
                    setStorageError(false); setEditor({});
                }}>{t('customItem.createTitle')}</button>
            </div>
            <p>{t('gm.itemLibraryDescription')}</p>
            <p className="gm-item-library-details">{signedIn ? t('gm.itemLibraryCloudOn') : t('gm.itemLibraryCloudOff')}</p>
            {ok && storageError && !editor && <p role="alert">{t('gm.itemLibrarySaveError')}</p>}
            {sent && <p role="status">{t('gm.itemLibraryGiftSent')}</p>}
            {!editor && warning}
            {ok && entries.length === 0 && <p>{t('gm.itemLibraryEmpty')}</p>}
            <ul className="gm-item-library-list">
                {entries.map(entry => (
                    <li key={entry.id}>
                        <div><strong>{entry.item.name}</strong><div className="gm-item-library-details">
                            {t('equipment.level')} {entry.item.custom?.level ?? 0} · {t('browse.bulk')} {formatBulk(entry.item.bulk, '-')}
                        </div></div>
                        {deleting === entry.id ? (
                            <GMDeleteConfirm className="gm-item-library-actions" label={t('actions.delete')} name={entry.item.name}
                                onConfirm={() => { if (persist(current => removeGMItemLibraryEntry(current, entry.id))) setDeleting(null); }}
                                onCancel={() => setDeleting(null)} />
                        ) : (
                            <div className="gm-item-library-actions">
                                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => {
                                    setStorageError(false); setEditor({ entry });
                                }}>{t('actions.edit')}</button>
                                <button type="button" className="btn btn-secondary" disabled={busy}
                                    onClick={() => setDeleting(entry.id)}>{t('actions.delete')}</button>
                                <button type="button" className="btn btn-secondary" disabled={busy}
                                    onClick={() => persist(current => addGMItemLibraryEntry(current, entry.item))}>{t('gm.itemLibraryDuplicate')}</button>
                                <button type="button" className="btn btn-secondary" disabled={busy || !sessionCode || members.length === 0}
                                    onClick={() => startGift(entry)}>{t('gm.itemLibraryGiveTo')}</button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            {editor && <CustomItemModal
                initialValues={editor.entry ? customItemToFormValues(editor.entry.item) : undefined}
                onFirstEdit={editor.entry && !editor.edited ? () => setEditor({ ...editor, edited: true }) : undefined}
                allowSaveToLibrary={editor.forGift}
                saveLabel={editor.deleted ? t('gm.saveAsNew') : editor.forGift ? t('actions.continue') : t('actions.save')}
                error={warning ?? (storageError ? t('gm.itemLibrarySaveError') : editor.deleted ? t('gm.deletedElsewhere') : undefined)}
                onSave={saveEditor}
                onClose={() => { setEditor(null); setStorageError(false); }}
            />}
            {giving && !editor && (
                <div className="modal-overlay" onClick={closeGift}>
                    <div className="selection-modal custom-item-modal gm-item-gift-modal" role="dialog" aria-modal="true"
                        aria-labelledby="gm-item-gift-title" onClick={event => event.stopPropagation()}>
                        <div className="modal-header">
                            <h2 id="gm-item-gift-title">{t('gm.giveItem')}</h2>
                            <button type="button" className="modal-close" disabled={busy} onClick={closeGift} aria-label={t('actions.close')}><Icon name="close" /></button>
                        </div>
                        <div className="modal-content">
                            <div className="form-group">
                                <label htmlFor="gm-library-choice">{t('gm.itemLibraryChoose')}</label>
                                <select id="gm-library-choice" value={selectedId} disabled={busy} onChange={event => {
                                    setSelectedId(event.target.value); setDraft(null);
                                    setQuantity(entries.find(entry => entry.id === event.target.value)?.item.quantity ?? 1);
                                }}>
                                    <option value="">{t('gm.itemLibrarySelect')}</option>
                                    {entries.map(entry => <option key={entry.id} value={entry.id}>{entry.item.name}</option>)}
                                </select>
                            </div>
                            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => {
                                setStorageError(false); setEditor({ forGift: true });
                            }}>{t('customItem.createTitle')}</button>
                            {draft && <strong>{draft.name}</strong>}
                            <div className="form-group">
                                <label htmlFor="gm-gift-quantity">{t('gm.itemLibraryQuantity')}</label>
                                <input id="gm-gift-quantity" type="number" min={1} step={1} value={quantity} disabled={busy}
                                    onChange={event => setQuantity(Number(event.target.value))} />
                            </div>
                            <fieldset disabled={busy}>
                                <legend>{t('gm.itemLibraryRecipients')}</legend>
                                {members.length === 0 && <p>{t('gm.itemLibraryNoPlayers')}</p>}
                                {members.map(member => (
                                    <label className="gm-item-gift-recipient" key={member.uid}>
                                        <input type="checkbox" checked={recipients.includes(member.uid)} onChange={event => {
                                            setRecipients(current => event.target.checked
                                                ? [...current, member.uid] : current.filter(uid => uid !== member.uid));
                                        }} />
                                        {playerName(member).label}
                                    </label>
                                ))}
                            </fieldset>
                            {sendError && <p role="alert">{t('gm.itemLibrarySendError')}</p>}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn-secondary" disabled={busy} onClick={closeGift}>{t('actions.cancel')}</button>
                            <button type="button" className="btn-primary" disabled={busy || !canSend} onClick={() => { void give(); }}>
                                {busy ? t('gm.giftSending') : t('gm.giveItem')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
