/**
 * Portata dei Colpi in mischia (lotto D8, punto 3). Regola: Player Core, «Size and Reach» (pag. 421): Media 5 ft, Enorme (lunga) 10 ft; tratto reach: +5 ft.
 * Jotun's Heart: «Your size becomes Huge. You have a 10-foot reach»; la sua postura: «it now increases the reach of any weapon you are wielding, or your fist
 * unarmed attack, by 5 feet».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getCharacterReach, hasJotunBattleStance, isJotunBattleStanceOn, JOTUN_STANCE_TOGGLE, SIZE_TO_REACH_FT } from './strikeReach';
import { setSituationToggle } from './situationalToggles';

const weaponByName = (name: string) => getWeapons().find(x => x.name === name)!;
const entry = (name: string, instanceId: string): EquippedItem => ({ id: weaponByName(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const build = (level: number, feats: CharacterFeat[], equipment: EquippedItem[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats, equipment } as unknown as Character);
const reachOf = (c: Character, instanceId: string): number | null => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId);
    if (!item) throw new Error(`Strike ${instanceId} not found`);
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).reachFt;
};
const fistReach = (c: Character): number | null => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { isFist?: boolean }).isFist && !(i as { isGranted?: boolean }).isGranted)!;
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).reachFt;
};

describe('portata dei Colpi in mischia', () => {
    const gear = [entry('Dagger', 'i-dag'), entry('Glaive', 'i-gla'), entry('Longbow', 'i-bow')];

    it('Medio senza reach: 5 ft (1,5 m); con il tratto reach: 10 ft; un\'arma a distanza non ha portata (ha la gittata)', () => {
        expect(weaponByName('Glaive').traits).toContain('reach');
        const c = build(5, [], gear);
        expect(getCharacterReach(c)).toBe(5);
        expect(reachOf(c, 'i-dag')).toBe(5);
        expect(reachOf(c, 'i-gla')).toBe(10);
        expect(reachOf(c, 'i-bow')).toBeNull();
        expect(fistReach(c)).toBe(5);
    });

    it('la tabella: Minuscola 0, Piccola/Media/Grande (lunga) 5, Enorme 10, Mastodontica 15', () => {
        expect(SIZE_TO_REACH_FT).toEqual({ tiny: 0, small: 5, medium: 5, large: 5, huge: 10, gargantuan: 15 });
    });

    it("Jotun's Heart (17°): taglia Enorme e portata 10 ft; con il tratto reach 15; senza il talento 5", () => {
        const c = build(17, [feat("Jotun's Heart", 17)], gear);
        expect(getCharacterReach(c)).toBe(10);
        expect(reachOf(c, 'i-dag')).toBe(10);
        expect(reachOf(c, 'i-gla')).toBe(15);
        expect(fistReach(c)).toBe(10);
        expect(reachOf(build(17, [], gear), 'i-dag')).toBe(5);
    });

    it("Jotun's Heart prima del 17° livello non conta", () => {
        const c = build(16, [feat("Jotun's Heart", 17)], gear);
        expect(getCharacterReach(c)).toBe(5);
    });

    it("la postura di Jotun's Battle Stance (interruttore) aggiunge 5 ft a armi e pugno", () => {
        const base = build(17, [feat("Jotun's Heart", 17)], gear);
        const on = recalculateCharacter(setSituationToggle(base, 'jotuns-heart-reach', true));
        expect(getCharacterReach(on)).toBe(15);
        expect(reachOf(on, 'i-dag')).toBe(15);
        expect(reachOf(on, 'i-gla')).toBe(20);
        expect(fistReach(on)).toBe(15);
        const off = recalculateCharacter(setSituationToggle(on, 'jotuns-heart-reach', false));
        expect(getCharacterReach(off)).toBe(10);
    });

    describe("Jotun's Battle Stance (5°): arma da mischia a due mani senza reach", () => {
        // «While in this stance, when you wield a melee weapon that requires two hands and doesn't have reach, the weapon gains a reach of 10 feet»
        const stanceGear = [entry('Greatsword', 'i-gs'), entry('Longsword', 'i-ls'), entry('Glaive', 'i-gla'), entry('Longbow', 'i-bow')];
        const stance = (c: Character, on: boolean) => recalculateCharacter(setSituationToggle(c, 'self:effect:jotuns-battle-stance', on));

        it('con la postura accesa solo l\'arma a due mani senza reach arriva a 10 ft; spenta, 5 ft', () => {
            const c = build(5, [feat("Jotun's Battle Stance", 5)], stanceGear);
            expect(reachOf(c, 'i-gs')).toBe(5);
            const on = stance(c, true);
            expect(reachOf(on, 'i-gs')).toBe(10);
            expect(reachOf(on, 'i-ls')).toBe(5);
            expect(reachOf(on, 'i-gla')).toBe(10);
            expect(reachOf(on, 'i-bow')).toBeNull();
            expect(reachOf(stance(on, false), 'i-gs')).toBe(5);
        });

        it('senza il talento (o sopra il livello) la postura non fa nulla', () => {
            expect(reachOf(stance(build(5, [], stanceGear), true), 'i-gs')).toBe(5);
            expect(reachOf(stance(build(4, [feat("Jotun's Battle Stance", 5)], stanceGear), true), 'i-gs')).toBe(5);
        });

        it("con Jotun's Heart la postura aggiunge 5 ft a ogni arma (non si somma alla regola dei 10 ft)", () => {
            const c = stance(build(17, [feat("Jotun's Battle Stance", 5), feat("Jotun's Heart", 17)], stanceGear), true);
            expect(getCharacterReach(c)).toBe(15);
            expect(reachOf(c, 'i-gs')).toBe(15);
            expect(reachOf(c, 'i-ls')).toBe(15);
            expect(reachOf(c, 'i-gla')).toBe(20);
        });

        it("l'interruttore sta sulla carta del Colpo e c'e' solo col talento attivo e al livello giusto", () => {
            // il pannello situazionale non ha un posto per questa postura (la regola e' per arma, non un numero): l'interruttore e' sulla carta, accanto alla portata
            expect(hasJotunBattleStance(build(5, [feat("Jotun's Battle Stance", 5)], stanceGear))).toBe(true);
            expect(hasJotunBattleStance(build(4, [feat("Jotun's Battle Stance", 5)], stanceGear))).toBe(false);
            expect(hasJotunBattleStance(build(5, [], stanceGear))).toBe(false);
            // l'interruttore e' uno stato salvato: senza il talento non fa nulla anche se il suo atomo e' nelle scelte
            expect(isJotunBattleStanceOn(setSituationToggle(build(5, [], stanceGear), JOTUN_STANCE_TOGGLE, true))).toBe(false);
            expect(isJotunBattleStanceOn(setSituationToggle(build(5, [feat("Jotun's Battle Stance", 5)], stanceGear), JOTUN_STANCE_TOGGLE, true))).toBe(true);
        });
    });

    it('featId slug e Foundry _id', () => {
        const f = getFeats().find(x => x.name === "Jotun's Heart")!;
        for (const featId of [f.id, f.rawId!]) {
            const c = build(17, [{ ...feat("Jotun's Heart", 17), featId }], gear);
            expect(getCharacterReach(c), featId).toBe(10);
        }
    });
});
