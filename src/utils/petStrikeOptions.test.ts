/**
 * Capacità dei compagni che cambiano il tiro di un loro Colpo e che prima erano solo testo sulla carta: diventano spunte sul tiro del compagno,
 * spente di partenza (mai sempre accese). Fonti: Player Core (gatto, tasso, cinghiale, coccodrillo, squalo), Pathfinder #177 (rinoceronte),
 * Impossible Magic (eidolon), description Foundry di Nimble Form e dell'eidolon elementale.
 */
import { describe, expect, it } from 'vitest';
import { getAnimalCompanionAbilities, getAnimalCompanionById, getEidolonAbilities, getEidolonById, COMPANION_SPECIALIZED } from '../data/pets';
import { petStrikeExtras, sumPetTicks } from './petStrikeOptions';

const companion = (type: string, stage: 'young' | 'mature' | 'nimble' | 'savage' | 'indomitable', level = 8, specialized = false) => ({
    abilities: [...getAnimalCompanionAbilities(getAnimalCompanionById(type)!, stage), ...(specialized ? [COMPANION_SPECIALIZED] : [])],
    level,
    stage,
});
const eidolon = (type: string, level: number, notes: string[] = []) => ({ abilities: getEidolonAbilities(getEidolonById(type)!, level), notes, level });
const strike = (name: string, damage: string, traits: string[] = []) => ({ name, damage, traits });
const ids = (extras: ReturnType<typeof petStrikeExtras>) => extras.ticks.map(t => t.id);

describe('capacità dei compagni sul tiro: censimento modellato', () => {
    it('gatto «Predatore da Imboscata»: +1d4 di precisione su ogni attacco, finché la spegni', () => {
        const extras = petStrikeExtras(companion('cat', 'young', 1), strike('Claw', '1d4+2', ['agile', 'finesse']));
        expect(extras.ticks).toHaveLength(1);
        expect(extras.ticks[0]).toMatchObject({ id: 'ac-cat-precision', name: { en: 'Ambush Predator', it: 'Predatore da Imboscata' }, dice: '1d4', diceType: 'precision' });
        expect(extras.ticks[0].spentBy).toBeUndefined();
    });

    it('tasso «Furia del Tasso»: +4 con le fauci e +2 con l\'artiglio; solo da agile o selvaggio (manovra avanzata)', () => {
        expect(petStrikeExtras(companion('badger', 'nimble'), strike('Jaws', '2d8+4')).ticks[0]).toMatchObject({ id: 'ac-badger-badger-rage', flat: 4 });
        expect(petStrikeExtras(companion('badger', 'savage'), strike('Claw', '2d6+4', ['agile'])).ticks[0]).toMatchObject({ id: 'ac-badger-badger-rage', flat: 2 });
        expect(ids(petStrikeExtras(companion('badger', 'mature'), strike('Jaws', '2d8+4')))).toEqual([]);
    });

    it('cinghiale e coccodrillo: +2 di circostanza al tiro per colpire del solo attacco della manovra, per un Colpo', () => {
        expect(petStrikeExtras(companion('boar', 'nimble'), strike('Tusk', '2d8+4')).ticks[0]).toMatchObject({ id: 'ac-boar-boar-charge', attackBonus: 2, spentBy: 'attack' });
        expect(petStrikeExtras(companion('crocodile', 'nimble'), strike('Jaws', '2d8+4')).ticks[0]).toMatchObject({ id: 'ac-crocodile-death-roll', attackBonus: 2, spentBy: 'attack' });
        expect(ids(petStrikeExtras(companion('crocodile', 'nimble'), strike('Tail', '2d6+4', ['agile'])))).toEqual([]);
    });

    it('rinoceronte «Carica del Rinoceronte»: +2d8 perforanti col corno da agile o selvaggio, +1d8 da indomito (megafauna), per un Colpo', () => {
        expect(petStrikeExtras(companion('rhinoceros', 'nimble'), strike('Horn', '2d8+4')).ticks[0]).toMatchObject({ id: 'ac-rhinoceros-charge', dice: '2d8', diceType: 'piercing', spentBy: 'damage' });
        expect(petStrikeExtras(companion('rhinoceros', 'savage'), strike('Horn', '2d8+4')).ticks[0]).toMatchObject({ dice: '2d8' });
        expect(petStrikeExtras(companion('rhinoceros', 'indomitable'), strike('Horn', '2d8+4')).ticks[0]).toMatchObject({ dice: '1d8', diceType: 'piercing' });
        expect(ids(petStrikeExtras(companion('rhinoceros', 'mature'), strike('Horn', '2d8+4')))).toEqual([]);
    });

    it('Carica Feroce (Signore delle Bestie): +1d8 sul Colpo di corna, testa o corno (2d8 se specializzato), per un Colpo', () => {
        const ferocious = { id: 'ac-ferocious-charge', name: 'Ferocious Charge', nameIt: 'Carica Feroce' };
        const source = (specialized: boolean) => ({ abilities: [ferocious, ...(specialized ? [COMPANION_SPECIALIZED] : [])], level: 10 });
        for (const name of ['Horn', 'Antler', 'Antlers', 'Head']) {
            expect(petStrikeExtras(source(false), strike(name, '2d8+4')).ticks[0], name).toMatchObject({ id: 'ac-ferocious-charge', dice: '1d8', qualifier: 'pets.tick.moved20', spentBy: 'damage' });
        }
        expect(petStrikeExtras(source(true), strike('Horn', '3d8+6')).ticks[0].dice).toBe('2d8');
        expect(ids(petStrikeExtras(source(false), strike('Tusk', '2d8+4')))).toEqual([]);
        const rhino = petStrikeExtras({ abilities: [...companion('rhinoceros', 'nimble').abilities, ferocious], level: 10 }, strike('Horn', '2d8+4'));
        expect(rhino.ticks.map(t => t.exclusiveGroup)).toEqual(['charge-activity', 'charge-activity']);
    });

    it('squalo «Dilaniare»: un tiro a parte dopo le fauci, 2d8 taglienti (3d8 se specializzato); nessuna spunta', () => {
        const nimble = petStrikeExtras(companion('shark', 'nimble'), strike('Jaws', '2d8+4'));
        expect(nimble.ticks).toEqual([]);
        expect(nimble.separate).toEqual([{ id: 'ac-shark-shred', name: { en: 'Shred', it: 'Dilaniare' }, dice: '2d8', damageType: 'slashing' }]);
        expect(petStrikeExtras(companion('shark', 'savage', 8, true), strike('Jaws', '3d8+4')).separate[0].dice).toBe('3d8');
        expect(petStrikeExtras(companion('shark', 'mature'), strike('Jaws', '2d8+4')).separate).toEqual([]);
    });

    it('eidolon angelo e demone: +1 spirituale fuori dal totale; psicopompo: +1 vuoto contro i viventi o +1 vitale contro i non morti, alternative', () => {
        expect(petStrikeExtras(eidolon('angel', 1), strike('Fist', '1d8+4')).ticks[0]).toMatchObject({ id: 'eid-angel-hallowed-strikes', typed: { damageType: 'spirit', value: 1 } });
        expect(petStrikeExtras(eidolon('demon', 1), strike('Claw', '1d8+4')).ticks[0]).toMatchObject({ id: 'eid-demon-demonic-strikes', typed: { damageType: 'spirit', value: 1 } });
        const psychopomp = petStrikeExtras(eidolon('psychopomp', 1), strike('Claw', '1d8+4')).ticks;
        expect(psychopomp.map(t => [t.typed, t.qualifier])).toEqual([
            [{ damageType: 'void', value: 1 }, 'pets.tick.vsLiving'], [{ damageType: 'vitality', value: 1 }, 'pets.tick.vsUndead'],
        ]);
        expect(psychopomp[0].exclusiveGroup).toBeDefined();
        expect(psychopomp[0].exclusiveGroup).toBe(psychopomp[1].exclusiveGroup);
    });

    it('fantasma della rabbia «Colpo Furioso»: un dado dell\'arma e +1 di circostanza, 2 al 10°, 3 al 18°; solo in mischia', () => {
        expect(petStrikeExtras(eidolon('anger-phantom', 9), strike('Fist', '1d8+4')).ticks[0]).toMatchObject({ id: 'eid-anger-phantom-furious-strike', dice: '1d8', flat: 1, spentBy: 'damage' });
        expect(petStrikeExtras(eidolon('anger-phantom', 10), strike('Fist', '2d8+5')).ticks[0]).toMatchObject({ dice: '2d8', flat: 2 });
        expect(petStrikeExtras(eidolon('anger-phantom', 18), strike('Fist', '3d6+6')).ticks[0]).toMatchObject({ dice: '3d6', flat: 3 });
        expect(ids(petStrikeExtras(eidolon('anger-phantom', 10), strike('Ranged', '1d4+2', ['magical', 'propulsive', 'range-increment-30'])))).toEqual([]);
    });

    it('bestia «Carica della Bestia»: +1 di circostanza al tiro per colpire, per un Colpo', () => {
        expect(petStrikeExtras(eidolon('beast', 1), strike('Jaws', '1d8+4')).ticks[0]).toMatchObject({ id: 'eid-beast-beasts-charge', attackBonus: 1, spentBy: 'attack' });
    });

    it('eidolon elementale del fuoco: +1 fuoco sempre (regola, non spunta); Nimble Form: penalità -3/-6 con gli attacchi agili', () => {
        const fire = petStrikeExtras(eidolon('elemental', 1), strike('Fist', '1d8+4', ['fire']));
        expect(fire.ticks).toEqual([]);
        expect(fire.always).toEqual([{ id: 'eid-elemental-core', name: { en: 'Elemental Core', it: 'Nucleo Elementale' }, damageType: 'fire', value: 1 }]);
        expect(petStrikeExtras(eidolon('elemental', 1), strike('Fist', '1d8+4', ['water'])).always).toEqual([]);
        expect(petStrikeExtras(eidolon('beast', 10, ['eidolon.note.nimbleForm']), strike('Claw', '1d6+4', ['agile'])).agileMap).toEqual([3, 6]);
        expect(petStrikeExtras(eidolon('beast', 10, ['eidolon.note.nimbleForm']), strike('Jaws', '1d8+4')).agileMap).toBeUndefined();
    });

    it('somma delle spunte accese: le circostanze al tiro per colpire non si sommano, i dadi e i fissi sì', () => {
        const sum = sumPetTicks([
            { id: 'a', name: { en: 'A', it: 'A' }, attackBonus: 2 },
            { id: 'b', name: { en: 'B', it: 'B' }, attackBonus: 1 },
            { id: 'c', name: { en: 'C', it: 'C' }, dice: '1d4', diceType: 'precision', flat: 1 },
            { id: 'd', name: { en: 'D', it: 'D' }, typed: { damageType: 'spirit', value: 1 } },
        ]);
        expect(sum).toEqual({ attackBonus: 2, dice: ['1d4'], flat: 1, typed: [{ damageType: 'spirit', value: 1 }] });
    });
});
