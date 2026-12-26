// Lotto 3E (T21): inglese rimasto in testi italiani prodotti dal codice
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { localizePrerequisite } from './spellText';
import { fallbackFeatChoiceLabel } from './featChoiceDisplay';
import { cleanAndParseDescription, checkTypeName } from './pf2eAnnotationParser';
import { getFistWeapon } from './fistStrike';
import { languageLabel } from '../data/languages';
import { getLoreNameIt } from '../data/translations';
import { getSpecializationById, getKineticistElementFromGateId } from '../data/classSpecializations';
import { PET_ACTIONS } from './characterActions';

describe('testo misto (T21)', () => {
    it('il prerequisito con il nome di prima del Remaster usa quello nuovo', () => {
        expect(localizePrerequisite('able to cast animate dead with a spell slot', 'it'))
            .toBe('capacità di lanciare Evoca Non Morto con uno slot incantesimo');
    });

    it('la scelta di una Sapienza per nome è tradotta', () => {
        expect(fallbackFeatChoiceLabel('Warfare', { language: 'it', t: k => k, getName: e => e.nameIt || e.name })).toBe('Guerra');
    });

    it('stadio di un effetto e Sapienza Esoterica nelle annotazioni', () => {
        expect(cleanAndParseDescription('@UUID[Compendium.pf2e.equipment-effects.Item.Effect: Grit (Stage 1)]', 'it')).toContain('(Stadio 1)');
        expect(checkTypeName('esoteric-lore', 'it')).toBe('Sapienza Esoterica');
    });

    it.each([
        ['warfare-lore', 'Sapienza (Guerra)', 'Warfare Lore'],
        ['type:astrology-lore', 'Sapienza (Astrologia)', 'Astrology Lore'],
        ['games-lore', 'Sapienza (Giochi)', 'Games Lore'],
        ['fortune-telling-lore', 'Sapienza (Predizione del Futuro)', 'Fortune Telling Lore'],
        // Senza traduzione (nome proprio): lo stesso nome della riga della scheda
        ['mzali-lore', 'Sapienza (Mzali)', 'Mzali Lore'],
    ])('@Check[%s]: la Sapienza ha il nome della scheda', (type, it, en) => {
        expect(checkTypeName(type, 'it')).toBe(it);
        expect(checkTypeName(type, 'en')).toBe(en);
    });

    it('la Sapienza già scritta accanto a @Check non si ripete', () => {
        expect(cleanAndParseDescription('una prova di Sapienza (Guerra) @Check[warfare-lore|dc:15].', 'it')).toContain('una prova di Sapienza (Guerra) CD 15.');
        expect(cleanAndParseDescription('una prova di @Check[warfare-lore] di Sapienza (Guerra) contro', 'it')).toContain('una prova di Sapienza (Guerra) contro');
    });

    it.each([
        ['expert in Religion or Undead Lore', 'esperto in Religione o Sapienza (Non Morti)'],
        ['trained in Elven Lore or Society', 'addestrato in Sapienza (Elfi) o Società'],
        ['trained in Nature or Cave Worm Lore', 'addestrato in Natura o Sapienza (Verme delle Caverne)'],
        ["trained in Belkzen Lore, Orc Lore, Orc Pantheon Lore, or (at the GM's discretion) a related Lore skill",
            "addestrato in Sapienza (Belkzen), Sapienza (Orchi), Sapienza (Pantheon Orchesco) o, a discrezione del GM, un'abilità di Sapienza correlata"],
    ])('il prerequisito «%s» chiama la Sapienza come la scheda', (en, it) => {
        expect(localizePrerequisite(en, 'it')).toBe(it);
        for (const lore of en.match(/(?:Undead|Elven|Cave Worm|Belkzen|Orc Pantheon|Orc) Lore/g)!) expect(it).toContain(getLoreNameIt(lore === 'Elven Lore' ? 'Elf Lore' : lore));
    });

    it('pugno, lingua e porta del cineticista', () => {
        expect(getFistWeapon(createEmptyCharacter()).nameIt).toBe('Pugno');
        expect(languageLabel('Samsaran', 'it')).toBe('Samsarano');
        expect(getSpecializationById('MvunDFH8Karxee0t')?.nameIt).toBe('Portale dell\'Acqua');
        expect(getKineticistElementFromGateId('MvunDFH8Karxee0t')).toBe('water');
    });

    it('Manifestare l\'Eidolon ha i tratti dei dati', () => {
        expect(PET_ACTIONS.find(a => a.id === 'pet-manifest-eidolon')?.traits).toEqual(['concentrate', 'manipulate', 'summoner', 'teleportation']);
    });
});
