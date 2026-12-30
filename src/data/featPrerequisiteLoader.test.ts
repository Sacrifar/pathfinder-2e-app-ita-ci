import { describe, it, expect } from 'vitest';
import { getFeatById } from './pf2e-loader';
import { fixKnownFeatPrerequisites } from './errataSystem';

describe('prerequisiti corretti dal loader (errata FEAT_PREREQUISITE_FIXES)', () => {
    it('il talento caricato dueling-dance-swashbuckler mostra "Extravagant Parry or Dueling Parry" (come nel picker)', () => {
        const dance = getFeatById('dueling-dance-swashbuckler');
        expect(dance).toBeDefined();
        expect(dance!.prerequisites).toEqual(['Extravagant Parry or Dueling Parry']);
    });

    it('la correzione è idempotente: riapplicarla non cambia il testo', () => {
        const once = getFeatById('dueling-dance-swashbuckler')!.prerequisites;
        expect(fixKnownFeatPrerequisites('dueling-dance-swashbuckler', once)).toEqual(once);
    });

    it('un talento senza correzione conserva i prerequisiti originali', () => {
        const raw = ['trained in Acrobatics'];
        expect(fixKnownFeatPrerequisites('double-slice', raw)).toBe(raw);
    });
});
