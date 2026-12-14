/**
 * Residui delle concessioni di abilità delle Dedizioni dopo #772 e #775 (B825, B826, B827, vincolo dei lignaggi del Sangue di Drago).
 * Spec e casi limite: docs/report/fix-concessioni-residui.md, «Regole e casi limite».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getAncestries, getFeats, getHeritages, getSpellById, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBespellTradition } from './bespellStrikes';
import { getClassExemplar, getDedicationExemplar } from './bloodlineSkills';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { getBloodlineDragonTypes } from './dragonDisciple';
import { getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getInvalidAncestryFeats } from './ignoredFeats';
import { getSecondaryExemplar } from './sorcererCrossblood';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { parseFeatChoices } from './featChoiceParsing';

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rank = (c: Character, name: string) => RANKS.indexOf(c.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency ?? 'untrained');

interface Entry { featId: string; level: number; slotType: string; source: string; choices?: string[]; choiceMap?: Record<string, string> }
const entry = (name: string, level = 2, choices?: string[]): Entry =>
    ({ featId: feat(name).id, level, slotType: 'class', source: 'class', ...(choices ? { choices } : {}) });

/** Fighter (no skill of its own without the class choice) with the given feats */
function sheet(feats: Entry[], over: Partial<Character> = {}): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2, feats, ...over,
    } as unknown as Character);
}
const again = (c: Character, over: Partial<Character> = {}) => recalculateCharacter({ ...c, ...over } as Character);
const reload = (c: Character) => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
const variants = (over: Partial<Character['variantRules']>) => ({ ...createEmptyCharacter().variantRules, ...over });

const rows = (c: Character) => getFeatPlanChoices(c, labels);
const picks = (c: Character) => rows(c).filter(r => /grantPick_|conditionalSkill|additionalSkill/.test(r.id));
const values = (row: { options: Array<{ value: string }> }) => row.options.map(o => o.value);
const select = (c: Character, box: number, value: string) => {
    expect(values(picks(c)[box])).toContain(value); // only what the menu offers
    return recalculateCharacter(picks(c)[box].select(c, value));
};
const inactive = (c: Character) => {
    const found = new Set<string>();
    getFeatChoiceDisplayLabels(c, { ...labels, t: k => (k === 'featChoice.inactivePick' ? '{name} (inactive)' : k) }, undefined, found);
    return [...found];
};

describe('B825: Dedizione dell\'Investigatore', () => {
    const investigator = (over: Partial<Character> = {}, choices?: string[]) => sheet([entry('Investigator Dedication', 2, choices)], over);
    const knowsSociety: Partial<Character> = { manualSkillTraining: ['Society'] };

    it('non ha scelte proprie: le scelte salvate partono dalla prima casella', () => {
        expect(parseFeatChoices(feat('Investigator Dedication'))).toEqual([]);
    });

    it('Società non addestrata: Società più una casella libera, che non la offre', () => {
        const c = investigator();
        expect(picks(c)).toHaveLength(1);
        expect(values(picks(c)[0])).not.toContain('Society');
        const chosen = select(c, 0, 'Medicine');
        expect([rank(chosen, 'Society'), rank(chosen, 'Medicine')]).toEqual([1, 1]);
        expect(inactive(chosen)).toEqual([]);
    });

    it('Società già addestrata: due caselle, nessuna offre Società né l\'abilità dell\'altra', () => {
        const c = investigator(knowsSociety);
        expect(picks(c)).toHaveLength(2);
        const first = select(c, 0, 'Medicine');
        expect(values(picks(first)[1])).not.toContain('Medicine');
        expect(picks(first).flatMap(values)).not.toContain('Society');
        const both = select(first, 1, 'Stealth');
        expect([rank(both, 'Society'), rank(both, 'Medicine'), rank(both, 'Stealth')]).toEqual([1, 1, 1]);
    });

    it('Società presa dopo la Dedizione: una casella sola', () => {
        const c = investigator({ level: 3, skillIncreases: { 3: 'Society' } });
        expect(rank(c, 'Society')).toBe(2); // the Dedication trains it, the increase raises it
        expect(picks(c)).toHaveLength(1);
    });

    it('Società non addestrata e due abilità salvate: vale solo la casella libera', () => {
        const c = investigator({}, ['Medicine', 'Stealth']);
        expect([rank(c, 'Medicine'), rank(c, 'Stealth'), rank(c, 'Society')]).toEqual([1, 0, 1]);
        expect(inactive(c)).toEqual(['Stealth (inactive)']);
    });

    it('«Società» salvata a mano nella casella libera non apre la sostitutiva', () => {
        const c = investigator({}, ['Society']);
        expect(picks(c)).toHaveLength(1);
    });

    it('scheda salvata prima del fix, con la sostitutiva: resta nella casella libera, la seconda si apre vuota', () => {
        const c = investigator(knowsSociety, ['Medicine']);
        expect(picks(c).map(r => r.value)).toEqual(['Medicine', '']);
        expect(rank(c, 'Medicine')).toBe(1);
    });

    it('scheda del piano di prima, con gli alias in choiceMap: stesso grado, e la nuova scelta vince sull\'alias', () => {
        const old = { ...entry('Investigator Dedication', 2, ['Medicine']), choiceMap: { 'investigator-dedication_additionalSkill_0': 'Medicine' } };
        const c = sheet([old]);
        expect(picks(c).map(r => r.value)).toEqual(['Medicine']);
        expect([rank(c, 'Medicine'), rank(c, 'Society')]).toEqual([1, 1]);
        const changed = reload(select(c, 0, 'Stealth'));
        expect(picks(changed).map(r => r.value)).toEqual(['Stealth']);
        expect([rank(changed, 'Stealth'), rank(changed, 'Medicine')]).toEqual([1, 0]);
    });

    it('Società tolta e rimessa: la seconda casella sparisce e torna, la scelta resta', () => {
        const c = select(select(investigator(knowsSociety), 0, 'Medicine'), 1, 'Stealth');
        const without = again(c, { manualSkillTraining: [] });
        expect(picks(without).map(r => r.value)).toEqual(['Medicine']);
        expect([rank(without, 'Medicine'), rank(without, 'Stealth')]).toEqual([1, 0]);
        const back = again(without, knowsSociety);
        expect(picks(back).map(r => r.value)).toEqual(['Medicine', 'Stealth']);
        expect(rank(back, 'Stealth')).toBe(1);
    });

    it('livello abbassato e rialzato, ricarica', () => {
        const c = select(select(investigator(knowsSociety), 0, 'Medicine'), 1, 'Stealth');
        const low = again(c, { level: 1 });
        expect([rank(low, 'Medicine'), rank(low, 'Stealth')]).toEqual([0, 0]);
        const back = reload(again(low, { level: 2 }));
        expect([rank(back, 'Medicine'), rank(back, 'Stealth')]).toEqual([1, 1]);
    });

    it('talento tolto e rimesso: caselle vuote, niente sulla scheda', () => {
        const removed = again(select(investigator(), 0, 'Medicine'), { feats: [] });
        expect([rank(removed, 'Medicine'), rank(removed, 'Society')]).toEqual([0, 0]);
        const back = again(removed, { feats: [entry('Investigator Dedication')] } as Partial<Character>);
        expect(picks(back).map(r => r.value)).toEqual(['']);
        expect(rank(back, 'Medicine')).toBe(0);
    });

    it('Archetipo Gratuito e Doppia Classe', () => {
        const c = sheet([{ ...entry('Investigator Dedication'), slotType: 'archetype', source: 'archetype' }], {
            secondaryClassId: getClassIdByName('Wizard')!, variantRules: variants({ freeArchetype: true, dualClass: true }),
        });
        expect(picks(c)).toHaveLength(1);
        expect(rank(select(c, 0, 'Medicine'), 'Medicine')).toBe(1);
    });

    it.each(['prima', 'dopo'])('Dandy %s nello stesso livello addestra Società: si apre la sostitutiva', order => {
        const dandy = { ...entry('Dandy Dedication'), slotType: 'archetype', source: 'archetype' };
        const own = entry('Investigator Dedication');
        const c = sheet(order === 'prima' ? [dandy, own] : [own, dandy], { variantRules: variants({ freeArchetype: true }) });
        expect(rows(c).filter(r => r.id.includes('grantPick_') && r.options.some(o => o.value === 'Medicine'))).toHaveLength(2);
        expect(rank(c, 'Society')).toBe(1);
    });

    it('talento salvato come _id', () => {
        const c = sheet([{ ...entry('Investigator Dedication'), featId: feat('Investigator Dedication').rawId! }]);
        expect(picks(c)).toHaveLength(1);
        const chosen = select(c, 0, 'Medicine');
        expect([rank(chosen, 'Society'), rank(chosen, 'Medicine')]).toEqual([1, 1]);
    });
});

const GIVES_EXPERT = [
    // Blackjacket is a replacement grant (judged last); Butterfly Blade is «expert if already trained», as these two (list order decides)
    { name: 'Marshal Dedication', skills: ['Diplomacy', 'Intimidation'], sameLevel: 'Blackjacket Dedication', shared: 'Intimidation', sameGroup: false },
    { name: 'Captivator Dedication', skills: ['Deception', 'Diplomacy'], sameLevel: 'Butterfly Blade Dedication', shared: 'Deception', sameGroup: true },
];

describe.each(GIVES_EXPERT)('B826: $name, «trained or expert»', ({ name, skills: [first, second], sameLevel, shared, sameGroup }) => {
    const own = () => parseFeatChoices(feat(name));
    const skillRow = (c: Character) => rows(c).find(r => r.id.endsWith(`-${own()[0].flag}`))!;
    const value = (skill: string, expert: boolean) => values({ options: own()[0].options! })
        .find(v => v.endsWith(`${skill.toLowerCase()}-${expert ? 'expert' : 'trained'}`))!;
    const taken = (choice: string, over: Partial<Character> = {}) => sheet([entry(name, 2, [choice])], over);

    it.each([[[] as string[]], [[first]], [[first, second]]])('già addestrato in %j: nessuna abilità in più', known => {
        expect(picks(sheet([entry(name)], { manualSkillTraining: known }))).toEqual([]);
    });

    it('già addestrato: la scelta del talento porta a esperto', () => {
        const c = sheet([entry(name)], { manualSkillTraining: [first] });
        const option = value(first, true);
        expect(values(skillRow(c))).toContain(option);
        const chosen = recalculateCharacter(skillRow(c).select(c, option));
        expect(rank(chosen, first)).toBe(2);
        expect(picks(chosen)).toEqual([]);
    });

    // R3: the box these sheets showed is gone, so the saved pick leaves the entry at load (as FORMER_SKILL_BOXES does for #772)
    it.each(['slug', '_id'])('scheda salvata prima del fix (%s): l\'abilità in più se ne va al caricamento, le altre scelte restano', kind => {
        const id = kind === 'slug' ? feat(name).id : feat(name).rawId!;
        const trained = value(first, false);
        const kept = own().map((_, i) => (i === 0 ? trained : `kept-${i}`));
        const extra = own().length; // the old box was saved after the feat's own choices
        const old = { ...entry(name, 2, [...kept, 'Medicine']), featId: id, choiceMap: { [`${feat(name).id}_${own()[0].flag}_0`]: trained, [`${feat(name).id}_conditionalSkill_0_${extra}`]: 'Medicine' } };
        const c = reload(sheet([old], { manualSkillTraining: [first] }));
        expect(c.feats[0].choices).toEqual(kept);
        expect(c.feats[0].choiceMap).toMatchObject({ [`${feat(name).id}_${own()[0].flag}_0`]: trained });
        expect(Object.keys(c.feats[0].choiceMap!).filter(k => k.includes('conditionalSkill'))).toEqual([]);
        expect([rank(c, 'Medicine'), rank(c, first)]).toEqual([0, 1]);
        expect(inactive(c)).toEqual([]);
        expect(reload(c).feats).toEqual(c.feats);
    });

    it('scheda del piano di prima senza choiceMap: stessa migrazione, e la nuova scelta del talento vale', () => {
        const c = reload(sheet([entry(name, 2, [...own().map((_, i) => (i === 0 ? value(first, false) : '')), 'Medicine'])], { manualSkillTraining: [first] }));
        expect(c.feats[0].choices).not.toContain('Medicine');
        const chosen = reload(recalculateCharacter(skillRow(c).select(c, value(first, true))));
        expect([rank(chosen, 'Medicine'), rank(chosen, first)]).toEqual([0, 2]);
    });

    it('livello abbassato e rialzato, ricarica, tolto e rimesso', () => {
        const c = taken(value(second, false));
        const low = again(c, { level: 1 });
        expect(rank(low, second)).toBe(0);
        expect(rank(reload(again(low, { level: 2 })), second)).toBe(1);
        expect(rank(again(c, { feats: [] }), second)).toBe(0);
    });

    /** Picks the only option offered for the shared skill, which must be `expected`; the sheet reaches expert */
    const reaches = (partner: Entry, order: string, expected: string) => {
        const mine = entry(name);
        let c = sheet(order === 'prima' ? [mine, partner] : [partner, mine]);
        expect(values(skillRow(c)).filter(v => v.includes(shared.toLowerCase()))).toEqual([expected]);
        c = recalculateCharacter(skillRow(c).select(c, expected));
        expect(picks(c).filter(r => r.parentId === `feat-${c.feats.findIndex(f => f.featId === mine.featId)}`)).toEqual([]);
        expect(rank(c, shared)).toBe(2);
        expect(values(skillRow(c))).toContain(skillRow(c).value);
    };

    it.each(['prima', 'dopo'])('%s di una Dedizione dello stesso livello sulla stessa abilità: piano e scheda arrivano a esperto', order => {
        reaches(entry(sameLevel), order, value(shared, sameGroup && order === 'dopo'));
    });

    // G4: «trained, or expert if already trained» is judged after what trains outright at the same level, whatever the list order
    it.each(['prima', 'dopo'])('%s di un talento che addestra e basta (Dual Studies): il menu offre «esperto»', order => {
        reaches(entry('Dual Studies', 2, [shared]), order, value(shared, true));
    });
});

describe('R2: nel menu a due gradi ogni abilità ha una voce sola, quella che dà qualcosa', () => {
    const skillValues = (c: Character) => values(rows(c).find(r => r.parentId === 'feat-0' && !/grantPick|cantrip/.test(r.id))!)
        // Aldori saves the pick as a JSON string
        .map(v => (v.startsWith('{') ? `${JSON.parse(v).slug}-${JSON.parse(v).rank}` : v));
    /** The sheet where the feat is judged on `manual` trained skills, `raised` of them already expert */
    const offered = (name: string, manual: string[], raised?: string) =>
        skillValues(sheet([entry(name, 4)], { level: 4, manualSkillTraining: manual, ...(raised ? { skillIncreases: { 3: raised } } : {}) }));

    it.each([['Marshal Dedication', 'Diplomacy', 'Intimidation'], ['Captivator Dedication', 'Diplomacy', 'Deception']])('%s', (name, a, b) => {
        const [x, y] = [a.toLowerCase(), b.toLowerCase()];
        expect(offered(name, []).sort()).toEqual([`${x}-trained`, `${y}-trained`].sort());
        expect(offered(name, [a]).sort()).toEqual([`${x}-expert`, `${y}-trained`].sort());
        expect(offered(name, [a], a)).toEqual([`${y}-trained`]);
    });

    it('Guerrilla Dedication: esperto solo se addestrato in entrambe', () => {
        expect(offered('Guerrilla Dedication', ['Deception'])).toEqual(['thievery-trained']);
        expect(offered('Guerrilla Dedication', ['Deception', 'Thievery']).sort()).toEqual(['deception-expert', 'thievery-expert']);
        expect(offered('Guerrilla Dedication', ['Deception', 'Thievery'], 'Deception')).toEqual(['thievery-expert']);
    });

    it('Aldori Duelist Dedication: addestrato in una, per quella resta solo «esperto»', () => {
        expect(offered('Aldori Duelist Dedication', ['Acrobatics']).sort()).toEqual(['acrobatics-2', 'athletics-1']);
        expect(offered('Aldori Duelist Dedication', ['Acrobatics'], 'Acrobatics')).toEqual(['athletics-1']);
    });

    it('voce inutile salvata prima del fix: resta nella casella, segnata «non attiva», e «esperto» vale', () => {
        const c = sheet([entry('Marshal Dedication', 2, ['diplomacy-trained'])], { manualSkillTraining: ['Diplomacy'] });
        const box = rows(c).find(r => r.parentId === 'feat-0')!;
        expect(box.value).toBe('diplomacy-trained');
        const labelsOf = box.options.map(o => o.label);
        expect(new Set(labelsOf).size).toBe(labelsOf.length);
        const chosen = recalculateCharacter(box.select(c, 'diplomacy-expert'));
        expect(rank(chosen, 'Diplomacy')).toBe(2);
        expect(values(rows(chosen).find(r => r.parentId === 'feat-0')!)).not.toContain('diplomacy-trained');
    });
});

describe('B826: i trucchetti del Captivator non sono scelte di abilità', () => {
    it('restano incantesimi innati, senza abilità né «non attiva»', () => {
        const cantrips = ['Figment', 'Daze'].map(n => getSpells().find(s => s.name === n)!.id);
        const before = sheet([entry('Captivator Dedication', 2, ['deception-trained'])]);
        const c = sheet([entry('Captivator Dedication', 2, ['deception-trained', ...cantrips])]);
        expect(c.spellcasting!.innateSpells!.map(s => s.spellId).sort()).toEqual([...cantrips].sort());
        expect(c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name)).toEqual(before.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name));
        expect(picks(c)).toEqual([]);
        expect(inactive(c)).toEqual([]);
    });
});

const TRADITIONS = ['arcane', 'divine', 'occult', 'primal'];
const lineageName = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)} Dragonblood`;
const lineage = (t: string, level = 1): Entry => ({ ...entry(lineageName(t), level), slotType: 'ancestry', source: 'ancestry' });
const ancestry = (name: string, level: number): Entry => ({ ...entry(name, level), slotType: 'ancestry', source: 'ancestry' });

const dedication = (exemplar?: string, over: Partial<Entry> = {}): Entry =>
    ({ ...entry('Sorcerer Dedication', 2, ['draconic']), ...(exemplar ? { choiceMap: { draconicExemplar: exemplar } } : {}), ...over });
const veil = () => ancestry('Draconic Veil', 13);
const form = () => ancestry('Form of the Dragon', 17);
const dragon = (feats: Entry[], over: Partial<Character> = {}) => sheet(feats, { level: 17, ...over });
/** Traditions of the innate spells of Draconic Veil / Form of the Dragon */
const traditions = (c: Character) => (c.spellcasting?.innateSpells ?? [])
    .filter(s => getSpellById(s.spellId)).map(s => s.tradition);
const traditionBox = (c: Character) => rows(c).filter(r => r.id.endsWith('-tradition'));
const sorcererClass = (over: Partial<Character> = {}): Partial<Character> =>
    ({ classId: getClassIdByName('Sorcerer')!, classSpecializationId: 'bloodline_draconic', ...over });
const secondSorcerer = (over: Partial<Character> = {}): Partial<Character> =>
    ({ secondaryClassId: getClassIdByName('Sorcerer')!, secondaryClassSpecializationId: 'bloodline_draconic', variantRules: variants({ dualClass: true }), ...over });

describe('B827: gli innati draconici seguono l\'esemplare della Dedizione', () => {
    it.each(TRADITIONS)('esemplare %s: Velo Draconico e Forma del Drago, senza casella «tradizione»', value => {
        const c = dragon([dedication(value), veil(), form()]);
        expect(traditions(c)).toEqual([value, value]);
        expect(traditionBox(c)).toEqual([]);
    });

    it('esemplare non scelto: scelta manuale, come prima', () => {
        const c = dragon([dedication(), veil()]);
        expect(traditions(c)).toEqual(['arcane']);
        expect(traditionBox(c)).toHaveLength(1);
    });

    it('esemplare cambiato, stirpe cambiata e ripresa', () => {
        const c = dragon([dedication('divine'), veil()]);
        const occult = dragon([dedication('occult'), veil()]);
        expect([traditions(c), traditions(occult)]).toEqual([['divine'], ['occult']]);
        const fey = dragon([dedication('divine', { choices: ['fey'] }), veil()]);
        expect(traditions(fey)).toEqual(['arcane']);
        expect(traditions(again(fey, { feats: [dedication('divine'), veil()] } as Partial<Character>))).toEqual(['divine']);
    });

    it('Dedizione tolta e rimessa, ricarica; livello sotto la Dedizione', () => {
        const c = dragon([dedication('primal'), veil()]);
        expect(traditions(again(c, { feats: [veil()] } as Partial<Character>))).toEqual(['arcane']);
        expect(traditions(reload(c))).toEqual(['primal']);
        const late = [dedication('primal', { level: 14 }), veil()];
        expect(traditions(sheet(late, { level: 13 }))).toEqual(['arcane']);
        expect(traditions(sheet(late, { level: 14 }))).toEqual(['primal']);
    });

    it.each(['slug', '_id'])('Dedizione salvata come %s', kind => {
        const id = kind === 'slug' ? feat('Sorcerer Dedication').id : feat('Sorcerer Dedication').rawId!;
        expect(traditions(dragon([dedication('occult', { featId: id }), veil()]))).toEqual(['occult']);
    });

    it.each([['prima', sorcererClass], ['seconda', secondSorcerer]])('Stregone di %s classe: vale l\'esemplare della classe, non quello del talento', (_n, over) => {
        const c = dragon([dedication('divine'), veil()], over({ sorcererExemplar: 'primal' }));
        expect(traditions(c)).toEqual(['primal']);
    });

    it('un esemplare rimasto sulla scheda di un non Stregone con la Dedizione non conta', () => {
        expect(traditions(dragon([dedication('primal'), veil()], { sorcererExemplar: 'divine' }))).toEqual(['primal']);
        expect(traditions(dragon([dedication(), veil()], { sorcererExemplar: 'divine' }))).toEqual(['arcane']);
    });

    it.each(['bloodline_draconic', 'bloodline-draconic', 'draconic'])('Stregone con la stirpe salvata come %s: l\'esemplare conta', classSpecializationId => {
        expect(traditions(dragon([veil()], sorcererClass({ classSpecializationId, sorcererExemplar: 'divine' })))).toContain('divine');
    });

    // G3: the class field is a leftover for who is not a Draconic Sorcerer now
    it.each([
        ['un non Stregone senza Dedizione', {}],
        ['Doppia Classe spenta', secondSorcerer({ variantRules: variants({ dualClass: false }) })],
        ['uno Stregone di stirpe non draconica', sorcererClass({ classSpecializationId: 'bloodline_fey' })],
        ['uno Stregone di seconda classe di stirpe non draconica', secondSorcerer({ secondaryClassSpecializationId: 'bloodline_fey' })],
    ])('%s: l\'esemplare rimasto non conta e resta la scelta manuale', (_n, over) => {
        const c = dragon([veil()], { sorcererExemplar: 'divine', ...over });
        expect(traditions(c)).toEqual(['arcane']);
        expect(traditionBox(c)).toHaveLength(1);
    });

    it.each(TRADITIONS)('il lignaggio %s vince su un esemplare diverso salvato', value => {
        const other = TRADITIONS[(TRADITIONS.indexOf(value) + 1) % 4];
        expect(traditions(dragon([lineage(value), dedication(other), veil()]))).toEqual([value]);
    });

    it('scelta manuale salvata, poi l\'esemplare della Dedizione: vince l\'esemplare, la scelta resta salvata', () => {
        const manual = { ...veil(), choiceMap: { tradition: 'occult' } };
        expect(traditions(dragon([dedication(), manual]))).toEqual(['occult']);
        const c = dragon([dedication('primal'), manual]);
        expect(traditions(c)).toEqual(['primal']);
        expect(c.feats[1].choiceMap).toMatchObject({ tradition: 'occult' });
    });

    it('Archetipo Gratuito spento: la Dedizione in uno slot d\'archetipo non conta', () => {
        const archetype = dedication('primal', { slotType: 'archetype', source: 'archetype' });
        expect(traditions(dragon([archetype, veil()], { variantRules: variants({ freeArchetype: false }) }))).toEqual(['arcane']);
        expect(traditions(dragon([archetype, veil()], { variantRules: variants({ freeArchetype: true }) }))).toEqual(['primal']);
    });
});

describe('R6: con un lignaggio del Sangue di Drago l\'esemplare è di quella tradizione', () => {
    const dedicationBox = (c: Character) => rows(c).find(r => r.id.endsWith('-exemplar'))!;
    const classBox = (c: Character, id = 'sorcerer-exemplar') => getFeaturePlanChoices(c, labels).find(r => r.id === id)!;
    const boxes: Array<[string, (l: Entry[], saved?: string) => Character, (c: Character) => ReturnType<typeof classBox>, (c: Character) => string | undefined]> = [
        ['classe', (l, saved) => sheet(l, sorcererClass({ sorcererExemplar: saved })), c => classBox(c), c => c.sorcererExemplar],
        ['seconda classe', (l, saved) => sheet(l, secondSorcerer({ sorcererExemplar: saved })), c => classBox(c, 'second-sorcerer-exemplar'), c => c.sorcererExemplar],
        ['Dedizione', (l, saved) => sheet([...l, dedication(saved)]), dedicationBox, c => c.feats.find(f => f.featId === 'sorcerer-dedication')!.choiceMap?.draconicExemplar],
    ];

    describe.each(boxes)('casella della %s', (_name, build, box, saved) => {
        it.each(TRADITIONS)('lignaggio %s: offre solo la sua tradizione', value => {
            expect(values(box(build([lineage(value)])))).toEqual([value]);
        });

        it('senza lignaggio, o con il lignaggio sopra il livello: tutte e quattro', () => {
            expect(values(box(build([])))).toEqual(TRADITIONS);
            expect(values(box(build([lineage('primal', 5)])))).toEqual(TRADITIONS);
        });

        it('valore salvato che il lignaggio vieta: resta salvato, casella vuota con la nota, si risceglie', () => {
            const c = build([lineage('primal')], 'arcane');
            expect(box(c).value).toBe('');
            expect(box(c).stalePick).toEqual({ label: 'traditions.arcane', reason: 'heritage' });
            expect(saved(c)).toBe('arcane');
            expect(values(box(c))).toContain('primal');
            const chosen = recalculateCharacter(box(c).select(c, 'primal'));
            expect(saved(chosen)).toBe('primal');
            expect(box(chosen).value).toBe('primal');
            expect(box(chosen).stalePick).toBeUndefined();
        });

        it('valore consentito: nessuna nota', () => {
            const c = build([lineage('divine')], 'divine');
            expect(box(c).value).toBe('divine');
            expect(box(c).stalePick).toBeUndefined();
        });
    });

    // R1/G1/G7: a forbidden exemplar counts nowhere on the sheet, not only in the box of the plan
    const trained = (c: Character, ...names: string[]) => names.map(n => rank(c, n));
    const gifts = (c: Character) => getSorcererGiftSpells(c).map(g => g.spellId);
    const owners: Array<[string, (l: Entry[], saved?: string) => Character, (c: Character) => unknown]> = [
        ['classe', (l, saved) => sheet(l, { ...sorcererClass({ sorcererExemplar: saved }), level: 5 }), c => [getClassExemplar(c), getBespellTradition(c)]],
        ['seconda classe', (l, saved) => sheet(l, secondSorcerer({ sorcererExemplar: saved, level: 5 })), c => getClassExemplar(c)],
    ];

    it.each(owners)('%s: esemplare vietato, niente abilità dell\'esemplare e niente sua tradizione', (_n, build, read) => {
        const forbidden = build([lineage('primal')], 'arcane');
        const none = build([lineage('primal')]);
        expect(trained(forbidden, 'Arcana', 'Nature', 'Intimidation')).toEqual(trained(none, 'Arcana', 'Nature', 'Intimidation'));
        expect(rank(forbidden, 'Arcana')).toBe(0);
        expect(read(forbidden)).toEqual(read(none));
        expect(rank(build([], 'arcane'), 'Arcana')).toBe(1);
        expect(forbidden.sorcererExemplar).toBe('arcane');
        expect(trained(build([lineage('primal')], 'primal'), 'Nature')).toEqual([1]);
    });

    it('Stregone: con l\'esemplare vietato tradizione, Colpi Incantati, Doni e draghi del Discepolo non sono più dell\'esemplare', () => {
        const mk = (l: Entry[], saved?: string) => sheet(l, { ...sorcererClass({ sorcererExemplar: saved }), level: 5 });
        const withSpells = (c: Character) => recalculateCharacter(initializeSpellcastingForClass(c));
        const forbidden = withSpells(mk([lineage('primal')], 'arcane'));
        expect([forbidden.spellcasting!.tradition, getBespellTradition(forbidden)]).toEqual(['primal', 'primal']);
        expect(gifts(forbidden)).toEqual(gifts(mk([lineage('primal')])));
        expect(gifts(forbidden)).not.toEqual(gifts(mk([], 'arcane')));
        expect([...getBloodlineDragonTypes(forbidden)!].sort()).toEqual([...getBloodlineDragonTypes(mk([lineage('primal')], 'primal'))!].sort());
        // without the lineage the saved exemplar is back
        const free = withSpells(again(forbidden, { feats: [] }));
        expect(free.spellcasting!.tradition).toBe('arcane');
        expect(rank(free, 'Arcana')).toBe(1);
    });

    it('Dedizione: con l\'esemplare vietato abilità, tradizione, Colpi Incantati e innati concordano', () => {
        const c = sheet([lineage('primal'), dedication('arcane'), veil()], { level: 13 });
        expect(trained(c, 'Arcana', 'Intimidation')).toEqual([0, 1]);
        expect(getDedicationExemplar(c, c.feats[1])).toBeUndefined();
        expect(getDedicationSpellcasting(c)?.tradition).toBe('primal');
        expect(getBespellTradition(c)).toBe('primal');
        expect(traditions(c)).toEqual(['primal']);
        expect(c.feats[1].choiceMap).toMatchObject({ draconicExemplar: 'arcane' });
    });

    // G2, known limit (not a rule): a heritage change never voids a versatile heritage's feat (isAncestryFeatInvalid), so the
    // lineage still binds. If the app learns to void it, this case flips and the reader has to skip the invalid feat.
    it('limite noto: dopo un cambio di retaggio il talento di lignaggio non è segnato invalido e vincola ancora', () => {
        const human = getAncestries().find(a => a.name === 'Human')!;
        const skilled = getHeritages().find(h => h.name === 'Skilled Human')!;
        const c = sheet([lineage('primal'), dedication('arcane')], { ancestryId: human.id, heritageId: skilled.id });
        expect(getInvalidAncestryFeats(c)).toEqual([]);
        expect(values(rows(c).find(r => r.id.endsWith('-exemplar'))!)).toEqual(['primal']);
    });

    // G5: Crossblooded Evolution picks an exemplar too
    describe('Crossblooded Evolution con stirpe secondaria draconica', () => {
        const crossblooded = (saved?: string): Entry => ({ ...entry('Crossblooded Evolution', 8, ['draconic']), choiceMap: { bloodline: 'draconic', ...(saved ? { secondaryExemplar: saved } : {}) } });
        const build = (l: Entry[], saved?: string) => sheet([...l, crossblooded(saved)], { ...sorcererClass({ classSpecializationId: 'bloodline_imperial' }), level: 8 });
        const box = (c: Character) => getFeaturePlanChoices(c, labels).find(r => r.id.startsWith('crossblooded-exemplar-'))!;

        it.each(TRADITIONS)('lignaggio %s: offre solo la sua tradizione', value => {
            expect(values(box(build([lineage(value)])))).toEqual([value]);
        });

        it('valore vietato: resta salvato, casella vuota con la nota, niente Doni dell\'esemplare', () => {
            const c = build([lineage('primal')], 'arcane');
            expect(box(c).value).toBe('');
            expect(box(c).stalePick).toEqual({ label: 'traditions.arcane', reason: 'heritage' });
            expect(getSecondaryExemplar(c)).toBeUndefined();
            expect(c.feats[1].choiceMap).toMatchObject({ secondaryExemplar: 'arcane' });
            expect(getSecondaryExemplar(build([], 'arcane'))).toBe('arcane');
            const chosen = recalculateCharacter(box(c).select(c, 'primal'));
            expect(getSecondaryExemplar(chosen)).toBe('primal');
        });
    });

    it.each([['genie', 'janni'], ['elemental', 'fire']])('stirpe %s: il lignaggio non filtra', (bloodline, value) => {
        const c = sheet([lineage('primal')], sorcererClass({ classSpecializationId: `bloodline_${bloodline}`, sorcererExemplar: value }));
        expect(classBox(c).options.length).toBeGreaterThan(1);
        expect(classBox(c).value).toBe(value);
        expect(classBox(c).stalePick).toBeUndefined();
    });
});
