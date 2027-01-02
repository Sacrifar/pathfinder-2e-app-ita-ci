/**
 * QA giro F, riga 18: la spunta «Oath Of The Slayer Double» era in inglese nel pannello situazionale. Controllo della causa: ogni atomo `self:effect:*`
 * delle regole di supplemento che ha un nome proprio nel pannello deve averlo in italiano e in inglese (frase `situational.situation.<atomo>`),
 * a meno che il pannello lo risolva da solo (talento omonimo, condizione, entità tradotta).
 */
import { describe, expect, it } from 'vitest';
import { FEAT_SUPPLEMENT_RULES } from './featSupplementRules';
import { getFeats } from './pf2e-loader';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { hasFixedRollOptionName, rollOptionToggleName } from '../utils/rollOptionToggleName';

const tIt = (k: string) => (italian as Record<string, string>)[k] ?? k;

function collectAtoms(node: unknown, out: Set<string>) {
    if (typeof node === 'string') { if (node.startsWith('self:effect:')) out.add(node); return; }
    if (Array.isArray(node)) { node.forEach(n => collectAtoms(n, out)); return; }
    if (node && typeof node === 'object') Object.values(node).forEach(n => collectAtoms(n, out));
}

describe('spunte delle regole di supplemento: nome italiano', () => {
    it('Oath of the Slayer raddoppiato ha una frase in italiano e in inglese', () => {
        const key = 'situational.situation.self:effect:oath-of-the-slayer-double';
        expect((italian as Record<string, string>)[key]).toBeTruthy();
        expect((english as Record<string, string>)[key]).toBeTruthy();
        expect((italian as Record<string, string>)[key]).not.toBe((english as Record<string, string>)[key]);
    });

    it('nessun atomo self:effect:* resta senza nome italiano', () => {
        const atoms = new Set<string>();
        collectAtoms(FEAT_SUPPLEMENT_RULES, atoms);
        const featSlugs = new Set(getFeats().map(f => f.id));
        const missing = [...atoms].filter(atom => {
            const last = atom.split(':').pop()!;
            const key = `situational.situation.${atom}`;
            if (tIt(key) !== key) return false;
            if (featSlugs.has(last) || hasFixedRollOptionName(atom)) return false;
            if (/^self:condition:/.test(atom)) return false;
            return !(resolveAtomEntityName('named', last, 'it', tIt) ?? rollOptionToggleName(atom, 'it'));
        });
        expect(missing).toEqual([]);
    });
});
