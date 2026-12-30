import { describe, it, expect } from 'vitest';
import { formatRollAtom, formatRollAtoms } from './rollAtomLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const real = (d: Record<string, string>, language: string) => ({
    t: (k: string) => d[k] ?? k,
    language,
    entityName: (kind: Parameters<typeof resolveAtomEntityName>[0], slug: string) =>
        resolveAtomEntityName(kind, slug, language, (k: string) => d[k] ?? k),
});
const itCtx = real(itDict as Record<string, string>, 'it');
const enCtx = real(enDict as Record<string, string>, 'en');

/** B071: predicate qualifiers (Virtuoso/Oracle options, action variants) were shown as prettified English slugs. */
describe('predicate qualifiers in Italian (B071)', () => {
    it('action:craft names the action in Italian, not the English slug', () => {
        const text = formatRollAtom('action:craft', itCtx);
        expect(text).toBe('Azione: Fabbricare');
        expect(text).not.toMatch(/craft/i);
    });

    it('bare option atoms (lute, prophecy, fortune-telling) are Italian', () => {
        expect(formatRollAtom('lute', itCtx)).toBe('Liuto');
        expect(formatRollAtom('prophecy', itCtx)).toBe('Profezia');
        expect(formatRollAtom('fortune-telling', itCtx)).toBe('Predizione del Futuro');
        for (const atom of ['lute', 'prophecy', 'fortune-telling']) expect(formatRollAtom(atom, itCtx)).not.toBe(formatRollAtom(atom, enCtx));
    });

    it('Perform specialties are Italian after the action name', () => {
        expect(formatRollAtom('action:perform:play-an-instrument', itCtx)).toBe('Azione: Esibirsi: Suonare uno Strumento');
        expect(formatRollAtom('action:perform:story-telling', itCtx)).toBe('Azione: Esibirsi: Narrazione');
        expect(formatRollAtom('action:perform:singing', itCtx)).toBe('Azione: Esibirsi: Canto');
    });

    it('action variants (craft, impersonate, administer-first-aid) have an Italian qualifier', () => {
        expect(formatRollAtom('action:craft:woodworking', itCtx)).toBe('Azione: Fabbricare: Falegnameria');
        expect(formatRollAtom('action:craft:paint', itCtx)).toBe('Azione: Fabbricare: Pittura');
        expect(formatRollAtom('action:impersonate:living', itCtx)).toBe('Azione: Impersonare: Vivente');
        // "stabilize" is also the pick "Stabilize your timestream": inside this action it is the first-aid variant
        expect(formatRollAtom('action:administer-first-aid:stabilize', itCtx)).toBe('Azione: Prestare Primo Soccorso: Stabilizzare');
        expect(formatRollAtom('action:administer-first-aid:stop-bleeding', itCtx)).toBe("Azione: Prestare Primo Soccorso: Arrestare l'Emorragia");
        expect(formatRollAtoms(['action:craft', 'lute'], itCtx)).toBe('Azione: Fabbricare, Liuto');
    });

    it('English keeps the readable English labels', () => {
        expect(formatRollAtom('action:administer-first-aid:stop-bleeding', enCtx)).toBe('Action: Administer First Aid: Stop Bleeding');
        expect(formatRollAtom('action:craft:woodworking', enCtx)).toBe('Action: Craft: Woodworking');
        expect(formatRollAtom('lute', enCtx)).toBe('Lute');
    });
});
