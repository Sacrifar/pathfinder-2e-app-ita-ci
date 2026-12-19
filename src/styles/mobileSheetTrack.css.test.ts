/**
 * BP1 (#786): a `will-change` / `transform` on a container of the touch sheet makes it the box that `position: fixed`
 * windows are placed against, so their veil stopped below the header and the tab bar (which stayed tappable and changed
 * tab under the open window). The swipe sets the track transform inline only while it moves and clears it afterwards.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every stylesheet of the app (all of them are in this folder): the rule could come from any of them, not only the sheet's own
const folder = new URL('./', import.meta.url);
const css = readdirSync(folder).filter(file => file.endsWith('.css'))
    .map(file => readFileSync(new URL(file, folder), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
/**
 * Declarations of every rule that targets the element itself: the last part of the selector names it, with or without other
 * classes or states (`.a .b.active:hover`). `:has()` / `:not()` name other elements and `::before` is another box, so they do
 * not count.
 */
const rulesOf = (target: string) => {
    // A class or id may come anywhere in that last part; a tag (`body`) only at its start, not inside `.modal-body`
    const start = /^[.#]/.test(target) ? '' : '^';
    const names = new RegExp(`${start}${target.replace(/[.#]/g, '\\$&')}(?![\\w-])`);
    return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, selectors]) => selectors.replace(/:(has|not)\((?:[^()]|\([^()]*\))*\)/g, '').split(',')
            .map(selector => selector.trim().split(/[\s>+~]+/).pop()!)
            .some(last => !last.includes('::') && names.test(last)))
        .map(([, , body]) => body);
};
const CONFINES = /(^|[;\s])(will-change|transform|translate|scale|rotate|filter|backdrop-filter|perspective|contain|container-type)\s*:/;

describe('a 375 px le finestre in linea delle schede coprono tutto lo schermo', () => {
    // The sheet's own containers, then what is around them on the sheet page
    it.each(['.mobile-sheet-host', '.mobile-sheet-viewport', '.mobile-sheet-track', '.mobile-sheet-content', '#root', 'body', 'html'])(
        '%s non fa da riferimento agli elementi fissi', target => {
            const rules = rulesOf(target);
            expect(rules.length).toBeGreaterThan(0);
            expect(rules.filter(body => CONFINES.test(body))).toEqual([]);
        });
});
