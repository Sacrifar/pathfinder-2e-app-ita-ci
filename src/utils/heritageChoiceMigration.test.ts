import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import type { Character } from '../types/character';
import { ancestries } from '../data';
import { getHeritages } from '../data/pf2e-loader';
import { getActiveRules, manualRuleKey } from './activeRules';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { foundrySlug } from './foundrySlug';

/* Revisione di #317 (B1): prima, senza la scelta del retaggio, il pannello situazionale faceva spuntare a mano la riga della
 * Velocità. Ora quella riga non c'è più: la scheda salvata con la spunta deve ritrovarsi con la scelta già fatta. */
const heritage = (name: string) => getHeritages().find(h => h.name === name)!;

/** Chiave che il pannello salvava in `activeToggles` per la riga della Velocità con quel predicato */
const rowKey = (name: string, option: string, selector: string): string => {
    const h = heritage(name);
    const rule = (h.rules as Array<Record<string, unknown>>).find(r => r.key === 'BaseSpeed' && r.selector === selector && JSON.stringify(r.predicate) === JSON.stringify([option]))!;
    return manualRuleKey({ kind: 'heritage', id: h.id, name: h.name, slug: foundrySlug(h.name) }, rule as never);
};

/** Una scheda come la salvava la versione precedente: retaggio, spunta a mano, nessuna scelta */
const oldSheet = (name: string, toggles: string[], extra: Partial<Character> = {}): Character => {
    const h = heritage(name);
    const ancestry = ancestries.find(a => foundrySlug(a.name) === h.ancestrySlug)!;
    return JSON.parse(JSON.stringify({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry.id, heritageId: h.id, activeToggles: toggles, ...extra })) as Character;
};

describe('schede salvate con la riga della Velocità del retaggio spuntata a mano', () => {
    // Il vecchio pannello salvava la chiave con `source` e `rule` presi dal motore (getActiveRules), non dalla regola grezza:
    // se le due differissero, la migrazione non scatterebbe mai su una scheda vera
    it.each([
        ['Kijimuna Gnome', 'kijimuna-gnome:swim', 'swim'],
        ['Swimming Animal', 'swimming-animal:aquatic', 'swim'],
        ['Swimming Animal', 'swimming-animal:water-dwelling', 'swim'],
        ['Swimming Animal', 'swimming-animal:water-dwelling', 'land'],
    ])('%s, %s (%s): la chiave è quella che il motore dà alla regola', (name, option, selector) => {
        const fromEngine = getActiveRules(oldSheet(name, [])).find(ar => ar.source.kind === 'heritage' && ar.rule.key === 'BaseSpeed'
            && ar.rule.selector === selector && JSON.stringify(ar.rule.predicate) === JSON.stringify([option]))!;
        expect(rowKey(name, option, selector)).toBe(manualRuleKey(fromEngine.source, fromEngine.rule));
    });

    it('Gnomo Kijimuna: la spunta diventa la scelta «nuoto» e la Velocità resta', () => {
        const key = rowKey('Kijimuna Gnome', 'kijimuna-gnome:swim', 'swim');
        const loaded = prepareStoredCharacter(oldSheet('Kijimuna Gnome', [key, 'self:effect:raise-a-shield']));
        expect(loaded.heritageChoices).toEqual({ kijimunaGnome: 'swim' });
        expect(loaded.speed.swim).toBe(15);
        // la spunta e' consumata (se no tornerebbe a decidere la scelta), le altre restano
        expect(loaded.activeToggles).toEqual(['self:effect:raise-a-shield']);
    });

    it('Animale Nuotatore: «legato all’acqua» con una o entrambe le righe, «acquatico» con la sua', () => {
        const land = rowKey('Swimming Animal', 'swimming-animal:water-dwelling', 'land');
        const swim = rowKey('Swimming Animal', 'swimming-animal:water-dwelling', 'swim');
        for (const toggles of [[land], [swim], [swim, land]]) {
            const loaded = prepareStoredCharacter(oldSheet('Swimming Animal', toggles));
            expect(loaded.heritageChoices, toggles.join()).toEqual({ swimmingAnimal: 'water-dwelling' });
            expect(loaded.speed).toMatchObject({ land: 20, swim: 20 });
        }
        const aquatic = prepareStoredCharacter(oldSheet('Swimming Animal', [rowKey('Swimming Animal', 'swimming-animal:aquatic', 'swim')]));
        expect(aquatic.heritageChoices).toEqual({ swimmingAnimal: 'aquatic' });
        expect(aquatic.speed.swim).toBe(30);
    });

    it('spuntate le righe di due scelte diverse, vince la scelta con più righe', () => {
        const toggles = [rowKey('Swimming Animal', 'swimming-animal:aquatic', 'swim'), rowKey('Swimming Animal', 'swimming-animal:water-dwelling', 'land'), rowKey('Swimming Animal', 'swimming-animal:water-dwelling', 'swim')];
        expect(migrateCharacter(oldSheet('Swimming Animal', toggles)).heritageChoices).toEqual({ swimmingAnimal: 'water-dwelling' });
    });

    it('una scelta già fatta non cambia; senza spunta non se ne inventa una', () => {
        const key = rowKey('Kijimuna Gnome', 'kijimuna-gnome:swim', 'swim');
        const chosen = migrateCharacter(oldSheet('Kijimuna Gnome', [key], { heritageChoices: { kijimunaGnome: 'climb' } }));
        expect(chosen.heritageChoices).toEqual({ kijimunaGnome: 'climb' });
        expect(chosen.activeToggles).toEqual([key]);
        expect(migrateCharacter(oldSheet('Kijimuna Gnome', [])).heritageChoices ?? {}).toEqual({});
    });

    it('la spunta di un altro retaggio non conta, e migrare due volte non cambia nulla', () => {
        const key = rowKey('Kijimuna Gnome', 'kijimuna-gnome:swim', 'swim');
        expect(migrateCharacter(oldSheet('Swimming Animal', [key])).heritageChoices ?? {}).toEqual({});
        const once = migrateCharacter(oldSheet('Kijimuna Gnome', [key]));
        expect(migrateCharacter(once)).toEqual(once);
    });
});
