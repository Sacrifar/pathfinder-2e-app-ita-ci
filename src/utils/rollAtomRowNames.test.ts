import { beforeAll, describe, expect, it } from 'vitest';
import { situationalRowName } from '../components/desktop/situationalRowName';
import { SITUATION_ROW_NAMES_IT } from '../data/situationRowNamesIt';
import { loadContentTranslations } from '../data/i18n';
import { it as italian } from '../i18n/it';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtom } from './rollAtomLabel';

// Un atomo, un nome: la condizione «solo se» e la riga con l'interruttore del pannello dicono la stessa cosa con le stesse parole.
// I nomi delle righe sono quelli approvati (docs/report/proposte-nomi-fix.md, 2a): vincono su qualunque resa scritta per le condizioni.
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const t = (key: string) => (italian as Record<string, string>)[key] || key;
const condition = (atom: string) => formatRollAtom(atom, { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) });

describe('condizioni «solo se» e righe del pannello', () => {
    it('ogni atomo con un nome di riga approvato si chiama così anche nelle condizioni', () => {
        const different = Object.keys(SITUATION_ROW_NAMES_IT)
            .filter(atom => !condition(atom).endsWith(situationalRowName(atom, 'it', t)))
            .map(atom => `${atom} | riga: ${situationalRowName(atom, 'it', t)} | condizione: ${condition(atom)}`);
        expect(different).toEqual([]);
    });

    it('lo strumento del taumaturgo impugnato si dice in italiano, con il suo nome', () => {
        expect(condition('implement:lantern:equipped')).toBe('Implemento impugnato: Lanterna');
        expect(condition('weapon-implement:equipped')).toBe('Implemento impugnato: Arma');
    });
});
