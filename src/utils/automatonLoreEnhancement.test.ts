import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getArmorPenalties } from './armorPenalties';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills } from './sheetStats';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoiceLabels } from './planChoiceTypes';

/**
 * Potenziamento dell'Automa su Conoscenza Automa (QA n265 KO-3): «Increase your proficiency rank in your choice of either Arcana or
 * Crafting to expert. If you were already an expert in the chosen skill, increase your rank to master instead.» La regola sta sul
 * talento di 1° livello, la scelta su Potenziamento Inferiore (9°) / Superiore (17°). Fighter: nessuna delle due abilità dalla classe.
 */
const labels: PlanChoiceLabels = { language: 'en', t: key => key, getName: x => x.name };
const byName = (name: string) => getFeats().find(f => f.name === name)!;
const taken = (name: string, level: number, choices: string[] = []): CharacterFeat => {
    const f = byName(name);
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' as CharacterFeat['slotType'], choices };
};
const build = (level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(c => c.name === 'Fighter')!.id,
        ancestryId: ancestries.find(a => a.name === 'Automaton')!.id,
        level,
        feats,
        ...extra,
    } as Character);
const rank = (c: Character, skill: string) => c.skills.find(s => s.name === skill)?.proficiency;
const ranks = (c: Character) => [rank(c, 'Arcana'), rank(c, 'Crafting')];

const LORE = () => taken('Automaton Lore', 1);
// Caselle: in Inferiore 0 = talento, 1 = abilità di Conoscenza Automa; in Superiore 0 = lista greater, 1 = lista lesser, 2 = abilità
const lesser = (skill: string) => taken('Lesser Augmentation', 9, ['automaton-lore', skill]);
const greater = (skill: string) => taken('Greater Augmentation', 17, ['automaton-lore', '', skill]);

/** La casella dell'abilità di un Potenziamento, come la mostra il piano */
const skillBox = (c: Character, name: 'Lesser Augmentation' | 'Greater Augmentation') => {
    const index = c.feats.findIndex(f => f.featId === byName(name).rawId);
    return getFeatPlanChoices(c, labels).find(s => s.parentId === `feat-${index}` && s.choiceIndex === (name === 'Lesser Augmentation' ? 1 : 2));
};
const values = (c: Character, name: 'Lesser Augmentation' | 'Greater Augmentation' = 'Lesser Augmentation') => skillBox(c, name)?.options.map(o => o.value);

beforeEach(resetPlanRecalcMemo);

describe('Conoscenza Automa, Potenziamento: il grado sale', () => {
    it.each([
        ['arc-expert', {}, ['expert', 'trained']],
        ['cra-expert', {}, ['trained', 'expert']],
        ['arc-master', { skillIncreases: { 3: 'Arcana' } }, ['master', 'trained']],
        ['cra-master', { skillIncreases: { 3: 'Crafting' } }, ['trained', 'master']],
        ['', {}, ['trained', 'trained']],
    ] as Array<[string, Partial<Character>, string[]]>)('Inferiore al 9°, scelta «%s» (scheda già salvata compresa)', (skill, extra, expected) => {
        expect(ranks(build(9, [LORE(), lesser(skill)], extra))).toEqual(expected);
    });

    it('Superiore al 17° su Conoscenza Automa', () => {
        expect(ranks(build(17, [LORE(), greater('arc-expert')]))).toEqual(['expert', 'trained']);
    });

    it('Superiore → Potenziamento Inferiore → Conoscenza Automa', () => {
        const feats = [LORE(), taken('Magical Resistance', 5, ['cold']), taken('Lesser Augmentation', 9, ['magical-resistance', '', 'all']),
            taken('Greater Augmentation', 17, ['lesser-augmentation', 'automaton-lore', 'cra-expert'])];
        expect(ranks(build(17, feats))).toEqual(['trained', 'expert']);
    });

    it('livello abbassato e rialzato: la scelta resta', () => {
        const down = build(8, [LORE(), lesser('arc-expert')]);
        expect(ranks(down)).toEqual(['trained', 'trained']);
        expect(ranks(recalculateCharacter({ ...down, level: 9 }))).toEqual(['expert', 'trained']);
    });

    it('aumento su Arcano allo stesso livello: talento, poi aumento (maestro)', () => {
        expect(ranks(build(9, [LORE(), lesser('arc-expert')], { skillIncreases: { 9: 'Arcana' } }))).toEqual(['master', 'trained']);
    });

    it('riconfigurato su un altro talento: la vecchia abilità resta salvata ma non vale', () => {
        const feats = [LORE(), taken('Magical Resistance', 5, ['cold']), taken('Lesser Augmentation', 9, ['magical-resistance', 'arc-expert', 'all'])];
        expect(ranks(build(9, feats))).toEqual(['trained', 'trained']);
    });

    it('Superiore riconfigurato: la vecchia scelta della lista minore non vale, e non copre quella di Inferiore', () => {
        const stale = taken('Greater Augmentation', 17, ['magical-resistance', 'automaton-lore', 'cra-expert']);
        expect(ranks(build(17, [LORE(), taken('Magical Resistance', 5, ['cold']), stale]))).toEqual(['trained', 'trained']);
        const other = taken('Greater Augmentation', 17, ['magical-resistance', '', 'cra-expert']);
        expect(ranks(build(17, [LORE(), taken('Magical Resistance', 5, ['cold']), lesser('arc-expert'), other]))).toEqual(['expert', 'trained']);
    });

    it('riconfigurato dal piano: il grado torna addestrato e la casella dell\'abilità sparisce', () => {
        const start = build(9, [LORE(), taken('Magical Resistance', 5, ['cold']), lesser('arc-expert')]);
        const index = start.feats.findIndex(f => f.featId === byName('Lesser Augmentation').rawId);
        const main = getFeatPlanChoices(start, labels).find(s => s.parentId === `feat-${index}` && s.choiceIndex === 0)!;
        const moved = recalculateCharacter(main.select(start, 'magical-resistance'));
        expect(ranks(moved)).toEqual(['trained', 'trained']);
        expect(skillBox(moved, 'Lesser Augmentation')).toBeUndefined();
    });

    it('il talento di 1° preso in un posto più alto del Potenziamento vale lo stesso', () => {
        expect(ranks(build(13, [lesser('arc-expert'), taken('Automaton Lore', 13)]))).toEqual(['expert', 'trained']);
    });
});

/** La ricetta del browser: fixture Q09 con «Conoscenza Automa» al posto di Cuscino di Vento e Potenziamento Inferiore spostato su di essa */
it('scheda QA Q09 (Automa 17°): Arcano da +20 a +22', () => {
    const fixture = migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/Q09-automa-augmentation-L17.json', 'utf8')));
    const lore = byName('Automaton Lore');
    const swapped = recalculateCharacter({ ...fixture, feats: fixture.feats.map(f => f.featId === 'wind-pillow' ? { ...f, featId: lore.rawId || lore.id } : f) });
    // Le due caselle del piano sotto Potenziamento Inferiore, come le usa il giocatore (la scheda salvata ha anche un choiceMap)
    const select = (c: Character, choiceIndex: number, value: string) => {
        resetPlanRecalcMemo();
        const index = c.feats.findIndex(f => f.featId === 'lesser-augmentation');
        // Solo le caselle di quel talento: il piano intero di una scheda di 17° costa parecchi secondi
        const box = getFeatPlanChoices(c, labels, index).find(s => s.parentId === `feat-${index}` && s.choiceIndex === choiceIndex)!;
        return recalculateCharacter(box.select(c, value));
    };
    const moved = select(swapped, 0, 'automaton-lore');
    const picked = select(moved, 1, 'arc-expert');
    const arcana = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === 'arcana')!.modifier;
    // «Conoscenza Automa» dà già l'addestramento in entrambe le abilità
    expect([arcana(moved), arcana(picked), rank(picked, 'Crafting')]).toEqual([20, 22, 'trained']);
    expect([arcana(recalculateCharacter({ ...picked, level: 8 })), rank(recalculateCharacter({ ...picked, level: 8 }), 'Arcana')]).toEqual([10, 'trained']);
});

const planBox = (c: Character, name: string, choiceIndex: number) => {
    resetPlanRecalcMemo();
    const index = c.feats.findIndex(f => f.featId === byName(name).rawId);
    return getFeatPlanChoices(c, labels, index).find(s => s.parentId === `feat-${index}` && s.choiceIndex === choiceIndex);
};
/** L'etichetta con cui la casella mostra il valore salvato */
const shownAs = (c: Character, name: string, choiceIndex: number) => {
    const box = planBox(c, name, choiceIndex)!;
    return box.options.find(o => o.value === box.value)?.label;
};
const RESIST = () => taken('Magical Resistance', 5, ['cold']);

describe('Potenziamento: solo un talento posseduto, e una volta sola (revisione #782)', () => {
    it('senza Conoscenza Automa la scelta salvata è «non attiva» e la casella dell\'abilità non c\'è', () => {
        const c = build(9, [lesser('arc-expert')]);
        expect(ranks(c)).toEqual(['untrained', 'untrained']);
        expect(planBox(c, 'Lesser Augmentation', 1)).toBeUndefined();
        expect(shownAs(c, 'Lesser Augmentation', 0)).toBe('featChoice.inactivePick');
    });

    it('Superiore → Potenziamento Inferiore senza possederlo: non dà nulla', () => {
        const c = build(17, [LORE(), taken('Greater Augmentation', 17, ['lesser-augmentation', 'automaton-lore', 'arc-expert'])]);
        expect(ranks(c)).toEqual(['trained', 'trained']);
        expect(shownAs(c, 'Greater Augmentation', 0)).toBe('featChoice.inactivePick');
        expect(planBox(c, 'Greater Augmentation', 1)).toBeUndefined();
        expect(planBox(c, 'Greater Augmentation', 2)).toBeUndefined();
    });

    it('Inferiore e Superiore sullo stesso talento: vale il posto più basso', () => {
        const c = build(17, [LORE(), lesser('arc-expert'), greater('cra-expert')]);
        expect(ranks(c)).toEqual(['expert', 'trained']);
        expect(ranks(recalculateCharacter({ ...c, level: 16 }))).toEqual(['expert', 'trained']);
        expect(shownAs(c, 'Greater Augmentation', 0)).toBe('featChoice.inactivePick');
        expect(planBox(c, 'Greater Augmentation', 2)).toBeUndefined();
        expect(planBox(c, 'Lesser Augmentation', 1)!.value).toBe('arc-expert');
    });

    it('Resistenza Magica presa due volte: la seconda non chiede la sua sotto-scelta', () => {
        const c = build(17, [RESIST(), taken('Lesser Augmentation', 9, ['magical-resistance', '', 'all']),
            taken('Greater Augmentation', 17, ['magical-resistance', '', '', 'increase'])]);
        expect(planBox(c, 'Greater Augmentation', 3)).toBeUndefined();
        expect(shownAs(c, 'Greater Augmentation', 0)).toBe('featChoice.inactivePick');
    });

    it('Superiore riconfigurato su un altro talento: la casella della lista minore sparisce', () => {
        const c = build(17, [LORE(), RESIST(), taken('Greater Augmentation', 17, ['magical-resistance', 'automaton-lore', 'cra-expert'])]);
        expect(planBox(c, 'Greater Augmentation', 1)).toBeUndefined();
        expect(planBox(c, 'Greater Augmentation', 0)!.value).toBe('magical-resistance');
    });
});

describe('«esperto, o maestro se lo eri già»: l\'aumento precedente ritirato (revisione #782)', () => {
    it.each([
        ['Inferiore arc-master', () => [LORE(), lesser('arc-master')], 9, 'Lesser Augmentation', 1, ['expert', 'trained'], 'Arcana'],
        ['Inferiore cra-master', () => [LORE(), lesser('cra-master')], 9, 'Lesser Augmentation', 1, ['trained', 'expert'], 'Crafting'],
        ['Superiore arc-master', () => [LORE(), greater('arc-master')], 17, 'Greater Augmentation', 2, ['expert', 'trained'], 'Arcana'],
    ] as Array<[string, () => CharacterFeat[], number, string, number, string[], string]>)('%s senza l\'aumento: dà esperto, resta scelta, e con l\'aumento torna maestro', (_, feats, level, name, index, expected, skill) => {
        const c = build(level, feats());
        expect(ranks(c)).toEqual(expected);
        const box = planBox(c, name, index)!;
        expect(shownAs(c, name, index)).not.toBe('featChoice.inactivePick');
        expect(String(box.value)).toContain('master');
        // Una voce per abilità: il «maestro» salvato sta al posto del suo «esperto»
        expect(new Set(box.options.map(o => o.label)).size).toBe(box.options.length);
        expect(box.options).toHaveLength(2);
        expect(rank(recalculateCharacter({ ...c, skillIncreases: { 3: skill } }), skill)).toBe('master');
    });

    it.each([
        ['aumento aggiunto più tardi (11°): talento esperto, aumento maestro', { 11: 'Arcana' }, ['master', 'trained']],
        ['aumento allo stesso livello (9°): prima il talento', { 9: 'Arcana' }, ['master', 'trained']],
        ['aumento precedente rimesso (7°)', { 7: 'Arcana' }, ['master', 'trained']],
        ['nessun aumento', {}, ['expert', 'trained']],
    ] as Array<[string, Record<number, string>, string[]]>)('arc-master salvato, %s', (_, skillIncreases, expected) => {
        expect(ranks(build(11, [LORE(), lesser('arc-master')], { skillIncreases }))).toEqual(expected);
    });

    it('arc-master con l\'aumento all\'11°: abbassato il livello al 10° dà esperto, rialzato torna maestro', () => {
        const c = build(11, [LORE(), lesser('arc-master')], { skillIncreases: { 11: 'Arcana' } });
        const down = recalculateCharacter({ ...c, level: 10 });
        expect(ranks(down)).toEqual(['expert', 'trained']);
        expect(ranks(recalculateCharacter({ ...down, level: 11 }))).toEqual(['master', 'trained']);
    });

    it('arc-expert con aumento allo stesso livello: la casella non lo dà per speso', () => {
        const c = build(9, [LORE(), lesser('arc-expert')], { skillIncreases: { 9: 'Arcana' } });
        expect(shownAs(c, 'Lesser Augmentation', 1)).not.toBe('featChoice.inactivePick');
    });
});

describe('Conoscenza Automa, Potenziamento: la casella', () => {
    it('la scelta fatta dal piano applica il grado e resta scelta, offerta e non «spesa»', () => {
        const start = build(9, [LORE(), taken('Lesser Augmentation', 9, ['automaton-lore'])]);
        expect(values(start)).toEqual(['arc-expert', 'cra-expert']);
        const picked = recalculateCharacter(skillBox(start, 'Lesser Augmentation')!.select(start, 'arc-expert'));
        expect(ranks(picked)).toEqual(['expert', 'trained']);
        const box = skillBox(picked, 'Lesser Augmentation')!;
        expect([box.value, values(picked), box.stalePick]).toEqual(['arc-expert', ['arc-expert', 'cra-expert'], undefined]);
    });

    it('abilità già esperta: offre «maestro», e scelto resta offerto', () => {
        const start = build(9, [LORE(), taken('Lesser Augmentation', 9, ['automaton-lore'])], { skillIncreases: { 3: 'Arcana' } });
        expect(values(start)).toEqual(['cra-expert', 'arc-master']);
        const picked = recalculateCharacter(skillBox(start, 'Lesser Augmentation')!.select(start, 'arc-master'));
        expect(ranks(picked)).toEqual(['master', 'trained']);
        expect([skillBox(picked, 'Lesser Augmentation')!.value, values(picked)]).toEqual(['arc-master', ['cra-expert', 'arc-master']]);
    });

    it('un aumento successivo su Arcano non tocca le voci offerte', () => {
        const c = build(11, [LORE(), lesser('arc-expert')], { skillIncreases: { 11: 'Arcana' } });
        expect(ranks(c)).toEqual(['master', 'trained']);
        expect([skillBox(c, 'Lesser Augmentation')!.value, values(c)]).toEqual(['arc-expert', ['arc-expert', 'cra-expert']]);
    });

    it.each([
        ['Inferiore arc-expert', () => [LORE(), lesser('arc-expert')], 9, 'Lesser Augmentation', 1, 'Arcana', ['master', 'trained']],
        ['Inferiore cra-expert', () => [LORE(), lesser('cra-expert')], 9, 'Lesser Augmentation', 1, 'Crafting', ['trained', 'master']],
        ['Superiore arc-expert', () => [LORE(), greater('arc-expert')], 17, 'Greater Augmentation', 2, 'Arcana', ['master', 'trained']],
    ] as Array<[string, () => CharacterFeat[], number, string, number, string, string[]]>)('%s con un aumento precedente aggiunto dopo: dà maestro, resta scelta, e senza l\'aumento torna esperto', (_, feats, level, name, index, skill, expected) => {
        const c = build(level, feats(), { skillIncreases: { 3: skill } });
        expect(ranks(c)).toEqual(expected);
        const box = planBox(c, name, index)!;
        expect(shownAs(c, name, index)).not.toBe('featChoice.inactivePick');
        expect(String(box.value)).toContain('expert');
        // Una voce per abilità: l'«esperto» salvato sta al posto del suo «maestro»
        expect(new Set(box.options.map(o => o.label)).size).toBe(box.options.length);
        expect(box.options).toHaveLength(2);
        const retrained = recalculateCharacter({ ...c, skillIncreases: {} });
        expect(rank(retrained, skill)).toBe('expert');
        expect(rank(recalculateCharacter({ ...retrained, skillIncreases: { 3: skill } }), skill)).toBe('master');
    });

    it('arc-expert su un\'abilità già maestra: nessun grado da dare, e la scelta non è «non attiva»', () => {
        const c = build(11, [LORE(), lesser('arc-expert')], { skillIncreases: { 3: 'Arcana', 7: 'Arcana' } });
        expect(ranks(c)).toEqual(['master', 'trained']);
        expect(shownAs(c, 'Lesser Augmentation', 1)).not.toBe('featChoice.inactivePick');
    });

    it('Superiore: la casella resta coerente dopo la scelta', () => {
        const c = build(17, [LORE(), greater('arc-expert')]);
        expect([skillBox(c, 'Greater Augmentation')!.value, values(c, 'Greater Augmentation')]).toEqual(['arc-expert', ['arc-expert', 'cra-expert']]);
    });

    it('il talento di 1° preso in un posto più alto: la casella del 9° offre ancora le voci', () => {
        const c = build(13, [lesser('arc-expert'), taken('Automaton Lore', 13)]);
        expect([skillBox(c, 'Lesser Augmentation')?.value, values(c)]).toEqual(['arc-expert', ['arc-expert', 'cra-expert']]);
    });
});

// Riconfigurando si potenzia anche un talento preso dopo (description: «one of your … feats», una settimana di tempo libero per cambiare)
describe('talento preso in un posto più alto del Potenziamento, sotto-scelta ancora vuota (revisione #782)', () => {
    const noSub = (feat: string) => taken('Lesser Augmentation', 9, [feat]);

    it.each([13, 10])('Conoscenza Automa al 13°, livello %i: la casella c\'è, e il grado vale dal 13°', level => {
        const c = build(level, [noSub('automaton-lore'), taken('Automaton Lore', 13)]);
        const box = planBox(c, 'Lesser Augmentation', 1)!;
        expect(box?.options.map(o => o.value)).toEqual(['arc-expert', 'cra-expert']);
        const picked = recalculateCharacter(box.select(c, 'arc-expert'));
        expect(rank(recalculateCharacter({ ...picked, level: 13 }), 'Arcana')).toBe('expert');
        expect(rank(recalculateCharacter({ ...picked, level: 12 }), 'Arcana')).not.toBe('expert');
    });

    it('un aumento prima del 13°: la casella offre «maestro» e il grado è maestro', () => {
        const c = build(13, [noSub('automaton-lore'), taken('Automaton Lore', 13)], { manualSkillTraining: ['Arcana'], skillIncreases: { 11: 'Arcana' } });
        const box = planBox(c, 'Lesser Augmentation', 1)!;
        expect(box?.options.map(o => o.value)).toEqual(['cra-expert', 'arc-master']);
        expect(rank(recalculateCharacter(box.select(c, 'arc-master')), 'Arcana')).toBe('master');
    });

    it.each([13, 10])('Resistenza Magica al 13°, livello %i: la casella della resistenza c\'è', level => {
        const c = build(level, [noSub('magical-resistance'), taken('Magical Resistance', 13, ['cold'])]);
        expect(planBox(c, 'Lesser Augmentation', 2)?.options.map(o => o.value)).toEqual(['all', 'increase']);
    });
});
