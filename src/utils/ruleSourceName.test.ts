/**
 * Lotto F2: il nome della fonte di una regola nella lingua della scheda (talento, patrimonio, oggetto, effetto, capacita' di classe).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { getEffectLibrary, effectNameIt } from '../data/effectLibrary';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { localizedRuleSourceName } from './ruleSourceName';

describe('localizedRuleSourceName', () => {
    it('in inglese sempre il nome della fonte', () => {
        expect(localizedRuleSourceName({ kind: 'feat', id: 'x', name: 'Fire Savvy' }, 'en')).toBe('Fire Savvy');
    });

    it('talento: nome italiano del talento (id come slug e come _id), inglese se manca', () => {
        const f = getFeats().find(x => x.name === 'Fire Savvy')!;
        const expected = f.nameIt || f.name;
        expect(localizedRuleSourceName({ kind: 'feat', id: f.id, name: f.name }, 'it')).toBe(expected);
        expect(localizedRuleSourceName({ kind: 'feat', id: f.rawId || f.id, name: f.name }, 'it')).toBe(expected);
        expect(localizedRuleSourceName({ kind: 'feat', id: 'inesistente', name: 'Nome Inglese' }, 'it')).toBe('Nome Inglese');
    });

    it('patrimonio e oggetto', () => {
        const h = getHeritages().find(x => x.name === 'Steelskin Hobgoblin')!;
        expect(localizedRuleSourceName({ kind: 'heritage', id: h.id, name: h.name }, 'it')).toBe((h as { nameIt?: string }).nameIt || h.name);
        const g = getGear().find(x => x.name === 'Phantom Shroud')!;
        expect(localizedRuleSourceName({ kind: 'item', id: g.id, name: g.name }, 'it')).toBe(g.nameIt || g.name);
    });

    it('capacita\' di classe: il nome italiano se esiste', () => {
        const name = 'Rage';
        expect(localizedRuleSourceName({ kind: 'classFeature', id: 'x', name }, 'it')).toBe(getClassFeatureNameIt(name) || name);
    });

    it('effetto attivo: il nome italiano dell\'effetto, trovato con l\'id dell\'istanza', () => {
        const def = getEffectLibrary().find(e => effectNameIt(e) && effectNameIt(e) !== e.name)!;
        expect(def).toBeDefined();
        const character = { ...createEmptyCharacter(), activeEffects: [{ id: 'inst-1', effectId: def.id }] } as unknown as Character;
        expect(localizedRuleSourceName({ kind: 'effect', id: 'inst-1', name: def.name }, 'it', character)).toBe(effectNameIt(def) || def.name);
        // senza il personaggio o con un id sconosciuto resta il nome della fonte
        expect(localizedRuleSourceName({ kind: 'effect', id: 'inst-1', name: def.name }, 'it')).toBe(def.name);
    });

    it('Cauterize Wounds (Spell Effect) non e\' nella libreria degli effetti dell\'app: la sua regola di recupero non e\' mai attiva, nessuna fonte da nominare', () => {
        expect(getEffectLibrary().some(e => /cauterize wounds/i.test(e.name))).toBe(false);
    });
});
