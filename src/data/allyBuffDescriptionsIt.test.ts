import { describe, expect, it } from 'vitest';
import { ALLY_BUFF_CATALOG, buildAllyRulesEffectDef } from './allyBuffCatalog';
import { ALLY_BUFF_DESCRIPTIONS_IT } from './allyBuffDescriptionsIt';

// Guardia: ogni voce del catalogo con un testo proprio (le voci `rules`; le voci di libreria usano il testo Foundry) ha anche l'italiano.
const rulesEntries = ALLY_BUFF_CATALOG.filter(e => e.source.type === 'rules');

/** Parole che in italiano non devono restare (le distanze sono in metri) */
const ENGLISH = /\b(?:the|you|your|and|with|against|while|feet|foot|ft|Strikes?|saving throws?|bonus to)\b/i;

/** I numeri del testo, con le distanze inglesi convertite in metri (1,5 m = 5 ft) */
function numbers(text: string): string[] {
    const metric = text.replace(/(\d+)(?:-foot| feet)/g, (_, feet: string) => String((Number(feet) * 3) / 10).replace('.', ','));
    return (metric.match(/\d+(?:,\d+)?/g) ?? []).sort();
}

describe('catalogo agli alleati: testi in italiano', () => {
    it('ogni voce a regole ha la description in italiano, anche nell\'effetto che diventa', () => {
        expect(rulesEntries.length).toBeGreaterThan(50);
        for (const entry of rulesEntries) {
            const def = buildAllyRulesEffectDef(entry)!;
            expect(entry.description, entry.key).toBeTruthy();
            expect(def.descriptionIt?.trim(), entry.key).toBeTruthy();
            expect(def.descriptionIt, entry.key).not.toBe(def.description);
        }
    });

    it('nessuna traduzione orfana: le chiavi sono di voci a regole del catalogo', () => {
        const keys = new Set(rulesEntries.map(e => e.key));
        expect(Object.keys(ALLY_BUFF_DESCRIPTIONS_IT).filter(k => !keys.has(k))).toEqual([]);
    });

    it('Vantaggio del Cacciatore condiviso: l\'azione si chiama «Seguire Tracce», delle tracce «della preda»', () => {
        const texts = Object.entries(ALLY_BUFF_DESCRIPTIONS_IT).filter(([k]) => k.startsWith('ability:ranger:shared-hunters-edge:'));
        expect(texts).toHaveLength(4);
        for (const [key, text] of texts) expect(text, key).toContain('a Sopravvivenza per Seguire Tracce della preda,');
    });

    it('niente parole inglesi e gli stessi numeri del testo originale', () => {
        for (const entry of rulesEntries) {
            const italian = ALLY_BUFF_DESCRIPTIONS_IT[entry.key] ?? '';
            expect(ENGLISH.exec(italian)?.[0], `${entry.key}: ${italian}`).toBeUndefined();
            expect(numbers(italian), entry.key).toEqual(numbers(entry.description ?? ''));
        }
    });
});
