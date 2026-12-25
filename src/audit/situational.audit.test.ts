/* Audit harness (situational effects, Batch 12). Counts predicated effect rules by how the sheet resolves them; asserts nothing. */
import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats, getHeritages, getBackgrounds, getGear } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate } from '../utils/activeRules';
import { classifyAtom } from '../utils/situationalToggles';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const KEYS = new Set(['Sense', 'BaseSpeed', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'CreatureSize', 'FlatModifier']);

it('situational predicates: toggle / optional roll modifier / unresolved', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const ch = { ...createEmptyCharacter(), classId: classes[0].id, level: 20 } as Character;
    const sources: Array<{ name: string; rules?: unknown }> = [
        ...getFeats(), ...getHeritages(), ...getBackgrounds(), ...getGear(),
    ] as Array<{ name: string; rules?: unknown }>;
    const stat = { total: 0, toggle: 0, rollModifier: 0, unresolved: 0 };
    const byAtom: Record<string, number> = {};
    const unresolved: Array<{ source: string; key: string; atoms: string[] }> = [];
    for (const src of sources) {
        for (const rule of (Array.isArray(src.rules) ? src.rules : []) as Array<{ key?: string; predicate?: unknown; selector?: unknown }>) {
            if (!KEYS.has(String(rule.key)) || rule.predicate === undefined) continue;
            const facts = buildSheetFacts(ch, { collect: true });
            const outcome = evaluateSheetPredicate(rule.predicate, facts);
            if (outcome === 'fail') continue;
            if (outcome === 'pass' && facts.needed.size === 0) continue;
            stat.total++;
            const toggles = [...facts.needed].filter(a => classifyAtom(a) === 'toggle' || classifyAtom(a) === 'condition');
            if (toggles.length > 0) {
                stat.toggle++;
                toggles.forEach(a => { byAtom[a] = (byAtom[a] || 0) + 1; });
            } else if (rule.key === 'FlatModifier') stat.rollModifier++;
            else {
                stat.unresolved++;
                unresolved.push({ source: src.name, key: String(rule.key), atoms: JSON.stringify(rule.predicate).match(/"[^"]+"/g)?.slice(0, 3) ?? [] });
            }
        }
    }
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'situational.json'), JSON.stringify({ stat, topToggles: Object.entries(byAtom).sort((a, b) => b[1] - a[1]).slice(0, 40), unresolved: unresolved.slice(0, 200) }, null, 1));
    process.stderr.write(`SITUATIONAL ${JSON.stringify(stat)}\n`);
});
