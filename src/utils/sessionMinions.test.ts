/**
 * Tirapiedi pubblicati in sessione: cosa esce dalla scheda (`getSessionMinions`), cosa si accetta dal documento di un altro
 * (`readSessionMinions`) e il fatto che non entrano nell'elenco dei combattenti.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type Pet } from '../types';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { initiativeOrder } from '../services/gmSessionLogic';
import { createAnimalCompanion } from '../data/pets';
import { getEffectByName } from '../data/effectLibrary';
import { createSummonedPet } from './summonedCreatures';
import { getSessionMinions } from './sessionMinions';
import { MAX_PUBLISHED_MINIONS, readSessionMinions, sessionMinionsByUid, shownMinionName } from './sessionMinionsRead';
import type { GMMonster } from '../data/gmMonsters';

const wolfStatblock = { id: 'w', name: 'Wolf', nameIt: 'Lupo', level: 1, hp: 24, attacks: [], actions: [] } as unknown as GMMonster;
const summon = (id: string, patch: Partial<ReturnType<typeof createSummonedPet>['data']> = {}): Pet => {
    const pet = createSummonedPet(wolfStatblock, { id, creatureId: 'wolf', sourceKind: 'spell', castRank: 1 });
    return { ...pet, data: { ...pet.data, ...patch } };
};

const character = (pets: Pet[] = []): Character => ({ ...createEmptyCharacter(), name: 'Vera', level: 3, pets });

describe('getSessionMinions', () => {
    it('senza compagni né evocazioni pubblica un elenco vuoto (così uno tolto sparisce dal documento)', () => {
        expect(getSessionMinions(character())).toEqual([]);
        expect(getSessionCharacterStats(character()).minions).toEqual([]);
    });

    it('compagno animale con nome, tipo nelle due lingue e PF calcolati', () => {
        const companion = { ...createAnimalCompanion('Zanna', 'wolf', 3), id: 'c1' };
        const [row, ...rest] = getSessionMinions(character([companion]));
        expect(rest).toEqual([]);
        expect(row).toMatchObject({ id: 'c1', kind: 'companion', name: 'Zanna', type: 'Wolf', typeIt: 'Lupo' });
        expect(row.maxHp).toBeGreaterThan(0);
        expect(row.hp).toBe(row.maxHp);
    });

    it('evocazioni attive sì, quelle finite no; PF, temporanei e Sostenere; nessun campo `undefined`', () => {
        const rows = getSessionMinions(character([
            summon('a', { tempHp: 3, sustained: false }),
            summon('banished', { hp: { current: 0, max: 24 } }),
            summon('expired', { roundsRemaining: 0 }),
            summon('lapsed', { lapsed: true }),
        ]));
        expect(rows).toEqual([{ id: 'a', kind: 'summon', name: 'Wolf', hp: 24, maxHp: 24, tempHp: 3, sustained: false }]);
        expect(Object.values(rows[0]).includes(undefined as never)).toBe(false);
        // una che non richiede Sostenere non porta il segno
        expect(getSessionMinions(character([summon('b', { requiresSustain: false })]))[0]).not.toHaveProperty('sustained');
    });

    it('oltre il tetto restano fuori le evocazioni, non il Guardiano Spirituale, e una riga «+N» le conta', () => {
        const evocazioni = Array.from({ length: MAX_PUBLISHED_MINIONS }, (_, i) => summon(`s${i}`));
        const guardiano = { id: 'g', effectId: getEffectByName('Spiritual Guardian')!.id };
        const rows = getSessionMinions({ ...character(evocazioni), activeEffects: [guardiano] });
        expect(rows.map(row => row.kind)).toEqual(['spirit', ...Array(MAX_PUBLISHED_MINIONS - 1).fill('summon'), 'more']);
        expect(rows.at(-1)!.count).toBe(1);
    });

    it('l’eidolon non è un servitore', () => {
        const eidolon = { id: 'e', name: 'Ombra', type: 'eidolon', data: { type: 'angel' } } as unknown as Pet;
        expect(getSessionMinions(character([eidolon]))).toEqual([]);
    });
});

describe('lettura dal documento del membro', () => {
    it('un membro di una versione vecchia o un valore non valido danno []', () => {
        for (const value of [undefined, null, 'x', {}, [null, 3, { kind: 'dragon', id: 'x' }, { kind: 'summon' }]]) {
            expect(readSessionMinions(value)).toEqual([]);
        }
    });

    it('tetti: voci, lunghezza delle stringhe, numeri non finiti scartati', () => {
        const many = Array.from({ length: MAX_PUBLISHED_MINIONS + 5 }, (_, i) => ({ id: `p${i}`, kind: 'summon', name: 'n'.repeat(500), hp: Number.NaN, maxHp: 10, extra: 'no' }));
        const rows = readSessionMinions(many);
        expect(rows).toHaveLength(MAX_PUBLISHED_MINIONS + 1);
        expect(rows.at(-1)).toEqual({ id: 'more', kind: 'more', name: '', count: 5 });
        // Il giocatore sanifica prima di pubblicare, chi legge risanifica: il conto non cambia
        expect(readSessionMinions(rows)).toEqual(rows);
        expect(rows[0].name).toHaveLength(80);
        expect(rows[0]).not.toHaveProperty('hp');
        expect(rows[0]).not.toHaveProperty('extra');
    });

    it('il nome: quello proprio, altrimenti il tipo nella lingua di chi legge, altrimenti il genere', () => {
        const base = { id: 'x', kind: 'companion' as const, type: 'Wolf', typeIt: 'Lupo' };
        expect(shownMinionName({ ...base, name: 'Zanna' }, 'it', 'Compagno animale')).toBe('Zanna');
        expect(shownMinionName({ ...base, name: '' }, 'it', 'Compagno animale')).toBe('Lupo');
        expect(shownMinionName({ ...base, name: '' }, 'en', 'Animal companion')).toBe('Wolf');
        expect(shownMinionName({ id: 'f', kind: 'familiar', name: '' }, 'it', 'Famiglio')).toBe('Famiglio');
    });

    it('non sono combattenti: l’ordine d’iniziativa resta di un membro', () => {
        const members = [{ uid: 'u1', characterName: 'Vera', dex: 1, minions: getSessionMinions(character([summon('a')])) }];
        expect(initiativeOrder(members, [], []).map(e => e.id)).toEqual(['u1']);
        expect(sessionMinionsByUid(members).get('u1')).toHaveLength(1);
    });
});
