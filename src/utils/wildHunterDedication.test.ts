import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';

// Wild Hunter Dedication (Feybound, 8.7.0): the Foundry rules are empty although the text grants Fey, darkvision and
// the Additional Lore feat for Hunting Lore.
const fighter = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 }) as Character;
const takeDedication = (ch: Character): Character => {
    const f = getFeats().find(x => x.name === 'Wild Hunter Dedication')!;
    return recalculateCharacter(applyFeatSelection(ch, { feat: f, source: 'class', slotType: 'class', level: 8, grantedItems: parseGrantedItems(f) }, 0)!);
};

describe('Wild Hunter Dedication', () => {
    it('concede Additional Lore per Hunting Lore, senza chiedere nulla', () => {
        const ch = takeDedication(fighter());
        const child = ch.feats.find(f => f.featId === 'additional-lore' && f.source === 'bonus');
        expect(child?.choices?.[0]?.replace(/ Lore$/i, '')).toBe('Hunting');
        expect(ch.skills.find(s => s.name === 'Hunting Lore')?.proficiency).not.toBe('untrained');
        const childIndex = ch.feats.indexOf(child!);
        expect(getFeatPlanChoices(ch, { language: 'en', t: k => k, getName: e => e.name }).filter(s => s.id.startsWith(`feat-${childIndex}-`))).toEqual([]);
    });

    // The text has no «if you were already trained» sentence (Feybound p. 30)
    it('con la Lore di caccia già addestrata non apre nessuna scelta', () => {
        const known = { ...fighter(), feats: [{ featId: 'additional-lore', level: 2, source: 'skill', slotType: 'skill', choices: ['Hunting Lore'] }] } as Character;
        const ch = takeDedication(recalculateCharacter(known));
        const at = ch.feats.findIndex(f => f.featId === getFeats().find(x => x.name === 'Wild Hunter Dedication')!.rawId);
        expect(at).toBeGreaterThanOrEqual(0);
        expect(getFeatPlanChoices(ch, { language: 'en', t: k => k, getName: e => e.name }).filter(s => s.parentId === `feat-${at}`)).toEqual([]);
    });

    it('concede darkvision e la lingua Fey', () => {
        const ch = takeDedication(fighter());
        expect((ch.senses ?? []).map(s => s.toLowerCase())).toContain('darkvision');
        expect(JSON.stringify(ch.languages).toLowerCase()).toContain('fey');
    });

    it('senza il talento non concede nulla', () => {
        const ch = recalculateCharacter(fighter());
        expect(ch.skills.find(s => s.name === 'Hunting Lore')).toBeUndefined();
        expect((ch.senses ?? []).map(s => s.toLowerCase())).not.toContain('darkvision');
    });
});
