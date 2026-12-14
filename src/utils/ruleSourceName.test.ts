/**
 * Lotto F2: il nome della fonte di una regola nella lingua della scheda (talento, patrimonio, oggetto, effetto, capacita' di classe).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getArmor, getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { getEffectLibrary, effectNameIt } from '../data/effectLibrary';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { armorRuneRules } from '../data/armorRuneEffects';
import { persistentRecoveryDC } from './persistentRecovery';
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

    it('runa dell\'armatura: il nome italiano della runa (id «armatura#rune:runa», che non e\' un oggetto)', () => {
        const runes = Object.values(ARMOR_PROPERTY_RUNES).filter(r => armorRuneRules(r.id).length > 0);
        expect(runes.map(r => r.id)).toContain('quenching');
        for (const rune of runes) {
            expect(localizedRuleSourceName({ kind: 'item', id: `leather-armor#rune:${rune.id}`, name: rune.name }, 'it'), rune.id).toBe(rune.nameIt);
        }
        expect(localizedRuleSourceName({ kind: 'item', id: 'leather-armor#rune:quenching', name: 'Quenching' }, 'it')).toBe('Estinzione');
    });

    it('condizione Danni Persistenti: la runa Estinzione indossata e\' nominata in italiano (QA n264)', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const character = {
            ...createEmptyCharacter(), level: 10, equippedArmor: armor.id,
            equipment: [{ id: armor.id, name: armor.name, quantity: 1, worn: true, invested: true, runes: { potencyRune: 1, propertyRunes: ['quenching'] } }],
        } as unknown as Character;
        const recovery = persistentRecoveryDC(character, 'fire');
        expect(recovery.dc).toBeLessThan(15);
        expect(recovery.sourceRefs.map(s => localizedRuleSourceName(s, 'it', character))).toEqual(['Estinzione']);
    });

    it('privilegio di stirpe (id «ancestry-feature:…»): il suo nome italiano, anche con il suffisso della regola', () => {
        expect(localizedRuleSourceName({ kind: 'ancestry', id: 'ancestry-feature:flammable', name: 'Flammable' }, 'it')).toBe('Infiammabile');
        expect(localizedRuleSourceName({ kind: 'ancestry', id: 'ancestry-feature:fangs:strike', name: 'Fangs' }, 'it')).toBe('Zanne');
    });

    it('combattimento acquatico, che non e\' un effetto della libreria: nome italiano', () => {
        expect(localizedRuleSourceName({ kind: 'effect', id: 'aquatic-combat', name: 'Aquatic Combat' }, 'it')).toBe('Combattimento Acquatico');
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
