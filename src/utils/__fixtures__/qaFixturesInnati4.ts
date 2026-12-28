/**
 * Fixture QA del lotto «innati, quarto giro» (docs/report/fix-innati-4.md).
 */
import { expect } from 'vitest';
import type { Character, Pet } from '../../types/character';
import { qaSpellId, type QaSpec } from './qaFixtureBuilder';
import { getSpellById } from '../../data/pf2e-loader';
import { heritages } from '../../data';
import { getOriginChoices } from '../originGrants';
import { calculateCompanionStats, isAnimalCompanionPet } from '../petStats';
import { consumeSoul } from '../soulVesselMount';
import { getSuggestedEffects } from '../effectSuggestions';
import { getBattleFormChoices } from '../battleFormTab';
import { getBattleFormsByFamily } from '../../data/battleForms';

/** Righe innate come «incantesimo | usi | condizione», in ordine alfabetico */
const rows = (c: Character) => (c.spellcasting?.innateSpells ?? [])
    .map(r => `${getSpellById(r.spellId)?.name} | ${r.uses}/${r.maxUses} | ${r.conditionKey?.replace('spells.innate.condition.', '') ?? ''}`)
    .sort();

const exemplar = (dragon: string): Partial<Character> => {
    const heritage = heritages.find(h => h.name === 'Dragonblood')!;
    const options = getOriginChoices('heritage', heritage.id).find(c => c.flag === 'dragonblood')!.options;
    // retaggio versatile: non sta tra quelli dell'ascendenza, quindi si scrive qui con la sua scelta
    return { heritageId: heritage.id, heritageChoices: { dragonblood: options.find(o => (JSON.parse(o.value) as { dragon: string }).dragon === dragon)!.value } };
};

const APOCALYPSE_MOUNT: Pet = {
    id: 'qa-mount', name: 'Morte', type: 'animal-companion',
    data: { companionType: 'horse', level: 18, stage: 'young', hitPoints: { current: 10, max: 200 } },
} as unknown as Pet;

export const QA_SPECS_INNATI4: QaSpec[] = [
    {
        file: 'I4a-guerriero-trance-L10', no: 927, name: 'Trance QA L10', cls: 'Fighter', level: 10,
        note: 'Sleepwalker Dedication + Dream Magic (Sonno) + Rivethun Invoker Dedication, pugnale e arco lungo: trance dalla libreria effetti',
        feats: [
            { feat: 'Rivethun Invoker Dedication', level: 2 },
            { feat: 'Sleepwalker Dedication', level: 4 },
            { feat: 'Dream Magic', level: 8, choiceMap: { spell: qaSpellId('Sleep') } },
        ],
        effective: ['Rivethun Invoker Dedication', 'Sleepwalker Dedication', 'Dream Magic'],
        items: [{ name: 'Dagger', kind: 'weapon', hands: 1 }, { name: 'Longbow', kind: 'weapon', hands: 1 }],
        check: c => {
            expect(rows(c)).toContain('Sleep | 1/1 | daydreamTrance');
            expect(getSuggestedEffects(c).map(s => s.def.name)).toEqual(expect.arrayContaining(['Daydream Trance', 'Enter Spirit Trance']));
        },
    },
    {
        file: 'I4b-guerriero-cavaliere-apocalisse-L18', no: 928, name: 'Cavaliere Apocalisse QA L18', cls: 'Fighter', level: 18,
        note: 'Apocalypse Rider Dedication + Soul Vessel Mount, cavallo con 10 PF: «Consuma l’anima» sulla carta del compagno',
        feats: [{ feat: 'Apocalypse Rider Dedication', level: 12 }, { feat: 'Soul Vessel Mount', level: 18 }],
        effective: ['Apocalypse Rider Dedication', 'Soul Vessel Mount'],
        patch: { pets: [APOCALYPSE_MOUNT] },
        check: c => {
            const stats = (sheet: Character) => {
                const pet = sheet.pets![0];
                if (!isAnimalCompanionPet(pet)) throw new Error('no companion');
                return calculateCompanionStats(pet, sheet)!;
            };
            const before = stats(c);
            const after = stats(consumeSoul(c, c.pets![0]));
            expect([after.hitPoints.current - before.hitPoints.current, after.speed.land - before.speed.land, after.attacks[0].attackBonus - before.attacks[0].attackBonus])
                .toEqual([36, 20, 8]);
        },
    },
    {
        file: 'I4c-kitsune-hellmouth-L14', no: 929, name: 'Kitsune Hellmouth QA L14', cls: 'Fighter', level: 14, ancestry: 'Kitsune',
        note: 'Kitsune Spell Familiarity (Figmento) e Commandeer Hellmouth (due righe con un uso solo)',
        feats: [
            { feat: 'Kitsune Spell Familiarity', slot: 'ancestry', level: 1, choiceMap: { spell: qaSpellId('Figment') } },
            { feat: 'Commandeer Hellmouth', customSlot: true, level: 14 },
        ],
        effective: ['Kitsune Spell Familiarity', 'Commandeer Hellmouth'],
        check: c => {
            expect(rows(c).map(r => r.split(' |')[0])).toEqual(['Figment', 'Interplanar Teleport', 'Teleport']);
        },
    },
    {
        file: 'I4d-sprite-kirakor-L5', no: 930, name: 'Sprite Kirakor QA L5', cls: 'Fighter', level: 5, ancestry: 'Sprite', heritage: 'Kirakor Sprite',
        note: 'Kirakor Sprite + Fey Cantrips: una riga sola di Figmento, senza il limite dei soli suoni',
        feats: [{ feat: 'Fey Cantrips', slot: 'ancestry', level: 1 }],
        effective: ['Fey Cantrips'],
        check: c => {
            const figment = (c.spellcasting?.innateSpells ?? []).filter(r => getSpellById(r.spellId)?.name === 'Figment');
            expect(figment.length).toBeGreaterThan(0);
            expect(figment.some(r => !r.conditionKey)).toBe(true);
        },
    },
    {
        file: 'I4e-sangue-di-drago-forma-L18', no: 931, name: 'Forma Drago Esemplare QA L18', cls: 'Fighter', level: 18, ancestry: 'Human',
        note: 'Form of the Dragon con esemplare drago delle nuvole: la linguetta Forma offre solo quello',
        feats: [{ feat: 'Form of the Dragon', slot: 'ancestry', level: 17 }],
        effective: ['Form of the Dragon'],
        patch: exemplar('cloud'),
        check: c => {
            const form = getBattleFormsByFamily('Dragon Form')[0];
            expect(getBattleFormChoices(c, form, 'spell', 8).find(x => x.flag === 'dragonForm')!.options.map(o => o.key)).toEqual(['cloud']);
        },
    },
];
