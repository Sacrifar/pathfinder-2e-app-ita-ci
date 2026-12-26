import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// QA n269: a 375 px il contatore degli slot nell'intestazione andava a capo («5/» sopra «5»).
// jsdom non fa layout: si leggono le regole dal CSS.
const read = (file: string): string => readFileSync(join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
const css = read('desktop.css');
const rule = (selector: string): string => {
    const start = css.indexOf(`\n${selector} {`);
    expect(start, `regola ${selector}`).toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('}', start));
};

describe('contatore degli slot nell\'intestazione di rango', () => {
    it('non va a capo e non si restringe', () => {
        const count = rule('.slot-icons .slot-count');
        expect(count).toMatch(/white-space:\s*nowrap/);
        expect(count).toMatch(/flex:\s*0 0 auto/);
    });

    it('il gruppo scintille + contatore non cede spazio al titolo', () => {
        expect(rule(':where(.spell-level-header) .slot-icons')).toMatch(/flex-shrink:\s*0/);
    });

    it('il CSS mobile non ridefinisce contatore né gruppo', () => {
        expect(read('mobile-character-sheet.css')).not.toMatch(/\.slot-(count|icons)\b/);
    });
});
