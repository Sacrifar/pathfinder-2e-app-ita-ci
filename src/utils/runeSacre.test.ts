/**
 * Lot «rune 3»: holy and unholy (texts, Enfeebled 2 on the opposed sanctification, Holy Healing) and the crit push of the impactful runes.
 */
import { describe, expect, it } from 'vitest';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { getWeapons } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { getArmor, getFeats } from '../data/pf2e-loader';
import { setFeatDailyPick } from './featDailyPicks';
import { buildSheetFacts } from './activeRules';
import { HANDWRAPS_ID } from './fistStrike';
import { applyHolyHealing, isHolyHealingUsed, restoreHolyHealing } from './holyHealing';
import { resetItemGrantedSpellsOnRest } from './itemGrantedSpellList';
import { MIND_RUNE_FLAG, MIND_WEAPON_ID, MIND_WEAPON_RANGED_ID } from './mindSmithWeapon';
import { recalculateCharacter } from './characterRecalculator';
import { getConditionSlug, getEffectiveConditions } from './conditionModifiers';
import { getStrikeRows } from './printStrikes';
import { runeOutcomeNotes } from './runePersistent';

const notes = (rune: string, wielder?: 'construct') =>
    runeOutcomeNotes([rune], wielder).map(n => `${n.outcomes.join('+')}: ${n.textIt} | ${n.text}`);

describe('Sacro e Sacrilego: il testo del catalogo', () => {
    it.each([
        ['holy', 'Se sei sacrilego, sei Indebolito 2 mentre porti o impugni l\'arma.', 'Attivazione—Guarigione Sacra (reazione', 'recuperi Punti Ferita pari al doppio del suo livello',
            'If you are unholy, you are Enfeebled 2 while carrying or wielding it.', 'Activate—Holy Healing (reaction', 'double that creature\'s level'],
        ['unholy', 'Se sei sacro, sei Indebolito 2 mentre porti o impugni l\'arma.', 'Attivazione—Spargimento di Sangue Sacrilego (reazione', '1d8 danni persistenti da sanguinamento per ogni dado di danno',
            'If you are holy, you are Enfeebled 2 while carrying or wielding it.', 'Activate—Unholy Bloodshed (reaction', '1d8 persistent bleed damage per weapon damage die'],
    ])('%s: Indebolito 2 e attivazione, in italiano e in inglese', (rune, penaltyIt, activationIt, effectIt, penalty, activation, effect) => {
        const { description, descriptionIt } = PROPERTY_RUNES[rune];
        for (const text of [penaltyIt, activationIt, effectIt, '2d4']) expect(descriptionIt).toContain(text);
        for (const text of [penalty, activation, effect, '2d4']) expect(description).toContain(text);
    });
});

const sword = (propertyRunes: string[], over: Record<string, unknown> = {}) => ({
    id: getWeapons().find(w => w.name === 'Longsword')!.id, instanceId: 'arma', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 },
    runes: { potencyRune: 2, propertyRunes }, ...over,
});
const deityOf = (what: 'holy' | 'unholy') => getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === what)!;
const sheet = (className: string, what: 'holy' | 'unholy', equipment: unknown[], extra: Record<string, unknown> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(className), deityId: deityOf(what).id, level: 12,
    abilityScores: { str: 18, dex: 12, con: 14, int: 10, wis: 14, cha: 12 }, equipment, ...extra,
} as unknown as Character);
const enfeebled = (c: Character) => getEffectiveConditions(c).filter(x => getConditionSlug(x.id) === 'enfeebled') as Array<{ value?: number; source?: string; sourceIt?: string }>;
const attack = (c: Character) => getStrikeRows(c, { language: 'it' }).find(r => r.key === 'arma')!.attackBonus;

describe('Sacro e Sacrilego: Indebolito 2 a chi ha la santificazione opposta', () => {
    it.each([
        ['Champion', 'unholy', 'holy', 'Holy (Longsword)', 'Sacra (Spada d\'Arme)'],
        ['Champion', 'holy', 'unholy', 'Unholy (Longsword)', 'Sacrilega (Spada d\'Arme)'],
        ['Cleric', 'unholy', 'holy', 'Holy (Longsword)', 'Sacra (Spada d\'Arme)'],
    ] as const)('%s %s con la runa %s: Indebolito 2 con la fonte, e il Colpo di Forza perde 2', (className, what, rune, source, sourceIt) => {
        const without = sheet(className, what, [sword([])]);
        const c = sheet(className, what, [sword([rune])]);
        expect(enfeebled(c)).toEqual([expect.objectContaining({ value: 2, source, sourceIt })]);
        expect(enfeebled(without)).toEqual([]);
        expect(attack(c)).toBe(attack(without) - 2);
        expect(c.conditions ?? []).toEqual(without.conditions ?? []);
    });

    it('anche solo portata (nello zaino, non impugnata)', () => {
        const c = sheet('Champion', 'unholy', [sword(['holy'], { wielded: undefined, containerId: 'zaino' })]);
        expect(enfeebled(c)).toHaveLength(1);
    });

    it('un Guerriero con la Dedizione del Chierico di una divinità sacrilega ha il tratto: Indebolito 2', () => {
        const cleric = { featId: getFeats().find(f => f.id === 'cleric-dedication')!.id, level: 2, slotType: 'class', source: 'class' };
        expect(enfeebled(sheet('Fighter', 'unholy', [sword(['holy'])], { feats: [cleric] }))).toEqual([expect.objectContaining({ value: 2 })]);
    });

    it('stessa santificazione, o un Guerriero devoto a una divinità sacrilega (non ha il tratto): niente', () => {
        expect(enfeebled(sheet('Champion', 'holy', [sword(['holy'])]))).toEqual([]);
        expect(enfeebled(sheet('Fighter', 'unholy', [sword(['holy'])]))).toEqual([]);
    });
});

describe('Guarigione Sacra con l\'arma mentale (non è una voce d\'inventario)', () => {
    const wraps = { id: HANDWRAPS_ID, instanceId: 'fasce', name: 'Handwraps of Mighty Blows', bulk: 0, quantity: 1, worn: true, invested: true, runes: { potencyRune: 1, propertyRunes: ['holy'] } };

    it('l\'uso è suo, non delle Fasce: vale per le due forme e torna col riposo', () => {
        const c = { ...sheet('Fighter', 'holy', [wraps]), hitPoints: { current: 10, max: 100, temporary: 0 } } as Character;
        const after = applyHolyHealing(c, MIND_WEAPON_ID, 4);
        expect(after.hitPoints.current).toBe(18);
        expect(after.equipment[0].grantedSpellCasts).toBeUndefined();
        expect(isHolyHealingUsed(after, MIND_WEAPON_ID)).toBe(true);
        expect(isHolyHealingUsed(after, MIND_WEAPON_RANGED_ID)).toBe(true);
        expect(isHolyHealingUsed(after, 'fist')).toBe(false);
        const saved = migrateCharacter(JSON.parse(JSON.stringify(after)));
        expect(isHolyHealingUsed(saved, MIND_WEAPON_ID)).toBe(true);
        expect(isHolyHealingUsed(resetItemGrantedSpellsOnRest(saved), MIND_WEAPON_ID)).toBe(false);
        expect(restoreHolyHealing(after, MIND_WEAPON_ID).mindWeaponHealingUsed).toBeUndefined();
    });

    it('senza Fasce il tasto dell\'arma mentale c\'è lo stesso; un Pugno senza Fasce non ha dove tenerlo', () => {
        const c = sheet('Fighter', 'holy', []);
        expect(isHolyHealingUsed(c, MIND_WEAPON_ID)).toBe(false);
        expect(isHolyHealingUsed(c, 'fist')).toBeNull();
    });
});

describe('Indebolito 2 con la Dedizione del Campione', () => {
    it('un Guerriero con la Dedizione del Campione di una divinità sacrilega ha il tratto: Indebolito 2', () => {
        const c = sheet('Fighter', 'unholy', [sword(['holy'])], { feats: [{ featId: 'champion-dedication', level: 2, slotType: 'class', source: 'class' }] });
        expect(enfeebled(c)).toHaveLength(1);
    });
});

// The Mind Smith's mind weapon is not an inventory entry: its rune of the day counts as carried, like its Strikes (review of #756, B1)
describe('Indebolito 2 dalla runa dell\'arma mentale', () => {
    const slug = (id: string) => getFeats().find(f => f.id === id)!.id;
    const feat = (id: string, level: number, extra: Record<string, unknown> = {}) => ({ featId: slug(id), level, slotType: 'class', source: 'class', ...extra });
    const smith = (level: number, rune: string): Character => {
        const c = sheet('Fighter', 'unholy', [], {
            level, feats: [feat('champion-dedication', 2), feat('mind-smith-dedication', 4, { choices: ['d8'] }), feat('runic-mind-smithing', 10), feat('advanced-runic-mind-smithing', 16)],
        });
        return setFeatDailyPick(c, slug('runic-mind-smithing'), MIND_RUNE_FLAG, rune);
    };

    it('runa sacra su un personaggio sacrilego: Indebolito 2 con la fonte', () => {
        expect(enfeebled(smith(16, 'holy'))).toEqual([expect.objectContaining({ value: 2, source: 'Holy (Mind Weapon)', sourceIt: 'Sacra (Arma mentale)' })]);
    });

    it('runa della propria santificazione, o sotto il livello che la offre: niente', () => {
        expect(enfeebled(smith(16, 'unholy'))).toEqual([]);
        expect(enfeebled({ ...smith(16, 'holy'), level: 12 })).toEqual([]);
    });
});

/**
 * Champion Dedication (AoN Feats.aspx?ID=6196): «gain the champion's aura and sanctification as described in the champion class». The creature fact read by the data
 * predicates (`self:trait:holy|unholy`: Divine Castigation, Holy Chain...) was only there for the Champion and Cleric classes.
 */
describe('Con la sola Dedizione del Campione il personaggio ha il tratto della sua santificazione', () => {
    const dedication = { feats: [{ featId: 'champion-dedication', level: 2, slotType: 'class', source: 'class' }] };
    const traits = (c: Character) => buildSheetFacts(c).ancestryTraits;

    it.each(['holy', 'unholy'] as const)('divinità che impone %s: il tratto c\'è', what => {
        expect(traits(sheet('Fighter', what, [], dedication)).has(what)).toBe(true);
    });

    it('divinità che permette soltanto: serve la scelta', () => {
        const deity = getDeities().find(d => d.sanctification?.modal === 'can' && d.sanctification.what.includes('holy'))!;
        const chosen = sheet('Fighter', 'holy', [], { ...dedication, deityId: deity.id, sanctification: 'holy' });
        expect(traits(chosen).has('holy')).toBe(true);
        expect(traits({ ...chosen, sanctification: undefined }).has('holy')).toBe(false);
    });

    it('senza la dedizione, o con la dedizione sopra il livello: niente', () => {
        expect(traits(sheet('Fighter', 'holy', [])).has('holy')).toBe(false);
        expect(traits({ ...sheet('Fighter', 'holy', [], dedication), level: 1 }).has('holy')).toBe(false);
    });

    it('Holy Chain addosso a un Guerriero sacrilego con la Dedizione: Risucchiato 2', () => {
        const chain = getArmor().find(a => a.name === 'Holy Chain')!;
        const worn = { id: chain.id, instanceId: 'catena', name: 'Holy Chain', bulk: 1, quantity: 1, worn: true, invested: true };
        const drained = (c: Character) => getEffectiveConditions(c).filter(x => getConditionSlug(x.id) === 'drained') as Array<{ value?: number }>;
        expect(drained(sheet('Fighter', 'unholy', [worn], { equippedArmor: chain.id }))).toHaveLength(0);
        expect(drained(sheet('Fighter', 'unholy', [worn], { ...dedication, equippedArmor: chain.id }))[0]?.value).toBe(2);
    });
});

describe('Incisiva: la spinta del critico sta sotto l\'esito del tiro per colpire', () => {
    it.each([
        ['impactful', '27', '1,5 m', '5 feet'],
        ['impactfulGreater', '37', '3 m', '10 feet'],
    ])('%s: TS su Tempra CD %s, solo sul critico, a scelta', (rune, dc, metres, feet) => {
        expect(notes(rune)).toEqual([
            `criticalSuccess: Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD ${dc} o è spinto di ${metres} lontano da te | You can choose: the target succeeds at a DC ${dc} Fortitude save or is pushed ${feet} away from you`,
        ]);
        expect(notes(rune, 'construct')).toEqual([
            `criticalSuccess: Puoi scegliere: il bersaglio supera un tiro salvezza su Tempra CD ${dc} o è spinto di ${metres} lontano dal costrutto | You can choose: the target succeeds at a DC ${dc} Fortitude save or is pushed ${feet} away from the construct`,
        ]);
        expect(PROPERTY_RUNES[rune].descriptionIt).toContain(`CD ${dc}`);
        expect(PROPERTY_RUNES[rune].description).toContain(`DC ${dc}`);
    });
});
