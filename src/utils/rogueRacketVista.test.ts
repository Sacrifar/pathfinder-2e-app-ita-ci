import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSneakAttackDescription, getSneakAttackTooltip, validateSneakAttackConditions } from './rogueSneakAttack';
import { getRogueClassFeatures } from './rogueSimpleFeats';

/**
 * Il racket si legge dalla vista del Ladro: con il Ladro come seconda classe sta in `secondaryClassSpecializationId`, non in
 * `classSpecializationId` (che è la specializzazione della prima classe). Prima, testi e controlli di Picchiatore, Ladro e Vendicatore
 * non comparivano con il Ladro come seconda classe.
 */
const prima = (racket: string, level = 5): Character => ({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Rogue')!, classSpecializationId: racket,
});
const seconda = (racket: string, level = 5): Character => {
    const c = createEmptyCharacter();
    return {
        ...c, level, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
        secondaryClassSpecializationId: racket, variantRules: { ...c.variantRules, dualClass: true },
    };
};
describe('Ladro come seconda classe con la variante Classe Doppia spenta', () => {
    const spenta = (racket: string): Character => {
        const c = seconda(racket);
        return { ...c, variantRules: { ...c.variantRules, dualClass: false } };
    };

    it('il racket della seconda classe non conta: niente Picchiatore, Ladro o Vendicatore', () => {
        expect(getSneakAttackDescription(spenta('racket_ruffian'), 'it')).toBe('Non sei una Canaglia');
        expect(getSneakAttackTooltip(spenta('racket_ruffian'))).not.toContain('Ruffian');
        expect(getSneakAttackTooltip(spenta('racket_thief'))).not.toContain('Thief');
        expect(validateSneakAttackConditions(spenta('racket_ruffian'), true, [], true, false).valid).toBe(false);
    });

    it('i privilegi del Ladro restano quelli del Guerriero: nessun Attacco a Sorpresa tolto dal Vendicatore', () => {
        // la lista dei privilegi del Ladro non guarda il racket della seconda classe spenta (il Vendicatore non la toglie)
        expect(getRogueClassFeatures(spenta('racket_avenger'))).toContain('Surprise Attack');
    });
});

const CASI: Array<[string, (r: string) => Character]> = [['prima classe', prima], ['seconda classe', seconda]];

describe.each(CASI)('racket del Ladro letto dalla vista del Ladro (%s)', (_nome, build) => {
    it('descrizione dell\'Attacco Furtivo: Picchiatore e Ladro, in italiano e in inglese', () => {
        expect(getSneakAttackDescription(build('racket_ruffian'), 'it')).toContain('Picchiatore');
        expect(getSneakAttackDescription(build('racket_ruffian'), 'en')).toContain('Ruffian');
        expect(getSneakAttackDescription(build('racket_thief'), 'it')).toContain('Des ai danni con armi accurate');
        expect(getSneakAttackDescription(build('racket_thief'), 'it')).not.toMatch(/finesse/i);
        expect(getSneakAttackDescription(build('racket_thief'), 'en')).toContain('Thief: Dex to damage with finesse weapons');
    });

    it('suggerimento dell\'Attacco Furtivo: Picchiatore e Ladro', () => {
        expect(getSneakAttackTooltip(build('racket_ruffian'))).toContain('Ruffian');
        expect(getSneakAttackTooltip(build('racket_thief'))).toContain('Thief');
        expect(getSneakAttackTooltip(build('racket_avenger'))).not.toContain('Ruffian');
    });

    it('arma da mischia senza agile né finesse: valida solo per il Picchiatore', () => {
        const check = (racket: string) => validateSneakAttackConditions(build(racket), true, [], true, false).valid;
        expect(check('racket_ruffian')).toBe(true);
        expect(check('racket_thief')).toBe(false);
    });

    it('privilegi di classe: il Vendicatore non ha Attacco a Sorpresa, gli altri sì', () => {
        expect(getRogueClassFeatures(build('racket_avenger'))).not.toContain('Surprise Attack');
        expect(getRogueClassFeatures(build('racket_thief'))).toContain('Surprise Attack');
    });
});
