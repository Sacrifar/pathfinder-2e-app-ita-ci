import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Fase 8, lotto 3 (punto 3.2): le traduzioni di contenuto `*.it` (~12 MB: feats, spells, equipment, equipment-combat, actions,
 * conditions, backgrounds) non devono finire nel caricamento della home. Oggi le scarica solo `loadContentTranslations()`
 * (data/i18n/index.ts, import dinamici), e questa funzione la chiamano soltanto i punti elencati qui sotto. Un punto nuovo, o un
 * import statico di uno di quei JSON, rende il test rosso: va deciso apposta (e misurato con `npm run bench:avvio -- --browser`).
 */
const SRC = join(process.cwd(), 'src');
const BULK = ['feats', 'spells', 'equipment', 'equipment-combat', 'actions', 'conditions', 'backgrounds'];

function walk(dir: string, out: string[] = []): string[] {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'pf2e' || e.name === 'generated' || e.name === 'node_modules') continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.(ts|tsx)$/.test(e.name) && !p.includes(`${sep}audit${sep}`)) out.push(p);
    }
    return out;
}
const rel = (p: string) => relative(SRC, p).split(sep).join('/');
const files = walk(SRC).map((p) => ({ path: rel(p), text: readFileSync(p, 'utf8') }));

describe('traduzioni di contenuto *.it: dove si caricano', () => {
    it('solo loadGameData, il cambio lingua e il modale oggetto personalizzato (CustomItemModal) chiamano loadContentTranslations()', () => {
        const callers = files
            .filter((f) => f.path !== 'data/i18n/index.ts' && f.path !== 'testSetup.ts' && /\bloadContentTranslations\s*\(/.test(f.text))
            .map((f) => f.path)
            .sort();
        expect(callers).toEqual([
            'components/desktop/CustomItemModal.tsx', // modale lazy aperto dalla scheda (dati gia' pronti), cerca anche i nomi italiani
            'data/gameDataLoader.ts', // dentro loadGameData(): traduzioni prima dei dati
            'hooks/useLanguage.tsx', // cambio lingua a runtime (azione dell'utente), poi ricarica
        ]);
    });

    it('nessun import statico dei JSON in blocco (solo gli import() dinamici di data/i18n/index.ts)', () => {
        const bulk = new RegExp(`from\\s+['"][^'"]*/(${BULK.join('|')})\\.it\\.json['"]|^\\s*import\\s+['"][^'"]*/(${BULK.join('|')})\\.it\\.json['"]`, 'm');
        const offenders = files.filter((f) => bulk.test(f.text)).map((f) => f.path);
        expect(offenders).toEqual([]);
        const index = files.find((f) => f.path === 'data/i18n/index.ts')!;
        for (const name of BULK) expect(index.text).toContain(`import('./${name}.it.json')`);
    });

    it('la home non importa direttamente le traduzioni', () => {
        const home = files.find((f) => f.path === 'pages/HomePage.tsx')!;
        expect(/data\/i18n|loadContentTranslations/.test(home.text)).toBe(false);
    });
});
