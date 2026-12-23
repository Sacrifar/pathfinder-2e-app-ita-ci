/**
 * Fix QA giro H (D), revisione di #186: togliendo la riga base della frequenza («<p><strong>Frequency</strong> once per day</p>») dalla descrizione non deve restare in testa il
 * separatore `<hr />` che la seguiva (en e it); un testo dove la frequenza è seguita da altro (Trigger: Cat's Luck, Reliable Luck) resta com'è.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { descriptionWithEffectiveFrequency } from './featFrequency';

const entry = (slug: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const sheet = (level: number, feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), level, feats } as unknown as Character);

describe('descriptionWithEffectiveFrequency: nessun separatore in testa', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const withMotes = () => sheet(9, [entry('extraplanar-haze', 5), entry('ancillary-motes', 9)]);

    // lo stesso testo che mostra il dettaglio (useLocalizedRawDescription): la descrizione grezza, in italiano quella italiana
    it.each([['en', 'rawDescription'], ['it', 'rawDescriptionIt']] as const)('Extraplanar Haze con Ancillary Motes (%s): la descrizione non comincia con la riga della frequenza né con <hr', (_lang, field) => {
        const feat = getFeatById('extraplanar-haze')!;
        const html = (feat as unknown as Record<string, string | undefined>)[field] ?? (_lang === 'it' ? feat.descriptionIt : undefined) ?? feat.rawDescription ?? feat.description;
        expect(html, 'descrizione').toBeTruthy();
        expect(html).toMatch(/^\s*<p>\s*<strong>\s*(Frequency|Frequenza)/i);
        // in italiano il testo di partenza è davvero italiano (se mancasse `rawDescriptionIt` il test non ripiega in silenzio sull'inglese)
        if (_lang === 'it') expect(html).toMatch(/Frequenza/);
        const out = descriptionWithEffectiveFrequency(html, withMotes(), { featId: feat.rawId || feat.id });
        expect(out).not.toMatch(/^\s*<hr/i);
        expect(out).not.toMatch(/<strong>\s*(Frequency|Frequenza)\s*<\/strong>/i);
        expect(out.length).toBeLessThan(html.length);
    });
    it('senza un talento che cambia la frequenza la descrizione resta intera', () => {
        const feat = getFeatById('extraplanar-haze')!;
        const alone = sheet(5, [entry('extraplanar-haze', 5)]);
        const html = feat.rawDescription || feat.description;
        expect(descriptionWithEffectiveFrequency(html, alone, { featId: feat.rawId || feat.id })).toBe(html);
    });
    it('la frequenza seguita da un Trigger (nessun <hr> subito dopo) lascia il resto del testo intatto', () => {
        const feat = getFeatById('extraplanar-haze')!;
        const html = '<p><strong>Frequency</strong> once per day</p><p><strong>Trigger</strong> something</p><hr /><p>Text</p>';
        const out = descriptionWithEffectiveFrequency(html, withMotes(), { featId: feat.rawId || feat.id });
        expect(out).toBe('<p><strong>Trigger</strong> something</p><hr /><p>Text</p>');
    });
});
