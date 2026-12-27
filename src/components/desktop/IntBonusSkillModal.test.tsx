import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types';

let currentLanguage: 'en' | 'it' = 'it';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => {
        const dict = (currentLanguage === 'it' ? itDict : en) as Record<string, string>;
        return { t: (key: string) => dict[key] ?? key, language: currentLanguage };
    },
}));

import { IntBonusSkillModal } from './IntBonusSkillModal';

/** Le sigle mostrate accanto alle abilità, senza doppioni. */
const badges = () => {
    const out = renderToStaticMarkup(<IntBonusSkillModal character={{} as Character} onClose={() => {}} onApply={() => {}} />);
    return [...new Set([...out.matchAll(/<span class="badge source">([^<]*)<\/span>/g)].map(m => m[1]))].sort();
};

/** FL-13: «Guadagni 1 abilità addestrate» — singolare con una, plurale con più. Con due aumenti a INT nello stesso livello: 2 */
describe('IntBonusSkillModal: singolare e plurale delle abilità guadagnate (FL-13)', () => {
    const withInt = (levelUp: Array<'int' | 'str'>, previous?: Record<number, string[]>): Character => {
        const empty = createEmptyCharacter();
        return { ...empty, level: 10, abilityBaseScores: { int: 14 }, abilityBoosts: { ...empty.abilityBoosts, levelUp: { 5: levelUp } }, ...(previous ? { intBonusSkills: previous } : {}) } as Character;
    };
    const text = (character: Character, lang: 'en' | 'it', level = 5) => {
        currentLanguage = lang;
        const markup = renderToStaticMarkup(<IntBonusSkillModal character={character} level={level} onClose={() => {}} onApply={() => {}} />);
        return markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    };
    beforeEach(() => { currentLanguage = 'it'; });

    it('una abilità: «Guadagni 1 abilità addestrata» (italiano) e «You gain 1 trained skill» (inglese)', () => {
        const ch = withInt(['int']);
        expect(text(ch, 'it')).toContain('Guadagni 1 abilità addestrata da questo aumento');
        expect(text(ch, 'it')).not.toContain('1 abilità addestrate');
        expect(text(ch, 'en')).toContain('You gain 1 trained skill from this increase');
        expect(text(ch, 'en')).not.toContain('skill(s)');
    });
    it('più abilità: il plurale resta', () => {
        // a level without a level-up boost gives 0: use a stored count through two slots (INT 16 -> 18 -> 20 would need two boosts in one level)
        const ch = withInt(['int', 'int']);
        expect(text(ch, 'it')).toMatch(/Guadagni [2-9] abilità addestrate/);
        expect(text(ch, 'en')).toMatch(/You gain [2-9] trained skills/);
    });
    it('«già selezionate dai livelli precedenti»: una sola → «già selezionata», «skill already selected»', () => {
        const base = createEmptyCharacter();
        const ch = { ...withInt(['int']), intBonusSkills: { 2: ['Arcana'] }, abilityBoosts: { ...base.abilityBoosts, levelUp: { 2: ['int'], 5: ['int'] } } } as Character;
        expect(text(ch, 'it')).toContain('1 abilità già selezionata dai livelli precedenti');
        expect(text(ch, 'en')).toContain('1 skill already selected from previous levels');
    });
});

describe('IntBonusSkillModal: doppione con un altro livello (correttivo 2 della #824, R14)', () => {
    beforeEach(() => { currentLanguage = 'it'; });
    const applyDisabled = (character: Character, level: number) => {
        const markup = renderToStaticMarkup(<IntBonusSkillModal character={character} level={level} onClose={() => {}} onApply={() => {}} />);
        return /<button class="modal-btn modal-btn-primary"[^>]*disabled/.test(markup);
    };
    const sheet = (picks: Record<number, string[]>): Character => {
        const empty = createEmptyCharacter();
        return {
            ...empty, level: 10, abilityBaseScores: { int: 14 }, intBonusSkills: picks, variantRules: { ...empty.variantRules!, gradualAbilityBoosts: true },
            abilityBoosts: { ...empty.abilityBoosts, levelUp: { 2: ['int'], 10: ['int'] } },
        } as Character;
    };

    it('Arcano salvato al 2° e al 10°: «Applica» spento, finché non si sceglie un\'altra abilità', () => {
        expect(applyDisabled(sheet({ 2: ['Arcana'], 10: ['Arcana'] }), 10)).toBe(true);
        expect(applyDisabled(sheet({ 2: ['Arcana'], 10: ['Medicine'] }), 10)).toBe(false);
    });

    // Rilievo L2 16: il grado lo fissa il talento, il posto speso lì non dà nulla
    it('Sapienza dei Pettegolezzi salvata al 10°: «Applica» spento col talento Gossip Lore, acceso senza', () => {
        // Gossip Lore richiede la Dedizione del Dandy: senza, il talento non ha effetto
        const gossip: Character['feats'] = [
            { featId: 'dandy-dedication', level: 2, source: 'class', slotType: 'class' },
            { featId: 'gossip-lore', level: 4, source: 'class', slotType: 'class' },
        ];
        const saved = sheet({ 2: ['Arcana'], 10: ['Gossip Lore'] });
        expect(applyDisabled({ ...saved, feats: gossip }, 10)).toBe(true);
        expect(applyDisabled(saved, 10)).toBe(false);
        expect(applyDisabled({ ...sheet({ 2: ['Arcana'], 10: ['Sailing Lore'] }), feats: gossip }, 10)).toBe(false);
    });
});

describe('IntBonusSkillModal: sigle delle caratteristiche (T17)', () => {
    beforeEach(() => { currentLanguage = 'it'; });

    it('in italiano le sigle sono quelle italiane', () => {
        expect(badges()).toEqual(['CAR', 'DES', 'FOR', 'INT', 'SAG']);
    });

    it('in inglese restano STR, DEX, INT, WIS, CHA', () => {
        currentLanguage = 'en';
        expect(badges()).toEqual(['CHA', 'DEX', 'INT', 'STR', 'WIS']);
    });
});
