import { describe, expect, it } from 'vitest';
import { DAMAGE_TYPES, DAMAGE_TYPE_SLUGS, damageTypeIt, persistentDamageIt, PERSISTENT_DAMAGE_SLUGS, TYPED_DAMAGE_WORDS } from './damageTypes';
import { parsePF2EAnnotations, ITALIAN_TRANSLATIONS } from '../utils/pf2eAnnotationParser';
import { monsterDamageTextIt } from '../utils/monsterTextIt';

/* La forma discorsiva del danno persistente, tipo per tipo: gli aggettivi precedono «persistente» («danni spirituali persistenti»),
 * gli altri seguono con «da» («danni persistenti da fuoco»). Mai «da spirituale», «da sonico», «da vitale» o «da senza tipo». */
const FORMS: Record<string, [string, string]> = {
  bludgeoning: ['1 danno contundente persistente', '2d6 danni contundenti persistenti'],
  piercing: ['1 danno perforante persistente', '2d6 danni perforanti persistenti'],
  slashing: ['1 danno tagliente persistente', '2d6 danni taglienti persistenti'],
  mental: ['1 danno mentale persistente', '2d6 danni mentali persistenti'],
  spirit: ['1 danno spirituale persistente', '2d6 danni spirituali persistenti'],
  sonic: ['1 danno sonoro persistente', '2d6 danni sonori persistenti'],
  bleed: ['1 danno persistente da sanguinamento', '2d6 danni persistenti da sanguinamento'],
  fire: ['1 danno persistente da fuoco', '2d6 danni persistenti da fuoco'],
  cold: ['1 danno persistente da freddo', '2d6 danni persistenti da freddo'],
  electricity: ['1 danno persistente da elettricità', '2d6 danni persistenti da elettricità'],
  acid: ['1 danno persistente da acido', '2d6 danni persistenti da acido'],
  force: ['1 danno persistente da forza', '2d6 danni persistenti da forza'],
  vitality: ['1 danno persistente da vitalità', '2d6 danni persistenti da vitalità'],
  void: ['1 danno persistente da vuoto', '2d6 danni persistenti da vuoto'],
  poison: ['1 danno persistente da veleno', '2d6 danni persistenti da veleno'],
  untyped: ['1 danno persistente senza tipo', '2d6 danni persistenti senza tipo'],
  // La precisione non e' mai persistente (non sta in PERSISTENT_DAMAGE_SLUGS): la riga fissa solo cosa fa la funzione con un tipo senza aggettivo
  precision: ['1 danno persistente da precisione', '2d6 danni persistenti da precisione'],
};

describe('danno persistente in italiano, tipo per tipo', () => {
  it('la tabella copre tutti i tipi di danno', () => {
    expect(Object.keys(FORMS).sort()).toEqual([...DAMAGE_TYPE_SLUGS].sort());
  });

  it.each(Object.entries(FORMS))('%s: singolare e plurale, dalla parola italiana del tipo', (slug, [one, many]) => {
    const word = damageTypeIt(slug)!;
    expect(persistentDamageIt('1', [word])).toBe(one);
    expect(persistentDamageIt('2d6', [word])).toBe(many);
  });

  it.each(PERSISTENT_DAMAGE_SLUGS)('%s: la stessa forma dalle descrizioni (@Damage) e dai Colpi dei mostri', slug => {
    const many = FORMS[slug][1];
    expect(parsePF2EAnnotations(`subisce @Damage[2d6[persistent,${slug}]] danni.`, 'it')).toBe(`subisce ${many}.`);
    expect(parsePF2EAnnotations(`subisce anche @Damage[2d6[persistent,${slug}]].`, 'it')).toBe(`subisce anche ${many}.`);
    if (slug !== 'untyped') expect(monsterDamageTextIt(`2d6 persistent ${slug}`)).toBe(many);
  });

  // Il parser aveva parole sue («sonico», «vitale»): ora sono quelle della tabella, in ogni percorso
  it.each(DAMAGE_TYPE_SLUGS.filter(slug => slug !== 'untyped'))('%s: la tabella del parser usa la parola di damageIt', slug => {
    expect((ITALIAN_TRANSLATIONS as Record<string, string>)[slug]).toBe(damageTypeIt(slug));
  });

  it('sonic e vitality: descrizioni, Colpi dei mostri e difese dicono «sonoro» e «da vitalità»', () => {
    const ita = (text: string) => parsePF2EAnnotations(text, 'it');
    expect(ita('@Damage[2d6[sonic]]')).toBe('2d6 sonoro');
    expect(ita('@Damage[2d6[vitality]]')).toBe('2d6 vitalità');
    expect(ita('subisce @Damage[2d6[sonic]] danni.')).toBe('subisce 2d6 danni sonori.');
    expect(ita('subisce @Damage[2d6[vitality]] danni.')).toBe('subisce 2d6 danni da vitalità.');
    expect(ita('subisce @Damage[2d6[sonic]] danni sonori.')).toBe('subisce 2d6 danni sonori.');
    expect(ita('subisce @Damage[2d6[vitality]] danni da vitalità.')).toBe('subisce 2d6 danni da vitalità.');
    expect(monsterDamageTextIt('2d6 sonic plus 1d6 vitality')).toBe('2d6 sonoro più 1d6 vitalità');
    expect(itDict['defense.adj.vitality' as keyof typeof itDict]).toBe('da vitalità');
    expect(itDict['defense.adj.sonic' as keyof typeof itDict]).toBe('sonori');
  });

  it('le parole che il parser usa per sonico e vitale diventano quelle del glossario', () => {
    expect(persistentDamageIt('2d6', ['sonico'])).toBe('2d6 danni sonori persistenti');
    expect(persistentDamageIt('2d6', ['vitale'])).toBe('2d6 danni persistenti da vitalità');
  });

  it('il testo che dice già il tipo dopo l\'annotazione non lo ripete, in nessuno dei due ordini', () => {
    const ita = (text: string) => parsePF2EAnnotations(text, 'it');
    expect(ita('subisce @Damage[2d6[persistent,spirit]] danni spirituali persistenti.')).toBe('subisce 2d6 danni spirituali persistenti.');
    expect(ita('subisce @Damage[2d6[persistent,mental]] danni persistenti mentali.')).toBe('subisce 2d6 danni persistenti mentali.');
    expect(ita('subisce @Damage[1d6[persistent,sonic]] danni sonori persistenti.')).toBe('subisce 1d6 danni sonori persistenti.');
  });
});
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { localizeSpellDamage } from '../utils/spellText';
import { PERSISTENT_DAMAGE_TYPES } from '../services/gmCombatantConditions';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

describe('parole che il giocatore può scrivere', () => {
  it('nessuna parola indica due tipi diversi', () => {
    const slugs = new Map<string, Set<string>>();
    for (const [word, slug] of TYPED_DAMAGE_WORDS) slugs.set(word, (slugs.get(word) ?? new Set<string>()).add(slug));
    expect([...slugs].filter(([, found]) => found.size > 1).map(([word, found]) => `${word}: ${[...found].join(', ')}`)).toEqual([]);
  });

  it('sono tutte minuscole e senza spazi ai lati, come il testo con cui si confrontano', () => {
    for (const [word] of TYPED_DAMAGE_WORDS) expect(word).toBe(word.trim().toLowerCase());
  });
});

describe('tabella dei tipi di danno', () => {
  it('ogni tipo ha etichette, gruppo e icona; gli slug sono unici', () => {
    expect(new Set(DAMAGE_TYPE_SLUGS).size).toBe(DAMAGE_TYPES.length);
    for (const d of DAMAGE_TYPES) {
      expect(d.it).toBeTruthy();
      expect(d.en).toBeTruthy();
      expect(d.icon, d.slug).toBeTruthy();
    }
  });

  it('glossario: cold «freddo», spirit «spirituale»', () => {
    expect(damageTypeIt('cold')).toBe('freddo');
    expect(damageTypeIt('spirit')).toBe('spirituale');
  });

  it('le chiavi damage.* coincidono con la tabella (it ed en)', () => {
    for (const d of DAMAGE_TYPES) {
      expect(itDict[`damage.${d.slug}`], `it damage.${d.slug}`).toBe(cap(d.it));
      expect(en[`damage.${d.slug}`], `en damage.${d.slug}`).toBe(cap(d.en));
    }
  });

  it('le chiavi gm.damageType.* esistenti coincidono con la tabella', () => {
    for (const d of DAMAGE_TYPES) {
      if (itDict[`gm.damageType.${d.slug}`] === undefined) continue;
      expect(itDict[`gm.damageType.${d.slug}`], d.slug).toBe(d.it);
      expect(en[`gm.damageType.${d.slug}`], d.slug).toBe(d.en);
    }
  });

  it('localizeSpellDamage traduce ogni tipo con la tabella', () => {
    for (const d of DAMAGE_TYPES) expect(localizeSpellDamage(`2d6 ${d.slug}`, 'it')).toBe(`2d6 ${d.it}`);
  });

  it('i tipi persistenti del GM coincidono con la tabella', () => {
    expect([...PERSISTENT_DAMAGE_TYPES].sort()).toEqual([...PERSISTENT_DAMAGE_SLUGS].sort());
    for (const s of PERSISTENT_DAMAGE_SLUGS) expect(DAMAGE_TYPE_SLUGS).toContain(s);
  });
});
