// Lotto 1K · N18: la forma ibrida del Beastkin. «A beastkin's hybrid form is their natural shape» (Beastkin); Werecreature Dedication, Special: «If you're a beastkin,
// you can use unarmed attacks from your hybrid shape while you're in your werecreature hybrid shape. These forms are otherwise separate».
import { describe, expect, it } from 'vitest';
import { ancestries, heritages } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { baseSheet, translator } from '../audit/backgroundHeritageLib';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { changeShape, getCurrentForm } from './werecreatureArchetype';
import { getCharacterActions } from './characterActions';
import { getPrintActions } from './printActions';
import { getActionTraits } from './actionAlterations';
import type { Character, CharacterFeat } from '../types';

const NATURAL = 'change-shape:natural-hybrid';
const WERE = 'change-shape:hybrid';
const human = () => ancestries.find(a => a.name === 'Human')!.id;
const beastkin = () => heritages.find(h => h.name === 'Beastkin')!.id;
const feat = (slug: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeatById(slug)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat;
};
const sheet = (feats: CharacterFeat[] = [], extra: Partial<Character> = {}, level = 20): Character => recalculateCharacter({
    ...baseSheet(human(), level), heritageId: beastkin(), feats, variantRules: { ...baseSheet(human(), level).variantRules, freeArchetype: true }, ...extra,
});
const wolf = (extra: Partial<Character> = {}, level = 20) =>
    sheet([feat('werecreature-dedication', 2, { slotType: 'archetype', source: 'bonus' })], { werecreatureArchetype: { selectedType: 'werewolf', currentForm: 'humanoid', forcedTransformation: false, feats: {} } as never, ...extra }, level);

const shapeRows = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).filter(g => g.toggle.startsWith('change-shape:'));
const rowIds = (c: Character) => shapeRows(c).map(g => g.toggle);
const rowSources = (c: Character, atom: string) => shapeRows(c).find(g => g.toggle === atom)?.effects.map(e => e.source.slug) ?? [];
const turn = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));
const strikes = (c: Character) => getEquippedStrikeItems(c, getWeapons()).map(item => getStrikeLine(c, item, { language: 'it', t: translator('it') }));
const jaws = (c: Character) => strikes(c).filter(s => s.displayName === 'Fauci');

describe('Beastkin senza Dedizione', () => {
    it('il pannello offre la sua forma ibrida, spenta, e senza Fauci', () => {
        const c = sheet();
        expect(rowIds(c)).toEqual([NATURAL]);
        expect(shapeRows(c)[0].on).toBe(false);
        expect(jaws(c)).toHaveLength(0);
    });

    it('accesa la forma, compaiono le Fauci (1d4 perforanti, agile e accurata); spenta, spariscono', () => {
        const on = turn(sheet(), NATURAL);
        expect(jaws(on)).toHaveLength(1);
        expect(jaws(on)[0].weapon).toMatchObject({ damage: '1d4', damageType: 'piercing' });
        expect(jaws(on)[0].weapon.traits).toEqual(expect.arrayContaining(['agile', 'finesse', 'unarmed']));
        expect(jaws(turn(on, NATURAL, false))).toHaveLength(0);
    });

    it('una scheda salvata con la vecchia spunta «ibrida» passa alla forma naturale, e una seconda volta non cambia', () => {
        const migrated = sheet([], { activeToggles: [WERE] });
        expect(migrated.activeToggles).toContain(NATURAL);
        expect(migrated.activeToggles).not.toContain(WERE);
        expect(recalculateCharacter(migrated).activeToggles).toEqual(migrated.activeToggles);
    });

    it('senza l\'eredità Beastkin non c\'è la spunta', () => {
        expect(rowIds(recalculateCharacter(baseSheet(human(), 20)))).toEqual([]);
    });

    it('Animal Swiftness e Dire Form agiscono nella forma naturale', () => {
        const base = sheet([feat('animal-swiftness', 17, { slotType: 'ancestry', source: 'ancestry', choices: ['fly'] }), feat('dire-form', 13, { slotType: 'ancestry', source: 'ancestry' })]);
        expect(rowIds(base)).toEqual([NATURAL]);
        const on = turn(base, NATURAL);
        expect(rowSources(base, NATURAL)).toEqual(expect.arrayContaining(['beastkin', 'dire-form']));
        // Animal Swiftness (volare): la Velocità arriva solo nella forma
        expect(on.speed.fly ?? 0).toBeGreaterThan(base.speed.fly ?? 0);
    });
});

describe('Beastkin con la Dedizione: due forme ibride separate (C10)', () => {
    it('due righe distinte: prima quella del Mutaforma, poi quella naturale', () => {
        const ids = rowIds(wolf()).filter(id => id !== 'change-shape:animal');
        expect(ids).toEqual([WERE, NATURAL]);
        expect(translator('it')(`situational.situation.${NATURAL}`)).toMatch(/^Forma ibrida/);
        expect(translator('en')(`situational.situation.${NATURAL}`)).toMatch(/^Hybrid form/);
    });

    it('in forma ibrida del Mutaforma ci sono le Fauci del lupo e quelle del Beastkin', () => {
        expect(jaws(turn(wolf(), WERE))).toHaveLength(2);
    });

    it('in forma naturale ci sono le sole Fauci del Beastkin, la Velocità del Mutaforma non agisce e la finestra dice «umanoide»', () => {
        const natural = turn(wolf(), NATURAL);
        expect(jaws(natural)).toHaveLength(1);
        expect(jaws(natural)[0].weapon.damage).toBe('1d4');
        expect(natural.speed).toEqual(wolf().speed);
        expect(getCurrentForm(natural)).toBe('humanoid');
    });

    it('una forma alla volta: accesa l\'una si spegne l\'altra, e le righe restano', () => {
        const natural = turn(turn(wolf(), WERE), NATURAL);
        expect(natural.activeToggles).not.toContain(WERE);
        expect(rowIds(natural)).toEqual(expect.arrayContaining([WERE, NATURAL, 'change-shape:animal']));
        expect(turn(natural, WERE).activeToggles).not.toContain(NATURAL);
    });

    it('il pulsante «umanoide» della finestra spegne anche la forma naturale', () => {
        expect(changeShape(turn(wolf(), NATURAL), 'humanoid').activeToggles ?? []).not.toContain(NATURAL);
    });

    it('con la Dedizione sulla scheda la spunta del Mutaforma salvata non migra', () => {
        expect(wolf({ activeToggles: [WERE] }).activeToggles).toContain(WERE);
        // Dedizione sopra il livello: la voce resta e con lei la forma scelta (builder)
        expect(wolf({ activeToggles: [WERE] }, 1).activeToggles).toContain(WERE);
    });

    it('Dedizione sopra il livello con la sua forma ibrida accesa: le Fauci del Beastkin restano, e la riga permette di spegnerle', () => {
        const low = wolf({ activeToggles: [WERE] }, 1);
        expect(rowIds(low)).toEqual([WERE, NATURAL]);
        expect(shapeRows(low).find(g => g.toggle === WERE)!.on).toBe(true);
        expect(jaws(low)).toHaveLength(1);
        const off = turn(low, WERE, false);
        expect(jaws(off)).toHaveLength(0);
        expect(rowIds(off)).toEqual([NATURAL]);
    });

    it('Dire Form non agisce nella forma ibrida del Mutaforma', () => {
        const dire = feat('dire-form', 13, { slotType: 'ancestry', source: 'ancestry' });
        const withDire = recalculateCharacter({ ...wolf(), feats: [...wolf().feats!, dire] });
        // la riga di Dire Form è solo sotto la forma naturale, non sotto quella del Mutaforma
        expect(rowSources(withDire, NATURAL)).toContain('dire-form');
        expect(rowSources(withDire, WERE)).not.toContain('dire-form');
    });
});

describe('Cambiare Forma: i tratti dell\'eredità', () => {
    it('l\'azione ha il tratto primevo nel dettaglio del pannello e in stampa', () => {
        const c = sheet();
        const card = getCharacterActions(c, 'en').find(a => a.name === 'Change Shape')!;
        expect(getActionTraits(c, card)).toContain('primal');
        expect(getPrintActions(c, 'it').find(a => a.id === card.id)!.traits).toContain('primal');
    });
});
