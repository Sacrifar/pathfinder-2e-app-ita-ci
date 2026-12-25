/**
 * La Riserva di Focalizzazione contiene tanti punti quanti gli incantesimi di focalizzazione (Player Core p. 298: «The maximum
 * number of points in your pool is equal to the number of focus spells you know or 3»; i trucchetti non contano).
 * Convocatore (Secrets of Magic: «Increase the number of Focus Points in your focus pool by 1» su ogni talento di legame),
 * Druido (Untamed Form dà un secondo incantesimo d'ordine, anche all'ordine Selvaggio che ha già Untamed Shift; Order Magic),
 * Bardo (Counter Performance di classe più Lingering Composition).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import type { CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getSpellIdByName } from './magusSpellcasting';

function feat(name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat;
}

const build = (c: Character) => recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));

function hero(cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    return build({ ...createEmptyCharacter(), level, classId: getClassIdByName(cls)!, feats, ...extra } as Character);
}

function dual(first: string, second: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return build({
        ...c, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: true }, feats, ...extra,
    } as Character);
}

const max = (c: Character) => c.spellcasting?.focusPool?.max;
const known = (c: Character, ...names: string[]) => names.every(n => c.spellcasting?.focusSpells?.includes(getSpellIdByName(n)!));

describe('Convocatore: ogni incantesimo di legame che costa un punto allarga la riserva', () => {
    it.each([
        ['solo Evolution Surge', 1, [], 1],
        ['il trucchetto Reinforce Eidolon non conta', 2, [feat('Reinforce Eidolon', 2)], 1],
        ['Extend Boost', 1, [feat('Extend Boost', 1)], 2],
        ['Unfetter Eidolon', 1, [feat('Unfetter Eidolon', 1)], 2],
        ['Lifelink Surge', 4, [feat('Lifelink Surge', 4)], 2],
        ["Eidolon's Wrath", 6, [feat("Eidolon's Wrath", 6)], 2],
        ['due talenti', 4, [feat('Extend Boost', 1), feat('Lifelink Surge', 4)], 3],
        ['mai più di 3', 6, [feat('Extend Boost', 1), feat('Lifelink Surge', 4), feat("Eidolon's Wrath", 6)], 3],
        ['talento sopra il livello', 2, [feat('Lifelink Surge', 4)], 1],
    ] as Array<[string, number, CharacterFeat[], number]>)('%s', (_caso, level, feats, expected) => {
        expect(max(hero('Summoner', level, feats))).toBe(expected);
    });

    // lo slug del talento conserva l'apostrofo: scritto senza, l'incantesimo non arrivava mai
    it("Eidolon's Wrath è fra gli incantesimi di focalizzazione", () => {
        expect(known(hero('Summoner', 6, [feat("Eidolon's Wrath", 6)]), 'Evolution Surge', "Eidolon's Wrath")).toBe(true);
    });

    it('anche come seconda classe', () => {
        expect(max(dual('Fighter', 'Summoner', 1, [feat('Extend Boost', 1)]))).toBe(2);
    });

    it('una scheda ferma a 1 si allarga al ricalcolo: il punto speso resta speso', () => {
        const c = hero('Summoner', 1, [feat('Extend Boost', 1)]);
        const saved = { ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 1 } } };
        expect(recalculateCharacter(saved).spellcasting?.focusPool).toMatchObject({ current: 1, max: 2 });
    });
});

describe('Druido: Untamed Form e Order Magic sono incantesimi d’ordine in più', () => {
    it('ordine Selvaggio: Untamed Shift più Untamed Form = 2', () => {
        const c = hero('Druid', 1, [feat('Untamed Form', 1)], { classSpecializationId: 'order_wild' });
        expect(known(c, 'Untamed Shift', 'Untamed Form')).toBe(true);
        expect(max(c)).toBe(2);
    });

    it('un altro ordine con Untamed Form = 2', () => {
        const c = hero('Druid', 2, [feat('Untamed Form', 2)], { classSpecializationId: 'order_storm' });
        expect(known(c, 'Tempest Surge', 'Untamed Form')).toBe(true);
        expect(max(c)).toBe(2);
    });

    it('senza talenti = 1', () => {
        expect(max(hero('Druid', 4, [], { classSpecializationId: 'order_animal' }))).toBe(1);
    });

    it('Order Magic: l’incantesimo del secondo ordine allarga la riserva', () => {
        const magic = feat('Order Magic', 4, { choiceMap: { orderMagic: 'order_storm' }, choices: ['order_storm'] });
        const c = hero('Druid', 4, [magic], { classSpecializationId: 'order_animal' });
        expect(known(c, 'Heal Animal', 'Tempest Surge')).toBe(true);
        expect(max(c)).toBe(2);
    });

    it('anche come seconda classe', () => {
        expect(max(dual('Fighter', 'Druid', 1, [feat('Untamed Form', 1)], { secondaryClassSpecializationId: 'order_wild' }))).toBe(2);
    });
});

describe('Bardo: Counter Performance più Lingering Composition', () => {
    const maestro = { classSpecializationId: 'muse_maestro' };

    it('maestro con il talento della Musa = 2', () => {
        const c = hero('Bard', 1, [feat('Lingering Composition', 1)], maestro);
        expect(known(c, 'Counter Performance', 'Lingering Composition')).toBe(true);
        expect(max(c)).toBe(2);
    });

    it('senza = 1', () => {
        expect(max(hero('Bard', 1, []))).toBe(1);
    });

    it('anche come seconda classe', () => {
        expect(max(dual('Fighter', 'Bard', 1, [feat('Lingering Composition', 1)]))).toBe(2);
    });

    it('con la Ballata Lenitiva = 3', () => {
        expect(max(hero('Bard', 8, [feat('Lingering Composition', 1), feat('Soothing Ballad', 8)], maestro))).toBe(3);
    });
});

// Player Core 2, riquadro «Qi Spells»: «The maximum Focus Points your focus pool can hold is equal to the number of focus spells you have»
describe('Monaco: un punto per ogni incantesimo qi, non per talento', () => {
    const qi = (name: string, spell: string | undefined, level: number, extra: Partial<CharacterFeat> = {}) =>
        feat(name, level, { ...(spell ? { choiceMap: { qiSpell: spell }, choices: [spell] } : {}), ...extra });
    const first = () => qi('Qi Spells', 'Inner Upheaval', 1);
    const again = () => qi('Qi Spells', 'Qi Rush', 2);
    const advanced = () => qi('Advanced Qi Spells', 'Qi Blast', 6);

    it.each([
        ['Qi Spells preso due volte', 2, () => [first(), again()], 2],
        ['con Advanced Qi Spells', 6, () => [first(), advanced()], 2],
        ['tre incantesimi', 6, () => [first(), again(), advanced()], 3],
        ['il talento sopra il livello non conta', 5, () => [first(), advanced()], 1],
        // senza l'incantesimo scelto il talento tiene il punto che dava già, e non ne aggiunge
        ['Qi Spells senza incantesimo scelto', 1, () => [qi('Qi Spells', undefined, 1)], 1],
        ['una presa con e una senza', 2, () => [first(), qi('Qi Spells', undefined, 2)], 1],
    ] as Array<[string, number, () => CharacterFeat[], number]>)('%s', (_caso, level, feats, expected) => {
        expect(max(hero('Monk', level, feats()))).toBe(expected);
    });

    it('anche come seconda classe, e per un Magus con il Monaco', () => {
        const second = () => [first(), again()].map(f => ({ ...f, slotType: 'secondClass' as const }));
        expect(max(dual('Fighter', 'Monk', 2, second()))).toBe(2);
        // il Magus ha un incantesimo di afflusso (1) e qui due qi
        expect(max(dual('Magus', 'Monk', 2, second(), { classSpecializationId: 'study_laughing_shadow' }))).toBe(3);
    });

    it('un non Monaco con un solo Qi Spells resta a 1', () => {
        expect(max(hero('Fighter', 4, [feat('Monk Dedication', 2), qi('Qi Spells', 'Inner Upheaval', 4)]))).toBe(1);
    });
});
