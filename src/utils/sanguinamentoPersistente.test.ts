/**
 * Il danno persistente di un Colpo è un tiro a sé (pulsante «Danno persistente»), mai un addendo del danno. Player Core, glossario: «bleed (damage type) A type of persistent
 * damage»: una regola Foundry di sanguinamento senza `category` è persistente. Quello che vale a ogni colpo si raddoppia sul critico; quello «solo con un critico» no.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getBattleForms } from '../data/battleForms';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import type { OptionalRollModifier } from './situationalEffects';
import { getSwashbucklerStrikeModifiers } from './swashbucklerStrike';
import { getExemplarStrikeEffects, IKON } from './exemplarImmanence';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { getStrikeActionTicks } from './strikeActionTicks';
import { getDebilitatingStrikeModifiers } from './rogueDebilitations';
import { getChampionCriticalDiceModifiers } from './championFeatEffects';
import { getShatteringSpellstrikeModifiers } from './magusFeatEffects';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { grantedStrikeId } from './grantedUnarmedStrikes';
import { getFistWeapon } from './fistStrike';
import { getEquippedStrikeItems } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { computeBattleFormView } from './battleFormView';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

afterEach(() => clearArmedModifiers());

const feat = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const make = (cls: string, level: number, feats: string[] = [], toggles: string[] = [], extra: Partial<Character> = {}): Character => {
    const dedication: Record<string, string> = {
        'Fiendish Brand': 'Sister of the Golden Erinys', 'Prayer Attack': 'Red Mantis Assassin',
        'Discerning Strike': 'Pathfinder Agent', 'Sacred Weapon': 'Wylderheart',
    };
    const picks = feats.flatMap(name => dedication[name] ? [feat(name), feat(dedication[name] + ' Dedication')] : [feat(name)]);
    let c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats: picks, ...extra } as Character);
    for (const t of toggles) c = recalculateCharacter(setSituationToggle(c, t, true));
    return c;
};
const weaponNamed = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
/** Il Colpo come lo mostra la scheda, con l'arma impugnata */
const strikeOf = (c: Character, name: string) => {
    const weapon = weaponNamed(name);
    const item = { id: weapon.id, instanceId: `${weapon.id}-1`, name: weapon.name, bulk: 0, quantity: 1, wielded: { hands: 1 } } as unknown as EquippedItem;
    return buildWeaponStrikeViews({ ...c, equipment: [item] } as Character, weapon, item, false, () => '').view;
};
const modsOf = (c: Character, name: string): OptionalRollModifier[] => strikeOf(c, name).optionalModifiers ?? [];

/** Il sanguinamento che finirebbe nel tiro del danno: dadi o numero di sanguinamento fuori da un tiro persistente */
const leaks = (mods: OptionalRollModifier[]) => mods.filter(m => !m.persistentRoll && ((!!m.dice && m.diceType === 'bleed') || (!!m.bonus && m.damageType === 'bleed')));
const bleedButtons = (mods: OptionalRollModifier[]) => persistentStrikeButtons(mods).filter(b => b.damageType === 'bleed').map(b => `${b.kind} ${b.formula}`);
const everyHit = (formula: string) => [`base ${formula}`, `critical ${formula}`, `triple ${formula}`];

describe('talenti con dadi di sanguinamento senza categoria: pulsante persistente, mai nel danno', () => {
    it.each([
        ["Scalpel's Point", 'Investigator', 6, [], 'Rapier', ['criticalOnly 1d6']],
        ['Pierce the Eye', 'Fighter', 20, ['pierce-the-eye'], 'Longbow', everyHit('2d8')],
        ['Fiendish Brand', 'Champion', 20, ['fiendish-brand'], 'Longsword', everyHit('1d6')],
        ['Prayer Attack', 'Rogue', 14, ['prayer-attack'], 'Sawtooth Saber', everyHit('2d6')],
        ['Brutal Critical', 'Barbarian', 18, [], 'Greataxe', ['criticalOnly 2d12']],
    ] as const)('%s', (name, cls, level, toggles, weapon, buttons) => {
        const mods = modsOf(make(cls, level, [name], [...toggles]), weapon);
        expect(leaks(mods)).toEqual([]);
        expect(bleedButtons(mods)).toEqual(buttons);
    });

    it.each([
        ['Pierce the Eye', 'Fighter', 'Longbow'],
        ['Fiendish Brand', 'Champion', 'Longsword'],
        ['Prayer Attack', 'Rogue', 'Sawtooth Saber'],
    ])('%s con l\'interruttore spento: nessun pulsante', (name, cls, weapon) => {
        expect(bleedButtons(modsOf(make(cls, 20, [name]), weapon))).toEqual([]);
    });

    it('Champion con Zelo e Strage: un dado di Zelo e un solo sanguinamento, senza doppioni', () => {
        const mods = modsOf(make('Champion', 20, ['Instrument of Zeal', 'Instrument of Slaughter']), 'Longsword');
        expect(mods.filter(m => m.critical === true && !!m.dice).map(m => m.dice)).toEqual(['1d8']);
        expect(bleedButtons(mods)).toEqual(['criticalOnly 2d8']);
    });

    it('arma fatale: il dado del critico è quello fatale (Brutal Critical col piccone, fatal d10)', () => {
        const mods = modsOf(make('Barbarian', 18, ['Brutal Critical']), 'Pick');
        expect(bleedButtons(mods)).toEqual(['criticalOnly 2d10']);
    });

    it('Discerning Strike con Thorough Reports: 1 sanguinamento persistente a ogni colpo; senza la scelta niente', () => {
        const base = make('Fighter', 8, ['Discerning Strike']);
        expect(bleedButtons(modsOf(base, 'Longsword'))).toEqual([]);
        const [pick] = listFeatDailyPicks(base);
        const picked = recalculateCharacter(setFeatDailyPick(base, pick.featId, pick.flag, 'thorough-reports'));
        expect(bleedButtons(modsOf(picked, 'Longsword'))).toEqual(everyHit('1'));
        expect(strikeOf(picked, 'Longsword').damage).toBe(strikeOf(base, 'Longsword').damage);
    });
});

describe('dadi dell\'arma che esistono solo sul critico: spunta «solo con un critico» col dado dell\'arma', () => {
    const critDice = (mods: OptionalRollModifier[], source: string) => mods.filter(m => m.source === source && m.critical === true && !!m.dice).map(m => m.dice);

    it('Brutal Critical: 1 dado in più con un colpo critico', () => {
        expect(critDice(modsOf(make('Barbarian', 18, ['Brutal Critical']), 'Greataxe'), 'Brutal Critical')).toEqual(['1d12']);
    });

    it('Sacred Weapon: 1 dado in più sul critico, solo contro un nefando', () => {
        const mods = modsOf(make('Fighter', 18, ['Sacred Weapon']), 'Longsword');
        expect(critDice(mods, 'Sacred Weapon')).toEqual(['1d8']);
        expect(mods.find(m => m.source === 'Sacred Weapon')!.conditions).toContain('target:trait:fiend');
    });

    it('Fatal Bullet: un dado del tratto fatale in più (pistola a pietra focaia, fatal d8 → 1d8)', () => {
        expect(weaponNamed('Flintlock Pistol').traits).toContain('fatal-d8');
        expect(critDice(modsOf(make('Gunslinger', 16, ['Fatal Bullet']), 'Flintlock Pistol'), 'Fatal Bullet')).toEqual(['1d8']);
        expect(critDice(modsOf(make('Gunslinger', 16, ['Fatal Bullet']), 'Crossbow'), 'Fatal Bullet')).toEqual([]);
    });
});

describe('armi con sanguinamento nelle proprie regole: pulsante persistente, mai nel danno', () => {
    it.each([
        ['Bloodletting Kukri', ['criticalOnly 1d8']],
        ['Golden Blade of Mzali', ['criticalOnly 1d8']],
        ['Blood Red Bludgeon', ['criticalOnly 1d4']],
        ["Tiger's Claw", ['criticalOnly 1d6']],
        ['Shard of Self-Destruction', ['criticalOnly 1d6']],
        ['Boastful Hunter', ['criticalOnly 1d6']],
        ['Callooh Callay', everyHit('2d6')],
    ])('%s', (name, buttons) => {
        const mods = modsOf(make('Fighter', 20), name);
        expect(leaks(mods)).toEqual([]);
        expect(bleedButtons(mods)).toEqual(buttons);
    });

    it('Golden Blade of Mzali: fuoco persistente e sanguinamento sono due tiri', () => {
        expect(persistentStrikeButtons(modsOf(make('Fighter', 20), 'Golden Blade of Mzali')).map(b => `${b.formula} ${b.damageType}`)).toEqual(['1d8 fire', '1d8 bleed']);
    });

    it('Blood-Drinker Blade: con Bere la vita acceso il sanguinamento è un tiro a parte; spento non c\'è', () => {
        const view = strikeOf(make('Fighter', 20, [], ['drink-life']), 'Blood-Drinker Blade');
        expect(JSON.stringify([view.damage, view.extraTypedDamage, view.labelTypedDamage])).not.toContain('bleed');
        expect(leaks(view.optionalModifiers ?? [])).toEqual([]);
        expect(bleedButtons(view.optionalModifiers ?? []).length).toBeGreaterThan(0);
        expect(bleedButtons(modsOf(make('Fighter', 20), 'Blood-Drinker Blade'))).toEqual([]);
    });
});

describe('forme da battaglia: il sanguinamento non entra nel totale', () => {
    const strike = (form: string, slug: string) => {
        const def = getBattleForms().find(f => f.name === form)!;
        return computeBattleFormView(make('Wizard', 14), { formId: def.id, rank: 14, choices: {}, source: 'spell' })!.strikes.find(s => s.slug === slug)!;
    };

    it.each([['Devil Form (Barbazu)', 'glaive'], ['Daemon Form (Piscodaemon)', 'claw']])('%s: voce persistente a parte', (form, slug) => {
        const s = strike(form, slug);
        expect(s.extras.find(e => e.damageType === 'bleed')).toMatchObject({ kind: 'persistent', formula: '1d6' });
        expect(s.damage.totalFormula).toBe(`${s.damage.formula}+1d6`);
    });

    it('Triceratops: il sanguinamento del critico è segnato come persistente', () => {
        expect(strike('Dinosaur Form (Triceratops)', 'horn').extras[0]).toMatchObject({ kind: 'critical', category: 'persistent' });
    });
});

describe('azioni con sanguinamento o spirito persistente: pulsante proprio', () => {
    it('Bleeding Finisher: i dadi del finalizzatore a ogni colpo, raddoppiati sul critico', () => {
        const mods = getSwashbucklerStrikeModifiers(setSituationToggle(make('Swashbuckler', 8, ['Bleeding Finisher']), 'self:effect:panache', true), weaponNamed('Rapier'));
        expect(bleedButtons(mods)).toEqual(everyHit('3d6'));
        // la spunta che dice quale finalizzatore è il Colpo (esclusiva con gli altri) resta, senza valore
        const tick = mods.find(m => m.id === 'swashbuckler:bleeding-finisher')!;
        expect([tick.bonus, tick.persistentRoll, tick.source, tick.sourceIt]).toEqual([0, undefined, 'Bleeding Finisher', 'Finalizzatore Sanguinante']);
    });

    it('Mortal Harvest (falce, ascia, mazzafrusto o arma ad asta): 1 spirituale persistente per dado, raddoppiato sul critico; non su un arco', () => {
        const c = make('Exemplar', 5, [], [], { exemplarIkons: { selectedIkons: [IKON.harvest, IKON.scar, IKON.sandals], activeIkon: IKON.harvest } });
        const spirit = (weapon: string) => persistentStrikeButtons(modsOf(c, weapon)).filter(b => b.damageType === 'spirit');
        expect(spirit('Greataxe').map(x => `${x.kind} ${x.formula}`)).toEqual(['base 1', 'critical 1', 'triple 1']);
        expect(spirit('Greataxe')[0].sourceIt).not.toMatch(/persistent|\d/);
        expect(spirit('Longbow')).toEqual([]);
    });

    const monk = (feats: string[]) => setStrikeStance(make('Monk', 8, feats, [], { abilityBoosts: undefined }), 'stance:tiger-stance', true);
    const claw = (c: Character) => ({ ...getFistWeapon(c), id: 'stance-tiger-claw', damage: '1d8' });

    it('Tiger Stance: 1d4 di sanguinamento persistente solo sul critico; con Tiger Slash anche la voce col modificatore di Forza', () => {
        const plain = monk(['Tiger Stance']);
        expect(bleedButtons(getMonkActionStrikeModifiers(plain, claw(plain)))).toEqual(['criticalOnly 1d4']);
        const c = { ...monk(['Tiger Stance', 'Tiger Slash']), abilityScores: { ...createEmptyCharacter().abilityScores, str: 18 } };
        expect(bleedButtons(getMonkActionStrikeModifiers(c, claw(c)))).toEqual(['criticalOnly 1d4', 'criticalOnly 1d4+4']);
        expect(bleedButtons(getMonkActionStrikeModifiers(c, getFistWeapon(c)))).toEqual([]);
    });

    it('sul Colpo di artiglio come lo mostra la scheda (posizione accesa): un solo 1d4, nessun doppione dall\'effetto della posizione', () => {
        const c = monk(['Tiger Stance']);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === 'stance-tiger-claw');
        const weapon = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        const mods = getWeaponOptionalModifiers(c, weapon, undefined, undefined, 'k');
        expect(leaks(mods)).toEqual([]);
        expect(bleedButtons(mods)).toEqual(['criticalOnly 1d4']);
    });

    it('Goring Charge: 1d6 persistente sulle corna, con la distanza scritta nella fonte', () => {
        const c = make('Fighter', 9, ['Goring Charge']);
        const horns = { id: grantedStrikeId('horns-minotaur', 'horns'), name: 'Horns', traits: [], group: 'brawling', category: 'unarmed' };
        const mods = getStrikeActionTicks(c, horns as never, { ranged: false, weaponDice: 1 });
        expect(bleedButtons(mods)).toEqual(everyHit('1d6'));
        expect(persistentStrikeButtons(mods)[0].sourceIt).toContain('6 m');
    });

    it('Cutthroat Grapple: 1d6 persistente, e la penalità a Sfuggire resta sulla spunta', () => {
        const mods = getStrikeActionTicks(make('Rogue', 16, ['Cutthroat Grapple']), weaponNamed('Longsword') as never, { ranged: false, weaponDice: 1 });
        expect(bleedButtons(mods)).toEqual(everyHit('1d6'));
        expect(mods.some(m => !m.persistentRoll && /Escape/.test(m.degreeNote ?? ''))).toBe(true);
    });

    it('Bloody Debilitation: 3d6 persistente a parte, mai raddoppiato', () => {
        const c = make('Rogue', 12, ['Bloody Debilitation'], [], { rogueDebilitations: ['bloody'] });
        const mods = getDebilitatingStrikeModifiers(c);
        expect(bleedButtons(mods)).toEqual(['base 3d6']);
        expect(persistentStrikeButtons(mods)).toMatchObject([{
            source: 'Bloody Debilitation', sourceIt: 'Debilitazione Sanguinaria', damageType: 'bleed', formula: '3d6',
        }]);
    });
});

describe('Instrument of Zeal e Colpo Magico Frantumante', () => {
    it('la spunta di Zelo dice Rallentato 1 anche in inglese', () => {
        const [zeal] = getChampionCriticalDiceModifiers(make('Champion', 20, ['Instrument of Zeal']), '1d8');
        expect([zeal.source, zeal.sourceIt]).toEqual(['Instrument of Zeal (+ Slowed 1)', 'Strumento di Zelo (+ Rallentato 1)']);
    });

    it('Shattering Spellstrike: 2d6 di danno del colpo, raddoppiati con un colpo critico', () => {
        const c = make('Magus', 10, ['Shattering Spellstrike'], [], { classSpecializationId: 'study_inexorable-iron' });
        const mods = getShatteringSpellstrikeModifiers({ ...c, activeToggles: ['self:effect:arcane-cascade'] });
        expect(mods.map(m => [m.dice, m.undoubled])).toEqual([['2d6', undefined]]);
    });
});

describe('una spunta non raddoppiata rispetta «solo critico» / «solo non critico»', () => {
    const mod = (over: Partial<OptionalRollModifier>): OptionalRollModifier => ({ id: 'u', name: 'T', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'T', ...over });

    it('undoubled + critical: true non entra in un tiro normale e resta armata', () => {
        setArmedModifier(mod({ dice: '1d6', undoubled: true, critical: true }), true);
        expect(applyArmedToFormula('damage', '2d8').formula).toBe('2d8');
        expect(applyArmedToFormula('damage', '2d8', [], undefined, true).criticalExtra).toBe('+1d6');
    });

    it('undoubled senza critical entra in un tiro normale', () => {
        setArmedModifier(mod({ dice: '1d6', undoubled: true }), true);
        expect(applyArmedToFormula('damage', '2d8').formula).toBe('2d8+1d6');
    });
});
