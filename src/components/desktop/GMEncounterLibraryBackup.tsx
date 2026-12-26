import { useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { MAX_ENCOUNTERS, readGMEncounters, saveGMEncounters, type GMEncounter } from '../../utils/gmEncounterLibrary';
import {
    applyImport, encountersOverLimit, exportLibrary, importLibrary, planImport, saveLibraryPair, type ImportPlan, type LibraryContent, type LibraryImportError,
} from '../../utils/gmEncounterLibraryBackup';
import { countLabel, importButtons } from '../../utils/gmEnclibLabels';
import { loadGMMonsters, saveGMMonsters } from '../../utils/gmMonsterStorage';
import { GM_MONSTERS_SYNCED_EVENT } from '../../utils/gmMonsterSync';
import { monsterRecovery, notifyGMMonstersChanged } from '../../services/gmMonstersCloud';
import { GMArchiveWarning } from './GMArchiveWarning';

export interface GMEncounterLibraryBackupProps {
    encounters: readonly GMEncounter[];
    signedIn: boolean;
    onReadError: () => void;
    /** Aggiorna pannello e cloud solo dopo il salvataggio locale completo. */
    onEncountersChanged: (previous: GMEncounter[], next: GMEncounter[]) => void;
}

interface Preview {
    fileName: string;
    imported: LibraryContent;
    plan: ImportPlan;
    skipped: number;
    /** Creature saltate perche' troppo grandi per il cloud (gia' contate in `skipped`). */
    oversized: number;
}

type Problem = LibraryImportError | 'bestiary' | 'storage' | 'read';

/** Copia di sicurezza: bestiario + incontri in un file JSON dell'app. L'importazione mostra prima cosa cambia e non sovrascrive senza conferma. */
export function GMEncounterLibraryBackup({ encounters, onEncountersChanged, signedIn, onReadError }: GMEncounterLibraryBackupProps) {
    const { t } = useLanguage();
    const fileInput = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<Preview | null>(null);
    const [problem, setProblem] = useState<Problem | null>(null);
    const [done, setDone] = useState<{ added: number; replaced: number; dropped: number } | null>(null);

    const readCurrent = () => {
        const loaded = loadGMMonsters();
        if (!loaded.ok) { setProblem('bestiary'); return; }
        const saved = readGMEncounters();
        if (!saved.ok) { onReadError(); return; }
        return { monsters: loaded.monsters, encounters: saved.encounters };
    };

    const exportFile = () => {
        setProblem(null);
        setDone(null);
        const current = readCurrent();
        if (!current) return;
        const blob = new Blob([exportLibrary(current)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `pf2e-gm-library-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const chooseFile = async (file: File | undefined) => {
        setProblem(null);
        setDone(null);
        setPreview(null);
        if (!file) return;
        let text: string;
        try { text = await file.text(); } catch { setProblem('read'); return; }
        const result = importLibrary(text);
        if (!result.ok) { setProblem(result.error); return; }
        const current = readCurrent();
        if (!current) return;
        const imported = { monsters: result.monsters, encounters: result.encounters };
        setPreview({
            fileName: file.name, imported, plan: planImport(current, imported),
            skipped: result.skipped, oversized: result.oversized ?? 0,
        });
    };

    const confirm = (overwrite: boolean) => {
        if (!preview) return;
        // Il piano si ricalcola sullo stato di adesso: tra l'anteprima e il clic il bestiario puo' essere cambiato (sincronizzazione).
        const current = readCurrent();
        if (!current) return;
        const plan = planImport(current, preview.imported);
        const next = applyImport(current, preview.imported, overwrite);
        const monstersChanged = plan.monsters.added > 0 || (overwrite && plan.monsters.conflicts > 0);
        const encountersChanged = plan.encounters.added > 0 || (overwrite && plan.encounters.conflicts > 0);
        const saved = monstersChanged && encountersChanged ? saveLibraryPair(next)
            : monstersChanged ? saveGMMonsters(next.monsters, false)
                : !encountersChanged || saveGMEncounters(next.encounters, false);
        if (!saved) { setProblem('storage'); return; }
        if (encountersChanged) onEncountersChanged(current.encounters, next.encounters);
        if (monstersChanged) {
            notifyGMMonstersChanged(current.monsters, next.monsters);
            window.dispatchEvent(new CustomEvent(GM_MONSTERS_SYNCED_EVENT));
        }
        setProblem(null);
        setPreview(null);
        setDone({
            added: plan.monsters.added + plan.encounters.added - next.droppedEncounters,
            replaced: overwrite ? plan.monsters.conflicts + plan.encounters.conflicts : 0,
            dropped: next.droppedEncounters,
        });
    };

    const conflicts = preview ? preview.plan.monsters.conflicts + preview.plan.encounters.conflicts : 0;
    const added = preview ? preview.plan.monsters.added + preview.plan.encounters.added : 0;
    const same = preview ? preview.plan.monsters.same + preview.plan.encounters.same : 0;
    const buttons = importButtons(added, conflicts);
    const overLimit = preview ?encountersOverLimit({ monsters: [], encounters: [...encounters] }, preview.imported) : 0;

    return (
        <div className="gm-enclib-backup">
            <h3>{t('gm.enclib.backup.title')}</h3>
            <p className="gm-enclib-details">{t('gm.enclib.backup.description')}</p>
            <div className="gm-enclib-actions">
                <button type="button" className="btn btn-secondary" onClick={exportFile}>{t('gm.enclib.backup.export')}</button>
                <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()}>{t('gm.enclib.backup.import')}</button>
                <input ref={fileInput} type="file" accept="application/json,.json" hidden aria-label={t('gm.enclib.backup.import')}
                    onChange={event => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        void chooseFile(file);
                    }} />
            </div>
            {problem === 'bestiary'
                ? <GMArchiveWarning source={monsterRecovery} signedIn={signedIn} message={t('gm.enclib.backup.error.bestiary')}
                    onRecovered={() => setProblem(null)} retry={() => { if (readCurrent()) setProblem(null); }} />
                : problem && <p className="gm-encounter-warning" role="alert">{t(`gm.enclib.backup.error.${problem}`)}</p>}
            {done && (
                <div role="status">
                    <p>{t('gm.enclib.backup.done').replace('{added}', String(done.added)).replace('{replaced}', String(done.replaced))}</p>
                    {done.dropped > 0 && (
                        <p className="gm-encounter-warning">{countLabel(t, 'gm.enclib.backup.droppedByLimit', done.dropped, { max: MAX_ENCOUNTERS })}</p>
                    )}
                </div>
            )}
            {preview && (
                <div className="gm-enclib-preview" role="group" aria-label={t('gm.enclib.backup.previewTitle')}>
                    <p><strong>{preview.fileName}</strong></p>
                    <ul className="gm-enclib-lines">
                        <li>{t('gm.enclib.backup.previewMonsters')
                            .replace('{added}', String(preview.plan.monsters.added)).replace('{conflicts}', String(preview.plan.monsters.conflicts)).replace('{same}', String(preview.plan.monsters.same))}</li>
                        <li>{t('gm.enclib.backup.previewEncounters')
                            .replace('{added}', String(preview.plan.encounters.added)).replace('{conflicts}', String(preview.plan.encounters.conflicts)).replace('{same}', String(preview.plan.encounters.same))}</li>
                    </ul>
                    {preview.skipped > 0 && <p className="gm-encounter-warning">{countLabel(t, 'gm.enclib.backup.skipped', preview.skipped)}</p>}
                    {preview.oversized > 0 && <p className="gm-encounter-warning">{countLabel(t, 'gm.enclib.backup.oversized', preview.oversized)}</p>}
                    {overLimit > 0 && <p className="gm-encounter-warning">{countLabel(t, 'gm.enclib.backup.overLimit', overLimit, { max: MAX_ENCOUNTERS })}</p>}
                    {conflicts > 0 && <p className="gm-encounter-warning">{t('gm.enclib.backup.conflictWarning').replace('{count}', String(conflicts))}</p>}
                    {added + conflicts === 0 && <p>{t('gm.enclib.backup.nothingNew').replace('{same}', String(same))}</p>}
                    <div className="gm-enclib-actions">
                        {buttons.importNew && (
                            <button type="button" className="btn btn-primary" onClick={() => confirm(false)}>
                                {t('gm.enclib.backup.importNew').replace('{count}', String(added))}
                            </button>
                        )}
                        {buttons.overwrite && (
                            <button type="button" className="btn btn-danger" onClick={() => confirm(true)}>
                                {t('gm.enclib.backup.importOverwrite').replace('{count}', String(conflicts))}
                            </button>
                        )}
                        <button type="button" className="btn btn-secondary" onClick={() => setPreview(null)}>{t('actions.cancel')}</button>
                    </div>
                </div>
            )}
        </div>
    );
}
