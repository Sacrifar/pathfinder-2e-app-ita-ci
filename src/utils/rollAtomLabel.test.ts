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

describe('Savage Critical style atoms (natural d20 and weapon proficiency)', () => {
    const itCtx = { t: (k: string) => itDict[k] ?? k, language: 'it' };
    it('are readable, never bare numbers', () => {
        expect(formatRollAtom('check:roll:total:natural:19', itCtx)).toBe('d20 naturale: 19');
        expect(formatRollAtom('item:proficiency:rank:4', itCtx)).toBe("Competenza nell'arma: Leggendario");
        expect(formatRollAtom('item:proficiency:rank:4', { t: (k: string) => enDict[k] ?? k, language: 'en' })).toBe('Weapon proficiency: Legendary');
    });
});
