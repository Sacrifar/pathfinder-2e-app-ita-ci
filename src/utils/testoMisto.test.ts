// Lotto 3E (T21): inglese rimasto in testi italiani prodotti dal codice
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { localizePrerequisite } from './spellText';
import { fallbackFeatChoiceLabel } from './featChoiceDisplay';
import { cleanAndParseDescription, checkTypeName } from './pf2eAnnotationParser';
import { getFistWeapon } from './fistStrike';
import { languageLabel } from '../data/languages';
import { getSpecializationById, getKineticistElementFromGateId } from '../data/classSpecializations';
import { PET_ACTIONS } from './characterActions';

describe('testo misto (T21)', () => {
    it('il prerequisito con il nome di prima del Remaster usa quello nuovo', () => {
        expect(localizePrerequisite('able to cast animate dead with a spell slot', 'it'))
            .toBe('capacità di lanciare Evoca Non Morto con uno slot incantesimo');
    });

    it('la scelta di una Conoscenza per nome è tradotta', () => {
        expect(fallbackFeatChoiceLabel('Warfare', { language: 'it', t: k => k, getName: e => e.nameIt || e.name })).toBe('Guerra');
    });

    it('stadio di un effetto e Conoscenza Esoterica nelle annotazioni', () => {
        expect(cleanAndParseDescription('@UUID[Compendium.pf2e.equipment-effects.Item.Effect: Grit (Stage 1)]', 'it')).toContain('(Stadio 1)');
        expect(checkTypeName('esoteric-lore', 'it')).toBe('Conoscenza Esoterica');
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
