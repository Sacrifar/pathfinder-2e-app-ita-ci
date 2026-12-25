import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { STANCE_STRIKES } from './grantedUnarmedStrikes';
import { getAllStances } from './monkStances';

beforeAll(async () => { await loadContentTranslations(); });

describe('nomi delle posizioni: barra armi, modale del Monaco e dati coincidono', () => {
    it('Posizione dell\'Inondazione: stesso nome in barra armi, modale e dati (RK-53, KO-C)', () => {
        const dati = getContentNameIt('feat', 'Flood Stance');
        expect(dati).toBe('Posizione dell\'Inondazione');
        expect(STANCE_STRIKES.find(s => s.name === 'Flood Stance')?.nameIt).toBe(dati);
        expect(getAllStances().find(s => s.name === 'Flood Stance')?.nameIt).toBe(dati);
    });

    it('ogni posizione presente in entrambe le liste ha lo stesso nome italiano', () => {
        const modale = new Map(getAllStances().map(s => [s.name, s.nameIt]));
        const diversi = STANCE_STRIKES
            .filter(s => modale.has(s.name) && modale.get(s.name) !== s.nameIt)
            .map(s => `${s.name}: barra «${s.nameIt}» / modale «${modale.get(s.name)}»`);
        expect(diversi).toEqual([]);
    });

    it('i nomi delle posizioni coincidono con quelli dei dati dei talenti', () => {
        const fuori = [...STANCE_STRIKES, ...getAllStances()]
            .filter(s => { const d = getContentNameIt('feat', s.name); return d && d !== s.nameIt; })
            .map(s => `${s.name}: «${s.nameIt}» / dati «${getContentNameIt('feat', s.name)}»`);
        expect(fuori).toEqual([]);
    });
});
