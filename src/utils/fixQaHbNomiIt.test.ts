/**
 * Fix QA giro H, parte B (righe 24, 27 e «Playing Item»): nomi rimasti in inglese nel pannello situazionale.
 */
import { describe, it, expect } from 'vitest';
import { formatRollAtom } from './rollAtomLabel';
import { rollOptionToggleName } from './rollOptionToggleName';
import { getWeapons } from '../data/pf2e-loader';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

getWeapons(); // carica il blocco dei dati prima di leggere l'indice delle opzioni di tiro
const itCtx = { t: (k: string) => (itDict as Record<string, string>)[k] ?? k, language: 'it' };
const enCtx = { t: (k: string) => (enDict as Record<string, string>)[k] ?? k, language: 'en' };

describe('nomi nelle condizioni del pannello situazionale (QA giro H)', () => {
    it('Guanti d\'Arme a Pistone: la condizione «piston-gauntlet» usa il nome dell\'oggetto', () => {
        expect(formatRollAtom('piston-gauntlet', itCtx)).toBe('Guanti d\'Arme a Pistone');
        expect(formatRollAtom('piston-gauntlet', enCtx)).toBe('Piston Gauntlets');
    });

    it('Divine Retribution (Skysunder): «Retribuzione Divina» in italiano (approvato dall\'utente)', () => {
        expect(formatRollAtom('divine-retribution', itCtx)).toBe('Retribuzione Divina');
        expect(formatRollAtom('divine-retribution', enCtx)).toBe('Divine Retribution');
    });

    it('Playing Item: l\'interruttore degli strumenti si chiama «Strumento in uso» in italiano', () => {
        expect(rollOptionToggleName('playing', 'it')).toBe('Strumento in uso');
        expect(rollOptionToggleName('playing', 'en')).toBe('Playing Item');
    });
});
