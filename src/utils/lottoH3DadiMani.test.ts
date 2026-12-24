/**
 * Lotto H3 · L12: Healing Hands / Harming Hands. «Quando lanci Heal (Harm) tiri d10 invece di d8»: la formula che il giocatore tira (finestra dei dadi, righe di slot,
 * righe innate, riga del browser incantesimi) ha i d10, a ogni numero di azioni, e solo per l'incantesimo giusto.
 * Il triage aveva segnato «oggi solo il ClericModal le mostra»: il tiro passava già da `resolveSpellDamage` (applyFontHandsDice). Qui è provato sulla formula tirata.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { recalculateCharacter } from './characterRecalculator';

const spell = (name: string): LoadedSpell => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};
const feat = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level: 1, source: 'class', slotType: 'class' } as CharacterFeat;
};
const featBySlug = (name: string): CharacterFeat => ({ ...feat(name), featId: getFeats().find(x => x.name === name)!.id });
const cleric = (feats: CharacterFeat[], level = 5): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, feats,
} as Character);

const roll = (character: Character, name: string, heightenedLevel: number, actions: number) => {
    const s = spell(name);
    return buildSpellRollData({
        character, spell: s, heightenedLevel, castSource: 'slot', variantActions: { [s.id]: actions }, focusSpellIdSet: new Set(), language: 'en',
        mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 9, spellDC: 19 }, t: k => k, getName: sp => sp.name,
        spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    }).spellData;
};

describe('lotto H3 · L12: d10 con Healing Hands / Harming Hands nella formula tirata', () => {
    it('Heal con Healing Hands: tutte le formule a 1, 2 e 3 azioni hanno d10 e nessun d8', () => {
        const c = cleric([feat('Healing Hands')]);
        for (const actions of [1, 2, 3]) {
            const d = roll(c, 'Heal', 3, actions);
            expect(d.damage, `Heal ${actions} azioni (danno)`).toMatch(/3d10/);
            expect(d.damage).not.toMatch(/d8/);
            expect(d.healing, `Heal ${actions} azioni (cura)`).toMatch(/3d10/);
            expect(d.healing).not.toMatch(/d8/);
        }
    });
    it('Heal con 2 azioni al 3° rango: i +8 PF per rango (24) restano nella cura e non diventano dadi', () => {
        const d = roll(cleric([feat('Healing Hands')]), 'Heal', 3, 2);
        expect(d.healing).toMatch(/^3d10\+24\b/);
        expect(roll(cleric([]), 'Heal', 3, 2).healing).toMatch(/^3d8\+24\b/);
    });
    it('Heal senza il talento: d8 come prima', () => {
        const d = roll(cleric([]), 'Heal', 3, 1);
        expect(d.damage).toMatch(/3d8/);
        expect(d.healing).toMatch(/3d8/);
    });
    it('Harm con Harming Hands: d10; Heal con Harming Hands e Harm con Healing Hands restano d8', () => {
        expect(roll(cleric([feat('Harming Hands')]), 'Harm', 2, 3).damage).toMatch(/2d10/);
        expect(roll(cleric([feat('Harming Hands')]), 'Heal', 2, 1).damage).toMatch(/2d8/);
        expect(roll(cleric([feat('Healing Hands')]), 'Harm', 2, 1).damage).toMatch(/2d8/);
    });
    it('un altro incantesimo non cambia (Fireball 6d6) e il talento col solo slug vale come con il _id', () => {
        const c = cleric([feat('Healing Hands')]);
        expect(roll(c, 'Fireball', 3, 1).damage).toMatch(/6d6/);
        expect(roll(cleric([featBySlug('Healing Hands')]), 'Heal', 3, 1).damage).toMatch(/3d10/);
    });
    it('il talento sopra il livello del personaggio non vale (livello 1 col talento preso al 3°); salendo torna a valere', () => {
        const late = { ...feat('Healing Hands'), level: 3 };
        expect(roll(cleric([late], 1), 'Heal', 1, 1).damage).toMatch(/1d8/);
        expect(roll(cleric([late], 3), 'Heal', 1, 1).damage).toMatch(/1d10/);
    });
});
