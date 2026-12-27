import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// QA n264: a 375 la finestra «oggetto personalizzato» del pannello GM aveva la barra orizzontale per il riquadro «Effetti».
// jsdom non fa layout: qui si leggono le regole dal CSS; le misure sono in docs/report/fix-oggetto-personalizzato-375.md.
const source = (...path: string[]): string => readFileSync(join(__dirname, ...path), 'utf8').replace(/\r\n/g, '\n');
const css = (file: string): string => source(file).replace(/\/\*[\s\S]*?\*\//g, '');

/** I corpi delle regole che hanno quel selettore nel proprio elenco, uno di seguito all'altro */
const rule = (file: string, selector: string): string => {
    const found = [...css(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').some(s => s.trim() === selector));
    expect(found.length, `regola ${selector}`).toBeGreaterThan(0);
    return found.map(m => m[2]).join(';');
};
const shrinks = (body: string) => {
    expect(body).toMatch(/(^|;)\s*min-width\s*:\s*0\s*(;|$)/);
    expect(body).toMatch(/(^|;)\s*max-width\s*:\s*100%\s*(;|$)/);
};

describe('finestra oggetto personalizzato a 375: niente barra orizzontale', () => {
    it('i riquadri (fieldset) possono scendere sotto la larghezza del contenuto', () => {
        expect(rule('custom-item-modal.css', '.custom-item-modal .custom-item-section')).toMatch(/(^|;)\s*min-width\s*:\s*0\s*(;|$)/);
    });

    // Lo stile `cpm-*` arriva con l'editor degli effetti (customEffectEditorStile.dom.test.tsx), anche sul pannello GM
    it('menu e campi degli effetti si stringono', () => {
        shrinks(rule('custom-pack-modal.css', '.cpm-effects .cpm-field'));
        shrinks(rule('custom-pack-modal.css', '.cpm-add-effect select'));
        expect(rule('custom-pack-modal.css', '.cpm-field select')).toMatch(/(^|;)\s*width\s*:\s*100%\s*(;|$)/);
    });

    it('le classi delle regole sono quelle disegnate dalla finestra e dall\'editor degli effetti', () => {
        const modal = source('..', 'components', 'desktop', 'CustomItemModal.tsx');
        expect(modal).toContain('selection-modal custom-item-modal');
        expect(modal).toContain('className="custom-item-section" data-testid="custom-item-effects"');
        expect(source('..', 'components', 'desktop', 'CustomEffectEditor.tsx')).toContain('className="cpm-effects"');
    });
});
