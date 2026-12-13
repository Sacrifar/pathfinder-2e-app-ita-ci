import { beforeAll, describe, expect, it } from 'vitest';
import { MAX_EMBED_DEPTH, resolveEmbeds } from './embedResolver';
import { cleanDescriptionForDisplay, getFeats, stripHtml } from '../data/pf2e-loader';
import { loadContentTranslations, contentTranslationFiles } from '../data/i18n';

const GORGON_ID = '5VbPhxZYfagIqE1z'; // Brandish the Gorgon's Gaze (action)
const GORGON_TEXT = 'You Raise your';
const SHIELD_OF_STONE = 'Shield of Stone';

describe('resolveEmbeds', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('replaces an existing action id (inline form) with its description', () => {
        const out = resolveEmbeds(`<p>@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]</p>`, 'en');
        expect(out).toContain(GORGON_TEXT);
        expect(out).not.toContain('@Embed');
    });

    it('accepts the form without `inline` and with extra options', () => {
        for (const options of ['', ' inline hr=false', ' inline=true', ' inline  hr=false']) {
            const out = resolveEmbeds(`@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID}${options}]`, 'en');
            expect(out).toContain(GORGON_TEXT);
            expect(out).not.toContain('@Embed');
        }
    });

    it('accepts an item name instead of the id', () => {
        const out = resolveEmbeds("@Embed[Compendium.pf2e.actionspf2e.Item.Brandish the Gorgon's Gaze inline]", 'en');
        expect(out).toContain(GORGON_TEXT);
    });

    it('removes the marker when the id does not exist (no crash, nothing raw shown)', () => {
        expect(resolveEmbeds('Before @Embed[Compendium.pf2e.actionspf2e.Item.doesNotExist00 inline] after', 'en')).toBe('Before  after');
    });

    it('removes markers it cannot parse or that point to unsupported documents', () => {
        expect(resolveEmbeds('a @Embed[JournalEntry.abc] b', 'en')).not.toContain('@Embed');
        expect(resolveEmbeds('a @Embed[] b', 'en')).not.toContain('@Embed');
    });

    it('leaves text without embeds untouched', () => {
        expect(resolveEmbeds('<p>Plain @UUID[Compendium.pf2e.feats-srd.Item.Shield Block] text</p>', 'en'))
            .toBe('<p>Plain @UUID[Compendium.pf2e.feats-srd.Item.Shield Block] text</p>');
    });

    it('resolves nested embeds (an implement embeds a class feature that embeds its benefit feats)', () => {
        const out = cleanDescriptionForDisplay('@Embed[Compendium.pf2e.classfeatures.Item.Amulet inline]', 'en');
        expect(out).not.toContain('@Embed');
        expect(out.length).toBeGreaterThan(200);
    });

    it('stops on cycles and on depth, never leaving a marker', () => {
        // Chain far deeper than the limit built from the real index: a self-referencing description cannot loop forever
        const html = `@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]`;
        let nested = html;
        for (let i = 0; i < MAX_EMBED_DEPTH + 2; i++) nested = `<p>${nested}</p>`;
        expect(resolveEmbeds(nested, 'en')).not.toContain('@Embed');
        expect(MAX_EMBED_DEPTH).toBeGreaterThanOrEqual(1);
    });

    it('does not crash at depth limit', () => {
        expect(resolveEmbeds(`@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]`, 'en', MAX_EMBED_DEPTH)).toBe('');
    });

    it('does not expand an item already in the chain (cycle)', () => {
        const out = resolveEmbeds(`@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]`, 'en', 0, new Set([GORGON_ID]));
        expect(out).toBe('');
    });

    it('uses the Italian description of the target when there is one, else the English one', () => {
        const itText = contentTranslationFiles.action.descriptions[GORGON_ID];
        const out = resolveEmbeds(`@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]`, 'it');
        if (itText) {
            expect(out).toContain(itText.slice(0, 30));
        } else {
            expect(out).toContain(GORGON_TEXT); // English fallback
        }
        expect(out).not.toContain('@Embed');
    });

    it('falls back to English when the target has no Italian description', () => {
        const idWithoutIt = '5VbPhxZYfagIqE1z';
        const original = contentTranslationFiles.action.descriptions[idWithoutIt];
        delete contentTranslationFiles.action.descriptions[idWithoutIt];
        try {
            const out = resolveEmbeds(`@Embed[Compendium.pf2e.actionspf2e.Item.${idWithoutIt} inline]`, 'it');
            expect(out).toContain(GORGON_TEXT);
        } finally {
            if (original !== undefined) contentTranslationFiles.action.descriptions[idWithoutIt] = original;
        }
    });
});

describe('embeds through the display pipeline', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it(`${SHIELD_OF_STONE}: EN shows the Gorgon's Gaze text and no raw marker`, () => {
        const feat = getFeats().find(f => f.name === SHIELD_OF_STONE)!;
        const text = cleanDescriptionForDisplay(feat.rawDescription || feat.description, 'en');
        expect(text).toContain(GORGON_TEXT);
        expect(text).not.toMatch(/@Embed|Compendium/);
        expect(feat.description).not.toContain('@Embed');
    });

    it(`${SHIELD_OF_STONE}: IT shows no raw marker`, () => {
        const feat = getFeats().find(f => f.name === SHIELD_OF_STONE)!;
        const itHtml = contentTranslationFiles.feat.descriptions[feat.rawId || feat.id] ?? feat.rawDescriptionIt;
        const text = cleanDescriptionForDisplay(itHtml || feat.rawDescription || feat.description, 'it');
        expect(text).not.toMatch(/@Embed|Compendium/);
        expect(text.length).toBeGreaterThan(100);
    });

    it('a class-feature IT text that keeps @Embed (levelSections path) is resolved too', () => {
        const text = cleanDescriptionForDisplay('Testo italiano.\n@Embed[Compendium.pf2e.actionspf2e.Item.5VbPhxZYfagIqE1z inline]', 'it');
        expect(text).toContain('Testo italiano.');
        expect(text).not.toContain('@Embed');
    });

    it('M4: gli implementi del Thaumaturge (Bell, Amulet...) in IT mostrano il testo italiano, non il corpo inglese', () => {
        const implementIds: Record<string, string> = {
            Bell: 'DK1LCE5pd0YCY11c', Chalice: '1vgFGSnn0DIBmK7j', Lantern: 'AltwHU7hCqTwpn48', Mirror: 'N6KvTbaRsphc0Ymb',
            Regalia: 'DhdLzrcMvB93Rjmt', Tome: 'MyN1cQgE0HsLF20e', Wand: 'pDxdE8S8QJV2PGiB', Weapon: 'YiDkrwaxiF7Gao7y',
        };
        for (const [name, id] of Object.entries(implementIds)) {
            const marker = `<p>@Embed[Compendium.pf2e.classfeatures.Item.${id} inline]</p>`;
            const it = stripHtml(resolveEmbeds(marker, 'it'), true);
            const en = stripHtml(resolveEmbeds(marker, 'en'), false);
            expect(en, name).toMatch(/Initiate Benefit/);
            expect(it, name).not.toMatch(/Initiate Benefit|\bimplements?\b|\byou can\b/i);
            expect(it, name).not.toMatch(/@Embed/);
            expect(it.length, name).toBeGreaterThan(200);
        }
        // un omonimo di un'altra classe (nessun @Embed nel corpo) non viene sostituito dal testo dell'implemento
        expect(resolveEmbeds('@Embed[Compendium.pf2e.classfeatures.Item.MZajaYrn6c1A1XcO inline]', 'it')).not.toContain('Initiate Benefit (Weapon)');
    });

    it('stripHtml resolves embeds as well (loader plain-text descriptions)', () => {
        expect(stripHtml(`<p>@Embed[Compendium.pf2e.actionspf2e.Item.${GORGON_ID} inline]</p>`)).toContain(GORGON_TEXT);
        expect(stripHtml('<p>x @Embed[Compendium.pf2e.actionspf2e.Item.missing inline]</p>')).not.toContain('@Embed');
    });
});
