import { describe, expect, it } from 'vitest';
import { loreSubtypeTranslations, skillTranslations } from '../data/translations';
import { normalizeLoreName, savedSkillName } from './loreNames';
import { getLoreLabel, savedLoreLabel } from './knownLore';
import { readLoreName } from './loreIncreases';
import { increasedRow } from './loreSources';
import { crossoverLore } from './kreightonCrossover';
import { monsterSkillAbility } from './monsterConditionRolls';

/**
 * Nomi italiani allineati ai manuali (2026-12-22): Lore è «Sapienza», Intimidation «Intimidazione», Performance «Esibizione».
 * Una scheda salvata con i nomi di prima («Conoscenza (Guerra)», «Intimidire») vale quanto una nuova.
 */
const WORDS = ['Conoscenza', 'Sapienza'];

describe('nomi italiani di prima nelle schede salvate', () => {
    it.each(WORDS)('«%s» davanti al soggetto: in ogni forma è la stessa Lore', word => {
        const forms = [`${word} (Guerra)`, `${word}: Guerra`, `${word} Guerra`, `${word} della Guerra`, `  ${word.toLowerCase()} (guerra) `];
        expect(forms.map(normalizeLoreName)).toEqual(forms.map(() => 'Warfare Lore'));
        expect([`${word} dell'Inferno`, `${word} (Fate)`, `${word} Bardica`, `${word} (Esoterica)`, `${word} (Mutageno)`].map(normalizeLoreName))
            .toEqual(['Hell Lore', 'Fey Lore', 'Bardic Lore', 'Esoteric Lore', 'Mutagen Lore']);
        expect(normalizeLoreName(`${word} dell'Uncinetto`)).toBe('Uncinetto Lore');
    });

    it('ogni soggetto della tabella: la parola di prima e quella di oggi danno lo stesso nome', () => {
        const different = Object.values(loreSubtypeTranslations).flatMap(subject =>
            [(w: string) => `${w} (${subject})`, (w: string) => `${w}: ${subject}`, (w: string) => `${w} ${subject}`]
                .filter(form => normalizeLoreName(form('Conoscenza')) !== normalizeLoreName(form('Sapienza')))
                .map(form => form('Sapienza')));
        expect(different).toEqual([]);
    });

    it.each(WORDS)('aumento salvato con «%s»: nome inglese, riga ed etichetta', word => {
        expect([`${word} (Guerra)`, `${word} Bardica`, word].map(savedSkillName)).toEqual(['Warfare Lore', 'Bardic Lore', word]);
        expect(increasedRow([{ name: 'Warfare Lore' }], `${word}: Guerra`)?.name).toBe('Warfare Lore');
        expect(savedLoreLabel(`${word}: Guerra`, 'it')).toBe('Sapienza (Guerra)');
        expect(savedLoreLabel(`${word}: Guerra`, 'en')).toBe('Warfare Lore');
        expect(crossoverLore(word)).toBe('');
        expect(crossoverLore(`${word} (Guerra)`)).toBe('Warfare Lore');
    });

    it('la parola da sola e un\'altra abilità, col nome di prima o di oggi, non sono una Lore', () => {
        const refused = ['Conoscenza', 'Sapienza', 'Conoscenze', 'Sapienze', 'Atletica Conoscenza', 'Atletica Sapienza', 'Intimidire', 'Intimidazione',
            'Sapienza (Intrattenere)', 'Sapienza (Esibizione)'];
        expect(refused.filter(name => readLoreName(name, 'it') !== '')).toEqual([]);
        expect(readLoreName('Fate', 'it')).toBe('Fey Lore');
    });

    it('etichette di oggi', () => {
        expect(getLoreLabel('Warfare Lore', 'it')).toBe('Sapienza (Guerra)');
        expect(skillTranslations['Esoteric Lore'].nameIt).toBe('Sapienza Esoterica');
    });

    it('creatura del GM salvata con il nome italiano dell\'abilità', () => {
        expect(['Intimidire', 'Intimidazione', 'Intrattenere', 'Esibizione', 'Conoscenza (Guerra)', 'Sapienza (Guerra)'].map(monsterSkillAbility))
            .toEqual(['cha', 'cha', 'cha', 'cha', 'int', 'int']);
    });
});
