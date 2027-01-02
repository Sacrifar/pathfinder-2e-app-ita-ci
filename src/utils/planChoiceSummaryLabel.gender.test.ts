import { describe, expect, it } from 'vitest';
import { notChosenKey } from './planChoiceSummaryLabel';

describe('«Non scelto/a» nei riepiloghi delle scelte', () => {
    it.each(['Pratica animistica', 'Fonte Divina', 'Armatura', 'Abilità', 'Abilità: da addestrato a esperto', 'Mente Cosciente', 'Tesi Arcana'])(
        '%s: femminile', label => expect(notChosenKey(label)).toBe('choice.notChosenFeminine'));

    it.each(['Implemento', 'Scuola Elementale: elemento', 'Teoria Magica Unificata: incantesimo extra di 1° rango', 'Mistero', 'Viaggio'])(
        '%s: maschile', label => expect(notChosenKey(label)).toBe('choice.notChosen'));
});
