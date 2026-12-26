import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { GUARDS_FURY_TOGGLE, getRageDamageBonus, getRageStrikeDamage, hasGuardsFury, isGuardsFuryAdjacent } from './barbarianRage';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

// SF2-2b P3: il toggle `guards-fury-adjacent` di Furia della Guardia (Ulfen Guard, Shining Kingdoms: «adiacente al tuo alleato designato
// durante l'ira, il danno aggiuntivo dell'ira passa da 2 a 4») deve comparire nel pannello situazionale e portare il danno dell'ira a 4.

const barbarian = classes.find(c => c.name === 'Barbarian')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (withFeat: boolean): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: barbarian.id, level: 4, ancestryId: human,
    // la Dedizione che il talento richiede c'è sempre: la differenza è il solo talento
    feats: [feat('Ulfen Guard Dedication', 2), ...(withFeat ? [feat('Guard\'s Fury', 4)] : [])],
} as Character);
const melee = { isRanged: false, isThrown: false, isAgile: false };

describe('Furia della Guardia (Guard\'s Fury): +4 al danno dell\'ira vicino all\'alleato', () => {
    it('lo slug del talento e il suo _id sono riconosciuti', () => {
        const f = getFeats().find(x => x.name === 'Guard\'s Fury')!;
        const ulfen = feat('Ulfen Guard Dedication', 2);
        expect(hasGuardsFury({ ...createEmptyCharacter(), level: 4, feats: [ulfen, { featId: f.id, level: 4, source: 'class' }] } as Character)).toBe(true);
        expect(hasGuardsFury({ ...createEmptyCharacter(), level: 4, feats: [ulfen, { featId: f.rawId!, level: 4, source: 'class' }] } as Character)).toBe(true);
        expect(hasGuardsFury(build(false))).toBe(false);
    });

    it('invariante del builder: sotto il livello del talento niente toggle né danno 4; risalendo torna tutto', () => {
        const adjacent = setSituationToggle(build(true), GUARDS_FURY_TOGGLE, true);
        expect(getRageStrikeDamage(adjacent, melee)).toBe(4);
        const down = recalculateCharacter({ ...adjacent, level: 2 } as Character);
        expect(hasGuardsFury(down)).toBe(false);
        expect(isGuardsFuryAdjacent(down)).toBe(false);
        expect(getRageStrikeDamage(down, melee)).toBe(2);
        expect(collectSituationalEffects(down).groups.some(g => g.toggle === GUARDS_FURY_TOGGLE)).toBe(false);
        // il talento resta nella scheda: risalendo al 4° tutto riappare
        expect(down.feats.filter(f => f.featId === feat('Guard\'s Fury', 4).featId)).toHaveLength(1);
        const up = recalculateCharacter({ ...down, level: 4 } as Character);
        expect(hasGuardsFury(up)).toBe(true);
        expect(collectSituationalEffects(up).groups.some(g => g.toggle === GUARDS_FURY_TOGGLE)).toBe(true);
        expect(getRageStrikeDamage(setSituationToggle(up, GUARDS_FURY_TOGGLE, true), melee)).toBe(4);
    });

    it('voce senza livello: come il resto del file, non attiva', () => {
        const f = getFeats().find(x => x.name === 'Guard\'s Fury')!;
        const noLevel = { ...createEmptyCharacter(), level: 4, feats: [feat('Ulfen Guard Dedication', 2), { featId: f.id, source: 'class' }] } as unknown as Character;
        expect(hasGuardsFury(noLevel)).toBe(false);
    });

    it('toggle spento: danno base dell\'ira (2); acceso: 4', () => {
        const raging = setSituationToggle(build(true), 'self:effect:rage', true);
        expect(getRageStrikeDamage(raging, melee)).toBe(2);
        const adjacent = setSituationToggle(raging, GUARDS_FURY_TOGGLE, true);
        expect(adjacent.activeToggles).toContain(GUARDS_FURY_TOGGLE);
        expect(isGuardsFuryAdjacent(adjacent)).toBe(true);
        expect(getRageStrikeDamage(adjacent, melee)).toBe(4);
        expect(getRageDamageBonus(adjacent)).toBe(4);
        // arma agile: il danno dell'ira si dimezza (4 -> 2)
        expect(getRageStrikeDamage(adjacent, { ...melee, isAgile: true })).toBe(2);
    });

    it('accendere il toggle accende anche l\'ira, spegnere l\'ira spegne il toggle', () => {
        const adjacent = setSituationToggle(build(true), GUARDS_FURY_TOGGLE, true);
        expect(getEffectiveToggles(adjacent).has('self:effect:rage')).toBe(true);
        expect(getRageStrikeDamage(adjacent, melee)).toBe(4);
        const calm = setSituationToggle(adjacent, 'self:effect:rage', false);
        expect(calm.activeToggles ?? []).not.toContain(GUARDS_FURY_TOGGLE);
        expect(getRageStrikeDamage(calm, melee)).toBe(0);
        expect(getRageStrikeDamage(setSituationToggle(calm, 'self:effect:rage', true), melee)).toBe(2);
    });

    it('il toggle sopravvive al ricalcolo con l\'ira accesa', () => {
        const adjacent = recalculateCharacter(setSituationToggle(build(true), GUARDS_FURY_TOGGLE, true));
        expect(adjacent.activeToggles).toContain(GUARDS_FURY_TOGGLE);
        expect(getRageStrikeDamage(adjacent, melee)).toBe(4);
    });

    it('un toggle forzato senza il talento non cambia nulla', () => {
        const raging = setSituationToggle(build(false), 'self:effect:rage', true);
        const forced = { ...raging, activeToggles: [...(raging.activeToggles ?? []), GUARDS_FURY_TOGGLE] };
        expect(isGuardsFuryAdjacent(forced)).toBe(false);
        expect(getRageStrikeDamage(forced, melee)).toBe(2);
    });

    it('pannello situazionale: il gruppo c\'è solo con il talento, con l\'aumento (+2) del toggle', () => {
        const withFeat = collectSituationalEffects(build(true)).groups.find(g => g.toggle === GUARDS_FURY_TOGGLE);
        expect(withFeat).toBeDefined();
        expect(withFeat!.on).toBe(false);
        expect(withFeat!.effects).toHaveLength(1);
        expect(withFeat!.effects[0].value).toBe(2);
        expect(collectSituationalEffects(build(false)).groups.some(g => g.toggle === GUARDS_FURY_TOGGLE)).toBe(false);
        const on = setSituationToggle(build(true), GUARDS_FURY_TOGGLE, true);
        expect(collectSituationalEffects(on).groups.find(g => g.toggle === GUARDS_FURY_TOGGLE)!.on).toBe(true);
        // una sola riga nel pannello: nessun duplicato
        expect(collectSituationalEffects(on).groups.filter(g => g.toggle === GUARDS_FURY_TOGGLE)).toHaveLength(1);
    });

    it('stringhe en/it del toggle presenti', () => {
        expect(itDict['situational.situation.guards-fury-adjacent']).toBeTruthy();
        expect(enDict['situational.situation.guards-fury-adjacent']).toBeTruthy();
    });
});
