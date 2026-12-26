import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getArchetypeFeatFocusGrants, getArchetypeFeatFocusSpellIds, getArchetypeFeatFocusPoints } from './archetypeSpellFeats';
import { ARCHETYPE_SPELL_PICKS, ARCHETYPE_SPELL_PICK_FLAG } from './archetypeSpellPicks';
import { parseFeatChoices } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { calculateMaxFocusPoints } from './focusCalculator';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellName = (id: string | undefined) => getSpells().find(s => s.id === id)?.name;
const cf = (name: string, level: number, spell?: string) => ({
    featId: feat(name).id, level, source: 'class', ...(spell ? { choiceMap: { [`${feat(name).id}_${ARCHETYPE_SPELL_PICK_FLAG}_0`]: spell } } : {}),
});
const mk = (level: number, feats: unknown[]) => ({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, feats,
}) as unknown as Character;

describe('talenti archetipo con incantesimo di focalizzazione scelto sul talento (B9, E2)', () => {
    it('ogni talento esiste, e un talento archetipo e offre la scelta tra i suoi incantesimi', () => {
        for (const [name, spells] of Object.entries(ARCHETYPE_SPELL_PICKS)) {
            const f = feat(name);
            expect(f, name).toBeTruthy();
            expect(f.traits).toContain('archetype');
            const choice = parseFeatChoices(f).find(c => c.flag === ARCHETYPE_SPELL_PICK_FLAG);
            expect(choice?.options?.map(o => o.value), name).toEqual(spells);
            // ogni incantesimo e un incantesimo di focalizzazione reale
            for (const s of spells) expect(getSpells().find(x => x.name === s), `${name}: ${s}`).toBeTruthy();
        }
    });

    it('Hallowed Initiate: scegli Call of the Grave, +1 punto focus; preso due volte con l\'altro incantesimo +2', () => {
        const one = mk(4, [cf('Hallowed Necromancer Dedication', 2), cf('Hallowed Initiate', 4, 'Call of the Grave')]);
        expect(getArchetypeFeatFocusSpellIds(one).map(spellName)).toEqual(['Call of the Grave']);
        expect(getArchetypeFeatFocusPoints(one, 0)).toBe(1);
        const two = mk(8, [cf('Hallowed Necromancer Dedication', 2), cf('Hallowed Initiate', 4, 'Call of the Grave'), cf('Hallowed Initiate', 8, "Death's Call")]);
        expect(getArchetypeFeatFocusSpellIds(two).map(spellName)).toEqual(['Call of the Grave', "Death's Call"]);
        expect(getArchetypeFeatFocusPoints(two, 0)).toBe(2);
    });

    it('senza scelta nessun incantesimo e nessun punto; sopra il livello il talento e ignorato ma resta', () => {
        expect(getArchetypeFeatFocusGrants(mk(6, [cf('Reanimator Dedication', 2), cf('Deathly Secrets', 6)])).map(g => g.spellId)).toEqual([undefined]);
        expect(getArchetypeFeatFocusPoints(mk(6, [cf('Reanimator Dedication', 2), cf('Deathly Secrets', 6)]), 0)).toBe(0);
        const ch = recalculateCharacter(mk(10, [cf('Reanimator Dedication', 2), cf('Deathly Secrets', 6, 'Eyes of the Dead'), cf('Greater Deathly Secrets', 10, 'Grasping Grave')]));
        expect(ch.spellcasting?.focusPool?.max).toBe(2);
        const low = recalculateCharacter({ ...ch, level: 6 });
        expect(chosenFeats(low.feats)).toHaveLength(3);
        expect(low.spellcasting?.focusPool?.max).toBe(1);
        expect(calculateMaxFocusPoints(recalculateCharacter({ ...low, level: 10 }))).toBe(2);
    });

    it('Wyldsinger e Primal Guardian: un punto per incantesimo (Player Core p. 298), tradizione primal', () => {
        const ch = recalculateCharacter(mk(8, [cf('Wylderheart Dedication', 2), cf('Wyldsinger', 4, 'Valiant Anthem'), cf('Primal Guardian', 8, 'Vicious Howl')]));
        expect(ch.spellcasting?.focusPool?.max).toBe(2);
        expect(ch.spellcasting?.focusSpells?.map(spellName)).toEqual(expect.arrayContaining(['Valiant Anthem', 'Vicious Howl']));
        expect(ch.spellcasting?.tradition).toBe('primal');
    });

    it('talenti a incantesimo fisso: Master of the Dead, Immortal Lightness e Achaekek\'s Grip danno il loro punto anche a una riserva che c\'è', () => {
        const master = mk(12, [cf('Reanimator Dedication', 2), cf('Master of the Dead', 12)]);
        expect(getArchetypeFeatFocusSpellIds(master).map(spellName)).toEqual(['Shambling Horror']);
        expect(getArchetypeFeatFocusPoints(master, 0)).toBe(1);
        expect(getArchetypeFeatFocusSpellIds(mk(8, [cf('Red Mantis Assassin Dedication', 2), cf("Achaekek's Grip", 8)])).map(spellName)).toEqual(["Achaekek's Clutch"]);
        expect(getArchetypeFeatFocusPoints(mk(4, [cf('Cultivator Dedication', 2), cf('Immortal Lightness', 4)]), 0)).toBe(1);
        expect(getArchetypeFeatFocusPoints(mk(4, [cf('Cultivator Dedication', 2), cf('Immortal Lightness', 4)]), 1)).toBe(1);
    });
});
