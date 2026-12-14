import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import {
  COUNTERACT_TERMS,
  GM_CHEAT_COUNTERACT_I18N_KEYS,
  counteractOutcome,
  counteractRank,
  counteractRankFromLevel,
  fieldsAfterTotalEdit,
} from './gmCheatCounteract';

describe('grado di contrasto', () => {
  it('creatura o effetto senza rango: meta del livello per eccesso, minimo 0', () => {
    expect(counteractRankFromLevel(7)).toBe(4);
    expect(counteractRankFromLevel(8)).toBe(4);
    expect(counteractRankFromLevel(1)).toBe(1);
    expect(counteractRankFromLevel(0)).toBe(0);
    expect(counteractRankFromLevel(-1)).toBe(0);
    expect(counteractRankFromLevel(20)).toBe(10);
  });

  it('un incantesimo usa il proprio rango', () => {
    expect(counteractRank('spell', 3)).toBe(3);
    expect(counteractRank('level', 7)).toBe(4);
    expect(() => counteractRank('spell', 11)).toThrow(RangeError);
    expect(() => counteractRank('level', 2.5)).toThrow(RangeError);
  });
});

describe('esito della prova di contrasto', () => {
  it('successo con grado 3, totale 25 contro CD 20: contrasta fino al grado 4', () => {
    const base = { yourRank: 3, total: 25, dc: 20 };
    const vs4 = counteractOutcome({ ...base, targetRank: 4 });
    expect(vs4).toEqual({ degree: 'success', counteracted: true, maxTargetRank: 4 });
    expect(counteractOutcome({ ...base, targetRank: 5 }).counteracted).toBe(false);
  });

  it('successo critico con totale 30 contro CD 20: contrasta fino a 3 gradi sopra', () => {
    const out = counteractOutcome({ yourRank: 3, total: 30, dc: 20, targetRank: 6 });
    expect(out).toEqual({ degree: 'criticalSuccess', counteracted: true, maxTargetRank: 6 });
    expect(counteractOutcome({ yourRank: 3, total: 30, dc: 20, targetRank: 7 }).counteracted).toBe(false);
  });

  it('fallimento: contrasta solo gradi inferiori al proprio', () => {
    const base = { yourRank: 3, total: 15, dc: 20 };
    expect(counteractOutcome({ ...base, targetRank: 2 })).toEqual({ degree: 'failure', counteracted: true, maxTargetRank: 2 });
    expect(counteractOutcome({ ...base, targetRank: 3 }).counteracted).toBe(false);
    expect(counteractOutcome({ ...base, targetRank: 0 }).counteracted).toBe(true);
  });

  it('fallimento critico: non contrasta nulla, nemmeno un grado inferiore', () => {
    const out = counteractOutcome({ yourRank: 5, total: 5, dc: 20, targetRank: 0 });
    expect(out).toEqual({ degree: 'criticalFailure', counteracted: false, maxTargetRank: null });
  });

  it('un 20 naturale alza il grado di uno: da fallimento a successo', () => {
    const noNat = counteractOutcome({ yourRank: 3, total: 18, dc: 20, targetRank: 4 });
    expect(noNat.degree).toBe('failure');
    expect(noNat.counteracted).toBe(false);
    const nat20 = counteractOutcome({ yourRank: 3, total: 18, dc: 20, targetRank: 4, natural: 20 });
    expect(nat20.degree).toBe('success');
    expect(nat20.counteracted).toBe(true);
  });

  it('un 1 naturale abbassa il grado di uno: da successo a fallimento', () => {
    const out = counteractOutcome({ yourRank: 3, total: 21, dc: 20, targetRank: 4, natural: 1 });
    expect(out.degree).toBe('failure');
    expect(out.counteracted).toBe(false);
  });

  it('fallimento con grado 0: nessun grado contrastabile', () => {
    expect(counteractOutcome({ yourRank: 0, total: 15, dc: 20, targetRank: 0 })).toEqual({
      degree: 'failure',
      counteracted: false,
      maxTargetRank: null,
    });
  });

  it('rifiuta ingressi non validi con RangeError', () => {
    expect(() => counteractOutcome({ yourRank: -1, total: 10, dc: 10, targetRank: 1 })).toThrow(RangeError);
    expect(() => counteractOutcome({ yourRank: 1, total: Number.NaN, dc: 10, targetRank: 1 })).toThrow(RangeError);
    expect(() => counteractOutcome({ yourRank: 1, total: 10, dc: 10, targetRank: 1.5 })).toThrow(RangeError);
    expect(() => counteractOutcome({ yourRank: 1, total: 10, dc: 10, targetRank: 1, natural: 21 })).toThrow(RangeError);
  });
});

describe('chiavi della voce', () => {
  it('ogni chiave esiste in inglese e in italiano', () => {
    for (const key of GM_CHEAT_COUNTERACT_I18N_KEYS) {
      expect(typeof en[key], `EN ${key}`).toBe('string');
      expect(typeof itDict[key], `IT ${key}`).toBe('string');
    }
  });

  it('la ricerca trova counterspell e dispel anche in italiano', () => {
    expect(COUNTERACT_TERMS).toContain('counterspell');
    expect(COUNTERACT_TERMS).toContain('dispel magic');
    expect(COUNTERACT_TERMS).toContain('controincantesimo');
    expect(COUNTERACT_TERMS).toContain('controbilanciamento');
  });
});

describe('totale scritto a mano', () => {
  it('svuota il d20 naturale: 20 naturale tirato, poi totale 15 contro CD 20 e un fallimento, non un successo', () => {
    const base = { yourRank: 3, dc: 20, targetRank: 3 };
    // Prima: d20 20 naturale e totale 25 (successo critico con 20 naturale)
    expect(counteractOutcome({ ...base, total: 25, natural: 20 }).degree).toBe('criticalSuccess');
    // Il GM scrive 15 a mano: il d20 non vale piu'
    const fields = fieldsAfterTotalEdit('15');
    expect(fields).toEqual({ naturalText: '', totalText: '15' });
    const natural = /^\d{1,2}$/.test(fields.naturalText.trim()) ? Number(fields.naturalText) : undefined;
    const out = counteractOutcome({ ...base, total: Number(fields.totalText), natural });
    expect(out.degree).toBe('failure');
    // Il bug: con il 20 naturale rimasto nel campo il totale 15 dava un successo
    expect(counteractOutcome({ ...base, total: 15, natural: 20 }).degree).toBe('success');
  });
});
