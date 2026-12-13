import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { actionNameTranslations } from './translations';
import { getActions } from './pf2e-loader';
import {
  COMBAT_ACTION_CARDS,
  COMBAT_ACTION_GROUPS,
  COMBAT_RULE_BLOCKS,
  DEGREES_OF_SUCCESS,
  GM_CHEAT_COMBAT_I18N_KEYS,
  basicSaveMultiplier,
  combatActionKeys,
  combatCardsByGroup,
  degreeOfSuccess,
  multipleAttackPenalty,
  persistentRecoveryDc,
} from './gmCheatCombat';

describe('penalita per attacchi multipli (Player Core pag. 402)', () => {
  it('normale: 0, -5, -10, poi resta -10', () => {
    expect(multipleAttackPenalty(1, false)).toBe(0);
    expect(multipleAttackPenalty(2, false)).toBe(-5);
    expect(multipleAttackPenalty(3, false)).toBe(-10);
    expect(multipleAttackPenalty(4, false)).toBe(-10);
  });

  it('agile: 0, -4, -8, poi resta -8', () => {
    expect(multipleAttackPenalty(1, true)).toBe(0);
    expect(multipleAttackPenalty(2, true)).toBe(-4);
    expect(multipleAttackPenalty(3, true)).toBe(-8);
    expect(multipleAttackPenalty(4, true)).toBe(-8);
  });

  it('numero dell\'attacco non valido = RangeError', () => {
    expect(() => multipleAttackPenalty(0, false)).toThrow(RangeError);
    expect(() => multipleAttackPenalty(1.5, false)).toThrow(RangeError);
    expect(() => multipleAttackPenalty(Number.NaN, true)).toThrow(RangeError);
  });
});

describe('gradi di successo (Player Core pag. 401)', () => {
  it('soglie: +10 critico, CD successo, -10 fallimento critico', () => {
    expect(degreeOfSuccess({ total: 30, dc: 20, natural: 12 })).toBe('criticalSuccess');
    expect(degreeOfSuccess({ total: 20, dc: 20 })).toBe('success');
    expect(degreeOfSuccess({ total: 29, dc: 20 })).toBe('success');
    expect(degreeOfSuccess({ total: 19, dc: 20 })).toBe('failure');
    expect(degreeOfSuccess({ total: 11, dc: 20 })).toBe('failure');
    expect(degreeOfSuccess({ total: 10, dc: 20 })).toBe('criticalFailure');
  });

  it('20 naturale alza di un grado, 1 naturale abbassa di un grado', () => {
    expect(degreeOfSuccess({ total: 18, dc: 20, natural: 20 })).toBe('success');
    expect(degreeOfSuccess({ total: 25, dc: 20, natural: 20 })).toBe('criticalSuccess');
    expect(degreeOfSuccess({ total: 5, dc: 20, natural: 20 })).toBe('failure');
    expect(degreeOfSuccess({ total: 31, dc: 20, natural: 1 })).toBe('success');
    expect(degreeOfSuccess({ total: 22, dc: 20, natural: 1 })).toBe('failure');
    expect(degreeOfSuccess({ total: 2, dc: 20, natural: 1 })).toBe('criticalFailure');
  });

  it('un 20 naturale contro una CD altissima non basta (si confronta prima con la CD)', () => {
    // 20 + 0 contro CD 40: fallimento critico, alzato di uno = fallimento
    expect(degreeOfSuccess({ total: 20, dc: 40, natural: 20 })).toBe('failure');
  });

  it('ingressi non validi = RangeError', () => {
    expect(() => degreeOfSuccess({ total: Number.NaN, dc: 10 })).toThrow(RangeError);
    expect(() => degreeOfSuccess({ total: 10, dc: Number.POSITIVE_INFINITY })).toThrow(RangeError);
    expect(() => degreeOfSuccess({ total: 10, dc: 10, natural: 0 })).toThrow(RangeError);
    expect(() => degreeOfSuccess({ total: 10, dc: 10, natural: 21 })).toThrow(RangeError);
  });
});

describe('danni persistenti e tiro salvezza base', () => {
  it('CD della prova di recupero: 15, con aiuto 10 (Player Core pag. 406 e 445)', () => {
    expect(persistentRecoveryDc({ assisted: false })).toBe(15);
    expect(persistentRecoveryDc({ assisted: true })).toBe(10);
  });

  it('moltiplicatore del tiro salvezza base (Player Core pag. 404)', () => {
    expect(basicSaveMultiplier('criticalSuccess')).toBe(0);
    expect(basicSaveMultiplier('success')).toBe(0.5);
    expect(basicSaveMultiplier('failure')).toBe(1);
    expect(basicSaveMultiplier('criticalFailure')).toBe(2);
    expect(() => basicSaveMultiplier('boh' as never)).toThrow(RangeError);
  });
});

describe('schede d\'azione di combattimento', () => {
  const actions = getActions();

  it('ogni scheda corrisponde a un\'azione dei dati (id, nome, costo, tratto attacco)', () => {
    for (const c of COMBAT_ACTION_CARDS) {
      const action = actions.find((a) => a.id === c.id);
      expect(action, `${c.slug}: id ${c.id} assente da getActions()`).toBeDefined();
      expect(action!.name, c.slug).toBe(c.nameEn);
      expect(action!.cost, `${c.slug}: costo`).toBe(c.cost);
      expect(action!.traits.includes('attack'), `${c.slug}: tratto attacco`).toBe(c.attack);
    }
  });

  it('id e slug sono unici e lo slug deriva dal nome inglese', () => {
    expect(new Set(COMBAT_ACTION_CARDS.map((c) => c.id)).size).toBe(COMBAT_ACTION_CARDS.length);
    expect(new Set(COMBAT_ACTION_CARDS.map((c) => c.slug)).size).toBe(COMBAT_ACTION_CARDS.length);
    for (const c of COMBAT_ACTION_CARDS) {
      expect(c.slug).toBe(c.nameEn.toLowerCase().replace(/\s+/g, '-'));
    }
  });

  it('ci sono le manovre richieste, con la CD giusta (Tempra, Riflessi, Atletica per Fuggire)', () => {
    const by = (slug: string) => COMBAT_ACTION_CARDS.find((c) => c.slug === slug)!;
    expect(by('grapple')).toMatchObject({ skill: 'athletics', target: 'fortitudeDc', attack: true });
    expect(by('shove')).toMatchObject({ skill: 'athletics', target: 'fortitudeDc', attack: true });
    expect(by('reposition')).toMatchObject({ skill: 'athletics', target: 'fortitudeDc' });
    expect(by('trip')).toMatchObject({ skill: 'athletics', target: 'reflexDc', attack: true });
    expect(by('disarm')).toMatchObject({ skill: 'athletics', target: 'reflexDc', attack: true });
    expect(by('escape')).toMatchObject({ skill: 'unarmedOrSkill', target: 'effectDc', attack: true });
    expect(by('demoralize')).toMatchObject({ skill: 'intimidation', target: 'willDc' });
    expect(by('feint')).toMatchObject({ skill: 'deception', target: 'perceptionDc' });
  });

  it('Afferrare dice cosa succede a ogni grado; le manovre senza testo per un grado mostrano "nessun effetto"', () => {
    const grapple = COMBAT_ACTION_CARDS.find((c) => c.slug === 'grapple')!;
    expect(grapple.degrees).toEqual(DEGREES_OF_SUCCESS);
    for (const slug of ['shove', 'trip', 'disarm', 'reposition', 'escape', 'feint']) {
      const c = COMBAT_ACTION_CARDS.find((x) => x.slug === slug)!;
      const covered = new Set([...c.degrees, ...c.noEffect]);
      expect(covered.size, slug).toBe(4);
      expect(c.degrees.filter((d) => c.noEffect.includes(d)), slug).toEqual([]);
    }
  });

  it('una scheda con prova ha abilita e CD; una senza prova ha entrambe a "none"', () => {
    for (const c of COMBAT_ACTION_CARDS) {
      if (c.target === 'none') expect(c.skill, c.slug).toBe('none');
      if (c.skill !== 'none') expect(c.target, c.slug).not.toBe('none');
    }
  });

  it('i gruppi coprono tutte le schede, ognuno ne ha almeno una', () => {
    for (const g of COMBAT_ACTION_GROUPS) expect(combatCardsByGroup(g).length, g).toBeGreaterThan(0);
    const total = COMBAT_ACTION_GROUPS.reduce((n, g) => n + combatCardsByGroup(g).length, 0);
    expect(total).toBe(COMBAT_ACTION_CARDS.length);
    expect(COMBAT_ACTION_CARDS.length).toBeGreaterThanOrEqual(24);
  });

  it('il nome italiano della scheda coincide con quello dell\'app (actionNameTranslations)', () => {
    for (const c of COMBAT_ACTION_CARDS) {
      const expected = actionNameTranslations[c.nameEn];
      if (expected) expect(itDict[`gmCheat.combat.action.${c.slug}.name`], c.slug).toBe(expected);
    }
    // Sense Motive non e in actionNameTranslations ma nel glossario
    expect(itDict['gmCheat.combat.action.sense-motive.name']).toBe('Intuire le Intenzioni');
  });
});

describe('testi gmCheat.combat.*', () => {
  const dictKeys = (dict: Record<string, string>) =>
    Object.keys(dict)
      .filter((k) => k.startsWith('gmCheat.combat.'))
      .sort();

  it('ogni chiave prevista esiste in inglese e in italiano, con testo', () => {
    for (const key of GM_CHEAT_COMBAT_I18N_KEYS) {
      expect(typeof en[key], `EN ${key}`).toBe('string');
      expect(en[key].trim().length, `EN ${key}`).toBeGreaterThan(0);
      expect(typeof itDict[key], `IT ${key}`).toBe('string');
      expect(itDict[key].trim().length, `IT ${key}`).toBeGreaterThan(0);
    }
  });

  it('stesso insieme di chiavi in EN e IT, tutte previste (nessuna chiave orfana)', () => {
    expect(dictKeys(itDict)).toEqual(dictKeys(en));
    expect(dictKeys(en)).toEqual([...GM_CHEAT_COMBAT_I18N_KEYS].sort());
  });

  it('ogni grado con testo ha la chiave, ogni scheda ha nome e sintesi', () => {
    for (const c of COMBAT_ACTION_CARDS) {
      const keys = combatActionKeys(c);
      expect(keys).toContain(`gmCheat.combat.action.${c.slug}.name`);
      expect(keys).toContain(`gmCheat.combat.action.${c.slug}.summary`);
      for (const degree of c.degrees) expect(keys).toContain(`gmCheat.combat.action.${c.slug}.${degree}`);
    }
    expect(COMBAT_RULE_BLOCKS.map((b) => b.id)).toEqual(['map', 'degrees', 'flanking', 'persistent', 'basicSave', 'reactions']);
  });

  it('in italiano distanze in metri (mai ft o piedi) e termini dell\'app (niente Sbilanciare, accerchiamento)', () => {
    for (const key of GM_CHEAT_COMBAT_I18N_KEYS) {
      const text = itDict[key];
      expect(text, key).not.toMatch(/\b(ft|feet|piedi|foot)\b/i);
      expect(text, key).not.toMatch(/sbilancia/i);
      expect(text, key).not.toMatch(/accerchiament/i);
    }
    expect(itDict['gmCheat.combat.action.shove.criticalSuccess']).toContain('3 m');
    expect(itDict['gmCheat.combat.action.shove.success']).toContain('1,5 m');
    expect(itDict['gmCheat.combat.rule.flanking.rule']).toContain('Impreparata');
  });

  it('valori chiave: MAP, CD persistenti e fuga', () => {
    expect(itDict['gmCheat.combat.rule.map.table']).toContain('−5');
    expect(itDict['gmCheat.combat.rule.map.table']).toContain('−10');
    expect(itDict['gmCheat.combat.rule.map.agile']).toContain('−4');
    expect(itDict['gmCheat.combat.rule.map.agile']).toContain('−8');
    expect(itDict['gmCheat.combat.rule.persistent.recovery']).toContain('CD 15');
    expect(itDict['gmCheat.combat.rule.persistent.assisted']).toContain('CD 10');
    expect(itDict['gmCheat.combat.action.escape.note']).toContain('CD di Atletica');
    expect(itDict['gmCheat.combat.action.grapple.note']).toContain('né aumenta');
  });

  it('Nascondersi e Muoversi Furtivamente non hanno requisiti nei dati: contenuto nelle note', () => {
    for (const slug of ['hide', 'sneak']) {
      const c = COMBAT_ACTION_CARDS.find((x) => x.slug === slug)!;
      expect(c.requirements, slug).toBe(false);
      expect(c.note, slug).toBe(true);
    }
    expect(itDict['gmCheat.combat.action.sneak.note']).toContain('non tiri contro di lei');
    expect(itDict['gmCheat.combat.action.create-a-diversion.success']).toContain('diventi Osservato');
  });
});
