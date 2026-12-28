import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { applyFeatSelection } from '../utils/featSelection';
import { parseGrantedItems } from '../utils/featChoiceParsing';
import { initializeSpellcastingForClass } from '../utils/spellcastingInitializer';
const OUT = process.env.AUDIT_OUT ?? 'audit-out';
it('grants', () => {
  for (const m of ['log','warn','error']) vi.spyOn(console, m as any).mockImplementation(() => {});
  const cbt = new Map(classes.map(c => [c.name.toLowerCase(), c]));
  const rows: any[] = [];
  for (const f of getFeats().filter(f => f.category === 'class')) {
    const cls = f.traits.map(t => cbt.get(t.toLowerCase())).find(Boolean); if (!cls) continue;
    const granted = parseGrantedItems(f).filter(g => !/\{item\|/.test(g.uuid)); if (!granted.length) continue;
    const L = Math.max(1, f.level);
    let b = { ...createEmptyCharacter(), ancestryId: ancestries[0].id, classId: cls.id, level: L } as Character; b = initializeSpellcastingForClass(b);
    let res: any; try { res = applyFeatSelection(b, { feat: f, source: 'class', slotType: 'class', level: L, grantedItems: granted }, 0); } catch (e: any) { rows.push({ name: f.name, cls: cls.name, level: f.level, error: String(e.message).slice(0, 100) }); continue; }
    const added = (res?.feats || []).filter((x: any) => x.featId !== (f.rawId || f.id)).map((x: any) => ({ id: x.featId, resolves: !!getFeatById(x.featId) }));
    rows.push({ name: f.name, cls: cls.name, level: f.level, id: f.rawId || f.id, grants: granted.map(g => g.uuid.replace('Compendium.pf2e.', '')), added });
  }
  fs.writeFileSync(path.join(OUT, 'class-grants.json'), JSON.stringify(rows));
});
