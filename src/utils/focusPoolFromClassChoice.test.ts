/**
 * Player Core p. 298: "You automatically gain a focus pool the first time you gain an ability that gives you a focus spell".
 * A class whose first focus spell comes from a choice (domain, order, bloodline, mystery, hybrid study, apparition) has no pool
 * until the choice is made; the Witch's Hex Spells hex is a class feature, so her pool is there before the patron.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getSpellIdByName } from './magusSpellcasting';

function build(className: string, extra: Partial<Character> = {}, level = 1): Character {
    const c = createEmptyCharacter();
    c.level = level;
    c.classId = getClassIdByName(className)!;
    return recalculateCharacter(initializeSpellcastingForClass({ ...c, ...extra }));
}
const pool = (c: Character) => c.spellcasting?.focusPool?.max ?? 0;
const focus = (c: Character) => c.spellcasting?.focusSpells ?? [];

const CASES: Array<{ cls: string; choice: Partial<Character>; spell: string }> = [
    { cls: 'Cleric', choice: { feats: [{ featId: 'hT4INKGtly4QY8KN', level: 1, source: 'class', choices: ['fire'] }] as Character['feats'] }, spell: 'Fire Ray' },
    { cls: 'Druid', choice: { classSpecializationId: 'order_storm' }, spell: 'Tempest Surge' },
    { cls: 'Sorcerer', choice: { classSpecializationId: 'bloodline_draconic' }, spell: 'Flurry of Claws' },
    { cls: 'Oracle', choice: { classSpecializationId: 'mystery_flames' }, spell: 'Incendiary Aura' },
    { cls: 'Magus', choice: { classSpecializationId: '9CC5Ek0Mq768Lhgx' }, spell: 'Sky Laughs at Waves' },
    // the primary among the attuned apparitions, as the Animist modal saves it (the vessel spell is read with getActivePrimaryApparition)
    { cls: 'Animist', choice: { animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'], primaryApparition: 'crafter-in-the-vault' } as Character['animistApparitions'] }, spell: '' },
];

describe('Riserva di Focalizzazione: nasce con il primo incantesimo di focalizzazione della classe', () => {
    for (const { cls, choice, spell } of CASES) {
        it(`${cls}: senza la scelta nessuna Riserva; con la scelta 1 punto e l'incantesimo`, () => {
            const without = build(cls);
            expect(pool(without), cls).toBe(0);
            const withChoice = build(cls, choice);
            expect(pool(withChoice), cls).toBe(1);
            expect(focus(withChoice).length, cls).toBeGreaterThan(0);
            if (spell) expect(focus(withChoice), cls).toContain(getSpellIdByName(spell));
        });
    }

    it('Strega: Hex Spells è un privilegio di classe, quindi Riserva 1 e Patron\'s Puppet anche senza patrono', () => {
        const witch = build('Witch');
        expect(pool(witch)).toBe(1);
        expect(focus(witch)).toContain(getSpellIdByName("Patron's Puppet"));
    });

    it('Animista senza apparizione principale: niente punti nemmeno dalla terza apparizione (7)', () => {
        expect(pool(build('Animist', {}, 7))).toBe(0);
    });

    it('Bardo: l\'incantesimo viene con la classe, Riserva 1 senza scelte', () => {
        expect(pool(build('Bard'))).toBe(1);
    });

    // Player Core «Devotion Spells»: i punti sono quanti gli incantesimi di focalizzazione (QA #662-4 / F-10)
    it('Campione: la Riserva nasce con l\'incantesimo di devozione (divinità del canale o Scudi dello Spirito), non con la sola classe', () => {
        expect(pool(build('Champion'))).toBe(0);
        expect(pool(build('Champion', { championDevotionChoice: 'shields' }))).toBe(1);
        expect(pool(build('Champion', { deityId: getDeities().find(d => d.font === 'heal')!.id }))).toBe(1);
    });
});
