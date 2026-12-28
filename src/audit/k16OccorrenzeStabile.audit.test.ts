/**
 * Controllo negativo dell'ablazione: lo STESSO scatto fatto due volte, con l'orologio spostato di anni, non deve avere differenze. Se un campo cambia da
 * solo (date, id generati), ogni regola sembrerebbe avere un effetto. Un PG-tipo per classe, al 20°.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { buildReference } from '../utils/__reference__/buildReference';
import { changedParts, sheetParts, strikeParts, withProbeWeapons } from './k16OccorrenzeLib';
import { ancestryOccurrences, classOccurrences, referenceSpecs } from './k16OccorrenzeSources';

describe('K16 per occorrenza: lo scatto e\' stabile', () => {
    beforeAll(async () => { await loadContentTranslations(); }, 120_000);
    afterEach(() => { vi.useRealTimers(); });

    // Ogni possessore usato dall'audit, comprese le scelte di classe cambiate sul PG-tipo: li' il ricalcolo CREA voci nuove (il libro del Mago riceve
    // `dateAdded` in quel momento)
    it('ogni possessore: lo stesso scatto in due momenti diversi non ha differenze', () => {
        const owners = new Map([...ancestryOccurrences(), ...classOccurrences()].flatMap(o => (o.owner ? [[o.owner.path, o.owner] as const] : [])));
        const all = [...owners.values()].sort((a, b) => a.path.localeCompare(b.path));
        const picked = process.env.AUDIT_FULL ? all : all.filter((o, i) => o.path.startsWith('Wizard') || i % 6 === 0);
        const unstable: string[] = [];
        for (const owner of picked) {
            for (const state of ['spente', 'accese'] as const) {
                const shot = (when: string) => {
                    vi.useFakeTimers({ toFake: ['Date'] });
                    vi.setSystemTime(new Date(when));
                    const parts = sheetParts(owner.build(20), state);
                    vi.useRealTimers();
                    return parts;
                };
                for (const name of changedParts(shot('2020-01-02T03:04:05Z'), shot('2031-12-30T23:59:59Z'))) unstable.push(`${owner.path} (${state}): ${name}`);
            }
        }
        expect(picked.length).toBeGreaterThan(20);
        expect(unstable).toEqual([]);
    }, 600_000);

    // I Colpi (secondo stadio) per due PG: uno marziale e un Mago
    it('lo stesso vale per le righe dei Colpi', () => {
        for (const [className, spec] of [...referenceSpecs()].filter(([name]) => name === 'Wizard' || name === 'Fighter')) {
            const base = JSON.stringify(withProbeWeapons(buildReference(spec, 20)));
            const shot = (when: string) => {
                vi.useFakeTimers({ toFake: ['Date'] });
                vi.setSystemTime(new Date(when));
                const parts = strikeParts(JSON.parse(base));
                vi.useRealTimers();
                return parts;
            };
            expect(changedParts(shot('2020-01-02T03:04:05Z'), shot('2031-12-30T23:59:59Z')), className).toEqual([]);
        }
    }, 600_000);
});
