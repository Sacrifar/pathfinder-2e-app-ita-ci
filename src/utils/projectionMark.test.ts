/**
 * Dual Class: le finestre di classe della seconda classe lavorano sulla proiezione e ricalcolano quello che cambiano, come per il
 * personaggio (CharacterChoiceModal fa recalculateCharacter({ ...character, ...patch })). Ricalcolata come un personaggio, la
 * proiezione (classi scambiate) ricostruiva concessi e blocchi della classe sbagliata, e la riscrittura li portava al personaggio:
 * spariva il Domain Initiate della seconda classe, cambiava il blocco della prima. La proiezione e' marcata e il ricalcolo la
 * restituisce com'e'; la riscrittura toglie il marcatore e tiene il potenziamento di classe della prima classe.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { applySecondaryClassModalUpdate, applySecondaryClassViewUpdate, secondaryClassModalView, secondaryClassView } from './secondaryClassView';
import { withPsychicMindBoost } from './psychicKeyBoost';
import { isProjection } from './projectionMark';
import { CLOISTERED_DOMAIN_GRANT, DOMAINS } from './clericDomainSystem';
import { addSpellToSpellbook, getSpellMasteryChoices, setSpellMasteryChoice, SPELL_MASTERY_SLUG } from './wizardSpellbook';
import { getSpells } from '../data/pf2e-loader';

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: true }, ...extra,
    }));
}

/** Il giro di una finestra della seconda classe: proiezione, modifica ricalcolata dentro la finestra, riscrittura, ricalcolo dell'host */
const throughModal = (c: Character, patch: (view: Character) => Partial<Character> = () => ({})) => {
    const view = secondaryClassModalView(c)!;
    return recalculateCharacter(applySecondaryClassModalUpdate(c, recalculateCharacter({ ...view, ...patch(view) })));
};

describe('Dual Class: la proiezione della seconda classe non si ricalcola come un personaggio', () => {
    const cases: Array<[string, string, Partial<Character>]> = [
        ['Fighter', 'Cleric', { secondaryClassSpecializationId: 'doctrine_cloistered' }],
        ['Wizard', 'Sorcerer', { secondaryClassSpecializationId: 'bloodline_angelic' }],
        ['Bard', 'Fighter', {}],
        ['Fighter', 'Bard', { secondaryClassSpecializationId: 'muse_maestro' }],
        ['Cleric', 'Druid', {}],
        ['Fighter', 'Psychic', {}],
    ];
    for (const [first, second, extra] of cases) {
        it(`${first} + ${second}: una finestra che non cambia nulla lascia il personaggio identico`, () => {
            const c = dual(first, second, 5, extra);
            expect(throughModal(c)).toEqual(c);
        });
    }

    it('Guerriero + Chierico claustrale: il Domain Initiate concesso alla seconda classe resta', () => {
        const c = dual('Fighter', 'Cleric', 5, { secondaryClassSpecializationId: 'doctrine_cloistered' });
        expect(c.feats.some(f => f.featId === 'domain-initiate' && f.grantedBy === 'second-class:doctrine:cloistered')).toBe(true);
        expect(throughModal(c).feats).toEqual(c.feats);
    });

    it('Chierico claustrale + Mago (A1 della revisione #633): Spell Mastery dalla finestra del Mago non toglie il dominio della prima classe', () => {
        const base = dual('Cleric', 'Wizard', 20, { classSpecializationId: 'doctrine_cloistered' });
        const domain = Object.keys(DOMAINS)[0];
        const c = recalculateCharacter({
            ...base,
            feats: [
                ...base.feats.map(f => f.grantedBy === CLOISTERED_DOMAIN_GRANT ? { ...f, choices: [domain] } : f),
                { featId: SPELL_MASTERY_SLUG, level: 20, source: 'class' as const, slotType: 'class' as const },
            ],
        });
        const initiate = c.feats.find(f => f.grantedBy === CLOISTERED_DOMAIN_GRANT);
        expect(initiate?.choices).toEqual([domain]);
        const spell = getSpells().find(s => s.name === 'Fireball')!;
        // la modifica della finestra vera del Mago (handleMasteryPick: setSpellMasteryChoice), con l'incantesimo prima messo nel libro
        const after = throughModal(c, view => setSpellMasteryChoice(addSpellToSpellbook(view, spell.id, spell.rank), spell.id));
        expect(getSpellMasteryChoices(after)).toEqual([spell.id]);
        expect(after.classId).toBe(c.classId);
        expect(after.secondaryClassId).toBe(c.secondaryClassId);
        expect(after.feats.filter(f => f.grantedBy === CLOISTERED_DOMAIN_GRANT)).toEqual([initiate]);
    });

    it('Guerriero + Psichico: la mente scelta nella finestra dello Psichico vale per lo Psichico, il potenziamento di classe resta del Guerriero', () => {
        const c = dual('Fighter', 'Psychic', 5);
        const after = throughModal(c, view => ({
            psychicSubconsciousMind: 'emotional-acceptance', abilityBoosts: withPsychicMindBoost(view, 'emotional-acceptance'),
        }));
        expect(after.psychicSubconsciousMind).toBe('emotional-acceptance');
        expect(after.secondarySpellcasting?.keyAbility).toBe('cha');
        expect(after.abilityBoosts).toEqual(c.abilityBoosts);
    });

    it('il marcatore resta sulla proiezione e non arriva al personaggio riscritto (ne\' al salvataggio)', () => {
        const c = dual('Fighter', 'Wizard', 3);
        const view = secondaryClassView(c)!;
        expect(isProjection(view)).toBe(true);
        expect(isProjection(secondaryClassModalView(dual('Bard', 'Fighter', 3))!)).toBe(true);
        expect(isProjection({ ...view, level: 4 })).toBe(true);
        expect(recalculateCharacter(view)).toBe(view);
        expect(isProjection(JSON.parse(JSON.stringify(view)))).toBe(false);
        const written = applySecondaryClassViewUpdate(c, view);
        expect(isProjection(written)).toBe(false);
        expect(Object.getOwnPropertySymbols(written)).toEqual([]);
        expect(isProjection(applySecondaryClassModalUpdate(dual('Bard', 'Fighter', 3), secondaryClassModalView(dual('Bard', 'Fighter', 3))!))).toBe(false);
        // il personaggio riscritto si ricalcola davvero
        expect(recalculateCharacter({ ...written, level: 5 }).secondarySpellcasting).not.toEqual(c.secondarySpellcasting);
        expect(isProjection(c)).toBe(false);
    });
});
