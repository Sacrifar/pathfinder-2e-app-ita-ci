/**
 * Rilievo L2 16: le Sapienze speciali il cui grado sale solo come dice il loro talento, «but you can't increase your proficiency
 * rank in … by any other means». Finestra degli aumenti, piano, ricalcolo, scheda e stampa seguono la stessa regola.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, backgrounds, classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getKineticistElementFromGateId, getSpecializationsForClass } from '../data/classSpecializations';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { buildLevelSections, isChoicePending } from '../components/desktop/levelSections';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { backgroundHasFreeLoreChoice } from './ancestryBackgroundEffects';
import { getOracleMysteryFeatures } from './archetypeChoiceOptions';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getIntBonusPickCollisions, getIntBonusUnavailableSkills } from './intBonusSkills';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { getAllMysteries, getMysteryById } from './oracleMystery';
import { isPlanChoiceRequired } from './planChoiceRequired';
import { getFeatsByLevel } from './printLevels';
import { buildPrintPage1 } from './printSheet';
import { withPermanentSkillRanks } from './recalcAbilitiesSkills';
import { applyExtraSkillIncrease, applySkillIncrease, getIncreasableSkills } from './skillActions';
import { getTomeSkillRanks } from './tomeSkillRanks';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: 'class', slotType: 'class', ...extra });

/** La Dedizione che i talenti d'archetipo richiedono (senza, non hanno effetto): in coda, così le posizioni dei talenti in prova restano le stesse */
const DEDICATION: Record<string, string> = { 'Gossip Lore': 'Dandy Dedication', 'Folktales Lore': 'Folklorist Dedication' };
const withDedication = (feats: CharacterFeat[]): CharacterFeat[] => {
    const has = (name: string) => feats.some(f => !f.customSlot && f.featId === entry(name, 1).featId);
    return [...feats, ...Object.entries(DEDICATION).filter(([name, dedication]) => has(name) && !has(dedication)).map(([, dedication]) => entry(dedication, 2))];
};

function sheet(level: number, feats: CharacterFeat[], extra: Partial<Character> = {}, className = 'Fighter'): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), id: 'fissa', level, classId: getClassIdByName(className)!, feats: withDedication(feats), ...extra });
}
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
const offered = (c: Character, level: number, extraIndex?: number) =>
    getIncreasableSkills(getSkillProficienciesBeforeIncrease(c, level, extraIndex), level).map(s => s.name);

const labels = { t: (key: string) => key, language: 'en' as const, getName: (e: { name: string }) => e.name };
const planRow = (c: Character, id: string) => buildLevelSections({
    character: c, ...labels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === c.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === c.backgroundId), selectedClass: classes.find(x => x.id === c.classId),
    onOpenSelection: () => {}, openChoiceModal: () => {},
}).flatMap(s => s.choices).find(row => row.id === id)!;
const printed = (c: Character, level: number) => getFeatsByLevel(c, 'en').find(r => r.level === level)!.skillIncrease;

/** talento, Sapienza, livello del talento, abilità che da leggendaria la porta a esperto */
const FIXED = [
    ['Bardic Lore', 'Bardic Lore', 1, ['Occultism']],
    ['Gossip Lore', 'Gossip Lore', 4, ['Society']],
    ['Folktales Lore', 'Folktales Lore', 4, ['Performance']],
    // «a skill used to Decipher Writing»: Arcana, Occultism, Religion, Society (Player Core p. 228)
    ['Loremaster Dedication', 'Loremaster Lore', 2, ['Arcana', 'Occultism', 'Religion', 'Society']],
    ['Wild Mimic Dedication', 'Wild Mimic Lore', 2, ['Nature']],
] as const;

it('i talenti dei dati con «by any other means» su una Sapienza sono questi cinque', () => {
    const found = getFeats().filter(f => /increase your proficiency (?:rank )?in [\w ]+ Lore by any other means/i.test(f.description ?? '')).map(f => f.name);
    expect(found.sort()).toEqual(FIXED.map(([name]) => name as string).sort());
});

describe.each(FIXED)('%s', (featName, lore, featLevel, skills) => {
    const own = () => entry(featName, featLevel);

    it('la finestra non la offre, a ogni livello e per l\'aumento aggiuntivo', () => {
        const c = sheet(20, [own()], { extraSkillIncreases: { 5: 2, 9: 1 } });
        expect(rank(c, lore)).toBe('trained');
        for (const level of [3, 5, 7, 9, 11, 13, 15, 17, 19]) expect(offered(c, level), `${level}`).not.toContain(lore);
        expect(offered(c, 5, 1)).not.toContain(lore);
        expect(offered(c, 9, 0)).not.toContain(lore);
    });

    it('un aumento salvato non ha effetto, resta salvato e nel piano e in stampa è da completare', () => {
        const at = Math.max(5, featLevel);
        const saved = { skillIncreases: { 5: lore, 7: 'Athletics' }, extraSkillIncreases: { 9: 2 }, extraSkillIncreaseChoices: { 9: [lore, 'Stealth'] } };
        const c = sheet(20, [own()], saved);
        expect(rank(c, lore)).toBe('trained');
        expect(rank(c, 'Stealth')).toBe('trained');
        expect([c.skillIncreases, c.extraSkillIncreaseChoices]).toEqual([saved.skillIncreases, saved.extraSkillIncreaseChoices]);
        expect(planRow(c, `skillIncrease${at}`)).toMatchObject({ value: '', currentCount: 0 });
        expect(isChoicePending(planRow(c, 'skillIncrease5'))).toBe(true);
        expect(isChoicePending(planRow(c, 'extraSkillIncrease9-0'))).toBe(true);
        expect([planRow(c, 'skillIncrease7').value, planRow(c, 'extraSkillIncrease9-1').value]).toEqual(['Athletics', 'Stealth']);
        expect([printed(c, 5), printed(c, 7)]).toEqual(['', 'Athletics']);
    });

    it('maiuscole diverse o nome in italiano: stesso esito', () => {
        const italian = { 'Bardic Lore': 'Tradizione Bardica', 'Gossip Lore': 'Pettegolezzi Lore', 'Folktales Lore': 'Sapienza (Leggende Popolari)', 'Loremaster Lore': 'Maestro di Sapere Lore', 'Wild Mimic Lore': 'Imitatore Selvaggio Lore' }[lore];
        for (const saved of [lore.toLowerCase(), lore.toUpperCase(), italian]) {
            const c = sheet(9, [own()], { skillIncreases: { 5: saved } });
            expect(c.skills.filter(s => /lore$|bardica|sapienza|conoscenza/i.test(s.name)).map(s => [s.name, s.proficiency]), saved).toEqual([[lore, 'trained']]);
            expect(isChoicePending(planRow(c, 'skillIncrease5')), saved).toBe(true);
            expect(printed(c, 5), saved).toBe('');
        }
    });

    it.each(skills)('esperta solo con %s leggendario, e mai oltre', skill => {
        const increases = { 3: skill, 7: skill, 15: skill, 17: lore, 19: lore };
        const at = (level: number) => rank(sheet(level, [own()], { manualSkillTraining: [skill], skillIncreases: increases }), lore);
        expect([at(14), at(15), at(20)]).toEqual(['trained', 'expert', 'expert']);
    });

    it('Sapienza Aggiuntiva e Competenza dell\'Ufficiale sulla stessa Sapienza non ne cambiano il grado', () => {
        const extra = entry('Additional Lore', 3, { source: 'general', slotType: 'general', choices: [lore] });
        const officer = [entry('Commander Dedication', 6), entry('Officer\'s Expertise', 12, { choices: [lore] })];
        const c = sheet(20, [own(), extra, ...officer], { skillIncreases: { 7: 'Warfare Lore' } });
        expect(rank(c, lore)).toBe('trained');
        expect(offered(c, 19)).not.toContain(lore);
    });

    it('tolto il talento l\'aumento salvato non fa nascere la Sapienza; rimesso, torna solo il grado del talento', () => {
        const c = sheet(9, [own()], { skillIncreases: { 5: lore } });
        const without = recalculateCharacter({ ...c, feats: [] });
        expect(rank(without, lore)).toBeUndefined();
        expect(isChoicePending(planRow(without, 'skillIncrease5'))).toBe(true);
        expect(printed(without, 5)).toBe('');
        expect(without.skillIncreases[5]).toBe(lore);
        expect(rank(recalculateCharacter({ ...without, feats: withDedication([own()]) }), lore)).toBe('trained');
    });

    it('sotto il livello del talento e di nuovo sopra: mai un grado dall\'aumento', () => {
        const c = sheet(9, [entry(featName, 6)], { skillIncreases: { 3: lore, 5: lore } });
        const low = recalculateCharacter({ ...c, level: 5 });
        expect(rank(low, lore)).toBeUndefined();
        expect(isChoicePending(planRow(low, 'skillIncrease3'))).toBe(true);
        expect(rank(recalculateCharacter({ ...low, level: 9 }), lore)).toBe('trained');
    });

    it('scheda stampata: il grado del talento', () => {
        const c = sheet(9, [own()], { skillIncreases: { 5: lore, 7: lore } });
        expect(buildPrintPage1(c, 'en').skills.filter(s => s.isLore).map(s => s.rank)).toEqual(['trained']);
    });
});

describe('Classe Doppia, nei due ordini', () => {
    const dual = (first: string, second: string, extra: Partial<Character> = {}) => sheet(9, [entry('Bardic Lore', 1), entry('Gossip Lore', 4)], {
        variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName(second)!, ...extra,
    }, first);

    it.each([['Bard', 'Rogue'], ['Rogue', 'Bard']])('%s e %s: né offerte né alzate, nemmeno ai livelli pari della Canaglia', (first, second) => {
        const c = dual(first, second, { skillIncreases: { 5: 'Bardic Lore', 7: 'Gossip Lore' } });
        expect([rank(c, 'Bardic Lore'), rank(c, 'Gossip Lore')]).toEqual(['trained', 'trained']);
        for (const level of [2, 3, 4, 5, 9]) {
            expect(offered(c, level)).not.toContain('Bardic Lore');
            expect(offered(c, level)).not.toContain('Gossip Lore');
        }
        expect([planRow(c, 'skillIncrease5'), planRow(c, 'skillIncrease7')].every(isChoicePending)).toBe(true);
    });
});

describe('le altre Sapienze restano com\'erano', () => {
    // Salgono da sole a 3, 7 e 15: l'aumento salvato non è vietato e la casella resta piena
    it('Sapienza Esoterica e dei Non Morti: nessun divieto nel testo, casella e grado come prima', () => {
        for (const [className, lore] of [['Thaumaturge', 'Esoteric Lore'], ['Necromancer', 'Undead Lore']]) {
            const c = sheet(7, [], { skillIncreases: { 5: lore } }, className);
            expect([rank(c, lore), planRow(c, 'skillIncrease5').value, printed(c, 5)], lore).toEqual(['master', lore, lore]);
        }
    });

    it('Sapienza della Guerra dalla Dedizione del Comandante: offerta e alzata', () => {
        const c = sheet(5, [entry('Commander Dedication', 2)], { skillIncreases: { 5: 'Warfare Lore' } });
        expect(offered(c, 5)).toContain('Warfare Lore');
        expect([rank(c, 'Warfare Lore'), planRow(c, 'skillIncrease5').value]).toEqual(['expert', 'Warfare Lore']);
    });

    // Una Sapienza qualsiasi può chiamarsi così anche senza il talento: è una sottocategoria normale
    const goka = backgrounds.find(b => backgroundHasFreeLoreChoice((b as { description?: string }).description, (b as { loreOptions?: string[] }).loreOptions))!;
    const folk = { backgroundId: goka.id, backgroundLoreChoice: 'Folktales Lore' };
    it('«Folktales Lore» dal background, senza il talento del Folklorista, sale con gli aumenti', () => {
        const c = sheet(7, [], { ...folk, skillIncreases: { 5: 'folktales lore', 7: 'Folktales Lore' } });
        expect([offered(c, 5), offered(c, 7)].every(names => names.includes('Folktales Lore'))).toBe(true);
        expect([rank(c, 'Folktales Lore'), planRow(c, 'skillIncrease7').value, printed(c, 7)]).toEqual(['master', 'Folktales Lore', 'Folktales Lore']);
        expect(isChoicePending(planRow(c, 'skillIncrease5'))).toBe(false);
    });

    it('col talento preso dopo diventa quella speciale: l\'aumento già speso non vale più, anche riaprendo il suo livello', () => {
        const feats = [entry('Folktales Lore', 8)];
        const c = sheet(7, feats, { ...folk, skillIncreases: { 5: 'Folktales Lore', 7: 'Folktales Lore' } });
        expect([rank(c, 'Folktales Lore'), planRow(c, 'skillIncrease7').value]).toEqual(['master', 'Folktales Lore']);
        const up = recalculateCharacter({ ...c, level: 8 });
        expect(rank(up, 'Folktales Lore')).toBe('trained');
        expect(offered(up, 7)).not.toContain('Folktales Lore');
        expect([isChoicePending(planRow(up, 'skillIncrease7')), printed(up, 7)]).toEqual([true, '']);
        expect(rank(recalculateCharacter({ ...up, level: 7 }), 'Folktales Lore')).toBe('master');
    });
});

// Loremaster: «legendary proficiency in a skill used to Decipher Writing». Natura non lo è (Player Core p. 228)
it('Maestro di Sapienza: Natura leggendaria non la porta a esperto', () => {
    const c = sheet(15, [entry('Loremaster Dedication', 2)], { manualSkillTraining: ['Nature'], skillIncreases: { 3: 'Nature', 7: 'Nature', 15: 'Nature' } });
    expect([rank(c, 'Nature'), rank(c, 'Loremaster Lore')]).toEqual(['legendary', 'trained']);
});

describe('gli altri mezzi che alzano un grado a scelta', () => {
    const options = (c: Character, featName: string, flag: string) =>
        getChoiceOptions(parseFeatChoices(feat(featName)).find(x => x.flag === flag)!, c);

    it('Skill Mastery, Mortal Possibility e Officer\'s Education non la offrono; Assurance sì (non alza il grado)', () => {
        const c = sheet(8, [entry('Bardic Lore', 1)], {}, 'Bard');
        for (const [name, flag] of [['Skill Mastery', 'skillMaster'], ['Skill Mastery', 'skillExpert'], ['Mortal Possibility', 'mortalPossibility'], ['Officer\'s Education', 'expertSkill']]) {
            expect(options(c, name, flag), `${name} ${flag}`).not.toContain('Bardic Lore');
        }
        expect(options(c, 'Assurance', 'assurance')).toContain('Bardic Lore');
    });

    it('Hellknight Preferment: non è fra le abilità addestrate da portare a esperto, e una salvata è da rifare', () => {
        const build = (picks?: string[]) => sheet(6, [entry('Bardic Lore', 1), entry('Hellknight Preferment', 6, { choices: picks })],
            { manualSkillTraining: ['Intimidation', 'Stealth'], skillIncreases: { 3: 'Intimidation' } }, 'Bard');
        const slot = (c: Character) => getFeatPlanChoices(c, labels).find(s => s.id.endsWith('grantPick_0'))!;
        expect(slot(build()).options.map(o => o.value)).toContain('Stealth');
        expect(slot(build()).options.map(o => o.value)).not.toContain('Bardic Lore');
        const saved = build(['Bardic Lore']);
        expect(slot(saved).value).toBe('');
        expect(slot(saved).stalePick?.label).toBe('Bardic Lore');
        expect(saved.feats.find(f => f.level === 6)?.choices).toEqual(['Bardic Lore']);
        expect(rank(saved, 'Bardic Lore')).toBe('trained');
    });

    it('Sapienza Aggiuntiva già salvata su una di loro: la casella è da rifare e la scelta resta salvata', () => {
        const extra = entry('Additional Lore', 3, { source: 'general', slotType: 'general', choices: ['Gossip Lore'] });
        const box = (c: Character) => getFeatPlanChoices(c, labels).find(s => s.parentId.startsWith('feat-') && s.text)!;
        expect(box(sheet(7, [extra])).value).toBe('Gossip Lore');
        const c = sheet(7, [extra, entry('Gossip Lore', 4)]);
        expect([box(c).value, box(c).stalePick?.reason]).toEqual(['', 'unavailable']);
        expect(c.feats.find(f => f.level === 3)?.choices).toEqual(['Gossip Lore']);
    });
});

describe('giro di critica', () => {
    const boxOf = (c: Character, suffix: string) => getFeatPlanChoices(c, labels).find(s => s.id.endsWith(suffix))!;

    it('Skill Mastery e Officer\'s Expertise salvati su una di loro: casella da rifare, scelta conservata, grado fermo', () => {
        const c = sheet(12, [entry('Bardic Lore', 1), entry('Skill Mastery', 8, { choices: ['Bardic Lore', 'Occultism'] })],
            { manualSkillTraining: ['Occultism', 'Stealth'], skillIncreases: { 3: 'Occultism' } }, 'Bard');
        expect([boxOf(c, '-skillMaster').value, boxOf(c, '-skillMaster').stalePick?.label]).toEqual(['', 'Bardic Lore']);
        expect(boxOf(c, '-skillExpert').value).toBe('Occultism');
        expect([rank(c, 'Bardic Lore'), c.feats.find(f => f.level === 8)?.choices?.[0]]).toEqual(['trained', 'Bardic Lore']);

        // Officer's Expertise è dell'archetipo: richiede la Dedizione del Comandante, che un Comandante non può prendere
        const officer = sheet(12, [entry('Bardic Lore', 1), entry('Officer\'s Expertise', 12, { choices: ['bardic'] }), entry('Commander Dedication', 2)], { skillIncreases: { 5: 'Warfare Lore' } });
        expect([boxOf(officer, 'grantPick_0').value, rank(officer, 'Bardic Lore')]).toEqual(['', 'trained']);
        const chosen = boxOf(officer, 'grantPick_0').select(officer, 'Sailing Lore');
        expect([boxOf(chosen, 'grantPick_0').value, rank(chosen, 'Sailing Lore'), rank(chosen, 'Bardic Lore')]).toEqual(['Sailing Lore', 'trained', 'trained']);
    });

    it('caselle sopra il livello attuale: valutate sulla scheda che ci arriva', () => {
        const c = sheet(3, [entry('Gossip Lore', 4)], { skillIncreases: { 3: 'Gossip Lore', 9: 'Gossip Lore' }, extraSkillIncreases: { 9: 1 }, extraSkillIncreaseChoices: { 9: ['Gossip Lore'] } });
        expect([offered(c, 3), offered(c, 9)].some(names => names.includes('Gossip Lore'))).toBe(false);
        expect(['skillIncrease3', 'skillIncrease9', 'extraSkillIncrease9-0'].map(id => planRow(c, id).value)).toEqual(['', '', '']);
    });

    it('talento in una casella di Archetipo Gratuito spenta: non c\'è Sapienza e l\'aumento non vale; riaccesa, torna il grado del talento', () => {
        const variant = (freeArchetype: boolean) => ({ ...createEmptyCharacter().variantRules, freeArchetype });
        const c = sheet(9, [entry('Dandy Dedication', 2, { slotType: 'archetype' }), entry('Gossip Lore', 4, { slotType: 'archetype' })],
            { variantRules: variant(true), skillIncreases: { 5: 'Gossip Lore' } });
        expect(rank(c, 'Gossip Lore')).toBe('trained');
        const off = recalculateCharacter({ ...c, variantRules: variant(false) });
        expect([rank(off, 'Gossip Lore'), planRow(off, 'skillIncrease5').value]).toEqual([undefined, '']);
        expect(rank(recalculateCharacter({ ...off, variantRules: variant(true) }), 'Gossip Lore')).toBe('trained');
    });

    it('la stessa Sapienza anche dal background: una riga sola, al grado del talento', () => {
        const free = backgrounds.find(b => (b as { name: string }).name === 'Gossip')!;
        for (const saved of ['Gossip Lore', 'gossip', 'Gossip lore']) {
            const c = sheet(20, [entry('Gossip Lore', 4)], { backgroundId: free.id, backgroundLoreChoice: saved, skillIncreases: { 5: 'Gossip Lore' } });
            expect(c.skills.filter(s => /gossip/i.test(s.name)).map(s => s.proficiency), saved).toEqual(['trained']);
        }
    });

    it('talento nelle caselle della seconda classe: vale finché la Classe Doppia è accesa', () => {
        const variant = (dualClass: boolean) => ({ ...createEmptyCharacter().variantRules, dualClass });
        const c = sheet(9, [entry('Bardic Lore', 1, { slotType: 'secondClass' })],
            { variantRules: variant(true), secondaryClassId: getClassIdByName('Bard')!, skillIncreases: { 5: 'Bardic Lore' } }, 'Rogue');
        expect([rank(c, 'Bardic Lore'), offered(c, 7).includes('Bardic Lore'), planRow(c, 'skillIncrease5').value]).toEqual(['trained', false, '']);
        const off = recalculateCharacter({ ...c, variantRules: variant(false) });
        expect([rank(off, 'Bardic Lore'), planRow(off, 'skillIncrease5').value]).toEqual([undefined, '']);
    });

    it('retaggio che porta una Sapienza a scelta a esperto (Lorekeeper Shisk, 5°): col talento resta al grado del talento', () => {
        const shisk = { heritageId: getHeritages().find(h => h.name === 'Lorekeeper Shisk')!.id, heritageGrantPicks: ['Folktales Lore', 'Nature'] };
        expect(rank(sheet(5, [], shisk), 'Folktales Lore')).toBe('expert');
        expect(rank(sheet(5, [entry('Folktales Lore', 4)], shisk), 'Folktales Lore')).toBe('trained');
    });

    it('stesso talento due volte (slug e _id): una riga, grado del talento, aumento non valido', () => {
        const c = sheet(9, [entry('Bardic Lore', 1), entry('Bardic Lore', 2, { featId: 'bardic-lore' })], { skillIncreases: { 5: 'Bardic Lore' } }, 'Bard');
        expect(c.skills.filter(s => s.name === 'Bardic Lore').map(s => s.proficiency)).toEqual(['trained']);
        expect(planRow(c, 'skillIncrease5').value).toBe('');
    });

    it('salvata e riaperta (JSON) e ricalcolata due volte: stesso esito', () => {
        const c = sheet(17, [entry('Bardic Lore', 1)], { manualSkillTraining: ['Occultism'], skillIncreases: { 3: 'Occultism', 5: 'Bardic Lore', 7: 'Occultism', 15: 'Occultism' } }, 'Bard');
        const again = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
        expect([rank(c, 'Bardic Lore'), rank(again, 'Bardic Lore'), again.skillIncreases[5]]).toEqual(['expert', 'expert', 'Bardic Lore']);
        expect(isChoicePending(planRow(again, 'skillIncrease5'))).toBe(true);
    });
});

describe('correttivo: i nomi (A2)', () => {
    const NAMES: Array<[string, string]> = [
        ...['Sapienza Bardica', 'Sapienza dei Bardi', 'Sapienza (Bardica)', 'Bardica Lore', 'Bardica', 'conoscenza bardica', 'Tradizione Bardica', 'bardic-lore']
            .map((typed): [string, string] => ['Bardic Lore', typed]),
        ['Gossip Lore', 'gossip-lore'], ['Gossip Lore', 'Sapienza dei Pettegolezzi'],
        ['Folktales Lore', 'folktales-lore'], ['Folktales Lore', 'Sapienza delle Leggende Popolari'],
        ['Loremaster Dedication', 'loremaster-lore'], ['Loremaster Dedication', 'Sapienza del Maestro di Sapere'],
        ['Wild Mimic Dedication', 'wild-mimic-lore'], ['Wild Mimic Dedication', 'Sapienza dell\'Imitatore Selvaggio'],
        // il nome di prima dei manuali italiani (2026-12-22), salvato in una scheda
        ['Wild Mimic Dedication', 'Sapienza del Mimo Selvaggio'],
    ];
    const loreRows = (c: Character) => c.skills.filter(s => /lore|sapienza|conoscenza|bardica/i.test(s.name)).map(s => s.proficiency);

    it.each(NAMES)('%s: «%s» scritta in Sapienza Aggiuntiva è la stessa, casella da rifare', (featName, typed) => {
        const extra = entry('Additional Lore', 3, { source: 'general', slotType: 'general', choices: [typed] });
        const c = sheet(7, [entry(featName, 2), extra]);
        expect(loreRows(c)).toEqual(['trained']);
        const box = getFeatPlanChoices(c, labels).find(s => s.text)!;
        expect([box.value, box.stalePick?.reason]).toEqual(['', 'unavailable']);
        expect(c.feats.find(f => f.level === 3)?.choices).toEqual([typed]);
    });

    it.each(NAMES)('%s: aumento salvato come «%s» senza effetto, da completare nel piano e in stampa', (featName, typed) => {
        const c = sheet(7, [entry(featName, 2)], { skillIncreases: { 5: typed } });
        expect(loreRows(c)).toEqual(['trained']);
        expect([isChoicePending(planRow(c, 'skillIncrease5')), printed(c, 5), c.skillIncreases[5]]).toEqual([true, '', typed]);
    });

    // Senza il talento è una Sapienza normale: piano, stampa e grado dicono la stessa cosa anche con questi nomi
    it.each(NAMES)('%s: senza il talento, addestrata dal background, l\'aumento «%s» la alza', (featName, typed) => {
        const lore = FIXED.find(([name]) => name === featName)![1];
        const free = backgrounds.find(b => backgroundHasFreeLoreChoice((b as { description?: string }).description, (b as { loreOptions?: string[] }).loreOptions))!;
        const c = sheet(5, [], { backgroundId: free.id, backgroundLoreChoice: lore, skillIncreases: { 5: typed } });
        const counted = !isChoicePending(planRow(c, 'skillIncrease5'));
        // «Bardica» da sola non dice di essere una Sapienza: nessun effetto, e la casella non risulta fatta
        const raised = typed !== 'Bardica';
        expect([rank(c, lore), counted, printed(c, 5) !== '']).toEqual([raised ? 'expert' : 'trained', raised, raised]);
    });
});

describe('correttivo: posto da Intelligenza (A3)', () => {
    const smart = (level: number, featLevel: number | undefined, picks: Record<number, string[]>, className = 'Fighter') => sheet(level,
        featLevel ? [entry('Gossip Lore', featLevel)] : [], {
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, free: ['int'], levelUp: { 5: ['int', 'str', 'dex', 'con'], 10: ['int', 'str', 'dex', 'con'] } } as Character['abilityBoosts'],
            abilityBaseScores: { str: 10, dex: 10, con: 10, int: 14, wis: 10, cha: 10 } as Character['abilityBaseScores'], intBonusSkills: picks,
        }, className);
    const row = (c: Character, level = 5) => planRow(c, `intBonusSkills${level}`);

    it.each([4, 6])('Pettegolezzi scelta al 5°, talento al %s°: posto da completare, scelta salvata', featLevel => {
        for (const saved of ['Gossip Lore', 'gossip lore', 'Pettegolezzi Lore', 'gossip-lore']) {
            const c = smart(6, featLevel, { 5: [saved] });
            expect(row(c), saved).toBeDefined();
            expect(isChoicePending(row(c)), saved).toBe(true);
            expect([c.intBonusSkills?.[5], rank(c, 'Gossip Lore')]).toEqual([[saved], 'trained']);
            expect(getIntBonusPickCollisions(c, 5), saved).toEqual(['gossip lore']);
            expect(getIntBonusUnavailableSkills(c, 5).has('gossip lore')).toBe(true);
        }
    });

    it('senza il talento, o sotto il suo livello, il posto resta pieno', () => {
        for (const c of [smart(6, undefined, { 5: ['Gossip Lore'] }), smart(5, 6, { 5: ['Gossip Lore'] })]) {
            expect([isChoicePending(row(c)), rank(c, 'Gossip Lore')]).toEqual([false, 'trained']);
        }
        expect(isChoicePending(row(smart(6, 6, { 5: ['Sailing Lore'] })))).toBe(false);
    });

    it('casella sopra il livello attuale: valutata sulla scheda che ci arriva', () => {
        expect(row(smart(3, 4, { 5: ['Gossip Lore'] })).invalidDuplicate).toBe(true);
    });
});

describe('correttivo: il Tomo (A4, A6)', () => {
    const tome = (level: number, feats: CharacterFeat[], tomeSkills: string[], extra: Partial<Character> = {}) => sheet(level, feats, {
        thaumaturgeImplements: { implements: ['tome'], adeptImplements: ['tome'], paragonImplement: 'tome', tomeSkills, esotericaPool: 0 } as Character['thaumaturgeImplements'], ...extra,
    }, 'Thaumaturge');

    it.each(FIXED.flatMap(([featName, lore, featLevel, skills]) => skills.map(skill => [featName, lore, featLevel, skill] as const)))(
        '%s: %s esperta solo per oggi (dal %s°, Tomo su %s), addestrata per i prerequisiti', (featName, lore, featLevel, skill) => {
            // La Dedizione del Dandy addestra Società, il grado che qui si misura: Gossip Lore sta in una casella Custom, che non la richiede
            const c = tome(20, [entry(featName, featLevel, featName === 'Gossip Lore' ? { customSlot: true } : {})], [skill]);
            expect([rank(c, skill), rank(c, lore)]).toEqual(['legendary', 'expert']);
            const permanent = withPermanentSkillRanks(c);
            // (il Taumaturgo è già addestrato in Arcano, Natura, Occultismo e Religione)
            expect([rank(permanent, skill), rank(permanent, lore)]).toEqual([['Society', 'Performance'].includes(skill) ? 'untrained' : 'trained', 'trained']);
        });

    it('Classe Doppia nei due ordini: stesso esito', () => {
        for (const [first, second] of [['Thaumaturge', 'Bard'], ['Bard', 'Thaumaturge']]) {
            const c = sheet(20, [entry('Bardic Lore', 1, first === 'Bard' ? {} : { slotType: 'secondClass' })], {
                variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName(second)!,
                thaumaturgeImplements: { implements: ['tome'], adeptImplements: ['tome'], paragonImplement: 'tome', tomeSkills: ['Occultism', 'Bardic Lore'] },
            }, first);
            expect(getTomeSkillRanks(c).map(r => r.skill), first).toEqual(['Occultism']);
            expect([rank(c, 'Bardic Lore'), rank(withPermanentSkillRanks(c), 'Bardic Lore')], first).toEqual(['expert', 'trained']);
        }
    });

    it('leggendaria per davvero: esperta anche nella vista permanente', () => {
        const c = tome(20, [entry('Gossip Lore', 4)], ['Society'], { manualSkillTraining: ['Society'], skillIncreases: { 3: 'Society', 7: 'Society', 15: 'Society' } });
        expect([rank(c, 'Gossip Lore'), rank(withPermanentSkillRanks(c), 'Gossip Lore')]).toEqual(['expert', 'expert']);
    });

    it('il Tomo su una di loro non dà e non annuncia nessun grado; senza il talento sì', () => {
        for (const name of ['Gossip Lore', 'gossip lore', 'Pettegolezzi Lore']) {
            const c = tome(9, [entry('Gossip Lore', 4)], [name, 'Athletics']);
            expect(getTomeSkillRanks(c).map(r => r.skill), name).toEqual(['Athletics']);
            expect([rank(c, 'Gossip Lore'), c.thaumaturgeImplements?.tomeSkills]).toEqual(['trained', [name, 'Athletics']]);
        }
        const free = backgrounds.find(b => backgroundHasFreeLoreChoice((b as { description?: string }).description, (b as { loreOptions?: string[] }).loreOptions))!;
        const plain = tome(9, [entry('Gossip Lore', 10)], ['Gossip Lore'], { backgroundId: free.id, backgroundLoreChoice: 'Gossip Lore' });
        expect([getTomeSkillRanks(plain).length, rank(plain, 'Gossip Lore')]).toEqual([1, 'master']);
    });
});

describe('correttivo: Sapienze scelte all\'origine (A5)', () => {
    const box = (c: Character, id: string) => getFeaturePlanChoices(c, labels).find(s => s.id === id)!;
    const shisk = (picks: string[]) => ({ heritageId: getHeritages().find(h => h.name === 'Lorekeeper Shisk')!.id, heritageGrantPicks: picks });
    /** La casella con e senza il talento, il valore da rifare, una scelta nuova */
    const check = (id: string, saved: string, build: (feats: CharacterFeat[], level: number) => Character) => {
        const folk = [entry('Folktales Lore', 4)];
        expect(box(build([], 5), id).value).toBe(saved);
        expect(box(build(folk, 3), id).value).toBe(saved);
        const c = build(folk, 5);
        const slot = box(c, id);
        expect([slot.value, slot.stalePick], id).toEqual(['', { label: 'Folktales Lore', reason: 'unavailable' }]);
        expect(isPlanChoiceRequired(slot, 5)).toBe(true);
        expect(slot.options.map(o => o.value)).not.toContain('Folktales Lore');
        expect(rank(c, 'Folktales Lore')).toBe('trained');
        const chosen = slot.select(c, 'Sailing Lore');
        expect([box(chosen, id).value, box(chosen, id).stalePick]).toEqual(['Sailing Lore', undefined]);
        expect(rank(chosen, 'Folktales Lore')).toBe('trained');
        return c;
    };

    it.each(['Folktales Lore', 'folktales lore', 'Sapienza (Leggende Popolari)'])('retaggio (Lorekeeper Shisk), «%s»', saved => {
        const id = getFeaturePlanChoices(sheet(5, [], shisk(['Folktales Lore', 'Nature'])), labels).find(s => s.id.startsWith('heritage-grant') && s.text)!.id;
        const c = check(id, saved, (feats, level) => sheet(level, feats, shisk([saved, 'Nature'])));
        expect(c.heritageGrantPicks).toEqual([saved, 'Nature']);
        expect(getFeaturePlanChoices(c, labels).filter(s => s.id.startsWith('heritage-grant')).map(s => s.value).sort()).toEqual(['', 'Nature']);
    });

    it('background con una Sapienza a scelta', () => {
        const found = backgrounds.map(b => ({ backgroundId: b.id, backgroundLoreChoice: 'Folktales Lore' }))
            .filter(b => box(sheet(1, [], b), 'background-lore')?.text);
        expect(found.length).toBeGreaterThan(0);
        for (const b of found.slice(0, 6)) check('background-lore', 'Folktales Lore', (feats, level) => sheet(level, feats, b));
    });

    it('giunzione del Cineta con una Sapienza al posto dell\'abilità già addestrata', () => {
        const gate = getSpecializationsForClass(getClassIdByName('Kineticist')!)[0].options.find(g => getKineticistElementFromGateId(g.id) === 'air')!.id;
        const build = (feats: CharacterFeat[], skillChoice: string) => sheet(6, feats, {
            classSpecializationId: gate, manualSkillTraining: ['Stealth'],
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_skill_junction'], skillChoice } } as Character['kineticistJunctions'],
        }, 'Kineticist');
        const slot = (c: Character) => getKineticistPlanChoices(c, labels).find(s => s.id.endsWith('-lore'))!;
        expect(slot(build([], 'Lore: Gossip')).value).toBe('Gossip');
        const c = build([entry('Gossip Lore', 4)], 'Lore: Gossip');
        expect([slot(c).value, slot(c).stalePick, isPlanChoiceRequired(slot(c), 6)]).toEqual(['', { label: 'Gossip Lore', reason: 'unavailable' }, true]);
        expect([rank(c, 'Gossip Lore'), c.kineticistJunctions?.[5]?.skillChoice]).toEqual(['trained', 'Lore: Gossip']);
        expect(slot(slot(c).select(c, 'Sailing')).value).toBe('Sailing');
    });

    it('mistero dell\'Oracolo con una Sapienza a scelta', () => {
        const mystery = getAllMysteries().find(m => m.loreOfChoice)!;
        check('oracle-mystery-lore', 'Folktales Lore', (feats, level) => sheet(level, feats, { classSpecializationId: mystery.id, oracleMysteryLore: 'Folktales Lore' }, 'Oracle'));
    });

    it('Dedizione dell\'Oracolo col mistero della Sapienza', () => {
        const mystery = getOracleMysteryFeatures().find(m => getMysteryById(m.slug)?.loreOfChoice)!;
        const own = entry('Oracle Dedication', 2, { choices: [mystery.id], choiceMap: { mystery: mystery.id, mysteryLore: 'Folktales Lore' } });
        const slot = (feats: CharacterFeat[]) => getFeatPlanChoices(sheet(5, feats), labels).find(s => s.id.endsWith('-mysteryLore'))!;
        expect(slot([own]).value).toBe('Folktales Lore');
        expect([slot([own, entry('Folktales Lore', 4)]).value, slot([own, entry('Folktales Lore', 4)]).stalePick?.reason]).toEqual(['', 'unavailable']);
    });
});

it('dalla finestra: un altro aumento sostituisce quello che non vale, le altre caselle non cambiano', () => {
    const c = sheet(9, [entry('Gossip Lore', 4)], { skillIncreases: { 5: 'Gossip Lore' }, extraSkillIncreases: { 9: 2 }, extraSkillIncreaseChoices: { 9: ['Gossip Lore', 'Stealth'] } });
    const standard = applySkillIncrease(c, 5, 'Athletics');
    expect([standard.skillIncreases[5], rank(standard, 'Athletics'), isChoicePending(planRow(standard, 'skillIncrease5'))]).toEqual(['Athletics', 'trained', false]);
    const extra = applyExtraSkillIncrease(standard, 9, 0, 'Athletics');
    expect([extra.extraSkillIncreaseChoices?.[9], rank(extra, 'Athletics')]).toEqual([['Athletics', 'Stealth'], 'expert']);
});
