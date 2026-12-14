import { describe, it, expect } from 'vitest';
import { formatRollAtom, formatRollAtoms } from './rollAtomLabel';
import { localizeSourceName } from '../hooks/useRollAtomFormatter';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const dict: Record<string, string> = {
    'situational.atom.action': 'Action',
    'situational.atom.inflicts': 'Inflicts',
    'situational.atom.itemTrait': 'Item trait',
    'situational.atom.targetTrait': 'Target trait',
    'situational.situation.self:effect:rage': 'Rage',
};
const ctx = { t: (k: string) => dict[k] ?? k, language: 'en', entityName: (_k: string, s: string) => (s === 'fey' ? 'Fey!' : undefined) };

describe('localizeSourceName', () => {
    it('translates class feature names in Italian and leaves English untouched', () => {
        expect(localizeSourceName('Precise Strike', 'it')).toBe('Colpo Preciso');
        expect(localizeSourceName('Precise Strike', 'en')).toBe('Precise Strike');
        expect(localizeSourceName('Unknown Thing', 'it')).toBe('Unknown Thing');
    });
    it('the finisher atom has a localized label in both dictionaries', () => {
        expect(itDict['situational.situation.finisher']).toBe('Finalizzatore');
        expect(formatRollAtom('finisher', { t: k => itDict[k] ?? k, language: 'it' })).toBe('Finalizzatore');
        expect(enDict['situational.situation.finisher']).toBe('Finisher');
    });
});

describe('formatRollAtom', () => {
    it('maps the common atoms', () => {
        expect(formatRollAtom('action:force-open', ctx)).toBe('Action: Force Open');
        expect(formatRollAtom('inflicts:fatigued', ctx)).toBe('Inflicts: Fatigued');
        expect(formatRollAtom('item:trait:fear', ctx)).toBe('Item trait: Fear');
        expect(formatRollAtom('target:trait:fey', ctx)).toBe('Target trait: Fey!');
        expect(formatRollAtom('self:effect:rage', ctx)).toBe('Rage');
    });
    it('falls back to a prettified slug and joins atoms', () => {
        expect(formatRollAtom('weird:thing-here', ctx)).toBe('Thing Here');
        expect(formatRollAtoms(['action:shove', 'action:trip'], ctx)).toBe('Action: Shove, Action: Trip');
    });
    it("drops the feature's own roll option (You're Next)", () => {
        const atoms = ['action:demoralize', 'youre-next'];
        expect(formatRollAtoms(atoms, ctx, "You're Next")).toBe('Action: Demoralize');
        expect(formatRollAtoms(atoms, ctx)).toBe('Action: Demoralize, Youre Next');
        expect(formatRollAtoms(['action:shove', 'other-option'], ctx, "You're Next")).toBe('Action: Shove, Other Option');
    });
});

describe('Devise a Stratagem condition atom (weapons panel, QA v4 C-L3)', () => {
    it('reads as the action name in both languages, not "Devise A Stratagem" prettified', () => {
        const real = (d: Record<string, string>, language: string) => ({ t: (k: string) => d[k] ?? k, language });
        expect(formatRollAtom('devise-a-stratagem', real(itDict as Record<string, string>, 'it'))).toBe('Escogitare uno Stratagemma');
        expect(formatRollAtom('devise-a-stratagem', real(enDict as Record<string, string>, 'en'))).toBe('Devise a Stratagem');
    });
});

// Decisione del 2026-12-13 (coordinatore): in un gruppo «o»/«e» l'etichetta comune si scrive una volta, non a ogni voce
describe('condizioni con la stessa etichetta', () => {
    const inLanguage = (language: 'it' | 'en') => {
        const d = (language === 'it' ? itDict : enDict) as Record<string, string>;
        return { t: (k: string) => d[k] ?? k, language, entityName: (_k: string, s: string) => ({ lie: language === 'it' ? 'Mentire' : 'Lie', 'sense-motive': language === 'it' ? 'Intuire le Intenzioni' : 'Sense Motive', hide: language === 'it' ? 'Nascondersi' : 'Hide', fey: language === 'it' ? 'Folletto' : 'Fey' })[s] };
    };
    const both = ['action:lie', 'action:sense-motive'];

    it('in un «o» e in un «e», in italiano e in inglese', () => {
        expect(formatRollAtoms(both, inLanguage('it'), undefined, 'or')).toBe('Azione: Mentire o Intuire le Intenzioni');
        expect(formatRollAtoms(both, inLanguage('en'), undefined, 'or')).toBe('Action: Lie or Sense Motive');
        expect(formatRollAtoms(both, inLanguage('it'), undefined, 'and')).toBe('Azione: Mentire e Intuire le Intenzioni');
    });

    it('con voci di un\'altra etichetta o senza: quelle senza vanno per prime, per non sembrare una della serie', () => {
        expect(formatRollAtoms(['action:lie', 'target:trait:fey', 'action:hide'], inLanguage('it'), undefined, 'or'))
            .toBe('Azione: Mentire, Nascondersi o Tratto bersaglio: Folletto');
        expect(formatRollAtoms(['action:lie', 'finisher', 'action:hide'], inLanguage('it'), undefined, 'or'))
            .toBe('Finalizzatore, Azione: Mentire o Nascondersi');
    });

    it('nei gruppi interni, e non tra gruppi diversi', () => {
        const join = { op: 'and' as const, children: [{ op: 'or' as const, children: both.map(atom => ({ atom })) }, { atom: 'action:hide' }] };
        expect(formatRollAtoms([...both, 'action:hide'], inLanguage('it'), undefined, join))
            .toBe('(Azione: Mentire o Intuire le Intenzioni) e Azione: Nascondersi');
    });

    it('le negazioni e gli elenchi senza «o»/«e» restano voce per voce', () => {
        expect(formatRollAtoms(['not:action:lie', 'not:action:hide'], inLanguage('it'), undefined, 'and'))
            .toBe('non: Azione: Mentire e non: Azione: Nascondersi');
        expect(formatRollAtoms(both, inLanguage('it'))).toBe('Azione: Mentire, Azione: Intuire le Intenzioni');
    });
});

describe('Savage Critical style atoms (natural d20 and weapon proficiency)', () => {
    const itCtx = { t: (k: string) => itDict[k] ?? k, language: 'it' };
    it('are readable, never bare numbers', () => {
        expect(formatRollAtom('check:roll:total:natural:19', itCtx)).toBe('d20 naturale: 19');
        expect(formatRollAtom('item:proficiency:rank:4', itCtx)).toBe("Competenza nell'arma: Leggendario");
        expect(formatRollAtom('item:proficiency:rank:4', { t: (k: string) => enDict[k] ?? k, language: 'en' })).toBe('Weapon proficiency: Legendary');
    });
});
