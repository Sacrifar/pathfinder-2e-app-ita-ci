import { describe, it, expect } from 'vitest';
import { domainLabel, sortByDisplayName, sortOpts } from './browseData';
import { formatEidolonSense } from '../../utils/eidolonSenses';
import { heritageTranslations } from '../../data/translations';
import { getSpecializationsForClass, getClassIdByName } from '../../data/classSpecializations';

describe('seguiti traduzione e /browse', () => {
    it('sortOpts ordina i livelli per numero', () => {
        expect(sortOpts(['10', '5', '1', '20', '2'])).toEqual(['1', '2', '5', '10', '20']);
    });
    it('nessun nome italiano di retaggio finisce con "(BB)"', () => {
        const bad = Object.entries(heritageTranslations).filter(([, v]) => /\(BB\)/.test(v.nameIt));
        expect(bad).toEqual([]);
    });
    it('i sensi degli eidolon sono localizzati', () => {
        const t = (k: string) => ({ 'senses.low-light-vision': 'Visione crepuscolare', 'senses.darkvision': 'Scurovisione', 'senses.motion-sense': 'Percezione del Movimento', 'senses.precise': 'preciso', 'unit.ft': 'ft' } as Record<string, string>)[k] ?? k;
        expect(formatEidolonSense('low-light vision', t)).toBe('Visione crepuscolare');
        expect(formatEidolonSense('motion sense (precise) 60 ft', t)).toBe('Percezione del Movimento (preciso) 60 ft');
        expect(formatEidolonSense('motion sense (precise) 60 ft', t, 'it')).toBe('Percezione del Movimento (preciso) 18 m');
        expect(formatEidolonSense('boh', t)).toBe('boh');
    });
    it('i nomi degli eidolon sono tradotti', () => {
        const opts = getSpecializationsForClass(getClassIdByName('Summoner')!).flatMap(s => s.options).filter(o => /Eidolon$/.test(o.name));
        expect(opts.length).toBeGreaterThanOrEqual(14);
        expect(opts.filter(o => !o.nameIt)).toEqual([]);
        expect(opts.find(o => o.name === 'Beast Eidolon')?.nameIt).toBe('Eidolon Bestia');
    });
});
import { getDeities } from '../../data/deities';
import { DOMAINS } from '../../utils/clericDomainSystem';

describe('ContentBrowser: domini divinità', () => {
    it('ogni dominio delle divinità ha una traduzione italiana diversa dal fallback inglese', () => {
        const ids = new Set(getDeities().flatMap(d => d.domains));
        const missing = [...ids].filter(id => !DOMAINS[id.toLowerCase()]?.nameIt);
        expect(missing).toEqual([]);
        expect(domainLabel('cities', 'it')).toBe('Città');
        expect(domainLabel('cities', 'en')).toBe('Cities');
    });
});

describe('ContentBrowser: ordinamento per nome mostrato', () => {
    const items = [
        { name: 'Alpha', nameIt: 'Zeta' },
        { name: 'Beta', nameIt: 'Alfa' },
        { name: 'Gamma' },
    ];
    it('in italiano ordina per nome italiano, con fallback all\'inglese', () => {
        expect(sortByDisplayName(items, 'it').map(i => i.name)).toEqual(['Beta', 'Gamma', 'Alpha']);
    });
    it('in inglese ordina per nome inglese', () => {
        expect(sortByDisplayName(items, 'en').map(i => i.name)).toEqual(['Alpha', 'Beta', 'Gamma']);
    });
});
