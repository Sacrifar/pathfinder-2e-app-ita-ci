/** L2 del banco: addestramento e aumenti di abilità come funzioni (offerta e applicazione), su schede vere di scripts/qa/fixtures */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import {
    applyExtraSkillIncrease, applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getMaxProficiency,
    getInitialSkillTrainingPicks, getNextProficiency, getSavedSkillIncrease, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained,
    toggleSkillPick,
} from './skillActions';
import { backgrounds, skills as allSkills } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatById } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoiceParsing';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const rankOf = (character: Character, name: string) => RANKS.indexOf(character.skills.find(s => s.name === name)?.proficiency ?? 'untrained');

describe('abilità addestrate', () => {
    /** Un'offerta nuova per ogni prova: contiene array e un Set che le prove potrebbero cambiare */
    const makeOffer = (sheet: Character = fixture('Q19b-investigatore-L9')) => getSkillTrainingOffer(sheet);

    it('quelle di classe e background risultano già addestrate e non si scelgono', () => {
        const offer = makeOffer();
        expect(offer.autoTrainedSkills.map(s => s.toLowerCase())).toContain('society');
        expect(isSkillAlreadyTrained(offer, 'Society', false)).toBe(true);
        expect(isSkillAlreadyTrained(offer, 'Performance', false)).toBe(false);
    });

    it('il background concede le sue abilità (Scout: Sopravvivenza), non scelte e addestrate in scheda', () => {
        const scout = backgrounds.find(b => b.name === 'Scout')!;
        // Sopravvivenza non deve arrivare da nessun'altra parte: né da un aumento di abilità né dall'Intelligenza né da un grado già in scheda
        const base = fixture('Q19b-investigatore-L9');
        const notSurvival = (name: string) => name.toLowerCase() !== 'survival';
        const sheet: Character = {
            ...base, backgroundId: scout.id, manualSkillTraining: [],
            skillIncreases: Object.fromEntries(Object.entries(base.skillIncreases ?? {}).filter(([, name]) => notSurvival(name))),
            intBonusSkills: Object.fromEntries(Object.entries(base.intBonusSkills ?? {}).map(([level, names]) => [level, names.filter(notSurvival)])),
            skills: base.skills.map(s => s.name === 'Survival' ? { ...s, proficiency: 'untrained' as const } : s),
        };
        const offer = makeOffer(sheet);
        expect(offer.backgroundSkills).toContain('survival');
        expect(isSkillAlreadyTrained(offer, 'Survival', false)).toBe(true);
        // (che toggleSkillPick non guardi le abilità del background, a differenza del pulsante, è un difetto già nel codice di prima:
        // la prova non lo fissa; lotto bug-banco-2)
        const built = buildSkillTraining(offer, ['Deception']);
        expect(built.skills.find(s => s.name === 'Survival')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
        // applicata alla scheda e ricalcolata: la concessione del background c'è davvero (e con un altro background, senza, non c'è)
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(rankOf(applied, 'Survival')).toBe(1);
        // il ricalcolo concede il grado anche se la scelta passata ha Sopravvivenza non addestrata: viene dal background, non da `skills`
        const unset = built.skills.map(s => s.name === 'Survival' ? { ...s, proficiency: 'untrained' as const } : s);
        expect(rankOf(applySkillTraining(sheet, unset, built.manualSkillTraining, built.classSkillChoice), 'Survival')).toBe(1);
        const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
        const without = { ...sheet, backgroundId: acolyte.id };
        const withoutBuilt = buildSkillTraining(makeOffer(without), ['Deception']);
        expect(rankOf(applySkillTraining(without, withoutBuilt.skills, withoutBuilt.manualSkillTraining, withoutBuilt.classSkillChoice), 'Survival')).toBe(0);
    });

    it('oltre i posti non si aggiunge; una scelta già fatta si toglie', () => {
        const offer = makeOffer();
        const full = Array.from({ length: offer.totalSlots }, (_, i) => `x${i}`);
        expect(toggleSkillPick(offer, full, 'Deception')).toEqual(full);
        expect(toggleSkillPick(offer, ['Deception'], 'Deception')).toEqual([]);
    });

    it('conserva Natura nella terza casella quando si riempie e si svuota la prima', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), manualSkillTraining: ['', '', 'Nature'] });
        const offer = makeOffer(sheet);
        expect(offer.initialPicks.slice(0, 3)).toEqual(['', '', 'Nature']);
        const added = toggleSkillPick(offer, frozen(offer.initialPicks), 'Arcana');
        expect(buildSkillTraining(offer, added).manualSkillTraining).toEqual(['Arcana', '', 'Nature']);
        const cleared = toggleSkillPick(offer, frozen(added), 'Arcana');
        const built = buildSkillTraining(offer, cleared);
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(applied.manualSkillTraining).toEqual(['', '', 'Nature']);
        expect(rankOf(applied, 'Nature')).toBeGreaterThan(0);
    });

    it('la prima scelta oltre il limite occupa il posto liberato senza spostare le altre', () => {
        const offer = { ...makeOffer(), totalSlots: 2 };
        const picks = frozen(['Arcana', 'Nature', 'Deception', 'Performance']);
        const next = toggleSkillPick(offer, picks, 'Arcana');
        expect(buildSkillTraining(offer, next).manualSkillTraining).toEqual(['Deception', 'Nature', 'Performance']);
        expect(toggleSkillPick(offer, next, 'Deception')).toEqual(['Performance', 'Nature']);
        expect(toggleSkillPick(offer, picks, 'Deception')).toEqual(['Arcana', 'Nature', 'Performance']);
    });

    it('«Applica»: addestrate le scelte e le gratuite, la scelta finisce in manualSkillTraining', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const picked = ['Deception'];
        const built = buildSkillTraining(makeOffer(), picked);
        // la scelta costruita non dipende dall'elenco passato: cambiare questo dopo non cambia quella
        picked.push('Stealth');
        expect(built.manualSkillTraining).toEqual(['Deception']);
        expect(built.manualSkillTraining).not.toBe(picked);
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Society')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Performance')?.proficiency).toBe('untrained');
        expect(built.classSkillChoice).toBeUndefined();
        const result = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(result.manualSkillTraining).toEqual(['Deception']);
        expect(result.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
    });

    it('l\'offerta restituita è una copia: modificarla non cambia le offerte successive né i dati', () => {
        const sheet = fixture('DC2-guerriero-mago-L5');
        const clean = makeOffer(sheet);
        const expected = JSON.parse(JSON.stringify({ ...clean, otherTrainedSkills: [...clean.otherTrainedSkills] }));
        const spoiled = makeOffer(sheet);
        // i dati sono condivisi (isolate: false): se un riferimento tornasse, si rimettono a posto anche quando la prova è rossa
        const originals = Object.values(spoiled).map(value => Array.isArray(value) ? [...value] : value instanceof Set ? [...value] : undefined);
        try {
            for (const value of Object.values(spoiled)) {
                if (Array.isArray(value)) { value.push('x'); value.reverse(); value.length = 0; }
                if (value instanceof Set) value.clear();
            }
            const again = makeOffer(sheet);
            expect(JSON.parse(JSON.stringify({ ...again, otherTrainedSkills: [...again.otherTrainedSkills] }))).toEqual(expected);
        } finally {
            Object.values(spoiled).forEach((value, i) => {
                const original = originals[i];
                if (!original) return;
                if (Array.isArray(value)) { value.length = 0; value.push(...original); }
                else if (value instanceof Set) { value.clear(); original.forEach(item => value.add(item)); }
            });
        }
    });

    it('rilievo L2-3: tolta una scelta poi aumentata ai livelli dopo, si può riprendere (gli aumenti successivi non addestrano al 1°)', () => {
        // L'investigatore ha Furtività fra le scelte del 1° e la porta a Esperto al 4° e a Maestro all'8°
        const sheet = fixture('Q19b-investigatore-L9');
        expect(sheet.manualSkillTraining).toContain('Stealth');
        const before = rankOf(recalculateCharacter(sheet), 'Stealth');
        expect(before).toBe(3);
        const picks = getInitialSkillTrainingPicks(sheet);
        const without = toggleSkillPick(getSkillTrainingOffer(sheet, picks), picks, 'Stealth');
        expect(without.filter(Boolean)).not.toContain('Stealth');
        // tolta, Furtività non risulta «già addestrata»: il pulsante resta attivo e la si riprende
        const offer = getSkillTrainingOffer(sheet, without);
        expect(isSkillAlreadyTrained(offer, 'Stealth', false)).toBe(false);
        const again = toggleSkillPick(offer, without, 'Stealth');
        const built = buildSkillTraining(getSkillTrainingOffer(sheet, again), again);
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(rankOf(applied, 'Stealth')).toBe(before);
    });

    it('rilievo L2-13: la scelta di abilità della classe di prima non blocca la classe nuova (Animista con Natura → Guerriero)', () => {
        const fighter = getClassIdByName('Fighter')!;
        const sheet = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter, level: 1, classSkillChoice: 'nature', abilityBaseScores: { int: 12 } });
        // il ricalcolo ignora Natura, fuori dalle opzioni del Guerriero
        expect(rankOf(sheet, 'Nature')).toBe(0);
        const offer = getSkillTrainingOffer(sheet);
        expect(isSkillAlreadyTrained(offer, 'Nature', false)).toBe(false);
        const picks = toggleSkillPick(offer, getInitialSkillTrainingPicks(sheet), 'Nature');
        expect(picks.filter(Boolean)).toEqual(['Nature']);
        const built = buildSkillTraining(getSkillTrainingOffer(sheet, picks), picks);
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(rankOf(applied, 'Nature')).toBe(1);
        // la scelta salvata della classe di prima resta (tornando all'Animista vale di nuovo): invariante del builder
        expect(applied.classSkillChoice).toBe('nature');
        // anche con una classe che non ha la scelta (Mago): «Applica» non la cancella e non addestra nulla
        const wizard = recalculateCharacter({ ...sheet, classId: getClassIdByName('Wizard')!, manualSkillTraining: [] });
        const wizardBuilt = buildSkillTraining(getSkillTrainingOffer(wizard), []);
        const wizardApplied = applySkillTraining(wizard, wizardBuilt.skills, wizardBuilt.manualSkillTraining, wizardBuilt.classSkillChoice);
        expect(wizardApplied.classSkillChoice).toBe('nature');
        expect(rankOf(wizardApplied, 'Nature')).toBe(0);
    });

    it('correttivo R4: l\'abilità sostitutiva di una Dedizione resa attiva da un aumento successivo resta occupata al 1°', () => {
        // Guerriero: Arcano dall'aumento del 3°, Dedizione del Mago al 4° già addestrato in Arcano, Medicina come sostitutiva
        const wizardDedication = getFeatById('wizard-dedication')!;
        const sheet = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, skillIncreases: { 3: 'Arcana', 5: 'Thievery' },
            feats: [{ featId: 'wizard-dedication', level: 4, source: 'class', slotType: 'class',
                choices: [...parseFeatChoices(wizardDedication).map(() => ''), 'Medicine'] }],
        } as Character);
        expect(rankOf(sheet, 'Medicine')).toBe(1);
        const offer = getSkillTrainingOffer(sheet);
        // Medicina la addestra la Dedizione: non si spende un posto del 1° per lei
        expect(isSkillAlreadyTrained(offer, 'Medicine', false)).toBe(true);
        // Furto lo addestra solo l'aumento del 5°: al 1° resta sceglibile (rilievo L2-3)
        expect(rankOf(sheet, 'Thievery')).toBe(1);
        expect(isSkillAlreadyTrained(offer, 'Thievery', false)).toBe(false);
        // correttivo 2: un aumento successivo della stessa Medicina (7°) non la libera, perché la addestra la Dedizione
        const raised = recalculateCharacter({ ...sheet, level: 7, skillIncreases: { ...sheet.skillIncreases, 7: 'Medicine' } });
        expect(rankOf(raised, 'Medicine')).toBe(2);
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(raised), 'Medicine', false)).toBe(true);
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(raised), 'Thievery', false)).toBe(false);
    });

    it('correttivo 3, R4: la sostitutiva di una Dedizione che chiede una scelta del 1° e un aumento insieme resta occupata', () => {
        // Mago: Acrobazia a mano al 1°, Atletica dall'aumento del 3°, Dedizione del Guerriero al 4° (già addestrato in entrambe:
        // un'abilità a scelta, qui Medicina)
        const fighterDedication = getFeatById('fighter-dedication')!;
        const wizard = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 1 } as Character);
        const picks = getSkillTrainingOffer(wizard).initialPicks.map(() => '');
        picks[0] = 'Acrobatics';
        const sheet = recalculateCharacter({
            ...wizard, level: 5, manualSkillTraining: picks, skillIncreases: { 3: 'Athletics' },
            feats: [{ featId: 'fighter-dedication', level: 4, source: 'class', slotType: 'class',
                choices: [...parseFeatChoices(fighterDedication).map(() => ''), 'Medicine'] }],
        } as Character);
        expect(rankOf(sheet, 'Acrobatics')).toBe(1);
        expect(rankOf(sheet, 'Athletics')).toBe(1);
        expect(rankOf(sheet, 'Medicine')).toBe(1);
        const offer = getSkillTrainingOffer(sheet);
        // Medicina la addestra la Dedizione: non si spende un posto del 1° per lei
        expect(isSkillAlreadyTrained(offer, 'Medicine', false)).toBe(true);
        // la scelta a mano resta deselezionabile; Atletica, addestrata solo dall'aumento del 3°, resta libera
        expect(isSkillAlreadyTrained(offer, 'Acrobatics', false)).toBe(false);
        expect(isSkillAlreadyTrained(offer, 'Athletics', false)).toBe(false);
        // togliendo Acrobazia nella finestra la Dedizione non concede più Medicina: torna libera
        const without = getSkillTrainingOffer(sheet, picks.map(() => ''));
        expect(isSkillAlreadyTrained(without, 'Medicine', false)).toBe(false);
    });

    describe('correttivo 4, R4: chi addestra l\'abilità, fra scelte a mano, aumenti (attivi, dormienti, sopra il livello) e Dedizioni', () => {
        const dedication = (id: string, level = 4) => ({ featId: id, level, source: 'class' as const, slotType: 'class' as const,
            choices: [...parseFeatChoices(getFeatById(id)!).map(() => ''), 'Medicine'] });
        const build = (className: string, extra: Partial<Character>) => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 5, ...extra,
        } as Character);
        const dual = (on: boolean) => ({ secondaryClassId: getClassIdByName('Rogue')!, variantRules: { ...createEmptyCharacter().variantRules!, dualClass: on } });
        const mage = [dedication('wizard-dedication')];
        const warrior = [dedication('fighter-dedication')];
        const cases: Array<{ name: string; sheet: () => Character; picks?: string[]; reserved?: string[]; free?: string[] }> = [
            { name: 'aumento attivo del 3° e Dedizione del Mago', reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => build('Fighter', { skillIncreases: { 3: 'Arcana' }, feats: mage }) },
            { name: 'aumento del 2° salvato da Ladro, poi Guerriero: dormiente', reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => recalculateCharacter({ ...build('Rogue', { skillIncreases: { 2: 'Medicine', 3: 'Arcana' } }),
                    classId: getClassIdByName('Fighter')!, feats: mage }) },
            { name: 'aumento del 2° del Ladro con Doppia Classe spenta: dormiente', reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => build('Fighter', { ...dual(false), skillIncreases: { 2: 'Medicine', 3: 'Arcana' }, feats: mage }) },
            { name: 'lo stesso con Doppia Classe accesa: Medicina la addestra l\'aumento', free: ['Medicine', 'Arcana'],
                sheet: () => build('Fighter', { ...dual(true), skillIncreases: { 2: 'Medicine', 3: 'Arcana' }, feats: mage }) },
            { name: 'aumento personalizzato senza più la casella: dormiente', reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => build('Fighter', { extraSkillIncreaseChoices: { 2: ['Medicine'] }, skillIncreases: { 3: 'Arcana' }, feats: mage }) },
            { name: 'aumento personalizzato con la casella: Medicina la addestra l\'aumento', free: ['Medicine', 'Arcana'],
                sheet: () => build('Fighter', { extraSkillIncreases: { 2: 1 }, extraSkillIncreaseChoices: { 2: ['Medicine'] },
                    skillIncreases: { 3: 'Arcana' }, feats: mage }) },
            { name: 'aumento di Medicina sopra il livello', reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => build('Fighter', { skillIncreases: { 3: 'Arcana', 7: 'Medicine' }, feats: mage }) },
            { name: 'Dedizione sopra il livello', free: ['Medicine', 'Arcana'],
                sheet: () => build('Fighter', { level: 3, skillIncreases: { 3: 'Arcana' }, feats: mage }) },
            { name: 'senza aumenti la Dedizione addestra Arcano', reserved: ['Arcana'], free: ['Medicine'],
                sheet: () => build('Fighter', { feats: mage }) },
            { name: 'Arcano a mano, aumentato al 3°: tolto, si può riprendere', picks: [''], reserved: ['Medicine'], free: ['Arcana'],
                sheet: () => build('Fighter', { manualSkillTraining: ['Arcana'], skillIncreases: { 3: 'Arcana' }, feats: mage }) },
            { name: 'scelta a mano più aumento attivo, Dedizione del Guerriero', reserved: ['Medicine'], free: ['Acrobatics', 'Athletics'],
                sheet: () => build('Wizard', { manualSkillTraining: ['Acrobatics'], skillIncreases: { 3: 'Athletics' }, feats: warrior }) },
            { name: 'scelta a mano più aumento dormiente: la Dedizione del Guerriero non concede Medicina', free: ['Medicine', 'Acrobatics', 'Athletics'],
                sheet: () => build('Wizard', { manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Athletics' }, feats: warrior }) },
            { name: 'scelta a mano più aumento, e Medicina in un aumento dormiente', reserved: ['Medicine'], free: ['Acrobatics', 'Athletics'],
                sheet: () => build('Wizard', { manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Medicine', 3: 'Athletics' }, feats: warrior }) },
        ];
        it.each(cases)('$name', ({ sheet, picks, reserved = [], free = [] }) => {
            const character = frozen(sheet());
            const offer = getSkillTrainingOffer(character, picks);
            const taken = [...reserved, ...free].filter(name => isSkillAlreadyTrained(offer, name, false));
            expect(taken).toEqual(reserved);
        });
    });

    it('correttivo R9: nel piano la scelta di abilità della classe di prima non risulta compilata; tornando alla classe si ritrova', () => {
        const labels = { t: (key: string) => key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        const box = (c: Character) => getFeaturePlanChoices(c, labels).find(s => s.id === 'class-skill');
        const fighter = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, classSkillChoice: 'nature' } as Character);
        const choice = box(fighter)!;
        expect(choice.value).toBe('');
        expect(choice.options.map(o => o.value)).not.toContain('nature');
        // il dato resta salvato e torna con l'Animista
        expect(fighter.classSkillChoice).toBe('nature');
        const animist = recalculateCharacter({ ...fighter, classId: getClassIdByName('Animist')! });
        expect(box(animist)?.value).toBe('nature');
    });

    it('rilievo L2-14: l\'abilità in più della sovrapposizione non blocca la scelta quando la sovrapposizione non c\'è più (Vindicator)', () => {
        const natureBg = backgrounds.find(b => b.trainedSkills.length === 1 && b.trainedSkills[0].toLowerCase() === 'nature')!;
        const ranger = (edge: string) => recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 1, backgroundId: natureBg.id,
            classSpecializationId: edge, skillIncreases: { 0: 'arcana' },
        } as Character);
        // con la sovrapposizione Arcano è gratuito e fisso
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(ranger('edge_precision')), 'Arcana', false)).toBe(true);
        // Vindicator: niente sovrapposizione, Arcano non è addestrato e si può scegliere
        const vind = ranger('edge_vindication');
        expect(rankOf(vind, 'Arcana')).toBe(0);
        const offer = getSkillTrainingOffer(vind);
        expect(isSkillAlreadyTrained(offer, 'Arcana', false)).toBe(false);
        const built = buildSkillTraining(offer, []);
        expect(built.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
    });

    it('correttivo R1: Arcano scelto a mano col bonus dormiente resta scelto dopo la riapertura e la seconda conferma', () => {
        const natureBg = backgrounds.find(b => b.trainedSkills.length === 1 && b.trainedSkills[0].toLowerCase() === 'nature')!;
        const vind = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 1, backgroundId: natureBg.id,
            classSpecializationId: 'edge_vindication', skillIncreases: { 0: 'arcana' }, abilityBaseScores: { int: 12 },
        } as Character);
        const confirm = (sheet: Character, picks: string[]) => {
            const built = buildSkillTraining(getSkillTrainingOffer(sheet, picks), picks);
            return applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        };
        const picks = toggleSkillPick(getSkillTrainingOffer(vind), getInitialSkillTrainingPicks(vind), 'Arcana');
        expect(picks.filter(Boolean)).toEqual(['Arcana']);
        const first = confirm(vind, picks);
        expect(first.manualSkillTraining).toEqual(['Arcana']);
        expect(rankOf(first, 'Arcana')).toBe(1);
        // riaperta come la scheda (salvata e caricata), la finestra la ritrova fra le scelte
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(first)));
        expect(getInitialSkillTrainingPicks(reopened)).toEqual(['Arcana']);
        // e una seconda conferma senza cambiare nulla la conserva; il bonus dormiente resta salvato
        const second = confirm(reopened, getInitialSkillTrainingPicks(reopened));
        expect(second.manualSkillTraining).toEqual(['Arcana']);
        expect(rankOf(second, 'Arcana')).toBe(1);
        expect(second.skillIncreases?.[0]).toBe('arcana');
    });
});

describe('aumenti di abilità', () => {
    it('il tetto del livello', () => {
        expect([3, 7, 15].map(getMaxProficiency)).toEqual(['expert', 'master', 'legendary']);
        expect(getNextProficiency('legendary')).toBeNull();
    });

    it('al 3° non si offre chi è già Esperto; al 7° sì', () => {
        const sheet = fixture('Q19b-investigatore-L9');
        const ranks = getSkillProficienciesBeforeIncrease(sheet, 7);
        const experts = ranks.filter(s => s.proficiency === 'expert').map(s => s.name);
        expect(experts.length).toBeGreaterThan(0);
        expect(getIncreasableSkills(ranks, 3).map(s => s.name)).not.toContain(experts[0]);
        expect(getIncreasableSkills(ranks, 7).map(s => s.name)).toContain(experts[0]);
        expect(getSkillRank(ranks, experts[0].toUpperCase())).toBe('expert');
    });

    /** Un'abilità offerta al livello, che nessun altro aumento della scheda tocca: il suo grado deve salire di uno */
    const untouched = (sheet: Character, level: number, extraIndex?: number) => {
        const used = new Set([...Object.values(sheet.skillIncreases ?? {}), ...Object.values(sheet.extraSkillIncreaseChoices ?? {}).flat()].map(s => s.toLowerCase()));
        const ranks = getSkillProficienciesBeforeIncrease(sheet, level, extraIndex);
        return getIncreasableSkills(ranks, level).filter(s => !used.has(s.name.toLowerCase()) && getSkillRank(ranks, s.name) !== 'untrained')[0].name;
    };

    it('aumento normale: la scheda salvata porta l\'abilità al grado successivo, senza toccare quella in ingresso', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const pick = untouched(sheet, 3);
        const result = applySkillIncrease(sheet, 3, pick);
        expect(result.skillIncreases?.[3]).toBe(pick);
        expect(rankOf(result, pick)).toBe(rankOf(sheet, pick) + 1);
        expect(sheet.skillIncreases?.[3]).not.toBe(pick);
    });

    it('aumento aggiunto a mano su una casella che esiste (due aumenti in più al 5°): il grado sale', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), extraSkillIncreases: { 5: 2 } });
        const pick = untouched(sheet, 5, 1);
        const result = applyExtraSkillIncrease(sheet, 5, 1, pick);
        expect(result.extraSkillIncreaseChoices?.[5]).toEqual(['', pick]);
        expect(rankOf(result, pick)).toBe(rankOf(sheet, pick) + 1);
        // anche la prima casella, scelta da sola, è un aumento
        expect(applyExtraSkillIncrease(sheet, 5, 0, pick).extraSkillIncreaseChoices?.[5]).toEqual([pick]);
        expect(rankOf(applyExtraSkillIncrease(sheet, 5, 0, pick), pick)).toBe(rankOf(sheet, pick) + 1);
    });

    it('due aumenti aggiunti a mano al 5°: compilarne uno non cancella l\'altro, in qualsiasi ordine', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), extraSkillIncreases: { 5: 2 } });
        const first = untouched(sheet, 5, 0);
        const withFirst = applyExtraSkillIncrease(sheet, 5, 0, first);
        const second = untouched(withFirst, 5, 1);
        expect(second).not.toBe(first);
        const both = applyExtraSkillIncrease(frozen(withFirst), 5, 1, second);
        expect(both.extraSkillIncreaseChoices?.[5]).toEqual([first, second]);
        // l'altro ordine: prima la seconda casella, poi la prima
        const withSecond = applyExtraSkillIncrease(sheet, 5, 1, second);
        expect(applyExtraSkillIncrease(frozen(withSecond), 5, 0, first).extraSkillIncreaseChoices?.[5]).toEqual([first, second]);
        // e cambiare la prima lascia la seconda
        const other = untouched(both, 5, 0);
        expect(applyExtraSkillIncrease(frozen(both), 5, 0, other).extraSkillIncreaseChoices?.[5]).toEqual([other, second]);
    });

    it('l\'aumento salvato si ritrova, anche nelle caselle aggiunte', () => {
        const sheet = { ...fixture('Q19b-investigatore-L9'), skillIncreases: { 3: 'Athletics' }, extraSkillIncreases: { 5: 2 }, extraSkillIncreaseChoices: { 5: ['', 'Stealth'] } };
        expect(getSavedSkillIncrease(sheet, 3)).toBe('Athletics');
        expect(getSavedSkillIncrease(sheet, 5, 1)).toBe('Stealth');
        expect(getSavedSkillIncrease(sheet, 5, 0)).toBeNull();
        expect(getSavedSkillIncrease(sheet, 7)).toBeNull();
    });

    it('rilievo L2-18: il grado temporaneo di Studi Flessibili non è il punto di partenza di un aumento né compare prima dell\'aumento', () => {
        const base = recalculateCharacter(fixture('Q19b-investigatore-L9'));
        // un'abilità mai addestrata nella scheda e che nessun aumento tocca
        const pick = base.skills.find(s => s.proficiency === 'untrained' && !s.name.toLowerCase().includes('lore'))!.name;
        // anche col talento salvato col suo _id di Foundry (correttivo R11)
        for (const featId of ['flexible-studies', '9bgl6qYWKHzqWZj0']) {
            const flexible = { featId, level: 1, source: 'class' as const, slotType: 'class' as const, choiceMap: { flexibleStudies: pick.toLowerCase() } };
            const withFeat: Character = { ...base, feats: [...base.feats, flexible] };
            // senza aumento: addestrata per il talento
            expect(rankOf(recalculateCharacter(withFeat), pick)).toBe(1);
            // prima dell'aumento del 3° resta non addestrata (il grado temporaneo non è un prerequisito)
            expect(getSkillRank(getSkillProficienciesBeforeIncrease(withFeat, 3), pick)).toBe('untrained');
            // con l'aumento del 3° sull'abilità: addestrata (dall'aumento), non Esperta
            const increased = applySkillIncrease(withFeat, 3, pick);
            expect(increased.skillIncreases?.[3]).toBe(pick);
            expect(rankOf(increased, pick)).toBe(1);
            // cambiata la preparazione del giorno, l'abilità resta addestrata: è l'aumento ad addestrarla (correttivo R11)
            const otherDay = recalculateCharacter({ ...increased, feats: increased.feats.map(f => f.featId === featId
                ? { ...f, choiceMap: { flexibleStudies: 'performance' } } : f) });
            expect(rankOf(otherDay, pick)).toBe(1);
        }
    });

    it('le abilità offerte sono copie: modificarle non cambia i dati del gioco né le offerte successive', () => {
        const ranks = getSkillProficienciesBeforeIncrease(fixture('Q19b-investigatore-L9'), 3);
        const names = getIncreasableSkills(ranks, 3).map(s => s.name);
        // i dati sono condivisi (isolate: false): se un riferimento tornasse, nome e caratteristica si rimettono a posto anche con la prova rossa
        const originals = allSkills.map(s => ({ name: s.name, ability: s.ability }));
        try {
            for (const skill of getIncreasableSkills(ranks, 3)) { skill.name = 'x'; skill.ability = 'cha'; }
            expect(getIncreasableSkills(ranks, 3).map(s => s.name)).toEqual(names);
            expect(allSkills.some(s => s.name === 'x')).toBe(false);
        } finally {
            allSkills.forEach((s, i) => Object.assign(s, originals[i]));
        }
    });
});
