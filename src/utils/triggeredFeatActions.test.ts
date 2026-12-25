/**
 * Talenti con un innesco che i dati di Foundry segnano «passive» e che nel libro hanno il simbolo di reazione o di azione gratuita
 * (`fixKnownFeatActionType`, errataSystem.ts): compaiono una volta sola fra le azioni, col costo giusto.
 */
import { describe, expect, it } from 'vitest';
import { getAncestries, getFeatById, getHeritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { getCharacterActions } from './characterActions';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';

type Case = { rawId: string; slug: string; name: string; level: number; dedication?: string; className?: string; ancestry?: string };

const REACTIONS: Case[] = [
    { rawId: 'ZPJbjH5XCp39TVu7', slug: "ragdya's-dance", name: "Ragdya's Dance", level: 9, ancestry: 'Vanara' },
    { rawId: '8d3QxoKmqSkB9Mcj', slug: "endure-death's-touch", name: "Endure Death's Touch", level: 10, dedication: 'knight-vigilant-dedication' },
    { rawId: 'q9ssy4PN38l0930m', slug: 'defy-chains', name: 'Defy Chains', level: 14, dedication: 'nidalese-horselord-dedication' },
    { rawId: '49TMxb8OA1Pp7AiF', slug: "scholar's-hunch", name: "Scholar's Hunch", level: 8, dedication: 'oatia-skysage-dedication' },
    { rawId: 'moJh856BHCXtPCJm', slug: 'soul-oubliette', name: 'Soul Oubliette', level: 20, dedication: 'splinter-of-finality-dedication' },
    { rawId: 'mdc30s4CuxR7HL3k', slug: 'not-this-time', name: 'Not This Time', level: 18, dedication: 'timewracked-dedication' },
    { rawId: 'xduV7Kyoi5OWvMEK', slug: "we're-on-the-list", name: "We're on the List", level: 3, dedication: 'alter-ego-dedication' },
];
const FREE: Case[] = [
    { rawId: 'IyWtJ1KSd6TTvfYQ', slug: 'momentary-respite', name: 'Momentary Respite', level: 16, dedication: 'heroic-scion-dedication' },
    { rawId: 'dwloLQzWgwjJWzXt', slug: 'banishing-blow', name: 'Banishing Blow', level: 20, className: 'Champion' },
];
// Senza simbolo d'azione nel libro, benche' il testo abbia un «Trigger» (Demolition Charge: attivita' di 1 minuto)
const PASSIVE: Case[] = [
    { rawId: '7YvOqcdp9Z0RALMp', slug: 'shadow-self', name: 'Shadow Self', level: 17, ancestry: 'Halfling' },
    { rawId: '2jy4uh04yz0ezz6Q', slug: 'reanimating-spark', name: 'Reanimating Spark', level: 13, ancestry: 'Poppet' },
    { rawId: 'tUAFOayp0DAaJDq4', slug: 'agent-of-all-holds', name: 'Agent of all Holds', level: 2, dedication: 'tattooed-historian-dedication' },
    { rawId: 'SmePERlF5BZl6cTo', slug: 'blessed-medicine', name: 'Blessed Medicine', level: 4, dedication: 'undead-slayer-dedication' },
    { rawId: 'KCwXj3y7Nm4e3NbI', slug: 'demolition-charge', name: 'Demolition Charge', level: 2, className: 'Alchemist' },
];

const build = (test: Case, featId: string): Character => {
    const ancestry = test.ancestry ? getAncestries().find(a => a.name === test.ancestry)! : undefined;
    const category = getFeatById(test.rawId)!.category;
    return recalculateCharacter({
        ...createEmptyCharacter(), level: test.level, classId: getClassIdByName(test.className ?? 'Fighter')!,
        ...(ancestry ? { ancestryId: ancestry.id, heritageId: getHeritages().find(h => h.ancestrySlug === ancestry.name.toLowerCase())?.id } : {}),
        feats: [
            ...(test.dedication ? [{ featId: test.dedication, level: 2, source: 'class' as const }] : []),
            { featId, level: test.level, source: category as 'class' },
        ],
    } as Character);
};
const listed = (c: Character, test: Case, language = 'en') => getCharacterActions(c, language).filter(a => a.id === `feat-${test.slug}` || a.name === test.name);

describe.each([['reaction', REACTIONS], ['free', FREE]] as const)('talenti a innesco con costo «%s»', (cost, cases) => {
    it.each(cases)('$name: una volta sola, con slug e _id, riaperto e su e giù di livello', test => {
        for (const featId of [test.slug, test.rawId]) {
            const c = build(test, featId);
            for (const sheet of [c, prepareStoredCharacter(c)]) {
                expect(listed(sheet, test)).toMatchObject([{ cost, name: test.name }]);
                expect(listed(sheet, test, 'it')).toHaveLength(1);
            }
            const low = recalculateCharacter({ ...c, level: test.level - 1 });
            expect(listed(low, test)).toEqual([]);
            expect(listed(recalculateCharacter({ ...low, level: test.level }), test)).toHaveLength(1);
        }
    });
});

it.each(PASSIVE)('$name resta senza riga: nel libro non ha un simbolo d’azione', test => {
    expect(getFeatById(test.rawId)!.actionType).toBe('passive');
    for (const featId of [test.slug, test.rawId]) expect(listed(build(test, featId), test)).toEqual([]);
});
