import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getInitiativeCheck, getInitiativeSkills, getSelectedInitiativeSkill, getInitiativeSkillName, getInitiativeReadiness, createManualInitiativeRoll } from './initiativeSkill';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions, getSkillConditionExisting } from './conditionModifiers';
import { localizeSourceName } from './sourceNameLabel';
import { getArmorPenalties } from './armorPenalties';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier, sumArmedModifiers } from './optionalRollStore';
import { getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { getConditions } from '../data/pf2e-loader';

const base = (overrides: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 6, ...overrides });
const options = (c: Character) => getInitiativeSkills(c).map(o => o.id);
const feat = (featId: string, level = 4): Character['feats'][number] => ({ featId, level, source: 'class' });
const skillValues = (c: Character) => calculateSkills(c, calculateConditionPenalties(getEffectiveConditions(c)), getArmorPenalties(0, null));

describe('initiative skills', () => {
    afterEach(clearArmedModifiers);

    it('keeps Perception as the legacy default and permits Avoid Notice for non-rogues', () => {
        const c = base();
        expect(getSelectedInitiativeSkill(c)).toBe('perception');
        expect(options(c)).toEqual(['perception', 'stealth']);
        expect(getInitiativeReadiness(c, 'stealth').canRoll).toBe(false);
        expect(getInitiativeReadiness({ ...c, initiativeRequirementsMet: true }, 'stealth').canRoll).toBe(true);
    });
    it('offers Deception to rogues, including the active secondary class', () => {
        expect(options(base({ classId: getClassIdByName('Rogue')! }))).toContain('deception');
        const c = base({ secondaryClassId: getClassIdByName('Rogue')!, variantRules: { ...createEmptyCharacter().variantRules!, dualClass: true } });
        expect(options(c)).toContain('deception');
        expect(options({ ...c, variantRules: { ...c.variantRules!, dualClass: false } })).not.toContain('deception');
    });
    it.each(['surprise-attack', 'io6eJGrw701WbmYe'])('resolves the assassin Surprise Attack identifier %s', id => {
        const feats = [feat('assassin-dedication', 2), feat(id)];
        expect(options(base({ feats }))).toContain('deception');
        expect(options(base({ level: 3, feats }))).not.toContain('deception');
        expect(options(base({ feats: [feat(id)] }))).not.toContain('deception');
    });
    it('does not confuse Assassin Dedication with Surprise Attack', () => {
        expect(options(base({ feats: [feat('iBmqKjsq4iTtoqvl', 2)] }))).not.toContain('deception');
    });
    it.each(['solo-dancer', '0Rr1uS9pmYa5j9f9'])('allows unconditional Performance initiative for Solo Dancer %s', id => {
        const c = base({ feats: [feat('fan-dancer-dedication', 2), feat(id)], initiativeSkill: 'performance' });
        expect(options(c)).toContain('performance');
        expect(getInitiativeReadiness(c, 'performance').canRoll).toBe(true);
    });
    it.each(['swift-tracker', 'c5ns35FLvvxjimuH'])('offers Survival for Swift Tracker %s without activating its movement effect', id => {
        const c = base({ feats: [feat(id, 6)], initiativeSkill: 'survival' });
        expect(options(c)).toContain('survival');
        expect(getInitiativeReadiness(c, 'survival').canRoll).toBe(false);
    });
    it('unlocks Warfare Lore at Commander level 3 and retains a temporarily unavailable choice', () => {
        const c = base({ classId: getClassIdByName('Commander')!, initiativeSkill: 'warfare-lore', skills: [{ name: 'Warfare Lore', ability: 'int', proficiency: 'expert' }] });
        expect(options(c)).toContain('warfare-lore');
        const lowered = { ...c, level: 2 };
        expect(getSelectedInitiativeSkill(lowered)).toBe('perception');
        expect(lowered.initiativeSkill).toBe('warfare-lore');
        expect(getSelectedInitiativeSkill({ ...lowered, level: 3 })).toBe('warfare-lore');
    });
    it.each(['dueling-acumen', 'Y2Tb87cd2P3WAa5j'])('supports contextual Dueling Lore through %s', id => {
        expect(options(base({ feats: [feat('aldori-duelist-dedication', 2), feat(id, 2)], skills: [{ name: 'Dueling Lore', ability: 'int', proficiency: 'trained' }] }))).toContain('dueling-lore');
    });
    it('makes dueling skills contextual and permits any concrete skill with GM approval', () => {
        expect(options(base({ initiativeContext: 'duel' }))).toContain('intimidation');
        const c = base({ initiativeContext: 'gm', skills: [{ name: 'Sailing Lore', ability: 'int', proficiency: 'trained' }, { name: 'Lore', ability: 'int', proficiency: 'trained' }] });
        expect(options(c)).toEqual(expect.arrayContaining(['arcana', 'performance', 'society', 'sailing-lore']));
        expect(options(c)).not.toContain('lore');
        expect(getSelectedInitiativeSkill({ ...c, initiativeSkill: 'invented-skill' })).toBe('perception');
    });
    it.each(['battle-planner', 'qvLcZGsV0HP2O0CG'])('requires a previous result for Battle Planner %s', id => {
        const c = base({ feats: [feat(id, 2)], skills: [{ name: 'Warfare Lore', ability: 'int', proficiency: 'expert' }], initiativeSkill: 'warfare-lore', initiativeRequirementsMet: true });
        expect(getInitiativeReadiness(c, 'warfare-lore').canRoll).toBe(false);
        expect(getInitiativeReadiness({ ...c, initiativeUseBattlePlan: true, initiativePreparedTotal: 28 }, 'warfare-lore')).toEqual({ canRoll: true, prepared: true });
        expect(getInitiativeReadiness({ ...c, initiativeUseBattlePlan: true, initiativePreparedTotal: NaN }, 'warfare-lore').canRoll).toBe(false);
    });
    it('uses sheet totals, including armor penalties and buffs, rather than recomputing skill proficiency', () => {
        const c = base({ initiativeSkill: 'stealth', abilityScores: { ...base().abilityScores, dex: 18 }, skills: [{ name: 'Stealth', ability: 'dex', proficiency: 'expert' }], buffs: [{ id: 'init', name: 'Initiative', source: 'test', type: 'circumstance', bonus: 2, selector: 'initiative' }] });
        const values = calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, { strength: 3, checkPenalty: -3 }));
        const stealth = values.find(s => s.id === 'stealth')!;
        expect(getInitiativeCheck(c, 3, values).modifier).toBe(stealth.modifier + 2);
        // `initiative-stealth`: the selector of the bonuses that hold only with that statistic (initiativeStatistic.ts), as `initiative-perception` already did
        expect(getInitiativeCheck(c, 3, values).selectors).toEqual(['initiative', 'initiative-stealth', 'skill-stealth']);
    });
    it('shares typed bonus pools across the chosen skill and initiative', () => {
        const c = base({ initiativeSkill: 'stealth', buffs: [
            { id: 'skill', name: 'Skill', source: 'test', type: 'circumstance', bonus: 2, selector: 'skill-stealth' },
            { id: 'init', name: 'Initiative', source: 'test', type: 'circumstance', bonus: 3, selector: 'initiative' },
            { id: 'per', name: 'Perception only', source: 'test', type: 'status', bonus: 9, selector: 'perception' },
        ] });
        const values = skillValues(c);
        expect(getInitiativeCheck(c, 40, values).modifier).toBe(values.find(s => s.id === 'stealth')!.modifier + 1);
    });
    it('a trained skill already includes Heroism ("skill-*", status): an initiative status bonus does not add on top of it', () => {
        const c = base({ initiativeSkill: 'stealth', skills: [{ name: 'Stealth', ability: 'dex', proficiency: 'trained' }], buffs: [
            { id: 'hero', name: 'Heroism', source: 'effect:heroism', type: 'status', bonus: 1, selector: 'skill-*' },
            { id: 'init', name: 'Initiative', source: 'test', type: 'status', bonus: 1, selector: 'initiative' },
        ] });
        const values = skillValues(c);
        const stealth = values.find(s => s.id === 'stealth')!;
        const plain = skillValues({ ...c, buffs: [] }).find(s => s.id === 'stealth')!;
        expect(stealth.modifier).toBe(plain.modifier + 1);
        // status +1 (Heroism, in the sheet total) and status +1 (initiative): the highest applies, so +1 overall
        expect(getInitiativeCheck(c, 5, values).modifier).toBe(plain.modifier + 1);
    });
    it('Untrained Improvisation is not counted as a base buff for a trained skill, but is for an untrained one', () => {
        const ui = { id: 'ui', name: 'Untrained Improvisation', source: 'feat:Untrained Improvisation', type: 'circumstance' as const, bonus: 3, selector: 'skill-*' as const };
        const init = { id: 'init', name: 'Initiative', source: 'test', type: 'circumstance' as const, bonus: 1, selector: 'initiative' as const };
        const trained = base({ initiativeSkill: 'stealth', skills: [{ name: 'Stealth', ability: 'dex', proficiency: 'trained' }], buffs: [ui, init] });
        const tv = skillValues(trained);
        expect(getInitiativeCheck(trained, 5, tv).modifier).toBe(tv.find(s => s.id === 'stealth')!.modifier + 1);
    });
    it('does not add initiative item bonuses on top of ABP Perception potency', () => {
        const c = base({ level: 13, variantRules: { ...base().variantRules!, automaticBonusProgression: true }, buffs: [{ id: 'init', name: 'Item', source: 'test', type: 'item', bonus: 2, selector: 'initiative' }] });
        const perception = getPerceptionMod(c, calculateConditionPenalties([]));
        expect(getInitiativeCheck(c, perception, []).modifier).toBe(perception);
    });
    it('uses the worse status penalty shared by the skill and initiative', () => {
        const c = base({ initiativeSkill: 'stealth', buffs: [
            { id: 'skill', name: 'Skill', source: 'test', type: 'status', bonus: -2, selector: 'skill-stealth' },
            { id: 'init', name: 'Initiative', source: 'test', type: 'status', bonus: -3, selector: 'initiative' },
        ] });
        const values = skillValues(c);
        expect(getInitiativeCheck(c, 5, values).modifier).toBe(values.find(s => s.id === 'stealth')!.modifier - 1);
    });
    it('does not stack an initiative status penalty with frightened already included in the skill', () => {
        const c = base({ initiativeSkill: 'stealth', conditions: [{ id: 'frightened', value: 2 }], buffs: [{ id: 'init', name: 'Init', source: 'test', type: 'status', bonus: -1, selector: 'initiative' }] });
        const values = skillValues(c);
        expect(getInitiativeCheck(c, 5, values).modifier).toBe(values.find(s => s.id === 'stealth')!.modifier);
    });
    it('requires the tome paragon confirmation and combines its bonus with other circumstance bonuses', () => {
        const c = base({ level: 17, classId: getClassIdByName('Thaumaturge')!, thaumaturgeImplements: { implements: ['tome'] }, skills: [{ name: 'Esoteric Lore', ability: 'cha', proficiency: 'legendary' }], initiativeSkill: 'esoteric-lore', buffs: [{ id: 'init', name: 'Init', source: 'test', type: 'circumstance', bonus: 2, selector: 'initiative' }] });
        expect(options(c)).toContain('esoteric-lore');
        expect(getInitiativeReadiness(c, 'esoteric-lore').canRoll).toBe(false);
        const values = skillValues(c);
        const lore = values.find(s => s.name === 'Esoteric Lore')!;
        expect(getInitiativeCheck(c, 5, values).modifier).toBe(lore.modifier + 2);
        expect(getInitiativeCheck({ ...c, initiativeRequirementsMet: true }, 5, values).modifier).toBe(lore.modifier + 3);
        expect(options({ ...c, level: 16 })).not.toContain('esoteric-lore');
    });
    it('previews repeatedly without consumption and consumes both selectors as a single typed pool', () => {
        const c = base({ initiativeSkill: 'stealth' });
        const check = getInitiativeCheck(c, 5, skillValues(c));
        setArmedModifier({ id: 'both', name: 'Both', bonus: 2, bonusType: 'circumstance', selectors: ['initiative', 'skill-stealth'], conditions: [], source: 'test' }, true);
        setArmedModifier({ id: 'skill', name: 'Skill', bonus: 3, bonusType: 'circumstance', selectors: ['skill-stealth'], conditions: [], source: 'test' }, true);
        setArmedModifier({ id: 'perception', name: 'Perception', bonus: 10, bonusType: 'status', selectors: ['perception'], conditions: [], source: 'test' }, true);
        expect(sumArmedModifiers(check.selectors, check.existingBonuses)).toBe(3);
        expect(sumArmedModifiers(check.selectors, check.existingBonuses)).toBe(3);
        expect(getArmedModifiers()).toHaveLength(3);
        expect(applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses).modifier).toBe(check.modifier + 3);
        expect(getArmedModifiers().map(m => m.id)).toEqual(['perception']);
    });
    it('keeps skill selection through JSON migration and localizes legacy session values', () => {
        const c = base({ initiativeSkill: 'stealth' });
        expect(migrateCharacter(JSON.parse(JSON.stringify(c))).initiativeSkill).toBe('stealth');
        expect(getInitiativeSkillName('stealth', 'it')).toBe('Furtività');
        expect(getInitiativeSkillName(undefined, 'it')).toBe('Percezione');
        expect(getInitiativeSkillName('warfare-lore', 'it')).toBe(getInitiativeSkillName('warfare lore', 'it'));
    });
    it('gives back the hyphen and the apostrophe that the option id loses', () => {
        const c = base({ initiativeContext: 'gm', skills: [{ name: 'Fortune-Telling Lore', ability: 'int', proficiency: 'trained' }] });
        const id = getInitiativeSkills(c).map(o => o.id).find(o => o.endsWith('-lore'))!;
        expect(id).toBe('fortune-telling-lore');
        expect(getInitiativeSkillName(id, 'it')).toBe('Sapienza (Predizione del Futuro)');
        expect(getInitiativeSkillName(id, 'en')).toBe('Fortune-Telling Lore');
        expect(getInitiativeSkillName('creations-forge-lore', 'it')).toBe('Sapienza (Fucina della Creazione)');
        expect(getInitiativeSkillName('hero-god-lore', 'it')).toBe('Sapienza (Dei Eroi)');
        expect(getInitiativeSkillName('xin-edasseril-lore', 'it')).toBe('Sapienza (Xin-Edasseril)');
        // a free Lore, unknown to the translations, keeps the old rendering
        expect(getInitiativeSkillName('sky-pirate-lore', 'en')).toBe('Sky Pirate Lore');
    });
    it('records a physical d20 and reuses a prepared total without inventing a new die', () => {
        const physical = createManualInitiativeRoll('stealth', 12, 29, 'Initiative (Stealth)', { id: 'physical', timestamp: 100 }, 17);
        expect(physical).toMatchObject({ kind: 'initiative', initiativeSkill: 'stealth', modifier: 12, total: 29, formula: '1d20+12' });
        expect(physical.rolls[0].results).toEqual([17]);
        const prepared = createManualInitiativeRoll('warfare-lore', 12, 28, 'Battle Planner', { id: 'prepared', timestamp: 100 });
        expect(prepared).toMatchObject({ kind: 'initiative', initiativeSkill: 'warfare-lore', modifier: 0, total: 28, formula: '28', rolls: [] });
    });
});

/**
 * «You take a –2 status penalty to Perception checks for initiative and checks that involve sound but also rely on other senses» (Player Core, «Deafened»):
 * sull'iniziativa con la Percezione vale sempre, quindi è automatico; sulle altre prove resta una spunta.
 */
describe('Assordato (Deafened): automatico sull\'iniziativa con la Percezione, spunta sul resto', () => {
    afterEach(clearArmedModifiers);
    const deafened = () => getConditions().find(c => c.name === 'Deafened')!.id;
    const deaf = (extra: Character['conditions'] = []) => base({ conditions: [{ id: deafened() }, ...extra] });
    const tick = (c: Character, selector: string) => getOptionalRollModifiers(c, selector).filter(m => m.name === 'Deafened');
    /** Initiative total of a Perception roll: `sheetPerception` already holds the always-on condition penalties */
    const rollInitiative = (c: Character, sheetPerception: number, skill?: string) => {
        const check = getInitiativeCheck(c, sheetPerception, skill ? skillValues(c) : [], skill);
        return applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses).modifier;
    };

    it('iniziativa con la Percezione: -2 da solo, senza nessuna spunta', () => {
        expect(rollInitiative(deaf(), 10)).toBe(8);
        expect(tick(deaf(), 'initiative-perception')).toEqual([]);
        // la Percezione del foglio non cambia: la penalità è dell'iniziativa
        expect(calculateConditionPenalties(getEffectiveConditions(deaf())).statusPerception).toBe(0);
    });
    it('Assordato + Spaventato 2: iniziativa -2 (stato, non -4)', () => {
        // la Percezione del foglio include già il -2 di Spaventato
        expect(rollInitiative(deaf([{ id: 'frightened', value: 2 }]), 8)).toBe(8);
    });
    it('Assordato + Spaventato 1: vale la peggiore (-2), non la somma', () => {
        expect(rollInitiative(deaf([{ id: 'frightened', value: 1 }]), 9)).toBe(8);
    });
    it('Assordato + Spaventato 3: vale la peggiore (-3)', () => {
        expect(rollInitiative(deaf([{ id: 'frightened', value: 3 }]), 7)).toBe(7);
    });
    it('un\'iniziativa tirata con un\'altra abilità non lo prende', () => {
        const c = deaf();
        const stealth = skillValues(c).find(s => s.id === 'stealth')!.modifier;
        expect(rollInitiative(c, 10, 'stealth')).toBe(stealth);
    });
    it('prove di abilità con tratto uditivo: spunta -2 di stato; non sulle altre prove', () => {
        const c = deaf();
        const mods = tick(c, 'skill-diplomacy');
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: -2, bonusType: 'status', conditions: ['item:trait:auditory'] });
        // Percezione: due spunte alternative (il testo della condizione): «solo udito» = qualsiasi esito → fallimento critico (senza -2),
        // «suono + altri sensi» = -2 di stato (senza grado); le abilità uditive hanno il proprio -2
        expect(tick(c, 'perception').map(m => [m.id, m.bonus, m.degreeRule])).toEqual([
            ['condition:deafened:auditory-degree', 0, { all: 'to-critical-failure' }],
            ['condition:deafened:sound-other-senses', -2, undefined],
        ]);
        expect(tick(c, 'fortitude')).toHaveLength(0);
        expect(tick(c, 'initiative-perception').every(m => m.id !== mods[0].id)).toBe(true);
    });
    it('Percezione: «suono + altri sensi» dà -2 senza grado, «solo udito» dà il grado senza -2, e le due spunte non stanno insieme', () => {
        const c = deaf();
        const [hearingOnly, otherSenses] = tick(c, 'perception');
        expect(hearingOnly.id).toBe('condition:deafened:auditory-degree');
        expect(otherSenses.id).toBe('condition:deafened:sound-other-senses');
        expect(hearingOnly.exclusiveWith).toEqual([otherSenses.id]);
        expect(otherSenses.exclusiveWith).toEqual([hearingOnly.id]);
        // suono + altri sensi: -2 sulla Percezione, nessuna regola di grado
        setArmedModifier(otherSenses, true);
        const withSenses = applyArmedModifiers('perception', 10, [], undefined, undefined, false);
        expect(withSenses.modifier).toBe(8);
        expect(withSenses.used.some(m => m.degreeRule)).toBe(false);
        // solo udito: la regola di grado, nessun -2; la spunta precedente si spegne da sola
        setArmedModifier(hearingOnly, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([hearingOnly.id]);
        const hearing = applyArmedModifiers('perception', 10, [], undefined, undefined, false);
        expect(hearing.modifier).toBe(10);
        expect(hearing.used.map(m => m.degreeRule)).toEqual([{ all: 'to-critical-failure' }]);
        // e viceversa: riaccendere «suono + altri sensi» spegne «solo udito»
        setArmedModifier(otherSenses, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([otherSenses.id]);
        // l'iniziativa resta fuori da entrambe (lì il -2 è già nel modificatore)
        expect(applyArmedModifiers(['initiative', 'perception'], 10, [], undefined, undefined, false).modifier).toBe(10);
    });
    it('prova uditiva con Spaventato 1: la penalità di stato della condizione è già nel valore, vale la peggiore (-2), non -3', () => {
        const c = deaf([{ id: 'frightened', value: 1 }]);
        const diplomacy = skillValues(c).find(s => s.id === 'diplomacy')!;
        tick(c, 'skill-diplomacy').forEach(m => setArmedModifier(m, true));
        // Come nei pannelli: buff del personaggio + penalità della condizione come bonus esistenti del tiro
        const existing = [...(c.buffs || []), ...getSkillConditionExisting(c, diplomacy.ability)];
        expect(applyArmedModifiers('skill-diplomacy', diplomacy.modifier, existing).modifier).toBe(diplomacy.modifier - 1);
        // Senza Spaventato la spunta toglie 2
        const plain = deaf();
        const base2 = skillValues(plain).find(s => s.id === 'diplomacy')!;
        tick(plain, 'skill-diplomacy').forEach(m => setArmedModifier(m, true));
        expect(applyArmedModifiers('skill-diplomacy', base2.modifier, [...(plain.buffs || []), ...getSkillConditionExisting(plain, base2.ability)]).modifier).toBe(base2.modifier - 2);
    });
    it('la spunta uditiva non vale per un\'iniziativa tirata con un\'abilità (e non viene consumata)', () => {
        const c = deaf();
        const mods = tick(c, 'skill-stealth').filter(m => m.id === 'condition:deafened:auditory');
        expect(mods).toHaveLength(1);
        setArmedModifier(mods[0], true);
        const check = getInitiativeCheck({ ...c, initiativeSkill: 'stealth', initiativeRequirementsMet: true }, 10, []);
        expect(check.selectors).toContain('initiative');
        expect(applyArmedModifiers(check.selectors, 10, check.existingBonuses).modifier).toBe(10);
        expect(getArmedModifiers().map(m => m.id)).toContain('condition:deafened:auditory');
        // la stessa spunta vale su una prova di abilità normale
        expect(applyArmedModifiers('skill-stealth', 10, []).modifier).toBe(8);
    });
    it('in italiano il nome si legge "Assordato" (pannello e suffisso del tiro)', () => {
        expect(localizeSourceName('Deafened', 'it')).toBe('Assordato');
        expect(localizeSourceName('Deafened', 'en')).toBe('Deafened');
        vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
        try {
            tick(deaf(), 'skill-stealth').forEach(m => setArmedModifier(m, true));
            expect(applyArmedModifiers('skill-stealth', 10, []).labelSuffix).toContain('Assordato');
        } finally {
            vi.unstubAllGlobals();
        }
    });
    it('nessuna riga "Iniziativa (Percezione)" tra le spunte, qualunque statistica sia scelta; una scelta non disponibile ricade su Percezione con il -2', () => {
        const ids = (c: Character) => listOptionalRollModifiers(c).filter(m => m.name === 'Deafened').map(m => m.id);
        const expected = ['condition:deafened:auditory', 'condition:deafened:auditory-degree', 'condition:deafened:sound-other-senses'];
        for (const initiativeSkill of [undefined, 'perception', 'stealth', 'not-a-skill']) {
            expect(ids({ ...deaf(), initiativeSkill })).toEqual(expected);
        }
        expect(rollInitiative({ ...deaf(), initiativeSkill: 'not-a-skill' }, 10)).toBe(8);
    });
    it('senza la condizione non c\'è nessuna spunta', () => {
        expect(tick(base(), 'initiative-perception')).toHaveLength(0);
        expect(tick(base(), 'skill-diplomacy')).toHaveLength(0);
    });
});
