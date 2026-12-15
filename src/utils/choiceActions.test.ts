/** L2 del banco: le scelte di CharacterChoiceModal come funzioni (caselle, valori offerti, applicazione) */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    applyCharacterChoice, canConfirmChoice, getChoiceSlots, getVisibleChoiceFlags, narrowChoiceOptions, originChoicesOf,
} from './choiceActions';
import { computeAbpSkillPotency } from './characterChoices';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import { calculateSkills } from './sheetStats';
import { getOriginChoices, visibleOriginChoices } from './originGrants';
import { getClassIdByName } from '../data/classMetadata';
import { backgrounds } from '../data';
import type { Character } from '../types';

const MONK_ID = getClassIdByName('Monk')!;
const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const sheet = () => fixture('DC2-guerriero-mago-L5');

function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

describe('scelte in finestra', () => {
    it('lingue: ogni casella esclude quelle delle altre', () => {
        const character = fixture('Q19b-investigatore-L9');
        const slots = getChoiceSlots(character, 'languages');
        const values = slots.map(s => s.value);
        expect(values.length).toBeGreaterThan(1);
        expect(narrowChoiceOptions(character, 'languages', undefined, values, 0, slots[0].options)).not.toContain(values[1]);
        expect(narrowChoiceOptions(character, 'languages', undefined, values, 0, slots[0].options)).toContain(values[0]);
    });

    it('potenziamento di abilità (ABP): la casella del 9° offre le abilità scelte prima', () => {
        const character = { ...sheet(), abpSkillChoices: { 3: ['acrobatics'], 6: ['athletics'] } };
        const [slot] = getChoiceSlots(character, 'abpSkill', 9);
        expect(narrowChoiceOptions(character, 'abpSkill', 9, [''], 0, slot.options)).toEqual(['acrobatics', 'athletics']);
        const result = applyCharacterChoice(frozen(character), 'abpSkill', 9, ['athletics']);
        expect(result.abpSkillChoices?.[9]).toEqual(['athletics']);
    });

    it('cammino del monaco: al 15° solo le due salvezze già scelte', () => {
        const character = { ...sheet(), monkPathToPerfection: ['reflex', 'will'] } as Character;
        expect(getChoiceSlots(character, 'monkPath', 15)[0].options).toEqual(['reflex', 'will']);
        expect(applyCharacterChoice(frozen(character), 'monkPath', 15, ['reflex']).monkPathToPerfection).toEqual(['reflex', 'will', 'reflex']);
    });

    it('cammino del monaco: le salvezze salite a maestro e a leggendario seguono la scelta', () => {
        const monk = { ...fixture('A-guerriero-unicorn-rider-L2'), classId: MONK_ID, level: 15, monkPathToPerfection: undefined } as Character;
        // di base (Volontà, Tempra, Volontà): Volontà leggendaria, Tempra maestra, Riflessi esperti
        expect(applyCharacterChoice(frozen(monk), 'monkPath', 7, ['will']).saves).toEqual({ fortitude: 'master', reflex: 'expert', will: 'legendary' });
        // il primo cammino passa ai Riflessi: Tempra resta la seconda, il terzo segue il primo
        const result = applyCharacterChoice(frozen(monk), 'monkPath', 7, ['reflex']);
        expect(result.monkPathToPerfection).toEqual(['reflex', 'fortitude', 'reflex']);
        expect(result.saves).toEqual({ fortitude: 'master', reflex: 'legendary', will: 'expert' });
    });

    it('potenziamento di abilità (ABP): il bonus che ne risulta per ogni abilità, letto dalle abilità della scheda con la variante accesa', () => {
        const picks = { 3: ['acrobatics'], 6: ['athletics'], 9: ['acrobatics'], 13: ['arcana'], 15: ['nature'], 17: ['acrobatics', 'society'] };
        const withLevel = (level: number) => ({ ...sheet(), level, variantRules: { ...sheet().variantRules, automaticBonusProgression: true }, abpSkillChoices: picks }) as Character;
        const result = applyCharacterChoice(frozen(withLevel(20)), 'abpSkill', 9, ['athletics']);
        expect(result.abpSkillChoices?.[9]).toEqual(['athletics']);
        // al 9° Atletica sale a +2 al posto di Acrobazia; al 13° e al 15° l'unico +1 sale a +2, al 17° Acrobazia arriva a +3
        expect(computeAbpSkillPotency(9, result.abpSkillChoices)).toEqual({ acrobatics: 1, athletics: 2 });
        expect(computeAbpSkillPotency(17, result.abpSkillChoices)).toEqual({ acrobatics: 3, athletics: 2, arcana: 2, nature: 1, society: 1 });
        // e quel che la scheda ne fa: il bonus di oggetto delle abilità, come lo calcola il foglio (variante accesa, 20° e 9° livello)
        const itemBonuses = (character: Character) => Object.fromEntries(
            calculateSkills(character, calculateConditionPenalties([]), getArmorPenalties(0, null)).filter(s => (s.breakdown?.item ?? 0) > 0).map(s => [s.id, s.breakdown!.item]));
        expect(itemBonuses(result)).toEqual({ acrobatics: 3, athletics: 2, arcana: 2, nature: 1, society: 1 });
        const at9 = applyCharacterChoice(frozen(withLevel(9)), 'abpSkill', 9, ['athletics']);
        expect(itemBonuses(at9)).toEqual({ acrobatics: 1, athletics: 2 });
        // al 17° la scelta (Arcano) non è la prima abilità idonea a salire a +3 (Acrobazia lo è): sale quella scelta
        const at17 = applyCharacterChoice(frozen(withLevel(20)), 'abpSkill', 17, ['arcana', 'thievery']);
        expect(itemBonuses(at17)).toEqual({ acrobatics: 2, athletics: 2, arcana: 3, nature: 1, thievery: 1 });
        // senza la variante il bonus non c'è
        expect(itemBonuses({ ...result, variantRules: { ...result.variantRules, automaticBonusProgression: false } })).toEqual({});
    });

    it('psichico: la mente porta con sé l\'aumento di classe, nei due sensi', () => {
        const sheetP = fixture('Q21d-psichico-L14');
        expect(sheetP.abilityBoosts.class).toBe('int');
        const toCharisma = applyCharacterChoice(frozen(sheetP), 'psychicSubconscious', undefined, ['wandering-reverie']);
        expect(toCharisma.psychicSubconsciousMind).toBe('wandering-reverie');
        expect(toCharisma.abilityBoosts.class).toBe('cha');
        const back = applyCharacterChoice(frozen(toCharisma), 'psychicSubconscious', undefined, ['gathered-lore']);
        expect(back.psychicSubconsciousMind).toBe('gathered-lore');
        expect(back.abilityBoosts.class).toBe('int');
    });

    it('scelte del retaggio: si salvano solo quelle mostrate, niente chiave se vuote', () => {
        const character = frozen(fixture('I4e-sangue-di-drago-forma-L18'));
        const slots = getChoiceSlots(character, 'heritageChoices');
        const keys = slots.map(s => s.key);
        const values = slots.map(s => s.options[0]);
        const visible = getVisibleChoiceFlags(character, 'heritageChoices', keys, values)!;
        const result = applyCharacterChoice(character, 'heritageChoices', undefined, values);
        expect(Object.keys(result.heritageChoices ?? {}).sort()).toEqual(keys.filter(k => visible.has(k)).sort());
        expect(applyCharacterChoice(character, 'heritageChoices', undefined, slots.map(() => '')).heritageChoices).toBeUndefined();
        expect(getVisibleChoiceFlags(character, 'languages', [], [])).toBeUndefined();
    });

    it('Magical Experiment: le caselle che dipendono dal beneficio compaiono e spariscono, e si salvano solo quelle mostrate', () => {
        const experiment = backgrounds.find(b => b.name === 'Magical Experiment')!;
        const character = frozen({ ...sheet(), backgroundId: experiment.id, backgroundChoices: undefined } as Character);
        const slots = getChoiceSlots(character, 'backgroundChoices');
        const keys = slots.map(s => s.key);
        expect(keys).toEqual(['magicalExperiment', 'energy1', 'magicalExperimentSense', 'energy2']);
        const flags = (benefit: string) => [...getVisibleChoiceFlags(character, 'backgroundChoices', keys, [benefit, '', '', ''])!].sort();
        expect(flags('')).toEqual(['magicalExperiment']);
        expect(flags('enhanced-senses')).toEqual(['magicalExperiment', 'magicalExperimentSense']);
        expect(flags('resistant-skin')).toEqual(['energy1', 'energy2', 'magicalExperiment']);
        // con il beneficio dei sensi, una resistenza rimasta nelle caselle nascoste non si salva
        const result = applyCharacterChoice(character, 'backgroundChoices', undefined, ['enhanced-senses', 'fire', 'scent', 'cold']);
        expect(result.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'scent' });
        const skin = applyCharacterChoice(character, 'backgroundChoices', undefined, ['resistant-skin', 'fire', 'scent', 'cold']);
        expect(skin.backgroundChoices).toEqual({ magicalExperiment: 'resistant-skin', energy1: 'fire', energy2: 'cold' });
    });

    it('le caselle restituite sono copie: modificarle non cambia le chiamate successive', () => {
        const character = fixture('Q19b-investigatore-L9');
        const kinds = ['fighterWeaponGroup', 'fighterWeaponLegend', 'fighterWarriorOfLegend', 'monkPath', 'psychicSubconscious', 'languages', 'backgroundSkill'] as const;
        const bg = backgrounds.find(b => ((b as { skillChoices?: string[] }).skillChoices?.length ?? 0) > 1)!;
        const withSkill = { ...character, backgroundId: bg.id };
        const skillChoices = [...(bg as { skillChoices: string[] }).skillChoices];
        // i dati sono condivisi (isolate: false): se un riferimento tornasse, le liste si rimettono a posto anche quando la prova è rossa
        const restore = (list: string[], original: string[]) => { list.length = 0; list.push(...original); };
        for (const kind of kinds) {
            const before = structuredClone(getChoiceSlots(withSkill, kind, 7));
            const spoiled = getChoiceSlots(withSkill, kind, 7);
            try {
                for (const slot of spoiled) { slot.options.pop(); slot.options.push('x'); slot.options.reverse(); }
                expect(getChoiceSlots(withSkill, kind, 7)).toEqual(before);
            } finally {
                spoiled.forEach((slot, i) => restore(slot.options, before[i].options));
            }
        }
        expect((bg as { skillChoices: string[] }).skillChoices).toEqual(skillChoices);
        const origin = fixture('I4e-sangue-di-drago-forma-L18');
        const originBefore = structuredClone(getChoiceSlots(origin, 'heritageChoices'));
        const spoiledOrigin = getChoiceSlots(origin, 'heritageChoices');
        try {
            for (const slot of spoiledOrigin) slot.options.length = 0;
            expect(getChoiceSlots(origin, 'heritageChoices')).toEqual(originBefore);
        } finally {
            spoiledOrigin.forEach((slot, i) => restore(slot.options, originBefore[i].options));
        }
    });

    it('le opzioni ristrette sono copie: modificarle non cambia quelle della casella né le chiamate successive', () => {
        const character = { ...sheet(), abpSkillChoices: { 3: ['acrobatics'], 6: ['athletics'] } };
        for (const kind of ['fighterWeaponGroup', 'languages', 'abpSkill'] as const) {
            const level = kind === 'abpSkill' ? 9 : undefined;
            const slot = getChoiceSlots(kind === 'languages' ? fixture('Q19b-investigatore-L9') : character, kind, level)[0];
            const given = kind === 'abpSkill' ? ['acrobatics', 'athletics'] : [...slot.options];
            const options = [...given];
            const source = kind === 'languages' ? fixture('Q19b-investigatore-L9') : character;
            const narrowed = narrowChoiceOptions(source, kind, level, [''], 0, options);
            const again = [...narrowChoiceOptions(source, kind, level, [''], 0, options)];
            expect(narrowed).not.toBe(options);
            narrowed.push('x'); narrowed.reverse();
            expect(options).toEqual(given);
            expect(narrowChoiceOptions(source, kind, level, [''], 0, options)).toEqual(again);
        }
    });

    it('le scelte di retaggio e background lette sono copie: cambiarle non cambia la scheda', () => {
        const heritage = frozen({ ...fixture('I4e-sangue-di-drago-forma-L18'), heritageChoices: { dragon: 'cinder' } } as Character);
        const read = originChoicesOf('heritageChoices', heritage);
        expect(read.stored).toEqual({ dragon: 'cinder' });
        expect(read.stored).not.toBe(heritage.heritageChoices);
        read.stored.dragon = 'x';
        expect(heritage.heritageChoices).toEqual({ dragon: 'cinder' });
        const experiment = backgrounds.find(b => b.name === 'Magical Experiment')!;
        const background = { ...sheet(), backgroundId: experiment.id, backgroundChoices: { magicalExperiment: 'enhanced-senses' } } as Character;
        const stored = originChoicesOf('backgroundChoices', background).stored;
        stored.magicalExperiment = 'resistant-skin';
        expect(background.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses' });
        // anche le scelte (opzioni, predicato) sono copie: il predicato di energy1 viene dalle regole condivise del loader
        const energy = (c: Character) => originChoicesOf('backgroundChoices', c).choices.find(x => x.flag === 'energy1')!;
        const before = structuredClone(energy(background).predicate);
        expect(Array.isArray(before) && before.length > 0).toBe(true);
        try {
            const first = energy(background);
            (first.predicate as unknown[]).length = 0;
            first.options.length = 0;
            first.options.push({ value: 'x', label: 'x' });
            const again = energy(background);
            expect(again.predicate).toEqual(before);
            expect(again.options.map(o => o.value)).not.toContain('x');
            expect(again.options.length).toBeGreaterThan(1);
            // e il caricamento dei dati non ne ha risentito: la scelta resta nascosta senza Pelle Resistente
            const visible = (picks: Record<string, string>) => visibleOriginChoices(originChoicesOf('backgroundChoices', background).choices, picks).map(x => x.flag);
            expect(visible({ magicalExperiment: 'enhanced-senses' })).not.toContain('energy1');
            expect(visible({ magicalExperiment: 'resistant-skin' })).toContain('energy1');
        } finally {
            // `isolate: false`: se la copia mancasse, i dati condivisi si ripristinano per i file che seguono
            const loaderCopy = getOriginChoices('background', experiment.id).find(x => x.flag === 'energy1');
            if (loaderCopy && Array.isArray(loaderCopy.predicate) && loaderCopy.predicate.length === 0) (loaderCopy.predicate as unknown[]).push(...(before as unknown[]));
        }
    });

    it('quando si può confermare', () => {
        expect(canConfirmChoice('abpSkill', ['a', ''])).toBe(false);
        expect(canConfirmChoice('abpSkill', ['a', ''], 0)).toBe(true);
        expect(canConfirmChoice('abpSkill', ['a', ''], 1)).toBe(false);
        expect(canConfirmChoice('languages', [''])).toBe(true);
        expect(canConfirmChoice('heritageChoices', [''])).toBe(true);
    });
});
