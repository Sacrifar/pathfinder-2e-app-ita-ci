import { describe, expect, it } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { RITUAL_CHECK_IT, RITUAL_COST_IT } from '../data/ritualTextsIt';
import { localizeRitualCheck, localizeRitualCost } from './rituals';

/** Costi e prove (primaria e secondaria) di tutti i riti dei dati, senza ripetizioni */
function ritualTexts(): { costs: string[]; checks: string[] } {
    const costs = new Set<string>();
    const checks = new Set<string>();
    for (const spell of getSpells()) {
        if (!spell.isRitual || !spell.ritualInfo) continue;
        const { primaryCheck, secondaryCheck, cost } = spell.ritualInfo;
        if (cost) costs.add(cost);
        if (primaryCheck) checks.add(primaryCheck);
        if (secondaryCheck) checks.add(secondaryCheck);
    }
    return { costs: [...costs], checks: [...checks] };
}

// Parole inglesi che in un testo italiano di un rito non devono comparire
const ENGLISH_WORDS = /\b(worth|total|value|the|of|and|or|incense|offerings|spell|rank|target|level|each|must|check|lore|expert|master|trained|legendary|gp)\b/i;

describe('testi dei riti in italiano (seguito FL-A)', () => {
    const { costs, checks } = ritualTexts();

    it('ogni costo ha la resa italiana, senza parole inglesi', () => {
        expect(costs.length).toBeGreaterThan(100);
        const rimasti = costs.filter(c => { const it = localizeRitualCost(c, 'it'); return it === c || ENGLISH_WORDS.test(it); });
        expect(rimasti).toEqual([]);
    });

    it('ogni prova primaria e secondaria ha la resa italiana, senza parole inglesi', () => {
        expect(checks.length).toBeGreaterThan(100);
        const rimasti = checks.filter(c => { const it = localizeRitualCheck(c, 'it'); return it === c || ENGLISH_WORDS.test(it); });
        expect(rimasti).toEqual([]);
    });

    it('le tabelle non hanno voci orfane (testo inglese che nei dati non esiste più)', () => {
        const orfaniCosti = Object.keys(RITUAL_COST_IT).filter(k => !costs.includes(k));
        const orfaneProve = Object.keys(RITUAL_CHECK_IT).filter(k => !checks.includes(k));
        expect({ orfaniCosti, orfaneProve }).toEqual({ orfaniCosti: [], orfaneProve: [] });
    });

    it('in inglese i testi restano quelli dei dati', () => {
        for (const c of costs) expect(localizeRitualCost(c, 'en')).toBe(c);
        for (const c of checks) expect(localizeRitualCheck(c, 'en')).toBe(c);
    });

    it('le voci della tabella non usano «gp», «focus» né misure imperiali', () => {
        const tutte = [...Object.values(RITUAL_COST_IT), ...Object.values(RITUAL_CHECK_IT)];
        expect(tutte.filter(t => /\bgp\b|\bfocus\b|\bmiglia\b|\bpiedi\b|\bgalloni\b|\brango\s+(?:dell|del\b)|\bdaimon\b/i.test(t))).toEqual([]);
    });
});
