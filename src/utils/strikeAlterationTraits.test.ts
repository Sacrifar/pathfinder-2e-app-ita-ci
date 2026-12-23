/**
 * Lotto E1 (ItemAlteration): tratti che le regole Foundry `ItemAlteration` (property `traits`, mode add / remove) danno o tolgono ai Colpi con arma.
 * Forme provate: predicato sull'arma (`item:category:unarmed`, `item:melee`, `item:slug:`), Pugno (`itemId` xxxxxxFISTxxxxxx), arma tenuta a due mani
 * (`item:hands-held:2`), interruttore del talento (RollOption), regola del proprio oggetto (Fighter's Fork), talento che non c'e' o sotto livello,
 * featId come slug e come `_id`, tratto che aspetta una scelta o un tag che la scheda non da'. Le regole di un talento con modulo proprio (Follow-Up
 * Assault, Toppling Dance, Wolf Drag, Jousting Mount, Agile Shield Grip) non sono lette dal lettore comune.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getAncestries, getFeats, getGear, getHeritages, getWeapons } from '../data/pf2e-loader';
import { deadlyCriticalDice } from './diceFormula';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildSheetFacts, getActiveRules } from './activeRules';
import { alterStrike, applyStrikeAlterationTraits } from './grantedStrikeAlterations';
import { collectSituationalEffects } from './situationalEffects';
import { itemAlterationTraitMode, itemAlterationTraitNotRead, ITEM_ALTERATION_DEDICATED_SLUGS } from './strikePropertyRules';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

const featEntry = (name: string, level?: number, asSlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: asSlug ? f.id : f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const findItem = (name: string) => {
    const item = [...getGear(), ...getWeapons()].find(x => x.name === name);
    if (!item) throw new Error(`item ${name} not found`);
    return item;
};
const build = (level: number, feats: CharacterFeat[] = [], items: Array<{ name: string; wielded?: boolean; hands?: 1 | 2 }> = [], extra: Partial<Character> = {}): Character => {
    const equipment = items.map(({ name, wielded, hands }) => {
        const item = findItem(name);
        // `wielded` is the grip (`{ hands }`): the weapon a two-handed one needs is held in two hands (getEffectiveWieldedHands)
        return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: wielded ? { hands: hands ?? (('hands' in item ? item.hands : 1) === 2 ? 2 : 1) } : undefined };
    });
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats, equipment, ...extra,
    } as unknown as Character);
};
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons());
const traitsOf = (c: Character, name: string): string[] => {
    const s = strikes(c).find(i => i.weaponData.name === name);
    if (!s) throw new Error(`strike ${name} not found in ${strikes(c).map(i => i.weaponData.name).join(', ')}`);
    return s.weaponData.traits;
};
const fistTraits = (c: Character): string[] => strikes(c).find(i => i.isFist && !i.isGranted)!.weaponData.traits;

describe('ItemAlteration traits: predicato sull\'arma, nessuna condizione sulla scheda', () => {
    it('Hilt Hammer: le armi in mischia impugnate prendono versatile-b; senza il talento no', () => {
        const withFeat = build(20,[featEntry('Hilt Hammer')], [{ name: 'Longsword', wielded: true }]);
        expect(traitsOf(withFeat, 'Longsword')).toContain('versatile-b');
        const without = build(20,[], [{ name: 'Longsword', wielded: true }]);
        expect(traitsOf(without, 'Longsword')).not.toContain('versatile-b');
    });

    it('Hilt Hammer: non da\' il tratto a un\'arma a distanza', () => {
        const c = build(20,[featEntry('Hilt Hammer')], [{ name: 'Longbow', wielded: true }]);
        expect(traitsOf(c, 'Longbow')).not.toContain('versatile-b');
    });

    it('livello del talento: sotto il livello nessun effetto, salendo torna (invariante del builder)', () => {
        const f = getFeats().find(x => x.name === 'Hilt Hammer')!;
        const fl = Number(f.level) || 1;
        const feat = featEntry('Hilt Hammer');
        const low = build(Math.max(1, fl - 1), [feat], [{ name: 'Longsword', wielded: true }]);
        expect(traitsOf(low, 'Longsword')).not.toContain('versatile-b');
        const high = build(fl, [feat], [{ name: 'Longsword', wielded: true }]);
        expect(traitsOf(high, 'Longsword')).toContain('versatile-b');
    });

    it.each([['slug', true], ['_id', false]])('featId come %s: stesso risultato', (_label, asSlug) => {
        const c = build(20,[featEntry('Hilt Hammer', undefined, asSlug)], [{ name: 'Longsword', wielded: true }]);
        expect(traitsOf(c, 'Longsword')).toContain('versatile-b');
    });

    it('Diamond Fists: il Pugno prende forceful e deadly-d10, un\'arma impugnata no', () => {
        const c = build(20, [featEntry('Diamond Fists')], [{ name: 'Longsword', wielded: true }]);
        expect(fistTraits(c)).toEqual(expect.arrayContaining(['forceful', 'deadly-d10']));
        expect(traitsOf(c, 'Longsword')).not.toContain('deadly-d10');
    });

    it('Effortless Reach: il Pugno ha la portata (reach)', () => {
        const c = build(20, [featEntry('Effortless Reach')]);
        expect(fistTraits(c)).toContain('reach');
    });
});

describe('ItemAlteration traits: il Pugno (itemId xxxxxxFISTxxxxxx)', () => {
    it('Iron Fists: il Pugno prende shove e perde nonlethal; un\'arma impugnata resta com\'e\'', () => {
        const without = build(20,[], [{ name: 'Longsword', wielded: true }]);
        expect(fistTraits(without)).toContain('nonlethal');
        const c = build(20,[featEntry('Iron Fists')], [{ name: 'Longsword', wielded: true }]);
        expect(fistTraits(c)).toContain('shove');
        expect(fistTraits(c)).not.toContain('nonlethal');
        expect(traitsOf(c, 'Longsword')).not.toContain('shove');
    });
});

describe('ItemAlteration traits: arma tenuta a due mani (item:hands-held:2)', () => {
    it('Raise Haft: un\'arma a due mani impugnata con due mani prende parry; con una mano o a una mano no', () => {
        const feat = featEntry('Raise Haft');
        const two = build(20,[feat], [{ name: 'Greatsword', wielded: true }]);
        expect(traitsOf(two, 'Greatsword')).toContain('parry');
        const one = build(20,[feat], [{ name: 'Longsword', wielded: true, hands: 1 }]);
        expect(traitsOf(one, 'Longsword')).not.toContain('parry');
    });
});

describe('ItemAlteration traits: interruttore del talento', () => {
    it('Grasping Reach: reach solo con l\'interruttore acceso, su un\'arma a due mani in mischia', () => {
        const feat = featEntry('Grasping Reach');
        const off = build(1, [feat], [{ name: 'Greatsword', wielded: true }]);
        expect(traitsOf(off, 'Greatsword')).not.toContain('reach');
        const on = build(1, [feat], [{ name: 'Greatsword', wielded: true }], { activeToggles: ['grasping-reach'] });
        expect(traitsOf(on, 'Greatsword')).toContain('reach');
    });
});

describe('ItemAlteration traits: regola del proprio oggetto (Fighter\'s Fork)', () => {
    it('con l\'interruttore acceso la forchetta prende reach e perde thrown-20; spenta e\' com\'e\'; un\'altra arma non cambia', () => {
        const items = [{ name: 'Fighter\'s Fork', wielded: true }, { name: 'Longsword', wielded: true }];
        const off = build(20, [], items);
        expect(traitsOf(off, 'Fighter\'s Fork')).toContain('thrown-20');
        expect(traitsOf(off, 'Fighter\'s Fork')).not.toContain('reach');
        const on = build(20, [], items, { activeToggles: ['fighters-fork:fluid-length'] });
        expect(traitsOf(on, 'Fighter\'s Fork')).toContain('reach');
        expect(traitsOf(on, 'Fighter\'s Fork')).not.toContain('thrown-20');
        expect(traitsOf(on, 'Longsword')).not.toContain('reach');
    });
});

describe('ItemAlteration damage-dice-faces: il dado del Pugno e dei Colpi concessi', () => {
    const fistOf = (c: Character) => strikes(c).find(i => i.isFist && !i.isGranted)!.weaponData;

    it('Hand of the Lich: il Pugno sale a 1d6, perde nonlethal e diventa magico', () => {
        const none = build(20, []);
        expect(fistOf(none).damage).toBe('1d4');
        const c = build(20, [featEntry('Hand of the Lich')]);
        expect(fistOf(c).damage).toBe('1d6');
        expect(fistOf(c).traits).toContain('magical');
        expect(fistOf(c).traits).not.toContain('nonlethal');
    });

    it('Martial Artist Dedication: il Pugno e\' 1d6 (lista scritta a mano di fistStrike.ts)', () => {
        expect(fistOf(build(20, [featEntry('Martial Artist Dedication')])).damage).toBe('1d6');
    });

    it('Crunch: alterStrike sulle fauci 1d6 le porta a 1d8 e grapple; un altro Colpo no', () => {
        const rules = getActiveRules(build(20, [featEntry('Crunch')]), ['ItemAlteration', 'DamageDice', 'AdjustStrike']);
        const jaws = { id: 'granted-x-jaws', name: 'Jaws', group: 'brawling', category: 'unarmed', traits: ['unarmed'], damage: '1d6', damageType: 'piercing', range: null } as never;
        const claw = { id: 'granted-x-claw', name: 'Claw', group: 'brawling', category: 'unarmed', traits: ['unarmed'], damage: '1d4', damageType: 'slashing', range: null } as never;
        const altered = alterStrike(jaws, 'jaws', new Set(), rules, buildSheetFacts(build(20, [featEntry('Crunch')])));
        expect(altered.damage).toBe('1d8');
        expect(altered.traits).toContain('grapple');
        expect(alterStrike(claw, 'claw', new Set(), rules, buildSheetFacts(build(20, [featEntry('Crunch')]))).damage).toBe('1d4');
    });

    it('il rilevatore conta letti il dado del Pugno, Crunch, Deadly Simplicity e Grasping Reach (lettore comune); non Mutant Physique (tag mai dato)', () => {
        const D = RULE_DETECTORS.ItemAlteration;
        const faces = (name: string) => (getFeats().find(f => f.name === name)!.rules as Array<Record<string, unknown>>).find(r => r.property === 'damage-dice-faces')!;
        const occ = (item: string) => ({ category: 'feats', item, id: item, key: 'ItemAlteration', index: 0, rule: faces(item) });
        for (const name of ['Martial Artist Dedication', 'Hand of the Lich', 'Crunch', 'Deadly Simplicity', 'Grasping Reach']) expect(D(occ(name)), name).toBeNull();
        expect(D(occ('Mutant Physique'))).toBe('property:damage-dice-faces');
    });
});

describe('ItemAlteration traits: un Colpo solo di un\'azione non resta acceso (per-azione)', () => {
    it('Overwhelming Blow: il deadly d12 non si aggiunge con l\'interruttore, e il rilevatore non lo conta letto', () => {
        const c = build(20, [featEntry('Overwhelming Blow')], [{ name: 'Longsword', wielded: true }], { activeToggles: ['overwhelming-blow'] });
        expect(traitsOf(c, 'Longsword')).not.toContain('deadly-d12');
        const rule = (getFeats().find(f => f.name === 'Overwhelming Blow')!.rules as Array<Record<string, unknown>>).find(r => r.key === 'ItemAlteration')!;
        expect(RULE_DETECTORS.ItemAlteration({ category: 'feats', item: 'Overwhelming Blow', id: 'x', key: 'ItemAlteration', index: 0, rule })).toBe('property:traits');
    });
});

describe('ItemAlteration traits: la spunta compare nel pannello e i lettori a valle vedono i tratti', () => {
    const lineOf = (c: Character, name: string) => {
        const item = strikes(c).find(i => i.weaponData.name === name)!;
        return getStrikeLine(c, item, { language: 'en', t: k => k });
    };
    const groupsOf = (c: Character) => collectSituationalEffects(c).groups;

    it('Grasping Reach: la spunta e\' nel pannello (nessun activeToggles a mano); accesa da reach e dado un passo sotto; spenta nulla', () => {
        const base = build(20, [featEntry('Grasping Reach')], [{ name: 'Greatsword', wielded: true }]);
        const group = groupsOf(base).find(g => g.toggle === 'grasping-reach');
        expect(group, 'gruppo del pannello').toBeTruthy();
        expect(group!.on).toBe(false);
        const off = strikes(base).find(i => i.weaponData.name === 'Greatsword')!.weaponData;
        const on = build(20, [featEntry('Grasping Reach')], [{ name: 'Greatsword', wielded: true }], { activeToggles: ['grasping-reach'] });
        const onData = strikes(on).find(i => i.weaponData.name === 'Greatsword')!.weaponData;
        expect(groupsOf(on).find(g => g.toggle === 'grasping-reach')!.on).toBe(true);
        expect(onData.traits).toContain('reach');
        expect(off.damage).toBe('1d12');
        expect(onData.damage).toBe('1d10');
        // il badge dei tratti della riga del Colpo mostra reach
        expect(lineOf(on, 'Greatsword').traitBadges.map(b => b.key)).toContain('reach');
    });

    it('MAP: un agile aggiunto da ItemAlteration (Littlehorn Minotaur: le corna) dà -4/-8 invece di -5/-10', () => {
        // Un Colpo SINTETICO passa solo da applyStrikeAlterationTraits (niente alterStrike, niente moduli del Monaco) e poi da getStrikeLine: se il lettore
        // smette di applicare gli `add`, l'agile non arriva e il MAP resta -5/-10
        const heritage = getHeritages().find(h => h.name === 'Littlehorn Minotaur')!;
        const c = build(5, [], [{ name: 'Longsword', wielded: true }], { ancestryId: getAncestries().find(a => a.name === 'Minotaur')!.id, heritageId: heritage.id });
        const base = strikes(c).find(i => i.weaponData.name === 'Longsword')!;
        const horns = { id: 'x', name: 'Horns', group: 'brawling', category: 'unarmed', traits: ['unarmed'], damage: '1d6', damageType: 'piercing', range: null, hands: 0 } as never;
        const altered = applyStrikeAlterationTraits(horns, getActiveRules(c, ['ItemAlteration']), buildSheetFacts(c), {});
        expect((altered as { traits: string[] }).traits).toContain('agile');
        const line = getStrikeLine(c, { ...base, weaponData: { ...base.weaponData, traits: (altered as { traits: string[] }).traits } }, { language: 'en', t: k => k });
        expect(line.isAgile).toBe(true);
        expect(line.mapValues).toMatchObject({ second: -4, third: -8 });
        // senza l'add (il Colpo com'era) il MAP e' quello normale
        const plain = getStrikeLine(c, { ...base, weaponData: { ...base.weaponData, traits: ['unarmed'] } }, { language: 'en', t: k => k });
        expect(plain.mapValues).toMatchObject({ second: -5, third: -10 });
    });

    it('danno critico: il deadly-d4 di Guerrilla Weaponry (letto SOLO dal lettore nuovo) entra nel critico della cerbottana; senza il talento niente', () => {
        const c = build(20, [featEntry('Guerrilla Weaponry')], [{ name: 'Blowgun', wielded: true }]);
        const item = strikes(c).find(i => i.weaponData.name === 'Blowgun')!;
        expect(item.weaponData.traits).toContain('deadly-d4');
        const line = getStrikeLine(c, item, { language: 'en', t: k => k });
        expect(deadlyCriticalDice(line.strikeTraits, '1d4')).toBe('+1d4');
        const none = build(20, [], [{ name: 'Blowgun', wielded: true }]);
        const noneLine = getStrikeLine(none, strikes(none).find(i => i.weaponData.name === 'Blowgun')!, { language: 'en', t: k => k });
        expect(deadlyCriticalDice(noneLine.strikeTraits, '1d4')).toBe('');
    });

    it('versatile aggiunto (Hilt Hammer): la riga del Colpo lo mostra tra i tratti (l\'app non ha una scelta del tipo di danno versatile: nessun altro lettore)', () => {
        const c = build(20, [featEntry('Hilt Hammer')], [{ name: 'Longsword', wielded: true }]);
        const line = lineOf(c, 'Longsword');
        expect(line.strikeTraits).toContain('versatile-b');
        expect(line.traitBadges.map(b => b.key)).toContain('versatile-b');
    });

    it('Fighter\'s Fork: la spunta e\' nel pannello e la riga dice cosa da\' (reach) e cosa toglie (thrown-20)', () => {
        const c = build(20, [], [{ name: 'Fighter\'s Fork', wielded: true }]);
        const group = groupsOf(c).find(g => g.toggle === 'fighters-fork:fluid-length')!;
        expect(group).toBeTruthy();
        const effect = group.effects.find(e => e.alterationProperty === 'strike-trait')!;
        expect(effect.strikeProperties).toEqual([{ kind: 'trait', value: 'reach' }]);
        expect(effect.strikeRemoved).toEqual(['thrown-20']);
        expect(effect.strikeDieStep).toBeUndefined();
    });

    it('Grasping Reach: la riga dice reach e il dado un passo sotto', () => {
        const c = build(20, [featEntry('Grasping Reach')], [{ name: 'Greatsword', wielded: true }]);
        const effect = groupsOf(c).find(g => g.toggle === 'grasping-reach')!.effects.find(e => e.alterationProperty === 'strike-trait')!;
        expect(effect.strikeProperties).toEqual([{ kind: 'trait', value: 'reach' }]);
        expect(effect.strikeDieStep).toBe(-1);
    });

    it('le chiavi del testo della riga esistono in inglese e in italiano', () => {
        for (const key of ['situational.strikeLose', 'situational.strikeDieDown', 'situational.strikeDieUp']) {
            expect(en[key], key).toBeTruthy();
            expect(itDict[key], key).toBeTruthy();
        }
        expect(en['situational.strikeLose']).toContain('{list}');
        expect(itDict['situational.strikeLose']).toContain('{list}');
    });

    it('Diamond Fists + Golden Body: un solo deadly, il dado piu\' grande (Foundry addOrUpgradeTrait)', () => {
        const c = build(20, [featEntry('Diamond Fists'), featEntry('Golden Body')]);
        const fist = fistTraits(c);
        expect(fist.filter(t => t.startsWith('deadly-'))).toEqual(['deadly-d12']);
        const solo = build(20, [featEntry('Golden Body'), featEntry('Deadly Strikes')]);
        expect(fistTraits(solo).filter(t => t.startsWith('deadly-'))).toEqual(['deadly-d12']);
    });

    it('un tratto con dado non scende: un\'arma con deadly-d12 non prende deadly-d10', () => {
        const strike = { id: 'x', name: 'Fist', group: 'brawling', category: 'unarmed', traits: ['deadly-d12'], damage: '1d6', damageType: 'bludgeoning', range: null } as never;
        const c = build(20, [featEntry('Deadly Strikes')]);
        const out = applyStrikeAlterationTraits(strike, getActiveRules(c, ['ItemAlteration']), buildSheetFacts(c));
        expect(out.traits).toEqual(['deadly-d12']);
    });

    it('baseItem: un bastone magico (base staff) prende deadly-d6 di Student of the Staff nella posa; uno senza posa no', () => {
        const staff = { id: 'wanderers', name: 'Wanderer\'s Staff', baseItem: 'staff', group: 'club', category: 'simple', traits: ['two-hand-d8'], damage: '1d4', damageType: 'bludgeoning', range: null, hands: 1 } as never;
        const c = build(20, [featEntry('Student of the Staff')], [], { activeToggles: ['self:effect:arcane-cascade'] });
        const rules = getActiveRules(c, ['ItemAlteration']);
        expect(applyStrikeAlterationTraits(staff, rules, buildSheetFacts(c), {}).traits).toContain('deadly-d6');
        const off = build(20, [featEntry('Student of the Staff')]);
        expect(applyStrikeAlterationTraits(staff, getActiveRules(off, ['ItemAlteration']), buildSheetFacts(off), {}).traits).not.toContain('deadly-d6');
    });

    it('baseItem: Aldori Parry su una spada Aldori con nome proprio', () => {
        const sword = { id: 'named', name: 'Sword of the Duelist', baseItem: 'aldori-dueling-sword', group: 'sword', category: 'martial', traits: ['finesse'], damage: '1d8', damageType: 'slashing', range: null, hands: 1 } as never;
        const c = build(20, [featEntry('Aldori Parry')]);
        expect(applyStrikeAlterationTraits(sword, getActiveRules(c, ['ItemAlteration']), buildSheetFacts(c), {}).traits).toContain('parry');
    });

    it('Jistkan War Crossbow (lotto I1; vecchia attesa «per-action»): il tratto splash lo legge il lettore comune, solo con la spunta «bolt-of-war» accesa, e la spunta e\' a uso singolo (strikeTraitToggles.ts)', () => {
        const rule = ([...getGear(), ...getWeapons()].find(x => x.name === 'Jistkan War Crossbow')!.rules as Array<Record<string, unknown>>).find(r => r.key === 'ItemAlteration')!;
        expect(itemAlterationTraitNotRead(rule, 'jistkan-war-crossbow')).toBeNull();
        // il comportamento finale (tratto con la spunta accesa, spunta spesa dal Colpo) e' provato in i1Colpi.test.ts
    });
    it('Skysunder: il tratto deadly d4 dei dati resta (AoN) e l\'errata aggiunge la spunta dell\'attivazione col dado in piu\' del dono (GM Core)', () => {
        const rules = [...getGear(), ...getWeapons()].find(x => x.name === 'Skysunder')!.rules as Array<Record<string, unknown>>;
        const trait = rules.find(r => r.key === 'ItemAlteration')!;
        expect(trait).toMatchObject({ property: 'traits', value: 'deadly-d4', predicate: ['divine-retribution'] });
        expect(itemAlterationTraitNotRead(trait, 'skysunder')).toBeNull();
        expect(rules.find(r => r.key === 'RollOption')).toMatchObject({ option: 'divine-retribution', toggleable: true });
        expect(rules.find(r => r.key === 'DamageDice')).toMatchObject({ diceNumber: 1, selector: '{item|_id}-damage', predicate: ['divine-retribution'] });
    });
});

describe('ItemAlteration traits: rilevatore di copertura e lettori dedicati', () => {
    const rulesOf = (name: string) => (getFeats().find(f => f.name === name)?.rules ?? []) as Array<Record<string, unknown>>;
    const occ = (item: string, rule: Record<string, unknown>, category = 'feats') => ({ category, item, id: item, key: 'ItemAlteration', index: 0, rule });

    it('un talento con il predicato sull\'arma e\' coperto; un tratto di un incantesimo, di un\'azione o la tradizione di un Soffio no', () => {
        const D = RULE_DETECTORS.ItemAlteration;
        const hilt = rulesOf('Hilt Hammer').find(r => r.key === 'ItemAlteration')!;
        expect(D(occ('Hilt Hammer', hilt))).toBeNull();
        expect(D(occ('Dokkaebi Fire', { key: 'ItemAlteration', itemType: 'spell', property: 'traits', mode: 'add', value: 'mental', predicate: ['item:slug:ignition'] }))).toBe('property:traits');
        expect(D(occ('Kobold Breath', { key: 'ItemAlteration', itemId: '{item|id}', property: 'traits', mode: 'add', value: '{actor|flags.system.draconicBenefactor.tradition}' }))).toBe('property:traits');
    });

    it('un tag che la scheda non da\' al Colpo non conta come letto (Hurl at the Horizon); uno che da\' si (Crown of Bone)', () => {
        const hurl = { key: 'ItemAlteration', itemType: 'weapon', property: 'traits', mode: 'add', value: 'thrown-15', predicate: ['item:tag:thrown-from-hurl-at-the-horizon'] };
        expect(itemAlterationTraitNotRead(hurl)).toBe('tag-not-given');
        const crown = { key: 'ItemAlteration', itemType: 'weapon', property: 'traits', mode: 'add', value: 'concussive', predicate: ['item:tag:sarangay-horns'] };
        expect(itemAlterationTraitNotRead(crown)).toBeNull();
    });

    it('le regole dei talenti con modulo proprio non sono lette dal lettore comune, ma il rilevatore le conta coperte', () => {
        for (const name of ['Follow-Up Assault', 'Toppling Dance']) {
            const rule = rulesOf(name).find(r => r.key === 'ItemAlteration')!;
            expect(ITEM_ALTERATION_DEDICATED_SLUGS.has(name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))).toBe(true);
            expect(RULE_DETECTORS.ItemAlteration(occ(name, rule))).toBeNull();
        }
        const c = build(20,[featEntry('Toppling Dance')], [{ name: 'Longsword', wielded: true }], { activeToggles: ['toppling-dance'] });
        // il tratto trip arriva una volta sola (getStrikeTraits), non due
        const alt = getActiveRules(c, ['ItemAlteration']).filter(ar => itemAlterationTraitMode(ar.rule) !== undefined);
        expect(alt.length).toBeGreaterThan(0);
        expect(traitsOf(c, 'Longsword').filter(t => t === 'trip')).toHaveLength(0);
    });
});
