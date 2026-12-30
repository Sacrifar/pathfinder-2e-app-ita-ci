import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { saveSessionNotes, watchSessionNotes } from '../../services/gmSessionNotesCloud';
import { unlessSessionRemoved } from '../../services/gmSession';
import { NOTES_MAX_LENGTH, createNotesSaver, flushNotesOnHide, type NotesSaver, type NotesStatus } from '../../services/gmSessionNotes';

/**
 * F6 L15. Note dell'incontro del GM: testo libero salvato in `gmState/notes` (solo GM; i giocatori non lo leggono).
 * Il salvataggio parte poco dopo l'ultimo tasto; accanto al titolo si legge «In salvataggio / Salvato / Non salvato».
 * Cambiare sessione ricrea il componente (la chiave e' il codice): le note in attesa vengono salvate allo smontaggio.
 */
export function GMEncounterNotes({ code }: { code: string }) {
    const { t } = useLanguage();
    const [text, setText] = useState('');
    const [status, setStatus] = useState<NotesStatus>('idle');
    const [loaded, setLoaded] = useState(false);
    const [unavailable, setUnavailable] = useState(false);
    const saverRef = useRef<NotesSaver | null>(null);
    // Vero tra una digitazione e il suo salvataggio riuscito: in quel tempo un'istantanea in arrivo non deve sovrascrivere cio' che si sta scrivendo
    const dirty = useRef(false);

    useEffect(() => {
        const saver = createNotesSaver({
            save: value => saveSessionNotes(code, value),
            // 'queued': the SDK already holds the write and the local snapshot includes it, so a later snapshot cannot lose the text
            onStatus: next => { if (next === 'saved' || next === 'queued') dirty.current = false; setStatus(next); },
        });
        saverRef.current = saver;
        const stopHideFlush = flushNotesOnHide(saver, window, document);
        const stop = watchSessionNotes(code, remote => {
            setLoaded(true);
            setUnavailable(false);
            if (!dirty.current) setText(remote);
        }, err => unlessSessionRemoved(code, err, () => {
            console.warn('Encounter notes unavailable', err);
            setLoaded(true);
            setUnavailable(true);
        }));
        return () => {
            stop();
            stopHideFlush();
            void saver.flush();
            saver.dispose();
            saverRef.current = null;
        };
    }, [code]);

    const onChange = (value: string) => {
        dirty.current = true;
        setText(value);
        saverRef.current?.change(value);
    };
    const statusText = status === 'saving' ? t('gm.notesSaving') : status === 'queued' ? t('gm.notesQueued') : status === 'saved' ? t('gm.notesSaved') : status === 'error' ? t('gm.notesError') : '';

    return (
        <section className="gm-session-card gm-card-compact gm-notes" aria-label={t('gm.notesTitle')}>
            <div className="gm-panel-head">
                <h3 className="gm-notes-title">{t('gm.notesTitle')}</h3>
                <span className={`gm-notes-status${status === 'error' ? ' gm-notes-status-error' : ''}`} role={status === 'error' ? 'alert' : 'status'}>
                    {statusText}
                    {status === 'error' && (
                        <button type="button" className="btn btn-secondary gm-notes-retry" onClick={() => void saverRef.current?.flush()}>{t('gm.notesRetry')}</button>
                    )}
                </span>
            </div>
            <p className="gm-notes-hint">{t('gm.notesHint')}</p>
            {unavailable && <p className="gm-notes-hint gm-notes-unavailable" role="status">{t('gm.notesUnavailable')}</p>}
            <textarea
                className="gm-notes-field"
                aria-label={t('gm.notesTitle')}
                value={text}
                rows={5}
                maxLength={NOTES_MAX_LENGTH}
                placeholder={t('gm.notesPlaceholder')}
                disabled={!loaded || unavailable}
                onChange={ev => onChange(ev.target.value)}
                onBlur={() => void saverRef.current?.flush()}
            />
        </section>
    );
}
