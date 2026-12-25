/**
 * Lotto H3 · L12: Parallel Breakthrough e gli amp. Le quattro regole `override` del talento (Ignition ×2, Daze, Dancing Blade) sono i numeri dell'amp del trucchetto psi:
 * la scheda li mostra nel pannello degli amp (PsychicAmpPanel, getAmpNumerics). Ignition e Daze c'erano già; mancava Dancing Blade (deepest psi cantrip di The Distant Grasp,
 * amp: i dadi dell'attacco dell'arma passano da d6 a d10).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getAmpNumerics, getPsiCantripInfos } from './psychicAmps';
import { getStandardAmp } from './psychicAmpData';

const psychic = (level: number, mind = 'the-distant-grasp'): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Psychic')!, level, psychicConsciousMind: mind,
} as unknown as Character);

describe('lotto H3 · L12: l\'amp di Dancing Blade (d10) e quelli di Ignition e Daze', () => {
    it('al 10° livello The Distant Grasp ha Dancing Blade tra i trucchetti psi, con il suo amp', () => {
        const info = getPsiCantripInfos(psychic(10)).find(c => c.slug === 'dancing-blade');
        expect(info, 'Dancing Blade').toBeDefined();
        expect(info!.amp?.textEn).toMatch(/d10/);
        expect(info!.amp?.textIt).toMatch(/d10/);
    });
    it('il danno dell\'attacco potenziato: trucchetto di rango minimo 5, 3d6 base (+1d6 ogni +2 ranghi) con i dadi d10', () => {
        const at = (rank: number) => getAmpNumerics('dancing-blade', 'standard', rank).map(n => n.value);
        expect(at(5)).toEqual(['3d10']);
        expect(at(6)).toEqual(['3d10']);
        expect(at(7)).toEqual(['4d10']);
        expect(at(9)).toEqual(['5d10']);
    });
    it('Ignition (1d10 a distanza, 1d12 in mischia, +1 dado per rango) e Daze (1d10, +2d10 ogni +2 ranghi) hanno già i loro numeri', () => {
        expect(getAmpNumerics('ignition', 'standard', 3).map(n => n.value)).toEqual(['3d10', '3d12', '3']);
        expect(getAmpNumerics('daze', 'standard', 3).map(n => n.value)).toEqual(['3d10']);
        expect(getStandardAmp('daze')?.numeric?.length).toBe(1);
    });
});
