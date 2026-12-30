/**
 * QA n265: trucchetti dell'Ammaliatore (FL-1), «(Diavolo)» nei Talenti (KO-1), Sapienza in inglese nella riga dell'aumento (FL-2).
 * Spec e casi limite: docs/report/fix-qa265-f.md, «Regole e casi limite».
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { getEffectiveInnateSpellMaxUses } from './captivatorFeats';
import { fixKnownFeatRules } from '../data/errataSystem';
import q33 from '../../scripts/qa/fixtures/Q33-guerriero-hellbreaker-L10.json';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getSpellById, getSpells } from '../data/pf2e-loader';
import { buildLevelSections } from '../components/desktop/levelSections';
import { recalculateCharacter } from './characterRecalculator';
import { getChoiceOptions } from './featChoiceOptions';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { getFeatPlanChoices } from './featPlanChoices';
import { fallbackFeatChoiceLabel, getFeatChoiceDisplayLabels } from './featChoiceDisplay';

beforeAll(async () => { await loadContentTranslations(); });

const TEXTS: Record<string, string> = { 'featChoice.inactivePick': '{name} (inactive)', 'damage.spirit': 'Spirituale' };
const labelsOf = (language: 'en' | 'it') => ({
    t: (k: string) => TEXTS[k] ?? k,
    getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? getContentNameIt('spell', e.name) ?? e.nameIt ?? e.name : e.name),
    language,
});
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spell = (name: string) => getSpells().find(s => s.name === name)!;

const entry = (name: string, level = 2, choices?: string[]) =>
    ({ featId: feat(name).id, level, slotType: 'class', source: 'class', ...(choices ? { choices } : {}) });

function sheet(feats: ReturnType<typeof entry>[], over: Partial<Character> = {}): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2, feats, ...over,
    } as unknown as Character);
}
const reload = (c: Character) => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
const innateNames = (c: Character) => (c.spellcasting?.innateSpells ?? []).map(s => getSpellById(s.spellId)?.name).sort();

const cantripBoxes = () => parseFeatChoices(feat('Captivator Dedication')).filter(c => c.type === 'spell');

describe('FL-1: i trucchetti dell\'Ammaliatore sono solo trucchetti', () => {
    it.each([0, 1])('casella %i: solo trucchetti occulti di illusione o mentali', box => {
        const options = getChoiceOptions(cantripBoxes()[box], sheet([])).map(id => getSpellById(id)!);
        expect(options.map(s => s.name)).toEqual(expect.arrayContaining(['Daze', 'Figment']));
        for (const name of ['Fear', 'Bless', 'Command', 'Sleep', 'Charm']) expect(options.map(s => s.name)).not.toContain(name);
        expect(options.filter(s => !s.traits.includes('cantrip')
            || !s.traditions.includes('occult')
            || !s.traits.some(t => t === 'illusion' || t === 'mental'))).toEqual([]);
    });

    it('la correzione dei dati è idempotente', () => {
        const rules = feat('Captivator Dedication').rules as unknown[];
        expect(fixKnownFeatRules('captivator-dedication', rules)).toBe(rules);
        expect(JSON.stringify(rules).match(/item:trait:cantrip/g)).toHaveLength(2);
    });

    // Il vincolo «trucchetto» non si estende a Lancio Base, che non ne elenca (`incantesimiPrimoRango.test.ts`)
    it('Lancio Base: la scelta del 1° rango offre ancora gli incantesimi di 1° rango occulti di illusione o mentali', () => {
        const [first] = parseFeatChoices(feat('Basic Captivator Spellcasting')).filter(c => c.type === 'spell');
        const options = getChoiceOptions(first, sheet([])).map(id => getSpellById(id)!);
        expect(options.map(s => s.name)).toEqual(expect.arrayContaining(['Fear', 'Command', 'Charm']));
        expect(options.filter(s => s.rank !== 1
            || !s.traditions.includes('occult')
            || !s.traits.some(t => t === 'illusion' || t === 'mental'))).toEqual([]);
    });

    const savedValues = (first: string, second = spell('Daze').id) => sheet([entry('Captivator Dedication', 2, ['deception-trained', first, second])]);
    const saved = (first: string) => savedValues(spell(first).id);
    const usesOf = (c: Character) => (c.spellcasting?.innateSpells ?? []).map(s => [getSpellById(s.spellId)?.name, s.maxUses]).sort();

    it('salvati con lo slug: il non trucchetto non è concesso, la casella lo dice, il trucchetto è concesso', () => {
        const c = savedValues('fear', 'daze');
        expect(innateNames(c)).toEqual(['Daze']);
        const box = getFeatPlanChoices(c, labelsOf('it')).find(r => r.id.endsWith('-cantrip1'))!;
        expect([box.value, box.stalePick?.label]).toEqual(['', 'Paura']);
    });

    it('i trucchetti sono a volontà anche con Intensità Ammaliante', () => {
        const c = savedValues(spell('Figment').id);
        expect(usesOf(c)).toEqual([['Daze', -1], ['Figment', -1]]);
        const intense = sheet([entry('Captivator Dedication', 2, ['deception-trained', spell('Figment').id, spell('Daze').id]),
            entry('Captivating Intensity', 4)], { level: 4 });
        expect(intense.spellcasting!.innateSpells!.map(s => getEffectiveInnateSpellMaxUses(intense, s))).toEqual([-1, -1]);
    });

    it('un incantesimo di 1° rango salvato in una scheda vecchia non è concesso', () => {
        expect(innateNames(saved('Fear'))).toEqual(['Daze']);
    });

    it('la scelta salvata resta, la casella la dice non valida e offre i trucchetti', () => {
        const c = saved('Fear');
        expect(c.feats[0].choices).toContain(spell('Fear').id);
        const box = getFeatPlanChoices(c, labelsOf('en')).find(r => r.id.endsWith('-cantrip1'))!;
        expect([box.value, box.stalePick?.label, box.stalePick?.reason]).toEqual(['', 'Fear', 'unavailable']);
        const offered = box.options.map(o => getSpellById(o.value)!);
        expect(offered.map(s => s.name)).toContain('Figment');
        expect(offered.map(s => s.name)).not.toContain('Daze'); // già scelto nella seconda casella
        expect(offered.filter(s => !s.traits.includes('cantrip'))).toEqual([]);
        expect(getFeatPlanChoices(c, labelsOf('it')).find(r => r.id.endsWith('-cantrip1'))!.stalePick?.label).toBe('Paura');
        const fixed = recalculateCharacter(box.select(c, spell('Figment').id));
        expect(innateNames(fixed)).toEqual(['Daze', 'Figment']);
    });

    it('il trucchetto valido resta dopo ricarica e livello giù/su', () => {
        const c = saved('Figment');
        expect(innateNames(c)).toEqual(['Daze', 'Figment']);
        const lowered = recalculateCharacter({ ...c, level: 1 });
        const back = recalculateCharacter({ ...lowered, level: 2 });
        expect(innateNames(reload(back))).toEqual(['Daze', 'Figment']);
    });
});

describe('KO-1: il soggetto di una Sapienza non prende il nome del tratto', () => {
    const additional = (subject: string) => sheet([entry('Additional Lore', 2, [subject])]);

    it.each([
        ['Devil', 'Diavoli'],
        ['Hellknight', 'Cavalieri Infernali'],
        ['Dragon', 'Draghi'],
        ['Demon', 'Demoni'],
        ['devil', 'Diavoli'],
        ['Warfare Lore', 'Sapienza (Guerra)'],
        ['Spirit', 'Spiriti'],
        ['absalom', 'Absalom'],
        ['pirates', 'Pirates'],
        ['absalom lore', 'Sapienza (Absalom)'],
    ])('Sapienza Aggiuntiva «%s» → «%s»', (subject, expected) => {
        expect(getFeatChoiceDisplayLabels(additional(subject), labelsOf('it')).get(0)).toEqual([expected]);
    });

    it('in inglese resta il soggetto salvato', () => {
        expect(getFeatChoiceDisplayLabels(additional('Devil'), labelsOf('en')).get(0)).toEqual(['Devil']);
    });

    it('Dedizione dello Spezzainferno: le due Sapienze Aggiuntive date dal talento', () => {
        const ded = feat('Hellbreaker Dedication');
        const c = applyFeatSelection(sheet([], { level: ded.level }), { feat: ded, source: 'class', slotType: 'class', level: ded.level, grantedItems: parseGrantedItems(ded) }, 0)!;
        const shown = [...getFeatChoiceDisplayLabels(c, labelsOf('it')).values()].flat();
        expect(shown).toEqual(expect.arrayContaining(['Diavoli', 'Cavalieri Infernali']));
        expect(shown).not.toContain('Diavolo');
    });

    it('Lore scelta nella casella di una concessione («Sapienza a tua scelta»)', () => {
        const taken = sheet([entry('Additional Lore', 2, ['Espionage Lore']), entry('Lion Blade Dedication')]);
        const box = getFeatPlanChoices(taken, labelsOf('it')).find(r => r.id.endsWith('grantPick_0'))!;
        const chosen = recalculateCharacter(box.select(taken, 'Dragon'));
        expect(getFeatChoiceDisplayLabels(chosen, labelsOf('it')).get(1)).toEqual(['Draghi']);
    });

    it.each([['Dragon', 'Draghi'], ['Devil', 'Diavoli'], ['Medicine', 'Medicina']])('scelta della concessione rimasta senza casella («%s»): «%s», non attiva', (value, expected) => {
        const taken = sheet([entry('Additional Lore', 2, ['Espionage Lore']), entry('Lion Blade Dedication')]);
        const box = getFeatPlanChoices(taken, labelsOf('it')).find(r => r.id.endsWith('grantPick_0'))!;
        const chosen = box.select(taken, value);
        const removed = recalculateCharacter({ ...chosen, feats: chosen.feats.filter(f => f.featId !== feat('Additional Lore').id) });
        const index = removed.feats.findIndex(f => f.featId === feat('Lion Blade Dedication').id);
        const labels = { ...labelsOf('it'), getName: (e: { name: string; nameIt?: string }) => (e.name === 'Medicine' ? 'Medicina' : e.name) };
        expect(getFeatChoiceDisplayLabels(removed, labels).get(index)).toEqual([`${expected} (inactive)`]);
    });

    it('fixture Q33 (Spezzainferno al 10°)', () => {
        const c = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(q33))));
        const shown = [...getFeatChoiceDisplayLabels(c, labelsOf('it')).values()].flat();
        expect(shown).toEqual(expect.arrayContaining(['Diavoli', 'Cavalieri Infernali']));
        expect(shown).not.toContain('Diavolo');
    });

    it('fuori dalle Sapienze «devil» resta il tratto', () => {
        expect(fallbackFeatChoiceLabel('devil', labelsOf('it'))).toBe('Diavolo');
    });
});

describe('FL-2: nel piano la Sapienza di un aumento è in italiano', () => {
    const rows = (language: 'en' | 'it', over: Partial<Character>) => {
        const character = sheet([], { level: 12, ...over });
        return buildLevelSections({
            character, t: (k: string) => k, language, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt ?? e.name : e.name),
            choiceSummary: () => '', ancestryName: '', className: 'Fighter', backgroundName: '', heritageName: '',
            selectedClass: { name: 'Fighter', features: [] }, onOpenSelection: () => { }, onOpenFeatBrowser: () => { }, openChoiceModal: () => { },
        } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices);
    };
    const manualSkillTraining = ['Warfare Lore'];

    it.each([['it', 'Sapienza (Guerra)'], ['en', 'Warfare Lore']] as const)('aumento di livello (%s)', (language, expected) => {
        const row = rows(language, { manualSkillTraining, skillIncreases: { 11: 'Warfare Lore' } }).find(r => r.id === 'skillIncrease11')!;
        expect(row.value).toBe(expected);
    });

    it('aumento personalizzato', () => {
        const row = rows('it', { manualSkillTraining, extraSkillIncreases: { 12: 1 }, extraSkillIncreaseChoices: { 12: ['Warfare Lore'] } })
            .find(r => r.id === 'extraSkillIncrease12-0')!;
        expect(row.value).toBe('Sapienza (Guerra)');
    });

    it.each(['Plane of Earth Lore', 'Creation\'s Forge Lore'])('in inglese il nome salvato non cambia («%s»)', name => {
        expect(rows('en', { manualSkillTraining: [name], skillIncreases: { 3: name } }).find(r => r.id === 'skillIncrease3')!.value).toBe(name);
    });

    it.each([['it', 'Sapienza (Guerra)'], ['en', 'Warfare']] as const)('abilità da Intelligenza salvata senza «Lore» (%s)', (language, expected) => {
        const row = rows(language, { abilityBoosts: { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } }, intBonusSkills: { 5: ['Warfare'] } })
            .find(r => r.id === 'intBonusSkills5');
        expect(row?.value).toBe(expected);
    });

    it('abilità da Intelligenza', () => {
        const row = rows('it', { abilityBoosts: { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } }, intBonusSkills: { 5: ['Warfare Lore'] } })
            .find(r => r.id === 'intBonusSkills5');
        expect(row?.value).toBe('Sapienza (Guerra)');
    });
});
