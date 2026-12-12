import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById, getFeats, getHeritages } from '../data';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { checkPrerequisites } from './prereqValidator';

const heritageId = (name: string) => {
    const h = getHeritages().find(x => x.name === name);
    if (!h) throw new Error(`heritage not found: ${name}`);
    return h.id;
};

const withHeritage = (ancestry: string, heritage: string): Character => ({
    ...createEmptyCharacter(),
    level: 13,
    ancestryId: ancestries.find(a => a.name === ancestry)!.id,
    heritageId: heritageId(heritage),
});

const feat = (slug: string) => {
    const f = getFeatById(slug);
    if (!f) throw new Error(`feat not found: ${slug}`);
    return f;
};

const metFor = (slug: string, c: Character) => checkPrerequisites(feat(slug), c).met;

describe('prerequisiti "X or Y <stirpe> heritage" (suffisso condiviso)', () => {
    it('i dati hanno ancora i testi attesi', () => {
        const all = getFeats().flatMap(f => f.prerequisites);
        expect(all).toContain('grimple or haniver gremlin heritage');
        // One With the Earth: the data splits the list over two prerequisites
        expect(feat('one-with-the-earth').prerequisites).toEqual(['dryad or lampad', 'nymph heritage']);
        expect(all).toContain('any heritage except mitflit');
    });

    describe('Gremlin Flight ("grimple or haniver gremlin heritage")', () => {
        it.each(['Grimple Gremlin', 'Haniver Gremlin'])('%s lo soddisfa', h => {
            expect(metFor('gremlin-flight', withHeritage('Gremlin', h))).toBe(true);
        });
        it('Fuath e Mitflit no', () => {
            expect(metFor('gremlin-flight', withHeritage('Gremlin', 'Fuath Gremlin'))).toBe(false);
            expect(metFor('gremlin-flight', withHeritage('Gremlin', 'Mitflit Gremlin'))).toBe(false);
        });
    });

    describe('Swift Waters / Sea Gremlin ("fuath or haniver gremlin heritage")', () => {
        it.each(['swift-waters', 'sea-gremlin'])('%s', slug => {
            const prereq = feat(slug).prerequisites.join(' ');
            if (!/gremlin heritage/.test(prereq)) return; // Swift Waters è delle Ninfe: coperto sotto
            expect(metFor(slug, withHeritage('Gremlin', 'Fuath Gremlin'))).toBe(true);
            expect(metFor(slug, withHeritage('Gremlin', 'Haniver Gremlin'))).toBe(true);
            expect(metFor(slug, withHeritage('Gremlin', 'Grimple Gremlin'))).toBe(false);
        });
    });

    describe('Climbing Gremlin ("grimple or mitflit gremlin heritage")', () => {
        it('Grimple e Mitflit sì, Fuath no', () => {
            expect(metFor('climbing-gremlin', withHeritage('Gremlin', 'Grimple Gremlin'))).toBe(true);
            expect(metFor('climbing-gremlin', withHeritage('Gremlin', 'Mitflit Gremlin'))).toBe(true);
            expect(metFor('climbing-gremlin', withHeritage('Gremlin', 'Fuath Gremlin'))).toBe(false);
        });
    });

    describe('Ninfe', () => {
        it('One With the Earth ("dryad or lampad nymph heritage")', () => {
            expect(metFor('one-with-the-earth', withHeritage('Nymph', 'Dryad Nymph'))).toBe(true);
            expect(metFor('one-with-the-earth', withHeritage('Nymph', 'Lampad Nymph'))).toBe(true);
            expect(metFor('one-with-the-earth', withHeritage('Nymph', 'Naiad Nymph'))).toBe(false);
        });
        it('Swift Waters ("naiad or oceanid nymph heritage")', () => {
            expect(metFor('swift-waters', withHeritage('Nymph', 'Naiad Nymph'))).toBe(true);
            expect(metFor('swift-waters', withHeritage('Nymph', 'Oceanid Nymph'))).toBe(true);
            expect(metFor('swift-waters', withHeritage('Nymph', 'Dryad Nymph'))).toBe(false);
        });
    });

    describe('Luminous Flash ("firefly sprite heritage or Darklands Light")', () => {
        it('il retaggio Firefly Sprite basta', () => {
            expect(metFor('luminous-flash', withHeritage('Sprite', 'Firefly Sprite'))).toBe(true);
        });
        it('il talento Darklands Light basta', () => {
            const c: Character = {
                ...withHeritage('Sprite', 'Pixie Sprite'),
                feats: [{ featId: 'darklands-light', level: 1, source: 'ancestry' }],
            };
            expect(metFor('luminous-flash', c)).toBe(true);
        });
        it('senza né retaggio né talento non basta', () => {
            expect(metFor('luminous-flash', withHeritage('Sprite', 'Pixie Sprite'))).toBe(false);
        });
    });

    describe('"any heritage except mitflit"', () => {
        const prereqFeat = getFeats().find(f => f.prerequisites.includes('any heritage except mitflit'))!;
        it.each(['Grimple Gremlin', 'Fuath Gremlin', 'Haniver Gremlin'])('%s sì', h => {
            expect(checkPrerequisites(prereqFeat, withHeritage('Gremlin', h)).met).toBe(true);
        });
        it('Mitflit no', () => {
            expect(checkPrerequisites(prereqFeat, withHeritage('Gremlin', 'Mitflit Gremlin')).met).toBe(false);
        });
    });

    describe('elenchi senza suffisso condiviso (regressione)', () => {
        it('un retaggio singolo continua a funzionare', () => {
            const c = withHeritage('Goblin', 'Irongut Goblin');
            const singles = getFeats().filter(f => f.prerequisites.includes('irongut goblin or razortooth goblin heritage'));
            expect(singles.length).toBeGreaterThan(0);
            for (const f of singles) expect(checkPrerequisites(f, c).met).toBe(true);
        });
        it('"lethoci heritage or xyloshi heritage" accetta Lethoci e Xyloshi', () => {
            const f = getFeats().find(x => x.prerequisites.includes('lethoci heritage or xyloshi heritage'))!;
            expect(checkPrerequisites(f, withHeritage('Kashrishi', 'Lethoci')).met).toBe(true);
            expect(checkPrerequisites(f, withHeritage('Kashrishi', 'Xyloshi')).met).toBe(true);
        });
    });
});
