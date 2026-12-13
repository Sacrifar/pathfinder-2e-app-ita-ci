import { describe, it, expect } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { formatEffectDuration } from '../utils/effectDuration';
import { durationText, getEffectLibrary } from './effectLibrary';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => en[k] ?? k;

describe('durationText: durate Foundry negative e sostenute (seguito SF-L6)', () => {
    it('encounter (-1) e sostenuta illimitata arrivano al formatter; positive e 0 invariate; unlimited semplice senza testo', () => {
        expect(durationText({ unit: 'encounter', value: -1 })).toBe('-1 encounter');
        expect(durationText({ unit: 'unlimited', value: -1, sustained: true })).toBe('-1 sustained');
        expect(durationText({ unit: 'unlimited', value: -1 })).toBeUndefined();
        expect(durationText({ unit: 'rounds', value: 5 })).toBe('5 rounds');
        expect(durationText({ unit: 'rounds', value: 0 })).toBe('0 rounds');
        // sostenuta con durata massima positiva: resta la durata numerica (non cambia)
        expect(durationText({ unit: 'minutes', value: 1, sustained: true })).toBe('1 minutes');
        expect(durationText({ unit: 'unlimited', value: 3 })).toBeUndefined();
        expect(durationText(undefined)).toBeUndefined();
        // 0 round: turn-start → «inizio del prossimo turno»; turn-end o senza expiry → «fine del turno»
        expect(durationText({ unit: 'rounds', value: 0, expiry: 'turn-start' })).toBe('0 turn-start');
        expect(durationText({ unit: 'rounds', value: 0, expiry: 'turn-end' })).toBe('0 rounds');
        expect(durationText({ unit: 'rounds', value: 0, expiry: null })).toBe('0 rounds');
        // una durata positiva con expiry turn-start non cambia
        expect(durationText({ unit: 'rounds', value: 2, expiry: 'turn-start' })).toBe('2 rounds');
        expect(durationText({ unit: 'rounds' })).toBeUndefined();
    });
});

describe('getEffectLibrary: testo di durata degli effetti reali', () => {
    const lib = getEffectLibrary();
    const byName = (name: string) => lib.find(d => d.name === name);

    it('effetto a durata encounter (value -1) → «per lo scontro» in italiano', () => {
        const e = byName('Stance: Steam Knight') ?? lib.find(d => d.duration === '-1 encounter');
        expect(e?.duration).toBe('-1 encounter');
        expect(formatEffectDuration(e?.duration, tIt)).toBe("Fino alla fine dell'incontro");
        expect(formatEffectDuration(e?.duration, tEn)).toBe('Until the end of the encounter');
    });

    it('effetto sostenuto senza limite → «Sostenuta»', () => {
        const e = lib.find(d => d.duration === '-1 sustained');
        expect(e).toBeDefined();
        expect(formatEffectDuration(e?.duration, tIt)).toBe('Sostenuta');
        expect(formatEffectDuration(e?.duration, tEn)).toBe('Sustained');
    });

    it('0 round: Bottle the Storm (turn-start) → inizio del prossimo turno; Agile Feet (turn-end) → fine del turno', () => {
        const storm = byName('Bottle the Storm');
        expect(storm?.duration).toBe('0 turn-start');
        expect(formatEffectDuration(storm?.duration, tIt)).toBe("Fino all'inizio del prossimo turno");
        const feet = byName('Agile Feet');
        expect(feet?.duration).toBe('0 rounds');
        expect(formatEffectDuration(feet?.duration, tIt)).toBe('Fino alla fine del turno');
        console.log(`[SF-L6 durate] 0 round in libreria: turn-start ${lib.filter(d => d.duration === '0 turn-start').length}, turn-end ${lib.filter(d => d.duration === '0 rounds').length}`);
    });

    it('un effetto a 5 round resta «5 rounds»', () => {
        const e = lib.find(d => d.duration === '5 rounds');
        expect(e).toBeDefined();
        expect(formatEffectDuration(e?.duration, tIt)).toBe('5 round');
    });

    it('conteggio: gli effetti che cambiano testo sono solo encounter e sostenuta illimitata', () => {
        const encounter = lib.filter(d => d.duration === '-1 encounter');
        const sustained = lib.filter(d => d.duration === '-1 sustained');
        console.log(`[SF-L6 durate] effetti con testo nuovo: ${encounter.length + sustained.length} (encounter ${encounter.length}: ${encounter.map(d => d.name).join(', ')}; sostenuti ${sustained.length}: ${sustained.map(d => d.name).join(', ')})`);
        expect(encounter.length).toBeGreaterThan(0);
        expect(sustained.length).toBeGreaterThan(0);
        // nessun testo di durata negativo diverso dai due casi
        for (const d of lib) expect(d.duration === undefined || !/^-\d/.test(d.duration) || /^-1 (encounter|sustained)$/.test(d.duration)).toBe(true);
    });
});
