import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { defaultChoiceFlag, getFeatChoiceValue, grantedItemType, parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const cls = (name: string) => classes.find(c => c.name === name)!.id;
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: cls('Fighter'), level: 1, ancestryId: ancestry('Human'), ...extra } as Character);
const taken = (name: string, level: number, choices: string[], source: CharacterFeat['source'] = 'general'): CharacterFeat => {
    const f = byName(name);
    return { featId: f.rawId || f.id, level, source, slotType: source as CharacterFeat['slotType'], choices };
};
const armorRank = (ch: Character, category: string) => ch.armorProficiencies?.find(p => p.category === category)?.proficiency ?? 'untrained';

describe('ChoiceSet flag default (Foundry: camelCased item slug)', () => {
    it('defaultChoiceFlag', () => {
        expect(defaultChoiceFlag('Armor Proficiency')).toBe('armorProficiency');
        expect(defaultChoiceFlag("Scout's Speed")).toBe('scoutsSpeed');
    });

    it('Armor Proficiency: flag armorProficiency, options limited to the next tier', () => {
        const [choice] = parseFeatChoices(byName('Armor Proficiency'));
        expect(choice.flag).toBe('armorProficiency');
        expect(getChoiceOptions(choice, build({ classId: cls('Wizard') }))).toEqual(['light']);
        expect(getChoiceOptions(choice, build({ classId: cls('Rogue') }))).toEqual(['medium']);
        expect(getChoiceOptions(choice, build({ classId: cls('Fighter') }))).toEqual(['heavy']);
    });
});

describe('Armor Proficiency effect', () => {
    it('Wizard: light trained at L1, expert from L13; no bogus category', () => {
        const feats = [taken('Armor Proficiency', 1, ['light'])];
        const l1 = build({ classId: cls('Wizard'), feats });
        expect(armorRank(l1, 'light')).toBe('trained');
        expect(l1.armorProficiencies?.some(p => p.category.includes('{'))).toBe(false);
        expect(armorRank(build({ classId: cls('Wizard'), level: 13, feats }), 'light')).toBe('expert');
    });

    it('Rogue (light trained): medium trained at L1, expert at L13', () => {
        const feats = [taken('Armor Proficiency', 1, ['medium'])];
        expect(armorRank(build({ classId: cls('Rogue'), feats }), 'medium')).toBe('trained');
        expect(armorRank(build({ classId: cls('Rogue'), level: 13, feats }), 'medium')).toBe('expert');
        expect(armorRank(build({ classId: cls('Rogue'), feats: [] }), 'medium')).toBe('untrained');
    });
});

describe('skill ChoiceSet predicates', () => {
    it('Natural Skill offers only untrained skills', () => {
        const choices = parseFeatChoices(byName('Natural Skill'));
        expect(choices.map(c => c.requireUntrained)).toEqual([true, true]);
        const ch = build({});
        const trained = ch.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase());
        const options = getChoiceOptions(choices[0], ch);
        expect(options.length).toBeGreaterThan(0);
        expect(options.some(o => trained.includes(o.toLowerCase()))).toBe(false);
    });

    it('Assurance still offers only trained skills', () => {
        const [choice] = parseFeatChoices(byName('Assurance'));
        expect(choice.requireTrained).toBe(true);
        expect(choice.requireUntrained).toBeUndefined();
    });
});

describe('GrantItem kinds', () => {
    it('only the feats compendium gives feats', () => {
        expect(grantedItemType('Compendium.pf2e.feats-srd.Item.Fleet')).toBe('feat');
        expect(grantedItemType('Compendium.pf2e.conditionitems.Item.Quickened')).toBe('item');
        expect(grantedItemType('Compendium.pf2e.actionspf2e.Item.Spiritual Scar')).toBe('item');
        expect(grantedItemType('Compendium.pf2e.spells-srd.Item.Create Undead')).toBe('spell');
        expect(grantedItemType('{item|flags.system.rulesSelections.feat}')).toBe('feat');
        expect(parseGrantedItems(byName('Weapon Supremacy')).filter(g => g.type === 'feat')).toEqual([]);
    });
});

describe('ChoiceSets that used to offer zero options', () => {
    it('Adopted Ancestry offers the other ancestries (slugs)', () => {
        const [choice] = parseFeatChoices(byName('Adopted Ancestry'));
        const options = getChoiceOptions(choice, build({}));
        expect(options).toContain('elf');
        expect(options).toContain('dwarf');
        expect(options).not.toContain('human');
    });

    it('Adopted Ancestry makes the adopted ancestry feats valid and selectable', () => {
        const feats = [taken('Adopted Ancestry', 1, ['elf'])];
        const ch = build({ feats });
        const cultural = parseFeatChoices(byName('Cultural Adaptability')).find(c => c.flag === 'feat')!;
        expect(cultural.type).toBe('feat');
        const options = getChoiceOptions(cultural, ch);
        expect(options).toContain(byName('Elven Lore').id);
        // An elf feat taken in an ancestry slot stays active (not filtered as another ancestry's feat)
        const withElfFeat = build({ feats: [...feats, taken('Elven Lore', 1, [], 'ancestry')] });
        expect(withElfFeat.feats.some(f => f.featId === (byName('Elven Lore').rawId || byName('Elven Lore').id))).toBe(true);
        expect(getFeatChoiceValue(feats[0], byName('Adopted Ancestry'), 'ancestry')).toBe('elf');
    });

    it('Ancestral Paragon offers level-1 feats of the own ancestry', () => {
        const [choice] = parseFeatChoices(byName('Ancestral Paragon'));
        const options = getChoiceOptions(choice, build({ level: 3 }));
        expect(options).toContain(byName('Natural Ambition').id);
        expect(options).not.toContain(byName('Elven Lore').id);
    });

    it('Elf Atavism offers elf heritages', () => {
        const [choice] = parseFeatChoices(byName('Elf Atavism'));
        const options = getChoiceOptions(choice, build({}));
        const elfHeritages = getHeritages().filter(h => h.ancestrySlug === 'elf').map(h => h.id);
        expect(options.length).toBe(elfHeritages.length);
        expect(options.length).toBeGreaterThan(3);
    });

    it('Molten Wit: the feat option follows the skill picked before', () => {
        const [skill, featChoice] = parseFeatChoices(byName('Molten Wit'));
        const options = getChoiceOptions(featChoice, build({}), { [skill.flag]: 'deception' });
        expect(options).toEqual(['Compendium.pf2e.feats-srd.Item.Charming Liar']);
    });

    it('Samsaran Weapon Memory offers base weapons', () => {
        const choices = parseFeatChoices(byName('Samsaran Weapon Memory'));
        expect(getChoiceOptions(choices[0], build({}))).toContain('longsword');
    });
});

describe('Bard Dedication: muse choice', () => {
    it('exposes dedicationMuse with the Bard class muses (bare slug values)', () => {
        const choices = parseFeatChoices(byName('Bard Dedication'));
        const muse = choices.find(c => c.flag === 'dedicationMuse');
        expect(muse).toBeDefined();
        expect(muse!.type).toBe('string');
        const values = muse!.options!.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['enigma', 'maestro', 'polymath', 'warrior', 'zoophonia']));
        expect(values.every(v => !v.startsWith('muse'))).toBe(true);
    });

    it('keeps the picked muse after recalculation', () => {
        const feat = { ...taken('Bard Dedication', 2, ['maestro']), choiceMap: { [`${byName('Bard Dedication').id}_dedicationMuse_0`]: 'maestro' } };
        const ch = build({ level: 2, feats: [feat] });
        const kept = ch.feats.find(f => f.featId === feat.featId)!;
        expect(getFeatChoiceValue(kept, byName('Bard Dedication'), 'dedicationMuse', 0)).toBe('maestro');
    });
});

describe("Advanced Muse's Whispers: Bard feat choice", () => {
    it('exposes one dynamic choice and its GrantItem', () => {
        const feat = byName("Advanced Muse's Whispers");
        expect(parseFeatChoices(feat)).toEqual([expect.objectContaining({
            flag: 'advancedMusesWhispers', type: 'feat',
            filter: { category: 'class', traits: ['bard'], allTraits: ['bard'], maxLevelHalfCharacterLevel: true },
        })]);
        expect(parseGrantedItems(feat)).toEqual([expect.objectContaining({
            type: 'feat', uuid: '{item|flags.system.rulesSelections.advancedMusesWhispers}',
        })]);
    });

    it.each([10, 4, 9])('offers only Bard class feats up to half character level at L%i', level => {
        const [choice] = parseFeatChoices(byName("Advanced Muse's Whispers"));
        const options = getChoiceOptions(choice, build({ level }));
        expect(options.length).toBeGreaterThan(0);
        const feats = options.map(id => getFeats().find(f => f.id === id)!);
        expect(feats.every(f => f.category === 'class' && f.traits.includes('bard') && f.level <= Math.floor(level / 2))).toBe(true);
        expect(options).toContain(byName('Cantrip Expansion').id);
        expect(options.includes(byName('Melodious Spell').id)).toBe(level >= 8);
    });
});

describe('Dedication class-feature tag choices', () => {
    const cases = [
        { name: 'Barbarian Dedication', flag: 'instinct',
            labels: ['Animal Instinct', 'Dragon Instinct', 'Elemental Instinct', 'Fury Instinct', 'Giant Instinct', 'Spirit Instinct', 'Superstition Instinct', 'Decay Instinct', 'Ligneous Instinct'],
            values: ['animal', 'dragon', 'elemental', 'fury', 'giant', 'spirit', 'superstition', 'decay', 'ligneous'] },
        { name: 'Gunslinger Dedication', flag: 'way',
            labels: ['Way of the Drifter', 'Way of the Pistolero', 'Way of the Sniper', 'Way of the Vanguard', 'Way of the Triggerbrand'],
            values: ['drifter', 'pistolero', 'sniper', 'vanguard', 'triggerbrand'] },
        { name: 'Inventor Dedication', flag: 'innovation',
            labels: ['Armor Innovation', 'Construct Innovation', 'Weapon Innovation'] },
        { name: 'Psychic Dedication', flag: 'consciousMind',
            labels: ['The Distant Grasp', 'The Infinite Eye', 'The Oscillating Wave', 'The Silent Whisper', 'The Tangible Dream', 'The Unbound Step'],
            values: ['the-distant-grasp', 'the-infinite-eye', 'the-oscillating-wave', 'the-silent-whisper', 'the-tangible-dream', 'the-unbound-step'] },
        { name: 'Swashbuckler Dedication', flag: 'swashbucklersStyle',
            labels: ['Battledancer', 'Braggart', 'Fencer', 'Gymnast', 'Rascal', 'Wit'],
            values: ['battledancer', 'braggart', 'fencer', 'gymnast', 'rascal', 'wit'] },
        { name: 'Witch Dedication', flag: 'patron',
            labels: ['Baba Yaga', 'Spinner of Threads', 'Starless Shadow', 'The Inscribed One', 'The Resentment',
                'Paradox of Opposites', 'Ripple in the Deep', 'Devourer of Decay', "Faith's Flamekeeper", 'Silence in Snow',
                'The Unseen Broker', 'Whisper of Wings', 'Wilding Steward', 'Cobyslarni', 'Choir Politic', 'Mosquito Witch'],
            values: ['baba-yaga', 'spinner-of-threads', 'starless-shadow', 'the-inscribed-one', 'the-resentment',
                'paradox-of-opposites', 'ripple-in-the-deep', 'devourer-of-decay', 'faiths-flamekeeper', 'silence-in-snow',
                'the-unseen-broker', 'whisper-of-wings', 'wilding-steward', 'cobyslarni', 'choir-politic', 'mosquito-witch'] },
        { name: 'Champion Dedication', flag: 'cause',
            labels: ['Justice', 'Liberation', 'Redemption', 'Desecration', 'Obedience', 'Grandeur', 'Iniquity'] },
        { name: 'Kineticist Dedication', flag: 'elementOne',
            labels: ['Air Gate', 'Earth Gate', 'Fire Gate', 'Metal Gate', 'Water Gate', 'Wood Gate'] },
        { name: 'Thaumaturge Dedication', flag: 'implement',
            labels: ['Amulet', 'Bell', 'Censer', 'Chalice', 'Lantern', 'Mirror', 'Regalia', 'Shield', 'Tome', 'Wand', 'Weapon'],
            values: ['amulet', 'bell', 'censer', 'chalice', 'lantern', 'mirror', 'regalia', 'shield', 'tome', 'wand', 'weapon'] },
    ];

    it.each(cases)('$name offers the class options with compatible stored values', ({ name, flag, labels, values }) => {
        const feat = byName(name);
        const choice = parseFeatChoices(feat).find(c => c.flag === flag)!;
        expect(choice.type).toBe('string');
        expect(choice.options?.map(o => o.label)).toEqual(labels);
        expect(choice.options?.map(o => o.value)).toEqual(values ?? labels.map(label => getClassFeatureByName(label)!.id));
        expect(new Set(choice.options!.map(o => o.value)).size).toBe(labels.length);
        // The chosen class feature must not be granted wholesale as a feat.
        expect(parseGrantedItems(feat).some(g => g.uuid.includes(`rulesSelections.${flag}`))).toBe(false);
    });

    it.each(cases)('$name retains its choice through recalculation and level changes', ({ name, flag }) => {
        const feat = byName(name);
        const parsed = parseFeatChoices(feat);
        const index = parsed.findIndex(c => c.flag === flag);
        const value = parsed[index].options![0].value;
        const choices = parsed.map((_, i) => i === index ? value : '');
        const entry = { ...taken(name, 2, choices), choiceMap: { [`${feat.id}_${flag}_${index}`]: value } };
        const ch = build({ level: 2, feats: [entry] });
        const lowered = recalculateCharacter({ ...ch, level: 1 });
        const restored = recalculateCharacter({ ...lowered, level: 2 });
        for (const state of [ch, lowered, restored]) {
            const kept = state.feats.find(f => f.featId === entry.featId)!;
            expect(getFeatChoiceValue(kept, feat, flag, index)).toBe(value);
            expect(kept.choices?.[index]).toBe(value);
        }
    });

    it('Champion keeps sanctification restrictions on the causes that require them', () => {
        const cause = parseFeatChoices(byName('Champion Dedication')).find(c => c.flag === 'cause')!;
        for (const option of cause.options!) {
            const required = ['Redemption', 'Grandeur'].includes(option.label) ? 'holy'
                : ['Desecration', 'Iniquity'].includes(option.label) ? 'unholy' : undefined;
            expect(option.predicate).toEqual(required ? [`sanctification:${required}`] : undefined);
        }
        const neutralIds = ['Justice', 'Liberation', 'Obedience'].map(name => getClassFeatureByName(name)!.id);
        expect(getChoiceOptions(cause, build({}))).toEqual(neutralIds);
        expect(parseFeatChoices(byName('Champion Dedication')).map(c => c.flag))
            .toEqual(['championDedication', 'attribute', 'cause']);
    });

    it('keeps unrelated choices and static grants', () => {
        const gate = parseFeatChoices(byName('Kineticist Dedication'))[0];
        expect(gate.rollOption).toBe('kinetic-gate:first-element');
        const swashbuckler = parseFeatChoices(byName('Swashbuckler Dedication'));
        expect(swashbuckler.map(c => c.flag)).toEqual(['swashbucklersStyle', 'skill']);
        expect(swashbuckler[1].options?.find(o => o.value === 'athletics')?.predicate).toEqual(['feature:gymnast']);
        expect(parseFeatChoices(byName('Thaumaturge Dedication')).map(c => c.flag)).toEqual(['implement', 'skill']);
        expect(parseGrantedItems(byName('Inventor Dedication'))).toEqual([
            { uuid: 'Compendium.pf2e.feats-srd.Item.Inventor', type: 'feat' },
        ]);
    });
});

describe('Multifarious Muse: choices', () => {
    it('exposes the muse choice (bare slugs) and the 1st-level Bard feat choice with its GrantItem', () => {
        const feat = byName('Multifarious Muse');
        const [muse, grant] = parseFeatChoices(feat);
        expect(muse.flag).toBe('muse');
        expect(muse.options!.map(o => o.value)).toEqual(expect.arrayContaining(['enigma', 'maestro', 'polymath', 'warrior', 'zoophonia']));
        expect(grant.type).toBe('feat');
        expect(parseGrantedItems(feat)).toEqual([expect.objectContaining({ type: 'feat', uuid: '{item|flags.system.rulesSelections.feat}' })]);
    });

    it('does not offer the own muse of the Bard', () => {
        const [muse] = parseFeatChoices(byName('Multifarious Muse'));
        const options = getChoiceOptions(muse, build({ classSpecializationId: 'muse_enigma' }));
        expect(options).not.toContain('enigma');
        expect(options).toContain('maestro');
    });
});
