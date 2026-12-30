/**
 * Il compagno di Order Explorer torna con le scelte salvate. Colpo Reattivo resta al suo posto
 * e si disattiva sotto il 9°. Si passa per il salvataggio e la riapertura della scheda.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes } from '../data';
import { chooseCompanionType, chooseIncredibleAdvancement, resolveCompanion, toggleClassCompanionSpecialization, updateClassCompanion } from '../utils/animalCompanion';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { DRUID_ORDERS } from '../utils/druidOrderSystem';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { getEffectiveFeats } from '../utils/featSlotUsage';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
const aLivello = (c: Character, level: number) => prepareCharacterUpdate({ ...c, level });
const talento = (featId: string, level: number, resto: Partial<Character['feats'][number]> = {}): Character['feats'][number] =>
    ({ featId, level, source: 'class', slotType: 'class', ...resto });
const crea = (dati: Partial<Character>) => riaperto({ ...createEmptyCharacter(), id: 'sweep-scelte', level: 20,
    abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 18, cha: 14 }, ...dati });
const riferimento = (ordine: string) => `${ordine === 'order_wild' ? 'untamed' : ordine.replace('order_', '')}-order`;
const esploratore = (ordine: string) => crea({ classId: classId('Druid'), classSpecializationId: ordine === 'order_storm' ? 'order_animal' : 'order_storm',
    feats: [talento('order-explorer', 2, { choices: [riferimento(ordine)], choiceMap: { order: riferimento(ordine) } }),
        talento('mature-animal-companion-druid', 4), talento('incredible-companion-druid', 8), talento('specialized-companion-druid', 14)] });
const concessi = (c: Character, da: string) => c.feats.filter(f => f.grantedBy?.startsWith(da)).map(f => ({ ...f }));

describe('Order Explorer: Compagno Animale, concesso al 2°', () => {
    it('specie, evoluzione, specializzazione, taglia e nome tornano com\'erano; al 1° il compagno non c\'e\'', () => {
        let c = esploratore('order_animal');
        expect(concessi(c, 'feat:order-explorer:')).toMatchObject([{ featId: 'animal-companion', level: 2 }]);
        const con = (scelta: (pg: Character) => Partial<Character>) => { c = prepareCharacterUpdate({ ...c, ...scelta(c) }); };
        con(pg => chooseCompanionType(pg, 'druid', 'horse'));
        con(pg => chooseIncredibleAdvancement(pg, 'druid', 'savage'));
        con(pg => toggleClassCompanionSpecialization(pg, 'druid', 'wrecker'));
        con(pg => updateClassCompanion(pg, 'druid', { name: 'Saetta', baseSize: 'medium' }));
        const scelte = { companionTypeId: 'horse', incredibleChoice: 'savage', specializations: ['wrecker'], name: 'Saetta', baseSize: 'medium' };
        expect(c.druidCompanion).toMatchObject(scelte);
        const prima = resolveCompanion(c, 'druid')!;
        expect(prima).toMatchObject({ typeId: 'horse', stage: 'savage', specialized: true });

        const basso = riaperto(aLivello(c, 1));
        expect(concessi(basso, 'feat:order-explorer:')).toEqual([]);
        expect(resolveCompanion(basso, 'druid')).toBeUndefined();
        expect(basso.druidCompanion).toMatchObject(scelte);

        const tornato = riaperto(aLivello(basso, 20));
        expect(tornato.druidCompanion).toEqual(c.druidCompanion);
        expect(resolveCompanion(tornato, 'druid')).toEqual(prima);
        expect(concessi(tornato, 'feat:order-explorer:')).toEqual(concessi(c, 'feat:order-explorer:'));
    });

    it.each(Object.keys(DRUID_ORDERS))('%s: l\'ordine scelto resta, e risalendo il suo talento e\' lo stesso', ordine => {
        const c = esploratore(ordine);
        const prima = concessi(c, 'feat:order-explorer:');
        expect(prima).toMatchObject([{ featId: DRUID_ORDERS[ordine].orderFeat, level: 2 }]);
        const basso = riaperto(aLivello(c, 1));
        expect(concessi(basso, 'feat:order-explorer:')).toEqual([]);
        const scelto = (pg: Character) => pg.feats.find(f => f.featId === 'order-explorer');
        expect(scelto(basso)).toEqual(scelto(c));
        expect(concessi(riaperto(aLivello(basso, 20)), 'feat:order-explorer:')).toEqual(prima);
    });
});

describe('Battle Creed: Colpo Reattivo, concesso al 9°', () => {
    it('torna uguale e una volta sola; la scelta della Dedizione (Atletica, non la prima) non si perde', () => {
        const dedizione = (pg: Character) => pg.feats.filter(f => f.featId === 'battle-harbinger-dedication');
        let c = crea({ classId: classId('Cleric'), classSpecializationId: 'doctrine_battle_creed' });
        c = prepareCharacterUpdate({ ...c, feats: c.feats.map(f => f.featId === 'battle-harbinger-dedication'
            ? { ...f, choices: ['athletics'], choiceMap: { skill: 'athletics' } } : f) });
        const prima = concessi(c, 'doctrine:battle-creed:reactive-strike');
        expect(prima).toMatchObject([{ featId: 'reactive-strike', level: 9 }]);
        expect(dedizione(c)).toMatchObject([{ choices: ['athletics'], choiceMap: { skill: 'athletics' } }]);

        for (const livello of [8, 1]) {
            const basso = riaperto(aLivello(c, livello));
            expect(concessi(basso, 'doctrine:battle-creed:reactive-strike')).toEqual(prima);
            expect(getEffectiveFeats(basso).some(f => f.featId === 'reactive-strike')).toBe(false);
            expect(dedizione(basso)).toEqual(dedizione(c));
            const tornato = riaperto(aLivello(basso, 20));
            expect(concessi(tornato, 'doctrine:battle-creed:reactive-strike')).toEqual(prima);
            expect(tornato.feats.filter(f => f.featId === 'reactive-strike')).toHaveLength(1);
            expect(dedizione(tornato)).toEqual(dedizione(c));
        }
    });
});
