/**
 * Schede QA dell'archetipo Rianimatore (Book of the Dead pp. 34-35): spontaneo (firma, rituale, Legami di Morte) e preparato
 * (sostituzione di uno slot). Si generano con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import { getSummonSourceRanks, getSummonSpellSources } from '../summonSources';
import { getReanimatorSwapSlots } from '../reanimator';
import { qaSpellId, type QaSpec } from './qaFixtureBuilder';

export const QA_SPECS_RIANIMATORE: QaSpec[] = [
    {
        file: 'REA1-rianimatore-stregone-L8', no: 712, name: 'QA Rianimatore Stregone', cls: 'Sorcerer', level: 8, classKey: 'cha',
        feats: [{ feat: 'Reanimator Dedication', level: 2 }, { feat: 'Macabre Virtuoso', level: 6 }, { feat: 'Bonds of Death', level: 8 }],
        spells: { known: ['Summon Undead', 'Force Barrage'] },
        effective: ['Reanimator Dedication', 'Macabre Virtuoso', 'Bonds of Death'],
        check: c => {
            expect(c.spellcasting!.rituals).toContain(qaSpellId('Create Undead'));
            expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-undead')).toEqual([1, 2, 3, 4]);
        },
        note: 'Rianimatore spontaneo: Evoca Non Morto distintivo, +1 resti intatti, Legami di Morte, Creare Non Morti',
    },
    {
        file: 'REA2-rianimatore-mago-L5', no: 713, name: 'QA Rianimatore Mago', cls: 'Wizard', level: 5, classKey: 'int',
        feats: [{ feat: 'Reanimator Dedication', level: 2 }],
        spells: { known: ['Summon Undead', 'Force Barrage'], prepared: { 3: ['Force Barrage', 'Force Barrage'] } },
        effective: ['Reanimator Dedication'],
        check: c => expect(getReanimatorSwapSlots(c, 3).map(s => s.index)).toEqual([0, 1]),
        note: 'Rianimatore preparato: sostituzione di uno slot con Evoca Non Morto',
    },
];
