/**
 * The shield halves of the emblazons (Emblazon Antimagic with the shield raised, Emblazon Energy with the shield held): the shield's circumstance bonus to AC also on the
 * saves, as a tick of the roll (like Sparkling Targe), and a line in the shield box for Shield Block against that damage. Steel Shield: +2.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { ancestries, classes } from '../data';
import { effectNameIt, getEffectLibrary } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import type { EquippedItem } from '../types/character';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';
import { en as enDict } from '../i18n/en';
import { activateEffect } from './effectActivation';
import { createActiveEffect } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { localizeSourceName } from './sourceNameLabel';
import { setSituationToggle } from './situationalToggles';
import { getShieldBlockNotes } from './emblazonShield';
import { formatRollAtom } from './rollAtomLabel';
import { it as itDict } from '../i18n/it';

const steel = () => getShields().find(s => s.name === 'Steel Shield')!;
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;

const sheet = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 12,
    equipment: [
        { id: steel().id, name: steel().name, bulk: 1, instanceId: 's1' },
        { id: steel().id, name: steel().name, bulk: 1, instanceId: 's2' },
        { id: longsword().id, name: longsword().name, bulk: 1, instanceId: 'w1', wielded: { hands: 1 } },
    ] as Character['equipment'],
    equippedShield: steel().id, equippedShieldInstanceId: 's1', shieldState: { currentHp: 20, raised: true },
    ...patch,
} as Character);

const saveTicks = (c: Character) => listOptionalRollModifiers(c).filter(m => m.selectors.includes('all-saves') && /emblazon/i.test(`${m.source} ${m.id}`));

describe('Emblazon Antimagic on the held shield', () => {
    const on = (pick: string, c = sheet()) => recalculateCharacter(activateEffect(c, createActiveEffect(getEffectLibrary().find(e => e.name === 'Emblazon Antimagic')!, 'fx1', { choices: { weapon: pick } })));

    it('raised: +2 circumstance to the saves, ticked against magic', () => {
        const ticks = saveTicks(on('s1'));
        expect(ticks).toHaveLength(1);
        expect(ticks[0]).toMatchObject({ bonus: 2, bonusType: 'circumstance', conditions: ['defend-against-magic'] });
    });

    it('nothing with the shield lowered, on a shield not held, or on a weapon', () => {
        expect(saveTicks(on('s1', sheet({ shieldState: { currentHp: 20, raised: false } })))).toEqual([]);
        expect(saveTicks(on('s2'))).toEqual([]);
        expect(saveTicks(on('w1'))).toEqual([]);
    });

    it('the tick has the Italian name of the feat, and adds no switch or confirmation row to the situational panel', () => {
        expect(localizeSourceName(saveTicks(on('s1'))[0].source, 'it')).toBe('Blasonare l\'Antimagia');
        const rows = (c: Character) => {
            const { groups, unresolved } = collectSituationalEffects(c);
            return [groups.map(g => g.toggle).sort(), unresolved.length];
        };
        expect(rows(on('s1'))).toEqual(rows(sheet()));
    });

    it('says Shield Block against spells, only for the held shield', () => {
        expect(getShieldBlockNotes(on('s1'))).toEqual([{ key: 'defense.blockMagic' }]);
        expect(getShieldBlockNotes(on('s2'))).toEqual([]);
        expect(getShieldBlockNotes(sheet())).toEqual([]);
    });

    it('the active effect names the shield, with no Strike and no raw formula', () => {
        const c = on('s1');
        const lines = describeActiveEffect(c, c.activeEffects![0], t, 'it').join(' · ');
        expect(lines).toContain('Sullo scudo');
        expect(lines).not.toContain('Nel Colpo');
        expect(lines).not.toMatch(/@actor|\{/);
    });

    it('the tick condition is in Italian', () => {
        expect(formatRollAtom('defend-against-magic', { t, language: 'it' })).toBe('Contro un incantesimo o un effetto magico');
    });
});

const energyFeat = { featId: 'emblazon-energy', level: 8, source: 'class', slotType: 'class' } as never;
const energyDef = () => getEffectLibrary().find(e => e.name === 'Emblazon Energy')!;
/** The library effect: the emblazoned item, the energy, the matching domain spell of the cleric and (for an ally) the cleric's level */
const withEnergy = (c: Character, { pick = 's1', damageType = 'fire', domain = false, rank = undefined as number | undefined, id = 'fx-energy' } = {}) =>
    recalculateCharacter(activateEffect(c, createActiveEffect(energyDef(), id, { rank, choices: { weapon: pick, damageType, matchingDomain: domain ? 'yes' : 'no' } })));

/** «A broken object can't be used for its normal function, nor does it grant bonuses» (Player Core). Steel Shield: 20 HP, Broken Threshold 10 */
describe('a broken shield gives nothing', () => {
    const broken = { shieldState: { currentHp: 10, raised: true } };
    const antimagic = (c: Character) => recalculateCharacter(activateEffect(c, createActiveEffect(getEffectLibrary().find(e => e.name === 'Emblazon Antimagic')!, 'fx1', { choices: { weapon: 's1' } })));

    it('Emblazon Antimagic: no tick, no Shield Block line', () => {
        expect(saveTicks(antimagic(sheet({ shieldState: { currentHp: 11, raised: true } })))).toHaveLength(1);
        expect(saveTicks(antimagic(sheet(broken)))).toEqual([]);
        expect(getShieldBlockNotes(antimagic(sheet(broken)))).toEqual([]);
    });

    it('Emblazon Energy: no tick, no Shield Block or resistance line', () => {
        const c = withEnergy(sheet(broken), { domain: true, rank: 12 });
        expect(saveTicks(c)).toEqual([]);
        expect(getShieldBlockNotes(c)).toEqual([]);
    });

    it('Sparkling Targe: no tick', () => {
        const magus = (currentHp: number) => recalculateCharacter(setSituationToggle(sheet({
            classId: classes.find(c => c.name === 'Magus')!.id, classSpecializationId: 'study_sparkling_targe', shieldState: { currentHp, raised: true },
        }), 'self:effect:arcane-cascade', true));
        const targe = (c: Character) => listOptionalRollModifiers(c).filter(m => m.conditions.includes('defend-against-magic'));
        expect(targe(magus(11))).toHaveLength(1);
        expect(targe(magus(10))).toEqual([]);
    });

    it('the shield\'s own rules stop too, its penalties stay', () => {
        const holding = (name: string, currentHp: number, extra: Partial<Character> = {}) => {
            const shield = getShields().find(s => s.name === name)!;
            return recalculateCharacter({
                ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 20,
                equipment: [{ id: shield.id, name, bulk: 1, instanceId: 's1', invested: true }] as Character['equipment'],
                equippedShield: shield.id, equippedShieldInstanceId: 's1', shieldState: { currentHp, raised: false }, ...extra,
            } as Character);
        };
        const fire = (c: Character) => c.resistances.filter(r => r.type === 'fire').length;
        expect(fire(holding('Starfall Shield', 100))).toBe(1);
        expect(fire(holding('Starfall Shield', 50))).toBe(0);
        // Sapling Shield expanded: the -5 ft Speed is a penalty, not a bonus
        const expanded = { activeToggles: ['expanded-buckler'] };
        const speed = (currentHp: number, extra?: Partial<Character>) => holding('Sapling Shield (Minor)', currentHp, extra).speed.land;
        const plain = speed(24);
        expect([speed(24, expanded), speed(12, expanded), speed(12)]).toEqual([plain - 5, plain - 5, plain]);
    });
});

describe('Emblazon Energy: a library effect, for the cleric and for an ally without the feat', () => {
    it('an ally: +2 circumstance to the saves against that damage type, and Shield Block against it', () => {
        const c = withEnergy(sheet());
        const ticks = saveTicks(c);
        expect(ticks).toHaveLength(1);
        expect(ticks[0]).toMatchObject({ bonus: 2, bonusType: 'circumstance', conditions: ['item:damage:type:fire'] });
        expect(localizeSourceName(ticks[0].source, 'it')).toBe('Blasonare l\'Energia');
        expect(getShieldBlockNotes(c)).toEqual([{ key: 'defense.blockEnergy', damageType: 'fire' }]);
        expect(formatRollAtom('item:damage:type:fire', { t, language: 'it' })).toBe('Danni da fuoco');
    });

    it('the text asks no raised shield: the same lowered; nothing on a shield not held or without a shield', () => {
        expect(saveTicks(withEnergy(sheet({ shieldState: { currentHp: 20, raised: false } })))).toHaveLength(1);
        expect(saveTicks(withEnergy(sheet(), { pick: 's2' }))).toEqual([]);
        expect(saveTicks(withEnergy(sheet({ equippedShield: '', equippedShieldInstanceId: undefined })))).toEqual([]);
        expect(getShieldBlockNotes(withEnergy(sheet(), { pick: 's2' }))).toEqual([]);
    });

    it('the type picked is the one that counts', () => {
        const c = withEnergy(sheet(), { damageType: 'sonic' });
        expect(saveTicks(c)[0].conditions).toEqual(['item:damage:type:sonic']);
        expect(getShieldBlockNotes(c)).toEqual([{ key: 'defense.blockEnergy', damageType: 'sonic' }]);
    });

    it('with a matching domain spell the shield (not the character) resists half the cleric\'s level: the picked level for an ally', () => {
        const c = withEnergy(sheet({ level: 3 }), { domain: true, rank: 14 });
        expect(c.resistances.filter(r => r.type === 'fire')).toEqual([]);
        expect(getShieldBlockNotes(c)).toEqual([{ key: 'defense.blockEnergy', damageType: 'fire' }, { key: 'defense.shieldResistance', damageType: 'fire', value: 7 }]);
    });

    it('the cleric with the feat: the sheet level, and nothing below the feat', () => {
        const cleric = (level: number) => withEnergy(sheet({ level, feats: [energyFeat] }), { domain: true });
        expect(getShieldBlockNotes(cleric(15))).toContainEqual({ key: 'defense.shieldResistance', damageType: 'fire', value: 7 });
        expect(getShieldBlockNotes(cleric(7))).toEqual([]);
        expect(saveTicks(cleric(7))).toEqual([]);
        // Back up in level, back on
        expect(saveTicks(recalculateCharacter({ ...cleric(7), level: 8 }))).toHaveLength(1);
    });

    it('no switch of the feat is left in the situational panel (the effect is the only way)', () => {
        const toggles = (c: Character) => collectSituationalEffects(c).groups.map(g => g.toggle).filter(x => /emblazon-energy/.test(x));
        expect(toggles(sheet({ feats: [energyFeat] }))).toEqual([]);
        expect(toggles(withEnergy(sheet({ feats: [energyFeat] }), { domain: true }))).toEqual([]);
    });

    it('on a weapon: 1d4 of the type (1d6 with the domain) on that Strike only; on a shield no Strike changes', () => {
        const damage = (c: Character) => Object.fromEntries(getEquippedStrikeItems(c, getWeapons()).map(i =>
            [(i as { instanceId?: string }).instanceId ?? i.id, buildWeaponStrikeViews(c, i.weaponData, i as unknown as EquippedItem, false, () => '').view.damage]));
        const base = damage(sheet());
        const plain = damage(withEnergy(sheet(), { pick: 'w1' }));
        expect(plain.w1).toContain('1d4');
        expect(damage(withEnergy(sheet(), { pick: 'w1', domain: true })).w1).toContain('1d6');
        expect({ ...plain, w1: base.w1 }).toEqual(base);
        expect(damage(withEnergy(sheet(), { domain: true }))).toEqual(base);
        expect(saveTicks(withEnergy(sheet(), { pick: 'w1' }))).toEqual([]);
    });

    it('the picker asks the item, the energy and the domain, in Italian', () => {
        const def = energyDef();
        expect(def.choices.map(c => effectChoiceTitle(c, t))).toEqual(['Arma o scudo', 'Tipo di danno', 'Incantesimo di dominio di quel tipo']);
        expect(effectChoiceOptions(def.choices[1], t, 'it').map(o => o.label)).toEqual(['Acido', 'Elettricità', 'Freddo', 'Fuoco', 'Sonoro']);
        expect(effectChoiceOptions(def.choices[2], t, 'it').map(o => o.label)).toEqual(['No', 'Sì']);
        expect(def).toMatchObject({ rankable: true, rankIsLevel: true, level: 8, maxRank: 20, levelLabelKey: 'effects.clericLevel' });
        expect(effectNameIt(def)).toBe('Blasonare l\'Energia');
    });

    it('the active effect says the shield, the energy and the resistance, with no raw formula', () => {
        const c = withEnergy(sheet(), { domain: true, rank: 12 });
        const lines = describeActiveEffect(c, c.activeEffects![0], t, 'it').join(' · ');
        expect(lines).toContain('Sullo scudo');
        expect(lines).toContain('danni da fuoco');
        expect(lines).toContain('resistenza dello scudo 6');
        expect(lines).not.toContain('contro la magia');
        expect(lines).not.toMatch(/@actor|@item|\{/);
    });
});

/** Magus «Sparkling Targe»: «damage you take from a spell or other magical effect while you're in Arcane Cascade can trigger your Shield Block reaction … increase your shield's Hardness by an amount equal to the resistance you have from Arcane Cascade» (1, 2 at 7th, 3 at 15th) */
describe('Sparkling Targe: Shield Block against magic', () => {
    const magus = (level: number, { currentHp = 20, cascade = true, study = 'study_sparkling_targe' } = {}) => {
        const c = sheet({ level, classId: classes.find(x => x.name === 'Magus')!.id, classSpecializationId: study, shieldState: { currentHp, raised: true } });
        return cascade ? recalculateCharacter(setSituationToggle(c, 'self:effect:arcane-cascade', true)) : c;
    };
    const line = (c: Character) => getShieldBlockNotes(c).filter(n => n.key === 'defense.blockTarge');

    it('the line has the shield\'s Hardness plus the stance\'s resistance (Steel Shield: 5)', () => {
        expect([1, 6, 7, 14, 15].map(level => line(magus(level))[0]?.value)).toEqual([6, 6, 7, 7, 8]);
    });

    it('only in Arcane Cascade, only for the study, never with a broken shield or none', () => {
        expect(line(magus(7, { cascade: false }))).toEqual([]);
        expect(line(magus(7, { study: 'study_inexorable_iron' }))).toEqual([]);
        expect(line(magus(7, { currentHp: 10 }))).toEqual([]);
        expect(line(recalculateCharacter({ ...magus(7), equippedShield: '', equippedShieldInstanceId: undefined }))).toEqual([]);
    });

    it('the Hardness of the shield counts the effects on it', () => {
        const c = recalculateCharacter(activateEffect(magus(7), createActiveEffect(getEffectLibrary().find(e => e.name === 'Emblazon Armament')!, 'fx-arm', { choices: { weapon: 's1' } })));
        expect(line(c)[0].value).toBe(8);
    });

    it('the stance is a switch of the situational panel', () => {
        expect(collectSituationalEffects(magus(7, { cascade: false })).groups.map(g => g.toggle)).toContain('self:effect:arcane-cascade');
    });

    it('the text of the line is in both languages', () => {
        expect(itDict['defense.blockTarge' as keyof typeof itDict]).toContain('Durezza {value}');
        expect(enDict['defense.blockTarge' as keyof typeof enDict]).toContain('Hardness {value}');
    });
});

/** Spellguard Shield: «you can Shield Block spells that target you if you have that action» */
describe('Spellguard Shield: Shield Block against spells', () => {
    const holding = (currentHp: number) => {
        const shield = getShields().find(s => s.name === 'Spellguard Shield')!;
        return recalculateCharacter({
            ...createEmptyCharacter(), level: 8, equipment: [{ id: shield.id, name: shield.name, bulk: 1, instanceId: 's1' }] as Character['equipment'],
            equippedShield: shield.id, equippedShieldInstanceId: 's1', shieldState: { currentHp, raised: false },
        } as Character);
    };

    it('a line in the shield box, not when broken', () => {
        expect(getShieldBlockNotes(holding(24))).toEqual([{ key: 'defense.blockSpellguard' }]);
        expect(getShieldBlockNotes(holding(12))).toEqual([]);
        expect(getShieldBlockNotes(sheet())).toEqual([]);
    });

    // «While you have this steel shield raised, you gain its circumstance bonus to saving throws against spells that target you»: already in the item's own rules
    it('the save bonus against spells is already a rule of the item', () => {
        const ticks = (c: Character) => listOptionalRollModifiers(c).filter(m => /spellguard/i.test(`${m.source} ${m.id}`));
        const on = setSituationToggle({ ...holding(24), shieldState: { currentHp: 24, raised: true } }, 'spellguard-shield', true);
        expect(ticks(on)).toMatchObject([{ bonus: 2, bonusType: 'circumstance' }]);
    });
});
