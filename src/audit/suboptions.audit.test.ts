import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeats, getGear, getWeapons, getArmor, getShields, getHeritages } from '../data/pf2e-loader';
import { suboptionFindings } from './auditLib';
import { SUBOPTION_HANDLERS } from './suboptions.handlers';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';

it('suboptions parity', () => {
    for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m as 'log').mockImplementation(() => {});
    const handlers = new Set(Object.keys(SUBOPTION_HANDLERS));
    type Src = { id: string; rawId?: string; name: string; level?: number; category?: string; rules?: unknown };
    const groups: Array<[string, Src[]]> = [
        ['feat', getFeats() as Src[]], ['gear', getGear() as unknown as Src[]], ['weapon', getWeapons() as unknown as Src[]],
        ['armor', getArmor() as unknown as Src[]], ['shield', getShields() as unknown as Src[]], ['heritage', getHeritages() as unknown as Src[]],
    ];
    const rows: Array<Record<string, unknown>> = [];
    let withSub = 0, handledCount = 0;
    for (const [kind, list] of groups) {
        for (const s of list) {
            const found = suboptionFindings({ rules: s.rules, slug: s.id, rawId: s.rawId }, handlers);
            if (found.length) withSub++;
            for (const f of found) rows.push({ kind, slug: s.id, rawId: s.rawId, name: s.name, level: s.level ?? 0, category: s.category, ...f });
            if (handlers.has(s.id)) handledCount++;
        }
    }
    rows.sort((a, b) => Number(b.changesNumbers) - Number(a.changesNumbers) || String(a.kind).localeCompare(String(b.kind)) || (a.level as number) - (b.level as number));
    fs.writeFileSync(path.join(OUT, 'suboptions.json'), JSON.stringify({ sourcesFlagged: withSub, handlersDeclared: handlers.size, handledSeen: handledCount, rows }, null, 1));
});
