import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getFeatById, getFeats, getWeapons } from '../data/pf2e-loader';
import { HELLKNIGHT_ORDER_WEAPONS } from '../data/hellknightOrders';
import { recalculateCharacter } from './characterRecalculator';
import { foundryChoiceLabel } from './featChoiceLabels';
import { parseFeatChoices } from './featChoiceParsing';
import { checkPrerequisites } from './prereqValidator';
import { WITCH_PATRONS } from './witchPatron';

/**
 * Prerequisiti che risultavano mancanti anche per chi li ha (Allievo della Perfezione, «powerful fist or expert in
 * unarmed attacks»): alternative fra privilegio e grado, frasi di competenza lette come nomi di abilità, privilegi di
 * classe con il suffisso in comune.
 */
const check = (prereq: string, c: Character) => checkPrerequisites({ id: 'x', name: 'X', level: 1, prerequisites: [prereq] } as never, c);
const met = (prereq: string, c: Character) => check(prereq, c).met;

const of = (className: string, level = 2, more: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(className)!, ...more });

const withOption = (className: string, option: string): Character => {
    const classId = getClassIdByName(className)!;
    const found = getSpecializationsForClass(classId).flatMap(t => t.options).find(o => o.name.toLowerCase().includes(option.toLowerCase()));
    if (!found) throw new Error(`opzione ${option} assente per ${className}`);
    return of(className, 20, { classSpecializationId: found.id });
};

const bare = (more: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level: 20, weaponProficiencies: [], armorProficiencies: [], ...more,
});
const skills = (ranks: Record<string, string>) =>
    bare({ skills: Object.entries(ranks).map(([name, proficiency]) => ({ name, proficiency, ability: 'int' })) as Character['skills'] });
const saves = (fortitude: string, reflex: string, will: string) => bare({ saves: { fortitude, reflex, will } as Character['saves'] });
const withFeat = (c: Character, featId: string, choices?: string[]): Character =>
    ({ ...c, feats: [...c.feats, { featId, level: 1, source: 'class', slotType: 'class', choices }] as Character['feats'] });

describe('Dedizione dell\'Allievo della Perfezione: «powerful fist or expert in unarmed attacks»', () => {
    const dedication = () => getFeats().find(f => f.name === 'Student of Perfection Dedication')!;
    const canTake = (c: Character) => checkPrerequisites(dedication() as never, c).met;

    it('il Monaco (Pugno Possente) la può scegliere', () => expect(canTake(of('Monk'))).toBe(true));
    it('chi è esperto negli attacchi senz\'armi la può scegliere', () => expect(canTake(of('Fighter'))).toBe(true));
    it('la Dedizione del Monaco dà Pugno Possente (Player Core 2)', () => expect(canTake(withFeat(of('Wizard'), 'monk-dedication'))).toBe(true));
    it('chi è solo addestrato e non ha il privilegio no', () => expect(canTake(of('Wizard'))).toBe(false));
});

describe('competenze scritte a frase', () => {
    const martial = bare({ weaponProficiencies: [{ category: 'martial', proficiency: 'trained' }, { category: 'simple', proficiency: 'trained' }] as Character['weaponProficiencies'] });
    const armor = (category: string, proficiency: string) => bare({ armorProficiencies: [{ category, proficiency }] as Character['armorProficiencies'] });

    it.each([
        ['trained in all martial weapons', martial],
        ['trained in martial firearms', martial],
        ['trained in at least one type of one-handed firearm', martial],
        ['trained with at least one of the following weapons: staff, bo staff, halfling sling staff, or any weapon in the spear or polearm group (referred to in this archetype as "your staff")', martial],
        ['trained in light, medium, or heavy armor', armor('heavy', 'trained')],
        ['trained in light or medium armor', armor('light', 'trained')],
        ['expert in medium or heavy armor', armor('medium', 'expert')],
        ['expert in will', saves('trained', 'trained', 'expert')],
        ['master in fortitude or reflex saves', saves('trained', 'master', 'trained')],
        ['expert in at least one saving throw', saves('expert', 'trained', 'trained')],
        ['master in a recall knowledge skill', skills({ Religion: 'master' })],
        ['master in a skill used to recall knowledge', skills({ 'Underworld Lore': 'master' })],
        ['expert in a skill used to recall knowledge', skills({ Society: 'expert' })],
        ['legendary in a recall knowledge skill', skills({ Arcana: 'legendary' })],
        ['master in a decipher writing skill', skills({ Occultism: 'master' })],
        ['master in either arcana or nature and expert in the other', skills({ Arcana: 'expert', Nature: 'master' })],
        ['legendary in either arcana or nature and master in the other', skills({ Arcana: 'legendary', Nature: 'master' })],
    ])('«%s»: soddisfatto', (prereq, c) => expect(met(prereq, c)).toBe(true));

    it.each([
        ['trained in all martial weapons', bare()],
        ['trained in martial firearms', bare()],
        ['trained in at least one type of one-handed firearm', bare()],
        ['trained with at least one of the following weapons: staff, bo staff, halfling sling staff, or any weapon in the spear or polearm group (referred to in this archetype as "your staff")', bare()],
        ['trained in light, medium, or heavy armor', armor('unarmored', 'trained')],
        ['expert in medium or heavy armor', armor('heavy', 'trained')],
        ['expert in will', saves('expert', 'expert', 'trained')],
        ['master in fortitude or reflex saves', saves('expert', 'expert', 'master')],
        ['expert in at least one saving throw', saves('trained', 'trained', 'trained')],
        ['master in a recall knowledge skill', skills({ Athletics: 'master', Religion: 'expert' })],
        ['master in a decipher writing skill', skills({ Nature: 'master' })],
        ['master in either arcana or nature and expert in the other', skills({ Arcana: 'master', Nature: 'trained' })],
        ['legendary in either arcana or nature and master in the other', skills({ Arcana: 'master', Nature: 'master' })],
    ])('«%s»: non soddisfatto', (prereq, c) => expect(met(prereq, c)).toBe(false));
});

describe('caratteristica o incantesimi', () => {
    const charismatic = () => ({ ...of('Fighter'), abilityScores: { ...of('Fighter').abilityScores, cha: 14 } });
    it('«charisma +2 or ability to cast spells from spell slots»', () => {
        const prereq = 'charisma +2 or ability to cast spells from spell slots';
        expect(met(prereq, of('Wizard'))).toBe(true);
        expect(met(prereq, charismatic())).toBe(true);
        expect(met(prereq, of('Fighter'))).toBe(false);
    });
    it('«wis +2 or ability to cast divine spells»', () => {
        const prereq = 'wis +2 or ability to cast divine spells';
        expect(met(prereq, bare({ spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [] } as unknown as Character['spellcasting'] }))).toBe(true);
        expect(met(prereq, of('Fighter'))).toBe(false);
    });
    it('«ability to cast humanoid form or illusory disguise» non chiede la stirpe umana', () => {
        const prereq = 'ability to cast humanoid form or illusory disguise';
        const spell = (id: string) => bare({ spellcasting: { tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: [id] } as Character['spellcasting'] });
        expect(met(prereq, spell('illusory-disguise'))).toBe(true);
        expect(met(prereq, bare())).toBe(false);
    });
});

describe('privilegi di classe', () => {
    it('«animal instinct or untamed order»: basta uno dei due', () => {
        const prereq = 'animal instinct or untamed order';
        expect(met(prereq, withOption('Barbarian', 'animal'))).toBe(true);
        expect(met(prereq, withOption('Druid', 'untamed'))).toBe(true);
        expect(met(prereq, withOption('Barbarian', 'fury'))).toBe(false);
        // L'ordine animale del Druido non è l'istinto animale
        expect(met(prereq, withOption('Druid', 'animal'))).toBe(false);
        expect(met('animal instinct', withOption('Druid', 'animal'))).toBe(false);
        expect(met(prereq, bare())).toBe(false);
    });
    it('un grado non blocca meno di prima: «expert in one of nature, stealth, or survival»', () => {
        expect(met('expert in one of nature, stealth, or survival', skills({ Stealth: 'expert' }))).toBe(true);
        expect(met('expert in one of nature, stealth, or survival', bare())).toBe(false);
        expect(met("master in religion or your deity's divine skill", bare())).toBe(false);
    });
    it('«armor, construct, or weapon innovation»', () => {
        for (const kind of ['armor', 'construct', 'weapon']) expect(met('armor, construct, or weapon innovation', withOption('Inventor', kind))).toBe(true);
        expect(met('armor, construct, or weapon innovation', withOption('Barbarian', 'fury'))).toBe(false);
    });
    it.each([
        ['bones or lore mystery', 'bones', 'lore'],
        ['ancestors or battle mystery', 'ancestors', 'battle'],
        ['cosmos or flames mystery', 'cosmos', 'flames'],
        ['life or tempest mystery', 'life', 'tempest'],
    ])('«%s»', (prereq, first, second) => {
        expect(met(prereq, withOption('Oracle', first))).toBe(true);
        expect(met(prereq, withOption('Oracle', second))).toBe(true);
        expect(met(prereq, withOption('Barbarian', 'fury'))).toBe(false);
    });
    it('«reflow elements»: il Cineta ce l\'ha, senza avvisi', () => {
        const result = check('reflow elements', withOption('Kineticist', 'fire'));
        expect(result.met).toBe(true);
        expect(result.warnings).toBeUndefined();
    });
});

describe('frasi di grado lette solo a metà', () => {
    const martial = [{ category: 'martial', proficiency: 'trained' }] as Character['weaponProficiencies'];
    const armed = (ranks: Record<string, string>) => ({ ...skills(ranks), weaponProficiencies: martial });
    const sarenrae = (ranks: Record<string, string>) => ({ ...skills(ranks), deityId: 'deity-sarenrae' }); // divine skill: Medicine
    const feat = (c: Character) => withFeat(c, 'quick-repair');
    const charisma = (c: Character, score: number) => ({ ...c, abilityScores: { ...c.abilityScores, cha: score } });

    it.each([
        ['expert in one of nature, stealth, or survival', skills({ Nature: 'expert' })],
        ['legendary in arcana, nature, occultism, or religion depending on bloodline', skills({ Religion: 'legendary' })],
        ['legendary in thievery or master in arcana, nature, occultism, or religion', skills({ Arcana: 'master' })],
        ['legendary in thievery or master in arcana, nature, occultism, or religion', skills({ Nature: 'master' })],
        ['trained in diplomacy as well as either arcana, nature occultism, or religion', skills({ Diplomacy: 'trained', Nature: 'trained' })],
        ['trained in martial weapons and either diplomacy or intimidation', armed({ Intimidation: 'trained' })],
        ['trained in nature, charisma +1', charisma(skills({ Nature: 'trained' }), 12)],
        ['master in crafting, quick repair', feat(skills({ Crafting: 'master' }))],
        ["master in religion or your deity's divine skill", sarenrae({ Medicine: 'master' })],
        ['trained in at least one skill to decipher writing', skills({ Society: 'trained' })],
    ])('«%s»: soddisfatto', (prereq, c) => {
        const result = check(prereq, c);
        expect(result.met).toBe(true);
        expect(result.warnings).toBeUndefined();
    });

    it.each([
        ['legendary in thievery or master in arcana, nature, occultism, or religion', skills({ Thievery: 'master', Arcana: 'expert' })],
        ['trained in diplomacy as well as either arcana, nature occultism, or religion', skills({ Religion: 'trained' })],
        ['trained in diplomacy as well as either arcana, nature occultism, or religion', skills({ Diplomacy: 'trained' })],
        ['trained in martial weapons and either diplomacy or intimidation', skills({ Diplomacy: 'trained' })],
        ['trained in martial weapons and either diplomacy or intimidation', armed({})],
        ['trained in nature, charisma +1', charisma(skills({ Nature: 'trained' }), 10)],
        ['master in crafting, quick repair', skills({ Crafting: 'master' })],
        ['trained in at least one skill to decipher writing', skills({ Athletics: 'trained' })],
    ])('«%s»: non soddisfatto', (prereq, c) => expect(met(prereq, c)).toBe(false));

    it('«arcana and crafting, or an ally…»: chi non le ha viene avvisato, non bloccato', () => {
        const prereq = 'expert in arcana and crafting, or an ally with expert proficiency in those skills willing to augment you';
        expect(check(prereq, skills({ Arcana: 'expert', Crafting: 'expert' })).warnings).toBeUndefined();
        for (const c of [skills({ Crafting: 'expert' }), skills({ Arcana: 'expert' }), bare()]) {
            const result = check(prereq, c);
            expect(result.met).toBe(true);
            expect(result.warnings).toContain(prereq);
        }
    });
});

describe('istinto scelto con la Dedizione del Barbaro (Player Core 2: «You have that instinct for all purposes»)', () => {
    const dedicated = (c: Character, instinct: string) => withFeat(c, 'barbarian-dedication', [instinct]);

    it('il Druido dell\'ordine animale con l\'istinto animale passa, con l\'istinto della furia no', () => {
        const druid = withOption('Druid', 'animal');
        expect(met('animal instinct', dedicated(druid, 'animal'))).toBe(true);
        expect(met('animal instinct', dedicated(druid, 'fury'))).toBe(false);
        expect(met('animal instinct or untamed order', dedicated(druid, 'animal'))).toBe(true);
    });
    it.each(['Sorcerer', 'Bard', 'Oracle'])('%s con la sua specializzazione e la dedizione', className => {
        const classId = getClassIdByName(className)!;
        const option = getSpecializationsForClass(classId)[0].options[0];
        const caster = of(className, 20, { classSpecializationId: option.id });
        expect(met('animal instinct', dedicated(caster, 'animal'))).toBe(true);
        expect(met('animal instinct', dedicated(caster, 'giant'))).toBe(false);
    });
    it('vale anche con la dedizione salvata con il _id', () => {
        const rawId = getFeatById('barbarian-dedication')!.rawId!;
        const druid = withFeat(withOption('Druid', 'animal'), rawId, ['animal']);
        expect(met('animal instinct', druid)).toBe(true);
        expect(met('animal instinct', withFeat(withOption('Druid', 'animal'), rawId, ['fury']))).toBe(false);
    });
    it('chi non ha una specializzazione e ha un altro istinto è bloccato', () => {
        expect(met('animal instinct', dedicated(of('Fighter', 20), 'fury'))).toBe(false);
    });
    it('la dedizione presa sopra il livello attuale non conta', () => {
        const low = { ...withOption('Druid', 'animal'), level: 2, feats: [{ featId: 'barbarian-dedication', level: 4, source: 'class', slotType: 'class', choices: ['animal'] }] } as Character;
        expect(met('animal instinct', low)).toBe(false);
    });
});

describe('Ancestral Weaponry: «a feat granting access to all weapons with an ancestry trait»', () => {
    const prereq = 'a feat granting access to all weapons with an ancestry trait (such as elf or orc)';
    const elven = () => getFeats().find(f => f.name === 'Elven Weapon Familiarity')!;

    it('chi ha la Familiarità con le armi dell\'ascendenza passa senza avvisi (slug e _id)', () => {
        for (const id of [elven().id, elven().rawId!]) {
            const result = check(prereq, withFeat(bare(), id));
            expect(result.met).toBe(true);
            expect(result.warnings).toBeUndefined();
        }
    });
    it('le Familiarità che aprono tutte le armi di un tratto', () => {
        const clean = getFeats().filter(f => f.name.endsWith('Weapon Familiarity') && !check(prereq, withFeat(bare(), f.id)).warnings)
            .map(f => f.name.replace(' Weapon Familiarity', '')).sort();
        expect(clean).toEqual(['Azarketi', 'Catfolk', 'Conrasu', 'Dwarven', 'Elven', 'Genie', 'Ghoran', 'Gnome', 'Goblin', 'Halfling',
            'Hobgoblin', 'Jotunborn', 'Kholo', 'Kobold', 'Merfolk', 'Orc', 'Tengu', 'Tripkee', 'Vanara', 'Vishkanya']);
    });
    it('una Familiarità che dà solo alcune armi, o nessuna, lascia l\'avviso', () => {
        for (const c of [bare(), withFeat(bare(), 'centaur-weapon-familiarity'), withFeat(bare(), 'minotaur-weapon-familiarity')]) {
            const result = check(prereq, c);
            expect(result.met).toBe(true);
            expect(result.warnings).toContain(prereq);
        }
    });
});

describe('tradizione del patrono e dell\'eidolon', () => {
    const patron = "master in the skill associated with your patron's tradition";
    const trainedIn = (c: Character, ranks: Record<string, string>) => ({ ...c, skills: skills(ranks).skills });
    const occultPatron = () => Object.values(WITCH_PATRONS).find(p => p.tradition === 'occult')!;

    it('Strega di classe: conta la tradizione del patrono', () => {
        const witch = of('Witch', 20, { classSpecializationId: occultPatron().id });
        expect(met(patron, trainedIn(witch, { Occultism: 'master' }))).toBe(true);
        expect(met(patron, trainedIn(witch, { Occultism: 'trained', Religion: 'master' }))).toBe(false);
    });
    it('Chierico con la Dedizione della Strega: Religione non basta per un patrono occulto', () => {
        const cleric = withFeat(of('Cleric', 20), 'witch-dedication', [occultPatron().id]);
        expect(met(patron, trainedIn(cleric, { Religion: 'master' }))).toBe(false);
        expect(met(patron, trainedIn(cleric, { Occultism: 'master' }))).toBe(true);
    });
    it('ogni patrono offerto dalla dedizione dà un verdetto, non un avviso', () => {
        const options = parseFeatChoices(getFeatById('witch-dedication')!).find(c => c.flag === 'patron')!.options!;
        expect(options.length).toBeGreaterThan(10);
        for (const { value } of options) {
            const cleric = trainedIn(withFeat(of('Cleric', 20), 'witch-dedication', [value]), { Religion: 'master' });
            const result = check(patron, cleric);
            expect(result.warnings, value).toBeUndefined();
            expect(result.met, value).toBe(Object.values(WITCH_PATRONS).find(p => p.id === value)!.tradition === 'divine');
        }
    });
    it('senza patrono blocca', () => {
        expect(met(patron, trainedIn(of('Cleric', 20), { Religion: 'master', Occultism: 'master' }))).toBe(false);
    });
    it('Dedizione della Strega senza patrono scelto: avvisa, non legge «arcano»', () => {
        const result = check(patron, trainedIn(withFeat(of('Cleric', 20), 'witch-dedication'), { Religion: 'master' }));
        expect(result.met).toBe(true);
        expect(result.warnings).toContain(patron);
    });
    it('Evocatore: conta la tradizione dell\'eidolon', () => {
        const eidolon = "master in the skill associated with your eidolon's tradition";
        const classId = getClassIdByName('Summoner')!;
        const summoner = bare({ classId, classSpecializationId: getSpecializationsForClass(classId)[0].options[0].id, spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [] } as unknown as Character['spellcasting'] });
        expect(met(eidolon, trainedIn(summoner, { Religion: 'master' }))).toBe(true);
        expect(met(eidolon, trainedIn(summoner, { Arcana: 'master' }))).toBe(false);
        expect(met(eidolon, trainedIn(of('Cleric', 20), { Religion: 'master' }))).toBe(false);
        // La scheda non fa scegliere l'eidolon della dedizione
        expect(check(eidolon, withFeat(of('Cleric', 20), 'summoner-dedication')).warnings).toContain(eidolon);
    });
});

describe('ordine dei Cavalieri Infernali (Lost Omens: Hellfire Dispatches)', () => {
    const favored = "expert in at least one of your order's favored weapons";
    const armed = (category: string) => bare({ weaponProficiencies: [{ category, proficiency: 'expert' }] as Character['weaponProficiencies'] });
    const knight = (c: Character, order?: string) => withFeat(c, 'hellknight-dedication', order ? [order] : undefined);

    it('la dedizione fa scegliere uno dei sette ordini, con il nome in italiano', () => {
        const choice = parseFeatChoices(getFeatById('hellknight-dedication')!).find(c => c.flag === 'hellknightOrder')!;
        expect(choice.options!.map(o => o.value)).toEqual(['chain', 'gate', 'godclaw', 'nail', 'pyre', 'rack', 'scourge']);
        expect(choice.optional).toBe(true); // i personaggi già salvati non si ritrovano una scelta mancante
        const names = choice.options!.map(o => foundryChoiceLabel(o.label, 'it', k => k, e => e.nameIt || e.name));
        expect(names).toContain('Ordine del Chiodo');
        for (const name of names) expect(name).not.toMatch(/PF2E|Order of/);
    });
    it('i talenti dell\'ordine chiedono quell\'ordine', () => {
        expect(check('order of the chain', knight(bare(), 'chain')).warnings).toBeUndefined();
        expect(met('order of the chain', knight(bare(), 'chain'))).toBe(true);
        expect(met('order of the chain', knight(bare(), 'gate'))).toBe(false);
        // Order Cross-Training: vale l'altro ordine scelto lì; senza scelta avvisa soltanto
        const unpicked = check('order of the chain', withFeat(knight(bare(), 'gate'), 'order-cross-training'));
        expect(unpicked.met).toBe(true);
        expect(unpicked.warnings).toContain('order of the chain');
        const picked = withFeat(knight(bare(), 'gate'), 'order-cross-training', ['chain']);
        expect(met('order of the chain', picked)).toBe(true);
        expect(check('order of the chain', picked).warnings).toBeUndefined();
        expect(met('order of the nail', picked)).toBe(false);
    });
    it('Hell\'s Armaments: il grado in un\'arma preferita del proprio ordine', () => {
        expect(met(favored, knight(armed('martial'), 'nail'))).toBe(true); // alabarda
        expect(met(favored, knight(armed('martial'), 'gate'))).toBe(false); // il pugnale è semplice
        expect(met(favored, knight(armed('simple'), 'gate'))).toBe(true);
    });
    it('senza ordine scelto (o senza dedizione): avvisa e non blocca', () => {
        for (const prereq of [favored, 'order of the chain']) {
            for (const c of [knight(armed('martial')), armed('martial')]) {
                const result = check(prereq, c);
                expect(result.met).toBe(true);
                expect(result.warnings).toContain(prereq);
            }
        }
    });
    it('ogni arma preferita esiste tra le armi', () => {
        const slugs = new Set(getWeapons().map(w => w.name.toLowerCase().replace(/\s+/g, '-')));
        for (const weapon of Object.values(HELLKNIGHT_ORDER_WEAPONS).flat()) expect(slugs, weapon).toContain(weapon);
    });
});

describe('quello che la scheda può leggere solo dalle scelte', () => {
    it('«the weapon you chose for Unconventional Weaponry»', () => {
        const prereq = 'trained in the weapon you chose for unconventional weaponry';
        // Dwarven War Axe is advanced: the feat treats it as martial
        const chose = (category: string) => withFeat(bare({ weaponProficiencies: [{ category, proficiency: 'trained' }] as Character['weaponProficiencies'] }), 'unconventional-weaponry', ['Dwarven War Axe']);
        expect(met(prereq, chose('martial'))).toBe(true);
        expect(met(prereq, chose('simple'))).toBe(false);
        expect(met(prereq, bare())).toBe(false);
    });
});
