import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';

const css = readFileSync(join(__dirname, 'index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Tutti i blocchi `@media print { … }` di primo livello (corpo senza le graffe esterne). */
function printBlocks(source: string): string[] {
    const blocks: string[] = [];
    const re = /@media\s+print\s*\{/g;
    while (re.exec(source)) {
        let depth = 1;
        let i = re.lastIndex;
        while (i < source.length && depth > 0) {
            if (source[i] === '{') depth++;
            else if (source[i] === '}') depth--;
            i++;
        }
        blocks.push(source.slice(re.lastIndex, i - 1));
    }
    return blocks;
}

function tsxSources(dir: string, acc: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) tsxSources(p, acc);
        else if (p.endsWith('.tsx') && !p.endsWith('.test.tsx')) acc.push(readFileSync(p, 'utf8'));
    }
    return acc;
}

describe('stampa della scheda', () => {
    it('il layout mobile della scheda non si attiva in stampa (solo schermo)', () => {
        expect(SHEET_MOBILE_MEDIA_QUERY).toBe('screen and (max-width: 767.98px)');
    });

    it('@page sta fuori da @media (dentro @media Chromium lo ignora)', () => {
        const blocks = printBlocks(css);
        expect(blocks.length).toBeGreaterThan(0);
        for (const b of blocks) expect(b).not.toMatch(/@page/);
        expect(css).toMatch(/@page\s*\{[^}]*size:\s*A4/);
    });

    it('il blocco di stampa sblocca altezza, overflow e posizione dei contenitori a tutta altezza', () => {
        const body = printBlocks(css).join('\n');
        for (const cls of ['.desktop-layout', '.desktop-main', '.combat-column', '.desktop-content', '.tab-content', '.main-content-area']) {
            expect(body, cls).toContain(cls);
        }
        expect(body).toMatch(/height:\s*auto/);
        expect(body).toMatch(/overflow:\s*visible/);
    });

    it('ogni classe nascosta in stampa esiste ancora in un componente (niente nomi morti come .level-sidebar)', () => {
        const sources = tsxSources(join(__dirname, '..')).join('\n');
        const hide = printBlocks(css).join('\n').match(/([^{}]+)\{[^}]*display:\s*none/g) ?? [];
        const classes = new Set<string>();
        for (const rule of hide) {
            for (const m of rule.matchAll(/\.([a-z][a-z0-9_-]*)/gi)) classes.add(m[1]);
        }
        expect(classes.size).toBeGreaterThan(5);
        // nome intero (non prefisso di un altro: `.level-sidebar` non deve passare per colpa di `level-sidebar-new`)
        const missing = [...classes].filter(c => !new RegExp(`(^|[^\\w-])${c}([^\\w-]|$)`).test(sources));
        expect(missing).toEqual([]);
    });

    it('il fondo pagina in stampa e\' chiaro: color-scheme light su html (index.html lo imposta a dark) e niente transizioni', () => {
        const body = printBlocks(css).join('\n');
        expect(body).toMatch(/(:root|html)[^{}]*\{[^}]*color-scheme:\s*light\s*!important/);
        expect(body).toMatch(/transition:\s*none\s*!important/);
        expect(readFileSync(join(__dirname, '..', '..', 'index.html'), 'utf8')).toMatch(/color-scheme:\s*dark/);
    });
});
