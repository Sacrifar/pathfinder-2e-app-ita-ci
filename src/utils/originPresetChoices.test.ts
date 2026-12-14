import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getBackgrounds, getFeatById, getHeritages } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyBackgroundSelection } from './characterSelections';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getOriginChoices } from './originGrants';
import { parseFeatChoices } from './featChoiceParsing';
import { foundrySlug } from './foundrySlug';

/* QA E1-3, H: «you gain the Assurance (Thievery) skill feat». La scelta del talento concesso è fissa (GrantItem `preselectChoices` nei
 * dati) ma i talenti concessi da background e retaggio non la leggevano: il piano chiedeva l'abilità, il terreno o la specialità. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const labelsIt = { language: 'it' as const, t: (key: string) => (italian as Record<string, string>)[key] || key, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const labelsEn = { language: 'en' as const, t: (key: string) => (english as Record<string, string>)[key] || key, getName: (entity: { name: string }) => entity.name };
const background = (name: string) => backgrounds.find(b => b.name === name)!;
const ancestryId = (name = 'Human') => ancestries.find(a => a.name === name)!.id;
/** La scelta `{ feat, skill }` del background con quell'abilità, com'è salvata nella scheda */
const pair = (name: string, flag: string, skill: string): Record<string, string> => ({
    [flag]: getOriginChoices('background', background(name).id).find(c => c.flag === flag)!.options.find(o => o.value.includes(`"${skill}"`))!.value,
});
/** Una scheda col background preso come dal selettore (con i suoi talenti fissi), poi le scelte */
const withBackground = (name: string, extra: Partial<Character> = {}): Character => {
    const base = { ...createEmptyCharacter(), level: 1, ancestryId: ancestryId() } as Character;
    return recalculateCharacter({ ...applyBackgroundSelection(base, background(name).id, undefined, undefined)!, ...extra });
};
const withHeritage = (name: string): Character => {
    const heritage = getHeritages().find(h => h.name === name)!;
    const ancestry = ancestries.find(a => foundrySlug(a.name) === heritage.ancestrySlug)!;
    return recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry.id, heritageId: heritage.id } as Character);
};
const entryOf = (character: Character, featId: string) => character.feats.find(f => getFeatById(f.featId)?.id === featId);
/** Le caselle del piano che chiedono una scelta del talento concesso */
const slotsOf = (character: Character, entry: CharacterFeat) => getFeatPlanChoices(character, labelsIt).filter(s => s.parentId === `feat-${character.feats.indexOf(entry)}`);

const expectFixed = (character: Character, featId: string, value: string) => {
    const entry = entryOf(character, featId)!;
    expect(entry, `talento ${featId}`).toBeTruthy();
    const flag = parseFeatChoices(getFeatById(featId)!)[0].flag;
    expect([entry.choices?.[0], entry.choiceMap?.[flag]], `scelta di ${featId}`).toEqual([value, value]);
    expect(slotsOf(character, entry).map(s => s.prompt), `caselle di ${featId}`).toEqual([]);
};

/** Background, scelte, talento concesso, valore fisso della sua description */
const BACKGROUNDS: Array<[string, Partial<Character>, string, string]> = [
    ["Abadar's Avenger", {}, 'assurance', 'religion'],
    ['Alloysmith', {}, 'specialty-crafting', 'blacksmithing'],
    ['Clown', {}, 'virtuosic-performer', 'comedy'],
    ['Dendrologist', {}, 'terrain-expertise', 'forest'],
    ['Eldritch Anatomist', {}, 'assurance', 'medicine'],
    ['Farmhand', {}, 'assurance', 'athletics'],
    ['Firebrand Follower', { backgroundSkillChoice: 'performance' }, 'assurance', 'performance'],
    ['Friend of Greensteeples', { backgroundSkillChoice: 'society' }, 'assurance', 'society'],
    ['Goblinblood Orphan', {}, 'assurance', 'survival'],
    ['Lumber Consortium Laborer', {}, 'assurance', 'athletics'],
    ['Mantis Scion', {}, 'assurance', 'stealth'],
    ['Merabite Prodigy', {}, 'specialty-crafting', 'alchemy'],
    ['Nomad', {}, 'assurance', 'survival'],
    ['Outskirt Dweller', {}, 'terrain-expertise', 'forest'],
    ['Scholar', { backgroundSkillChoice: 'religion' }, 'assurance', 'religion'],
    ['Star Athlete', {}, 'assurance', 'athletics'],
    ['Stargazer', { backgroundSkillChoice: 'nature' }, 'assurance', 'nature'],
    ['Tapestry Refugee', { backgroundSkillChoice: 'stealth' }, 'assurance', 'stealth'],
    ['Toymaker', { backgroundChoices: { toymaker: 'tailoring' } }, 'specialty-crafting', 'tailoring'],
    ['Witchlight Follower', {}, 'terrain-expertise', 'swamp'],
];

describe('talenti concessi da background e retaggio con la scelta già fissata', () => {
    it.each(BACKGROUNDS)('%s: %o → %s su «%s», senza caselle', (name, extra, featId, value) => {
        const character = withBackground(name, extra);
        expectFixed(character, featId, value);
        expectFixed(recalculateCharacter(character), featId, value);
    });

    it('Conservatore: con Furto l’Assicurazione è su Furto; con Artigianato Riparazione Veloce non riceve scelte', () => {
        const thievery = withBackground('Conservator', { backgroundChoices: pair('Conservator', 'conservator', 'thievery') });
        expectFixed(thievery, 'assurance', 'thievery');
        const crafting = recalculateCharacter({ ...thievery, backgroundChoices: pair('Conservator', 'conservator', 'crafting') });
        expect(entryOf(crafting, 'assurance')).toBeUndefined();
        const repair = entryOf(crafting, 'quick-repair')!;
        expect([repair.choices, repair.choiceMap]).toEqual([undefined, undefined]);
    });

    it('Dedicated Delver: con Sopravvivenza il terreno è sotterraneo (nei dati la chiave è sbagliata)', () => {
        expectFixed(withBackground('Dedicated Delver', { backgroundChoices: pair('Dedicated Delver', 'dedicatedDiver', 'survival') }), 'terrain-expertise', 'underground');
        const climber = entryOf(withBackground('Dedicated Delver', { backgroundChoices: pair('Dedicated Delver', 'dedicatedDiver', 'athletics') }), 'combat-climber')!;
        expect([climber.choices, climber.choiceMap]).toEqual([undefined, undefined]);
    });

    it.each([['Deep Orc', 'terrain-expertise', 'underground'], ['Woodstalker Lizardfolk', 'terrain-stalker', 'underbrush']])('retaggio %s: %s su «%s»', (name, featId, value) => {
        expectFixed(withHeritage(name), featId, value);
    });

    it('cambiata l’abilità del background, l’Assicurazione la segue; senza abilità scelta non si chiede nulla e non si salva nulla di grezzo', () => {
        const without = withBackground('Stargazer');
        const entry = entryOf(without, 'assurance')!;
        expect(slotsOf(without, entry)).toEqual([]);
        expect(JSON.stringify([entry.choices ?? null, entry.choiceMap ?? null])).not.toContain('{');
        const arcana = recalculateCharacter({ ...without, backgroundSkillChoice: 'arcana' });
        expectFixed(arcana, 'assurance', 'arcana');
        expectFixed(recalculateCharacter({ ...arcana, backgroundSkillChoice: 'occultism' }), 'assurance', 'occultism');
    });

    it('scheda salvata con un’altra abilità scelta a mano: torna quella della regola', () => {
        const fresh = withBackground('Conservator', { backgroundChoices: pair('Conservator', 'conservator', 'thievery') });
        const saved = JSON.parse(JSON.stringify({ ...fresh, feats: fresh.feats.map(f => (f.featId === 'assurance' ? { ...f, choices: ['arcana'], choiceMap: { assurance: 'arcana' } } : f)) })) as Character;
        expectFixed(prepareStoredCharacter(saved), 'assurance', 'thievery');
    });

    it.each([['Dendrologist', 'terrain-expertise', 'forest'], ['Farmhand', 'assurance', 'athletics']])('%s: vale anche con il talento salvato con l’id Foundry', (name, featId, value) => {
        const fresh = withBackground(name);
        const rawId = getFeatById(featId)!.rawId!;
        const saved = { ...fresh, feats: fresh.feats.map(f => (getFeatById(f.featId)?.id === featId ? { ...f, featId: rawId, choices: undefined, choiceMap: undefined } : f)) } as Character;
        expect(saved.feats.some(f => f.featId === rawId)).toBe(true);
        expectFixed(recalculateCharacter(saved), featId, value);
    });

    it('un’Assicurazione presa in un posto di talento resta da scegliere', () => {
        const farmhand = withBackground('Farmhand');
        const own = recalculateCharacter({ ...farmhand, level: 2, feats: [...farmhand.feats, { featId: 'assurance', level: 2, source: 'class', slotType: 'skill' } as CharacterFeat] });
        const slotted = own.feats.find(f => f.featId === 'assurance' && f.level === 2)!;
        expect(slotted.choices ?? undefined).toBeUndefined();
        expect(slotsOf(own, slotted)).toHaveLength(1);
    });

    it('guardia: ogni background e retaggio con una scelta fissa nei dati è nella tabella', () => {
        const withPreset = [...getBackgrounds(), ...getHeritages()].filter(s => ((s.rules ?? []) as Array<Record<string, unknown>>).some(r => r.key === 'GrantItem' && r.preselectChoices)).map(s => s.name).sort();
        expect(withPreset).toEqual([...BACKGROUNDS.map(b => b[0]), 'Conservator', 'Dedicated Delver', 'Deep Orc', 'Woodstalker Lizardfolk'].sort());
    });
});

/* QA E1-3, I: nei background «You're trained in either the Crafting skill or the Thievery skill» i pulsanti portavano solo il nome del
 * talento concesso. Le opzioni sono { feat, skill } e la loro etichetta nei dati è l'abilità */
describe('opzioni «abilità e talento»: il pulsante dice l’abilità', () => {
    const options = (name: string, labels: typeof labelsIt | typeof labelsEn) => getFeaturePlanChoices(withBackground(name), labels)
        .find(s => s.parentId === 'background' && s.options.some(o => o.value.startsWith('{')))!.options.map(o => o.label);

    it.each([
        ['Conservator', ['Artigianato (Riparazione Veloce)', 'Furto (Assicurazione)'], ['Crafting (Quick Repair)', 'Thievery (Assurance)']],
        ['Beast Seeker', ['Atletica (Lottatore dei Titani)', 'Furto (Colpo Sporco)'], ['Athletics (Titan Wrestler)', 'Thievery (Dirty Trick)']],
    ])('%s', (name, inItalian, inEnglish) => {
        expect(options(name, labelsIt)).toEqual(inItalian);
        expect(options(name, labelsEn)).toEqual(inEnglish);
    });

    it('un’opzione che è solo un talento resta col suo nome', () => {
        const slot = getFeaturePlanChoices(withBackground('Corpse Stitcher'), labelsIt).find(s => s.parentId === 'background' && s.options.length > 0 && s.id !== 'background-lore')!;
        for (const option of slot.options) expect(option.label).not.toMatch(/\(.+\)$/);
    });
});
