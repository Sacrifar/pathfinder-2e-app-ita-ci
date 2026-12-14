/**
 * Difetti preesistenti delle concessioni di abilità delle Dedizioni (trovati nella revisione della #772).
 * Spec e casi limite: docs/report/fix-concessioni-preesistenti.md, «Regole e casi limite».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages, getSpells } from '../data/pf2e-loader';
import { skills } from '../data';
import { getFeatSkillGrantByName, getFeatSkillGrantNames } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { parseFeatChoices } from './featChoiceParsing';
import { extractGrantedSkills } from './dedicationAnalyzer';
import { choose } from './__fixtures__/choose';
import { getOracleMysteryFeatures } from './archetypeChoiceOptions';
import { backgrounds } from '../data';
import { applyClassSelection, applySecondaryClassSelection } from './characterSelections';
import { getSkillTrainingPicks, getSkillTrainingSlots } from './skillTrainingSlots';
import { migrateFeatPlanChoices } from './featChoiceMigration';
import { migrateFeatIds } from './archetypeDedication';
import { getBespellStrikesModifiers, getBespellTradition } from './bespellStrikes';
import { checkPrerequisites } from './prereqValidator';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { en } from '../i18n/en';
import { it as it_ } from '../i18n/it';

const labels = { t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };
const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rank = (c: Character, name: string) => RANKS.indexOf(c.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency ?? 'untrained');

interface Entry { featId: string; level: number; slotType: string; source: string; choices?: string[] }
const entry = (name: string, level = 2, choices?: string[]): Entry =>
    ({ featId: feat(name).id, level, slotType: 'class', source: 'class', ...(choices ? { choices } : {}) });
const lore = (name: string): Entry => ({ featId: 'additional-lore', level: 1, slotType: 'skill', source: 'skill', choices: [name] });

/**
 * Fighter (no skill of its own without the class choice) with the given feats; `known` = skills already at a rank from other
 * sources (1: skill training or Additional Lore, 2+: skill increases at 3rd / 7th / 15th level)
 */
function sheet(feats: Entry[], known: Record<string, number> = {}, over: Partial<Character> = {}): Character {
    const lores = Object.keys(known).filter(s => s.endsWith(' Lore'));
    const others = Object.entries(known).filter(([s]) => !s.endsWith(' Lore'));
    const increases: Record<number, string> = {};
    const extra: Record<number, string[]> = {};
    for (const [name, value] of others) {
        for (let step = 2; step <= value; step++) {
            const at = [3, 7, 15][step - 2];
            if (increases[at] === undefined) increases[at] = name;
            else (extra[at] ??= []).push(name);
        }
    }
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: Math.max(2, ...Object.values(known).map(v => [0, 2, 3, 7, 15][v])),
        manualSkillTraining: others.map(([s]) => s),
        skillIncreases: increases,
        extraSkillIncreases: Object.fromEntries(Object.entries(extra).map(([l, names]) => [l, names.length])),
        extraSkillIncreaseChoices: extra,
        feats: [...feats, ...lores.map(lore)],
        ...over,
    } as unknown as Character);
}

const rows = (c: Character) => getFeatPlanChoices(c, labels, 0);
const picks = (c: Character) => rows(c).filter(r => r.id.includes('grantPick_'));
const values = (row: { options: Array<{ value: string }> }) => row.options.map(o => o.value);
/** Level of the slot the dedication sits in: after the increases that give the known ranks */
const at = (name: string, known: Record<string, number>) => [entry(name, Math.max(2, ...Object.values(known).map(v => [0, 2, 4, 8, 16][v])))];
const trial = (name: string, known: Record<string, number> = {}) => {
    const feats = at(name, known);
    return sheet(feats, known, { level: feats[0].level });
};

/** Dedications without a curated grant whose text gives a replacement: their picks follow the level plan's boxes */
const CONDITIONAL = getFeats().filter(f => f.traits.includes('dedication') && !getFeatSkillGrantByName(f.name) && /already trained/i.test(f.description ?? ''));
/** A sheet saved with `extra` after the feat's own choices */
const stored = (name: string, extra: string[], level = 2) =>
    entry(name, level, [...parseFeatChoices(feat(name)).map(() => ''), ...extra]);
const boxes = (c: Character) => rows(c).filter(r => r.id.includes('conditionalSkill') || r.id.includes('additionalSkill'));
const inactive = (c: Character) => {
    const found = new Set<string>();
    getFeatChoiceDisplayLabels(c, { ...labels, t: k => (k === 'featChoice.inactivePick' ? '{name} (inactive)' : k) }, undefined, found);
    return [...found];
};

describe('nota 1: le scelte delle Dedizioni senza concessione curata valgono solo se il piano le offre', () => {
    it('guardia: le Dedizioni interessate sono quelle del report', () => {
        expect(CONDITIONAL.map(f => f.name).sort()).toEqual([
            'Alchemist', 'Barbarian', 'Bard', 'Bloodrager', 'Captivator', 'Corpse Tender', 'Guardian', 'Investigator', 'Juggler',
            'Kineticist', 'Magus', 'Marshal', 'Necromancer', 'Psychic', 'Ranger', 'Rogue', 'Spellshot', 'Swashbuckler', 'Wandering Chef', 'Wizard',
        ].map(n => `${n} Dedication`));
    });

    // Rogue and Investigator also give a skill with no condition: they have their own rows below
    const CONDITIONAL_ONLY = CONDITIONAL.map(f => f.name).filter(n => n !== 'Rogue Dedication' && n !== 'Investigator Dedication');
    // Marshal and Captivator give «expert if already trained», not another skill: the plan's box for them is a known defect of
    // the text analysis (report, «Visto di passaggio»), so it is not asserted as a rule
    const WITH_REPLACEMENT = CONDITIONAL_ONLY.filter(n => n !== 'Marshal Dedication' && n !== 'Captivator Dedication');

    it('Investigator non addestrato in Società: la scelta salvata resta valida (l\'abilità senza condizione)', () => {
        const c = sheet([stored('Investigator Dedication', ['Medicine'])]);
        expect(rank(c, 'Medicine')).toBe(1);
        expect(inactive(c)).toEqual([]);
    });

    it.each(CONDITIONAL_ONLY)('%s senza essere già addestrato: la scelta salvata non vale ed è segnata', name => {
        const c = sheet([stored(name, ['Medicine'])]);
        expect(rank(c, 'Medicine')).toBe(0);
        expect(inactive(c)).toEqual(['Medicine (inactive)']);
    });

    it.each([...WITH_REPLACEMENT, 'Investigator Dedication'])('%s già addestrato in tutto: la casella c\'è, la scelta vale', name => {
        const known = Object.fromEntries(extractGrantedSkills(feat(name)).map(s => [s, 1]));
        const c = sheet([entry(name)], known);
        const chosen = recalculateCharacter(choose(boxes(c)[0], c, 'Medicine'));
        expect(rank(chosen, 'Medicine')).toBe(1);
        expect(inactive(chosen)).toEqual([]);
    });

    it('Rogue: la scelta incondizionata vale sempre, quella condizionata solo se già addestrato in entrambe', () => {
        const none = sheet([stored('Rogue Dedication', ['Medicine', 'Society'])]);
        expect([rank(none, 'Medicine'), rank(none, 'Society')]).toEqual([1, 0]);
        const both = sheet([stored('Rogue Dedication', ['Medicine', 'Society'])], { Stealth: 1, Thievery: 1 });
        expect([rank(both, 'Medicine'), rank(both, 'Society')]).toEqual([1, 1]);
    });

    it('Bard con una sola delle due: vale solo la prima scelta', () => {
        const c = sheet([stored('Bard Dedication', ['Medicine', 'Society'])], { Occultism: 1 });
        expect([rank(c, 'Medicine'), rank(c, 'Society')]).toEqual([1, 0]);
    });

    it('la fonte dell\'addestramento tolta e rimessa: la scelta si spegne e torna, senza cancellarsi', () => {
        const trained = sheet([stored('Psychic Dedication', ['Medicine'])], { Occultism: 1 });
        expect(rank(trained, 'Medicine')).toBe(1);
        const without = recalculateCharacter({ ...trained, manualSkillTraining: [] } as Character);
        expect(rank(without, 'Medicine')).toBe(0);
        expect(without.feats[0].choices).toContain('Medicine');
        expect(rank(recalculateCharacter({ ...without, manualSkillTraining: ['Occultism'] } as Character), 'Medicine')).toBe(1);
    });

    it('addestramento arrivato dopo la Dedizione (incremento al 3°): la scelta non vale', () => {
        const base = sheet([stored('Psychic Dedication', ['Medicine'])]);
        const c = recalculateCharacter({ ...base, level: 5, skillIncreases: { 3: 'Occultism' } } as Character);
        // (the Dedication trains Occultism, the increase then raises it)
        expect(rank(c, 'Occultism')).toBe(2);
        expect(rank(c, 'Medicine')).toBe(0);
    });

    it('livello abbassato sotto la Dedizione e rialzato: niente sotto, di nuovo valida sopra', () => {
        const c = sheet([stored('Psychic Dedication', ['Medicine'])], { Occultism: 1 });
        const low = recalculateCharacter({ ...c, level: 1 } as Character);
        expect(rank(low, 'Medicine')).toBe(0);
        expect(rank(recalculateCharacter({ ...low, level: 2 } as Character), 'Medicine')).toBe(1);
    });

    it('Dedizione nello slot di Archetipo Gratuito, Doppia Classe con Occultismo dalla seconda classe: vale', () => {
        const c = sheet([{ ...stored('Psychic Dedication', ['Medicine']), slotType: 'archetype' }], {}, {
            secondaryClassId: getClassIdByName('Bard')!,
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true, dualClass: true },
        } as Partial<Character>);
        expect(rank(c, 'Occultism')).toBeGreaterThan(0);
        expect(rank(c, 'Medicine')).toBe(1);
    });
});

describe('4: Dedizione dello Stregone con stirpe draconica, la seconda abilità dell\'esemplare', () => {
    const SKILL = { arcane: 'Arcana', divine: 'Religion', occult: 'Occultism', primal: 'Nature' } as const;
    const exemplarRow = (c: Character) => rows(c).find(r => r.id.endsWith('-exemplar'));
    const bloodline = (c: Character, name: string) => {
        const row = rows(c).find(r => r.id.endsWith('-bloodline'))!;
        return recalculateCharacter(row.select(c, row.options.find(o => o.label.toLowerCase().includes(name))!.value));
    };
    const exemplar = (c: Character, value: string) => recalculateCharacter(exemplarRow(c)!.select(c, value));
    const draconic = (known: Record<string, number> = {}, over: Partial<Character> = {}) =>
        bloodline(sheet([entry('Sorcerer Dedication')], known, over), 'draconic');
    const trainedSkills = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name).sort();

    it.each(Object.entries(SKILL))('esemplare %s: Intimidire e %s', (value, skill) => {
        const c = exemplar(draconic(), value);
        expect(trainedSkills(c)).toEqual(['Intimidation', skill].sort());
        expect(exemplarRow(c)!.value).toBe(value);
    });

    it('senza esemplare: solo Intimidire, e la casella lo chiede con le quattro tradizioni', () => {
        const c = draconic();
        expect(trainedSkills(c)).toEqual(['Intimidation']);
        expect(exemplarRow(c)!.value).toBe('');
        expect(values(exemplarRow(c)!)).toEqual(['arcane', 'divine', 'occult', 'primal']);
    });

    it('cambio di esemplare: la vecchia abilità si perde, arriva la nuova', () => {
        const c = exemplar(exemplar(draconic(), 'arcane'), 'primal');
        expect(trainedSkills(c)).toEqual(['Intimidation', 'Nature']);
    });

    it('abilità dell\'esemplare già addestrata: sostitutiva, che non offre quelle della stirpe', () => {
        const c = exemplar(draconic({ Arcana: 1 }), 'arcane');
        expect(picks(c)).toHaveLength(1);
        expect(values(picks(c)[0])).not.toContain('Intimidation');
        expect(values(picks(c)[0])).not.toContain('Arcana');
        expect(rank(recalculateCharacter(choose(picks(c)[0], c, 'Stealth')), 'Stealth')).toBe(1);
    });

    it('entrambe già addestrate: due sostitutive', () => {
        const c = exemplar(draconic({ Arcana: 1, Intimidation: 1 }), 'arcane');
        expect(picks(c)).toHaveLength(2);
    });

    it('scheda salvata senza esemplare con la sostitutiva di Intimidire: resta dov\'è quando si sceglie', () => {
        let c = draconic({ Intimidation: 1, Arcana: 1 });
        c = recalculateCharacter(choose(picks(c)[0], c, 'Stealth'));
        c = exemplar(c, 'arcane');
        expect(picks(c).map(r => r.value)).toEqual(['Stealth', '']);
        expect(rank(c, 'Stealth')).toBe(1);
    });

    it('cambio di stirpe: la casella sparisce, l\'esemplare resta salvato e torna', () => {
        const c = bloodline(exemplar(draconic(), 'primal'), 'imperial');
        expect(c.sorcererExemplar).toBeUndefined();
        expect(exemplarRow(c)).toBeUndefined();
        expect(trainedSkills(c)).toEqual(['Arcana', 'Society']);
        expect(exemplarRow(bloodline(c, 'draconic'))!.value).toBe('primal');
    });

    it('livello abbassato e rialzato, ricarica: esemplare e abilità restano', () => {
        const c = exemplar(draconic(), 'occult');
        const low = recalculateCharacter({ ...c, level: 1 } as Character);
        expect(trainedSkills(low)).toEqual([]);
        const back = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify({ ...low, level: 2 }))));
        expect(trainedSkills(back)).toEqual(['Intimidation', 'Occultism']);
    });

    it('Dedizione tolta: niente più abilità', () => {
        const c = exemplar(draconic(), 'arcane');
        expect(trainedSkills(recalculateCharacter({ ...c, feats: [] } as Character))).toEqual([]);
    });

    it('Doppia Classe e Archetipo Gratuito: stessa casella, stessa abilità', () => {
        const c = exemplar(draconic({}, {
            secondaryClassId: getClassIdByName('Rogue')!,
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true, dualClass: true },
        } as Partial<Character>), 'primal');
        expect(rank(c, 'Nature')).toBe(1);
    });

    const onFeat = (c: Character, value: string) => recalculateCharacter({ ...c,
        feats: c.feats.map(f => ({ ...f, choiceMap: { ...f.choiceMap, draconicExemplar: value } })) } as Character);

    it('valore salvato che non è una tradizione (elemento, genio): casella vuota, solo Intimidire', () => {
        const c = onFeat(draconic(), 'fire');
        expect(exemplarRow(c)!.value).toBe('');
        expect(trainedSkills(c)).toEqual(['Intimidation']);
        expect(c.spellcasting!.tradition).toBe('arcane');
    });

    it('l\'esemplare si salva sul talento, non sulla scheda', () => {
        const c = exemplar(draconic(), 'primal');
        expect(c.feats[0].choiceMap!.draconicExemplar).toBe('primal');
        expect(c.sorcererExemplar).toBeUndefined();
    });

    it('un esemplare rimasto sulla scheda di un non Stregone non conta', () => {
        const c = recalculateCharacter({ ...draconic(), sorcererExemplar: 'primal' } as Character);
        expect(exemplarRow(c)!.value).toBe('');
        expect(trainedSkills(c)).toEqual(['Intimidation']);
        expect(c.spellcasting!.tradition).toBe('arcane');
    });

    it('talento tolto e rimesso: la casella riparte vuota', () => {
        const c = exemplar(draconic(), 'primal');
        const removed = recalculateCharacter({ ...c, feats: [] } as Character);
        const back = bloodline(recalculateCharacter({ ...removed, feats: [entry('Sorcerer Dedication')] } as Character), 'draconic');
        expect(exemplarRow(back)!.value).toBe('');
        expect(trainedSkills(back)).toEqual(['Intimidation']);
        expect(back.spellcasting!.tradition).toBe('arcane');
    });

    it.each(Object.keys(SKILL))('gli incantesimi della Dedizione seguono l\'esemplare: %s', value => {
        expect(exemplar(draconic(), value).spellcasting!.tradition).toBe(value);
    });

    it('senza esemplare la tradizione resta arcana', () => {
        expect(draconic().spellcasting!.tradition).toBe('arcane');
    });

    // B827: the tick of Bespell Strikes names the trait the Strike gains
    const bespellTick = (c: Character) => getBespellStrikesModifiers(c)[0]!.reminderTextIt!;
    const struck = (c: Character, over: Partial<Character> = {}) =>
        recalculateCharacter({ ...c, level: 4, feats: [...c.feats, entry('Bespell Strikes', 4)], ...over } as Character);

    it.each([['arcane', 'arcano'], ['divine', 'divino'], ['occult', 'occulto'], ['primal', 'primordiale']])(
        'Colpi Incantati, esemplare %s: il Colpo ottiene il tratto %s', (value, trait) => {
            expect(bespellTick(struck(exemplar(draconic(), value)))).toContain(`il tratto ${trait} `);
        });

    it('Colpi Incantati senza esemplare: nessun tratto da indovinare diverso da quello degli incantesimi', () => {
        const c = struck(draconic());
        expect(getBespellTradition(c)).toBe(c.spellcasting!.tradition);
    });

    it('Colpi Incantati: un esemplare rimasto sulla scheda di un non Stregone non conta', () => {
        const c = struck(exemplar(draconic(), 'primal'), { sorcererExemplar: 'divine' });
        expect(getBespellTradition(c)).toBe('primal');
    });

    it('Colpi Incantati: altra stirpe con un esemplare rimasto sul talento, vale la stirpe', () => {
        const c = struck(onFeat(bloodline(sheet([entry('Sorcerer Dedication')], {}), 'fey'), 'divine'));
        expect(getBespellTradition(c)).toBe('primal');
    });

    it.each(['slug', '_id'])('Colpi Incantati, Dedizione salvata come %s', kind => {
        const dedicated = { ...entry('Sorcerer Dedication'), featId: kind === 'slug' ? dedication().id : dedication().rawId!, choices: ['draconic'] };
        expect(getBespellTradition(struck(exemplar(sheet([dedicated], {}), 'occult')))).toBe('occult');
    });

    it('Colpi Incantati, classe Stregone: resta l\'esemplare della classe', () => {
        const c = struck(sheet([], {}, { classId: getClassIdByName('Sorcerer')!, classSpecializationId: 'bloodline_draconic' } as Partial<Character>), { sorcererExemplar: 'primal' });
        expect(getBespellTradition(c)).toBe('primal');
    });

    it('esemplare scelto dopo aver preso incantesimi: restano salvati, cambia la tradizione', () => {
        const before = draconic();
        const spell = getSpells().find(s => s.name === 'Shield')!;
        const withSpell = recalculateCharacter({ ...before, spellcasting: { ...before.spellcasting!, knownSpells: [spell.id] } } as Character);
        const after = exemplar(withSpell, 'occult');
        expect(after.spellcasting!.knownSpells).toContain(spell.id);
        expect(after.spellcasting!.tradition).toBe('occult');
    });

    it('le altre stirpi tengono la loro tradizione anche con un esemplare rimasto sul talento', () => {
        const c = onFeat(bloodline(sheet([entry('Sorcerer Dedication')], {}), 'fey'), 'divine');
        expect(c.spellcasting!.tradition).toBe('primal');
    });

    it('etichette del talento: stirpe ed esemplare, e nient\'altro', () => {
        const c = exemplar(draconic(), 'primal');
        const row = rows(c).find(r => r.id.endsWith('-bloodline'))!;
        const bloodlineLabel = row.options.find(o => o.value === row.value)!.label;
        expect(bloodlineLabel.toLowerCase()).toContain('draconic');
        expect([...getFeatChoiceDisplayLabels(c, labels).values()]).toEqual([[bloodlineLabel, 'traditions.primal']]);
    });

    it('G2: la casella dell\'esemplare parla solo del drago, in entrambe le lingue', () => {
        expect(exemplarRow(draconic())!.prompt).toBe('builder.draconicExemplar');
        expect([en['builder.draconicExemplar'], it_['builder.draconicExemplar']]).toEqual(['Draconic exemplar', 'Esemplare draconico']);
    });

    // R3 (deciso dal coordinatore): a choice that depends on another is kept, its readers are conditional
    it('R3: con ogni altra stirpe l\'esemplare rimasto non cambia nulla; tornando draconica si ritrova', () => {
        const c = exemplar(draconic(), 'primal');
        const bloodlineRow = rows(c).find(r => r.id.endsWith('-bloodline'))!;
        const others = bloodlineRow.options.filter(o => !o.label.toLowerCase().includes('draconic'));
        expect(others.length).toBeGreaterThan(5);
        for (const { value, label } of others) {
            const kept = recalculateCharacter(bloodlineRow.select(c, value));
            const clean = recalculateCharacter(rows(draconic()).find(r => r.id.endsWith('-bloodline'))!.select(draconic(), value));
            const seen = (x: Character) => [trainedSkills(x), x.spellcasting!.tradition, getBespellTradition(x), exemplarRow(x)?.value, [...getFeatChoiceDisplayLabels(x, labels).values()]];
            expect(kept.feats[0].choiceMap!.draconicExemplar, label).toBe('primal');
            expect(seen(kept), label).toEqual(seen(clean));
            const back = bloodline(kept, 'draconic');
            expect([exemplarRow(back)!.value, back.spellcasting!.tradition], label).toEqual(['primal', 'primal']);
        }
    });

    it('ricarica da JSON: esemplare, abilità e tradizione restano', () => {
        const c = exemplar(draconic(), 'divine');
        const back = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
        expect(exemplarRow(back)!.value).toBe('divine');
        expect(trainedSkills(back)).toEqual(['Intimidation', 'Religion']);
        expect(back.spellcasting!.tradition).toBe('divine');
    });

    it('Stregone come seconda classe: vale l\'esemplare della classe e non c\'è la casella del talento', () => {
        const c = sheet([entry('Sorcerer Dedication', 2, ['draconic'])], {}, {
            secondaryClassId: getClassIdByName('Sorcerer')!, secondaryClassSpecializationId: 'bloodline_draconic', sorcererExemplar: 'primal',
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
        } as Partial<Character>);
        expect(exemplarRow(c)).toBeUndefined();
        expect(rank(c, 'Nature')).toBe(1);
    });

    const dedication = () => getFeats().find(f => f.name === 'Sorcerer Dedication')!;
    it.each([
        ['slug, stirpe in choices', () => ({ featId: dedication().id, choices: ['draconic'] })],
        ['_id, stirpe in choices', () => ({ featId: dedication().rawId!, choices: ['draconic'] })],
        ['_id, stirpe in choiceMap', () => ({ featId: dedication().rawId!, choices: [], choiceMap: { bloodline: 'draconic' } })],
    ])('talento salvato come %s: casella e abilità', (_name, saved) => {
        const c = exemplar(sheet([{ ...entry('Sorcerer Dedication'), ...saved() }], {}), 'divine');
        expect(trainedSkills(c)).toEqual(['Intimidation', 'Religion']);
    });

    it('la classe Stregone non ha una seconda casella dell\'esemplare sotto i talenti', () => {
        const c = sheet([entry('Sorcerer Dedication', 2, ['draconic'])], {}, { classId: getClassIdByName('Sorcerer')!, classSpecializationId: 'bloodline_draconic' } as Partial<Character>);
        expect(exemplarRow(c)).toBeUndefined();
    });
});

describe('6: Dedizione dell\'Oracolo con mistero della Conoscenza, la Conoscenza a scelta', () => {
    const loreRow = (c: Character) => rows(c).find(r => r.id.endsWith('-mysteryLore'));
    const mystery = (c: Character, name: string) => {
        const row = rows(c).find(r => r.id.endsWith('-mystery'))!;
        return recalculateCharacter(row.select(c, row.options.find(o => o.label.toLowerCase().includes(name))!.value));
    };
    const typed = (c: Character, value: string) => recalculateCharacter(loreRow(c)!.select(c, value));
    const oracle = (known: Record<string, number> = {}, over: Partial<Character> = {}) =>
        mystery(sheet([entry('Oracle Dedication')], known, over), 'lore');
    const trainedSkills = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name).sort();

    it('senza la Conoscenza: Religione e Occultismo, la casella la chiede a testo libero con i suggerimenti', () => {
        const c = oracle();
        expect(trainedSkills(c)).toEqual(['Occultism', 'Religion']);
        expect(loreRow(c)!.text).toBe(true);
        expect(loreRow(c)!.options.length).toBeGreaterThan(0);
    });

    it.each([
        ['Library', 'Library Lore'],
        ['warfare lore', 'Warfare Lore'],
        // A skill's name typed as a Lore is a Lore, not that skill
        ['Stealth', 'Stealth Lore'],
    ])('scritto «%s»: addestra %s', (value, name) => {
        const c = typed(oracle(), value);
        expect(trainedSkills(c)).toEqual(['Occultism', 'Religion', name].sort());
    });

    it('cambiata la Conoscenza: la vecchia si perde; vuotata: nessuna', () => {
        const c = typed(typed(oracle(), 'Library'), 'Warfare');
        expect(trainedSkills(c)).toEqual(['Occultism', 'Religion', 'Warfare Lore']);
        expect(trainedSkills(typed(c, ''))).toEqual(['Occultism', 'Religion']);
    });

    it('cambiato mistero: niente casella né Conoscenza; tornando alla Conoscenza si ritrova', () => {
        const other = mystery(typed(oracle(), 'Library'), 'flames');
        expect(loreRow(other)).toBeUndefined();
        expect(rank(other, 'Library Lore')).toBe(0);
        const back = mystery(other, 'lore');
        expect(loreRow(back)!.value).toBe('Library');
        expect(rank(back, 'Library Lore')).toBe(1);
    });

    it('sostitutiva di Religione e Conoscenza insieme: tolta la fonte di Religione, la Conoscenza resta quella', () => {
        let c = typed(oracle({ Religion: 1 }), 'Library');
        c = recalculateCharacter(choose(picks(c)[0], c, 'Stealth'));
        expect([rank(c, 'Stealth'), rank(c, 'Library Lore')]).toEqual([1, 1]);
        const lost = recalculateCharacter({ ...c, manualSkillTraining: [] } as Character);
        expect(trainedSkills(lost)).toEqual(['Library Lore', 'Occultism', 'Religion']);
    });

    it('scheda salvata prima del fix con la sostitutiva: la sostitutiva resta nella sua casella', () => {
        const saved = sheet([entry('Oracle Dedication')], { Religion: 1 });
        const chosen = mystery(saved, 'lore');
        const old = recalculateCharacter(choose(picks(chosen)[0], chosen, 'Stealth'));
        const after = typed(old, 'Library');
        expect(picks(after).map(r => r.value)).toEqual(['Stealth']);
        expect([rank(after, 'Stealth'), rank(after, 'Library Lore')]).toEqual([1, 1]);
    });

    it.each([
        ['en', 'Warfare', 'Warfare Lore'],
        ['it', 'Warfare', 'Conoscenza (Guerra)'],
        ['it', 'warfare lore', 'Conoscenza (Guerra)'],
    // (the mystery is saved as an _id, which the labels have never listed)
    ] as const)('G3 (%s): scritto «%s», il talento elenca «%s» e nient\'altro', (language, value, shown) => {
        const c = typed(oracle(), value);
        expect([...getFeatChoiceDisplayLabels(c, { ...labels, language }).values()]).toEqual([[shown]]);
    });

    it.each(['Lore', '   ', '()'])('G3: «%s» non è una Conoscenza, il talento non elenca niente', value => {
        expect([...getFeatChoiceDisplayLabels(typed(oracle(), value), labels).values()]).toEqual([]);
    });

    it('livello abbassato e rialzato, ricarica: resta; Dedizione tolta: sparisce', () => {
        const c = typed(oracle(), 'Library');
        const low = recalculateCharacter({ ...c, level: 1 } as Character);
        expect(rank(low, 'Library Lore')).toBe(0);
        const back = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify({ ...low, level: 2 }))));
        expect(rank(back, 'Library Lore')).toBe(1);
        expect(rank(recalculateCharacter({ ...back, feats: [] } as Character), 'Library Lore')).toBe(0);
    });

    it('Doppia Classe e Archetipo Gratuito: stessa casella', () => {
        const c = typed(oracle({}, {
            secondaryClassId: getClassIdByName('Rogue')!,
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true, dualClass: true },
        } as Partial<Character>), 'Library');
        expect(rank(c, 'Library Lore')).toBe(1);
    });

    it.each(['Flames', 'Time', 'Battle'])('Conoscenza chiamata come un mistero («%s»): il mistero resta la Conoscenza', name => {
        const before = oracle();
        const c = typed(before, name);
        expect(rows(c).find(r => r.id.endsWith('-mystery'))!.value).toBe(rows(before).find(r => r.id.endsWith('-mystery'))!.value);
        expect(trainedSkills(c)).toEqual(['Occultism', 'Religion', `${name} Lore`].sort());
    });

    const dedication = () => getFeats().find(f => f.name === 'Oracle Dedication')!;
    const lore = () => getOracleMysteryFeatures().find(o => o.slug === 'lore')!;
    it.each([
        ['slug, mistero per slug', () => ({ featId: dedication().id, choices: ['lore'] })],
        ['_id, mistero per _id', () => ({ featId: dedication().rawId!, choices: [lore().id] })],
        ['_id, mistero in choiceMap', () => ({ featId: dedication().rawId!, choices: [], choiceMap: { mystery: lore().id } })],
    ])('talento salvato come %s: casella e Conoscenza',(_name, saved) => {
        const c = typed(sheet([{ ...entry('Oracle Dedication'), ...saved() }], {}), 'Library');
        expect(trainedSkills(c)).toEqual(['Library Lore', 'Occultism', 'Religion']);
    });

    it('gli altri misteri non hanno la casella', () => {
        expect(loreRow(mystery(sheet([entry('Oracle Dedication')]), 'time'))).toBeUndefined();
    });
});

describe('6: classe Oracolo con mistero della Conoscenza, la Conoscenza a scelta', () => {
    const ORACLE = () => getClassIdByName('Oracle')!;
    const slot = (c: Character, id: string) => getFeaturePlanChoices(c, labels).find(r => r.id === id);
    const loreRow = (c: Character, id = 'oracle-mystery-lore') => slot(c, id);
    const mystery = (c: Character, name: string, id = 'classSpecialization') => {
        const row = slot(c, id)!;
        return row.select(c, row.options.find(o => o.label.toLowerCase().includes(name))!.value);
    };
    const typed = (c: Character, value: string, id?: string) => loreRow(c, id)!.select(c, value);
    const oracle = (known: Record<string, number> = {}, over: Partial<Character> = {}) =>
        mystery(sheet([], known, { classId: ORACLE(), ...over }), 'lore');
    const lores = (c: Character) => c.skills.filter(s => / lore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => `${s.name}:${s.proficiency}`).sort();
    const reload = (c: Character) => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
    const dual = () => ({ secondaryClassId: ORACLE(), variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }) as Partial<Character>;

    it('senza la Conoscenza: la casella la chiede a testo libero con i suggerimenti, nessuna in scheda', () => {
        const c = oracle();
        expect(loreRow(c)!.text).toBe(true);
        expect(loreRow(c)!.parentId).toBe('classSpecialization');
        expect(loreRow(c)!.options.length).toBeGreaterThan(0);
        expect(loreRow(c)!.value).toBe('');
        expect(lores(c)).toEqual([]);
        expect(rank(c, 'Occultism')).toBe(1);
    });

    it.each([
        ['Library', 'Library Lore'],
        ['warfare lore', 'Warfare Lore'],
        ['Stealth', 'Stealth Lore'],
    ])('scritto «%s»: la scheda ha %s addestrata', (value, name) => {
        const c = typed(oracle(), value);
        expect(lores(c)).toEqual([`${name}:trained`]);
        expect(rank(c, 'Stealth')).toBe(0);
    });

    it('cambiata la Conoscenza: la vecchia si perde; vuotata: nessuna', () => {
        const c = typed(typed(oracle(), 'Library'), 'Sailing');
        expect(lores(c)).toEqual(['Sailing Lore:trained']);
        expect(lores(typed(c, ''))).toEqual([]);
    });

    // R3 (deciso dal coordinatore): the name stays, only the Lore mystery reads it
    it('R3: con ogni altro mistero la Conoscenza rimasta non cambia nulla; tornando alla Conoscenza si ritrova', () => {
        const c = typed(oracle(), 'Library');
        const mysteryRow = slot(c, 'classSpecialization')!;
        const others = mysteryRow.options.filter(o => !o.label.toLowerCase().includes('lore'));
        expect(others.length).toBeGreaterThan(5);
        for (const { value, label } of others) {
            const kept = mysteryRow.select(c, value);
            const clean = slot(oracle(), 'classSpecialization')!.select(oracle(), value);
            expect([kept.oracleMysteryLore, loreRow(kept), lores(kept)], label).toEqual(['Library', undefined, []]);
            expect(kept.skills.filter(s => s.proficiency !== 'untrained'), label).toEqual(clean.skills.filter(s => s.proficiency !== 'untrained'));
            expect([getSkillTrainingPicks(kept), getSkillTrainingSlots(kept)], label).toEqual([getSkillTrainingPicks(clean), getSkillTrainingSlots(clean)]);
            expect(loreRow(mystery(kept, 'lore'))!.value, label).toBe('Library');
        }
    });

    it('R4: la casella vuotata non lascia il campo vuoto sulla scheda', () => {
        expect('oracleMysteryLore' in typed(typed(oracle(), 'Library'), '')).toBe(false);
    });

    it('riscelto lo stesso mistero: la Conoscenza resta', () => {
        const c = mystery(typed(oracle(), 'Library'), 'lore');
        expect(loreRow(c)!.value).toBe('Library');
    });

    it('cambiata classe: il campo sparisce', () => {
        const c = applyClassSelection(typed(oracle(), 'Library'), getClassIdByName('Fighter')!);
        expect(c.oracleMysteryLore ?? '').toBe('');
        expect(lores(recalculateCharacter(c))).toEqual([]);
    });

    it('seconda classe Oracolo: casella sotto la seconda classe, Conoscenza in scheda', () => {
        const base = mystery(sheet([], {}, dual()), 'lore', 'secondaryClassSpecialization');
        expect(loreRow(base)).toBeUndefined();
        const c = typed(base, 'Library', 'second-oracle-mystery-lore');
        expect(lores(c)).toEqual(['Library Lore:trained']);
        const changed = mystery(c, 'flames', 'secondaryClassSpecialization');
        expect([changed.oracleMysteryLore, lores(changed)]).toEqual(['Library', []]);
        expect(lores(mystery(changed, 'lore', 'secondaryClassSpecialization'))).toEqual(['Library Lore:trained']);
        const left = applySecondaryClassSelection(c, getClassIdByName('Rogue')!);
        expect(left.oracleMysteryLore ?? '').toBe('');
    });

    it('cambiata la seconda classe di un Oracolo di prima classe: la Conoscenza resta', () => {
        const c = typed(oracle({}, { secondaryClassId: getClassIdByName('Rogue')!, variantRules: dual().variantRules }), 'Library');
        expect(applySecondaryClassSelection(c, getClassIdByName('Fighter')!).oracleMysteryLore).toBe('Library');
    });

    it('Conoscenza già data dal background: una voce sola', () => {
        const background = backgrounds.find(b => b.name === 'Acolyte')!;
        const before = oracle({}, { backgroundId: background.id });
        expect(lores(before)).toEqual(['Scribing Lore:trained']);
        const c = typed(before, 'Scribing');
        expect(lores(c)).toEqual(['Scribing Lore:trained']);
        expect(c.skills.filter(s => s.name.toLowerCase() === 'scribing lore')).toHaveLength(1);
        expect(getSkillTrainingSlots(c).totalSlots).toBe(getSkillTrainingSlots(before).totalSlots);
    });

    it('Conoscenza fissa della seconda classe (Comandante, Guerra): una voce sola, al suo grado', () => {
        const before = oracle({}, { level: 7, secondaryClassId: getClassIdByName('Commander')!, variantRules: dual().variantRules });
        const c = typed(before, 'Warfare');
        expect(lores(c)).toEqual(['Warfare Lore:master']);
        expect(c.skills.filter(s => s.name.toLowerCase() === 'warfare lore')).toHaveLength(1);
    });

    it('Conoscenza già presa con Conoscenza Aggiuntiva: una voce sola, al grado più alto', () => {
        const before = mystery(sheet([lore('Library')], {}, { classId: ORACLE(), level: 7 }), 'lore');
        expect(lores(before)).toEqual(['Library Lore:master']);
        const c = typed(before, 'Library');
        expect(lores(c)).toEqual(['Library Lore:master']);
        expect(c.skills.filter(s => s.name.toLowerCase() === 'library lore')).toHaveLength(1);
    });

    it('le abilità libere restano quante erano; una Conoscenza presa a mano come ripiego libera il suo posto', () => {
        const before = oracle();
        const c = typed(before, 'Library');
        expect(getSkillTrainingSlots(c).totalSlots).toBe(getSkillTrainingSlots(before).totalSlots);
        const manual = oracle({}, { manualSkillTraining: ['Library Lore', 'Stealth'] });
        expect(getSkillTrainingPicks(manual)).toHaveLength(2);
        const chosen = typed(manual, 'Library');
        expect(getSkillTrainingPicks(chosen)).toEqual(['Stealth']);
        expect(chosen.skills.filter(s => s.name.toLowerCase() === 'library lore')).toHaveLength(1);
    });

    it('incremento al 3° sulla Conoscenza: esperta; livello abbassato e rialzato e ricarica: resta', () => {
        const c = recalculateCharacter({ ...typed(oracle(), 'Library'), level: 3, skillIncreases: { 3: 'Library Lore' } } as Character);
        expect(lores(c)).toEqual(['Library Lore:expert']);
        const low = recalculateCharacter({ ...c, level: 1 } as Character);
        expect(lores(low)).toEqual(['Library Lore:trained']);
        expect(lores(reload({ ...low, level: 3 } as Character))).toEqual(['Library Lore:expert']);
    });

    it('la Dedizione che dà la stessa Conoscenza la vede già addestrata e offre la sostitutiva', () => {
        const base = (c: Character) => recalculateCharacter({ ...c, feats: [entry('Commander Dedication')] } as Character);
        const without = base(oracle({}, { level: 2 }));
        const same = base(typed(oracle({}, { level: 2 }), 'Warfare'));
        expect(picks(same).length).toBe(picks(without).length + 1);
    });

    it('scheda vecchia senza il campo, o con un valore non stringa: nessun campo; il nome salvato resta', () => {
        expect('oracleMysteryLore' in migrateCharacter({})).toBe(false);
        expect('oracleMysteryLore' in migrateCharacter({ oracleMysteryLore: 5 })).toBe(false);
        expect(migrateCharacter({ oracleMysteryLore: 'Library' }).oracleMysteryLore).toBe('Library');
    });

    it('campo rimasto senza il mistero della Conoscenza: non dà niente', () => {
        const flames = recalculateCharacter({ ...mystery(oracle(), 'flames'), oracleMysteryLore: 'Library' } as Character);
        const fighter = sheet([], {}, { oracleMysteryLore: 'Library' } as Partial<Character>);
        expect([lores(flames), lores(fighter)]).toEqual([[], []]);
    });
});

describe('Conoscenza a scelta, casi comuni a classe e Dedizione', () => {
    const lored = (value: string) => {
        const row = (c: Character) => rows(c).find(r => r.id.endsWith('-mystery'))!;
        const dedication = sheet([entry('Oracle Dedication')]);
        const withMystery = recalculateCharacter(row(dedication).select(dedication, row(dedication).options.find(o => o.label.toLowerCase().includes('lore'))!.value));
        const box = rows(withMystery).find(r => r.id.endsWith('-mysteryLore'))!;
        return recalculateCharacter(box.select(withMystery, value));
    };
    const classLored = (value: string) => {
        const base = sheet([], {}, { classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_lore' } as Partial<Character>);
        return recalculateCharacter(getFeaturePlanChoices(base, labels).find(r => r.id === 'oracle-mystery-lore')!.select(base, value));
    };
    const trainedLores = (c: Character) => c.skills.filter(s => /(^|\s)lore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => s.name);

    it.each(['Lore', 'lore', '   ', '()'])('scritto «%s», che non è un argomento: nessuna Conoscenza addestrata', value => {
        expect([trainedLores(classLored(value)), trainedLores(lored(value))]).toEqual([[], []]);
    });

    it('le migrazioni all\'apertura della scheda lasciano Conoscenza ed esemplare sul talento', () => {
        const withExemplar = sheet([{ ...entry('Sorcerer Dedication', 2, ['draconic']), featId: feat('Sorcerer Dedication').rawId!, choiceMap: { draconicExemplar: 'primal' } } as Entry]);
        for (const before of [lored('Library'), withExemplar]) {
            const after = recalculateCharacter(migrateFeatPlanChoices(migrateFeatIds(migrateCharacter(JSON.parse(JSON.stringify(before))))));
            expect(after.feats[0].choiceMap).toMatchObject(before.feats[0].choiceMap!);
            expect(after.skills.filter(s => s.proficiency !== 'untrained')).toEqual(before.skills.filter(s => s.proficiency !== 'untrained'));
        }
    });
});

describe('revisione 775', () => {
    const all = () => skills.filter(s => s.id !== 'lore').map(s => s.name);
    const grantRows = (c: Character) => rows(c).filter(r => r.id.includes('grantPick_'));

    it.each([0, 1])('G4: resta una sola abilità da alzare, scelta nella casella %i: l\'altra casella non resta vuota', box => {
        let c = sheet([entry('Old Soul', 13)], {}, { level: 13, manualSkillTraining: all().filter(s => s !== 'Nature') } as Partial<Character>);
        expect(grantRows(c)).toHaveLength(2);
        c = recalculateCharacter(grantRows(c)[box].select(c, 'Nature'));
        expect(grantRows(c).map(r => r.value)).toEqual(['Nature']);
        expect(rank(c, 'Nature')).toBe(1);
        c = recalculateCharacter(grantRows(c)[0].select(c, ''));
        expect(grantRows(c)).toHaveLength(2);
    });

    it('G11: la Conoscenza di un\'altra Dedizione uguale a quella di classe dà una voce sola', () => {
        for (const name of ['War Mage Dedication', 'Ulfen Guard Dedication']) {
            const base = sheet([entry(name)], {}, { classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_lore' } as Partial<Character>);
            const granted = base.skills.find(s => / lore$/i.test(s.name) && s.proficiency !== 'untrained');
            expect(granted, name).toBeDefined();
            // the class Lore alone trains it, so «one entry» below is not true for want of the second source
            const alone = sheet([], {}, { classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_lore', oracleMysteryLore: granted!.name } as Partial<Character>);
            expect(alone.skills.find(s => s.name === granted!.name)?.proficiency, name).toBe('trained');
            const c = recalculateCharacter({ ...base, oracleMysteryLore: granted!.name } as Character);
            expect(c.skills.filter(s => s.name.toLowerCase() === granted!.name.toLowerCase()), name).toHaveLength(1);
        }
    });

    // taken as from the catalogue: the Dedication also materializes its bonus Additional Lore, which must not count as «already trained»
    it.each(['War Mage Dedication', 'Ulfen Guard Dedication'])('G11, %s con la sua Conoscenza Aggiuntiva: la sostitutiva c\'è solo se il mistero ha la stessa Conoscenza', name => {
        const dedication = feat(name);
        const taken = (oracleMysteryLore?: string) => {
            const base = sheet([], {}, { classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_lore', oracleMysteryLore } as Partial<Character>);
            return recalculateCharacter(applyFeatSelection(base, { feat: dedication, source: 'class', slotType: 'class', level: 2, grantedItems: parseGrantedItems(dedication) }, 0)!);
        };
        const picks = (c: Character) => getFeatPlanChoices(c, labels).filter(r => r.id.includes('grantPick_'));
        const warfare = (c: Character) => c.skills.filter(s => s.name.toLowerCase() === 'warfare lore').map(s => s.proficiency);

        const same = taken('Warfare');
        expect(same.feats.filter(f => f.source === 'bonus' && f.featId === 'additional-lore')).toHaveLength(1);
        expect(warfare(same)).toEqual(['trained']);
        expect(picks(same)).toHaveLength(1);
        expect(rank(recalculateCharacter(picks(same)[0].select(same, 'Library')), 'Library Lore')).toBe(1);

        for (const other of [taken(), taken('Library')]) {
            expect(warfare(other)).toEqual(['trained']);
            expect(picks(other)).toHaveLength(0);
        }
    });

    // R1: two Dedications of one level are judged in list order: the replacement moves with it, plan and sheet together
    it.each(['strega prima', 'psichica prima'])('R1, %s: la casella della sostitutiva c\'è dove la scheda la conta', order => {
        const witch = entry('Witch Dedication', 2, ['baba-yaga']);
        const psychic = entry('Psychic Dedication');
        let c = sheet(order === 'strega prima' ? [witch, psychic] : [psychic, witch]);
        const replacements = (x: Character) => getFeatPlanChoices(x, labels).filter(r => /conditionalSkill|grantPick_/.test(r.id));
        expect(replacements(c)).toHaveLength(1);
        expect(replacements(c)[0].id.includes('conditionalSkill')).toBe(order === 'strega prima');
        c = recalculateCharacter(replacements(c)[0].select(c, order === 'strega prima' ? 'medicine' : 'Medicine'));
        expect(rank(c, 'Medicine')).toBe(1);
    });

    // G8, G9: a sheet saved with the choices only in choiceMap is copied into `choices` by every recalculation
    it('G8, G9: forme salvate solo in choiceMap, etichette e Colpi Incantati le leggono', () => {
        const oracle = sheet([{ ...entry('Oracle Dedication', 2, []), choiceMap: { mystery: getOracleMysteryFeatures().find(f => /^lore$/i.test(f.name))!.id, mysteryLore: 'Library' } } as Entry]);
        expect([...getFeatChoiceDisplayLabels(oracle, labels).values()]).toEqual([['Library Lore']]);
        const sorcerer = sheet([{ ...entry('Sorcerer Dedication', 2, []), choiceMap: { 'sorcerer-dedication_bloodline_0': 'draconic', draconicExemplar: 'occult' } } as Entry,
            entry('Bespell Strikes', 4)], {}, { level: 4 });
        // the recalculation copies the saved bloodline into `choices`, where the labels and the Strike read it
        expect(sorcerer.feats[0].choices?.[0]).toBe('draconic');
        expect(getBespellTradition(sorcerer)).toBe('occult');
    });

    // R7: the Dedication is refused to a second-class Sorcerer
    it('R7: con la seconda classe Stregone la Dedizione non è consentita', () => {
        const c = sheet([], {}, { secondaryClassId: getClassIdByName('Sorcerer')!, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } as Partial<Character>);
        expect(checkPrerequisites(feat('Sorcerer Dedication'), c).unmet).toContain('Not already a member of this class');
        expect(checkPrerequisites(feat('Sorcerer Dedication'), sheet([])).unmet).not.toContain('Not already a member of this class');
    });
});

// 13: the stale label was reproduced only on a hand-built entry (no screen ever saved it). This guards the real path.
describe('13: scheda compilata dal piano, le etichette seguono le scelte', () => {
    it('due sostitutive, ricarica, cambio della prima, drago e ritorno: elencate quelle vere', () => {
        const pick = (c: Character, end: string, value: string) => recalculateCharacter(rows(c).find(r => r.id.endsWith(end))!.select(c, value));
        const shown = (c: Character) => [...getFeatChoiceDisplayLabels(c, labels).values()][0];
        const reload = (c: Character) => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
        let c = sheet([entry('Summoner Dedication')], { Diplomacy: 1, Religion: 1 });
        c = pick(c, 'eidolonType', 'angel');
        c = pick(pick(c, 'grantPick_0', 'Arcana'), 'grantPick_1', 'Society');
        c = pick(reload(c), 'grantPick_0', 'Nature');
        expect(shown(c)).toEqual(['Angel Eidolon', 'Nature', 'Society']);
        expect([rank(c, 'Nature'), rank(c, 'Society'), rank(c, 'Arcana')]).toEqual([1, 1, 0]);
        c = pick(pick(c, 'eidolonType', 'dragon'), 'eidolonTradition', 'arcane');
        c = reload(pick(c, 'eidolonType', 'angel'));
        expect(shown(c)).toEqual(['Angel Eidolon', 'Nature', 'Society']);
        expect(picks(c).map(r => r.value)).toEqual(['Nature', 'Society']);
        expect(inactive(c)).toEqual([]);
    });
});

describe('8b: la sostitutiva non offre l\'altra abilità che il talento concede', () => {
    // Summoner: the angel eidolon gives Diplomacy and Religion; Campfire Chronicler: Religion and Survival
    const CASES: Array<[string, string[], string, string]> = [
        ['Summoner Dedication', ['angel'], 'Diplomacy', 'Religion'],
        ['Summoner Dedication', ['angel'], 'Religion', 'Diplomacy'],
        ['Campfire Chronicler Dedication', [], 'Religion', 'Survival'],
        ['Campfire Chronicler Dedication', [], 'Survival', 'Religion'],
    ];
    const withPicks = (name: string, chosen: string[], known: string[]) =>
        sheet([entry(name, 2, chosen)], Object.fromEntries(known.map(s => [s, 1])));

    it.each(CASES)('%s %j con %s già posseduta: non offre %s', (name, chosen, had, other) => {
        const boxes = picks(withPicks(name, chosen, [had]));
        expect(boxes).toHaveLength(1);
        expect(values(boxes[0])).not.toContain(other);
        expect(values(boxes[0])).toContain('Arcana');
    });

    it.each([
        ['Summoner Dedication', ['angel'], ['Diplomacy', 'Religion']],
        ['Campfire Chronicler Dedication', [], ['Religion', 'Survival']],
    ] as Array<[string, string[], string[]]>)('%s con entrambe: due caselle, nessuna offre le concesse', (name, chosen, granted) => {
        const boxes = picks(withPicks(name, chosen, granted));
        expect(boxes).toHaveLength(2);
        for (const box of boxes) for (const skill of granted) expect(values(box)).not.toContain(skill);
    });

    it.each(CASES)('%s %j, scheda salvata con la sostitutiva di %s uguale a %s: resta visibile e si cambia', (name, chosen, had, other) => {
        const saved = withPicks(name, chosen, [had]);
        const old = recalculateCharacter(picks(saved)[0].select(saved, other));
        const box = picks(old)[0];
        expect(box.value).toBe(other);
        const fixed = recalculateCharacter(choose(box, old, 'Arcana'));
        expect(rank(fixed, 'Arcana')).toBe(1);
    });

    it('guardia: ogni concessione con due sostitutive libere esclude le abilità concesse', () => {
        const missing = getFeatSkillGrantNames().filter(n => {
            const grant = getFeatSkillGrantByName(n)!;
            const free = grant.steps.filter(s => s.already?.pick.kind === 'skill' && !s.already.pick.options);
            return free.length > 1 && !grant.excludeGranted;
        });
        expect(missing).toEqual([]);
    });
});

describe('18: una scelta di abilità non offre ciò che non si alzerebbe', () => {
    const offered = (name: string, known: Record<string, number>, box = 0) => {
        const found = picks(trial(name, known))[box];
        return found ? values(found) : [];
    };

    it.each([
        ['Magaambyan Attendant Dedication', { Arcana: 1 }, [], ['Arcana', 'Nature']],
        ['Magaambyan Attendant Dedication', { Arcana: 3 }, ['Arcana'], ['Nature']],
        ['Pathfinder Agent Dedication', { Arcana: 3 }, ['Arcana', 'Lore'], ['Nature', 'Stealth']],
        ['Oatia Skysage Dedication', { Occultism: 2 }, ['Occultism'], ['Astronomy Lore']],
        ['Oatia Skysage Dedication', { Occultism: 1 }, [], ['Occultism', 'Astronomy Lore']],
        ['Oatia Skysage Dedication', { 'Astronomy Lore': 1 }, ['Astronomy Lore'], ['Occultism']],
        ['Know the Beat', { 'Legal Lore': 1 }, ['Legal Lore'], ['Guild Lore']],
        ['Old Soul', { Arcana: 1 }, ['Arcana', 'Lore'], ['Nature']],
    ] as Array<[string, Record<string, number>, string[], string[]]>)('%s con %j: senza %j', (name, known, out, in_) => {
        const list = offered(name, known);
        for (const value of out) expect(list).not.toContain(value);
        for (const value of in_) expect(list).toContain(value);
    });

    it('Old Soul: anche la seconda casella non offre l\'abilità già addestrata', () => {
        expect(offered('Old Soul', { Arcana: 1 }, 1)).not.toContain('Arcana');
        expect(offered('Old Soul', { Arcana: 1 }, 1)).toContain('Nature');
    });

    // Eccezione: in Hedge Mage la scelta decide anche la tradizione degli incantesimi (Impossible Magic)
    it('Hedge Mage con le quattro abilità già esperte: offre comunque le quattro', () => {
        const c = trial('Hedge Mage Dedication', { Arcana: 2, Nature: 2, Occultism: 2, Religion: 2 });
        expect(values(picks(c)[0])).toEqual(['Arcana', 'Nature', 'Occultism', 'Religion']);
    });

    it('Hedge Mage con Arcano maestro: scegliendo Arcano la tradizione è arcana e il grado non cambia', () => {
        const c = sheet([entry('Hedge Mage Dedication', 8), entry('Basic Hedge Mage Spellcasting', 10)], { Arcana: 3 }, { level: 10 });
        const chosen = recalculateCharacter(choose(picks(c)[0], c, 'Arcana'));
        expect(getDedicationSpellcastingList(chosen)[0].tradition).toBe('arcane');
        expect(rank(chosen, 'Arcana')).toBe(3);
    });

    it('scheda salvata con una scelta ora filtrata: resta visibile e la scheda non cambia', () => {
        const c = trial('Magaambyan Attendant Dedication', { Arcana: 3 });
        const old = recalculateCharacter(picks(c)[0].select(c, 'Arcana'));
        expect(picks(old)[0].value).toBe('Arcana');
        expect(values(picks(old)[0])).toContain('Arcana');
        expect(rank(old, 'Arcana')).toBe(3);
        expect(rank(recalculateCharacter(choose(picks(old)[0], old, 'Nature')), 'Nature')).toBe(1);
    });

    // La scelta salvata viene alzata DOPO da un incremento di livello successivo al talento: resta nel menu e la scheda non cambia
    it.each([
        ['Pathfinder Agent Dedication', 2],
        ['Old Soul', 1],
    ] as Array<[string, number]>)('%s al %i, abilità poi incrementata al 3°: la voce salvata resta e diventa esperta', (name, level) => {
        const base = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 7, feats: [entry(name, level)] } as unknown as Character;
        const fresh = recalculateCharacter(base);
        const chosen = picks(fresh)[0].select(fresh, 'Nature');
        const later = recalculateCharacter({ ...chosen, skillIncreases: { 3: 'Nature' } } as Character);
        expect(picks(later)[0].value).toBe('Nature');
        expect(values(picks(later)[0])).toContain('Nature');
        expect(rank(later, 'Nature')).toBe(2);
    });

    it('menu in italiano: le voci del menu filtrato hanno il nome italiano dell\'abilità', () => {
        const italian = { t: (k: string) => k, getName: (e: { name: string; nameIt?: string }) => e.nameIt ?? e.name, language: 'it' as const };
        const row = getFeatPlanChoices(trial('Old Soul', { Arcana: 1 }), italian, 0).find(r => r.id.includes('grantPick_'))!;
        expect(row.options.find(o => o.value === 'Nature')?.label).toBe(skills.find(s => s.id === 'nature')!.nameIt);
    });

    // Il retaggio si giudica al 1° livello, prima degli incrementi: un'abilità solo addestrata lì diventa esperta al 5°
    it.each([1, 2])('Lorekeeper Shisk, abilità poi a grado %i: resta offerta', known => {
        const heritage = getHeritages().find(h => h.name === 'Lorekeeper Shisk')!;
        const c = sheet([], { Arcana: known }, { heritageId: heritage.id });
        const row = getFeaturePlanChoices(c, labels).find(r => r.options?.some(o => o.value === 'Nature') && r.options?.some(o => o.value === 'Survival'))!;
        expect(values(row)).toContain('Arcana');
    });

    it('Dual Studies con l\'abilità solo addestrata: offerta (diventa esperta al 7°)', () => {
        expect(offered('Dual Studies', { Arcana: 1 })).toContain('Arcana');
    });

    it('Dual Studies con l\'abilità già esperta: non offerta a sé, offerta all\'eidolon', () => {
        const boxes = picks(trial('Dual Studies', { Arcana: 2 }));
        expect(boxes).toHaveLength(2);
        expect(values(boxes[0])).not.toContain('Arcana');
        expect(values(boxes[1])).toContain('Arcana');
    });

    it('le voci filtrate restano abilità vere (nessuna categoria «Conoscenza»)', () => {
        const names = skills.filter(s => s.id !== 'lore').map(s => s.name);
        for (const value of offered('Pathfinder Agent Dedication', {})) expect(names).toContain(value);
    });
});
