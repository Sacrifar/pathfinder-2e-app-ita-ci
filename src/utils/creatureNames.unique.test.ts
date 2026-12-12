import { describe, expect, it } from 'vitest';
import { allCreatureNamesIt } from './creatureNames';

/* Creature L0b: due creature diverse non devono avere lo stesso nome italiano senza un motivo scritto (nel tracciato e nel registro si leggerebbero
 * come la stessa creatura). Vale per `names` di creatures-summon.json (la tabella dei nomi: N1, N2, N3 la riempiono). Un nome uguale per più nomi
 * inglesi si ammette solo qui sotto, con la ragione: chiave = nome italiano in minuscolo. */
const SAME_NAME_OK: Readonly<Record<string, string>> = {
    // Creature N3: Azure Worm è il nome pre-Remaster del Benthic Worm (slug del suo veleno `azure-worm-venom`), regola D3 di N2
    'verme bentonico': 'Azure Worm è il nome pre-Remaster della stessa creatura (Benthic Worm): «Veleno di Verme Bentonico»',
};

describe('nomi italiani delle creature: nessun doppione senza motivo', () => {
    it('nessun nome italiano è dato a due nomi inglesi diversi, salvo i casi scritti', () => {
        const byItalian = new Map<string, string[]>();
        // tabella storica + lotti dei nomi (creature-names/lotto-N.json): un doppione tra due file è un doppione come gli altri
        for (const [en, it] of Object.entries(allCreatureNamesIt())) {
            const key = it.trim().toLowerCase();
            byItalian.set(key, [...(byItalian.get(key) ?? []), en]);
        }
        const clashes = [...byItalian].filter(([it, list]) => list.length > 1 && !(it in SAME_NAME_OK)).map(([it, list]) => `${it} ← ${list.join(' / ')}`);
        expect(clashes).toEqual([]);
        // un caso ammesso che non è più un doppione è obsoleto
        const obsolete = Object.keys(SAME_NAME_OK).filter(it => (byItalian.get(it)?.length ?? 0) < 2);
        expect(obsolete).toEqual([]);
    });
});
