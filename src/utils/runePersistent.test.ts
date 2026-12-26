/**
 * QA n264 (media): con la runa Infuocata il critico non tirava né ricordava il danno persistente. GM Core, «Flaming»: «1d6 fire damage on a successful Strike, plus 1d10 persistent
 * fire damage on a critical hit» (Superiore: 2d10); «Decaying»: «on a critical hit, the target takes 2d4 persistent void damage» (Superiore: 4d4). Il persistente è un tiro a parte,
 * «solo su colpo critico» (non si raddoppia: è già l'effetto del critico), e segue la spunta della runa come il suo danno.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem, type WeaponRunes } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { activeElementalDice } from './conditionalDamage';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { runePersistentModifiers } from './runePersistent';
import { calculateConstructStats } from './inventorConstruct';
import { getClassFeatureByName } from '../data/classFeatures';
import { itemKey } from './equipmentInstance';
import { getStrikeLine } from './strikeData';
import { getElementalRuneDisplays } from './damageBreakdown';
import { getStrikeRows } from './printStrikes';
import { getPrintCompanions } from './printCompanions';
import { it as itDict } from '../i18n/it';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const entry = (name: string, instanceId: string, propertyRunes: string[]): EquippedItem => ({
    id: weapon(name).id, instanceId, name, quantity: 1, wielded: { hands: 1 }, runes: { potencyRune: 1, propertyRunes },
} as unknown as EquippedItem);
const build = (equipment: EquippedItem[], active: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 12, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    equipment, activeConditionalDamage: active,
} as unknown as Character);
const strikeItem = (c: Character, instanceId: string) => getEquippedStrikeItems(c, getWeapons()).find(i => itemKey(i as never) === instanceId)!;
/** I pulsanti della carta del Colpo, come li costruisce WeaponsPanel */
const cardButtons = (c: Character, instanceId: string) => {
    const item = strikeItem(c, instanceId);
    const runes = (item as { runes?: WeaponRunes }).runes;
    return persistentStrikeButtons(getWeaponOptionalModifiers(c, item.weaponData as never, runes, undefined, instanceId, { excludeMap: true, hands: 1 }));
};
/** I pulsanti della finestra dei dadi (la vista del Colpo) */
const windowButtons = (c: Character, instanceId: string) => {
    const item = strikeItem(c, instanceId);
    return persistentStrikeButtons(buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded,
        r => activeElementalDice(r, c.activeConditionalDamage, instanceId)).view.optionalModifiers ?? []);
};

describe('runa: danno persistente sul colpo critico', () => {
    it.each([
        ['flaming', '1d10', 'fire'],
        ['flamingGreater', '2d10', 'fire'],
        ['flamingBurst', '1d10', 'fire'],
        ['decaying', '2d4', 'void'],
        ['decayingGreater', '4d4', 'void'],
    ])('%s accesa: un tiro «solo su colpo critico» di %s %s, sulla carta e nella finestra dei dadi', (rune, dice, type) => {
        const c = build([entry('Longsword', 'spada', [rune])], [`spada|${rune}`]);
        for (const buttons of [cardButtons(c, 'spada'), windowButtons(c, 'spada')]) {
            expect(buttons.map(b => ({ kind: b.kind, formula: b.formula, type: b.damageType, multiply: b.multiply }))).toEqual([{ kind: 'criticalOnly', formula: dice, type, multiply: undefined }]);
        }
    });

    it('il nome del tiro è quello della runa, anche in italiano', () => {
        const c = build([entry('Longsword', 'spada', ['flaming'])], ['spada|flaming']);
        expect(cardButtons(c, 'spada')[0]).toMatchObject({ source: 'Flaming', sourceIt: 'Infuocata' });
    });

    it('runa spenta, o accesa su un\'altra arma: nessun tiro', () => {
        const equipment = [entry('Longsword', 'spada', ['flaming']), entry('Dagger', 'pugnale', ['flaming'])];
        expect(cardButtons(build(equipment, []), 'spada')).toEqual([]);
        expect(cardButtons(build(equipment, ['pugnale|flaming']), 'spada')).toEqual([]);
        expect(cardButtons(build(equipment, ['pugnale|flaming']), 'pugnale')).toHaveLength(1);
    });

    it('le rune senza persistente sul critico (gelida, scossa, tonante) non ne danno', () => {
        const c = build([entry('Longsword', 'spada', ['frost', 'shock', 'thundering'])], ['spada|frost', 'spada|shock', 'spada|thundering']);
        expect(cardButtons(c, 'spada')).toEqual([]);
        expect(runePersistentModifiers(['frost', 'shock', 'thundering', 'nonEsiste'], ['frost', 'shock', 'thundering', 'nonEsiste'])).toEqual([]);
    });

    it('runa incorporata in un oggetto specifico (Lama Rovente): 1d10 senza incidere nulla', () => {
        const blade = getWeapons().find(w => w.name === 'Searing Blade')!;
        const c = build([{ id: blade.id, instanceId: 'lama', name: blade.name, quantity: 1, wielded: { hands: 1 } } as unknown as EquippedItem], ['lama|flaming']);
        expect(cardButtons(c, 'lama').map(b => b.formula)).toEqual(['1d10']);
    });

    it('i bendaggi con la runa danno il tiro ai Colpi senz\'armi', () => {
        const wraps = getGear().find(g => g.name === 'Handwraps of Mighty Blows')!;
        const c = build([{ id: wraps.id, instanceId: 'bende', name: wraps.name, quantity: 1, invested: true, worn: true, runes: { potencyRune: 1, propertyRunes: ['flaming'] } } as unknown as EquippedItem], ['fist|flaming']);
        const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === 'Fist')!;
        const key = itemKey(fist as never);
        const on = { ...c, activeConditionalDamage: [`${key}|flaming`] };
        expect(persistentStrikeButtons(getWeaponOptionalModifiers(on, fist.weaponData as never, (fist as { runes?: WeaponRunes }).runes, undefined, key, { excludeMap: true, hands: 1 })).map(b => b.formula)).toEqual(['1d10']);
    });
});

// Le rune il cui danno è TUTTO persistente e a ogni colpo (description di Foundry: Wounding, Ashen, Vitalizing, Demolishing): niente dadi nel danno del Colpo, niente
// spunta, un tiro a parte. Il persistente si raddoppia sul critico (Player Core, «Persistent Damage»), tranne Demolishing: «1d12 … instead».
const ON_HIT = [
    ['wounding', '1d6', 'bleed'],
    ['ashen', '1d4', 'fire'],
    ['ashenGreater', '1d8', 'fire'],
    ['vitalizing', '1d6', 'vitality'],
    ['vitalizingGreater', '2d6', 'vitality'],
] as const;
const ON_HIT_RUNES = [...ON_HIT.map(([rune]) => rune), 'demolishing'];
const t = (key: string): string => (itDict as Record<string, string>)[key] ?? key;
const strikeLine = (c: Character, instanceId: string) => getStrikeLine(c, strikeItem(c, instanceId), { language: 'it', t });
/** La formula del danno che la finestra dei dadi tira */
const windowDamage = (c: Character, instanceId: string) => {
    const item = strikeItem(c, instanceId);
    return buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, r => activeElementalDice(r, c.activeConditionalDamage, instanceId)).view.damage;
};
const shown = (buttons: ReturnType<typeof persistentStrikeButtons>) => buttons.map(b => ({ kind: b.kind, formula: b.formula, type: b.damageType, factor: b.multiply?.factor }));

describe('runa: danno persistente a ogni colpo, fuori dal danno del Colpo', () => {
    it.each(ON_HIT_RUNES)('%s: il danno sulla carta e quello tirato sono quelli dell\'arma senza la runa, anche con la vecchia spunta salvata', rune => {
        const plain = build([entry('Longsword', 'spada', [])], []);
        const c = build([entry('Longsword', 'spada', [rune])], [`spada|${rune}`]);
        expect(strikeLine(c, 'spada').damageText).toBe(strikeLine(plain, 'spada').damageText);
        expect(windowDamage(c, 'spada')).toBe(windowDamage(plain, 'spada'));
        expect(getElementalRuneDisplays(strikeLine(c, 'spada').damageBreakdown, [rune])).toEqual([]);
    });

    it.each(ON_HIT)('%s: tiro a parte di %s %s, con ×2 e ×3, sulla carta e nella finestra, senza spunta', (rune, dice, type) => {
        const c = build([entry('Longsword', 'spada', [rune])], []);
        for (const buttons of [cardButtons(c, 'spada'), windowButtons(c, 'spada')]) {
            expect(shown(buttons)).toEqual([
                { kind: 'base', formula: dice, type, factor: undefined }, { kind: 'critical', formula: dice, type, factor: 2 }, { kind: 'triple', formula: dice, type, factor: 3 },
            ]);
        }
    });

    it('demolishing: 1d6 da forza, e sul critico 1d12 al posto suo (non raddoppiato), contro un costrutto', () => {
        const c = build([entry('Longsword', 'spada', ['demolishing'])], []);
        for (const buttons of [cardButtons(c, 'spada'), windowButtons(c, 'spada')]) {
            expect(shown(buttons)).toEqual([{ kind: 'base', formula: '1d6', type: 'force', factor: undefined }, { kind: 'criticalOnly', formula: '1d12', type: 'force', factor: undefined }]);
            expect(buttons.map(b => b.requirement?.it)).toEqual(['il bersaglio è un costrutto', 'il bersaglio è un costrutto']);
        }
    });

    it.each(['vitalizing', 'vitalizingGreater'])('%s: solo contro un non morto', rune => {
        const c = build([entry('Longsword', 'spada', [rune])], []);
        expect(cardButtons(c, 'spada')[0].requirement).toEqual({ en: 'the target is undead', it: 'il bersaglio è un non morto' });
    });

    it('sulla scheda stampata il nome del Colpo resta quello della carta: il persistente non sta tra le note che gli si accodano (leghe)', () => {
        const c = build([entry('Longsword', 'spada', ['flaming'])], ['spada|flaming']);
        const row = getStrikeRows(c, { language: 'it' }).find(r => r.key === 'spada')!;
        expect([row.name, ...(row.notes.length ? [`(${row.notes.join(', ')})`] : [])].join(' ')).toBe(strikeLine(c, 'spada').displayName);
        expect(row.persistentNotes).toEqual(['Danno persistente (solo su colpo critico): 1d10 fuoco - Infuocata']);
    });

    it('la scheda stampata lo scrive a parte, sotto il Colpo', () => {
        const rows = (rune: string) => getStrikeRows(build([entry('Longsword', 'spada', [rune])], []), { language: 'it' }).find(r => r.key === 'spada')!.persistentNotes;
        expect(rows('wounding')).toEqual(['Danno persistente: 1d6 sanguinamento - Ferimento']);
        expect(rows('demolishing')).toEqual([
            'Danno persistente: 1d6 forza - Demolitrice (solo se: il bersaglio è un costrutto)',
            'Danno persistente (solo su colpo critico): 1d12 forza - Demolitrice (solo se: il bersaglio è un costrutto)',
        ]);
        expect(rows('flaming')).toEqual([]);
    });
});

describe('runa: danno persistente a ogni colpo del costrutto (Chiave di Volta Runica)', () => {
    const construct = (rune: string | undefined): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 16,
        classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, inventorModifications: [{ name: 'Runic Keystone', level: 15 }],
        inventorConstruct: rune ? { runicRune: `weapon:${rune}`, runicDamage: true } : {},
    } as unknown as Character);

    it.each(ON_HIT_RUNES)('%s: i Colpi non sommano i suoi dadi, non ha spunta e i tiri ci sono', rune => {
        const stats = calculateConstructStats(construct(rune))!;
        expect(stats.attacks.map(a => a.damage)).toEqual(calculateConstructStats(construct(undefined))!.attacks.map(a => a.damage));
        expect(stats.runic).toEqual({ rune: `weapon:${rune}`, active: false });
        expect(persistentStrikeButtons(stats.runeStrikeModifiers ?? []).length).toBeGreaterThan(0);
    });

    it('la scheda stampata lo scrive nelle note di ogni Colpo del costrutto', () => {
        const card = getPrintCompanions(construct('ashen'), 'it').find(p => p.kind === 'construct')!;
        expect(card.strikes.length).toBeGreaterThan(0);
        for (const strike of card.strikes) expect(strike.notes).toContain('Danno persistente: 1d4 fuoco - Cenerina');
    });
});

/** L'effetto di libreria «Condurre l'Energia» sull'arma `weaponId`, col tipo di danno scelto */
const conducting = (c: Character, damageType: string, weaponId: string): Character => {
    const def = getEffectLibrary().find(e => e.name === 'Conduct Energy')!;
    const choices: Record<string, string> = { ...defaultEffectChoices(def), damageType };
    for (const choice of def.choices) if (choice.weapon) choices[choice.flag] = weaponId;
    return recalculateCharacter({ ...c, activeEffects: [createActiveEffect(def, 'fx', { choices })] });
};

// Tenuta di un comportamento che c'era già: le regole di Foundry dell'effetto danno il tiro «solo su colpo critico»
describe('Conduzione: il persistente sul critico esce dall\'effetto «Condurre l\'Energia»', () => {
    const swords = [entry('Longsword', 'spada', ['conducting']), entry('Dagger', 'pugnale', ['conducting'])];

    it.each(['fire', 'sonic'])('%s: 1d8 «solo su colpo critico» sull\'arma scelta, niente sull\'altra, e 1d8 immediato nel danno', type => {
        const c = conducting(build(swords, []), type, 'spada');
        for (const buttons of [cardButtons(c, 'spada'), windowButtons(c, 'spada')]) {
            expect(shown(buttons)).toEqual([{ kind: 'criticalOnly', formula: '1d8', type, factor: undefined }]);
            expect(buttons[0].sourceIt).toBe('Condurre l\'Energia');
        }
        expect(cardButtons(c, 'pugnale')).toEqual([]);
        expect(strikeLine(c, 'spada').damageText).toContain('1d8');
    });

    it('a effetto spento nessun tiro', () => {
        expect(cardButtons(build(swords, []), 'spada')).toEqual([]);
    });
});

// Treasure Vault, Merciful: «Any persistent damage the weapon would deal is negated»
describe('Misericordiosa: l\'arma non infligge danno persistente', () => {
    const sword = (...runes: string[]) => build([entry('Longsword', 'spada', runes)], runes.map(r => `spada|${r}`));
    const noButtons = (c: Character, key = 'spada') => { expect(cardButtons(c, key)).toEqual([]); expect(windowButtons(c, key)).toEqual([]); };
    const notes = (c: Character, key = 'spada') => getStrikeRows(c, { language: 'it' }).find(r => r.key === key)!.persistentNotes;

    it('con la Ferente: nessun tiro, né sulla scheda stampata', () => {
        const c = sword('wounding', 'merciful');
        noButtons(c);
        expect(notes(c)).toEqual([]);
    });

    it('con l\'Infuocata accesa: nessun tiro sul critico, il danno immediato resta', () => {
        const c = sword('flaming', 'merciful');
        noButtons(c);
        expect(notes(c)).toEqual([]);
        expect(strikeLine(c, 'spada').damageText).toBe(strikeLine(sword('flaming'), 'spada').damageText);
    });

    it('con un talento (Envenomed Edge): nessun tiro', () => {
        const feat = getFeats().find(f => f.name === 'Envenomed Edge')!;
        const withFeat = (c: Character) => recalculateCharacter({ ...c, feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'class', slotType: 'class' } as unknown as Character['feats'][number]] });
        expect(cardButtons(withFeat(sword()), 'spada').map(b => b.damageType)).toEqual(['poison']);
        noButtons(withFeat(sword('merciful')));
    });

    it('con la munizione elementale: spariscono i 2d4 persistenti, lo schizzo resta', () => {
        const ammo = getGear().find(g => g.name === 'Elemental Ammunition (Moderate, Fire)')!;
        const c = recalculateCharacter({
            ...build([entry('Longbow', 'arco', ['merciful']), { id: ammo.id, instanceId: 'frecce', name: ammo.name, bulk: 0, quantity: 5 } as EquippedItem], []),
            loadedAmmo: { arco: 'frecce' },
        });
        expect(cardButtons(c, 'arco').map(b => [!!b.splash, b.formula, b.damageType])).toEqual([[true, '2', 'fire']]);
        const item = strikeItem(c, 'arco');
        const mods = getWeaponOptionalModifiers(c, item.weaponData as never, (item as { runes?: WeaponRunes }).runes, undefined, 'arco', { excludeMap: true, hands: 1 });
        expect(mods.filter(m => !m.persistentRoll?.splash && /persistent/i.test(m.degreeNote ?? ''))).toEqual([]);
    });

    it('con Condurre l\'Energia: resta l\'1d8 immediato, non il tiro del critico', () => {
        const c = conducting(build([entry('Longsword', 'spada', ['conducting', 'merciful'])], []), 'fire', 'spada');
        noButtons(c);
        expect(strikeLine(c, 'spada').damageText).toContain('1d8');
    });
});

describe('runa: danno persistente sul critico del costrutto (Chiave di Volta Runica)', () => {
    const construct = (state: Record<string, unknown>): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 15,
        classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, inventorModifications: [{ name: 'Runic Keystone', level: 15 }], inventorConstruct: state,
    } as unknown as Character);

    it('runa d\'arma accesa: gli stessi tiri dell\'arma del personaggio', () => {
        const stats = calculateConstructStats(construct({ runicRune: 'weapon:flaming', runicDamage: true }))!;
        expect(persistentStrikeButtons(stats.runeStrikeModifiers ?? []).map(b => ({ kind: b.kind, formula: b.formula, type: b.damageType }))).toEqual([{ kind: 'criticalOnly', formula: '1d10', type: 'fire' }]);
    });

    it('runa spenta, runa d\'armatura o nessuna Chiave di Volta: nessun tiro', () => {
        expect(calculateConstructStats(construct({ runicRune: 'weapon:flaming' }))!.runeStrikeModifiers).toBeUndefined();
        expect(calculateConstructStats(construct({ runicRune: 'armor:fireResistant', runicDamage: true }))!.runeStrikeModifiers).toBeUndefined();
        const without = recalculateCharacter({ ...construct({ runicRune: 'weapon:flaming', runicDamage: true }), inventorModifications: [] });
        expect(calculateConstructStats(without)!.runeStrikeModifiers).toBeUndefined();
    });
});
