import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { CUSTOM_SPECIAL_SUBCLASS_TYPES, CUSTOM_SPECIAL_UNSUPPORTED_TYPES } from '../types/customPack';
import { abilityShortLabel, specialTypeLabel } from './customPackLabels';
import { runeDamageTypeLabel, runeDiceBonusLabel, runeLevelLabel, runeRarityLabel } from './runeLabels';

const tIt = (k: string) => itDict[k] ?? k;
const tEn = (k: string) => en[k] ?? k;

describe('runeLabels', () => {
    it('localizza livello, rarità, dadi e tipo di danno', () => {
        expect(runeLevelLabel(tIt, 5)).toBe('Liv. 5');
        expect(runeLevelLabel(tEn, 5)).toBe('Lvl 5');
        expect(runeRarityLabel(tIt, 'uncommon')).toBe('non comune');
        expect(runeRarityLabel(tEn, 'uncommon')).toBe('uncommon');
        expect(runeRarityLabel(tIt, undefined)).toBe('');
        expect(runeRarityLabel(tIt, 'boh')).toBe('boh');
        expect(runeDiceBonusLabel(tIt, 1)).toBe('+1 dado');
        expect(runeDiceBonusLabel(tIt, 2)).toBe('+2 dadi');
        expect(runeDiceBonusLabel(tEn, 2)).toBe('+2 dice');
        expect(runeDamageTypeLabel(tIt, 'fire')).toBe('Fuoco');
        expect(runeDamageTypeLabel(tIt, 'sconosciuto')).toBe('sconosciuto');
    });

    it('tutte le rarità hanno la stringa in entrambe le lingue', () => {
        for (const r of ['common', 'uncommon', 'rare', 'unique']) {
            expect(itDict[`runeUi.rarity.${r}`]).toBeTruthy();
            expect(en[`runeUi.rarity.${r}`]).toBeTruthy();
        }
    });
});

describe('customPackLabels', () => {
    it('sigle caratteristiche: FOR/DES in italiano, STR/DEX in inglese', () => {
        expect(abilityShortLabel(tIt, 'str')).toBe('FOR');
        expect(abilityShortLabel(tIt, 'dex')).toBe('DES');
        expect(abilityShortLabel(tEn, 'str')).toBe('STR');
        expect(abilityShortLabel(tEn, 'dex')).toBe('DEX');
    });

    it('ogni tipo di special ha etichetta italiana e inglese', () => {
        const all = [...Object.keys(CUSTOM_SPECIAL_SUBCLASS_TYPES), ...CUSTOM_SPECIAL_UNSUPPORTED_TYPES];
        for (const type of all) {
            expect(specialTypeLabel(tEn, type)).toBe(type);
            expect(specialTypeLabel(tIt, type)).not.toBe(type);
        }
        expect(specialTypeLabel(tIt, 'Barbarian Instinct')).toBe('Istinto del Barbaro');
        expect(specialTypeLabel(tIt, 'Tipo Custom')).toBe('Tipo Custom');
    });
});
