import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { createEmptyCharacter, type Character, type RestrictedSlot } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { processClassSpellExtras } from './classSpellExtras';
import { slugifySpellName } from './psychicAmps';
import { PSYCHIC_CONSCIOUS_MINDS } from './psychicConsciousMind';
import { restrictedSpellLabel } from './restrictedSpellLabel';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getSpellByStoredId } from './spellSlug';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

/** Gli slot costruiti dai produttori veri (non scritti a mano) danno davvero le righe: stesso risolutore del pannello Incantesimi */
const rowsOf = (c: Character, slot: RestrictedSlot) => getRestrictedSlotSpells(c, slot, getSpellByStoredId).map(s => s.name);
const slotsOf = (c: Character, source: RestrictedSlot['source']) => (c.spellcasting?.restrictedSlots ?? []).filter(s => s.source === source);

describe('righe degli slot ristretti su personaggi veri', () => {
    it('Psichico: ogni slot di Conscious Spell Specialization di ogni mente ha la sua riga', () => {
        for (const mind of PSYCHIC_CONSCIOUS_MINDS) {
            let c = { ...createEmptyCharacter(), classId: getClassIdByName('Psychic')!, level: 14, psychicConsciousMind: mind.id,
                feats: [{ featId: 'conscious-spell-specialization', level: 14, source: 'class' }] } as unknown as Character;
            c = recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
            const slots = slotsOf(c, 'conscious-spell-specialization');
            expect(slots.map(s => s.rank), mind.id).toEqual([1, 2, 3, 4]);
            const granted = Object.values(mind.grantedSpells) as string[]; // level1, level2…: il primo è di rango 1
            for (const slot of slots) expect(rowsOf(c, slot), `${mind.id} rango ${slot.rank}`).toContain(granted[slot.rank - 1]);
        }
    });

    it('uno slug senza apostrofo (come lo scrive lo Psichico) trova l\'incantesimo, riga ed etichetta', () => {
        const spell = getSpells().find(s => s.name.includes('\'') && s.rank === 1)!;
        const slot: RestrictedSlot = { source: 'divine-font', rank: 1, max: 1, used: 0, allowed: [slugifySpellName(spell.name)] };
        expect(rowsOf(createEmptyCharacter(), slot)).toEqual([spell.name]);
        expect(restrictedSpellLabel(slot.allowed[0], key => key, 'en')).toBe(spell.name);
    });

    it('Oracolo con un mistero: Gifted Power ha le righe degli incantesimi del mistero', () => {
        const classId = getClassIdByName('Oracle')!;
        const spellSlots = Object.fromEntries(Object.entries(calculateSpellSlots(classId, 6)).map(([r, d]) => [r, { max: d.max, used: 0 }]));
        const c = processClassSpellExtras({
            ...createEmptyCharacter(), classId, level: 6, classSpecializationId: 'mystery_flames',
            feats: [{ featId: 'gifted-power', level: 6, source: 'class' }],
            spellcasting: { spellcastingType: 'spontaneous', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', knownSpells: [], spellSlots, focusSpells: [] },
        } as unknown as Character);
        const [slot] = slotsOf(c, 'oracle-gifted-power');
        // i trucchetti del mistero non occupano slot: una riga per ogni altro incantesimo ammesso
        const ranked = slot.allowed.filter(id => (getSpellByStoredId(id)?.rank ?? 0) > 0);
        expect(ranked.length).toBeGreaterThan(0);
        expect(rowsOf(c, slot).length).toBe(ranked.length);
    });
});
