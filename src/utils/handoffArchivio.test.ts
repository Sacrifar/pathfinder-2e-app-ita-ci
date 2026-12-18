// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  archiviaDiario, archiviaFile, controllaHandoff, extractFase, slugify, SEZIONI,
} from '../../scripts/handoff-archivia-lib.mjs';

const root = resolve(__dirname, '..', '..');

/** HANDOFF minimo conforme, con `n` righe di Diario (la 1 è la più recente). */
function handoff(n: number, eol = '\n'): string {
  const diario = Array.from({ length: n }, (_, k) => `- 2026-11-18 ${String(23 - Math.floor(k / 4)).padStart(2, '0')}:${String(59 - k).padStart(2, '0')} — evento ${k + 1}`);
  const righe = [
    '# HANDOFF', '',
    '## Testata', '- **Fase**: «Seguiti finali 2». **Branch**: x.', '',
    '## Avanzamento', 'Progetto: 100%.', '',
    '## Al lavoro', '| a | b |', '',
    '## Coda', '- niente', '',
    "## Decisioni da riportare all'utente", '- niente', '',
    '## Diario', '<!-- commento: ' + 'x'.repeat(400) + ' -->', ...diario, '',
    '## Archivio', 'Regole.', '',
  ];
  return righe.join(eol);
}

describe('handoff: slug e fase', () => {
  it('slug senza accenti e punteggiatura', () => {
    expect(slugify('Seguiti finali 2')).toBe('seguiti-finali-2');
    expect(slugify('Fase è «già» chiusa!')).toBe('fase-e-gia-chiusa');
  });
  it('estrae la fase dalla Testata', () => {
    expect(extractFase(handoff(1))).toBe('Seguiti finali 2');
    expect(extractFase('## Testata\n- **Fase**: Audit toggle. Branch: x\n')).toBe('Audit toggle');
    expect(extractFase('niente')).toBeNull();
  });
});

describe('handoff: archiviaDiario', () => {
  it('Diario di 18 righe: restano le 15 più recenti, 3 vanno via nell\'ordine in cui erano', () => {
    const t = handoff(18);
    const r = archiviaDiario(t);
    expect(r.spostate).toEqual([
      '- 2026-11-18 20:44 — evento 16',
      '- 2026-11-18 19:43 — evento 17',
      '- 2026-11-18 19:42 — evento 18',
    ]);
    expect(r.text.split('\n').filter(l => /^- .* — evento /.test(l))).toHaveLength(15);
    expect(r.text).toContain('evento 15');
    expect(r.text).not.toContain('evento 16');
    // il resto del file non cambia
    expect(r.text.replace(/^- .* — evento .*\n/gm, '')).toBe(t.replace(/^- .* — evento .*\n/gm, ''));
  });
  it('è idempotente e non tocca un Diario nei limiti', () => {
    const t = handoff(15);
    expect(archiviaDiario(t)).toEqual({ text: t, spostate: [] });
    const once = archiviaDiario(handoff(18)).text;
    expect(archiviaDiario(once)).toEqual({ text: once, spostate: [] });
  });
  it('preserva CRLF', () => {
    const r = archiviaDiario(handoff(17, '\r\n'));
    expect(r.spostate).toHaveLength(2);
    expect(r.text.includes('\r\n')).toBe(true);
    expect(r.text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });
});

describe('handoff: archiviaFile (disco)', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'handoff-'));
    mkdirSync(join(dir, 'docs'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('crea il file di diario con titolo, accoda in ordine cronologico, seconda esecuzione senza effetto', () => {
    const f = join(dir, 'docs', 'HANDOFF.md');
    writeFileSync(f, handoff(18, '\r\n'), 'utf8');
    const r = archiviaFile(f);
    expect(r.moved).toBe(3);
    const diario = join(dir, 'docs', 'handoff', 'diario', 'seguiti-finali-2.md');
    expect(r.diarioPath).toBe(diario);
    const d1 = readFileSync(diario, 'utf8');
    expect(d1.startsWith('# Diario — Seguiti finali 2\r\n')).toBe(true);
    expect(d1.endsWith(['- 2026-11-18 19:42 — evento 18', '- 2026-11-18 19:43 — evento 17', '- 2026-11-18 20:44 — evento 16', ''].join('\r\n'))).toBe(true);
    const h1 = readFileSync(f, 'utf8');
    expect(controllaHandoff(h1)).toEqual([]);

    const r2 = archiviaFile(f);
    expect(r2.moved).toBe(0);
    expect(readFileSync(f, 'utf8')).toBe(h1);
    expect(readFileSync(diario, 'utf8')).toBe(d1);
  });

  it('accoda a un diario esistente senza perdere righe', () => {
    const f = join(dir, 'docs', 'HANDOFF.md');
    const diario = join(dir, 'docs', 'handoff', 'diario', 'seguiti-finali-2.md');
    mkdirSync(join(dir, 'docs', 'handoff', 'diario'), { recursive: true });
    writeFileSync(diario, '# Diario — Seguiti finali 2\n\n- vecchia riga\n', 'utf8');
    writeFileSync(f, handoff(16), 'utf8');
    expect(archiviaFile(f).moved).toBe(1);
    expect(readFileSync(diario, 'utf8')).toBe('# Diario — Seguiti finali 2\n\n- vecchia riga\n- 2026-11-18 20:44 — evento 16\n');
  });

  it('senza riga Fase non scrive niente e segnala', () => {
    const f = join(dir, 'docs', 'HANDOFF.md');
    writeFileSync(f, handoff(18).replace('- **Fase**:', '- **Altro**:'), 'utf8');
    const before = readFileSync(f, 'utf8');
    expect(() => archiviaFile(f)).toThrow(/Fase/);
    expect(readFileSync(f, 'utf8')).toBe(before);
    expect(existsSync(join(dir, 'docs', 'handoff'))).toBe(false);
  });
});

describe('handoff: controllaHandoff', () => {
  it('un file conforme è verde (il commento lungo non conta)', () => {
    expect(controllaHandoff(handoff(15))).toEqual([]);
  });
  it('riga di 350 caratteri: rosso, con il numero di riga', () => {
    const t = handoff(3).replace('Progetto: 100%.', 'y'.repeat(350));
    const p = controllaHandoff(t);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatch(/Riga 7 troppo lunga: 350/);
  });
  it('Diario con 16 righe: rosso', () => {
    expect(controllaHandoff(handoff(16))[0]).toMatch(/Diario con 16 righe/);
  });
  it('più di 10 KB: rosso', () => {
    const t = handoff(3).replace('- niente\n\n## Decisioni', Array.from({ length: 80 }, () => '- ' + 'z'.repeat(200)).join('\n') + '\n\n## Decisioni');
    expect(controllaHandoff(t).some(m => /troppo grande/.test(m))).toBe(true);
  });
  it('sezioni mancanti, extra o fuori ordine: rosso', () => {
    expect(controllaHandoff(handoff(3).replace('## Coda', '## Altro'))[0]).toMatch(/mancano: Coda; non previste: Altro/);
    const scambiata = handoff(3).replace('## Avanzamento', '## TMP').replace('## Al lavoro', '## Avanzamento').replace('## TMP', '## Al lavoro');
    expect(controllaHandoff(scambiata)[0]).toMatch(/fuori ordine/);
    expect(SEZIONI).toHaveLength(7);
  });
  it('il docs/HANDOFF.md del repo è conforme', () => {
    expect(controllaHandoff(readFileSync(join(root, 'docs', 'HANDOFF.md'), 'utf8'))).toEqual([]);
  });
});

describe('handoff: hook PostToolUse', () => {
  const hook = join(root, '.claude', 'hooks', 'handoff-archivia.cjs');
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'handoff-hook-'));
    mkdirSync(join(dir, 'docs'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const run = (file: string) => spawnSync('node', [hook], { input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: file } }), encoding: 'utf8' });

  it('archivia e segnala il check rosso senza bloccare', () => {
    const f = join(dir, 'docs', 'HANDOFF.md');
    writeFileSync(f, handoff(17).replace('Progetto: 100%.', 'y'.repeat(350)), 'utf8');
    const r = run(f);
    expect(r.status).toBe(0);
    const ctx = JSON.parse(r.stdout).hookSpecificOutput;
    expect(ctx.hookEventName).toBe('PostToolUse');
    expect(ctx.additionalContext).toMatch(/spostate 2/);
    expect(ctx.additionalContext).toMatch(/Riga 7 troppo lunga/);
    expect(existsSync(join(dir, 'docs', 'handoff', 'diario', 'seguiti-finali-2.md'))).toBe(true);
  });
  it('file conforme: nessun output; altri file: ignorati', () => {
    const f = join(dir, 'docs', 'HANDOFF.md');
    writeFileSync(f, handoff(5), 'utf8');
    expect(run(f).stdout).toBe('');
    const altro = join(dir, 'docs', 'ALTRO.md');
    writeFileSync(altro, handoff(30), 'utf8');
    expect(run(altro).stdout).toBe('');
    expect(readFileSync(altro, 'utf8')).toBe(handoff(30));
  });
});
