import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { archiveIsCurrent, archiveOwner } from '../../utils/archiveSession';
import { GM_MONSTERS_KEY } from '../../utils/gmMonsterStorage';
import { GM_MONSTER_TOMBSTONES_KEY, GM_MONSTERS_SYNCED_EVENT } from '../../utils/gmMonsterSync';
import { GM_ENCOUNTER_LIBRARY_KEY } from '../../utils/gmEncounterLibrary';
import { GM_ENCOUNTER_TOMBSTONES_KEY } from '../../utils/gmEncounterLibrarySync';
import { GM_ITEM_LIBRARY_KEY } from '../../utils/gmItemLibrary';
import { GM_ITEM_LIBRARY_TOMBSTONES_KEY } from '../../utils/gmItemLibrarySync';
import { formatMessage } from '../../utils/formatMessage';

const sources = [
    [GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY, 'gm.monstersTitle'],
    [GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTER_TOMBSTONES_KEY, 'gm.tabEncounters'],
    [GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY, 'gm.tabItemLibrary'],
] as const;

function listCopies(uid: string | null) {
    if (!archiveIsCurrent() || archiveOwner() !== uid) return [];
    const prefix = 'pf2e-damaged:' + JSON.stringify(uid) + ':';
    const result = [];
    // Only read the bytes of a copy on request, even with a full bestiary.
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const match = /^(.+?):(\d+)(?::(\d+))?$/.exec(key.slice(prefix.length));
        if (!match) continue;
        const [, archive, time, suffix] = match;
        const source = sources.find(([rows, history]) => archive === rows || archive === history);
        const date = Number(time);
        if (Number.isNaN(new Date(date).getTime())) continue;
        result.push({ key, source, history: archive === source?.[1], date, suffix });
    }
    return result.sort((a, b) => b.date - a.date);
}

export function GMDamagedCopies({ uid }: { uid: string | null }) {
    const { t, language } = useLanguage();
    const [copies, setCopies] = useState<ReturnType<typeof listCopies>>([]);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        const refresh = () => {
            try { setCopies(listCopies(uid)); setFailed(false); }
            catch { setCopies([]); setFailed(true); }
        };
        refresh();
        window.addEventListener('storage', refresh);
        window.addEventListener(GM_MONSTERS_SYNCED_EVENT, refresh);
        return () => {
            window.removeEventListener('storage', refresh);
            window.removeEventListener(GM_MONSTERS_SYNCED_EVENT, refresh);
        };
    }, [uid]);

    const access = (key: string, file: string, remove: boolean) => {
        try {
            if (!listCopies(uid).some(copy => copy.key === key)) { setFailed(true); return; }
            const raw = localStorage.getItem(key);
            if (raw === null) { setFailed(true); return; }
            if (remove) {
                localStorage.removeItem(key);
                setCopies(listCopies(uid));
            } else {
                // Blob replaces lone UTF-16 surrogates with U+FFFD. JSON escapes
                // just those invalid strings so JSON.parse recovers every code unit.
                const escaped = /[\uD800-\uDFFF]/u.test(raw);
                const blob = escaped
                    ? new Blob([JSON.stringify(raw)], { type: 'application/json' })
                    : new Blob([raw], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                try {
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = file + (escaped ? '.json' : '.txt');
                    link.click();
                } finally { setTimeout(() => URL.revokeObjectURL(url), 10000); }
            }
            setFailed(false);
        } catch { setFailed(true); }
    };

    if (!copies.length && !failed) return null;
    return <details className="gm-panel">
        <summary>{t('gm.damagedCopies')} ({copies.length})</summary>
        {failed && <p role="alert">{t('gm.damagedFailure')}</p>}
        {copies.map(({ key, source, history, date, suffix }) => {
            const label = source ? t(source[2]) : t('gm.damagedArchive');
            const title = [label, history && t('gm.damagedHistory'), new Date(date).toLocaleString(language), suffix && '#' + suffix].filter(Boolean).join(' · ');
            const file = (source?.[history ? 1 : 0] ?? 'pf2e') + '-damaged-' + date + (suffix ? '-' + suffix : '');
            return <div key={key} className="gm-toolbar gm-damaged-copy">
                <span>{title}</span>
                <button type="button" className="btn btn-secondary" onClick={() => access(key, file, false)}>{t('gm.damagedDownload')}</button>
                <button type="button" className="btn btn-secondary" onClick={() => {
                    if (window.confirm(formatMessage(t('gm.enclib.deleteConfirm'), { name: title }))) access(key, file, true);
                }}>{t('gm.enclib.deleteYes')}</button>
            </div>;
        })}
    </details>;
}
