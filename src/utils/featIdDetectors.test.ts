import { it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';

// Ogni coppia `'slug' || x === '<_id Foundry>'` nei rilevatori deve usare il vero rawId del dato.
it('gli _id Foundry hardcoded accanto a uno slug corrispondono ai dati di gioco', async () => {
    const { getFeatById } = await import('../data');
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory()
        ? (e.name === 'module' ? [] : walk(d + '/' + e.name))
        : (/\.tsx?$/.test(e.name) && !/test/.test(e.name) ? [d + '/' + e.name] : []));
    const bad: string[] = [];
    for (const f of [...walk('src/utils'), ...walk('src/components'), ...walk('src/data')]) {
        const src = readFileSync(f, 'utf8');
        for (const m of src.matchAll(/'([a-z0-9-]+)'\s*\|\|\s*[\w.?]+\s*===\s*'([A-Za-z0-9]{16})'/g)) {
            const ft = getFeatById(m[1]);
            if (ft && ft.rawId !== m[2]) bad.push(`${f}: ${m[1]}`);
        }
    }
    expect(bad).toEqual([]);
}, 120000);

// Gli slug dei talenti mantengono apostrofi e virgole (`eidolon's-wrath`): uno slug scritto senza non scatta mai.
it('nessun rilevatore confronta featId con uno slug privato di apostrofi o virgole', async () => {
    const { getFeats } = await import('../data');
    const norm = (s: string) => s.replace(/[',]/g, '');
    const all = new Set((getFeats() as { id: string }[]).map(f => f.id));
    const stripped = new Map<string, string>();
    for (const f of getFeats() as { id: string }[]) if (/[',]/.test(f.id) && !all.has(norm(f.id))) stripped.set(norm(f.id), f.id);
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory()
        ? (e.name === 'module' || e.name === 'generated' ? [] : walk(d + '/' + e.name))
        : (/\.ts$/.test(e.name) && !/test/.test(e.name) ? [d + '/' + e.name] : []));
    const bad: string[] = [];
    for (const f of walk('src/utils')) {
        for (const m of readFileSync(f, 'utf8').matchAll(/featId\s*(?:===|!==)\s*'([a-z0-9-]+)'/g)) {
            if (stripped.has(m[1])) bad.push(`${f}: ${m[1]} -> ${stripped.get(m[1])}`);
        }
    }
    expect(bad).toEqual([]);
}, 120000);

it('Sense Ki (monaco 12) aggiunge percezione della vita imprecisa 30 ft solo dal livello della feat', async () => {
    const { createEmptyCharacter } = await import('../types');
    const { recalculateSenses } = await import('./recalcMovementSenses');
    const base = { ...createEmptyCharacter(), level: 12, feats: [{ featId: 'bbpFExz1RXCkOhnb', level: 12, source: 'class' }] } as never;
    const d = recalculateSenses(base).senseDetails?.find((s: { type: string }) => s.type === 'lifesense');
    expect(d).toMatchObject({ acuity: 'imprecise', range: 30, source: 'Sense Ki' });
    const low = recalculateSenses({ ...(base as object), level: 11 } as never);
    expect(low.senseDetails?.some((s: { type: string }) => s.type === 'lifesense') ?? false).toBe(false);
});
