/**
 * Fixture QA degli incantesimi distintivi dell'Evocatore (docs/report/fix-evocatore-firma.md). Numeri `no` da 710 a 719.
 *
 * Repertorio senza firme: la spunta la mette il QA dalla scheda. Slot dalla tabella «Summoner Spells per Day» (Impossible Magic):
 * L5 = 2/2/1, L7 = 2/2/2/1; con Master Summoner sul rango 4 il suo unico slot diventa due slot d'evocazione.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getSignatureSpellLimit } from '../spellHeightening';
import { getCreatureIndex } from '../../data/creatureIndex';
import { filterSummonCandidates, hideBeginnerBoxTwins, maxSummonLevel } from '../summonRules';

export const QA_SPECS_EVOCATORE: QaSpec[] = [
    {
        file: 'EVF1-evocatore-firma-L5', no: 710, name: 'Evocatore Firma L5', cls: 'Summoner', level: 5, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'],
        spells: { known: ['Summon Animal', 'Force Barrage'] },
        note: 'Evocatore L5 con Evoca Animale e Sbarramento di Forza nel repertorio, nessuna firma',
        check: c => {
            expect(c.spellcasting?.spellcastingType).toBe('spontaneous');
            expect(Object.values(c.spellcasting!.spellSlots).map(s => s.max)).toEqual([2, 2, 1]);
            expect(getSignatureSpellLimit(c)).toBe(3);
        },
    },
    {
        file: 'EVF2-evocatore-maestro-L7', no: 711, name: 'Evocatore Maestro L7', cls: 'Summoner', level: 7, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'],
        feats: [{ feat: 'Master Summoner', level: 6 }],
        patch: { masterSummonerRank: 4 },
        spells: { known: ['Summon Animal', 'Force Barrage'] },
        effective: ['Master Summoner'],
        note: 'Evocatore L7 con Master Summoner sull\'unico slot di grado 4, nessuna firma',
        check: async c => {
            expect(c.spellcasting!.spellSlots[4].max).toBe(0);
            expect(c.spellcasting!.restrictedSlots).toMatchObject([{ source: 'master-summoner', rank: 4, max: 2 }]);
            expect(getSignatureSpellLimit(c)).toBe(4);
            // testo del selettore «Creature: N · livello massimo L» (Player Core p. 360: rango 4 → livello 3)
            const index = await getCreatureIndex();
            expect(maxSummonLevel(4)).toBe(3);
            expect(hideBeginnerBoxTwins(filterSummonCandidates(index, 'summon-animal', 4))).toHaveLength(214);
        },
    },
];
