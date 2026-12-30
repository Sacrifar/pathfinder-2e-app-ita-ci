/**
 * Una scelta a mano del 1° livello che un'altra fonte rende gratuita resta salvata, nascosta, e torna quando la fonte se ne va: dalla
 * finestra e dal piano, qualunque sia la fonte (Player Core, «Choose a Class»: l'abilità già addestrata si sostituisce con un'altra).
 * Le caselle del piano e la finestra offrono le stesse abilità.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { backgrounds, getFeatById, heritages, skills as allSkills } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeaturePlanChoices } from './featurePlanChoices';
import {
    getSkillPicksOverLimit, getSkillTrainingPicks, getSkillTrainingSlotPicks, getSkillTrainingSlots, saveSkillTrainingPicks,
} from './skillTrainingSlots';
import { applySkillTraining, buildSkillTraining, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from './skillActions';

beforeAll(async () => { await loadContentTranslations(); }, 60000);

const labels = { t: (key: string) => key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const background = (name: string) => backgrounds.find(b => b.name === name)!.id;
const heritage = (name: string) => heritages.find(h => h.name === name)!.id;
const classId = (name: string) => getClassIdByName(name)!;
const dual = { ...createEmptyCharacter().variantRules, dualClass: true };
const sheet = (patch: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: classId('Fighter'), ...patch });
const change = (c: Character, patch: Partial<Character>) => recalculateCharacter({ ...c, ...patch });
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
const ranks = (c: Character) => Object.fromEntries(c.skills.map(s => [s.name, s.proficiency]));

/** La finestra: clic sulle abilità indicate, poi «Applica» */
function confirm(c: Character, ...clicks: string[]): Character {
    let picks = getSkillTrainingOffer(c).initialPicks;
    for (const name of clicks) picks = toggleSkillPick(getSkillTrainingOffer(c, picks), picks, name);
    const built = buildSkillTraining(getSkillTrainingOffer(c, picks), picks);
    return applySkillTraining(c, built.skills, built.manualSkillTraining, built.classSkillChoice);
}
const boxes = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.parentId === 'class-skill-training');
const plan = (c: Character, index: number, name: string) => recalculateCharacter(boxes(c)[index].select(c, name));

/** Una fonte che rende gratuita `skill`: accesa e spenta */
const SOURCES: Array<{ name: string; skill: string; base?: Partial<Character>; on: Partial<Character>; off: Partial<Character> }> = [
    { name: 'background', skill: 'Intimidation', on: { backgroundId: background('Ulfen Raider') }, off: { backgroundId: '' } },
    { name: 'scelta di classe', skill: 'Athletics', on: { classSkillChoice: 'athletics' }, off: { classSkillChoice: 'acrobatics' } },
    { name: 'scelta del background', skill: 'Acrobatics', base: { backgroundId: background('Martial Disciple') },
        on: { backgroundSkillChoice: 'acrobatics' }, off: { backgroundSkillChoice: 'athletics' } },
    { name: 'retaggio', skill: 'Nature', base: { heritageId: heritage('Skilled Human') }, on: { heritageSkillChoice: 'nature' }, off: { heritageSkillChoice: 'survival' } },
    { name: 'divinità', skill: 'Intimidation', base: { classId: classId('Cleric') }, on: { deityId: 'deity-iomedae' }, off: { deityId: undefined } },
    { name: 'classe', skill: 'Nature', on: { classId: classId('Kineticist') }, off: { classId: classId('Fighter') } },
    { name: 'sottoclasse', skill: 'Intimidation', base: { classId: classId('Swashbuckler') },
        on: { classSpecializationId: 'style_braggart' }, off: { classSpecializationId: 'style_wit' } },
    { name: 'seconda classe', skill: 'Nature', base: { secondaryClassId: classId('Kineticist') },
        on: { variantRules: dual }, off: { variantRules: { ...dual, dualClass: false } } },
    { name: 'sostituzione della sovrapposizione', skill: 'Medicine', base: { classId: classId('Kineticist'), skillIncreases: { 0: 'Medicine' } },
        on: { backgroundId: background('Herbalist') }, off: { backgroundId: '' } },
    { name: 'Guerriero Leggendario', skill: 'Athletics', on: { fighterWarriorOfLegend: 'slashing' }, off: { fighterWarriorOfLegend: undefined } },
];
const source = (name: string) => SOURCES.find(s => s.name === name)!;
const OTHERS = ['Arcana', 'Stealth'];

describe('una scelta resa gratuita da un\'altra fonte resta salvata', () => {
    for (const { name, skill, base, on, off } of SOURCES) {
        const start = () => sheet({ ...base, ...off, manualSkillTraining: [OTHERS[0], skill, OTHERS[1]] });

        it(`${name}: la conferma della finestra la conserva nella sua casella`, () => {
            const before = start();
            expect(getSkillTrainingPicks(before)).toEqual([OTHERS[0], skill, OTHERS[1]]);
            const hidden = change(before, on);
            expect(getSkillTrainingPicks(hidden)).toEqual(OTHERS);
            const saved = confirm(hidden);
            expect(saved.manualSkillTraining).toEqual([OTHERS[0], skill, OTHERS[1]]);
            expect(getSkillTrainingPicks(saved)).toEqual(OTHERS);
            const back = change(saved, off);
            expect(getSkillTrainingPicks(back)).toEqual([OTHERS[0], skill, OTHERS[1]]);
            expect(rank(back, skill)).toBe('trained');
        });

        it(`${name}: cambiare un'altra casella del piano la conserva`, () => {
            const changed = plan(change(start(), on), 0, 'Performance');
            expect(getSkillTrainingSlotPicks(changed).filter(Boolean)).toEqual(['Performance', OTHERS[1]]);
            expect(getSkillTrainingPicks(change(changed, off))).toEqual(['Performance', skill, OTHERS[1]]);
        });

        it(`${name}: nascosta non occupa posti, non ne dà e non cambia i gradi`, () => {
            const hidden = confirm(change(start(), on));
            const without = change(hidden, { manualSkillTraining: ['Arcana', '', 'Stealth'] });
            expect(getSkillTrainingSlots(hidden)).toEqual(getSkillTrainingSlots(without));
            expect(getSkillPicksOverLimit(hidden)).toEqual(getSkillPicksOverLimit(without));
            expect(getSkillTrainingSlotPicks(hidden)).toEqual(getSkillTrainingSlotPicks(without));
            expect(ranks(hidden)).toEqual(ranks(without));
        });

        it(`${name}: tolta davvero, non torna`, () => {
            const removed = confirm(start(), skill);
            expect(rank(removed, skill)).not.toBe('trained');
            const again = change(confirm(change(removed, on)), off);
            expect(getSkillTrainingPicks(again)).toEqual(OTHERS);
        });
    }
});

describe('sequenze con più scelte nascoste', () => {
    const twoHidden = { backgroundId: background('Ulfen Raider'), classSkillChoice: 'athletics' };
    const none = { backgroundId: '', classSkillChoice: 'acrobatics' };
    const start = () => sheet({ ...none, manualSkillTraining: ['Intimidation', 'Athletics', 'Nature'] });

    it('due nascoste insieme tornano una alla volta, ognuna al suo posto', () => {
        const both = confirm(change(start(), twoHidden));
        expect(getSkillTrainingSlotPicks(both)).toEqual(['', '', 'Nature']);
        const one = confirm(change(both, { backgroundId: '' }));
        expect(getSkillTrainingSlotPicks(one)).toEqual(['Intimidation', '', 'Nature']);
        expect(getSkillTrainingSlotPicks(change(one, none))).toEqual(['Intimidation', 'Athletics', 'Nature']);
    });

    it('una scelta nuova nella casella della nascosta resta lì, e la nascosta torna oltre il limite', () => {
        const filled = plan(change(start(), twoHidden), 0, 'Medicine');
        expect(getSkillTrainingSlotPicks(filled)).toEqual(['Medicine', '', 'Nature']);
        const back = change(reopen(filled), none);
        expect(getSkillTrainingPicks(back).sort()).toEqual(['Athletics', 'Intimidation', 'Medicine', 'Nature']);
        expect(getSkillPicksOverLimit(back)).toHaveLength(1);
        expect(getSkillTrainingPicks(change(confirm(back, 'Medicine'), none)).sort()).toEqual(['Athletics', 'Intimidation', 'Nature']);
    });

    it('con meno posti di prima, conferme e riaperture non spostano e non aggiungono nulla', () => {
        // Cinque scelte fatte da Ladro, poi Guerriero con tre posti: la terza e la quinta sono gratuite
        const stored = ['Arcana', 'Nature', 'Intimidation', 'Medicine', 'Athletics'];
        let c = sheet({ ...twoHidden, manualSkillTraining: stored });
        expect(getSkillTrainingSlotPicks(c)).toEqual(['Arcana', 'Nature', 'Medicine']);
        for (let i = 0; i < 3; i++) {
            c = reopen(confirm(c));
            expect(c.manualSkillTraining).toEqual(stored);
        }
        expect(getSkillTrainingPicks(change(c, none))).toEqual(stored);
    });

    it('le caselle vuote non si accumulano, neanche con scelte aggiunte e tolte', () => {
        let c = sheet({ ...twoHidden, manualSkillTraining: ['', 'Athletics', '', '', 'Intimidation', '', 'Nature'] });
        const first = confirm(c);
        expect(first.manualSkillTraining).not.toContain(undefined);
        c = first;
        for (let i = 0; i < 4; i++) c = reopen(confirm(confirm(c, 'Medicine'), 'Medicine'));
        expect(c.manualSkillTraining!.length).toBeLessThanOrEqual(first.manualSkillTraining!.length);
        expect(getSkillTrainingPicks(c)).toEqual(['Nature']);
        expect(getSkillTrainingPicks(change(c, none)).sort()).toEqual(['Athletics', 'Intimidation', 'Nature']);
    });

    it('una scelta diventata gratuita mentre la finestra è aperta si salva una volta sola, al suo posto', () => {
        const c = change(start(), twoHidden);
        // La finestra aveva ancora le tre scelte
        const saved = saveSkillTrainingPicks(c, ['Intimidation', 'Athletics', 'Nature']);
        expect(saved).toEqual(['Intimidation', 'Athletics', 'Nature']);
        expect(saveSkillTrainingPicks(c, ['Medicine', 'Athletics', 'Nature']).slice().sort()).toEqual(['Athletics', 'Intimidation', 'Medicine', 'Nature']);
    });

    it('quello che si salva è sempre quello che si vede, per ogni scelta possibile delle caselle', () => {
        const names = ['Intimidation', 'Athletics', 'Nature', 'Medicine', 'Arcana', ''];
        const lists = names.flatMap(a => names.flatMap(b => names.flatMap(d => names.map(e => [a, b, d, e, 'Stealth']))));
        const states = [none, twoHidden, { ...twoHidden, backgroundId: '' }].map(patch => sheet(patch));
        let checked = 0;
        for (const state of states) {
            // Per togliere una scelta servono solo i posti e le abilità della classe, uguali per ogni lista
            const offer = getSkillTrainingOffer(state);
            for (const manualSkillTraining of lists) {
                const c = { ...state, manualSkillTraining };
                const seen = getSkillTrainingSlotPicks(c);
                const all = (list: string[]) => [...new Set(list.filter(Boolean))].sort();
                const same = saveSkillTrainingPicks(c, seen);
                if (getSkillTrainingSlotPicks({ ...c, manualSkillTraining: same }).join() !== seen.join()
                    || all(same).join() !== all(manualSkillTraining).join()
                    || saveSkillTrainingPicks({ ...c, manualSkillTraining: same }, seen).join() !== same.join()) {
                    expect.fail(`conferma di ${JSON.stringify(manualSkillTraining)}: ${JSON.stringify(same)}`);
                }
                const edited = ['Society', ...seen.slice(1)];
                const next = saveSkillTrainingPicks(c, edited);
                const removed = seen[0];
                if (getSkillTrainingSlotPicks({ ...c, manualSkillTraining: next }).join() !== edited.join()
                    || all(next).join() !== all([...manualSkillTraining.filter(n => n !== removed), 'Society']).join()) {
                    expect.fail(`Society nella prima casella di ${JSON.stringify(manualSkillTraining)}: ${JSON.stringify(next)}`);
                }
                // Tolte dalla finestra, una alla volta: ognuna sparisce davvero, le altre e le nascoste restano
                for (const name of seen.filter(Boolean)) {
                    const left = toggleSkillPick(offer, seen, name);
                    const after = saveSkillTrainingPicks(c, left);
                    if (all(getSkillTrainingSlotPicks({ ...c, manualSkillTraining: after })).join() !== all(left).join()
                        || all(after).join() !== all(manualSkillTraining.filter(n => n !== name)).join()
                        || after.at(-1) === '') {
                        expect.fail(`tolta ${name} da ${JSON.stringify(manualSkillTraining)}: ${JSON.stringify(after)}`);
                    }
                }
                checked++;
            }
        }
        expect(checked).toBe(3 * 6 ** 4);
    });
});

it('sequenze casuali di fonti, piano, finestra, riaperture e livelli: si perde solo ciò che il giocatore toglie', () => {
    let seed = 20261222;
    const pick = <T,>(list: readonly T[]): T => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return list[Math.floor((seed / 2147483648) * list.length)];
    };
    const states: Array<Partial<Character>> = [
        ...SOURCES.filter(s => s.name !== 'sostituzione della sovrapposizione').flatMap(s => [s.on, s.off]),
        { classId: classId('Rogue') }, { classId: classId('Cleric') }, { classId: classId('Wizard') }, { secondaryClassId: classId('Kineticist') },
        { backgroundId: background('Herbalist') }, { skillIncreases: { 0: 'Medicine' } }, { skillIncreases: { 3: 'Stealth' } },
        { level: 1 }, { level: 5 }, { abilityBoosts: { ...createEmptyCharacter().abilityBoosts, free: ['int'] } }, { abilityBoosts: createEmptyCharacter().abilityBoosts },
    ];
    for (let run = 0; run < 10; run++) {
        let c = sheet({ manualSkillTraining: [] });
        /** Le scelte fatte dal giocatore e non tolte, tenute a parte */
        const mine = new Set<string>();
        const log: string[] = [];
        for (let step = 0; step < 14; step++) {
            const kind = pick(['fonte', 'fonte', 'piano', 'finestra', 'finestra', 'conferma', 'riapertura']);
            if (kind === 'fonte') {
                const patch = pick(states);
                log.push(JSON.stringify(patch));
                c = change(c, patch);
            } else if (kind === 'piano') {
                const slots = boxes(c);
                const index = pick(slots.map((_, i) => i));
                const free = slots[index]?.options.map(o => o.value) ?? [];
                if (!free.length) continue;
                const name = pick(free);
                log.push(`piano ${index} ${name}`);
                if (slots[index].value) mine.delete(slots[index].value);
                mine.add(name);
                c = plan(c, index, name);
            } else if (kind === 'finestra') {
                const offer = getSkillTrainingOffer(c);
                const picked = offer.initialPicks.filter(Boolean);
                const free = allSkills.map(s => s.name).filter(n => n !== 'Lore' && !picked.includes(n) && !isSkillAlreadyTrained(offer, n, false));
                const name = pick(picked.length && pick([true, false]) ? picked : free);
                const after = toggleSkillPick(offer, offer.initialPicks, name);
                log.push(`finestra ${name}`);
                if (picked.includes(name)) mine.delete(name);
                else if (after.includes(name)) mine.add(name);
                c = confirm(c, name);
            } else {
                log.push(kind);
                const before = getSkillTrainingSlotPicks(c);
                c = kind === 'conferma' ? confirm(c) : reopen(c);
                expect(getSkillTrainingSlotPicks(c), log.join(' > ')).toEqual(before);
                expect(confirm(c).manualSkillTraining, log.join(' > ')).toEqual(kind === 'conferma' ? c.manualSkillTraining : confirm(confirm(c)).manualSkillTraining);
            }
            const stored = (c.manualSkillTraining ?? []).filter(Boolean);
            expect(stored.slice().sort(), log.join(' > ')).toEqual([...mine].sort());
            // Dopo un salvataggio nessuna casella vuota oltre l'ultima che c'è
            if (kind !== 'fonte' && kind !== 'riapertura') {
                expect(c.manualSkillTraining!.slice(getSkillTrainingSlots(c).totalSlots), log.join(' > ')).not.toContain('');
            }
            for (const name of mine) expect(rank(c, name), log.join(' > ')).not.toBe('untrained');
        }
    }
});

describe('piano e finestra offrono le stesse abilità', () => {
    /** Quello che la finestra lascia mettere nella casella `index`: tolta la scelta che c'è, le abilità né fisse né già scelte */
    const windowOffer = (c: Character, index: number) => {
        const picks = getSkillTrainingSlotPicks(c).map((name, i) => (i === index ? '' : name));
        const offer = getSkillTrainingOffer(c, picks);
        return allSkills.filter(s => s.id !== 'lore' && !picks.includes(s.name) && !isSkillAlreadyTrained(offer, s.name, false)).map(s => s.name).sort();
    };
    const same = (c: Character) => {
        const slots = boxes(c);
        expect(slots.length).toBeGreaterThan(0);
        slots.forEach((slot, index) => {
            expect([...new Set([...windowOffer(c, index), ...(slot.value ? [slot.value] : [])])].sort()).toEqual(slot.options.map(o => o.value).sort());
        });
    };
    const withInt = (level: number, extra: Partial<Character> = {}) => sheet({
        level, abilityBoosts: { ...createEmptyCharacter().abilityBoosts, free: ['int'], levelUp: { 5: ['int', 'str', 'dex', 'con'] } },
        intBonusSkills: { 5: ['Arcana'] }, ...extra,
    });

    it.each([1, 4, 5, 12])('al livello %i: la scelta di Intelligenza del 5° non è offerta', level => {
        const c = withInt(level, { manualSkillTraining: ['', 'Nature'], skillIncreases: { 3: 'Stealth' } });
        for (const box of boxes(c)) expect(box.options.map(o => o.value)).not.toContain('Arcana');
        same(c);
    });

    it('un\'abilità addestrata solo da un aumento successivo è offerta da tutti e due', () => {
        const c = withInt(5, { skillIncreases: { 3: 'Stealth' } });
        expect(boxes(c)[0].options.map(o => o.value)).toContain('Stealth');
        same(c);
        const picked = plan(c, 0, 'Stealth');
        expect([getSkillTrainingSlotPicks(picked)[0], rank(picked, 'Stealth')]).toEqual(['Stealth', 'expert']);
    });

    it('il valore già salvato resta visibile solo nella sua casella, anche se una scelta di Intelligenza lo ripete', () => {
        const c = withInt(1, { manualSkillTraining: ['Nature', 'Arcana'] });
        const slots = boxes(c);
        expect(slots.map(s => s.value).slice(0, 2)).toEqual(['Nature', 'Arcana']);
        expect(slots.map(s => s.options.some(o => o.value === 'Arcana'))).toEqual(slots.map((_, i) => i === 1));
    });

    it('la sostituzione della sovrapposizione col background non offre la scelta di Intelligenza di un altro livello', () => {
        const c = withInt(1, { classId: classId('Kineticist'), backgroundId: background('Herbalist') });
        const replacement = getFeaturePlanChoices(c, labels).find(s => s.id === 'background-overlap')!;
        expect(replacement.options.map(o => o.value)).not.toContain('Arcana');
        expect(replacement.options.map(o => o.value)).toContain('Medicine');
    });

    it('con le fonti accese e le scelte nascoste', () => {
        for (const { skill, base, on } of SOURCES) same(sheet({ ...base, ...on, manualSkillTraining: ['Arcana', skill, 'Stealth'] }));
    });

    it('l\'abilità che un talento concede solo grazie a una scelta è offerta dalla casella di quella scelta, non dalle altre', () => {
        // Dedizione del Guerriero: con Acrobazia scelta a mano e Atletica aumentata concede un'altra abilità (qui Medicina)
        const dedication = getFeatById('fighter-dedication')!;
        const c = sheet({
            classId: classId('Wizard'), level: 5, manualSkillTraining: ['Acrobatics', 'Stealth'], skillIncreases: { 3: 'Athletics' },
            feats: [{ featId: 'fighter-dedication', level: 4, source: 'class', slotType: 'class',
                choices: [...parseFeatChoices(dedication).map(() => ''), 'Medicine'] }],
        });
        expect(rank(c, 'Medicine')).toBe('trained');
        const offered = boxes(c).map(box => [box.value, box.options.some(o => o.value === 'Medicine')]);
        expect(offered.filter(([value]) => value)).toEqual([['Acrobatics', true], ['Stealth', false]]);
        same(c);
    });

    it('fonte tolta e rimessa: le caselle tornano com\'erano', () => {
        const { base, on, off, skill } = source('retaggio');
        const c = sheet({ ...base, ...on, manualSkillTraining: ['Arcana', skill, 'Stealth'] });
        const again = change(confirm(change(confirm(c), off)), on);
        expect(again.manualSkillTraining).toEqual(c.manualSkillTraining);
        same(again);
    });
});
