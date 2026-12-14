import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { localizeSpellRange, localizeSpellArea, localizeSpellSave, localizeSpellDamage, localizeRankBadge, localizePrerequisite, localizeCastTime, localizeSpellDuration } from './spellText';

describe('spellText', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('leaves English untouched', () => {
        expect(localizeSpellRange('120 feet', 'en')).toBe('120 feet');
        expect(localizeSpellArea('20-foot burst', 'en')).toBe('20-foot burst');
        expect(localizeSpellDamage('6d6 fire', 'en')).toBe('6d6 fire');
        expect(localizeRankBadge(3, 'en')).toBe('Rank 3');
    });
    it('localizes Italian', () => {
        expect(localizeSpellRange('120 feet', 'it')).toBe('36 m');
        expect(localizeSpellRange('touch', 'it')).toBe('contatto');
        expect(localizeSpellArea('20-foot burst', 'it')).toBe('esplosione di 6 m');
        expect(localizeSpellSave('basic reflex', 'it')).toBe('Riflessi (base)');
        expect(localizeSpellDamage('6d6 fire + 1d4 persistent bleed', 'it')).toBe('6d6 fuoco + 1d4 sanguinamento persistente');
        expect(localizeRankBadge(3, 'it')).toBe('Rango 3');
        expect(localizeRankBadge(0, 'it')).toBe('Trucchetto');
        expect(localizePrerequisite('Charisma +3', 'it')).toBe('Carisma +3');
        expect(localizePrerequisite('trained in Acrobatics', 'it')).toBe('addestrato in Acrobazia');
        expect(localizePrerequisite('Some free text', 'it')).toBe('Some free text');
    });
    it('localizes narrative and special prerequisites (QA-M2 bug 2)', () => {
        const cases: Array<[string, string]> = [
            ['not a worshipper of Walkena', 'non adori Walkena'],
            ['Bright Lion Background', 'background Leone Splendente'],
            ["you're from Kyonin", 'provieni da Kyonin'],
            ['powerful fist or expert in unarmed attacks', "Pugno Possente o esperto negli attacchi senz'armi"],
            ['ability to cast focus spells', 'capacità di lanciare incantesimi di focalizzazione'],
            ['expert in any Lore skill', 'esperto in una qualsiasi abilità di Conoscenza'],
            ['any good alignment', 'qualsiasi allineamento buono'],
            ['any non-evil alignment', 'qualsiasi allineamento non malvagio'],
            ['Strength, Dexterity, or Constitution +2', 'Forza, Destrezza o Costituzione +2'],
            ['Strength, Dexterity, and Constitution +2', 'Forza, Destrezza e Costituzione +2'],
            ['Strength or Dexterity +3', 'Forza o Destrezza +3'],
            ['Intelligence, Wisdom or Charisma +2', 'Intelligenza, Saggezza o Carisma +2'],
        ];
        for (const [en, it] of cases) {
            expect(localizePrerequisite(en, 'it')).toBe(it);
            expect(localizePrerequisite(en, 'en')).toBe(en);
        }
    });
    it('SF2: «persistent» segue il tipo in italiano («2 fuoco persistente»), in inglese invariato', () => {
        expect(localizeSpellDamage('5d6 fire + 2 persistent fire', 'it')).toBe('5d6 fuoco + 2 fuoco persistente');
        expect(localizeSpellDamage('5d6 fire + 2 persistent', 'it')).toBe('5d6 fuoco + 2 persistente');
        expect(localizeSpellDamage('5d6 fire + 2 persistent fire', 'en')).toBe('5d6 fire + 2 persistent fire');
    });
    it('localizes cast time and duration', () => {
        expect(localizeCastTime('1 minute', 'en')).toBe('1 minute');
        expect(localizeCastTime('1 minute', 'it')).toBe('1 minuto');
        expect(localizeCastTime('10 minutes', 'it')).toBe('10 minuti');
        // SF2 B04: le azioni variabili («1 or 2») non restano con la «or» inglese
        expect(localizeCastTime('1 or 2', 'it')).toBe('1 o 2');
        expect(localizeCastTime('1 or 3', 'it')).toBe('1 o 3');
        expect(localizeCastTime('1 or 2 actions', 'it')).toBe('1 o 2 azioni');
        expect(localizeCastTime('1 or 2', 'en')).toBe('1 or 2');
        expect(localizeCastTime('1 to 3', 'it')).toBe('da 1 a 3');
        expect(localizeCastTime('2 to 2 rounds', 'it')).toBe('da 2 azioni a 2 round');
        expect(localizeCastTime('1 to 3 minutes', 'it')).toBe('da 1 a 3 minuti');
        expect(localizeCastTime('1 day', 'it')).toBe('1 giorno');
        expect(localizeCastTime('8 hours', 'it')).toBe('8 ore');
        expect(localizeSpellDuration('sustained up to 1 minute', 'it')).toBe('mantenuto fino a 1 minuto');
        expect(localizeSpellDuration('until your next daily preparations', 'it')).toBe('fino ai tuoi prossimi preparativi giornalieri');
        expect(localizeSpellDuration('10 minutes', 'it')).toBe('10 minuti');
        expect(localizeSpellDuration('10 minutes', 'en')).toBe('10 minutes');
    });
    // B536: il tempo di lancio Foundry di un incantesimo a azioni è il solo numero ("2"): senza unità si leggeva «Lancio: 2»
    it('B536: numero nudo = azioni, con l\'unità in italiano e in inglese', () => {
        expect(localizeCastTime('2', 'it')).toBe('2 azioni');
        expect(localizeCastTime('2', 'en')).toBe('2 actions');
        expect(localizeCastTime('1', 'it')).toBe('1 azione');
        expect(localizeCastTime('1', 'en')).toBe('1 action');
        expect(localizeCastTime('3', 'it')).toBe('3 azioni');
        // invariati: unità già scritta, intervallo, parola
        expect(localizeCastTime('2 actions', 'it')).toBe('2 azioni');
        expect(localizeCastTime('1 minute', 'en')).toBe('1 minute');
        expect(localizeCastTime('reaction', 'it')).toBe('reazione');
    });
    it('localizes ranges, varies and cast-time ranges', () => {
        expect(localizeCastTime('1 to 3', 'it')).toBe('da 1 a 3');
        expect(localizeCastTime('1 to 3', 'en')).toBe('1 to 3');
        expect(localizeSpellRange('varies', 'it')).toBe('variabile');
        expect(localizeSpellRange('varies', 'en')).toBe('varies');
        expect(localizeSpellArea('30-foot emanation', 'it')).toBe('emanazione di 9 m');
        expect(localizeSpellArea('30 foot emanation', 'it')).toBe('emanazione di 9 m');
        expect(localizeSpellArea('30-foot emanation', 'en')).toBe('30-foot emanation');
    });
    it('localizes the 8.7.0 heritage, muse and fixed-phrase prerequisites (display only)', () => {
        expect(localizePrerequisite('grimple or haniver gremlin heritage', 'it')).toBe('retaggio Gremlin Grimple o Gremlin Haniver');
        expect(localizePrerequisite('any heritage except mitflit', 'it')).toMatch(/^qualsiasi retaggio tranne /);
        expect(localizePrerequisite('trickster muse', 'it')).toBe('musa Truffatore');
        expect(localizePrerequisite('trained in either Nature or Fey Lore', 'it')).toBe('addestrato in Natura o in Conoscenza (Fate)');
        expect(localizePrerequisite('expert in one of Nature, Stealth, or Survival', 'it')).not.toMatch(/expert|Stealth|Survival/);
        expect(localizePrerequisite("can't be an aberration, undead, or unholy", 'it')).not.toMatch(/aberration|undead|unholy/);
    });
    it('leaves the 8.7.0 prerequisites in English for the validator', () => {
        expect(localizePrerequisite('grimple or haniver gremlin heritage', 'en')).toBe('grimple or haniver gremlin heritage');
        expect(localizePrerequisite('trickster muse', 'en')).toBe('trickster muse');
    });
});
