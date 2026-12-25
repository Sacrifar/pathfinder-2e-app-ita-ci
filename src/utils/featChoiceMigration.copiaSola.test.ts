/**
 * Scheda vecchia con UNA sola Dedizione e la scelta ancora nel campo comune della vecchia finestra: l'elenco compatto
 * (la prima posizione è di un'altra casella) e la chiave lunga vuota non sono una risposta, come con due copie.
 */
import { afterEach, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatChoiceValue } from './featChoiceParsing';
import { resetPlanRecalcMemo } from './planRecalc';

afterEach(() => resetPlanRecalcMemo());

const def = (id: string) => getFeatById(id)!;
const sheet = () => calc({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id });
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

const CASES = [
    { id: 'swashbuckler-dedication', field: 'swashbucklerArchetype', saved: { selectedStyle: 'braggart' },
        flag: 'swashbucklersStyle', value: 'braggart', own: 'fencer', skill: 'intimidation' },
    { id: 'thaumaturge-dedication', field: 'thaumaturgeArchetype', saved: { selectedImplement: 'lantern' },
        flag: 'implement', value: 'lantern', own: 'chalice', skill: 'occultism' },
] as const;

for (const { id, field, saved, flag, value, own, skill } of CASES) {
    const key = id + '_' + flag + '_0', skillKey = id + '_skill_1';
    const old = (partial: Partial<CharacterFeat>, featId: string = id) => ({ ...sheet(), [field]: saved,
        feats: [{ featId, level: 4, source: 'class', slotType: 'class', ...partial } as CharacterFeat] }) as Character;
    const read = (c: Character, f: string) => getFeatChoiceValue(c.feats[0], def(id), f);
    const roads = (c: Character) => [calc(c), open(c), open(open(c)), calc({ ...open({ ...c, level: 1 }), level: 20 })];

    const partials: [string, Partial<CharacterFeat>, string | undefined][] = [
        ['elenco compatto con la sola abilità', { choices: [skill], choiceMap: { [skillKey]: skill } }, skill],
        ['chiave lunga vuota', { choices: ['', skill], choiceMap: { [key]: '', [skillKey]: skill } }, skill],
        ['solo la chiave lunga vuota', { choiceMap: { [key]: '' } }, undefined],
        ['nessuna scelta', {}, undefined],
    ];
    for (const [title, partial, trained] of partials) {
        it(id + ', ' + title + ': alla prima apertura arriva la scelta del campo comune, l’abilità resta', () => {
            for (const featId of [id, def(id).rawId!]) {
                for (const c of roads(old(partial, featId))) {
                    expect([read(c, flag), c.feats[0].choices?.[0]]).toEqual([value, value]);
                    if (trained) expect([read(c, 'skill'), c.skills.find(s => s.name.toLowerCase() === trained)?.proficiency]).toEqual([trained, 'trained']);
                }
                const first = open(old(partial, featId));
                expect(open(first).feats).toEqual(first.feats);
            }
        });
    }

    const answered: [string, Partial<CharacterFeat>][] = [
        ['posizione', { choices: [own] }],
        ['chiave lunga', { choiceMap: { [key]: own } }],
        ['chiave corta', { choiceMap: { [flag]: own } }],
        ['posizione e abilità', { choices: [own, skill], choiceMap: { [skillKey]: skill } }],
        ['chiave corta vuota e lunga piena', { choiceMap: { [flag]: '', [key]: own } }],
    ];
    for (const [title, partial] of answered) {
        it(id + ', risposta del giocatore in ' + title + ': resta', () => {
            for (const c of roads(old(partial))) expect(read(c, flag)).toBe(own);
        });
    }
}

it('Psychic con l’elenco compatto del solo trucchetto: la mente arriva dal campo comune, il trucchetto resta', () => {
    const id = 'psychic-dedication';
    const pg = { ...sheet(), psychicArchetype: { selectedConsciousMind: 'the-infinite-eye', selectedPsiCantrips: ['shield'] } as unknown as Character['psychicArchetype'],
        feats: [{ featId: id, level: 4, source: 'class', slotType: 'class', choices: ['guidance'],
            choiceMap: { [id + '_psiCantrip_1']: 'guidance' } } as CharacterFeat] } as Character;
    const first = open(pg);
    for (const c of [first, open(first)]) {
        expect([c.feats[0].choices?.[0], getFeatChoiceValue(c.feats[0], def(id), 'psiCantrip')]).toEqual(['the-infinite-eye', 'guidance']);
    }
});
