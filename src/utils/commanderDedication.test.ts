/**
 * Tattiche con la sola Dedizione del Comandante (Battlecry! p. 52): folio di 2 tattiche di mobilità o offensive, 1 preparata; Eccellenza Tattica
 * aggiunge 2 al folio e 1 alle preparate, e presa la seconda volta apre le tattiche esperte. Niente crescita ai livelli 7/15/19.
 * Il Comandante di classe (anche seconda classe) resta com'era.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import {
    getAllowedTacticTiers, getCommanderTactics, getFolioTacticIds, getMaxPreparedTactics, getPreparedTacticIds, getTacticsFolioSize, getTacticsPickerLimits,
    hasTactics, isCommander,
} from './commanderTactics';
import { getCommanderFeats } from './commanderSimpleFeats';
import { togglePreparedTacticOnCharacter } from './sheetCharacterActions';
import { getFeatPlanChoices } from './featPlanChoices';

const entry = (name: string, level: number, slotType: CharacterFeat['slotType'] = 'class'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType };
};
const dedication = () => entry('Commander Dedication', 2);
const excellence = (level: number) => entry('Tactical Excellence', level);

function sheet(level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}, className = 'Fighter'): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, id: 'ded', level, classId: getClassIdByName(className)!, feats, ...extra });
}

const tactics = (tier: string, n: number) => getCommanderTactics().filter(t => t.tier === tier).slice(0, n).map(t => t.id);
const numbers = (c: Character, level?: number) => [getTacticsFolioSize(c, level), getMaxPreparedTactics(c, level)];

describe('chi ha le tattiche', () => {
    it('la Dedizione al suo livello, la classe e la seconda classe; non chi non ha niente', () => {
        expect(hasTactics(sheet(2, [dedication()]))).toBe(true);
        expect(hasTactics(sheet(1, [dedication()]))).toBe(false);
        expect(hasTactics(sheet(2))).toBe(false);
        expect(hasTactics(sheet(1, [], {}, 'Commander'))).toBe(true);
        expect(hasTactics(sheet(1, [], { secondaryClassId: getClassIdByName('Commander')!, variantRules: { dualClass: true } as Character['variantRules'] }))).toBe(true);
    });

    it('la Dedizione non fa del personaggio un Comandante (Parare con lo Scudo e altri privilegi restano della classe)', () => {
        expect(isCommander(sheet(2, [dedication()]))).toBe(false);
    });
});

describe('folio e tattiche preparabili con la sola Dedizione', () => {
    it('2 nel folio e 1 preparata, senza crescere con il livello', () => {
        expect(numbers(sheet(2, [dedication()]))).toEqual([2, 1]);
        expect(numbers(sheet(19, [dedication()]))).toEqual([2, 1]);
    });

    it('Eccellenza Tattica: +2 e +1 ogni volta, dal livello in cui è presa', () => {
        const c = sheet(8, [dedication(), excellence(4), excellence(8)]);
        expect(numbers(c)).toEqual([6, 3]);
        expect(numbers(c, 4)).toEqual([4, 2]);
        expect(numbers(c, 2)).toEqual([2, 1]);
    });

    it('Tactical Expansion (+2 nel folio) ed Efficient Preparation (+1 preparata) presi con l’Addestramento sul Campo contano', () => {
        const c = sheet(12, [dedication(), entry('Tactical Expansion', 4), entry('Efficient Preparation', 12)]);
        expect(numbers(c)).toEqual([4, 2]);
    });

    it('la classe vince sulla Dedizione', () => {
        expect(numbers(sheet(7, [dedication()], {}, 'Commander'))).toEqual([7, 4]);
    });
});

describe('gradi', () => {
    it('solo base; la seconda Eccellenza Tattica apre fino a 2 esperte, mai maestro o leggendarie', () => {
        expect(getAllowedTacticTiers(sheet(19, [dedication(), excellence(4)]))).toEqual(['basic']);
        const two = sheet(19, [dedication(), excellence(4), excellence(8)]);
        expect(getAllowedTacticTiers(two)).toEqual(['basic', 'expert']);
        expect(getTacticsPickerLimits(two, 8)).toEqual({ tiers: ['basic', 'expert'], maxExpert: 2 });
        expect(getTacticsPickerLimits(two, 4)).toEqual({ tiers: ['basic'], maxExpert: 0 });
    });

    it('la classe apre i gradi per livello, senza limite', () => {
        expect(getAllowedTacticTiers(sheet(15, [], {}, 'Commander'))).toEqual(['basic', 'expert', 'master']);
        expect(getTacticsPickerLimits(sheet(7, [], {}, 'Commander'), 7)).toEqual({ tiers: ['basic', 'expert'] });
    });
});

describe('quello che il folio non permette si nasconde, non si cancella', () => {
    const known = () => [...tactics('basic', 2), ...tactics('expert', 3)];
    const built = (feats: CharacterFeat[], level = 8) => sheet(level, feats, { tactics: { known: known(), prepared: known() } });

    it('senza la seconda Eccellenza Tattica le esperte non si vedono; con quella se ne vedono 2, e le preparate stanno nel limite', () => {
        const one = built([dedication(), excellence(4)]);
        expect(getFolioTacticIds(one)).toEqual(tactics('basic', 2));
        expect(getPreparedTacticIds(one)).toEqual(tactics('basic', 2));
        const two = built([dedication(), excellence(4), excellence(8)]);
        expect(getFolioTacticIds(two)).toEqual([...tactics('basic', 2), ...tactics('expert', 2)]);
        expect(getPreparedTacticIds(two)).toHaveLength(3);
        expect(one.tactics).toEqual({ known: known(), prepared: known() });
    });

    it('senza Dedizione attiva non si vede niente; la classe usa le esperte dal 7° e conserva il folio', () => {
        expect(getFolioTacticIds(built([dedication()], 1))).toEqual([]);
        const c = sheet(1, [], { tactics: { known: known(), prepared: [] } }, 'Commander');
        expect(getFolioTacticIds(c)).toEqual(tactics('basic', 2));
        expect(c.tactics).toEqual({ known: known(), prepared: [] });
        const later = { ...c, level: 7 };
        expect(getFolioTacticIds(later)).toEqual(known());
        expect(later.tactics).toEqual({ known: known(), prepared: [] });
    });

    it('preparare: con la sola Dedizione una sola', () => {
        const [a, b] = tactics('basic', 2);
        const c = sheet(2, [dedication()], { tactics: { known: [a, b], prepared: [a] } });
        expect(togglePreparedTacticOnCharacter(c, b)).toBeNull();
        const swapped = togglePreparedTacticOnCharacter(togglePreparedTacticOnCharacter(c, a)!, b)!;
        expect(getPreparedTacticIds(swapped)).toEqual([b]);
    });
});

describe('quello che viene con la Dedizione', () => {
    it('CD di classe del Comandante: Intelligenza, addestrato, poi esperto e maestro', () => {
        const dc = (c: Character) => c.classDCs?.find(d => d.classType === 'commander');
        expect(dc(sheet(2, [dedication()]))).toMatchObject({ ability: 'int', proficiency: 'trained' });
        expect(dc(sheet(12, [dedication(), entry('Officer\'s Expertise', 12)]))).toMatchObject({ ability: 'int', proficiency: 'expert' });
        expect(dc(sheet(18, [dedication(), entry('Officer\'s Expertise', 12), entry('Officer\'s Mastery', 18)]))).toMatchObject({ ability: 'int', proficiency: 'master' });
    });

    it('i talenti del Comandante presi con l’Addestramento sul Campo si elencano', () => {
        expect(getCommanderFeats(sheet(6, [dedication(), entry('Tactical Expansion', 4)]))).toEqual(['Tactical Expansion']);
    });

    it('Tattiche Ingannevoli presa con l’Addestramento sul Campo dà Diversivo Durevole, come al Comandante', () => {
        const lengthy = getFeats().find(f => f.name === 'Lengthy Diversion')!;
        const has = (c: Character) => c.feats.some(f => f.featId === lengthy.id || f.featId === lengthy.rawId);
        expect(has(sheet(4, [dedication(), entry('Deceptive Tactics', 4)]))).toBe(true);
    });
});

describe('Sapienza (Guerra) con l’Ufficiale (B755)', () => {
    const lore = (c: Character, name = 'Warfare Lore') => c.skills.find(s => s.name === name)?.proficiency;
    const expertise = () => entry('Officer\'s Expertise', 12);
    const mastery = () => entry('Officer\'s Mastery', 18);
    const additionalWarfare = (): CharacterFeat => ({ ...entry('Additional Lore', 2, 'skill'), choices: ['Warfare'] });
    const labels = { t: (k: string) => k, language: 'en' as const, getName: (x: { name: string }) => x.name };
    const loreSlot = (c: Character, feat: CharacterFeat) => getFeatPlanChoices(c, labels)
        .find(s => s.parentId === `feat-${c.feats.findIndex(f => f.featId === feat.featId)}`);

    it('Competenza dell’Ufficiale: esperto, dal suo livello', () => {
        expect(lore(sheet(12, [dedication(), expertise()]))).toBe('expert');
        expect(lore(sheet(11, [dedication(), expertise()]))).toBe('trained');
    });

    it('Maestria dell’Ufficiale: maestro, dal suo livello, con o senza Competenza', () => {
        expect(lore(sheet(18, [dedication(), expertise(), mastery()]))).toBe('master');
        expect(lore(sheet(17, [dedication(), expertise(), mastery()]))).toBe('expert');
        expect(lore(sheet(18, [dedication(), mastery()]))).toBe('master');
    });

    it('già esperto da un altro talento: chiede un’altra Sapienza e la applica', () => {
        const feats = [dedication(), additionalWarfare(), expertise()];
        expect(loreSlot(sheet(12, feats), expertise())).toBeDefined();
        const picked = sheet(12, [dedication(), additionalWarfare(), { ...expertise(), choices: ['Sailing Lore'] }]);
        expect(lore(picked, 'Sailing Lore')).toBe('trained');
        expect(lore(picked)).toBe('master'); // Sapienza Aggiuntiva: maestro dal 7°
    });

    it('già maestro: l’altra Sapienza sale di un grado, fino a maestro', () => {
        const sailing = { ...expertise(), choices: ['Sailing Lore'] };
        const up = { ...mastery(), choices: ['Sailing Lore'] };
        const c = sheet(18, [dedication(), additionalWarfare(), sailing, up]);
        expect(lore(c, 'Sailing Lore')).toBe('expert');
        expect(loreSlot(c, mastery())).toBeDefined();
    });

    it('l’ordine in cui sono salvati i talenti non cambia il risultato', () => {
        const c = sheet(18, [dedication(), mastery(), expertise()]);
        expect(lore(c)).toBe('master');
        expect(c.skills.filter(s => s.name.endsWith('Lore') && s.proficiency !== 'untrained').map(s => s.name)).toEqual(['Warfare Lore']);
    });

    it('un aumento di abilità speso prima su Guerra: la scelta mostrata nel piano vale anche nella scheda', () => {
        const c = sheet(12, [dedication(), { ...expertise(), choices: ['Sailing Lore'] }], { skillIncreases: { 3: 'Warfare Lore' } });
        expect(lore(c)).toBe('expert');
        expect(loreSlot(c, expertise())).toBeDefined();
        expect(lore(c, 'Sailing Lore')).toBe('trained');
    });

    it('aumento speso al 7°: chi è già esperto per quello non sale di un altro grado con la Competenza', () => {
        const spent = { skillIncreases: { 7: 'Warfare Lore' } };
        const c = sheet(12, [dedication(), { ...expertise(), choices: ['Sailing Lore'] }], spent);
        expect(lore(c)).toBe('expert');
        expect(lore(c, 'Sailing Lore')).toBe('trained');
        const top = sheet(18, [dedication(), { ...expertise(), choices: ['Sailing Lore'] }, mastery()], spent);
        expect(lore(top)).toBe('master');
        expect(loreSlot(top, mastery())).toBeUndefined();
    });

    it('la classe cresce da sé ai livelli 3, 7 e 15, anche come seconda classe', () => {
        const at = (level: number) => lore(sheet(level, [], {}, 'Commander'));
        expect([1, 3, 7, 15].map(at)).toEqual(['trained', 'expert', 'master', 'legendary']);
        const dual = sheet(15, [], { variantRules: { dualClass: true }, secondaryClassId: getClassIdByName('Commander')! } as Partial<Character>);
        expect(lore(dual)).toBe('legendary');
    });
});
