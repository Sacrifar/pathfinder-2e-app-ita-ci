import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import type { Character, EquippedItem } from '../types';
import { getArmor, getFeats, getWeapons } from '../data/pf2e-loader';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons, withoutPersistentRolls } from './persistentStrikeRolls';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getArmorSpecializationResistances } from './armorSpecialization';
import {
    applyBlessedArmamentRune, getBlessedArmamentRuneOptions, getBlessedShieldReinforcingValue, getBlessedShieldStats,
    hasBlessedArmamentCritSpec, getBlessedArmamentSwapCost, getBlessingSlots, getSelectedBlessings, toggleBlessingSelection,
} from './championBlessingSystem';
import { applyChampionDivineSkill, getChampionActorTraits, getChampionCriticalDiceModifiers, getSacrificeArmorInfo } from './championFeatEffects';
import { getActiveRules } from './activeRules';
import { HANDWRAPS_ID } from './fistStrike';
import { getDeities } from '../data/deities';

const feat = (slug: string, level: number) => ({ featId: slug, level, slotType: 'class', source: 'class' }) as unknown as Character['feats'][number];
const champ = (level: number, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: getClassIdByName('Champion'), level, feats: [], ...extra } as unknown as Character);
const withBlessings = (level: number, blessings: string[], feats: ReturnType<typeof feat>[] = [], extra: Partial<Character> = {}) =>
    champ(level, { championData: { blessingSelections: blessings, ...(extra.championData ?? {}) }, feats, ...extra } as Partial<Character>);

describe('Champion: Armor Expertise (livello 7)', () => {
    const wear = (name: string, level: number) => {
        const armor = getArmor().find(a => a.name === name)!;
        return recalculateCharacter(champ(level, {
            equipment: [{ id: armor.id, name: armor.name, quantity: 1 }], equippedArmor: armor.id,
        } as Partial<Character>));
    };
    it('armatura pesante (plate): resistenza slashing dal 7, non prima', () => {
        expect(getArmorSpecializationResistances(wear('Full Plate', 7))).toEqual([{ type: 'slashing', value: 2 }]);
        expect(getArmorSpecializationResistances(wear('Full Plate', 6))).toEqual([]);
    });
    it('armatura media (chain): critical hits; leggera: nulla', () => {
        expect(getArmorSpecializationResistances(wear('Chain Mail', 7))).toEqual([{ type: 'critical-hits', value: 4 }]);
        expect(getArmorSpecializationResistances(wear('Leather Armor', 7))).toEqual([]);
    });
});

describe('Champion: Blessed Shield', () => {
    it('runa Reinforcing per livello', () => {
        expect([3, 7, 10, 13, 16, 19].map(getBlessedShieldReinforcingValue)).toEqual([1, 2, 3, 4, 5, 6]);
    });
    it('senza la benedizione nessun effetto', () => {
        expect(getBlessedShieldStats(champ(7), { hardness: 3, maxHp: 24 })).toBeNull();
    });
    it('scudo senza runa: ottiene la runa del livello; con la runa giusta Durezza +1', () => {
        const c = withBlessings(7, ['blessed-shield']);
        const plain = getBlessedShieldStats(c, { hardness: 3, maxHp: 24 }, 0)!;
        expect(plain.rune).toBe(2);
        expect(plain.bonusHardness).toBe(0);
        const equal = getBlessedShieldStats(c, { hardness: 3, maxHp: 24 }, 2)!;
        expect(equal.bonusHardness).toBe(1);
        expect(equal.hardness).toBe(plain.hardness + 1);
        const higher = getBlessedShieldStats(c, { hardness: 3, maxHp: 24 }, 3)!;
        expect(higher.rune).toBe(3);
        expect(higher.bonusHardness).toBe(0);
    });
});

describe('Champion: Blessed Armament', () => {
    const base = ['fearsome', 'ghostTouch', 'returning', 'shifting', 'vitalizing'];
    it('lista rune per livello e santificazione', () => {
        const c1 = withBlessings(3, ['blessed-armament']);
        expect(getBlessedArmamentRuneOptions(c1)).toEqual(base);
        const radiant = withBlessings(10, ['blessed-armament'], [feat('radiant-armament', 10)]);
        expect(getBlessedArmamentRuneOptions(radiant)).toEqual(expect.arrayContaining([...base, 'astral', 'brilliant']));
        expect(getBlessedArmamentRuneOptions(radiant)).not.toContain('keen');
        const paragon = withBlessings(20, ['blessed-armament'], [feat('radiant-armament', 10), feat('armament-paragon', 20)]);
        expect(getBlessedArmamentRuneOptions(paragon)).toEqual(expect.arrayContaining(['animated', 'fearsomeGreater', 'grievous', 'keen', 'vitalizingGreater', 'astralGreater', 'brilliantGreater']));
        expect(getBlessedArmamentSwapCost(c1)).toBe('daily');
        expect(getBlessedArmamentSwapCost(radiant)).toBe('ten-minutes');
        expect(getBlessedArmamentSwapCost(paragon)).toBe('one-action');
    });
    // «Select one weapon or handwraps of mighty blows»: UNA voce dello zaino (instanceId); due Spade Lunghe sono due voci
    const sword = (instanceId: string): EquippedItem => ({ id: 'longsword', instanceId, name: 'Longsword', bulk: 1, quantity: 1 });
    const strike = (instanceId: string) => ({ id: 'longsword', instanceId });
    const armed = (itemId: string, rune: string, equipment = [sword('sword-id'), sword('other')], level = 3, blessed = true) => (blessed
        ? withBlessings(level, ['blessed-armament'], [], { equipment, championData: { blessingSelections: ['blessed-armament'], blessedArmament: { itemId, rune } } } as Partial<Character>)
        : champ(level, { equipment, championData: { blessedArmament: { itemId, rune } } } as Partial<Character>));

    it('aggiunge la runa e la specializzazione critica solo alla voce scelta, non all\'altra copia', () => {
        const c = armed('sword-id', 'ghostTouch');
        expect(applyBlessedArmamentRune(c, strike('sword-id'), { potencyRune: 1, propertyRunes: ['keen'] })?.propertyRunes).toEqual(['keen', 'ghostTouch']);
        expect(applyBlessedArmamentRune(c, strike('other'), { potencyRune: 1 })).toEqual({ potencyRune: 1 });
        expect(hasBlessedArmamentCritSpec(c, strike('sword-id'))).toBe(true);
        expect(hasBlessedArmamentCritSpec(c, strike('other'))).toBe(false);
    });
    it('voce tolta dallo zaino: la scelta resta e l\'altra copia non prende niente', () => {
        const c = armed('sword-id', 'ghostTouch', [sword('other')]);
        expect(c.championData?.blessedArmament?.itemId).toBe('sword-id');
        expect(hasBlessedArmamentCritSpec(c, strike('other'))).toBe(false);
    });
    it('runa non piu\' valida (livello sceso) o benedizione assente: ignorata', () => {
        const c = armed('sword-id', 'keen');
        expect(applyBlessedArmamentRune(c, strike('sword-id'), undefined)).toBeUndefined();
        const none = armed('sword-id', 'ghostTouch', [sword('sword-id')], 3, false);
        expect(hasBlessedArmamentCritSpec(none, strike('sword-id'))).toBe(false);
    });
    it('handwraps: la voce scelta sono le bende, vale per i pugni e non per le armi', () => {
        const wraps = { id: HANDWRAPS_ID, instanceId: 'wraps', name: 'Handwraps of Mighty Blows', bulk: 0.1, quantity: 1 };
        const c = armed('wraps', 'returning', [sword('sword-id'), wraps]);
        expect(applyBlessedArmamentRune(c, { id: 'fist' }, undefined)?.propertyRunes).toEqual(['returning']);
        expect(hasBlessedArmamentCritSpec(c, strike('sword-id'))).toBe(false);
    });
    it('scheda salvata con l\'identificativo di catalogo: migra alla voce, le bende ai pugni', () => {
        const old = armed('longsword', 'ghostTouch', [sword('a'), { ...sword('b'), wielded: { hands: 1 as const } }]);
        const once = migrateCharacter(JSON.parse(JSON.stringify(old)));
        expect(once.championData?.blessedArmament).toEqual({ itemId: 'b', rune: 'ghostTouch' });
        expect(migrateCharacter(JSON.parse(JSON.stringify(once))).championData?.blessedArmament?.itemId).toBe('b');
        const wraps = { id: HANDWRAPS_ID, instanceId: 'wraps', name: 'Handwraps of Mighty Blows', bulk: 0.1, quantity: 1 };
        const oldWraps = migrateCharacter(JSON.parse(JSON.stringify(armed(HANDWRAPS_ID, 'returning', [wraps]))));
        expect(oldWraps.championData?.blessedArmament?.itemId).toBe('wraps');
        expect(applyBlessedArmamentRune(oldWraps, { id: 'fist' }, undefined)?.propertyRunes).toEqual(['returning']);
    });
});

describe('Champion: Deity, forme e Sacred Defender', () => {
    it('Deity: skill divina trained, mai abbassata', () => {
        const deity = getDeities().find(d => d.skills.length > 0)!;
        const skill = deity.skills[0].name;
        const c = champ(1, { deityId: deity.id, skills: [{ name: skill, ability: 'wis', proficiency: 'untrained' }, { name: 'Athletics', ability: 'str', proficiency: 'expert' }] } as Partial<Character>);
        const out = applyChampionDivineSkill(c)!;
        expect(out.find(s => s.name === skill)!.proficiency).toBe('trained');
        expect(out.find(s => s.name === 'Athletics')!.proficiency).toBe('expert');
    });
    it('ActorTraits: celestial/fiend con tipo di servitore dal 18', () => {
        const cel = champ(18, { feats: [feat('celestial-form', 18)], championData: { servitorTrait: 'angel' } } as Partial<Character>);
        expect(getChampionActorTraits(cel)).toEqual(['celestial', 'angel']);
        const fiend = champ(18, { feats: [feat('fiendish-form', 18)], championData: { servitorTrait: 'angel' } } as Partial<Character>);
        expect(getChampionActorTraits(fiend)).toEqual(['fiend']);
        expect(getChampionActorTraits(champ(17, { feats: [feat('celestial-form', 18)] }))).toEqual([]);
    });
    it('Sacred Defender: resistenza 5 b/p/s sempre, 10 con il toggle', () => {
        const f = getFeats().find(x => x.id === 'sacred-defender')!;
        expect(f).toBeTruthy();
        const rules = getActiveRules(champ(20, { feats: [feat('sacred-defender', 20)] }), ['Resistance']).map(r => r.rule as Record<string, unknown>);
        expect(rules).toHaveLength(2);
        expect(rules.every(r => Array.isArray(r.type) && (r.type as string[]).join() === 'bludgeoning,piercing,slashing')).toBe(true);
        expect(rules.map(r => r.value).sort()).toEqual([10, 5]);
        const c = recalculateCharacter(champ(20, { feats: [feat('sacred-defender', 20)] }));
        for (const t of ['bludgeoning', 'piercing', 'slashing']) {
            expect(c.resistances.find(r => r.type === t && !r.conditional)?.value).toBe(5);
        }
    });
});

describe('Champion: Instrument of Zeal / Slaughter (dadi solo sul critico)', () => {
    const both = () => champ(20, { feats: [feat('instrument-of-zeal', 20), feat('instrument-of-slaughter', 20)] });
    it('Zeal: un dado dell\'arma in più, spunta solo critica', () => {
        const zeal = getChampionCriticalDiceModifiers(both(), '1d8')[0];
        expect([zeal.dice, zeal.critical, !!zeal.undoubled]).toEqual(['1d8', true, false]);
    });
    // Player Core 2: «the target also takes persistent bleed damage equal to two of the weapon's damage dice», solo col critico: un tiro a sé,
    // non dadi del danno dell'arma, e non raddoppiato
    it('Slaughter: sanguinamento persistente a pulsante, due dadi dell\'arma, mai nel tiro del danno', () => {
        const slaughter = getChampionCriticalDiceModifiers(both(), '1d8').filter(m => m.id === 'champion:instrument-of-slaughter');
        expect(slaughter).toHaveLength(1);
        expect(slaughter[0].dice).toBeUndefined();
        expect(withoutPersistentRolls(slaughter)).toEqual([]);
        const [button, ...others] = persistentStrikeButtons(slaughter);
        expect(others).toEqual([]);
        expect(button).toMatchObject({ kind: 'criticalOnly', formula: '2d8', damageType: 'bleed', source: "Instrument of Slaughter (champion's reaction)", sourceIt: 'Strumento di Strage (reazione del campione)' });
        expect(button.conditions).toEqual(["Strike with the champion's reaction extra damage"]);
    });
    it('sul Colpo c\'è una sola voce di Slaughter, il pulsante (nessuna spunta doppione dal lettore generico)', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const mods = getWeaponOptionalModifiers(recalculateCharacter(both()), sword, undefined, undefined, 'w-1')
            .filter(m => /instrument of slaughter/i.test(`${m.name} ${m.source}`));
        expect(mods.map(m => !!m.persistentRoll)).toEqual([true]);
        expect(mods[0].persistentRoll).toMatchObject({ base: '2d8', damageType: 'bleed' });
    });
    it('senza i talenti o sotto livello: nessun modificatore', () => {
        expect(getChampionCriticalDiceModifiers(champ(20), '1d8')).toEqual([]);
        expect(getChampionCriticalDiceModifiers(champ(10, { feats: [feat('instrument-of-zeal', 20)] }), '1d8')).toEqual([]);
    });
});

describe('Champion: Sacrifice Armor', () => {
    const wear = (name: string, runes?: object, level = 8, feats = [feat('sacrifice-armor', 8)]) => {
        const armor = getArmor().find(a => a.name === name)!;
        return champ(level, { feats, equipment: [{ id: armor.id, name: armor.name, quantity: 1, runes }], equippedArmor: armor.id } as Partial<Character>);
    };
    it('livello armatura = massimo tra base e rune; riduzione = doppio', () => {
        const base = getSacrificeArmorInfo(wear('Full Plate'))!;
        expect(base.reduction).toBe(base.armorLevel * 2);
        const runed = getSacrificeArmorInfo(wear('Full Plate', { potencyRune: 1, resilientRune: 1 }))!;
        expect(runed.armorLevel).toBe(Math.max(base.armorLevel, 8));
        expect(runed.reduction).toBe(runed.armorLevel * 2);
    });
    it('rune di livello piu\' alto prevalgono; stato rotta', () => {
        const c = wear('Full Plate', { potencyRune: 2 });
        expect(getSacrificeArmorInfo(c)!.armorLevel).toBe(11);
        const broken = { ...c, championData: { sacrificedArmorId: c.equippedArmor } } as Character;
        expect(getSacrificeArmorInfo(broken)!.broken).toBe(true);
    });
    it('senza talento, sotto livello o senza armatura: undefined', () => {
        expect(getSacrificeArmorInfo(wear('Full Plate', undefined, 8, []))).toBeUndefined();
        expect(getSacrificeArmorInfo(wear('Full Plate', undefined, 7))).toBeUndefined();
        expect(getSacrificeArmorInfo(champ(8, { feats: [feat('sacrifice-armor', 8)] }))).toBeUndefined();
    });
});

describe('toggleBlessingSelection: le benedizioni non visibili al livello attuale restano salvate (builder)', () => {
    // Second Blessing preso in uno slot di 10° livello; due benedizioni salvate
    const saved = ['blessed-armament', 'blessed-shield'];
    const at = (level: number) => withBlessings(level, saved, [feat('second-blessing', 10)]);

    it('a livello 8 (talento sopra il livello) vale 1 slot: si vede solo la prima, ma la seconda e\' ancora salvata', () => {
        expect(getBlessingSlots(at(8))).toBe(1);
        expect(getSelectedBlessings(at(8))).toEqual(['blessed-armament']);
    });

    it('premere un interruttore a livello 8 non perde la seconda benedizione salvata', () => {
        const next = toggleBlessingSelection(at(8), 'blessed-swiftness');
        expect(next).toContain('blessed-shield');
        expect(next).toEqual(['blessed-swiftness', 'blessed-shield']);
        // togliere la visibile toglie solo quella
        expect(toggleBlessingSelection(at(8), 'blessed-armament')).toEqual(['blessed-shield']);
    });

    it('il livello che risale ripristina le due benedizioni scelte', () => {
        const after = toggleBlessingSelection(at(8), 'blessed-swiftness');
        const back = withBlessings(10, after, [feat('second-blessing', 10)]);
        expect(getSelectedBlessings(back)).toEqual(['blessed-swiftness', 'blessed-shield']);
    });

    it('a livello 10 (due slot) aggiungere oltre la capienza fa cadere la piu\' vecchia, come prima', () => {
        expect(toggleBlessingSelection(at(10), 'blessed-swiftness')).toEqual(['blessed-shield', 'blessed-swiftness']);
        expect(toggleBlessingSelection(at(10), 'blessed-shield')).toEqual(['blessed-armament']);
    });
});
