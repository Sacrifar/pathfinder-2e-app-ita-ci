/**
 * Fixture QA di Sacred Spells (docs/report/sacred-spells.md).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getSacredListSpellIds, getSacredPicks } from '../sacredSpells';
import { secondaryClassView } from '../secondaryClassView';
import { getClassIdByName } from '../../data/classMetadata';

// _id Foundry di Infuse Vitality e Magic Stone (le scelte del talento salvano l'id dell'incantesimo)
const PICKS = { sacredSpell0: '2iQKhCQBijhj5Rf3', sacredSpell1: '9u6X9ykhzG11NK1n' };

export const QA_SPECS_SACRED: QaSpec[] = [
    {
        file: 'SS1-bardo-incantesimi-sacri-L8', no: 680, name: 'Bardo Incantesimi Sacri QA L8', cls: 'Bard', level: 8, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'],
        note: 'Necromante Consacrato + Incantesimi Sacri (Infondere Vitalità e Pietra Magica scelti): nel repertorio col lucchetto, di firma, innalzabili',
        feats: [{ feat: 'Hallowed Necromancer Dedication' }, { feat: 'Sacred Spells', choiceMap: PICKS }],
        effective: ['Hallowed Necromancer Dedication', 'Sacred Spells'],
        check: c => { expect(getSacredPicks(c).map(s => s.id)).toEqual([PICKS.sacredSpell0, PICKS.sacredSpell1]); },
    },
    {
        file: 'SS2-mago-incantesimi-sacri-L8', no: 681, name: 'Mago Incantesimi Sacri QA L8', cls: 'Wizard', level: 8, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Necromante Consacrato + Incantesimi Sacri (preparato): i sacri si preparano anche senza averli nel libro',
        feats: [{ feat: 'Hallowed Necromancer Dedication' }, { feat: 'Sacred Spells' }],
        spells: { prepared: { 1: ['Force Barrage'] } },
        effective: ['Hallowed Necromancer Dedication', 'Sacred Spells'],
        check: c => {
            expect(getSacredListSpellIds(c)).toContain(PICKS.sacredSpell0);
            expect(getSacredPicks(c)).toEqual([]);
        },
    },
    {
        file: 'SS3-mago-stregone-incantesimi-sacri-L8', no: 682, name: 'Mago e Stregone Incantesimi Sacri QA L8', cls: 'Wizard', level: 8, classKey: 'int', boosts: ['int', 'cha', 'con', 'dex'],
        note: 'Doppia Classe Mago + Stregone con Incantesimi Sacri, beneficio «Spontaneo» scelto: i due stanno nel repertorio della linguetta «Stregone»',
        feats: [{ feat: 'Hallowed Necromancer Dedication' }, { feat: 'Sacred Spells', choiceMap: { ...PICKS, sacredBenefit: 'signature' } }],
        patch: c => ({ variantRules: { ...c.variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Sorcerer'), secondaryClassSpecializationId: 'bloodline_aberrant' }),
        effective: ['Hallowed Necromancer Dedication', 'Sacred Spells'],
        check: c => {
            expect(getSacredPicks(c)).toEqual([]);
            expect(getSacredPicks(secondaryClassView(c)!).map(s => s.id)).toEqual([PICKS.sacredSpell0, PICKS.sacredSpell1]);
        },
    },
];
