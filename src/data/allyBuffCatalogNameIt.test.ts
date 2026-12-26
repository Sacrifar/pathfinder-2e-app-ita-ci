/**
 * Titolo della carta dell'effetto ricevuto: ogni voce `rules` del catalogo con nome italiano lo mostra in italiano
 * (prima «Hopeful Athamaru» e «Commander's Banner» restavano in inglese: la definizione non portava `nameIt`).
 */
import { describe, expect, it } from 'vitest';
import { ALLY_BUFF_CATALOG, ALLY_RULES_EFFECT_PREFIX, getAllyRulesEffectDef } from './allyBuffCatalog';
import { effectNameIt, getEffectById } from './effectLibrary';

describe('catalogo alleati: titolo italiano della carta', () => {
    const withNameIt = ALLY_BUFF_CATALOG.filter(e => e.source.type === 'rules' && e.nameIt);

    it('il catalogo ha voci `rules` con nome italiano', () => {
        expect(withNameIt.length).toBeGreaterThan(0);
    });

    it.each(withNameIt.map(e => [e.key, e.nameIt!] as const))('%s -> %s', (key, nameIt) => {
        const def = getEffectById(`${ALLY_RULES_EFFECT_PREFIX}${key}`) ?? getAllyRulesEffectDef(`${ALLY_RULES_EFFECT_PREFIX}${key}`);
        expect(def).toBeDefined();
        expect(effectNameIt(def!)).toBe(nameIt);
    });
});
