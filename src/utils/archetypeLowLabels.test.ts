import { describe, it, expect } from 'vitest';
import { localizePrerequisite } from './spellText';
import { localizeTrait } from './traitLabel';
import { localizeDefenseType } from './defenseTypeLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (enDict as Record<string, string>)[k] ?? k;

describe('Etichette IT rimaste in inglese (E4b)', () => {
    it('prerequisito con piu\' caratteristiche ("Intelligence, Wisdom or Charisma +2")', () => {
        expect(localizePrerequisite('Intelligence, Wisdom or Charisma +2', 'it')).toBe('Intelligenza, Saggezza o Carisma +2');
        expect(localizePrerequisite('Strength or Dexterity +3', 'it')).toBe('Forza o Destrezza +3');
        expect(localizePrerequisite('Wisdom +2', 'it')).toBe('Saggezza +2');
        expect(localizePrerequisite('Intelligence, Wisdom or Charisma +2', 'en')).toBe('Intelligence, Wisdom or Charisma +2');
    });
    it('tratto Destiny', () => {
        expect(localizeTrait('destiny', 'it', tIt)).toBe('Destino');
    });
    it('eccezione "ghost-touch" della Resistenza Fantasma', () => {
        expect(localizeDefenseType('ghost-touch', tIt, 'it')).toBe('Tocco Spettrale');
        expect(localizeDefenseType('ghost-touch', tEn, 'en')).toBe('Ghost touch');
    });
    it('"Danni fisici da aberrazione / melma": plurale e minuscole (Scholarly Defense)', () => {
        expect(localizeDefenseType('physical damage from aberration/ooze', tIt, 'it')).toBe('Danni fisici da aberrazione / melma');
    });
});
