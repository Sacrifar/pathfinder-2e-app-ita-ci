import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { DOMAINS, getDomainSpells, getSelectedDomains, getAdvancedDomainOptions, getAlternateDomainOptions } from './clericDomainSystem';
import { processClassSpellExtras } from './classSpellExtras';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { getFeats } from '../data/pf2e-loader';

vi.mock('../services/gmSession', () => ({}));

const dom = Object.keys(DOMAINS).filter(d => DOMAINS[d].advancedSpellId);
const mk = (level: number, feats: Array<{ featId: string; level: number; choices?: string[] }>, extra: Partial<Character> = {}): Character =>
    ({
        classId: getClassIdByName('Cleric'), level, deityId: 'deity-gorum', classSpecializationId: 'doctrine_warpriest',
        feats: feats.map(f => ({ source: 'class', ...f })),
        spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } },
        ...extra,
    } as unknown as Character);

describe('domini del Chierico', () => {
    it('lo spell avanzato arriva solo dal talento Advanced Domain, non dal livello', () => {
        const base = mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }]);
        const spells = getDomainSpells(base);
        expect(spells.map(s => s.isAdvanced)).toEqual([false]);
        const withFeat = mk(8, [
            { featId: 'domain-initiate', level: 1, choices: [dom[0]] },
            { featId: 'advanced-domain', level: 8, choices: [dom[0]] },
        ]);
        expect(getDomainSpells(withFeat).map(s => s.isAdvanced)).toEqual([false, true]);
    });
    it('Advanced Domain richiede un dominio gia posseduto', () => {
        const c = mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }, { featId: 'uR44wELN9OlU68cL', level: 8, choices: [dom[1]] }]);
        expect(getDomainSpells(c).some(s => s.isAdvanced)).toBe(false);
        expect(getAdvancedDomainOptions(mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }]))).toEqual([dom[0]]);
    });
    it('Expanded Domain Initiate aggiunge un dominio alternativo con il suo incantesimo iniziale', () => {
        const base = mk(4, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }], { deityId: 'deity-pharasma' });
        const alt = getAlternateDomainOptions(base);
        expect(alt.length).toBeGreaterThan(0);
        const c = mk(4, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }, { featId: 'expanded-domain-initiate', level: 4, choices: [alt[0]] }], { deityId: 'deity-pharasma' });
        expect(getSelectedDomains(c)).toEqual([dom[0], alt[0]]);
        expect(processClassSpellExtras(c).spellcasting!.focusSpells).toContain(DOMAINS[alt[0]].initialSpellId);
    });
    it('un talento sopra il livello corrente non conta', () => {
        const c = mk(3, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }, { featId: 'expanded-domain-initiate', level: 4, choices: [dom[1]] }]);
        expect(getSelectedDomains(c)).toEqual([dom[0]]);
    });
    it('i due talenti espongono la scelta del dominio', () => {
        const f = (id: string) => getFeats().find(x => x.id === id)!;
        expect(parseFeatChoices(f('expanded-domain-initiate')).some(c => c.optionsSource === 'deityAlternateDomains')).toBe(true);
        const adv = parseFeatChoices(f('advanced-domain')).find(c => c.optionsSource === 'ownedClericDomains')!;
        expect(getChoiceOptions(adv, mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }]))).toEqual([dom[0]]);
    });
});

describe('Maker of Miracles', () => {
    const slots = { 9: { max: 2, used: 0 }, 10: { max: 1, used: 0 } };
    it('aggiunge un secondo slot di 10o rango', () => {
        const mkL = (feats: string[]) => mk(20, feats.map(featId => ({ featId, level: 20 })));
        const c = processClassSpellExtras({ ...mkL(['maker-of-miracles']), spellcasting: { ...mkL([]).spellcasting!, spellSlots: slots } } as Character);
        expect(c.spellcasting!.spellSlots[10].max).toBe(2);
        const n = processClassSpellExtras({ ...mkL([]), spellcasting: { ...mkL([]).spellcasting!, spellSlots: slots } } as Character);
        expect(n.spellcasting!.spellSlots[10].max).toBe(1);
    });
});

describe('punti focus del Chierico', () => {
    it('uno per ogni incantesimo di focalizzazione (iniziali e avanzati), massimo 3', async () => {
        const { calculateMaxFocusPoints } = await import('./focusCalculator');
        const one = mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }]);
        expect(calculateMaxFocusPoints(one)).toBe(1);
        const two = mk(8, [{ featId: 'domain-initiate', level: 1, choices: [dom[0]] }, { featId: 'advanced-domain', level: 8, choices: [dom[0]] }]);
        expect(calculateMaxFocusPoints(two)).toBe(2);
        const many = mk(8, [dom[0], dom[1], dom[2]].map(d => ({ featId: 'domain-initiate', level: 1, choices: [d] })).concat([{ featId: 'advanced-domain', level: 8, choices: [dom[0]] }] as never));
        expect(calculateMaxFocusPoints(many)).toBe(3);
    });
});
