// Gli a capo della descrizione dell'Eidolon (#610) stanno nel CSS della finestra, non in uno stile in linea.
// Il CSS dei modali non si calcola in jsdom: si controllano il sorgente del componente e il file di stile.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const component = readFileSync(resolve(__dirname, 'SummonerModal.tsx'), 'utf8');
const css = readFileSync(resolve(__dirname, '../../styles/summoner-modal.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(m => ({ selectors: m[1].split(',').map(s => s.trim()), body: m[2] }));

describe('finestra dell\'Evocatore: a capo della descrizione dell\'Eidolon', () => {
    it.each(['eidolon-description', 'eidolon-description-full'])('.%s tiene gli a capo con una regola limitata alla finestra', name => {
        expect(component).toContain(`className="${name}">`);
        const selector = `:where(.summoner-modal-content) .${name}`;
        const own = rules.filter(r => r.selectors.includes(selector));
        expect(own.some(r => /(^|;)\s*white-space\s*:\s*pre-line\s*;/.test(r.body)), selector).toBe(true);
    });

    it('nessuno stile in linea per gli a capo', () => {
        expect(component).not.toContain('whiteSpace');
    });
});
