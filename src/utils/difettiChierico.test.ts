import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries, classes, getFeatById } from '../data';
import { getConditions, getHeritages, getSpells, getShields, getWeapons } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { loadContentTranslations } from '../data/i18n';
import { CLOISTERED_DOMAIN_GRANT, DOMAINS } from './clericDomainSystem';
import { localizePrerequisite, localizeSpellRange } from './spellText';
import { buildLevelSections } from '../components/desktop/levelSections';
import { it as italian } from '../i18n/it';
import translated from '../data/i18n/backgrounds.it.json';
import { getBulkLimitAddends } from './equipmentRules';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { applyClassSelection, applyClassSelectionWithBonusSkill } from './characterSelections';
import { calculateSavingThrow, getWeaponAttackBonus, getWeaponDamageParts } from './pf2e-math';
import { applyHeritageFeat } from './heritageFeatChoices';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { planLabels } from '../audit/backgroundHeritageLib';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { getReachedClassFeatures } from './activeRules';
import { recalculateCharacter as calc } from './characterRecalculator';
import { getOwnedClassFeatures } from './fighterWarriorOfLegend';
import { describeSaveAdjustment, getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { getFeatPlanChoices } from './featPlanChoices';
import { getSpellcastingStats } from './spellStats';
import { getSpellAttackBuffBonus } from './spellRollModifiers';
import { calculateClassDC } from './classProficiency';
import { avengerFavoredWeaponRank, clericFavoredWeaponRank, getWeaponProficiencyIndexForWeapon, isChampionFavoredWeapon, matchesWeaponPredicate, vindicatorFavoredWeaponRank } from './weaponFamiliarity';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { hasGrantedCriticalSpecialization } from './grantedCritSpec';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { exportCharacterAsJSON, importCharacterFromJSON } from './characterExport';
import { setSituationToggle } from './situationalToggles';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { activateLibraryEffect } from './compositionDuration';
import { applyTurnStartEffects } from './turnEffects';
import { releaseDefenseForStow } from './defenseEquip';
import { describeActiveEffect, previewEffect } from './effectDescribe';

const battle = 'doctrine_battle_creed';
const priest = 'doctrine_warpriest';
const cloister = 'doctrine_cloistered';
const cleric = (level: number, classSpecializationId = battle, extra: Partial<Character> = {}) => calc({
    ...createEmptyCharacter(), name: 'Chierico', classId: getClassIdByName('Cleric')!, classKeyAbility: 'wis',
    classSpecializationId, level, deityId: 'deity-pharasma',
    spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
        spellSlots: {}, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } },
    ...extra,
} as Character);
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const at = (c: Character, level: number) => open({ ...c, level });
const has = (c: Character, id: string) => c.feats.some(f => f.level <= c.level && getFeatById(f.featId)?.id === id);

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it('domini per livello anche se la dottrina viene ricostruita dopo gli altri talenti', () => {
    const grant: Character['feats'][number] = { featId: 'domain-initiate', source: 'bonus', level: 1, grantedBy: CLOISTERED_DOMAIN_GRANT, choices: ['death'] };
    const picks: Character['feats'] = [{ featId: 'expanded-domain-initiate', source: 'class', level: 4, choices: ['ambition'] },
        { featId: 'advanced-domain', source: 'class', level: 8, choices: ['death'] }];
    for (const level of [4, 8]) {
        const expected = [DOMAINS.death.initialSpellId, ...(level >= 8 ? [DOMAINS.death.advancedSpellId] : []), DOMAINS.ambition.initialSpellId];
        const start = cleric(level, cloister, { feats: [grant, ...picks] });
        expect(start.spellcasting!.focusSpells).toEqual(expected);
        const restored = open({ ...open({ ...start, classSpecializationId: priest }), classSpecializationId: cloister });
        for (const c of [restored, open(cleric(level, cloister, { feats: picks }))]) {
            const chosen = calc({ ...c, feats: c.feats.map(f => f.grantedBy === CLOISTERED_DOMAIN_GRANT ? grant : f) });
            expect.soft(chosen.spellcasting!.focusSpells).toEqual(expected);
            expect.soft(open(chosen).spellcasting!.focusSpells).toEqual(expected);
        }
    }
});

it('Sincretismo traduce il catalogo e la scelta dell’arma del sacerdote', async () => {
    await loadContentTranslations();
    const god = getDeities().find(g => g.name === 'Grandmother Spider')!;
    const c = cleric(12, priest, { feats: [{ featId: 'syncretism', level: 12, source: 'class', choices: [god.id, 'favored-weapon'] }] });
    for (const lang of ['it', 'en'] as const) {
        const slots = getFeatPlanChoices(c, planLabels(lang));
        const options = (flag: string) => slots.find(s => s.id.endsWith('-' + flag))!.options;
        const names = new Map(options('syncretismDeity').map(o => [o.value, o.label]));
        expect.soft(names.get(god.id)).toBe(lang === 'it' ? 'Nonna Ragno' : god.name);
        expect.soft(options('syncretismBenefit')[0].label).toBe(lang === 'it' ? 'Arma preferita' : 'Favored weapon');
        const other = getDeities().filter(g => g.id !== c.deityId);
        expect.soft(other.filter(g => names.get(g.id) !== (lang === 'it' && g.nameIt || g.name)).length).toBe(0);
    }
});

it('lettori comuni e testi del giro a 87 PG', async () => {
    await loadContentTranslations();
    const jaws = getDeities().flatMap(g => g.favoredWeapons).find(w => w.id === 'jaws');
    expect.soft(jaws?.nameIt).toBe('Fauci');
    const spells = getSpells();
    const range = spells.find(s => s.name === 'Lament')!.range;
    expect.soft(localizeSpellRange(range, 'it')).toBe('cono di 9 m');
    expect.soft(localizeSpellRange(range, 'en')).toBe('30-foot cone');
    expect.soft(localizeSpellRange('30-foot emanation', 'it')).toBe('emanazione di 9 m');
    expect.soft(localizeSpellRange('1-mile burst', 'it')).toBe('esplosione di 1,5 km');
    const ignite = spells.find(s => s.name === 'Ignite Ambition')!;
    for (const s of [ignite.description, ignite.rawDescription]) expect.soft(s).toContain('ambitions. The target');
    expect.soft(localizePrerequisite('any heritage except strong oak', 'it')).toContain('Quercia Forte');
    for (const [id, label] of [['prodigious-climber', 'Tripkee Dita Appiccicose'], ['ceremony-of-sunlight', 'Guarigione alla Luce del Sole'],
        ["ceremony-of-sun's-gift", 'Guarigione alla Luce del Sole'], ['exacting-strike', 'di seguito']]) {
        expect.soft(getFeatById(id)?.descriptionIt, id).toContain(label);
    }
});

async function roundTrip(c: Character) {
    let exported: File;
    vi.stubGlobal('document', { createElement: () => ({ click: vi.fn() }), body: { appendChild: vi.fn(), removeChild: vi.fn() } });
    vi.stubGlobal('URL', { createObjectURL: (file: File) => { exported = file; return 'blob:cleric'; }, revokeObjectURL: vi.fn() });
    vi.stubGlobal('FileReader', class {
        onload?: (e: { target: { result: string } }) => void;
        readAsText(blob: Blob) { void blob.text().then(result => this.onload?.({ target: { result } })); }
    });
    vi.useFakeTimers();
    exportCharacterAsJSON(c);
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    return prepareStoredCharacter(await importCharacterFromJSON(exported!));
}

it.each([['Buckler', 1], ['Steel Shield', 2], ['Fortress Shield', 3]] as const)(
    'Scudo Riflesso con %s: il tiro e la carta seguono lo scudo anche dopo export e import', async (name, bonus) => {
        const shield = getShields().find(s => s.name === name)!;
        const def = getEffectByName('Reflexive Shield')!;
        const card = createActiveEffect(def, 'first');
        const base = calc({ ...createEmptyCharacter(), name: 'Fighter', level: 12, classId: getClassIdByName('Fighter')!,
            feats: [{ featId: 'reflexive-shield', level: 6, source: 'class' }],
            equipment: [{ id: shield.id, name, bulk: shield.bulk, instanceId: 'held' }],
            equippedShield: shield.id, equippedShieldInstanceId: 'held', shieldState: { raised: true, currentHp: shield.maxHp },
        } as Character);
        const on = calc(activateLibraryEffect(base, card));
        const twice = calc(activateLibraryEffect(on, createActiveEffect(def, 'second')));
        const check = (pg: Character, amount: number) => {
            expect.soft(calculateSavingThrow(pg, 'reflex')).toBe(16 + amount);
            expect.soft(pg.buffs.filter(b => b.name === def.name && b.selector === 'reflex').map(b => b.bonus)).toEqual(amount ? [amount] : []);
        };
        const t = (k: string) => (italian as Record<string, string>)[k] ?? k;
        for (const lines of [previewEffect(base, card, t, 'it'), describeActiveEffect(on, card, t, 'it')]) {
            expect.soft(lines.join(' ')).toContain('+' + bonus + ' ');
        }
        check(base, bonus);
        check(on, bonus);
        check(twice, bonus);
        check(await roundTrip(twice), bonus);
        check(calc({ ...on, feats: [] }), bonus);
        const stowed = releaseDefenseForStow(on, on.equipment.find(e => e.instanceId === 'held')!);
        expect(stowed.equippedShield).toBeUndefined();
        for (const pg of [applyTurnStartEffects(on), stowed, { ...on, shieldState: { raised: false, currentHp: 1 } },
            { ...on, shieldState: { raised: true, currentHp: 1 } }]) {
            const lowered = calc(pg);
            check(lowered, 0);
            check(await roundTrip(lowered), 0);
            expect.soft(previewEffect(lowered, card, t, 'it').join(' ')).not.toMatch(/\+\d/);
            expect.soft(describeActiveEffect(lowered, card, t, 'it').join(' ')).not.toMatch(/\+\d/);
        }
    });

it('Scudo Riflesso non dà bonus con uno scudo rotto che può ancora essere alzato come implemento', () => {
    const steel = getShields().find(s => s.name === 'Steel Shield')!;
    const pg = calc({ ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Thaumaturge')!,
        thaumaturgeImplements: { implements: ['shield'] }, equippedShield: steel.id,
        shieldState: { raised: true, currentHp: 1 },
        activeEffects: [createActiveEffect(getEffectByName('Reflexive Shield')!, 'shield')],
    } as Character);
    expect(pg.buffs.filter(b => b.name === 'Reflexive Shield')).toEqual([]);
});

it('Scudo Riflesso senza scudo: un vecchio raised non concede bonus', async () => {
    const pg = calc({ ...createEmptyCharacter(), name: 'Fighter', level: 12, classId: getClassIdByName('Fighter')!,
        feats: [{ featId: getFeatById('reflexive-shield')!.rawId!, level: 6, source: 'class' }],
        shieldState: { raised: true, currentHp: 0 },
    } as Character);
    for (const c of [pg, await roundTrip(pg)]) expect.soft(calculateSavingThrow(c, 'reflex')).toBe(16);
});

const creeds = [[1, 'Initial'], [5, 'Lesser'], [9, 'Moderate'], [11, 'Greater'], [13, 'Major'], [15, 'True'], [19, 'Final']] as const;
it('il piano, la stampa e i privilegi raggiunti seguono le sette tappe del Credo', async () => {
    const low = cleric(1);
    const features = classes.find(c => c.id === low.classId)!.features;
    const plan = getOwnedClassFeatures(low, features);
    expect.soft(plan.filter(f => / Doctrine$/.test(f.name))).toHaveLength(0);
    expect.soft(plan.filter(f => / Creed$/.test(f.name)).map(f => [f.level, f.name])).toEqual(creeds.map(([l, n]) => [l, n + ' Creed']));
    expect.soft(plan.filter(f => / Creed$/.test(f.name)).every(f => !!f.nameIt)).toBe(true);
    for (const c of [low, await roundTrip(at(low, 20)), at(at(low, 20), 1)]) {
        const names = getReachedClassFeatures(c).map(f => f.name);
        expect.soft(names.filter(n => / Creed$/.test(n) && n !== 'Battle Creed')).toEqual(creeds.filter(([l]) => l <= c.level).map(([, n]) => n + ' Creed'));
        expect(names).not.toContain('Resolute Faith');
        expect(names).not.toContain('Miraculous Spell');
    }
    expect(getOwnedClassFeatures(cleric(1, priest), features).filter(f => / Doctrine$/.test(f.name))).toHaveLength(6);
});

it('tutti i livelli del Credo, competenze effettive, CD, concessioni e slot', () => {
    for (let l = 1; l <= 20; l++) {
        const c = cleric(l);
        const armor = l < 13 ? 'trained' : l < 19 ? 'expert' : 'master';
        const ranks = (rows: Character['armorProficiencies']) => Object.fromEntries(rows.map(r => [r.category, r.proficiency]));
        expect.soft(ranks(c.armorProficiencies), String(l)).toMatchObject({ light: armor, medium: armor, unarmored: armor });
        const weapon = l < 5 ? 'trained' : 'expert';
        expect.soft(ranks(c.weaponProficiencies)).toMatchObject({ simple: weapon, martial: weapon, unarmed: weapon });
        expect.soft(clericFavoredWeaponRank(c, { name: 'Dagger', category: 'simple', traits: [] })).toBe(l < 5 ? 1 : l < 13 ? 2 : 3);
        expect.soft(c.saves).toMatchObject({ fortitude: l < 13 ? 'expert' : 'master', reflex: l < 11 ? 'trained' : 'expert', will: l < 15 ? 'expert' : 'master' });
        const stats = getSpellcastingStats(c);
        expect.soft(stats.spellAttack).toBe(l + stats.keyMod + (l < 11 ? 2 : 4));
        expect.soft(stats.spellDC).toBe(10 + stats.spellAttack);
        expect.soft(calculateClassDC(c, ['wis'])?.value).toBe(10 + l + stats.keyMod + (l < 5 ? 2 : l < 15 ? 4 : l < 19 ? 6 : 8));
        expect.soft(has(c, 'deadly-simplicity')).toBe(true);
        expect.soft(has(c, 'reactive-strike')).toBe(l >= 9);
        const specialization = (name: string) => getWeaponDamageParts(c, getWeapons().find(w => w.name === name)!)?.specialization;
        expect.soft(specialization('Dagger')).toBe(l < 13 ? 0 : 3);
        expect.soft(specialization('Longsword')).toBe(l < 13 ? 0 : 2);
        const top = Math.min(9, Math.ceil(l / 2));
        for (let r = 1; r <= 10; r++) {
            const count = r === top ? (l === 1 || l === 3 ? 1 : 2) : r === top - 1 ? 2 : 0;
            expect.soft(c.spellcasting!.spellSlots[r]?.max ?? 0).toBe(count);
        }
        expect.soft(c.spellcasting!.restrictedSlots![0]).toMatchObject({ rank: top, max: l < 5 ? 4 : l < 15 ? 5 : 6, allowed: ['bane', 'bless'] });
    }
});

it.each([[battle, 5], [priest, 7], [cloister, 11]] as const)('specializzazione critica solo per l’arma favorita, %s', (spec, level) => {
    const granted = (l: number, name: string) => {
        const c = cleric(l, spec);
        return hasGrantedCriticalSpecialization(c, buildPredicateWeapon(c, getWeapons().find(w => w.name === name)!, undefined));
    };
    expect(granted(level - 1, 'Dagger')).toBe(false);
    expect(granted(level, 'Longsword')).toBe(false);
    expect(granted(level, 'Dagger')).toBe(true);
});

it('CD di classe per le aure di battaglia, CD incantesimo negli altri casi', () => {
    const c = cleric(19);
    const dc = (name: string) => buildSpellRollData({
        character: c, spell: getSpells().find(s => s.name === name)!, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
        mainStats: getSpellcastingStats(c), language: 'en', t: k => k, getName: s => s.name,
        spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    }).spellData.spellDC;
    expect(dc('Fear')).toBe(getSpellcastingStats(c).spellDC);
    for (const name of ['Bane', 'Bless']) expect.soft(dc(name)).toBe(calculateClassDC(c, ['wis'])!.value);
});

it('True Creed lascia il successo di Volontà, Major Creed migliora quello di Tempra', () => {
    for (const l of [12, 13, 14, 15, 20]) {
        const a = getSaveDegreeAdjustments(cleric(l));
        expect.soft(a.will.successToCriticalSuccess).toBe(false);
        expect.soft(a.fortitude.successToCriticalSuccess).toBe(l >= 13);
        if (l >= 13) {
            expect.soft(a.fortitude.sources).toContain('Major Creed');
            expect.soft(describeSaveAdjustment(a.fortitude, k => k, 'it').join()).toContain('Credo Maggiore');
        }
    }
    expect(getSaveDegreeAdjustments(cleric(9, priest)).will.successToCriticalSuccess).toBe(true);
});

it('Benedizione Eterna accesa, sospesa, con Benedizione lanciata e riaperta', async () => {
    const c = cleric(16, cloister, { deityId: 'deity-iomedae', feats: [{ featId: 'eternal-blessing', source: 'class', level: 16 }] });
    const plus = (pg: Character) => getSpellAttackBuffBonus(pg.buffs);
    expect.soft(plus(c)).toBe(1);
    const raw = getFeatById('eternal-blessing')!.rawId!;
    expect(plus(calc({ ...c, feats: [{ featId: raw, level: 16, source: 'class' }] }))).toBe(1);
    const effect = getEffectByName('Bless')!;
    const cast = createActiveEffect(effect, 'bless', { rank: defaultEffectRank(effect), choices: defaultEffectChoices(effect) });
    expect(plus(calc({ ...c, activeEffects: [cast] }))).toBe(1);
    const off = calc(setSituationToggle(c, 'self:effect:eternal-blessing', false));
    expect(plus(open(off))).toBe(0);
    for (const name of ['Dagger', 'Shortbow']) {
        const w = getWeapons().find(item => item.name === name)!;
        const baseline = getWeaponAttackBonus(off, w);
        expect(getWeaponAttackBonus(c, w)).toBe(baseline + 1);
        expect(getWeaponAttackBonus(calc({ ...c, activeEffects: [cast] }), w)).toBe(baseline + 1);
    }
    expect(plus(calc({ ...off, activeEffects: [cast] }))).toBe(1);
    expect(plus(at(c, 1))).toBe(0);
    expect.soft(plus(await roundTrip(at(at(c, 1), 20)))).toBe(1);
});

it.each([priest, cloister])('Fonte %s, vecchia scheda con sei usi al 9° e preparazione ordinaria spesa', async spec => {
    const c = cleric(19, spec, { deityId: 'deity-iomedae' });
    const sc = c.spellcasting!;
    const heal = getSpells().find(s => s.name === 'Heal')!;
    const prepared = { spellId: heal.id, expended: true };
    const saved = open({ ...c, spellcasting: { ...sc, preparedSlots: { 9: [prepared] },
        restrictedSlots: [{ source: 'divine-font', rank: 9, max: 6, allowed: ['heal'], used: 6 }] } });
    const font = (p: Character) => p.spellcasting?.restrictedSlots?.find(s => s.source === 'divine-font');
    const low = at(saved, 1);
    expect(font(low)).toMatchObject({ max: 4, used: 4, rank: 1 });
    const high = await roundTrip(at(low, 20));
    for (const p of [saved, high, at(at(high, 1), 19)]) {
        expect.soft(font(p)).toMatchObject({ max: 6, used: 6, rank: 10, allowed: ['heal'] });
        expect.soft(p.spellcasting?.preparedSlots?.[9]?.[0]).toMatchObject(prepared);
        expect(p.spellcasting?.spellSlots[10].max).toBe(1);
    }
    expect(font(at(high, 18))).toMatchObject({ rank: 9, used: 6 });
});

it('Robustezza precedente lascia la scelta generale della Dedizione anche dopo l’abilità', async () => {
    const base = cleric(2, battle, { feats: [{ featId: 'toughness', source: 'general', level: 1 }] });
    const boxes = (c: Character) => getFeatPlanChoices(c, planLabels('en'), c.feats.findIndex(f => f.featId === 'battle-harbinger-dedication'));
    const general = (c: Character) => boxes(c).find(b => b.options.some(o => getFeatById(o.value)?.id === 'fleet'));
    expect(general(cleric(2))).toBeUndefined();
    expect.soft(general(base)).toBeDefined();
    const raw = getFeatById('toughness')!.rawId!;
    const early = { featId: raw, source: 'general' as const, level: 1 };
    const plain = cleric(2);
    const again = calc({ ...plain, feats: [...plain.feats, early] });
    expect(again.feats.filter(f => getFeatById(f.featId)?.id === 'toughness')).toHaveLength(1);
    expect(general(again)).toBeDefined();
    expect(general(cleric(5, battle, { feats: [{ ...early, level: 3 }] }))).toBeUndefined();
    const skilled = calc(boxes(base).find(b => b.id.endsWith('-skill'))!.select(base, 'athletics'));
    const box = general(skilled)!;
    expect(box).toBeDefined();
    expect(box.options.some(o => getFeatById(o.value)?.id === 'toughness')).toBe(false);
    const filled = calc(box.select(skilled, box.options.find(o => getFeatById(o.value)?.id === 'fleet')!.value));
    const high = await roundTrip(at(at(filled, 1), 20));
    const without = calc({ ...filled, feats: filled.feats.filter(f => f.featId !== 'toughness') });
    expect(has(without, 'toughness')).toBe(true);
    expect(has(without, 'fleet')).toBe(false);
    expect(general(without)).toBeUndefined();
    const restored = open({ ...without, feats: [...without.feats, early] });
    expect(has(restored, 'fleet')).toBe(true);
    expect(restored.feats.filter(f => getFeatById(f.featId)?.id === 'toughness')).toHaveLength(1);
    for (const p of [filled, high, at(at(high, 1), 2)]) {
        expect(p.feats.filter(f => getFeatById(f.featId)?.id === 'toughness')).toHaveLength(1);
        expect(has(p, 'fleet')).toBe(true);
        expect(p.skills.find(s => s.name === 'Athletics')?.proficiency).toBe('trained');
    }
});

it('Umano Versatile con Robustezza, talento generale prima di Acrobazia', async () => {
    const heritageId = getHeritages().find(h => h.name === 'Versatile Human')!.id;
    const c = cleric(1, battle, { ancestryId: ancestries.find(a => a.name === 'Human')!.id, heritageId });
    const first = applyHeritageFeat(c, heritageId, 'toughness');
    const second = at(first, 2);
    const menu = getFeatPlanChoices(second, planLabels('it')).find(b => b.id.endsWith('-generalFeat'))!;
    expect(menu.prompt).toBe('Talento generico');
    const picked = open(menu.select(second, menu.options.find(o => o.value === 'fleet')!.value));
    const skill = getFeatPlanChoices(picked, planLabels('en')).find(b => b.id.endsWith('-skill'))!;
    const restored = await roundTrip(at(at(skill.select(picked, 'acrobatics'), 1), 20));
    expect(restored.feats.filter(f => getFeatById(f.featId)?.id === 'toughness')).toMatchObject([{ source: 'heritage' }]);
    expect(has(restored, 'fleet')).toBe(true);
    expect(restored.skills.find(s => s.name === 'Acrobatics')?.proficiency).toBe('trained');
});

it('la vecchia sostitutiva dopo Acrobazia e Atletica non diventa il talento generale', async () => {
    const c = cleric(2, battle, { manualSkillTraining: ['Acrobatics', 'Athletics'] });
    for (const choiceMap of [undefined, { 'battle-harbinger-dedication_grantPick_0_1': 'Crafting' }]) {
        const saved = open({ ...c, feats: c.feats.map(f => f.featId === 'battle-harbinger-dedication'
            ? { ...f, choices: ['', 'Crafting'], choiceMap } : f) });
        for (const p of [saved, await roundTrip(at(at(saved, 1), 20))]) {
            expect.soft(p.skills.find(s => s.name === 'Crafting')?.proficiency).toBe('trained');
            expect.soft(p.feats.find(f => f.featId === 'battle-harbinger-dedication')?.choices).toEqual(['', '', 'Crafting']);
            expect(has(p, 'toughness')).toBe(true);
        }
    }
});

it.each([
    [cloister, 'deity-iomedae', 'Longsword', 'Searing Blade', 18, 20, 2, 11],
    [battle, 'deity-pharasma', 'Dagger', 'Serpent Dagger', 20, 21, 3, 5],
    [priest, 'deity-pharasma', 'Dagger', 'Serpent Dagger', 18, 19, 2, 7],
    [cloister, 'deity-pharasma', 'Dagger', 'Serpent Dagger', 18, 19, 2, 11],
] as const)('arma favorita %s, %s, %s e %s dopo importazione', async (spec, deityId, base, specific, attack, magic, damage, threshold) => {
    for (const name of [base, specific]) {
        const w = getWeapons().find(w => w.name === name)!;
        const low = cleric(1, spec, { deityId, equipment: [{ id: w.id, name, bulk: 1, quantity: 1, wielded: { hands: 1 } }] });
        const high = await roundTrip(at(low, 20));
        const line = (level: number) => {
            const c = at(high, level);
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.id === w.id)!;
            return getStrikeLine(c, item, { language: 'en', t: k => k });
        };
        expect.soft(line(1).critSpecEnabled).toBe(false);
        expect.soft(line(threshold - 1).critSpecEnabled).toBe(false);
        expect.soft(line(threshold).critSpecEffect).toBeTruthy();
        expect.soft(line(13).baseAttackBonus).toBe(name === base ? attack : magic);
        const c = at(high, 13);
        expect.soft(getWeaponDamageParts(c, w)?.specialization).toBe(damage);
        expect.soft(buildPredicateWeapon(c, w, undefined).proficiencyRank).toBe(damage);
        expect.soft(line(20).critSpecEnabled).toBe(true);
    }
});

it('arma favorita e arma scelta, la base comprende le specifiche in un solo verso', () => {
    const blade = getWeapons().find(w => w.name === 'Searing Blade')!;
    const sword = getWeapons().find(w => w.name === 'Longsword')!;
    const as = (name: string, spec?: string): Character => ({ ...createEmptyCharacter(), level: 13,
        classId: getClassIdByName(name)!, classSpecializationId: spec, deityId: 'deity-iomedae',
        weaponProficiencies: [{ category: 'simple', proficiency: 'expert' }] });
    expect.soft(isChampionFavoredWeapon(as('Champion'), blade)).toBe(true);
    expect.soft(vindicatorFavoredWeaponRank(as('Ranger', 'edge_vindication'), blade)).toBe(1);
    expect.soft(avengerFavoredWeaponRank(as('Rogue', 'racket_avenger'), blade)).toBe(2);
    expect.soft(matchesWeaponPredicate('item:longsword', blade)).toBe(true);
    expect(matchesWeaponPredicate('item:slug:longsword', blade)).toBe(false);
    expect(matchesWeaponPredicate('item:base:searing-blade', sword)).toBe(false);
    const chosen = (category: string): Character => ({ ...as('Wizard'), weaponProficiencies: [{ category, proficiency: 'master' }] });
    expect.soft(getWeaponProficiencyIndexForWeapon(chosen('weapon:longsword'), blade)).toBe(3);
    expect(getWeaponProficiencyIndexForWeapon(chosen('weapon:searing-blade'), sword)).toBe(0);
    expect(getWeaponProficiencyIndexForWeapon(chosen('group:sword'), blade)).toBe(3);
    expect(getWeaponProficiencyIndexForWeapon(chosen('weapon:king-s-blade'), { ...blade, name: "King's Blade" })).toBe(3);
    const trained = { ...as('Wizard'), feats: [{ featId: 'unconventional-weaponry', level: 1, source: 'ancestry' as const, choices: ['Longsword'] }] };
    expect.soft(getWeaponProficiencyIndexForWeapon(trained, blade)).toBe(2);
});

it.each([4, 8])('Aura Enhancement presa al %i, Fonte di battaglia e CD negli slot ordinari', async taken => {
    const feat = getFeatById('aura-enhancement')!;
    const base = cleric(1, battle, { feats: [{ featId: taken === 4 ? feat.rawId! : feat.id, level: taken, source: 'class' }] });
    const high = await roundTrip(at(base, 20));
    for (const level of [1, 3, 4, 5, 8, 15, 19, 20, 1]) {
        const c = at(high, level);
        const font = c.spellcasting!.restrictedSlots!.find(s => s.source === 'divine-font')!;
        const spells = getRestrictedSlotSpells(c, font, () => undefined);
        const normal = ['Bane', 'Bless'];
        const enhanced = ['Benediction', 'Malediction'];
        expect.soft(spells.map(s => s.name), String(level)).toEqual(level < taken ? normal : [...normal, ...enhanced]);
        for (const name of [...normal, ...enhanced]) {
            const dc = buildSpellRollData({
                character: c, spell: getSpells().find(s => s.name === name)!, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
                mainStats: getSpellcastingStats(c), language: 'en', t: k => k, getName: s => s.name,
                spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
            }).spellData.spellDC;
            const rank = level < taken && enhanced.includes(name) ? 2 : level >= 19 ? 8 : level >= 15 ? 6 : level >= 5 ? 4 : 2;
            expect.soft(dc, name + ' L' + level).toBe(10 + level + rank);
        }
    }
});

it('Hefty Hauler segnala il requisito perso al livello della scelta senza eliminare il talento', async () => {
    const heritageId = getHeritages().find(h => h.name === 'Versatile Human')!.id;
    const c = cleric(1, battle, { ancestryId: ancestries.find(a => a.name === 'Human')!.id, heritageId });
    const base = at(applyHeritageFeat(c, heritageId, 'toughness'), 2);
    const box = (c: Character, flag: string) => getFeatPlanChoices(c, planLabels('it')).find(b => b.id.endsWith('-' + flag))!;
    const skill = (c: Character, name: string) => open(box(c, 'skill').select(c, name));
    const trained = skill(base, 'athletics');
    const chosen = open(box(trained, 'generalFeat').select(trained, 'hefty-hauler'));
    const note = (character: Character) => buildLevelSections({
        character, ...planLabels('it'), choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
        backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === character.ancestryId),
        selectedBackground: undefined, selectedClass: classes.find(c => c.id === character.classId),
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices).find(r => r.id.endsWith('-generalFeat'))?.staleNote;
    expect(note(chosen)).toBeUndefined();
    const changed = await roundTrip(skill(chosen, 'acrobatics'));
    for (const pg of [changed, at(at(changed, 1), 20), at(at(changed, 20), 1)]) {
        expect(box(pg, 'generalFeat').value).toBe('hefty-hauler');
        expect.soft(note(pg)).toBe('Prerequisiti mancanti');
        if (pg.level >= 2) expect(getBulkLimitAddends(pg)).toMatchObject({ encumberedAfter: 2, max: 2 });
    }
    expect(note(skill(changed, 'athletics'))).toBeUndefined();
});

it('testi del banco, Ruin Delver e gruppo predefinito del Guerriero', () => {
    expect.soft(translated.descriptions['5qUQOpdlNsJjpFVX'].match(/Luce del Guanto/g)).toHaveLength(2);
    expect.soft(italian['choice.fighterWeaponLegend.desc']).toContain('Il gruppo predefinito è quello di Maestria.');
    expect.soft(Object.keys(italian).filter(k => /di default/i.test(italian[k as keyof typeof italian]))).toEqual([]);
});

it('Quinta Dottrina del Soldato della Fede è la fonte del miglioramento in Tempra dal 15°', () => {
    for (const level of [15, 16, 17, 18, 19, 20]) {
        const adj = getSaveDegreeAdjustments(cleric(level, priest)).fortitude;
        expect.soft(adj.sources).toEqual(['Fifth Doctrine (Warpriest)']);
        expect.soft(describeSaveAdjustment(adj, k => k, 'it').join()).toContain('Quinta Dottrina (Soldato della Fede)');
    }
});

it('B1807, Risucchiato al 1°, cambiare classe non mette da parte il massimo del Chierico', async () => {
    const base = calc({ ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Halfling')!.id,
        conditions: [{ id: getConditions().find(c => c.name === 'Drained')!.id, value: 1 }] } as Character);
    const mage = getClassIdByName('Wizard')!;
    const priest = applyClassSelection(base, getClassIdByName('Cleric')!);
    expect(priest.hitPoints.current).toBe(13);
    const high = at(priest, 5);
    const low = at(high, 1);
    expect(low.hitPoints.dormantCurrent).toBe(41);
    const back = applyClassSelection(await roundTrip(applyClassSelection(low, mage)), priest.classId!);
    expect(at(open({ ...back, conditions: [] }), 5).hitPoints).toMatchObject({ current: 41, max: 46 });
    for (const change of [applyClassSelection, applyClassSelectionWithBonusSkill]) {
        const direct = change(base, mage);
        const changed = await roundTrip(change(priest, mage));
        expect.soft(changed.hitPoints).toEqual(direct.hitPoints);
        expect(changed.hitPoints).toMatchObject({ current: 11, max: 11 });
        const cleared = open({ ...changed, conditions: [] });
        expect.soft(at(cleared, 2).hitPoints).toMatchObject({ current: 11, max: 18 });
        expect.soft(at(at(cleared, 20), 1).hitPoints.current).toBe(11);
    }
});

it('privilegi della classe letti anche tramite il nome della fonte', () => {
    for (const cls of classes) {
        const reached = getReachedClassFeatures({ ...createEmptyCharacter(), classId: cls.id, level: 20 });
        for (const f of cls.features.filter(f => f.sourceName)) {
            expect.soft(reached.some(r => r.name === f.sourceName || r.name === f.name), cls.name + ' ' + f.name).toBe(true);
        }
    }
});
