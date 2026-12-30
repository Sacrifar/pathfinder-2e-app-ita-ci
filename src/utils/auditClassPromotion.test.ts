import { describe, it, expect } from 'vitest';
// @ts-expect-error modulo .mjs senza tipi
import * as lib from '../../scripts/audit-class-lib.mjs';

const L = lib as any;

const row = (file: string, note: string, extra: object = {}) => ({ file, name: 'x', status: 'P', priority: 'M', note, ...extra });

describe('K5: schemi ricorrenti (normalizzazione e raggruppamento)', () => {
  it('3 note quasi uguali (prefissi, classe, coda diverse) -> un solo schema', () => {
    const rows = [
      row('archetype-barbarian.md', 'senza regole; nessun riferimento: scelta del talento barbaro (meta\' livello) non offerta; nessun rif.'),
      row('archetype-fighter.md', 'regole: ActiveEffectLike; solo contatore flag: scelta del talento combattente (meta\' livello) non offerta; rif: pets'),
      row('archetype-animist.md', 'senza regole; nessun riferimento: scelta di un talento animista (meta\' livello) non offerta; nessun rif.'),
      row('archetype-cleric.md', 'nessun riferimento: scelta del talento chierico (meta\' livello) non offerta, solo il contatore flag'),
    ];
    const r = L.groupRecurringPatterns(rows);
    expect(r).toHaveLength(1);
    expect(r[0].count).toBe(4);
    expect(r[0].files).toHaveLength(4);
    expect(r[0].sample).toBe('scelta del talento barbaro (meta\' livello) non offerta');
  });

  it('un frammento "nessun rif." senza frase non e\' uno schema', () => {
    expect(L.noteFragments('senza regole; nessun rif.')).toEqual([]);
    expect(L.noteFragments('regole: FlatModifier; nessun riferimento: foo bar; rif: x')).toEqual(['foo bar']);
  });

  it('meno di 3 file -> nessuno schema', () => {
    expect(L.groupRecurringPatterns([row('a.md', 'scelta del talento mago non offerta'), row('b.md', 'scelta del talento ladro non offerta')])).toHaveLength(0);
  });

  it('il nome della classe e il genere ("di un talento") non separano lo schema', () => {
    const k = (n: string) => L.normalizeNote(L.noteFragments(n)[0]);
    expect(k('nessun riferimento: scelta di un talento animista (meta\' livello) non offerta'))
      .toBe(k('solo contatore flag: scelta del talento cineticista (meta\' livello) non offerta'));
  });
});

describe('K5: regola di promozione', () => {
  const feat = (o: object) => ({ type: 'FEAT', status: 'P', priority: 'L', note: '', ...o });

  it('talento P/D con "scelta", "non offerta" o "predicato non letto" -> M', () => {
    expect(L.promotePriority(feat({ note: 'scelta non registrata' }))).toBe('M');
    expect(L.promotePriority(feat({ status: 'D', note: 'selettore non offerta' }))).toBe('M');
    // riga reale: Counterclockwork Focus (archetype-shieldmarshal), priorita' L scritta a mano
    expect(L.promotePriority(feat({ status: 'D', note: 'regole: RollOption+DamageDice+AdjustStrike; DamageDice/AdjustStrike con predicato non letti; nessun rif.' }))).toBe('M');
    expect(L.promotePriority(feat({ note: 'un predicato non letto' }))).toBe('M');
  });

  it('non tocca altri tipi, stati o note, e non abbassa', () => {
    expect(L.promotePriority(feat({ type: 'CF', note: 'scelta non offerta' }))).toBe('L');
    expect(L.promotePriority(feat({ status: 'A', note: 'scelta non offerta' }))).toBe('L');
    expect(L.promotePriority(feat({ status: 'B', note: 'scelta non offerta' }))).toBe('L');
    expect(L.promotePriority(feat({ note: 'competenza di lancio senza voce' }))).toBe('L');
    expect(L.promotePriority(feat({ priority: 'H', note: 'scelta non offerta' }))).toBe('H');
    expect(L.promotePriority(feat({ priority: 'M', note: 'qualcosa' }))).toBe('M');
  });

  it('parseRows applica la promozione e promotedRows la elenca (Counterclockwork Focus esce M)', () => {
    const md = [
      '## Class feature (1)', '', '| Voce | Liv | Az | Stato | Fonte | Note | Pri |', '|---|---|---|---|---|---|---|',
      '| Una CF | 1 | P | D | V | scelta non offerta | L |', '',
      '## Talenti (1)', '', '| Voce | Liv | Az | Stato | Fonte | Note | Pri |', '|---|---|---|---|---|---|---|',
      '| Counterclockwork Focus | 10 | P | D | V | regole: RollOption+DamageDice+AdjustStrike; DamageDice/AdjustStrike con predicato non letti; nessun rif. | L |',
    ].join('\n');
    const rows = L.parseRows('archetype-shieldmarshal.md', md);
    expect(rows.map((r: { name: string; priority: string }) => [r.name, r.priority])).toEqual([['Una CF', 'L'], ['Counterclockwork Focus', 'M']]);
    expect(L.promotedRows(rows).map((r: { name: string }) => r.name)).toEqual(['Counterclockwork Focus']);
  });
});

describe('K5: M/H aperti da piu\' di un ciclo', () => {
  const registry = [
    '| ID | Data | Fonte | Area | Sintomo | Causa | Fix | Audit | Classe |',
    '|---|---|---|---|---|---|---|---|---|',
    '| B092 | 2026-11-12 | revisione | incantesimi | Competenza Perfect Ki: Holy Bloom non rappresentabile | un blocco | aperto | visto | regola-sbagliata |',
    '| B122 | 2026-11-12 | revisione | talenti | Claim Cardinal Domains non implementato | incompleta | aperto | visto | testo-non-regole |',
    '| B130 | 2026-11-12 | qa | talenti | Longsword chiuso | x | PR #1 | visto | testo-non-regole |',
    '| B140 | 2026-11-12 | qa | layout | Holy Bloom ma audit fuori | x | aperto | fuori | layout |',
    '| B150 | 2026-11-13 | audit | talenti | Chronoskimmer Dedication di oggi | x | aperto | visto | suboptions-ui |',
  ].join('\n');
  const indice = [
    '| File | Data | Fase | PR | Esito | Seguiti |', '|---|---|---|---|---|---|',
    '| [a.md](a.md) | 2026-11-13 | Fase C | #3 | ok | no |',
    '| [b.md](b.md) | 2026-11-13 | Fase B | #2 | ok | no |',
    '| [c.md](c.md) | 2026-11-12 | Fase A | #1 | ok | no |',
  ].join('\n');
  const rows = [
    { file: 'archetype-rose-warden.md', name: 'Holy Bloom', status: 'D', priority: 'L' },
    { file: 'archetype-godling.md', name: 'Claim Cardinal Domains', status: 'B', priority: 'L' },
    { file: 'archetype-chronoskimmer.md', name: 'Chronoskimmer Dedication', status: 'D', priority: 'M' },
    { file: 'archetype-godling.md', name: 'Altra Voce Lunga', status: 'A', priority: 'L' },
  ];

  it('parsePhaseDates e cyclesOpen: conta le fasi chiuse dopo la scoperta, non quelle dello stesso giorno', () => {
    const dates = L.parsePhaseDates(indice);
    expect(dates).toEqual(['2026-11-13', '2026-11-13', '2026-11-12']);
    expect(L.cyclesOpen('2026-11-12', dates)).toBe(2);
    expect(L.cyclesOpen('2026-11-13', dates)).toBe(0);
  });

  it('elenca Holy Bloom e Claim Cardinal Domains con priorita\' effettiva M; esclude chiusi, "fuori" e quelli di un solo ciclo', () => {
    const items = L.longOpenItems({ bugs: L.parseBugRegistry(registry), rows, phaseDates: L.parsePhaseDates(indice) });
    expect(items.map((i: { bug: string }) => i.bug)).toEqual(['B092', 'B122']);
    expect(items[0].rows[0]).toMatchObject({ name: 'Holy Bloom', priority: 'L', effective: 'M' });
    expect(items[1].rows[0]).toMatchObject({ name: 'Claim Cardinal Domains', effective: 'M' });
  });

  it('il blocco e\' sostituito fra i marcatori e il resto del file non cambia; due giri danno lo stesso testo', () => {
    const items = L.longOpenItems({ bugs: L.parseBugRegistry(registry), rows, phaseDates: L.parsePhaseDates(indice) });
    const block = L.renderLongOpenSection(items);
    expect(block).toContain('Holy Bloom');
    expect(block).toContain('Claim Cardinal Domains');
    const original = '# Titolo\n\nintro\n\n## (a) Stato\n\ntesto a mano\n';
    const once = L.replaceMarkedBlock(original, block);
    const twice = L.replaceMarkedBlock(once, block);
    expect(twice).toBe(once);
    expect(once.replace(block, '').replace(/\n{3,}/g, '\n\n')).toBe(original);
    expect(once.indexOf(L.LONG_OPEN_START)).toBeLessThan(once.indexOf('## (a) Stato'));
  });

  it('un nome contenuto in un altro nome dello stesso report vale una volta sola (nome piu\' lungo)', () => {
    const bugs = L.parseBugRegistry('| B110 | 2026-11-12 | audit | talenti | Malleable Mental Forge: scelta assente | x | aperto | visto | testo-non-regole |');
    const r = [
      { file: 'archetype-mind-smith.md', name: 'Mental Forge', status: 'B', priority: 'L' },
      { file: 'archetype-mind-smith.md', name: 'Malleable Mental Forge', status: 'B', priority: 'L' },
    ];
    const items = L.longOpenItems({ bugs, rows: r, phaseDates: L.parsePhaseDates(indice) });
    expect(items[0].rows.map((x: { name: string }) => x.name)).toEqual(['Malleable Mental Forge']);
  });
});
