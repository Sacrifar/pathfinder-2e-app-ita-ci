import { describe, it, expect } from 'vitest';
import { it as itDict } from '../i18n/it';
import { en } from '../i18n/en';
import { resolveAtomEntityName } from './useRollAtomFormatter';
import { formatRollAtoms } from '../utils/rollAtomLabel';
import { localizeSourceName } from '../utils/sourceNameLabel';

// B531: il predicato «solo se: Arcane Propulsion» (atomo `enhancement:arcane-propulsion`, miglioria dell'Automa = talento)
// restava in inglese in italiano, mentre la fonte della stessa riga era già «Propulsione Arcana».
const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const label = (lang: 'it' | 'en') => {
    const t = lang === 'it' ? tIt : tEn;
    return formatRollAtoms(['enhancement:arcane-propulsion'], { t, language: lang, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, lang, t) }, 'Arcane Propulsion-x');
};

describe('atomo «enhancement:<talento>» nel predicato «solo se:»', () => {
    it('in italiano mostra il nome IT del talento, non quello inglese', () => {
        const text = label('it');
        expect(text).toBe('Propulsione Arcana');
        expect(text).not.toContain('Arcane Propulsion');
    });
    it('in inglese resta il nome inglese', () => {
        expect(label('en')).toBe('Arcane Propulsion');
    });
});

// Correttivo SF-L3: `enhancement:<talento>:<scelta>` (arcane-locomotion:increase, magical-resistance:all, automaton-lore:arc-expert):
// il talento è il primo segmento, il resto è la scelta; prima tutto lo slug era preso per il nome del talento.
const labelOf = (atom: string, lang: 'it' | 'en') => {
    const t = lang === 'it' ? tIt : tEn;
    return formatRollAtoms([atom], { t, language: lang, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, lang, t) });
};

describe('atomo «enhancement:<talento>:<scelta>»', () => {
    it('arcane-locomotion:increase: nome IT del talento, scelta separata, niente «:increase» grezzo', () => {
        const text = labelOf('enhancement:arcane-locomotion:increase', 'it');
        expect(text.startsWith(`${localizeSourceName('Arcane Locomotion', 'it')}: `)).toBe(true);
        expect(text.startsWith('Arcane Locomotion')).toBe(false);
        expect(text).not.toContain(':increase');
        expect(text.split(': ')).toHaveLength(2);
    });
    it('in inglese: «Arcane Locomotion: Increase»', () => {
        expect(labelOf('enhancement:arcane-locomotion:increase', 'en')).toBe('Arcane Locomotion: Increase');
    });
    it('magical-resistance:all: talento localizzato + scelta, senza slug grezzo', () => {
        const text = labelOf('enhancement:magical-resistance:all', 'it');
        expect(text.startsWith(`${localizeSourceName('Magical Resistance', 'it')}: `)).toBe(true);
        expect(text).not.toContain(':all');
        expect(labelOf('enhancement:magical-resistance:all', 'en')).toMatch(/^Magical Resistance: \S/);
    });
    it('scelta senza traduzione: prettificata («Arc Expert»), talento comunque localizzato', () => {
        // Scelta fuori tabella: ripiego prettificato, talento localizzato
        const text = labelOf('enhancement:automaton-lore:foo-bar', 'it');
        expect(text.startsWith(`${localizeSourceName('Automaton Lore', 'it')}: `)).toBe(true);
        expect(text).toMatch(/: Foo Bar$/);
        expect(text).not.toMatch(/automaton-lore/);
    });
    it('l\'atomo a due segmenti resta invariato', () => {
        expect(labelOf('enhancement:arcane-propulsion', 'it')).toBe('Propulsione Arcana');
        expect(labelOf('enhancement:arcane-propulsion', 'en')).toBe('Arcane Propulsion');
    });
});

// Seguito SF-L3: scelte dei talenti tradotte (tabella talento+scelta in choiceLabel.ts)
describe('scelte dei talenti negli atomi «enhancement»: traduzione', () => {
    const lore = localizeSourceName('Automaton Lore', 'it');
    const loco = localizeSourceName('Arcane Locomotion', 'it');
    const resist = localizeSourceName('Magical Resistance', 'it');
    it.each([
        ['enhancement:arcane-locomotion:increase', `${loco}: Velocità aumentata`],
        ['enhancement:arcane-locomotion:climb', `${loco}: Scalata`],
        ['enhancement:arcane-locomotion:swim', `${loco}: Nuoto`],
        ['enhancement:magical-resistance:all', `${resist}: Tutte le resistenze`],
        ['enhancement:magical-resistance:increase', `${resist}: Resistenza aumentata`],
        ['enhancement:automaton-lore:arc-expert', `${lore}: Arcano Esperto`],
        ['enhancement:automaton-lore:cra-master', `${lore}: Artigianato Maestro`],
    ])('it: %s → %s', (atom, expected) => {
        expect(labelOf(atom, 'it')).toBe(expected);
    });
    it('«increase» ha un significato per talento: due talenti, due termini', () => {
        expect(labelOf('enhancement:arcane-locomotion:increase', 'it')).not.toBe(labelOf('enhancement:magical-resistance:increase', 'it').replace(resist, loco));
    });
    it('en: «Arc Expert» diventa «Arcana Expert», le altre scelte restano prettificate', () => {
        expect(labelOf('enhancement:automaton-lore:arc-expert', 'en')).toBe('Automaton Lore: Arcana Expert');
        expect(labelOf('enhancement:automaton-lore:cra-master', 'en')).toBe('Automaton Lore: Crafting Master');
        expect(labelOf('enhancement:arcane-locomotion:increase', 'en')).toBe('Arcane Locomotion: Increase');
    });
    it('scelta vuota: solo il nome del talento, senza «: »', () => {
        expect(labelOf('enhancement:arcane-locomotion:', 'it')).toBe(loco);
        expect(labelOf('enhancement:arcane-locomotion:', 'en')).toBe('Arcane Locomotion');
    });
    it('un altro atomo che finisce con «increase» non prende la traduzione del talento', () => {
        expect(labelOf('some-item:increase', 'it')).toBe('Increase');
        expect(labelOf('self:effect:increase', 'it')).not.toContain('aumentata');
    });
});

describe('nome della fonte nelle velocità/sensi situazionali della testata', () => {
    it('lingua it → nome italiano; en → invariato', () => {
        expect(localizeSourceName('Arcane Propulsion', 'it')).toBe('Propulsione Arcana');
        expect(localizeSourceName('Fledgling Flight', 'it')).toBe('Volo Incerto');
        expect(localizeSourceName('Arcane Propulsion', 'en')).toBe('Arcane Propulsion');
    });
});
