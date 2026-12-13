/**
 * Fixture QA «durate» (docs/report/fix-durate-3.md): un incantesimo di focalizzazione col rango da scegliere.
 * Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getDeities } from '../../data/deities';
import { getEffectByName } from '../../data/effectLibrary';
import { initialEffectRank } from '../effectPickerRank';

export const QA_SPECS_DURATE: QaSpec[] = [
    {
        file: 'DUR1-chierico-acquazzone-L9', no: 960, name: 'Chierico Acquazzone QA L9', cls: 'Cleric', level: 9, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], specialization: 'doctrine_cloistered',
        note: 'Chierico di Gozreh, dominio Acqua con Dominio Avanzato (L8): ha Acquazzone (focalizzazione), il selettore della libreria degli effetti parte dal rango 5',
        feats: [{ feat: 'Advanced Domain', choices: ['water'] }],
        // Domain Initiate della dottrina di clausura col dominio Acqua (di Gozreh)
        patch: c => ({
            deityId: getDeities().find(d => d.name === 'Gozreh')?.id,
            feats: c.feats.some(f => f.grantedBy === 'doctrine:cloistered')
                ? c.feats.map(f => f.grantedBy === 'doctrine:cloistered' ? { ...f, choices: ['water'] } : f)
                : [...c.feats, { featId: 'domain-initiate', level: 1, source: 'bonus' as const, slotType: 'class' as const, grantedBy: 'doctrine:cloistered', choices: ['water'] }],
        }),
        effective: ['Advanced Domain'],
        check: c => {
            expect(c.level).toBe(9);
            expect(c.deityId).toBeTruthy();
            expect(initialEffectRank(getEffectByName('Downpour')!, c), 'Acquazzone parte da metà livello per eccesso').toBe(5);
        },
    },
];
