/* Audit harness (class feats). Writes raw data to the scratchpad; asserts nothing. */
import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../utils/spellcastingInitializer';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const strip = (h: string) => h.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clean = (c: any) => { const o = JSON.parse(JSON.stringify(c)); delete o.id; delete o.createdAt; delete o.updatedAt; return o; };

function diffPaths(a: any, b: any, p = '', out: string[] = [], depth = 0): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (depth >= 2 || typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b) || Array.isArray(a)) { out.push(p); return out; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffPaths(a[k], b[k], p ? p + '.' + k : k, out, depth + 1);
  return out;
}

function build(classId: string, level: number, feats: any[]): Character {
  let b = { ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId, level, feats } as Character;
  b = initializeSpellcastingForClass(b); b = updateSpellSlotsForLevel(b);
  return recalculateCharacter(recalculateCharacter(b));
}

it('class feats diff', () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const classByTrait = new Map(classes.map(c => [c.name.toLowerCase(), c]));
  const feats = getFeats().filter(f => f.category === 'class');
  const baselines = new Map<string, any>();
  const rows: any[] = [];
  for (const f of feats) {
    const cls = f.traits.map(t => classByTrait.get(t.toLowerCase())).find(Boolean);
    const rules: any[] = f.rules || [];
    const text = strip(f.rawDescription || f.description || '');
    const row: any = { allTraits: f.traits, name: f.name, id: f.rawId || f.id, level: f.level, cls: cls?.name, traits: f.traits.filter(t => classByTrait.has(t.toLowerCase())), actionType: f.actionType,
      ruleKeys: [...new Set(rules.map(r => r.key))], text };
    if (!cls) { row.error = 'no-class-trait'; rows.push(row); continue; }
    const L = Math.min(20, Math.max(1, f.level));
    row.testLevel = L;
    try {
      const key = cls.id + ':' + L;
      if (!baselines.has(key)) baselines.set(key, clean(build(cls.id, L, [])));
      const base = baselines.get(key);
      const withF = clean(build(cls.id, L, [{ featId: f.rawId || f.id, level: L, source: 'class', slotType: 'class' }]));
      const ch = diffPaths(base, withF);
      row.changed = ch;
      row.featsAdded = (withF.feats?.length ?? 0) - (base.feats?.length ?? 0);
      row.rules = rules.map(r => ({ key: r.key, selector: r.selector, path: r.path, value: typeof r.value === 'object' ? 'obj' : r.value, mode: r.mode, uuid: r.uuid, pred: r.predicate ? 1 : 0, type: r.type, label: r.label }));
    } catch (e: any) { row.error = String(e.message || e).slice(0, 200); }
    rows.push(row);
  }
  fs.writeFileSync(path.join(OUT, 'class-raw.json'), JSON.stringify(rows));
});
