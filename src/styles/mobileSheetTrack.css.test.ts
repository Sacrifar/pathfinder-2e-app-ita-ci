/**
 * BP1 (#786): a `will-change` / `transform` on a container of the touch sheet makes it the box that `position: fixed`
 * windows are placed against, so their veil stopped below the header and the tab bar (which stayed tappable and changed
 * tab under the open window). The swipe sets the track transform inline only while it moves and clears it afterwards.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./mobile-character-sheet.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Declarations of every rule whose selector ENDS on the class (the rules for that element, not for its children). */
const rulesOf = (className: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some(selector => new RegExp(`\\.${className}$`).test(selector.trim())))
    .map(([, , body]) => body);

describe('a 375 px le finestre in linea delle schede coprono tutto lo schermo', () => {
    it.each(['mobile-sheet-host', 'mobile-sheet-viewport', 'mobile-sheet-track', 'mobile-sheet-content'])(
        '.%s non fa da riferimento agli elementi fissi', className => {
            const rules = rulesOf(className);
            expect(rules.length).toBeGreaterThan(0);
            expect(rules.join(';')).not.toMatch(/(^|[;\s])(will-change|transform|translate|scale|rotate|filter|backdrop-filter|perspective|contain|container-type)\s*:/);
        });
});
