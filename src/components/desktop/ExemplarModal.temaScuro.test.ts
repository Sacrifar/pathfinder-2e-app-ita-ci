// QA n259: nel tema scuro il riquadro «Ikon selezionati» (e le altre superfici dell'Esemplare) era chiaro.
// Il CSS dei modali non si calcola in jsdom: si controllano le dichiarazioni del file.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../../styles/exemplar-modal.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');

/** Regole di primo livello e dentro le media query: [selettore, dichiarazioni]. */
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]] as const);

const luminance = (hex: string): number => {
    const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
    const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Colori chiari (hex, o bianco semitrasparente coprente) in una dichiarazione di sfondo. */
const lightColors = (value: string): string[] => [
    ...[...value.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].filter(m => luminance(m[1]) > 0.6).map(m => m[0]),
    ...[...value.matchAll(/rgba\(\s*255,\s*255,\s*255,\s*([\d.]+)\)/g)].filter(m => Number(m[1]) >= 0.4).map(m => m[0]),
];

describe('exemplar-modal.css nel tema scuro', () => {
    it('nessuno sfondo chiaro nei riquadri dell\'Esemplare', () => {
        const offenders = rules.flatMap(([selector, body]) =>
            [...body.matchAll(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/g)]
                .flatMap(m => lightColors(m[1]).map(c => `${selector}: ${c}`)));
        expect(offenders).toEqual([]);
    });

    it('revisione #600 B1: i testi «nessun…» usano il grigio leggibile del tema', () => {
        for (const selector of ['.no-ikons', ':where(.exemplar-modal-content) .no-results', '.no-active-ikon', ':where(.exemplar-modal-content) .no-feats']) {
            const body = rules.find(([s]) => s === selector)?.[1] ?? '';
            expect(body, selector).toContain('color: var(--desktop-text-muted)');
        }
    });

    it('revisione #600 B2: le classi condivise con altri modali non si toccano fuori dalla finestra', () => {
        const shared = /^\.(section-title|subsection-title|class-description|class-info|filter-group|warning-message|feat-item|feat-name)\b/;
        const unscoped = rules.flatMap(([selector]) => selector.split(',').map(s => s.trim()).filter(s => shared.test(s)));
        expect(unscoped).toEqual([]);
    });

    it('i titoli «Ikon selezionati» usano il colore del testo del tema', () => {
        // il titolo della Panoramica è un .subsection-title, quello della Scintilla un h4
        for (const selector of ['.exemplar-modal-content .subsection-title', '.spark-all-ikons h4']) {
            const colored = rules.filter(([s, body]) => s.split(',').map(x => x.trim()).includes(selector) && /(^|;)\s*color\s*:/.test(body));
            expect(colored.at(-1)?.[1], selector).toContain('color: var(--desktop-text)');
        }
    });
});
