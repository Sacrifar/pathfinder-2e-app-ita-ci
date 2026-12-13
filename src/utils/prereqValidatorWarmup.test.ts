import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import * as loader from '../data/pf2e-loader';
import * as validator from './prereqValidator';
import { recalculateCharacter } from './characterRecalculator';

// B271: the lazy indexes of prereqValidator are built ahead of time (idle) without changing any verdict.
describe('warmPrereqIndexes', () => {
    // Spia (con chiamata all'originale) sull'export getFeats invece di vi.mock + vi.resetModules() (M5, memoria): con isolate:false il
    // reset ricaricava un'altra copia di tutto il dataset nel worker, e un vi.mock non arriva a un prereqValidator gia' in cache. La
    // spia vede le letture di prereqValidator anche se il modulo e' gia' in cache e si toglie in afterAll.
    let getFeatsSpy: ReturnType<typeof vi.spyOn>;
    let character: Character;
    let sample: ReturnType<typeof loader.getFeats>;

    beforeAll(() => {
        getFeatsSpy = vi.spyOn(loader, 'getFeats');
        character = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 8 } as Character);
        sample = loader.getFeats().filter(f => f.level <= 8 && f.prerequisites.length > 0).slice(0, 300);
    }, 90_000);
    afterAll(() => { vi.restoreAllMocks(); });

    const verdicts = () => sample.map(f => {
        const r = validator.checkPrerequisites(f, { ...character });
        return [f.id, r.met, (r.unmet ?? []).join('|'), (r.warnings ?? []).join('|')];
    });

    beforeEach(() => { validator.resetPrereqIndexes(); getFeatsSpy.mockClear(); });
    afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); validator.resetPrereqIndexes(); });

    it('gives the same verdicts on a sample of feats as the cold (lazy) path', () => {
        const cold = verdicts();
        validator.resetPrereqIndexes();
        validator.warmPrereqIndexes();
        expect(verdicts()).toEqual(cold);
        expect(sample.length).toBeGreaterThan(50);
    });

    it('builds the indexes once: a second call, and the lookups after it, do not read the feat list again', () => {
        validator.warmPrereqIndexes();
        expect(getFeatsSpy).toHaveBeenCalled();
        getFeatsSpy.mockClear();
        validator.warmPrereqIndexes();
        const raw = loader.getFeats().find(f => f.rawId)!;
        getFeatsSpy.mockClear();
        expect(validator.featIdToSlug(raw.rawId!)).toBe(raw.id.toLowerCase());
        expect(validator.findFeatByPrereqName(raw.name)?.id).toBe(raw.id);
        validator.warmPrereqIndexes();
        expect(getFeatsSpy).not.toHaveBeenCalled();
    });

    it('schedules with requestIdleCallback when it exists and can be cancelled', () => {
        const ric = vi.fn((cb: () => void) => { cb(); return 7; });
        const cancel = vi.fn();
        vi.stubGlobal('requestIdleCallback', ric);
        vi.stubGlobal('cancelIdleCallback', cancel);
        const stop = validator.scheduleWarmPrereqIndexes();
        expect(ric).toHaveBeenCalledTimes(1);
        expect(getFeatsSpy).toHaveBeenCalled();
        stop();
        expect(cancel).toHaveBeenCalledWith(7);
    });

    it('falls back to a timeout without requestIdleCallback, without throwing', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        let stop: () => void = () => {};
        expect(() => { stop = validator.scheduleWarmPrereqIndexes(); }).not.toThrow();
        expect(getFeatsSpy).not.toHaveBeenCalled();
        vi.runAllTimers();
        expect(getFeatsSpy).toHaveBeenCalled();
        expect(() => stop()).not.toThrow();
    });

    it('a cancelled fallback never builds the indexes', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        validator.scheduleWarmPrereqIndexes()();
        vi.runAllTimers();
        expect(getFeatsSpy).not.toHaveBeenCalled();
    });
});
