/**
 * Le trance e il vortice di maledizione sono effetti di libreria che si accendono dalla scheda.
 * Daydream Trance: «+1 status bonus to Will saves […] +2 against mental effects. If you're legendary in Occultism […] +3. You take a –1 penalty
 * to Perception checks and initiative rolls.» Enter Spirit Trance: temporary HP = level + Con, «+1 status bonus to Fortitude and Will saving
 * throws and your melee Strikes deal 1 additional spirit damage». Curse Maelstrom: «all creatures other than you within [10 feet] take a -1
 * status penalty to all saving throws and skill checks».
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { effectNameIt, getEffectByName, getReceivedEffects } from '../data/effectLibrary';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { activateEffect } from './effectActivation';
import { describeActiveEffect, previewEffect } from './effectDescribe';
import { getSuggestedEffects } from './effectSuggestions';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { listOptionalRollModifiers } from './situationalEffects';
import { getBuffBonus, calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills, getInitiativeMod, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const entry = (name: string, instanceId: string): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    abilityScores: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, equipment: [entry('Dagger', 'i-dag'), entry('Longbow', 'i-bow')], ...extra,
} as unknown as Character);
const on = (name: string): ActiveEffect[] => {
    const def = getEffectByName(name)!;
    return [createActiveEffect(def, `inst-${def.id}`, { choices: defaultEffectChoices(def) })];
};
const t = (dict: object) => (key: string) => (dict as Record<string, string>)[key] ?? key;
const line = (c: Character, instanceId: string) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!, { language: 'en', t: (k: string) => k }).damageText;
const save = (c: Character, selector: 'will' | 'fortitude' | 'reflex') => getBuffBonus(c.buffs, selector);

beforeAll(async () => { await loadContentTranslations(); });

describe('le tre voci della libreria', () => {
    it.each([
        ['Daydream Trance', 'Trance dei Sogni a Occhi Aperti'],
        ['Enter Spirit Trance', 'Entrare in Trance Spirituale'],
        ['Curse Maelstrom State', 'Vortice della Maledizione (Stato)'],
    ])('%s c\'è, col nome italiano e una riga di promemoria in EN e IT', (name, nameIt) => {
        const def = getEffectByName(name)!;
        expect(effectNameIt(def)).toBe(nameIt);
        expect(def.noteKeys).toHaveLength(1);
        expect(def.noteKeys![0] in en).toBe(true);
        expect(def.noteKeys![0] in itDict).toBe(true);
    });

    it.each([
        ['Daydream Trance', 'Sleepwalker Dedication'], ['Enter Spirit Trance', 'Rivethun Invoker Dedication'],
    ])('%s è suggerita a chi ha %s', (name, featName) => {
        const feat = getFeats().find(f => f.name === featName)!;
        const owner = build({ feats: [{ featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' }] });
        expect(getSuggestedEffects(owner).map(s => s.def.name)).toContain(name);
        expect(getSuggestedEffects(build()).map(s => s.def.name)).not.toContain(name);
    });
});

describe('Trance dei Sogni a Occhi Aperti', () => {
    it('-1 a Percezione e iniziativa (una volta sola), +1 di stato su Volontà', () => {
        const before = build();
        const c = build({ activeEffects: on('Daydream Trance') });
        const none = calculateConditionPenalties([]);
        expect(getBuffBonus(c.buffs, 'perception')).toBe(-1);
        expect(getInitiativeMod(c, none) - getInitiativeMod(before, none)).toBe(-1);
        expect(save(c, 'will')).toBe(1);
        expect(save(c, 'reflex')).toBe(0);
    });

    it('con un\'abilità per l\'iniziativa il -1 resta (una volta)', () => {
        const stealth = (sheet: Character) => {
            const skills = calculateSkills(sheet, calculateConditionPenalties([]), getArmorPenalties(0, null));
            return getInitiativeCheck(sheet, getPerceptionMod(sheet, calculateConditionPenalties([])), skills, 'stealth').modifier;
        };
        expect(stealth(build({ activeEffects: on('Daydream Trance') })) - stealth(build())).toBe(-1);
    });

    it.each([['master', 2], ['legendary', 3]] as const)('Occultismo %s: la spunta contro gli effetti mentali vale +%i, ed è una sola', (proficiency, bonus) => {
        const base = build({ level: 16, activeEffects: on('Daydream Trance') });
        // i fatti della scheda leggono i gradi da `skills`
        const c: Character = { ...base, skills: base.skills.map(s => (s.name === 'Occultism' ? { ...s, proficiency } : s)) };
        expect(c.skills.find(s => s.name === 'Occultism')?.proficiency).toBe(proficiency);
        const mental = listOptionalRollModifiers(c).filter(m => m.source === 'Daydream Trance');
        expect(mental.map(m => m.bonus)).toEqual([bonus]);
    });
});

describe('Trance Spirituale', () => {
    it('PF temporanei = livello + Costituzione, +1 su Tempra e Volontà', () => {
        const base = build();
        // livello 10 + Costituzione +2 (il ricalcolo rifà i punteggi dagli aumenti, quindi la Costituzione si scrive dopo)
        const c = activateEffect({ ...base, abilityScores: { ...base.abilityScores, con: 14 } }, on('Enter Spirit Trance')[0]);
        expect(c.hitPoints.temporary).toBe(12);
        const sheet = recalculateCharacter(c);
        expect([save(sheet, 'fortitude'), save(sheet, 'will'), save(sheet, 'reflex')]).toEqual([1, 1, 0]);
    });

    it('il Colpo in mischia fa 1 danno spirituale in più, quello a distanza no', () => {
        const before = build();
        const c = build({ activeEffects: on('Enter Spirit Trance') });
        expect(line(c, 'i-dag')).toBe(`${line(before, 'i-dag')} +1 spirit`);
        expect(line(c, 'i-bow')).toBe(line(before, 'i-bow'));
    });

    it('nella finestra del tiro il +1 c\'è sul Colpo in mischia e non sul lancio', () => {
        const c = build({ activeEffects: on('Enter Spirit Trance') });
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'i-dag')!;
        const views = buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, () => '');
        expect(JSON.stringify(views.view)).toContain('spirit');
        expect(views.thrown).toBeDefined();
        expect(JSON.stringify(views.thrown)).not.toContain('spirit');
    });
});

// Juggernaut Mutagen (Lesser): «You take a -2 penalty to Will saves, Perception checks and initiative rolls.»
describe('Mutageno del Colosso', () => {
    it('il -2 a Percezione e iniziativa, senza tipo, conta una volta sola sull\'iniziativa', () => {
        const none = calculateConditionPenalties([]);
        const c = build({ activeEffects: on('Juggernaut Mutagen (Lesser)') });
        expect(getInitiativeMod(c, none) - getInitiativeMod(build(), none)).toBe(-2);
    });
});

describe('Vortice della Maledizione su chi gli sta vicino', () => {
    it('non è suggerito a chi ha il Vortice: il suo -1 colpisce gli altri', () => {
        const feat = getFeats().find(f => f.name === 'Curse Maelstrom Dedication')!;
        const owner = build({ feats: [{ featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' }] });
        expect(getSuggestedEffects(owner).map(s => s.def.name)).not.toContain('Curse Maelstrom State');
    });

    it('è un effetto ricevuto: -1 di stato a tutti i tiri salvezza e alle prove di abilità', () => {
        expect(getReceivedEffects().map(e => e.name)).toContain('Curse Maelstrom State');
        const c = build({ activeEffects: on('Curse Maelstrom State') });
        expect([save(c, 'fortitude'), save(c, 'will'), save(c, 'reflex')]).toEqual([-1, -1, -1]);
        const skills = (sheet: Character) => calculateSkills(sheet, calculateConditionPenalties([]), getArmorPenalties(0, null)).map(s => s.modifier);
        expect(skills(c)).toEqual(skills(build()).map(m => m - 1));
        // Unnerving Expansion: «The radius of the emanation of your curse maelstrom state increases by 5 feet»
        const note = describeActiveEffect(c, c.activeEffects![0], t(itDict), 'it').join(' | ');
        expect(note).toContain('3 m');
        expect(note).toContain('4,5 m');
    });

    it('l\'anteprima in italiano non mostra chiavi né testo inglese', () => {
        for (const name of ['Daydream Trance', 'Enter Spirit Trance', 'Curse Maelstrom State']) {
            const lines = previewEffect(build(), on(name)[0], t(itDict), 'it').join(' | ');
            expect(lines, name).not.toBe('');
            expect(lines, name).not.toMatch(/effects\.|saving-throw|skill-check|melee-damage|spirit\b|Perception|Will\b/);
        }
    });
});
