// L'incantesimo Heal in italiano si chiama «Guarigione» (spells.it.json, docs/GLOSSARIO-IT.md), non «Cura»: anche nei promemoria
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClericFeatReminders } from './clericReminders';
import { DRUID_SPELLSHAPES } from './druidGaps';

const CURA = /(?<!\p{L})cura(?!\p{L})/iu;

describe('Heal nei promemoria si chiama «Guarigione»', () => {
    it('talenti del Chierico: Martire, Recupero eroico, Recupero difensivo, Rimediare', () => {
        const ids = ['martyr', 'heroic-recovery', 'defensive-recovery', 'remediate'];
        const character = {
            ...createEmptyCharacter(),
            level: 20,
            feats: ids.map(featId => ({ featId, level: 1, source: 'class' })),
        } as unknown as Character;
        const reminders = getClericFeatReminders(character);
        expect(reminders.map(r => r.id)).toEqual(ids);
        for (const reminder of reminders) {
            expect(reminder.textIt, reminder.id).toContain('Guarigione');
            expect(reminder.textIt, reminder.id).not.toMatch(CURA);
        }
    });

    it('Incantesimo Purificante del Druido', () => {
        const purifying = DRUID_SPELLSHAPES.find(s => s.id === 'purifying-spell')!;
        expect(purifying.reminderIt).toMatch(/^Guarigione su .*; Guarigione ottiene il tratto acqua\.$/);
    });
});
