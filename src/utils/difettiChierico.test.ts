import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries, classes, getFeatById } from '../data';
import { getHeritages, getSpells, getWeapons } from '../data/pf2e-loader';
import { getWeaponAttackBonus, getWeaponDamageParts } from './pf2e-math';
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
import { clericFavoredWeaponRank } from './weaponFamiliarity';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { hasGrantedCriticalSpecialization } from './grantedCritSpec';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { exportCharacterAsJSON, importCharacterFromJSON } from './characterExport';
import { setSituationToggle } from './situationalToggles';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';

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

it('privilegi della classe letti anche tramite il nome della fonte', () => {
    for (const cls of classes) {
        const reached = getReachedClassFeatures({ ...createEmptyCharacter(), classId: cls.id, level: 20 });
        for (const f of cls.features.filter(f => f.sourceName)) {
            expect.soft(reached.some(r => r.name === f.sourceName || r.name === f.name), cls.name + ' ' + f.name).toBe(true);
        }
    }
});
