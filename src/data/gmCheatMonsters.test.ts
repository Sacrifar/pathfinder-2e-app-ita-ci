import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { CHEAT_GROUPS, CHEAT_SECTIONS, GM_CHEAT_I18N_KEYS, filterCheatSections, groupCheatSections } from './gmCheatSheet';
import {
  GM_CHEAT_MONSTER_I18N_KEYS,
  MONSTER_ABILITY_ENTRIES,
  MONSTER_ABILITY_REUSED_KEYS,
  MONSTER_RECHARGE_LINES,
  monsterAbilityNameKey,
  monsterAbilityTextKey,
} from './gmCheatMonsters';
import { GLOSSARY_ENTRIES } from './monsterAbilityGlossary';

const resolveIt = (key: string) => (itDict as Record<string, string>)[key] ?? '';
const resolveEn = (key: string) => (en as Record<string, string>)[key] ?? '';
const ids = (query: string, resolve = resolveIt) => filterCheatSections(query, CHEAT_SECTIONS, resolve).map((s) => s.id);

describe('gruppo Mostri del cheat sheet (L17-11): abilità dei mostri', () => {
  it('una scheda per ogni voce del glossario di L17-3, senza duplicati e senza testi copiati', () => {
    expect(MONSTER_ABILITY_ENTRIES).toBe(GLOSSARY_ENTRIES);
    expect(new Set(MONSTER_ABILITY_ENTRIES.map((e) => e.slug)).size).toBe(MONSTER_ABILITY_ENTRIES.length);
    for (const entry of MONSTER_ABILITY_ENTRIES) {
      // Il testo breve è quello del glossario: nessuna chiave gmCheat.* ne ripete il contenuto
      expect(monsterAbilityTextKey(entry), entry.slug).toBe(`gm.glossary.${entry.slug}`);
      expect((en as Record<string, string>)[monsterAbilityTextKey(entry)], `${entry.slug} en`).toBeTruthy();
      expect((itDict as Record<string, string>)[monsterAbilityTextKey(entry)], `${entry.slug} it`).toBeTruthy();
    }
  });

  it('ogni voce ha il nome in EN (uguale al nome del glossario) e in IT (non vuoto, senza termini vietati)', () => {
    for (const entry of MONSTER_ABILITY_ENTRIES) {
      const key = monsterAbilityNameKey(entry.slug);
      expect((en as Record<string, string>)[key], `${entry.slug} en`).toBe(entry.name);
      const italian = (itDict as Record<string, string>)[key];
      expect(italian, `${entry.slug} it`).toBeTruthy();
      expect(italian, `${entry.slug} it vietati`).not.toMatch(/\b(ft|feet|piedi|sbilanciare|accerchiamento)\b/i);
    }
  });

  it('il nome italiano di una voce con effetto sul Colpo è quello della sua manovra (`strike.nameIt`)', () => {
    const withStrike = MONSTER_ABILITY_ENTRIES.filter((e) => e.strike);
    expect(withStrike.length).toBeGreaterThan(5);
    for (const entry of withStrike) {
      expect((itDict as Record<string, string>)[monsterAbilityNameKey(entry.slug)], entry.slug).toBe(entry.strike!.nameIt);
    }
  });

  it('le chiavi di costo e prova delle schede, riusate dal glossario, esistono in EN e IT', () => {
    for (const key of MONSTER_ABILITY_REUSED_KEYS) {
      expect((en as Record<string, string>)[key], key).toBeTruthy();
      expect((itDict as Record<string, string>)[key], key).toBeTruthy();
    }
  });

  it('«grab», «afferrare», «constrict», «stritolare», «swallow» e «inghiottire» trovano la sezione, in IT e in EN', () => {
    // I nomi inglesi valgono in entrambe le lingue; quelli italiani solo con l'interfaccia italiana
    for (const q of ['grab', 'constrict', 'swallow', 'tremorsense']) {
      expect(ids(q), q).toContain('monster-abilities');
      expect(ids(q, resolveEn), `${q} en`).toContain('monster-abilities');
    }
    for (const q of ['afferrare', 'stritolare', 'inghiottire', 'percezione tellurica']) expect(ids(q), q).toContain('monster-abilities');
    // il nome pre-Remaster («Negative Healing») e quello senza trattino
    expect(ids('negative healing')).toContain('monster-abilities');
    expect(ids('low light vision')).toContain('monster-abilities');
  });

  it('una parola estranea o il testo lungo di una scheda non fanno comparire la sezione', () => {
    expect(ids('zzzz')).toEqual([]);
    expect(ids('saracinesche')).not.toContain('monster-abilities');
    expect(ids('caduta')).not.toContain('monster-abilities');
  });
});

describe('gruppo Mostri del cheat sheet (L17-11): ricariche', () => {
  it('sette righe di regola, tutte in EN e IT, senza piedi', () => {
    expect(MONSTER_RECHARGE_LINES).toHaveLength(7);
    for (const key of MONSTER_RECHARGE_LINES) {
      expect(resolveEn(key).trim().length, `en ${key}`).toBeGreaterThan(20);
      expect(resolveIt(key).trim().length, `it ${key}`).toBeGreaterThan(20);
      expect(resolveIt(key), key).not.toMatch(/\b(ft|feet|piedi)\b/i);
    }
  });

  it('usa i termini D5: Ricarica, In ricarica, Pronta, Frequenza', () => {
    const text = MONSTER_RECHARGE_LINES.map(resolveIt).join(' ');
    for (const term of ['Ricarica', 'In ricarica', 'Pronta', 'Frequenza']) expect(text, term).toContain(term);
    expect(text).toContain('1d4');
  });

  it('«ricarica», «frequenza», «breath weapon» e «1d4 rounds» trovano la sezione', () => {
    for (const q of ['ricarica', 'frequenza', 'breath weapon', '1d4 rounds', 'cooldown', 'recharge']) {
      expect(ids(q), q).toContain('monster-recharge');
    }
    expect(ids('income')).not.toContain('monster-recharge');
  });
});

describe('gruppo Mostri del cheat sheet (L17-11): indice e chiavi', () => {
  it('ricerca vuota = ordine dei gruppi, con Mostri al secondo posto e le sezioni dei mostri in fila', () => {
    const empty = filterCheatSections('', CHEAT_SECTIONS, resolveIt);
    expect(groupCheatSections(empty).map((g) => g.group.id)).toEqual(['combat', 'monsters', 'numbers']);
    expect(CHEAT_GROUPS[1].id).toBe('monsters');
    expect(CHEAT_GROUPS[1].sections.map((s) => s.id)).toEqual(['monster-abilities', 'monster-recharge', 'xp']);
    expect(empty.map((s) => s.id)).toEqual(CHEAT_GROUPS.flatMap((g) => g.sections.map((s) => s.id)));
  });

  it('le chiavi nuove sono registrate in GM_CHEAT_I18N_KEYS ed esistono in EN e IT', () => {
    for (const key of GM_CHEAT_MONSTER_I18N_KEYS) {
      expect(GM_CHEAT_I18N_KEYS, key).toContain(key);
      expect((en as Record<string, string>)[key], `en ${key}`).toBeTruthy();
      expect((itDict as Record<string, string>)[key], `it ${key}`).toBeTruthy();
    }
    // 53 nomi (uno per voce del glossario) + titoli, suggerimento, etichetta del Colpo e 7 righe di regola
    expect(GM_CHEAT_MONSTER_I18N_KEYS).toHaveLength(GLOSSARY_ENTRIES.length + 4 + 7);
  });
});
