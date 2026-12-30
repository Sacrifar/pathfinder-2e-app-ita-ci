import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, heritages } from '../data';
import { getOriginChoices } from './originGrants';
import { getBattleFormsByFamily } from '../data/battleForms';
import { recalculateCharacter } from './characterRecalculator';
import { getBattleFormChoices, getBattleFormFamilyOptions, getBattleFormRankOptions, innateFormConditions } from './battleFormTab';
import { computeBattleFormView } from './battleFormView';
import { getSpellBySlug } from './spellSlug';

const feat = (featId: string, extra: Partial<CharacterFeat> = {}) => ({ featId, level: 1, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat);
const character = (feats: CharacterFeat[], over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 18, feats, ...over,
} as Character);

// Form of the Dragon (Player Core 2): «you must transform into your draconic exemplar. However, if you have the Arcane/Divine/Occult/Primal
// Dragonblood lineage feat, you can instead choose any dragon of that tradition»
describe('Form of the Dragon: la linguetta Forma offre solo l\'esemplare', () => {
    const dragonForm = () => getBattleFormsByFamily('Dragon Form')[0];
    const form = feat('form-of-the-dragon', { level: 17 });
    // la scelta salvata è il JSON dell'opzione del retaggio, com'è nel Piano
    const exemplar = (dragon: string): Partial<Character> => {
        const heritage = heritages.find(h => h.name === 'Dragonblood')!;
        const options = getOriginChoices('heritage', heritage.id).find(c => c.flag === 'dragonblood')!.options;
        return { heritageId: heritage.id, heritageChoices: { dragonblood: options.find(o => (JSON.parse(o.value) as { dragon: string }).dragon === dragon)!.value } };
    };
    const dragons = (c: Character) => getBattleFormChoices(c, dragonForm(), 'spell', 8).find(x => x.flag === 'dragonForm')!.options;
    const keys = (c: Character) => dragons(c).map(o => o.key);

    it('con l\'esemplare scelto, solo quello', () => {
        expect(keys(character([form], exemplar('cloud')))).toEqual(['cloud']);
    });

    it.each([
        ['arcane-dragonblood', 'arcane'], ['divine-dragonblood', 'divine'], ['occult-dragonblood', 'occult'], ['primal-dragonblood', 'primal'],
        ['oqWclVuvEOh7R5og', 'arcane'],
    ])('con %s, tutti i draghi di quella tradizione e l\'esemplare', (lineage, tradition) => {
        const options = dragons(character([form, feat(lineage)], exemplar('cloud')));
        expect(options.length).toBeGreaterThan(3);
        expect(options.filter(o => o.data!.tradition !== tradition).map(o => o.key)).toEqual(tradition === 'primal' ? [] : ['cloud']);
        expect(options.length).toBe(dragonForm().choices.find(c => c.flag === 'dragonForm')!.options.filter(o => o.data!.tradition === tradition).length
            + (tradition === 'primal' ? 0 : 1));
    });

    it('un talento di stirpe sopra il livello attuale non allarga', () => {
        expect(keys(character([form, feat('arcane-dragonblood', { level: 19 })], exemplar('cloud')))).toEqual(['cloud']);
    });

    it('senza esemplare scelto, tutti i draghi; con Forma di Drago anche conosciuta, tutti', () => {
        expect(keys(character([form])).length).toBeGreaterThan(10);
        const known = character([form], exemplar('cloud'));
        known.spellcasting = { ...known.spellcasting!, knownSpells: [getSpellBySlug('dragon-form')!.id] };
        expect(keys(known).length).toBeGreaterThan(10);
    });

    it('il rango resta l\'8° del talento', () => {
        expect(getBattleFormRankOptions(character([form], exemplar('cloud')), dragonForm(), 'spell')).toEqual([8]);
    });
});

// Pest Form non ha varianti nei dati («a Tiny animal, such as a cat, insect, lizard, or rat»): l'animale non cambia i numeri, e la
// linguetta ha una forma sola. Cat Sith la lancia di 1° (niente volo), Cursed Bluebird di 4° (vola)
describe('Pest Form di Cat Sith e Cursed Bluebird: una forma sola, coi numeri del rango innato', () => {
    const influence = (creature: string, spell: string) => feat('fey-influence', { level: 5, choices: [JSON.stringify({ creature, spell })] });
    const pest = () => getBattleFormsByFamily('Pest Form');

    it.each([
        ['cat-sith', [influence('cat-sith', 'pest-form')], 1, false, 'formCat'],
        ['cursed-bluebird', [influence('cursed-bluebird', 'ill-omen'), feat('fey-ascension', { level: 17 })], 4, true, 'formBluebird'],
    ] as const)('%s', (_creature, feats, rank, flies, condition) => {
        const c = character([...feats]);
        expect(pest()).toHaveLength(1);
        expect(getBattleFormFamilyOptions(c).families.find(f => f.family === 'Pest Form')!.forms.map(f => f.name)).toEqual(['Pest Form']);
        expect(getBattleFormRankOptions(c, pest()[0], 'spell')).toEqual([rank]);
        expect(getBattleFormChoices(c, pest()[0], 'spell', rank)).toEqual([]);
        const view = computeBattleFormView(c, { formId: pest()[0].id, rank, choices: {}, source: 'spell' })!;
        expect(view.speeds.fly !== undefined).toBe(flies);
        expect(innateFormConditions(c, 'Pest Form')).toContain(`spells.innate.condition.${condition}`);
    });
});
