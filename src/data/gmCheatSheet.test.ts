import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getConditionNameIt } from './translations';
import {
  ACCOMPLISHMENT_XP,
  CHEAT_CONDITIONS,
  CHEAT_FOCUSABLE,
  CHEAT_GROUPS,
  modalEscapeAction,
  overlayKeyAction,
  CHEAT_RULE_SECTIONS,
  CHEAT_SECTIONS,
  conditionEffectKey,
  conditionNameKey,
  filterCheatSections,
  groupCheatSections,
  flatCheckNeedsRoll,
  flatCheckOutcomeKey,
  naturalD20,
  nextFocusIndex,
  normalizeCheatSearch,
  DC_BY_LEVEL,
  ENVIRONMENTAL_DAMAGE,
  GM_CHEAT_I18N_KEYS,
  STRUCTURES,
  adversaryXp,
  coinsFromCopper,
  damageAfterHardness,
  dcAdjustment,
  dcByLevel,
  dcForRarity,
  earnIncome,
  environmentalDamage,
  fallOnCreatureDamage,
  fallingDamage,
  flatCheck,
  flatCheckDc,
  forceOpenDc,
  hazardousTerrainDamage,
  recoveryCheckDc,
  simpleDc,
  spellRankDc,
  structureStats,
} from './gmCheatSheet';

describe('CD per livello e semplici', () => {
  it('dcByLevel: estremi e valori noti', () => {
    expect(dcByLevel(0)).toBe(14);
    expect(dcByLevel(1)).toBe(15);
    expect(dcByLevel(15)).toBe(34); // GM Core: «15th-level DC of 34»
    expect(dcByLevel(20)).toBe(40);
    expect(dcByLevel(25)).toBe(50);
  });

  it('dcByLevel: fuori scala o non intero = errore, non undefined', () => {
    expect(() => dcByLevel(26)).toThrow(RangeError);
    expect(() => dcByLevel(-1)).toThrow(RangeError);
    expect(() => dcByLevel(1.5)).toThrow(RangeError);
    expect(() => dcByLevel(Number.NaN)).toThrow(RangeError);
  });

  it('la tabella ha 26 righe e sale sempre', () => {
    expect(DC_BY_LEVEL).toHaveLength(26);
    for (let i = 1; i < DC_BY_LEVEL.length; i++) expect(DC_BY_LEVEL[i]).toBeGreaterThan(DC_BY_LEVEL[i - 1]);
  });

  it('il rango r di un incantesimo usa la riga del livello 2r-1 (la colonna del modale)', () => {
    for (let rank = 1; rank <= 10; rank++) expect(spellRankDc(rank)).toBe(dcByLevel(2 * rank - 1));
  });

  it('CD per rango incantesimo', () => {
    expect(spellRankDc(1)).toBe(15);
    expect(spellRankDc(4)).toBe(23);
    expect(spellRankDc(10)).toBe(39);
    expect(() => spellRankDc(0)).toThrow(RangeError);
    expect(() => spellRankDc(11)).toThrow(RangeError);
  });

  it('CD semplici per competenza', () => {
    expect(simpleDc('untrained')).toBe(10);
    expect(simpleDc('trained')).toBe(15);
    expect(simpleDc('expert')).toBe(20);
    expect(simpleDc('master')).toBe(30);
    expect(simpleDc('legendary')).toBe(40);
    expect(() => simpleDc('mythic' as never)).toThrow(RangeError);
  });

  it('aggiustamenti di CD e rarita', () => {
    expect(dcAdjustment('hard')).toBe(2);
    expect(dcAdjustment('incrediblyEasy')).toBe(-10);
    expect(dcAdjustment('veryEasy')).toBe(-5);
    expect(dcAdjustment('easy')).toBe(-2);
    expect(dcAdjustment('veryHard')).toBe(5);
    expect(dcAdjustment('incrediblyHard')).toBe(10);
    expect(dcForRarity(dcByLevel(4), 'uncommon')).toBe(21);
    expect(dcForRarity(dcByLevel(4), 'rare')).toBe(24); // GM Core: tomo di 4 livello, Occultismo «very hard» = 24
    expect(dcForRarity(dcByLevel(4), 'unique')).toBe(29);
  });
});

describe('chiavi ereditate da Object.prototype', () => {
  it('le ricerche rifiutano nomi come constructor o toString con RangeError', () => {
    for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(() => simpleDc(bad as never), bad).toThrow(RangeError);
      expect(() => dcAdjustment(bad as never), bad).toThrow(RangeError);
      expect(() => dcForRarity(10, bad as never), bad).toThrow(RangeError);
      expect(() => environmentalDamage(bad as never), bad).toThrow(RangeError);
      expect(() => hazardousTerrainDamage(bad as never), bad).toThrow(RangeError);
      expect(() => forceOpenDc(bad as never), bad).toThrow(RangeError);
      expect(() => flatCheckDc(bad as never), bad).toThrow(RangeError);
    }
  });

  it('dcForRarity rifiuta una CD di base non finita', () => {
    expect(() => dcForRarity(Number.NaN, 'rare')).toThrow(RangeError);
    expect(() => dcForRarity(Number.POSITIVE_INFINITY, 'rare')).toThrow(RangeError);
    expect(() => dcForRarity(undefined as never, 'rare')).toThrow(RangeError);
  });
});

describe('XP', () => {
  it('traguardi', () => {
    expect(ACCOMPLISHMENT_XP).toEqual({ minor: 10, moderate: 30, major: 80 });
  });

  it('avversari e pericoli per differenza di livello', () => {
    expect(adversaryXp(0)).toEqual({ creature: 40, complexHazard: 40, simpleHazard: 8 });
    expect(adversaryXp(-4)).toEqual({ creature: 10, complexHazard: 10, simpleHazard: 2 });
    expect(adversaryXp(4)).toEqual({ creature: 160, complexHazard: 160, simpleHazard: 32 });
  });

  it('banale sotto -4, errore sopra +4', () => {
    expect(adversaryXp(-5)).toEqual({ creature: 0, complexHazard: 0, simpleHazard: 0 });
    expect(() => adversaryXp(5)).toThrow(RangeError);
    expect(() => adversaryXp(0.5)).toThrow(RangeError);
  });

  it('un pericolo semplice vale un quinto', () => {
    for (let d = -4; d <= 4; d++) {
      const x = adversaryXp(d);
      expect(x.simpleHazard * 5).toBe(x.creature);
    }
  });
});

describe('caduta', () => {
  it('meta della distanza, contundente', () => {
    expect(fallingDamage(30)).toBe(15);
    expect(fallingDamage(10)).toBe(5);
    expect(fallingDamage(6)).toBe(3);
  });

  it('fino a 5 piedi nessun danno', () => {
    expect(fallingDamage(5)).toBe(0);
    expect(fallingDamage(0)).toBe(0);
  });

  it('superficie morbida: come 20 piedi in meno (30 se ci si tuffa), mai oltre la profondita', () => {
    expect(fallingDamage(30, { softSurface: true })).toBe(5);
    expect(fallingDamage(60, { softSurface: true, dive: true })).toBe(15);
    expect(fallingDamage(30, { softSurface: true, depthFeet: 10 })).toBe(10);
    expect(fallingDamage(24, { softSurface: true })).toBe(0); // 4 piedi effettivi
  });

  it('oltre 1.500 piedi il danno e 750', () => {
    expect(fallingDamage(1500)).toBe(750);
    expect(fallingDamage(5000)).toBe(750);
  });

  it('ingressi non validi = errore', () => {
    expect(() => fallingDamage(-1)).toThrow(RangeError);
    expect(() => fallingDamage(Number.NaN)).toThrow(RangeError);
    expect(() => fallingDamage(10, { softSurface: true, depthFeet: -2 })).toThrow(RangeError);
  });

  it('caduta su una creatura', () => {
    expect(fallOnCreatureDamage(16, 'criticalSuccess')).toBe(0);
    expect(fallOnCreatureDamage(16, 'success')).toBe(4);
    expect(fallOnCreatureDamage(16, 'failure')).toBe(8);
    expect(fallOnCreatureDamage(16, 'criticalFailure')).toBe(16);
    expect(() => fallOnCreatureDamage(-1, 'success')).toThrow(RangeError);
  });
});

describe('danni ambientali e terreno pericoloso', () => {
  it('categorie dal manuale', () => {
    expect(environmentalDamage('minor').label).toBe('1d6-2d6');
    expect(environmentalDamage('moderate').label).toBe('4d6-6d6');
    expect(environmentalDamage('major').label).toBe('8d6-12d6');
    expect(environmentalDamage('massive').label).toBe('18d6-24d6');
  });

  it('il terreno pericoloso usa la stessa costante', () => {
    for (const category of Object.keys(ENVIRONMENTAL_DAMAGE) as (keyof typeof ENVIRONMENTAL_DAMAGE)[]) {
      expect(hazardousTerrainDamage(category)).toBe(environmentalDamage(category));
    }
    expect(environmentalDamage('massive')).toEqual(hazardousTerrainDamage('massive'));
  });

  it('categoria sconosciuta = errore', () => {
    expect(() => environmentalDamage('huge' as never)).toThrow(RangeError);
  });
});

describe('porte, muri, saracinesche e forzare', () => {
  it('statistiche per materiale', () => {
    expect(structureStats('door', 'wood')).toMatchObject({ climbDc: 20, hardness: 10, hp: 40, brokenThreshold: 20 });
    expect(structureStats('wall', 'hewn-stone')).toMatchObject({ climbDc: 30, hardness: 14, hp: 56, brokenThreshold: 28 });
    expect(structureStats('portcullis', 'iron')).toMatchObject({ hardness: 18, hp: 72, brokenThreshold: 36 });
    expect(() => structureStats('door', 'glass')).toThrow(RangeError);
  });

  it('la soglia di rottura e meta dei PF per ogni voce', () => {
    for (const s of STRUCTURES) expect(s.brokenThreshold * 2).toBe(s.hp);
  });

  it('la durezza riduce il danno, mai sotto zero', () => {
    expect(damageAfterHardness(12, 10)).toBe(2);
    expect(damageAfterHardness(5, 10)).toBe(0);
    expect(() => damageAfterHardness(-1, 10)).toThrow(RangeError);
  });

  it('forzare senza serratura', () => {
    expect(forceOpenDc('stuckDoorOrWindow')).toBe(15);
    expect(forceOpenDc('exceptionallyStuck')).toBe(20);
    expect(forceOpenDc('liftWoodenPortcullis')).toBe(20);
    expect(forceOpenDc('liftIronPortcullis')).toBe(30);
    expect(forceOpenDc('bendMetalBars')).toBe(30);
  });

  it('forzare con serratura: Furto +5; per le saracinesche la piu alta', () => {
    expect(forceOpenDc('stuckDoorOrWindow', 20)).toBe(25);
    expect(forceOpenDc('liftWoodenPortcullis', 20)).toBe(25);
    expect(forceOpenDc('liftWoodenPortcullis', 10)).toBe(20);
    expect(() => forceOpenDc('nope' as never)).toThrow(RangeError);
  });
});

describe('Guadagnare reddito', () => {
  it('livello 10 esperto: CD 27 e 5 mo al giorno', () => {
    const r = earnIncome({ taskLevel: 10, rank: 'expert' });
    expect(r.dc).toBe(27);
    expect(r.success).toBe(500);
    expect(r.failure).toBe(70); // 7 ma
    expect(r.criticalSuccess).toBe(600); // riga del livello 11, esperto: 6 mo
    expect(r.criticalFailure).toBe(0);
  });

  it('esempi del Player Core: compito di 5 livello fallito = 2 ma; livello 3 esperto = 5 ma', () => {
    expect(earnIncome({ taskLevel: 5, rank: 'expert' }).failure).toBe(20);
    expect(earnIncome({ taskLevel: 3, rank: 'expert' }).success).toBe(50);
    expect(earnIncome({ taskLevel: 2, rank: 'expert' }).criticalSuccess).toBe(50); // riga del livello 3
  });

  it('livello 20: critico dalla riga dedicata (50 mo per addestrato)', () => {
    const r = earnIncome({ taskLevel: 20, rank: 'trained' });
    expect(r.dc).toBe(40);
    expect(r.success).toBe(4000);
    expect(r.criticalSuccess).toBe(5000);
    expect(earnIncome({ taskLevel: 20, rank: 'legendary' }).criticalSuccess).toBe(30000);
  });

  it('livello 0 e livello 16 leggendario (colonna diversa dal maestro)', () => {
    expect(earnIncome({ taskLevel: 0, rank: 'trained' })).toMatchObject({ dc: 14, success: 5, failure: 1 });
    expect(earnIncome({ taskLevel: 16, rank: 'master' }).success).toBe(3600);
    expect(earnIncome({ taskLevel: 16, rank: 'legendary' }).success).toBe(4000);
  });

  it('livello fuori scala o rango non valido = errore', () => {
    expect(() => earnIncome({ taskLevel: -1, rank: 'trained' })).toThrow(RangeError);
    expect(() => earnIncome({ taskLevel: 21, rank: 'trained' })).toThrow(RangeError);
    expect(() => earnIncome({ taskLevel: 3, rank: 'untrained' as never })).toThrow(RangeError);
  });

  it('un rango superiore non guadagna mai meno, ne il critico meno del successo', () => {
    const ranks = ['trained', 'expert', 'master', 'legendary'] as const;
    for (let level = 0; level <= 20; level++) {
      let prev = 0;
      for (const rank of ranks) {
        const r = earnIncome({ taskLevel: level, rank });
        expect(r.success).toBeGreaterThanOrEqual(prev);
        expect(r.criticalSuccess).toBeGreaterThanOrEqual(r.success);
        expect(r.success).toBeGreaterThan(r.failure);
        prev = r.success;
      }
    }
  });

  it('monete', () => {
    expect(coinsFromCopper(150)).toEqual({ gp: 1, sp: 5, cp: 0 });
    expect(coinsFromCopper(8)).toEqual({ gp: 0, sp: 0, cp: 8 });
    expect(() => coinsFromCopper(-1)).toThrow(RangeError);
  });
});

describe('prove semplici e di recupero', () => {
  it('flatCheck: pari alla CD riesce, sotto fallisce', () => {
    expect(flatCheck({ roll: 5, dc: 5 })).toBe('success');
    expect(flatCheck({ roll: 4, dc: 5 })).toBe('failure');
    expect(flatCheck({ roll: 10, dc: 11 })).toBe('failure');
    expect(flatCheck({ roll: 11, dc: 11 })).toBe('success');
  });

  it('flatCheck: CD 1 o meno riesce sempre, CD 21 o piu fallisce sempre', () => {
    expect(flatCheck({ roll: 1, dc: 1 })).toBe('success');
    expect(flatCheck({ roll: 1, dc: 0 })).toBe('success');
    expect(flatCheck({ roll: 20, dc: 21 })).toBe('failure');
  });

  it('flatCheck: tiro non valido = errore', () => {
    expect(() => flatCheck({ roll: 0, dc: 5 })).toThrow(RangeError);
    expect(() => flatCheck({ roll: 21, dc: 5 })).toThrow(RangeError);
    expect(() => flatCheck({ roll: 5, dc: Number.NaN })).toThrow(RangeError);
  });

  it('CD delle prove semplici per occultato e nascosto', () => {
    expect(flatCheckDc('concealed')).toBe(5);
    expect(flatCheckDc('hidden')).toBe(11);
    expect(() => flatCheckDc('invisible' as never)).toThrow(RangeError);
  });

  it('prova di recupero: 10 + valore di morente', () => {
    expect(recoveryCheckDc({ dying: 1 })).toBe(11);
    expect(recoveryCheckDc({ dying: 2 })).toBe(12);
    expect(recoveryCheckDc({ dying: 3 })).toBe(13);
    expect(() => recoveryCheckDc({ dying: 0 })).toThrow(RangeError);
    expect(() => recoveryCheckDc({ dying: 4 })).toThrow(RangeError);
  });
});

describe('testi del cheat sheet', () => {
  it('ogni chiave esiste in inglese e in italiano, con testo', () => {
    for (const key of GM_CHEAT_I18N_KEYS) {
      expect(typeof en[key], `EN ${key}`).toBe('string');
      expect(en[key].trim().length, `EN ${key}`).toBeGreaterThan(0);
      expect(typeof itDict[key], `IT ${key}`).toBe('string');
      expect(itDict[key].trim().length, `IT ${key}`).toBeGreaterThan(0);
    }
  });

  it('stesso insieme di chiavi gmCheat.* in EN e IT, tutte previste da GM_CHEAT_I18N_KEYS', () => {
    const enKeys = Object.keys(en).filter((k) => k.startsWith('gmCheat.')).sort();
    const itKeys = Object.keys(itDict).filter((k) => k.startsWith('gmCheat.')).sort();
    expect(itKeys).toEqual(enKeys);
    expect(enKeys).toEqual([...GM_CHEAT_I18N_KEYS].sort());
  });

  it('le sezioni sono quelle richieste e non ricopiano condizioni o azioni di abilita', () => {
    expect(CHEAT_RULE_SECTIONS.map((s) => s.id)).toEqual([
      'cover',
      'terrain',
      'dying',
      'unconscious',
      'detecting',
      'flatCheck',
    ]);
    // nessun titolo di sezione coincide con una voce di condizione del dataset (le condizioni stanno nel browser)
    for (const s of CHEAT_RULE_SECTIONS) {
      expect(['Frightened', 'Prone', 'Dying', 'Hidden', 'Stunned', 'Off-Guard']).not.toContain(en[s.titleKey]);
    }
  });

  it('le distanze in italiano sono in metri, mai in piedi', () => {
    for (const key of GM_CHEAT_I18N_KEYS) {
      expect(itDict[key], key).not.toMatch(/\b(ft|feet|piedi)\b/i);
    }
    expect(itDict['gmCheat.rule.terrain.difficult']).toContain('1,5 m');
    expect(itDict['gmCheat.rule.terrain.greater']).toContain('3 m');
  });
});

describe('modale: ricerca nelle voci e prova semplice (L14b)', () => {
  const resolveIt = (key: string) => itDict[key] ?? '';
  const resolveEn = (key: string) => en[key] ?? '';
  const ids = (query: string, resolve = resolveIt) => filterCheatSections(query, CHEAT_SECTIONS, resolve).map((s) => s.id);

  it('ricerca vuota o di soli spazi = tutte le sezioni', () => {
    expect(ids('')).toEqual(CHEAT_SECTIONS.map((s) => s.id));
    expect(ids('   ')).toHaveLength(CHEAT_SECTIONS.length);
  });

  it("'caduta' trova la sezione dei danni da caduta e non le tabelle estranee", () => {
    const found = ids('caduta');
    expect(found).toContain('falling');
    expect(found).not.toContain('income');
    expect(found).not.toContain('dc');
  });

  it('una ricerca senza corrispondenze da elenco vuoto', () => {
    expect(ids('zzzz')).toEqual([]);
    expect(ids('zzzz', resolveEn)).toEqual([]);
  });

  it('ignora maiuscole e accenti, e richiede tutte le parole', () => {
    expect(normalizeCheatSearch('  Rarità ')).toBe('rarita');
    expect(ids('RARITA')).toContain('simpleDc');
    expect(ids('porte saracinesche')).toContain('structures');
    expect(ids('caduta saracinesche')).toEqual([]);
  });

  it('trova le regole testuali per parole del testo, in entrambe le lingue', () => {
    expect(ids('copertura')).toContain('cover');
    expect(ids('cover', resolveEn)).toContain('cover');
    expect(ids('morente')).toContain('dying');
    expect(ids('reddito')).toContain('income');
  });

  it('ogni chiave di ricerca e prevista da GM_CHEAT_I18N_KEYS ed esiste in EN e IT', () => {
    for (const s of CHEAT_SECTIONS) {
      for (const key of s.searchKeys) {
        expect(GM_CHEAT_I18N_KEYS, key).toContain(key);
        expect(typeof en[key], `EN ${key}`).toBe('string');
        expect(typeof itDict[key], `IT ${key}`).toBe('string');
      }
    }
  });

  it('prova semplice: esito del d20 contro la CD in testo', () => {
    expect(flatCheckOutcomeKey({ roll: 5, dc: 5 })).toBe('gmCheat.flat.success');
    expect(flatCheckOutcomeKey({ roll: 4, dc: 5 })).toBe('gmCheat.flat.failure');
    expect(itDict[flatCheckOutcomeKey({ roll: 5, dc: 5 })]).toBe('successo');
    expect(itDict[flatCheckOutcomeKey({ roll: 4, dc: 5 })]).toBe('fallimento');
    expect(flatCheckOutcomeKey({ roll: 10, dc: flatCheckDc('hidden') })).toBe('gmCheat.flat.failure');
    expect(flatCheckOutcomeKey({ roll: 11, dc: flatCheckDc('hidden') })).toBe('gmCheat.flat.success');
  });

  it('prova semplice: solo le CD tra 2 e 20 chiedono un tiro', () => {
    expect(flatCheckNeedsRoll(5)).toBe(true);
    expect(flatCheckNeedsRoll(2)).toBe(true);
    expect(flatCheckNeedsRoll(20)).toBe(true);
    expect(flatCheckNeedsRoll(1)).toBe(false);
    expect(flatCheckNeedsRoll(21)).toBe(false);
    expect(() => flatCheckNeedsRoll(Number.NaN)).toThrow(RangeError);
  });
});

describe('modale: esito sopravvive al registro svuotato e focus nel modale (L14b, correzioni)', () => {
  it('naturalD20 legge il primo d20 del tiro, o il totale se manca', () => {
    expect(naturalD20({ total: 14, rolls: [{ sides: 20, results: [14] }] })).toBe(14);
    expect(naturalD20({ total: 9, rolls: [{ sides: 6, results: [4, 5] }, { sides: 20, results: [9] }] })).toBe(9);
    expect(naturalD20({ total: 7, rolls: [] })).toBe(7);
  });

  it('nextFocusIndex cicla in avanti e indietro e gestisce il focus fuori elenco', () => {
    expect(nextFocusIndex(3, 0, false)).toBe(1);
    expect(nextFocusIndex(3, 2, false)).toBe(0);
    expect(nextFocusIndex(3, 0, true)).toBe(2);
    expect(nextFocusIndex(3, 1, true)).toBe(0);
    expect(nextFocusIndex(3, -1, false)).toBe(0);
    expect(nextFocusIndex(3, -1, true)).toBe(2);
    expect(nextFocusIndex(0, -1, false)).toBe(-1);
  });
});

describe('gruppi, schede e condizioni (L17-2)', () => {
  const resolveIt = (key: string) => itDict[key] ?? '';
  const resolveEn = (key: string) => en[key] ?? '';
  const ids = (query: string, resolve = resolveIt) => filterCheatSections(query, CHEAT_SECTIONS, resolve).map((s) => s.id);

  it('i gruppi sono combattimento, mostri, numeri e ogni sezione sta in uno solo', () => {
    expect(CHEAT_GROUPS.map((g) => g.id)).toEqual(['combat', 'monsters', 'numbers']);
    const all = CHEAT_GROUPS.flatMap((g) => g.sections.map((s) => s.id));
    expect(new Set(all).size).toBe(all.length);
    expect(CHEAT_SECTIONS.map((s) => s.id)).toEqual(all);
    for (const g of CHEAT_GROUPS) for (const s of g.sections) expect(s.group, s.id).toBe(g.id);
  });

  it('ricerca vuota = ordine dei gruppi, combattimento per primo', () => {
    const empty = filterCheatSections('', CHEAT_SECTIONS, resolveIt);
    expect(empty.map((s) => s.id)).toEqual(CHEAT_GROUPS.flatMap((g) => g.sections.map((s) => s.id)));
    expect(empty[0].group).toBe('combat');
    expect(groupCheatSections(empty).map((g) => g.group.id)).toEqual(['combat', 'monsters', 'numbers']);
  });

  it("le sezioni preesistenti ci sono tutte (tabelle, regole brevi) e le sei di CHEAT_RULE_SECTIONS restano", () => {
    const all = CHEAT_SECTIONS.map((s) => s.id);
    for (const id of ['dc', 'simpleDc', 'xp', 'falling', 'environment', 'structures', 'forceOpen', 'income', 'cover', 'terrain', 'dying', 'unconscious', 'detecting', 'flatCheck'] as const) {
      expect(all, id).toContain(id);
    }
    expect(CHEAT_RULE_SECTIONS.map((s) => s.id)).toEqual(['cover', 'terrain', 'dying', 'unconscious', 'detecting', 'flatCheck']);
  });

  it("'grapple' e 'afferrare' trovano le manovre, in italiano e in inglese", () => {
    expect(ids('grapple')).toContain('actions-maneuvers');
    expect(ids('grapple', resolveEn)).toContain('actions-maneuvers');
    expect(ids('afferrare')).toContain('actions-maneuvers');
    expect(ids('Afferrare')).toContain('actions-maneuvers');
    expect(ids('grapple')).not.toContain('income');
  });

  it('trova per nome inglese e parola chiave anche le altre schede, regole e condizioni', () => {
    expect(ids('feint')).toContain('actions-deception');
    expect(ids('first aid')).toContain('actions-healing');
    expect(ids('map')).toContain('combat-map');
    expect(ids('flanking')).toContain('combat-flanking');
    expect(ids('persistent damage')).toContain('combat-persistent');
    expect(ids('grabbed')).toContain('conditions');
    expect(ids('afferrato')).toContain('conditions');
    expect(ids('off-guard', resolveEn)).toContain('conditions');
    expect(ids('impreparato')).toContain('conditions');
  });

  it("i nomi inglesi non entrano nella ricerca delle tabelle: 'trip' non trova le CD per livello", () => {
    expect(ids('trip')).toEqual(['actions-maneuvers']);
    expect(ids('zzzz grapple')).toEqual([]);
  });

  it('groupCheatSections toglie i gruppi vuoti dopo una ricerca', () => {
    const found = filterCheatSections('saracinesche', CHEAT_SECTIONS, resolveIt);
    expect(groupCheatSections(found).map((g) => g.group.id)).toEqual(['numbers']);
    expect(groupCheatSections([])).toEqual([]);
  });

  it('le schede d\'azione sono sei sezioni, una per gruppo di azioni, con i titoli già tradotti', () => {
    const actionSections = CHEAT_SECTIONS.filter((s) => s.kind === 'actions');
    expect(actionSections.map((s) => s.id)).toEqual([
      'actions-maneuvers', 'actions-deception', 'actions-support', 'actions-position', 'actions-stealth', 'actions-healing',
    ]);
    for (const s of actionSections) {
      expect(itDict[s.titleKey], s.id).toBeTruthy();
      expect(s.searchTerms?.length, s.id).toBeGreaterThan(0);
    }
  });

  it('condizioni frequenti: 22 voci, nome italiano come in conditionNameTranslations, id e slug senza doppioni', () => {
    expect(CHEAT_CONDITIONS).toHaveLength(22);
    expect(new Set(CHEAT_CONDITIONS.map((c) => c.id)).size).toBe(22);
    expect(new Set(CHEAT_CONDITIONS.map((c) => c.slug)).size).toBe(22);
    for (const c of CHEAT_CONDITIONS) {
      expect(itDict[conditionNameKey(c)], c.slug).toBe(getConditionNameIt(c.slug));
      expect(en[conditionNameKey(c)], c.slug).toBe(c.nameEn);
      expect(itDict[conditionEffectKey(c)].length, c.slug).toBeGreaterThan(10);
      expect(en[conditionEffectKey(c)].length, c.slug).toBeGreaterThan(10);
    }
  });

  it('Accecato e Assordato: fallimento critico automatico (Remaster), in IT e EN', () => {
    expect(itDict['gmCheat.cond.blinded.effect']).toContain('fallisci in modo critico in automatico');
    expect(itDict['gmCheat.cond.deafened.effect']).toContain('fallisci in modo critico in automatico');
    expect(en['gmCheat.cond.blinded.effect']).toContain('automatically critically fail');
    expect(en['gmCheat.cond.deafened.effect']).toContain('automatically critically fail');
  });

  it('CHEAT_FOCUSABLE include le intestazioni delle schede (summary), select e textarea', () => {
    const parts = CHEAT_FOCUSABLE.split(',').map((p) => p.trim());
    for (const wanted of ['summary', 'select:not([disabled])', 'textarea:not([disabled])', 'button:not([disabled])', 'input:not([disabled])', 'a[href]']) {
      expect(parts, wanted).toContain(wanted);
    }
  });

  it('sovrapposizione «Testo completo»: Esc chiude, Tab e Maiusc+Tab ciclano dentro il pannello', () => {
    const key = (k: string, shiftKey = false, count = 3, current = 0) => overlayKeyAction({ key: k, shiftKey, count, current });
    expect(key('Escape')).toEqual({ kind: 'close' });
    expect(key('Escape', false, 0, -1)).toEqual({ kind: 'close' });
    expect(key('Tab', false, 3, 0)).toEqual({ kind: 'focus', index: 1 });
    expect(key('Tab', false, 3, 2)).toEqual({ kind: 'focus', index: 0 });
    expect(key('Tab', true, 3, 0)).toEqual({ kind: 'focus', index: 2 });
    expect(key('Tab', false, 3, -1)).toEqual({ kind: 'focus', index: 0 });
    expect(key('Tab', true, 3, -1)).toEqual({ kind: 'focus', index: 2 });
    expect(key('Tab', false, 0, -1)).toEqual({ kind: 'ignore' });
    expect(key('Enter')).toEqual({ kind: 'ignore' });
    expect(key('a')).toEqual({ kind: 'ignore' });
  });

  it('Esc sul modale: prima svuota la ricerca, poi chiude', () => {
    expect(modalEscapeAction('grapple')).toBe('clearQuery');
    expect(modalEscapeAction('')).toBe('close');
  });

  it('ogni testo di combattimento e condizione, in italiano, è in metri e senza termini vietati', () => {
    for (const key of GM_CHEAT_I18N_KEYS) {
      expect(itDict[key], key).not.toMatch(/\b(ft|feet|piedi|sbilanciare|accerchiamento)\b/i);
    }
  });
});
