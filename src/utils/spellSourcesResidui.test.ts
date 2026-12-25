import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellcastingStats } from './spellStats';
import { checkPrerequisites } from './prereqValidator';
import { getFocusSpellSource, getSpellSources } from './spellSources';

// SR8c: residui della revisione opus di SR8b: (a) Ranger senza warden spells, (b) qi spells di Student of Perfection su un non-Monaco,
// (c) Campione con una dedica da incantatore. (d) NON corretto, limite noto: Time Mage su Chierico + Wizard Dedication prende la
// tradizione della classe e non quella del prerequisito (vedi docs/report-fix/sr8c-fonti-residui.md).

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const cf = (name: string, level: number, choiceMap?: Record<string, string>, source: 'class' | 'ancestry' | 'archetype' = 'class') => ({
    featId: feat(name).id, level, source, slotType: source, ...(choiceMap ? { choiceMap } : {}),
});
const mk = (className: string, level: number, feats: unknown[] = [], extra: Partial<Character> = {}): Character => ({
    // Free Archetype on: the feats here are hand-picked in archetype slots (ignored while it is off)
    ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classes.find(c => c.name === className)!.id, level, feats, ...extra,
}) as unknown as Character;
const byId = (c: Character, prefix: string) => getSpellSources(c).find(s => s.id.startsWith(prefix));
const LAY_ON_HANDS = 'zNN9212H2FGfM7VS';
const blessed = () => cf('Blessed One Dedication', 2, undefined, 'archetype');
const efreeti = () => cf('Efreeti Magic', 1, undefined, 'ancestry');
const warden = () => cf('Initiate Warden', 1, { wardenSpell: 'Gravity Weapon' });
const check = (prereq: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, c).met;

describe('SR8c (a): il Ranger sale a esperto solo con warden spells', () => {
    it('Ranger 9 + Blessed One + Efreeti Magic senza warden spells: blocco addestrato, innato arcano addestrato, «expert in spell DCs» no', () => {
        const c = recalculateCharacter(mk('Ranger', 9, [blessed(), efreeti()]));
        expect(c.spellcasting?.proficiency).toBe('trained');
        expect(byId(c, 'innate')).toMatchObject({ tradition: 'arcane', keyAbility: 'cha', proficiency: 'trained' });
        expect(getSpellcastingStats(c, { kind: 'innate', tradition: 'arcane' }).proficiency).toBe('trained');
        expect(check('expert in spell DCs', c)).toBe(false);
        expect(recalculateCharacter(c).spellcasting).toEqual(c.spellcasting); // stabile
    });

    it('Ranger 12 senza warden spells: l\'innato è esperto solo per il 12° livello (regola innata), il blocco resta addestrato', () => {
        const c = recalculateCharacter(mk('Ranger', 12, [blessed(), efreeti()]));
        expect(c.spellcasting?.proficiency).toBe('trained');
        expect(byId(c, 'innate')).toMatchObject({ proficiency: 'expert' });
    });

    it('Ranger 9 con warden spells resta esperto (fonte di classe primale/Sag)', () => {
        const c = recalculateCharacter(mk('Ranger', 9, [warden()]));
        expect(c.spellcasting?.proficiency).toBe('expert');
        expect(byId(c, 'class')).toMatchObject({ tradition: 'primal', keyAbility: 'wis', proficiency: 'expert' });
    });

    it('Ranger 9 con warden spells + Blessed One: Lay on Hands esperto (una statistica: il grado di classe), innato esperto per il grado di classe', () => {
        const c = recalculateCharacter(mk('Ranger', 9, [warden(), blessed(), efreeti()]));
        // modello «una statistica, la piu' alta» (coordinatore 2026-11-19): tradizione e caratteristica della fonte, grado del Ranger (prima: addestrato)
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(byId(c, 'innate')).toMatchObject({ proficiency: 'expert' });
    });

    it('Monaco e Campione invariati: il Monaco 9 senza qi resta addestrato, il Campione 9 esperto', () => {
        expect(recalculateCharacter(mk('Monk', 9, [blessed()])).spellcasting?.proficiency).toBe('trained');
        expect(recalculateCharacter(mk('Champion', 9)).spellcasting?.proficiency).toBe('expert');
    });
});

describe('SR8c (b): i qi spells di Student of Perfection sono occulti/Sag per ogni non-Monaco', () => {
    const ded = () => cf('Student of Perfection Dedication', 2, { houseOfPerfectionElement: 'fire' }, 'archetype');
    const qi = () => cf('Qi Spells', 2, { qiSpell: 'Inner Upheaval' }, 'archetype');

    it('Campione 5 + Student of Perfection + Qi Spells: Inner Upheaval occulto/Sag, non la fonte di classe divina/Car', () => {
        const c = recalculateCharacter(mk('Champion', 5, [ded(), qi()]));
        const src = getFocusSpellSource(c, spellId('Inner Upheaval'));
        expect(src).toMatchObject({ id: 'focus-feat:Qi Spells', tradition: 'occult', keyAbility: 'wis' });
        // la fonte di classe del Campione (Lay on Hands, divino/Car) resta
        expect(byId(c, 'class')).toMatchObject({ tradition: 'divine', keyAbility: 'cha' });
    });

    it('Campione 10 + Perfect Ki Expert: lo alza (occulto esperto), il divino del Campione resta al grado di classe', () => {
        const c = recalculateCharacter(mk('Champion', 10, [ded(), qi(), cf('Perfect Ki Adept', 6), cf('Perfect Ki Expert', 10)]));
        expect(getFocusSpellSource(c, spellId('Inner Upheaval'))).toMatchObject({ tradition: 'occult', proficiency: 'expert' });
        expect(byId(c, 'class')).toMatchObject({ tradition: 'divine', proficiency: 'expert' }); // Campione: esperto al 9°
    });

    it('Mago 5 con la stessa dedica: occulto/Sag, non arcano/Int', () => {
        const c = recalculateCharacter(mk('Wizard', 5, [ded(), qi()]));
        expect(getFocusSpellSource(c, spellId('Inner Upheaval'))).toMatchObject({ id: 'focus-feat:Qi Spells', tradition: 'occult', keyAbility: 'wis', proficiency: 'trained' });
    });

    it('il Monaco con Qi Spells legge ancora la classe (divino/Sag)', () => {
        const c = recalculateCharacter(mk('Monk', 9, [cf('Qi Spells', 1, { qiSpell: 'Inner Upheaval' })]));
        expect(getFocusSpellSource(c, spellId('Inner Upheaval'))).toMatchObject({ kind: 'class', tradition: 'divine', keyAbility: 'wis' });
    });
});

describe('SR8c (c): il Campione con una dedica da incantatore mantiene la fonte di classe', () => {
    it('Campione 9 + Wizard Dedication: Lay on Hands divino/Car/esperto, non arcano/Int', () => {
        const c = recalculateCharacter(mk('Champion', 9, [cf('Wizard Dedication', 2, undefined, 'archetype')]));
        expect(c.spellcasting?.archetypeCasting).toBeTruthy(); // il blocco appartiene alla dedica
        expect(byId(c, 'class')).toMatchObject({ kind: 'class', tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        expect(getFocusSpellSource(c, LAY_ON_HANDS)).toMatchObject({ kind: 'class', tradition: 'divine', keyAbility: 'cha', proficiency: 'expert' });
        // la dedica resta una fonte a parte (arcana/Int)
        expect(byId(c, 'archetype:')).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
    });

    it('un Guerriero con la stessa dedica non guadagna una fonte di classe', () => {
        const c = recalculateCharacter(mk('Fighter', 9, [cf('Wizard Dedication', 2, undefined, 'archetype')]));
        expect(byId(c, 'class')).toBeUndefined();
        expect(byId(c, 'archetype:')).toMatchObject({ tradition: 'arcane' });
    });
});
