import { describe, it, expect } from 'vitest';
import {
  feetToMetersText, convertFeetInItalianText as c, convertJsonText,
} from '../../scripts/convert-feet-it-json.mjs';

describe('feetToMetersText', () => {
  it.each([
    [5, '1,5'], [10, '3'], [15, '4,5'], [30, '9'], [25, '7,5'], [1000, '300'], [2, '0,6'], [5280, '1.584'],
  ])('%i ft -> %s m', (ft, m) => expect(feetToMetersText(ft)).toBe(m));
});

describe('convertFeetInItalianText', () => {
  it.each([
    ['a 30 ft da te', 'a 9 m da te'],
    ['emanazione di 10 o 15 ft', 'emanazione di 3 o 4,5 m'],
    ['9 m (30 ft)', '9 m'],
    ['udito impreciso 9 metri (30 ft)', 'udito impreciso 9 metri'],
    ['spazio di 1,5 metri (5 ft), agisce', 'spazio di 1,5 metri, agisce'],
    ['30 ft (9 m) di raggio', '9 m di raggio'],
    ['da 5 a 10 ft di distanza', 'da 1,5 a 3 m di distanza'],
    ['una distanza di 5, 10, 15 o 20 ft', 'una distanza di 1,5, 3, 4,5 o 6 m'],
    ['una scala di 10-15 ft', 'una scala di 3-4,5 m'],
    ['un muro di 20-foot per 10 piedi', 'un muro di 6 m per 3 m'],
    ['penalità di circostanza di –10 ft alle sue Velocità', 'penalità di circostanza di –3 m alle sue Velocità'],
    ['fino a 1.000 ft di distanza', 'fino a 300 m di distanza'],
    ['aumenta di 5 ft. Come', 'aumenta di 1,5 m. Come'],
    ['<p>Raggio 20 piedi</p>', '<p>Raggio 6 m</p>'],
    ['velocità 30 ft/round e 25 ft', 'velocità 9 m/round e 7,5 m'],
    ['Velocità 20 ft, scavare 20 ft;</li>', 'Velocità 6 m, scavare 6 m;</li>'],
    ['@Template[burst|distance:20]{esplosione con raggio di 20 ft} centrata su di te', '@Template[burst|distance:20]{esplosione con raggio di 6 m} centrata su di te'],
  ])('%s', (input, expected) => expect(c(input)).toBe(expected));

  it('converte superfici e volumi come m² e m³ (non come distanze)', () => {
    expect(c('un\'area fino a 10 ft quadrati e 1 ft quadrato')).toBe('un\'area fino a 0,9 m² e 0,09 m²');
    expect(c('area non superiore a 2,000 ft quadrati')).toBe('area non superiore a 180 m²');
    expect(c('fino a 10.000 ft quadrati')).toBe('fino a 900 m²');
    expect(c('fino a 5 ft cubi e 1 piede cubo')).toBe('fino a 0,135 m³ e 0,027 m³');
  });

  it('non tocca miglia, parole, piedi del corpo, ID, dadi e riferimenti Foundry', () => {
    const untouched = [
      'entro 100 miglia (o verso un altro piano)',
      'ai piedi di una statua e in piedi',
      'un numero di ft pari al suo incremento',
      'diversi ft e manipolare i capelli',
      'Scegli un\'area fino a 1 piede cubo',
      '2d6 danni e 1d4 ft',
      'ID wPHZhgKzNw4VcCFt e 2jWVNdVlbJq84dfT',
      '@UUID[Compendium.pf2e.equipment-srd.Item.Ladder (10-foot)]{Scala}',
      '[[/r 1d4#Additional 5-foot bursts]]',
      'Left Soft craft 3rd',
    ];
    for (const s of untouched) expect(c(s)).toBe(s);
  });

  it('converte l\'etichetta ma non i parametri dell\'annotazione', () => {
    expect(c('@Template[line|distance:40|width:5]{linea di 40 ft per 5 ft}')).toBe(
      '@Template[line|distance:40|width:5]{linea di 12 m per 1,5 m}',
    );
  });

  it('lascia l\'HTML circostante intatto e gestisce NBSP e il trattino', () => {
    expect(c('<strong>Gittata</strong> 60 ft<br />')).toBe('<strong>Gittata</strong> 18 m<br />');
    expect(c('\\u003cp\\u003e30 ft\\n')).toBe('\\u003cp\\u003e9 m\\n');
    expect(c('riga\\n15 ft di raggio')).toBe('riga\\n4,5 m di raggio');
    expect(c('muro 5-ft spesso')).toBe('muro 1,5 m spesso');
  });
});

describe('convertJsonText', () => {
  it('converte i valori ma non le chiavi e preserva il resto del file', () => {
    const raw = '{\r\n  "names": {\r\n    "Ladder (10-foot)": "Scala (10 ft)",\r\n    "Pole": "Palo da 10 ft"\r\n  },\r\n  "n": 3\r\n}';
    const { text, changed } = convertJsonText(raw);
    expect(changed).toBe(2);
    expect(text).toBe(raw.replace('Scala (10 ft)', 'Scala (3 m)').replace('Palo da 10 ft', 'Palo da 3 m'));
    expect(Object.keys(JSON.parse(text).names)).toEqual(['Ladder (10-foot)', 'Pole']);
  });
});
