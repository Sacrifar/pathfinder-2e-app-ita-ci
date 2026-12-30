/**
 * FL-11 (QA ondata 2): nella Forma Angelica tra i tratti della forma c'era «Empyrean» in inglese. «Empireo» è la resa già nell'app
 * (lingua Empireo in languages.ts, «Empyreal» → «Empireo» nelle creature evocate).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getBattleFormAtRank, getBattleForms, type BattleFormDef } from '../data/battleForms';
import { it as itStrings } from '../i18n/it';
import { formatTraitLabel, localizeTrait } from './traitLabel';

beforeAll(async () => { await loadContentTranslations(); });
const tIt = (k: string) => (itStrings as Record<string, string>)[k] ?? k;

describe('tratti delle forme in battaglia, in italiano', () => {
    it('«empyrean» si legge «Empireo», in inglese resta «Empyrean»', () => {
        expect(localizeTrait('empyrean', 'it', tIt, true)).toBe('Empireo');
        expect(localizeTrait('empyrean', 'en', tIt, true)).toBe('Empyrean');
    });

    it('Forma Angelica (tutte le varianti, tutti i ranghi): ogni tratto della forma ha una resa italiana', () => {
        const defs = (getBattleForms() as BattleFormDef[]).filter(d => d.name.startsWith('Angel Form'));
        expect(defs.length).toBeGreaterThan(0);
        const traits = new Set<string>();
        for (const def of defs) {
            const picks: Array<Record<string, string>> = [{}];
            for (const choice of def.choices) {
                const next = picks.flatMap(p => choice.options.map(o => ({ ...p, [choice.flag]: o.key })));
                picks.splice(0, picks.length, ...next);
            }
            for (const pick of picks) for (const rank of [7, 8, 9, 10]) getBattleFormAtRank(def, rank, pick).traits.forEach(t => traits.add(t));
        }
        expect([...traits]).toContain('empyrean');
        const shown = [...traits].map(tr => localizeTrait(tr, 'it', tIt, true));
        // nessuno resta uguale all'etichetta inglese, salvo i nomi propri identici nelle due lingue
        const identical = [...traits].filter(tr => localizeTrait(tr, 'it', tIt, true) === formatTraitLabel(tr));
        expect(identical, `tratti ancora in inglese: ${identical.join(', ')} (rese: ${shown.join(', ')})`).toEqual([]);
    });
});
