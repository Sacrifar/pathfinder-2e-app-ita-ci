/**
 * Schede salvate prima del 25/10/2026: la casella senza `flag` della Dedizione del Werecreature si chiamava «choice». La risposta
 * in posizione, ripetuta sotto quella chiave che non è di nessuna casella, resta del giocatore e il vecchio campo comune non la copre.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getWerecreatureType } from './werecreatureArchetype';
import { resetPlanRecalcMemo } from './planRecalc';

afterEach(() => resetPlanRecalcMemo());

const def = (id: string) => getFeatById(id)!;
const sheet = () => calc({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id });
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const roads = (c: Character) => [calc(c), open(c), open(open(c)), calc({ ...open({ ...c, level: 1 }), level: 20 })];
const row = (featId: string, level: number, more: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class', ...more });
const read = (c: Character, id: string, flag: string) => c.feats.filter(f => getFeatById(f.featId) === def(id)).map(f => getFeatChoiceValue(f, def(id), flag));

describe('Werecreature con la vecchia chiave «choice»', () => {
    const id = 'werecreature-dedication', flag = 'werecreatureDedication';
    const werecreatureArchetype = { selectedType: 'werebear' } as Character['werecreatureArchetype'];

    for (const [form, featId] of [['slug', id], ['_id', def(id).rawId!]]) {
        const old = { choices: ['wererat'], choiceMap: { [featId + '_choice_0']: 'wererat' } };
        for (const [title, rows] of [
            ['copia sola', [row(featId, 4, old)]],
            ['due copie che rispondono', [row(featId, 4, old), row(featId, 12, old)]],
            ['risponde solo la prima', [row(featId, 4, old), row(featId, 12)]],
            ['risponde solo la seconda', [row(featId, 4), row(featId, 12, old)]],
            ['risponde solo la prima, salvata dopo', [row(featId, 12), row(featId, 4, old)]],
        ] as [string, CharacterFeat[]][]) {
            it(form + ', ' + title + ': wererat resta wererat', () => {
                const pg = { ...sheet(), werecreatureArchetype, feats: rows };
                for (const c of roads(pg)) {
                    expect(read(c, id, flag)).toEqual(rows.map(() => 'wererat'));
                    expect(getWerecreatureType(c)).toBe('wererat');
                }
                const first = open(pg);
                expect(open(first).feats).toEqual(first.feats);
            });
        }
        it(form + ', nessuna risposta: il tipo arriva ancora dal campo comune', () => {
            for (const rows of [[row(featId, 4)], [row(featId, 4), row(featId, 12)]]) {
                for (const c of roads({ ...sheet(), werecreatureArchetype, feats: rows })) expect(read(c, id, flag)).toEqual(rows.map(() => 'werebear'));
            }
        });
    }
});

// Il trucchetto psionico è una casella del piano che non sta fra quelle lette dai dati: il suo valore in prima posizione non è la mente
it('Psychic, elenco compatto del solo trucchetto con una o due copie: la mente arriva dal campo comune', () => {
    const id = 'psychic-dedication';
    const psychicArchetype = { selectedConsciousMind: 'the-infinite-eye', selectedPsiCantrips: [] } as unknown as Character['psychicArchetype'];
    for (const key of ['psiCantrip', id + '_psiCantrip_1']) {
        const compact = { choices: ['guidance'], choiceMap: { [key]: 'guidance' } };
        for (const rows of [[row(id, 4, compact)], [row(id, 4, compact), row(id, 12)], [row(id, 4), row(id, 12, compact)], [row(id, 4, compact), row(id, 12, compact)]]) {
            for (const c of roads({ ...sheet(), psychicArchetype, feats: rows })) {
                expect(read(c, id, 'consciousMind')).toEqual(rows.map(() => 'the-infinite-eye'));
                expect(read(c, id, 'psiCantrip')).toEqual(rows.map(() => 'guidance'));
            }
        }
    }
});
