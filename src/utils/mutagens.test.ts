/**
 * Talenti e privilegi che cambiano cosa succede quando si beve un mutageno: Mutageno Perfetto (nessuno svantaggio), Scoperta di Campo
 * Superiore del mutagenista (due mutageni insieme) e Mutageno Persistente (dura fino alle preparazioni, una volta al giorno).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { ActiveEffect, Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices, effectRulesOf, instantiateEffect, type EffectInstance } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { listOptionalRollModifiers } from './situationalEffects';
import { setPhysicalMutagen, setMutagenTier } from './alchemistPhysicalMutagens';
import { applyTurnStartEffects } from './turnEffects';
import { isMutagenEffect, mutagenDuration } from './mutagenRules';
import { endMutagensOnRest, eternalElixirState, persistentMutagenState, setEternalElixir, setPersistentMutagen } from './mutagenDuration';
import { activateDrunkEffect } from './mutagenDrink';
import { maxActiveEffectRounds, endTimedEffectsOnRest } from './compositionDuration';
import { calculateSavingThrow } from './pf2e-math';
import { getPerceptionMod } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getInitiativeCheck } from './initiativeSkill';
import { calculateSkills } from './sheetStats';
import { getArmorPenalties } from './armorPenalties';
import { getBulkLimitAddends } from './equipmentRules';
import { getGrantedUnarmedStrikes } from './grantedUnarmedStrikes';
import { getWeaponDamageParts } from './pf2e-math';
import { getWeapons } from '../data/pf2e-loader';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { buildSaveRollDegree, saveRollOutcome } from './saveRollDegree';
import { calculateDamageBreakdown } from './damageBreakdown';
import { getFistWeapon } from './fistStrike';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { calculateWeaponSpecializationBonus } from './weaponSpecialization';
import { getAC } from './sheetStats';
import { applyMutagenAction, mutagenControls } from './mutagenActions';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';

const MUTAGENIST = 'tvdb1jkjl2bRZjSp';
const BOMBER = '7JbiaZ8bxODM5mzS';

const feat = (slug: string, level: number, byId = false): CharacterFeat => {
    const found = getFeats().find(f => f.id === slug)!;
    expect(found, slug).toBeDefined();
    return { featId: byId ? found.rawId! : found.id, level, source: 'class', slotType: 'class' };
};

const build = (level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c,
        classId: classes.find(x => x.name === 'Alchemist')!.id,
        classSpecializationId: MUTAGENIST,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        level,
        feats,
        hitPoints: { current: 200, max: 200, temporary: 0 },
        ...extra,
    } as Character);
};

const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};

const card = (c: Character, id: string) => c.activeEffects?.find(e => e.id === id);

/** As the sheet does: the picker's effect through the drink entry point */
const gulp = (c: Character, name: string, id: string): Character => {
    const def = effect(name);
    return recalculateCharacter(activateDrunkEffect(c, createActiveEffect(def, id, { choices: defaultEffectChoices(def) })));
};

/** As the picker does: the effect with its default picks, switched on by hand */
const drink = (c: Character, name: string, id = `m-${name}`): Character => {
    const def = effect(name);
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, id, { choices: defaultEffectChoices(def) })));
};

const effectBuffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('effect:')).map(b => `${b.selector}:${b.bonus}`).sort();
const t = (key: string): string => (en as Record<string, string>)[key] ?? key;
const lines = (c: Character, id: string) => describeActiveEffect(c, c.activeEffects!.find(e => e.id === id)!, t, 'en');

beforeAll(async () => {
    await loadContentTranslations();
});

describe('Mutageno Perfetto (20°): niente svantaggio', () => {
    const perfect = () => [feat('perfect-mutagen', 20)];

    it('il Colosso bevuto tiene il bonus a Tempra e perde il -2 a Volontà, Percezione e iniziativa (slug e _id)', () => {
        const without = drink(build(20), 'Juggernaut Mutagen (Lesser)');
        expect(effectBuffs(without)).toContain('will:-2');
        for (const byId of [false, true]) {
            const on = drink(build(20, [feat('perfect-mutagen', 20, byId)]), 'Juggernaut Mutagen (Lesser)');
            expect(effectBuffs(on)).toEqual(['fortitude:1']);
        }
    });

    it('sotto il 20° lo svantaggio resta, e torna a sparire se il livello risale', () => {
        const at19 = drink(build(19, perfect()), 'Juggernaut Mutagen (Lesser)');
        expect(effectBuffs(at19)).toContain('will:-2');
        const back = recalculateCharacter({ ...at19, level: 20 });
        expect(effectBuffs(back)).not.toContain('will:-2');
    });

    it('Corpo di Pietra: né il -2 ai Riflessi né la Velocità ridotta; la resistenza resta', () => {
        const base = build(20, perfect());
        const on = drink(base, 'Stone Body Mutagen (Lesser)');
        expect(on.speed.land).toBe(base.speed.land);
        expect(effectBuffs(on)).toEqual([]);
        expect((on.resistances ?? []).some(r => r.type === 'physical')).toBe(true);
    });

    it('Mutageno Energetico: nessuna debolezza, resta la resistenza', () => {
        const on = drink(build(20, perfect()), 'Energy Mutagen (Lesser)');
        expect(on.weaknesses ?? []).toEqual([]);
        expect((on.resistances ?? []).length).toBeGreaterThan(0);
        expect((drink(build(20), 'Energy Mutagen (Lesser)').weaknesses ?? []).length).toBe(3);
    });

    it('Mutageno Sereno: nessuna penalità ad attacchi, danni e CD degli incantesimi (nemmeno come spunta)', () => {
        const penalties = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Serene Mutagen (Lesser)' && m.bonus < 0);
        const without = drink(build(20), 'Serene Mutagen (Lesser)');
        const on = drink(build(20, perfect()), 'Serene Mutagen (Lesser)');
        expect(effectBuffs(without).some(b => b.endsWith(':-1'))).toBe(true);
        expect(effectBuffs(on).some(b => b.endsWith(':-1'))).toBe(false);
        expect(effectBuffs(on)).toContain('will:1');
        expect(penalties(without).length).toBeGreaterThan(0);
        expect(penalties(on)).toEqual([]);
    });

    it('la carta non elenca più lo svantaggio e dice perché', () => {
        const on = drink(build(20, perfect()), 'Juggernaut Mutagen (Lesser)', 'jug');
        const out = lines(on, 'jug');
        expect(out.some(l => l.startsWith('-2'))).toBe(false);
        expect(out).toContain(t('effects.mutagenPerfect'));
        expect((itDict as Record<string, string>)['effects.mutagenPerfect']).toBeTruthy();
    });

    it('un mutageno ricevuto da un alleato tiene lo svantaggio: non è di tua creazione', () => {
        const def = effect('Juggernaut Mutagen (Lesser)');
        const c = build(20, perfect(), { activeEffects: [{ ...createActiveEffect(def, 'ally'), fromAlly: { uid: 'u', name: 'M', key: 'k' } }] });
        expect(effectBuffs(c)).toContain('will:-2');
    });

    it('mutageni fisici del modale: niente malus né PF persi con l\'Argentovivo', () => {
        for (const m of ['bestial', 'juggernaut', 'quicksilver'] as const) {
            const base = build(20, perfect());
            const on = recalculateCharacter(setPhysicalMutagen(base, m, true));
            const own = (on.buffs ?? []).filter(b => b.source === 'alchemist:physical-mutagen');
            expect(own.length, m).toBeGreaterThan(0);
            expect(own.filter(b => b.bonus < 0), m).toEqual([]);
            expect(on.hitPoints.current, m).toBe(base.hitPoints.current);
        }
        const below = setMutagenTier(build(19, perfect()), 'major');
        const normal = setPhysicalMutagen(below, 'quicksilver', true);
        expect(normal.hitPoints.current).toBe(below.hitPoints.current - 38);
    });

    /**
     * Frase «Drawback» di ogni mutageno della libreria: le regole che il talento toglie. Una famiglia nuova deve entrare qui.
     * Il sanguinamento del Sanguigno e la prova piatta del Sangue di Guerra sono solo testo (nessuna regola letta).
     */
    const DRAWBACK: Record<string, string[]> = {
        'Juggernaut Mutagen': ['FlatModifier:initiative,perception,will'],
        'Stone Body Mutagen': ['FlatModifier:land-speed', 'FlatModifier:reflex'],
        'Silvertongue Mutagen': ['AdjustDegreeOfSuccess:skill-check', 'FlatModifier:arcana,crafting,lore-skill-check,occultism,society'],
        'Serene Mutagen': ['FlatModifier:attack-roll', 'FlatModifier:spell-dc', 'FlatModifier:strike-damage'],
        'Theatrical Mutagen': ['FlatModifier:perception,will'],
        'Energy Mutagen': ['Weakness:acid', 'Weakness:cold', 'Weakness:electricity', 'Weakness:fire'],
        'Sanguine Mutagen': [],
        'War Blood Mutagen': [],
        'Cognitive Mutagen': ['ActiveEffectLike:inventory.bulk.encumberedAfterAddend', 'ActiveEffectLike:inventory.bulk.maxAddend', 'FlatModifier:acrobatics,athletics,strike-attack-roll'],
        'Quicksilver Mutagen': ['FlatModifier:fortitude', 'LoseHitPoints:'],
        'Bestial Mutagen': ['FlatModifier:reflex,acrobatics,stealth'],
        'Drakeheart Mutagen': ['FlatModifier:reflex,will', 'FlatModifier:skill-check'],
        'Applereed Mutagen': ['FlatModifier:ac', 'FlatModifier:reflex'],
        'Bendy-Arm Mutagen': ['FlatModifier:athletics,attack-roll,stealth,thievery', 'FlatModifier:strike-damage'],
        'Deadweight Mutagen': ['GrantItem:Encumbered'],
        'Hydra Mutagen': ['GrantItem:Clumsy'],
        'Ichthyosis Mutagen': ['FlatModifier:reflex'],
        'Ommatophoric Mutagen': ['FlatModifier:saving-throw'],
        'Pallesthetic Mutagen': ['GrantItem:Blinded'],
        // Scent and tremorsense range doubled, +2 to animals and beasts: text only
        'Prey Mutagen': [],
    };

    it('ogni mutageno della libreria perde esattamente le regole del suo svantaggio', () => {
        const mutagens = getEffectLibrary().filter(isMutagenEffect);
        expect(mutagens.length).toBeGreaterThanOrEqual(20);
        const sheet = build(20, perfect());
        // Il Maggiore del Cuore di Drake scrive i due TS in ordine inverso
        const sig = (r: EffectInstance['rules'][number]) => `${r.key}:${r.key === 'Weakness' ? String(r.type) : r.key === 'ActiveEffectLike' ? String(r.path) : r.key === 'GrantItem' ? String(r.uuid).replace(/^.*Item\./, '') : [r.selector].flat().join(',')}`
            .replace('will,reflex', 'reflex,will');
        for (const def of mutagens) {
            const family = def.name.replace(/\s*\([^()]*\)$/, '');
            expect(DRAWBACK[family], `famiglia non censita: ${def.name}`).toBeDefined();
            const choices = defaultEffectChoices(def);
            const active: ActiveEffect = createActiveEffect(def, 'x', { choices });
            const kept = instantiateEffect(active, sheet)!.rules.map(sig);
            const all = effectRulesOf(def, def.level, choices).map(sig);
            const removed = all.filter(s => !kept.includes(s)).sort();
            expect(removed, def.name).toEqual([...DRAWBACK[family]].sort());
        }
    });
});

const skillMod = (c: Character, id: string) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === id)!.modifier;

describe('Mutageno Cognitivo', () => {
    const grades: Array<[string, number]> = [['Lesser', 1], ['Moderate', 2], ['Greater', 3], ['Major', 4]];

    it('ogni grado: bonus di oggetto alle abilità mentali, -2 ad Atletica, Acrobazia e tiri per colpire, Ingombro -2 / -4', () => {
        for (const [grade, bonus] of grades) {
            const base = build(17);
            const def = effect(`Cognitive Mutagen (${grade})`);
            // Superiore e Maggiore chiedono un'abilità: qui una che il mutageno non tocca
            const on = recalculateCharacter(activateLibraryEffect(base, createActiveEffect(def, 'cog', def.choices.length ? { choices: { 'mutagen-skill': 'occultism' } } : {})));
            expect(skillMod(on, 'arcana') - skillMod(base, 'arcana'), grade).toBeGreaterThanOrEqual(bonus);
            expect(skillMod(on, 'society') - skillMod(base, 'society'), grade).toBeGreaterThanOrEqual(bonus);
            expect(skillMod(on, 'athletics') - skillMod(base, 'athletics'), grade).toBe(-2);
            expect(skillMod(on, 'acrobatics') - skillMod(base, 'acrobatics'), grade).toBe(-2);
            expect(effectBuffs(on), grade).toContain('strike-attack:-2');
            expect(getBulkLimitAddends(on), grade).toEqual({ encumberedAfter: -2, max: -4 });
            expect(getBulkLimitAddends(base), grade).toEqual({ encumberedAfter: 0, max: 0 });
            // Ricordare Conoscenza: il bonus (anche alle altre abilità) e il fallimento critico che diventa fallimento si spuntano sul tiro
            const optional = listOptionalRollModifiers(on).filter(m => m.source === `Cognitive Mutagen (${grade})`);
            expect(optional.some(m => m.conditions.includes('action:recall-knowledge') && m.bonus === bonus), grade).toBe(true);
        }
    });

    it('Mutageno Perfetto: restano i bonus, spariscono le penalità e quella all\'Ingombro', () => {
        const base = build(20, [feat('perfect-mutagen', 20)]);
        const on = drink(base, 'Cognitive Mutagen (Lesser)', 'cog');
        expect(skillMod(on, 'athletics')).toBe(skillMod(base, 'athletics'));
        expect(getBulkLimitAddends(on)).toEqual({ encumberedAfter: 0, max: 0 });
        expect(skillMod(on, 'arcana')).toBeGreaterThan(skillMod(base, 'arcana'));
    });

    it('Superiore e Maggiore: addestrato in un\'abilità scelta (competenza = livello + 2, niente se lo sei già)', () => {
        const def = effect('Cognitive Mutagen (Greater)');
        expect(def.choices.map(c => c.options.map(o => o.value))).toEqual([['arcana', 'crafting', 'occultism', 'society', 'mutagen-lore']]);
        expect(effect('Cognitive Mutagen (Major)').choices[0].options.length).toBe(17);
        expect(effect('Cognitive Mutagen (Moderate)').choices).toEqual([]);
        const base = build(17);
        const pick = (c: Character, grade: string, skill: string) => recalculateCharacter(activateLibraryEffect(c, createActiveEffect(effect(`Cognitive Mutagen (${grade})`), 'cog', { choices: { 'mutagen-skill': skill } })));
        // Diplomazia non è addestrata: competenza 17 + 2, nessun bonus di oggetto (non è tra le abilità del mutageno)
        expect(skillMod(pick(base, 'Major', 'diplomacy'), 'diplomacy') - skillMod(base, 'diplomacy')).toBe(19);
        // Senza livello alla competenza: addestrato vale +2
        const flat = recalculateCharacter({ ...base, variantRules: { ...base.variantRules, proficiencyWithoutLevel: true } });
        expect(skillMod(pick(flat, 'Major', 'diplomacy'), 'diplomacy') - skillMod(flat, 'diplomacy')).toBe(2);
        // Già addestrato (l'Alchimista lo è in Artigianato): la scelta non aggiunge nulla al bonus di oggetto
        expect(skillMod(pick(base, 'Major', 'crafting'), 'crafting')).toBe(skillMod(pick(base, 'Major', 'diplomacy'), 'crafting'));
    });

    // QA n264: «+N Tutte le abilità (situazionale)» non diceva che la regola di Foundry vale solo per action:recall-knowledge
    it('Cognitivo e Cuore di Drake: la carta dice che il modificatore alle abilità vale solo per Ricordare Conoscenza, in ogni grado', () => {
        const itT = (key: string): string => (itDict as Record<string, string>)[key] ?? key;
        const enT = (key: string): string => (en as Record<string, string>)[key] ?? key;
        const cards: Array<[string, string, string]> = [
            ['Cognitive Mutagen (Lesser)', '+1 Oggetto', '+1 Item'], ['Cognitive Mutagen (Moderate)', '+2 Oggetto', '+2 Item'],
            ['Cognitive Mutagen (Greater)', '+3 Oggetto', '+3 Item'], ['Cognitive Mutagen (Major)', '+4 Oggetto', '+4 Item'],
            ['Drakeheart Mutagen (Lesser)', '-1', '-1'], ['Drakeheart Mutagen (Moderate)', '-1', '-1'],
            ['Drakeheart Mutagen (Greater)', '-1', '-1'], ['Drakeheart Mutagen (Major)', '-1', '-1'],
        ];
        for (const [name, numberIt, numberEn] of cards) {
            const def = effect(name);
            const on = recalculateCharacter(activateLibraryEffect(build(17), createActiveEffect(def, 'm', { choices: defaultEffectChoices(def) })));
            const linesIt = describeActiveEffect(on, card(on, 'm')!, itT, 'it');
            const linesEn = describeActiveEffect(on, card(on, 'm')!, enT, 'en');
            expect(linesIt.filter(l => l.includes('Ricordare Conoscenza')), name).toEqual([`${numberIt} Tutte le abilità (solo per Ricordare Conoscenza)`]);
            expect(linesEn.filter(l => l.includes('Recall Knowledge')), name).toEqual([`${numberEn} All Skills (only to Recall Knowledge)`]);
        }
    });

    // QA n264: il numero comprendeva la competenza, ma il grado mostrato restava «N»
    it('l\'abilità scelta si vede addestrata finché la carta è accesa, senza salvare nulla', () => {
        const rank = (c: Character, id: string) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === id)?.proficiency;
        const pick = (c: Character, grade: string, skill: string) => recalculateCharacter(activateLibraryEffect(c, createActiveEffect(effect(`Cognitive Mutagen (${grade})`), 'cog', { choices: { 'mutagen-skill': skill } })));
        const base = build(17);
        expect(rank(base, 'diplomacy')).toBe('untrained');
        const on = pick(base, 'Major', 'diplomacy');
        expect(rank(on, 'diplomacy')).toBe('trained');
        expect(on.skills).toEqual(base.skills);
        // Ricalcolo da zero: un secondo giro non cambia nulla, la carta spenta riporta il grado
        expect(rank(recalculateCharacter(on), 'diplomacy')).toBe('trained');
        expect(rank(recalculateCharacter({ ...on, activeEffects: [] }), 'diplomacy')).toBe('untrained');
        expect(rank(pick(base, 'Greater', 'mutagen-lore'), 'mutagen lore')).toBe('trained');
        // Senza livello alla competenza resta addestrato
        const flat = recalculateCharacter({ ...base, variantRules: { ...base.variantRules, proficiencyWithoutLevel: true } });
        expect(rank(pick(flat, 'Major', 'diplomacy'), 'diplomacy')).toBe('trained');
        // Un grado già più alto non scende
        const expert = build(17, [], { manualSkillTraining: ['diplomacy'], skillIncreases: { 3: 'diplomacy' } });
        expect(rank(expert, 'diplomacy')).toBe('expert');
        expect(rank(pick(expert, 'Major', 'diplomacy'), 'diplomacy')).toBe('expert');
        // Il Teatrale aggiunge il livello alle abilità non addestrate ma non rende addestrati
        expect(rank(drink(base, 'Theatrical Mutagen (Major)', 't'), 'diplomacy')).toBe('untrained');
    });

    it('la scelta dell\'abilità ha il titolo e i nomi italiani', () => {
        const [choice] = effect('Cognitive Mutagen (Greater)').choices;
        const it = (key: string): string => (itDict as Record<string, string>)[key] ?? key;
        expect(effectChoiceTitle(choice, it)).toBe('Abilità in cui diventi addestrato');
        expect(effectChoiceOptions(choice, it, 'it').map(o => o.label)).toEqual(['Arcano', 'Artigianato', 'Occultismo', 'Società', 'Conoscenza']);
    });

    it('la Conoscenza scelta compare come riga finché la carta è accesa: addestrato più il bonus di oggetto, senza salvare nulla', () => {
        const base = build(17);
        const rows = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).filter(s => s.id === 'mutagen lore');
        const on = recalculateCharacter(activateLibraryEffect(base, createActiveEffect(effect('Cognitive Mutagen (Greater)'), 'cog', { choices: { 'mutagen-skill': 'mutagen-lore' } })));
        expect(rows(base)).toEqual([]);
        const int = Math.floor((on.abilityScores.int - 10) / 2);
        expect(rows(on).map(s => [s.nameIt, s.modifier])).toEqual([['Conoscenza (mutageno)', int + 19 + 3]]);
        expect(on.skills).toEqual(base.skills);
        expect(rows(recalculateCharacter({ ...on, activeEffects: [] }))).toEqual([]);
        // La carta dice la competenza con un nome, non con uno slug
        const itT = (key: string): string => (itDict as Record<string, string>)[key] ?? key;
        expect(describeActiveEffect(on, card(on, 'cog')!, itT, 'it').join(' ')).not.toContain('mutagen-lore');
    });
});

describe('Gradi alti di Colosso, Sanguigno, Sereno, Teatrale ed Energetico', () => {
    const base = build(17);
    const on = (name: string) => drink(base, name, 'm');
    const save = (c: Character, type: 'fortitude' | 'reflex' | 'will') => calculateSavingThrow(c, type);
    const degrees = (c: Character, source: string) => listOptionalRollModifiers(c).filter(m => m.source === source && m.conditions.length > 0);

    it('tutte le famiglie hanno i quattro gradi', () => {
        for (const family of ['Juggernaut', 'Sanguine', 'Serene', 'Theatrical', 'Energy', 'Cognitive', 'Quicksilver', 'Bestial', 'Drakeheart', 'Silvertongue', 'War Blood']) {
            for (const grade of ['Lesser', 'Moderate', 'Greater', 'Major']) {
                expect(getEffectByName(`${family} Mutagen (${grade})`), `${family} ${grade}`).toBeDefined();
            }
        }
    });

    it('Colosso: Tempra +3 e +4, PF temporanei 30 e 45, -2 a Volontà; il successo su Tempra diventa critico, anche con l\'interruttore acceso', () => {
        for (const [grade, bonus, temp] of [['Greater', 3, 30], ['Major', 4, 45]] as const) {
            const drunk = gulp(base, `Juggernaut Mutagen (${grade})`, 'm');
            expect(effectBuffs(drunk), grade).toContain(`fortitude:${bonus}`);
            expect(effectBuffs(drunk), grade).toContain('will:-2');
            expect(drunk.hitPoints.temporary, grade).toBe(temp);
            const both = recalculateCharacter(setMutagenTier(setPhysicalMutagen(drunk, 'juggernaut', true), grade === 'Major' ? 'major' : 'greater'));
            expect(save(both, 'fortitude'), grade).toBe(save(drunk, 'fortitude'));
            // Il successo diventa critico; il Maggiore alza anche il fallimento critico; il fallimento resta
            for (const c of [drunk, both]) {
                const outcome = (total: number) => saveRollOutcome({ total, d20: 10, saveRoll: buildSaveRollDegree(c, 'fortitude', []) }, 30)!.degree;
                // Gradi: 3 successo critico, 1 fallimento, 0 fallimento critico
                expect([outcome(30), outcome(25), outcome(20)], grade).toEqual([3, 1, grade === 'Major' ? 1 : 0]);
            }
        }
    });

    it('Sanguigno: Tempra e Riflessi col bonus del grado; i gradi di successo si spuntano sul tiro', () => {
        for (const [grade, bonus] of [['Greater', 3], ['Major', 4]] as const) {
            const drunk = on(`Sanguine Mutagen (${grade})`);
            expect(effectBuffs(drunk), grade).toEqual([`fortitude:${bonus}`, `reflex:${bonus}`]);
            expect(degrees(drunk, `Sanguine Mutagen (${grade})`).some(m => !!m.degreeRule), grade).toBe(true);
        }
    });

    it('Sereno: Volontà e Percezione +3 e +4, -1 agli attacchi; il mentale si spunta sul tiro', () => {
        for (const [grade, bonus] of [['Greater', 3], ['Major', 4]] as const) {
            const drunk = on(`Serene Mutagen (${grade})`);
            expect(effectBuffs(drunk), grade).toContain(`will:${bonus}`);
            expect(effectBuffs(drunk), grade).toContain(`perception:${bonus}`);
            expect(degrees(drunk, `Serene Mutagen (${grade})`).some(m => !!m.degreeRule), grade).toBe(true);
            expect(effectBuffs(drunk), grade).toContain('attack:-1');
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            // La penalità ai danni (-1 per dado dell'arma) è automatica, nel dettaglio del danno
            const damage = calculateDamageBreakdown(drunk, sword, false, { id: sword.id, name: sword.name, bulk: 0 } as never, []);
            expect(damage.buffs.filter(b => b.source === `Serene Mutagen (${grade})`).map(b => b.value), grade).toEqual(['-1']);
        }
        expect(degrees(on('Serene Mutagen (Greater)'), 'Serene Mutagen (Greater)').some(m => m.bonus === 4)).toBe(true);
    });

    it('Teatrale: +3 e +4, competenza pari al livello se non sei addestrato, Velocità +3 m', () => {
        for (const [grade, bonus] of [['Greater', 3], ['Major', 4]] as const) {
            const drunk = on(`Theatrical Mutagen (${grade})`);
            expect(skillMod(drunk, 'performance') - skillMod(base, 'performance'), grade).toBe(17 + bonus);
            expect(drunk.speed.land - base.speed.land, grade).toBe(10);
        }
    });

    it('Energetico: resistenza, tre debolezze e la spunta dei dadi in più sulle armi da mischia (non sui colpi senz\'armi)', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const dice = (c: Character, w = sword) => getWeaponOptionalModifiers(c, w, undefined, undefined, w.id).filter(m => m.source.startsWith('Energy Mutagen')).map(m => `${m.dice} ${m.diceType}`);
        for (const [grade, resistance, die] of [['Moderate', 10, '1d4'], ['Greater', 15, '1d6'], ['Major', 20, '2d6']] as const) {
            const drunk = on(`Energy Mutagen (${grade})`);
            expect((drunk.resistances ?? []).map(r => [r.type, r.value]), grade).toEqual([['acid', resistance]]);
            expect((drunk.weaknesses ?? []).map(w => w.type).sort(), grade).toEqual(['cold', 'electricity', 'fire']);
            expect(dice(drunk), grade).toEqual([`${die} acid`]);
            expect(dice(drunk, getFistWeapon(drunk)), grade).toEqual([]);
        }
    });

    it('Energetico Superiore e Maggiore: il cono, coi dadi per ogni 10 minuti interi rimasti, chiude il mutageno', () => {
        const cones = (c: Character) => mutagenControls(c, 'm').filter(x => x.action.startsWith('cone-')).map(x => [x.params!.minutes, x.params!.n, x.params!.dc]);
        expect(cones(on('Energy Mutagen (Moderate)'))).toEqual([]);
        expect(cones(on('Energy Mutagen (Greater)'))).toEqual([[10, 2, 25], [20, 4, 25], [30, 6, 25], [40, 8, 25]]);
        expect(cones(on('Energy Mutagen (Major)'))).toEqual([[10, 3, 32], [20, 6, 32], [30, 9, 32], [40, 12, 32]]);
        expect(card(applyMutagenAction(on('Energy Mutagen (Major)'), 'm', 'cone-2'), 'm')).toBeUndefined();
        expect(cones({ ...on('Energy Mutagen (Major)'), mutagenVials: { m: 10 } })).toEqual([]);
    });
});

describe('Innervazione Mutante (14°) col Mutageno Cognitivo', () => {
    const EXTRA = ['deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'performance', 'religion', 'survival'];
    const innervation = (level: number) => build(level, [feat('mutant-innervation', 14)]);

    it('ogni grado: il bonus di oggetto del mutageno anche alle altre otto abilità, dal 14°', () => {
        for (const [grade, bonus] of [['Lesser', 1], ['Moderate', 2], ['Greater', 3], ['Major', 4]] as const) {
            const base = innervation(17);
            const on = drink(base, `Cognitive Mutagen (${grade})`, 'cog');
            for (const skill of EXTRA) expect(skillMod(on, skill) - skillMod(base, skill), `${grade} ${skill}`).toBe(bonus);
        }
    });

    it('sotto il 14° e senza il talento non cambia nulla; risalendo torna', () => {
        for (const base of [innervation(13), build(17)]) {
            const on = drink(base, 'Cognitive Mutagen (Lesser)', 'cog');
            expect(skillMod(on, 'diplomacy')).toBe(skillMod(base, 'diplomacy'));
            expect(lines(on, 'cog')).not.toContain(t('effects.innervationCognitive'));
        }
        const back = recalculateCharacter({ ...drink(innervation(13), 'Cognitive Mutagen (Lesser)', 'cog'), level: 14 });
        expect(lines(back, 'cog')).toContain(t('effects.innervationCognitive'));
    });

    it('le carte dei tre mutageni del talento dicono il beneficio in più', () => {
        const base = innervation(17);
        for (const [name, key] of [['Cognitive', 'effects.innervationCognitive'], ['Serene', 'effects.innervationSerene'], ['Silvertongue', 'effects.innervationSilvertongue']]) {
            expect((en as Record<string, string>)[key], key).toBeTruthy();
            expect((itDict as Record<string, string>)[key], key).toBeTruthy();
            expect(lines(drink(base, `${name} Mutagen (Lesser)`, 'm'), 'm'), name).toContain(t(key));
        }
    });
});

describe('Carte dei mutageni in italiano: nessuno slug', () => {
    it('ogni mutageno della libreria ha righe con nomi leggibili', () => {
        const itT = (key: string): string => (itDict as Record<string, string>)[key] ?? key;
        for (const def of getEffectLibrary().filter(isMutagenEffect)) {
            const on = drink(build(17), def.name, 'm');
            const out = describeActiveEffect(on, card(on, 'm')!, itT, 'it');
            expect(out.filter(l => /\b[a-z]+-[a-z]+(?:-[a-z]+)?\b/.test(l)), def.name).toEqual([]);
        }
    });
});

describe('Mutageno di Argento Vivo', () => {
    const grades: Array<[string, number, number]> = [['Lesser', 1, 5], ['Moderate', 2, 10], ['Greater', 3, 15], ['Major', 4, 20]];
    const bonuses = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('effect:'));

    it('ogni grado: bonus di oggetto (anche ai tiri per colpire basati su Destrezza), Velocità, -2 a Tempra, danni pari al doppio del livello', () => {
        for (const [grade, bonus, speed] of grades) {
            const base = build(17);
            const on = gulp(base, `Quicksilver Mutagen (${grade})`, 'q');
            for (const selector of ['skill-acrobatics', 'skill-stealth', 'skill-thievery', 'reflex', 'dex-attack']) {
                expect(bonuses(on).find(b => b.selector === selector)?.bonus, `${grade} ${selector}`).toBe(bonus);
            }
            expect(bonuses(on).find(b => b.selector === 'fortitude')?.bonus, grade).toBe(-2);
            expect(on.speed.land - base.speed.land, grade).toBe(speed);
            expect(on.hitPoints.current, grade).toBe(base.hitPoints.current - 34);
        }
    });

    it('i danni si pagano una volta: prima i PF temporanei, e il ricalcolo non li ripete', () => {
        const base = build(10);
        const wounded = { ...base, hitPoints: { ...base.hitPoints, current: 50, temporary: 4 }, mutagenTempHpLock: { roundsRemaining: 5 } };
        const on = gulp(wounded, 'Quicksilver Mutagen (Lesser)', 'q');
        expect([on.hitPoints.current, on.hitPoints.temporary]).toEqual([34, 0]);
        expect(recalculateCharacter(on).hitPoints.current).toBe(34);
        expect(lines(on, 'q')).toContain(t('effects.loseHitPoints').replace('{value}', '20'));
    });

    it('interruttore del modale e carta: un mutageno solo, in qualunque ordine', () => {
        const base = build(10);
        const paid = base.hitPoints.current - 20;
        const card = gulp(recalculateCharacter(setPhysicalMutagen(base, 'quicksilver', true)), 'Quicksilver Mutagen (Moderate)', 'q');
        expect(card.hitPoints.current).toBe(paid);
        const toggle = recalculateCharacter(setPhysicalMutagen(gulp(base, 'Quicksilver Mutagen (Moderate)', 'q'), 'quicksilver', true));
        expect(toggle.hitPoints.current).toBe(paid);
        const reflex = (c: Character) => calculateSavingThrow(c, 'reflex');
        expect(reflex(toggle)).toBe(reflex(gulp(base, 'Quicksilver Mutagen (Moderate)', 'q')));
    });

    it('Mutageno Perfetto: niente danni né -2 a Tempra', () => {
        const base = build(20, [feat('perfect-mutagen', 20)]);
        const on = gulp(base, 'Quicksilver Mutagen (Lesser)', 'q');
        expect(on.hitPoints.current).toBe(base.hitPoints.current);
        expect(bonuses(on).some(b => b.bonus < 0)).toBe(false);
        expect(lines(on, 'q').some(l => l === t('effects.loseHitPoints').replace('{value}', '40'))).toBe(false);
    });

    it('Fisico Mutante: la carta ricorda il Passo di 3 m', () => {
        const note = t('alchemist.mutantPhysique.quicksilver');
        expect(lines(gulp(build(8, [feat('mutant-physique', 8)]), 'Quicksilver Mutagen (Lesser)', 'q'), 'q')).toContain(note);
        expect(lines(gulp(build(8), 'Quicksilver Mutagen (Lesser)', 'q'), 'q')).not.toContain(note);
    });
});

describe('Mutageno Bestiale', () => {
    const strikes = (c: Character) => getGrantedUnarmedStrikes(c).filter(w => w.id.startsWith('bestial-mutagen-'));
    const dice = (c: Character) => strikes(c).map(w => w.damage);
    const buffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('effect:'));

    it('ogni grado: la sola carta dà artigli e fauci, bonus di oggetto e -2', () => {
        const grades: Array<[string, number, string[]]> = [['Lesser', 1, ['1d4', '1d6']], ['Moderate', 2, ['2d6', '2d8']], ['Greater', 3, ['3d8', '3d10']], ['Major', 4, ['4d8', '4d10']]];
        for (const [grade, bonus, expected] of grades) {
            const on = gulp(build(17), `Bestial Mutagen (${grade})`, 'b');
            expect(dice(on), grade).toEqual(expected);
            for (const selector of ['skill-athletics', 'unarmed-attack']) expect(buffs(on).find(x => x.selector === selector)?.bonus, `${grade} ${selector}`).toBe(bonus);
            for (const selector of ['reflex', 'skill-acrobatics', 'skill-stealth']) expect(buffs(on).find(x => x.selector === selector)?.bonus, `${grade} ${selector}`).toBe(-2);
        }
        expect(strikes(build(17))).toEqual([]);
    });

    it('interruttore del modale e carta: un solo artiglio e un solo paio di fauci, col grado della carta', () => {
        const on = gulp(toggle(build(17), 'bestial'), 'Bestial Mutagen (Lesser)', 'b');
        expect(dice(on)).toEqual(['1d4', '1d6']);
    });

    it('Fisico Mutante con la carta: dado di un passo più grande, letale d10, Intimidire', () => {
        const base = build(8, [feat('mutant-physique', 8)]);
        const on = gulp(base, 'Bestial Mutagen (Moderate)', 'b');
        expect(dice(on)).toEqual(['2d8', '2d10']);
        expect(strikes(on).every(w => w.traits.includes('deadly-d10'))).toBe(true);
        expect(skillMod(on, 'intimidation') - skillMod(base, 'intimidation')).toBe(2);
    });

    it('grado maggiore: specializzazione con artigli e fauci, superiore se l’hai già', () => {
        const specialization = (c: Character) => strikes(c).map(w => getWeaponDamageParts(c, w)!.specialization);
        const rank = (c: Character) => getWeaponProficiencyRankForWeapon(c, strikes(c)[0]);
        const base = (c: Character) => calculateWeaponSpecializationBonus(c.level, rank(c), { spec: 1, greater: null });
        const late = gulp(build(17), 'Bestial Mutagen (Major)', 'b');
        expect(rank(late)).toBeGreaterThanOrEqual(4);
        expect(specialization(late)).toEqual([base(late) * 2, base(late) * 2]);
        const early = gulp(build(12), 'Bestial Mutagen (Major)', 'b');
        expect(rank(early)).toBeGreaterThanOrEqual(4);
        expect(specialization(early)).toEqual([base(early), base(early)]);
        const lesser = gulp(build(12), 'Bestial Mutagen (Greater)', 'b');
        expect(specialization(lesser)).toEqual([0, 0]);
    });
});

describe('Mutageno Cuore di Drake', () => {
    const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));
    // La Destrezza si scrive dopo: il ricalcolo rifà le caratteristiche dagli aumenti, getAC legge quella scritta
    const nimble = (c: Character): Character => ({ ...c, abilityScores: { ...c.abilityScores, dex: 18 } });

    it('ogni grado: bonus di oggetto alla CA e alla Percezione, Destrezza alla CA al massimo +2, -1 a Riflessi e Volontà', () => {
        const grades: Array<[string, number, number]> = [['Lesser', 4, 1], ['Moderate', 5, 2], ['Greater', 6, 3], ['Major', 7, 4]];
        for (const [grade, armor, perception] of grades) {
            const base = build(17);
            const on = gulp(base, `Drakeheart Mutagen (${grade})`, 'd');
            expect(ac(nimble(on)) - ac(nimble(base)), `${grade} CA`).toBe(armor - 2);
            expect((on.buffs ?? []).find(b => b.selector === 'perception' && b.source?.startsWith('effect:'))?.bonus, grade).toBe(perception);
            for (const save of ['reflex', 'will'] as const) expect(calculateSavingThrow(on, save) - calculateSavingThrow(base, save), `${grade} ${save}`).toBe(-1);
        }
    });

    it('con un’armatura indosso il bonus di oggetto non si somma: conta il più alto', () => {
        const base = build(17);
        const on = gulp(base, 'Drakeheart Mutagen (Lesser)', 'd');
        const worn = (c: Character, acBonus: number) => nimble({ ...c, armorClass: { ...c.armorClass, acBonus, dexCap: 2 } });
        expect(ac(worn(on, 1)) - ac(worn(base, 1))).toBe(3);
        expect(ac(worn(on, 6)) - ac(worn(base, 6))).toBe(0);
    });

    it('Mutageno Perfetto: niente -1, il limite di Destrezza resta', () => {
        const base = build(20, [feat('perfect-mutagen', 20)]);
        const on = gulp(base, 'Drakeheart Mutagen (Major)', 'd');
        expect(ac(nimble(on)) - ac(nimble(base))).toBe(5);
        for (const save of ['reflex', 'will'] as const) expect(calculateSavingThrow(on, save)).toBe(calculateSavingThrow(base, save));
    });

    it('il -1 alle prove per Rievocare Conoscenze è una spunta sul tiro, che il Mutageno Perfetto toglie', () => {
        const penalty = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Drakeheart Mutagen (Lesser)' && m.conditions.includes('action:recall-knowledge'));
        expect(penalty(gulp(build(5), 'Drakeheart Mutagen (Lesser)', 'd')).map(m => m.bonus)).toEqual([-1]);
        expect(penalty(gulp(build(20, [feat('perfect-mutagen', 20)]), 'Drakeheart Mutagen (Lesser)', 'd'))).toEqual([]);
    });

    it('con la Posizione della Montagna (+4 di oggetto) i due bonus di oggetto non si sommano', () => {
        const base = build(17, [feat('mountain-stance', 1)]);
        const on = gulp(base, 'Drakeheart Mutagen (Major)', 'd');
        const stance = (c: Character): Character => ({ ...c, activeToggles: [...(c.activeToggles ?? []), 'stance:mountain-stance'] });
        expect(ac(stance(base)) - ac(base)).toBe(4);
        expect(ac(stance(on)) - ac(stance(base))).toBe(3);
    });

    it('la carta dice il limite di Destrezza', () => {
        const on = gulp(build(5), 'Drakeheart Mutagen (Lesser)', 'd');
        expect(lines(on, 'd')).toContain(t('effects.dexCap').replace('{value}', '2'));
    });

    it('Ultima Ondata: il pulsante sulla carta chiude il mutageno', () => {
        const on = gulp(build(5), 'Drakeheart Mutagen (Lesser)', 'd');
        expect(mutagenControls(on, 'd').map(c => c.action)).toContain('final-surge');
        expect(card(applyMutagenAction(on, 'd', 'final-surge'), 'd')).toBeUndefined();
        expect(mutagenControls(gulp(build(5), 'Bestial Mutagen (Lesser)', 'b'), 'b').map(c => c.action)).not.toContain('final-surge');
    });
});

describe('Scoperta di Campo Superiore del mutagenista (13°): due mutageni insieme', () => {
    it('i benefici e gli svantaggi di entrambi contano', () => {
        const on = drink(drink(build(13), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(on.activeEffects).toHaveLength(2);
        expect(effectBuffs(on)).toEqual(expect.arrayContaining(['fortitude:1', 'will:-2', 'reflex:-2']));
        expect((on.resistances ?? []).some(r => r.type === 'physical')).toBe(true);
    });

    const two = t('effects.mutagenTwoNoDiscovery');
    const third = t('effects.mutagenThird');

    it('con la scoperta due mutageni non danno avvisi; il terzo ricorda che se ne perde il beneficio di uno', () => {
        let c = drink(drink(build(13), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(c, 'stone')).not.toContain(two);
        expect(lines(c, 'stone')).not.toContain(third);
        c = drink(c, 'Sanguine Mutagen (Lesser)', 'blood');
        expect(lines(c, 'blood')).toContain(third);
    });

    it('senza la scoperta (12°, o un altro campo di ricerca) due mutageni ricordano che si controbilanciano', () => {
        const low = drink(drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(low, 'stone')).toContain(two);
        const bomber = drink(drink(build(13, [], { classSpecializationId: BOMBER }), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(bomber, 'stone')).toContain(two);
        const one = drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(lines(one, 'jug')).not.toContain(two);
    });

    it('contano anche i mutageni accesi dal modale dell\'Alchimista', () => {
        const c = drink(recalculateCharacter(setPhysicalMutagen(build(12), 'bestial', true)), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(lines(c, 'stone')).toContain(two);
        for (const key of ['effects.mutagenTwoNoDiscovery', 'effects.mutagenThird']) {
            expect((en as Record<string, string>)[key]).toBeTruthy();
            expect((itDict as Record<string, string>)[key]).toBeTruthy();
        }
    });
});

describe('Fisico Mutante (8°) col mutageno bevuto dalla libreria', () => {
    const physique = () => build(8, [feat('mutant-physique', 8)]);

    it('Colosso: resistenza ai danni fisici pari a metà livello', () => {
        const on = drink(physique(), 'Juggernaut Mutagen (Lesser)');
        expect((on.resistances ?? []).filter(r => r.type === 'physical').map(r => r.value)).toEqual([4]);
        expect(drink(build(8), 'Juggernaut Mutagen (Lesser)').resistances ?? []).toEqual([]);
    });
});

/** Will, Perception and initiative as the sheet shows them */
const mentalTotals = (c: Character) => {
    const perception = getPerceptionMod(c, calculateConditionPenalties([]));
    return [calculateSavingThrow(c, 'will'), perception, getInitiativeCheck(c, perception, [], 'perception').modifier];
};
const toggle = (c: Character, mutagen: 'bestial' | 'juggernaut' | 'quicksilver') => recalculateCharacter(setPhysicalMutagen(c, mutagen, true));

describe('Colosso acceso insieme dal modale e dalla libreria: è lo stesso mutageno', () => {
    it('il -2 a Volontà, Percezione e iniziativa conta una volta sola, in qualunque ordine', () => {
        const base = mentalTotals(build(12));
        const minusTwo = base.map(v => v - 2);
        const card = drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(mentalTotals(card)).toEqual(minusTwo);
        expect(mentalTotals(toggle(build(12), 'juggernaut'))).toEqual(minusTwo);
        expect(mentalTotals(toggle(card, 'juggernaut'))).toEqual(minusTwo);
        expect(mentalTotals(drink(toggle(build(12), 'juggernaut'), 'Juggernaut Mutagen (Lesser)', 'jug'))).toEqual(minusTwo);
        // La carta spenta: resta il modale
        const both = toggle(card, 'juggernaut');
        expect(mentalTotals(recalculateCharacter({ ...both, activeEffects: [] }))).toEqual(minusTwo);
    });

    it('il modale non si conta come secondo mutageno: nessun avviso; un altro mutageno sì', () => {
        const both = toggle(drink(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'juggernaut');
        expect(lines(both, 'jug')).not.toContain(t('effects.mutagenTwoNoDiscovery'));
        expect(lines(toggle(both, 'bestial'), 'jug')).toContain(t('effects.mutagenTwoNoDiscovery'));
    });
});

describe('Mutageno Persistente (16°): fino alle preparazioni, una volta al giorno', () => {
    const persistent = (level = 16, byId = false) => build(level, [feat('persistent-mutagen', 16, byId)]);
    const state = (c: Character, id: string) => persistentMutagenState(c, card(c, id)!);

    it('il contatore sparisce e il mutageno non cala più con i turni (slug e _id)', () => {
        for (const byId of [false, true]) {
            const drunk = drink(persistent(16, byId), 'Juggernaut Mutagen (Lesser)', 'jug');
            expect(card(drunk, 'jug')?.roundsRemaining).toBe(10);
            const on = setPersistentMutagen(drunk, 'jug', true);
            expect(card(on, 'jug')).toMatchObject({ persistent: true });
            expect(card(on, 'jug')?.roundsRemaining).toBeUndefined();
            let turns = on;
            for (let i = 0; i < 20; i++) turns = applyTurnStartEffects(turns);
            expect(card(turns, 'jug')).toBeDefined();
        }
    });

    it('una volta al giorno: il secondo mutageno non può; togliere la spunta libera l\'uso e ridà il contatore', () => {
        let c = drink(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'Stone Body Mutagen (Lesser)', 'stone');
        expect(state(c, 'jug')).toBe('available');
        c = setPersistentMutagen(c, 'jug', true);
        expect(state(c, 'jug')).toBe('on');
        expect(state(c, 'stone')).toBe('used');
        expect(card(setPersistentMutagen(c, 'stone', true), 'stone')).not.toMatchObject({ persistent: true });
        c = setPersistentMutagen(c, 'jug', false);
        expect(state(c, 'stone')).toBe('available');
        expect(card(c, 'jug')?.roundsRemaining).toBe(10);
        expect(card(c, 'jug')).not.toMatchObject({ persistent: true });
    });

    it('anche spegnendo la carta l\'uso di oggi resta speso', () => {
        const c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        const off = drink({ ...c, activeEffects: [] }, 'Stone Body Mutagen (Lesser)', 'stone');
        expect(state(off, 'stone')).toBe('used');
    });

    it('senza il talento, sotto il 16°, su un effetto che non è un mutageno o ricevuto: nessuna spunta', () => {
        expect(state(drink(build(16), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).toBeUndefined();
        expect(state(drink(persistent(15), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')).toBeUndefined();
        const bless = drink(persistent(), 'Bless', 'bless');
        expect(state(bless, 'bless')).toBeUndefined();
        const ally = build(16, [feat('persistent-mutagen', 16)], { activeEffects: [{ ...createActiveEffect(effect('Juggernaut Mutagen (Lesser)'), 'ally'), fromAlly: { uid: 'u', name: 'M', key: 'k' } }] });
        expect(state(ally, 'ally')).toBeUndefined();
    });

    it('le preparazioni giornaliere lo chiudono e ridanno l\'uso; spengono anche i mutageni del modale', () => {
        let c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        c = drink(c, 'Bless', 'bless');
        c = setPhysicalMutagen(c, 'bestial', true);
        const rested = endMutagensOnRest(c);
        expect(rested.activeEffects?.map(e => e.id)).toEqual(['bless']);
        expect(rested.persistentMutagenUsed).toBeFalsy();
        expect(rested.activeToggles ?? []).not.toContain('alchemist:bestial-physique');
    });

    it('con Elisir Eterno il riposo tiene acceso solo il mutageno spuntato', () => {
        const c = build(16, [feat('persistent-mutagen', 16), feat('eternal-elixir', 16)]);
        let on = setPersistentMutagen(drink(c, 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        on = drink(drink(on, 'Stone Body Mutagen (Lesser)', 'stone'), 'Energy Mutagen (Lesser)', 'energy');
        on = setPhysicalMutagen(setEternalElixir(on, 'stone', true), 'bestial', true);
        const rested = endMutagensOnRest(on);
        expect(rested.activeEffects?.map(e => e.id)).toEqual(['stone']);
        expect(rested.activeToggles ?? []).not.toContain('alchemist:bestial-physique');
    });

    it('la scheda salvata e ricaricata conserva mutageno persistente e uso speso', () => {
        const c = setPersistentMutagen(drink(persistent(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        const loaded = migrateCharacter(JSON.parse(JSON.stringify(c)));
        expect(card(loaded, 'jug')).toMatchObject({ persistent: true });
        expect(loaded.persistentMutagenUsed).toBe(true);
    });
});

describe('Estendere Elisir (12°): la durata di un mutageno raddoppia', () => {
    const extend = () => [feat('extend-elixir', 12)];

    it('contatore, massimo e durata scritta sulla carta raddoppiano', () => {
        const plain = card(gulp(build(12), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')!;
        const doubled = gulp(build(12, extend()), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(plain.roundsRemaining).toBe(10);
        expect(card(doubled, 'jug')!.roundsRemaining).toBe(20);
        expect(maxActiveEffectRounds(doubled, card(doubled, 'jug')!)).toBe(20);
        const moderate = gulp(build(12, extend()), 'Juggernaut Mutagen (Moderate)', 'mod');
        expect(mutagenDuration(moderate, card(moderate, 'mod')!, effect('Juggernaut Mutagen (Moderate)').duration)).toBe('20 minutes');
        expect(lines(moderate, 'mod')).toContain(en['effects.mutagenExtended']);
    });

    it('non per gli effetti che non sono mutageni né sotto il livello del talento', () => {
        expect(card(gulp(build(12, extend()), 'Bless', 'bless'), 'bless')!.roundsRemaining)
            .toBe(card(gulp(build(12), 'Bless', 'bless'), 'bless')!.roundsRemaining);
        expect(card(gulp(build(11, extend()), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug')!.roundsRemaining).toBe(10);
    });

    it('togliere la spunta di Persistente rimette il contatore raddoppiato', () => {
        const c = build(16, [...extend(), feat('persistent-mutagen', 16)]);
        const on = setPersistentMutagen(gulp(c, 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(setPersistentMutagen(on, 'jug', false), 'jug')!.roundsRemaining).toBe(20);
    });
});

describe('Elisir Eterno (16°): un solo mutageno di durata indefinita', () => {
    const eternal = (level = 16) => build(level, [feat('eternal-elixir', 16)]);

    it('la spunta c\'è solo per un elisir di livello al massimo metà del tuo', () => {
        for (const [name, state] of [['Juggernaut Mutagen (Lesser)', 'available'], ['Juggernaut Mutagen (Moderate)', 'available'], ['Stone Body Mutagen (Greater)', undefined]] as const) {
            const c = gulp(eternal(), name, 'jug');
            expect(eternalElixirState(c, card(c, 'jug')!), name).toBe(state);
        }
        const low = gulp(eternal(15), 'Juggernaut Mutagen (Lesser)', 'jug');
        expect(eternalElixirState(low, card(low, 'jug')!)).toBeUndefined();
    });

    it('spuntata: niente contatore, resta col riposo; spuntarne un altro chiude il primo', () => {
        const first = setEternalElixir(gulp(eternal(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(first, 'jug')).toMatchObject({ eternal: true });
        expect(card(first, 'jug')!.roundsRemaining).toBeUndefined();
        expect(endTimedEffectsOnRest(endMutagensOnRest(first)).activeEffects?.map(e => e.id)).toEqual(['jug']);
        const second = setEternalElixir(gulp(first, 'Stone Body Mutagen (Lesser)', 'stone'), 'stone', true);
        expect(second.activeEffects?.map(e => e.id)).toEqual(['stone']);
    });

    it('togliere la spunta rimette il contatore; la spunta resta dopo salvataggio e ricarica', () => {
        const on = setEternalElixir(gulp(eternal(), 'Juggernaut Mutagen (Lesser)', 'jug'), 'jug', true);
        expect(card(setEternalElixir(on, 'jug', false), 'jug')!.roundsRemaining).toBe(10);
        expect(card(migrateCharacter(JSON.parse(JSON.stringify(on))), 'jug')).toMatchObject({ eternal: true });
    });
});
