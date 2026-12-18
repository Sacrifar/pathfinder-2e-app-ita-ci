/**
 * FL-5 (QA ondata 2): la spunta sotto le carte di un Esemplare con la Lama Scintillante non legata si leggeva «+2 Spirituale Gleaming Blade: +2 spirit».
 * Qui la riga resa davvero (OptionalModifierTicks, lingua italiana), non solo il campo `sourceIt`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { ancestries } from '../../data';
import { LanguageProvider } from '../../hooks/useLanguage';
import { IKON, getExemplarStrikeEffects } from '../../utils/exemplarImmanence';
import { sparkTranscend } from '../../utils/exemplarSpark';
import { OptionalModifierTicks } from './OptionalModifierTicks';

let stored = 'it';
beforeEach(() => { stored = 'it'; vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const exemplar = (ikon: string): Character => {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = 5;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.exemplarIkons = { selectedIkons: [ikon, IKON.scar, IKON.sandals], activeIkon: ikon };
    return c;
};
const bow = { id: 'longbow', instanceId: 'longbow', name: 'Longbow', traits: [], range: 100 as number | null, damageDice: 2, damage: '1d8' };
const render = (character: Character, lang: 'it' | 'en') => {
    stored = lang;
    const mods = getExemplarStrikeEffects(character, bow).optional;
    return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={mods} /></LanguageProvider>);
};

describe('FL-5: spunte degli ikon d\'arma non legati, rese in italiano', () => {
    it('Lama Scintillante: «Lama Scintillante», non «Gleaming Blade»; in inglese resta il nome inglese', () => {
        const it = render(exemplar(IKON.blade), 'it');
        expect(it).toContain('Lama Scintillante');
        expect(it).not.toContain('Gleaming Blade');
        expect(it).not.toMatch(/\+4 spirit\b/);
        const en = render(exemplar(IKON.blade), 'en');
        expect(en).toContain('Gleaming Blade');
        expect(en).not.toContain('Lama Scintillante');
    });
    it('seguito FL-5: Un Momento Senza Fine, Inquieto come la Marea e Uccelli Accoppiati in Volo si leggono in italiano nella riga resa', () => {
        const base = (ikons: string[], active: string, level: number): Character => ({ ...exemplar(active), level, exemplarIkons: { selectedIkons: ikons, activeIkon: active } });
        const gaze = sparkTranscend(base([IKON.gaze, IKON.bands, IKON.blade], IKON.gaze, 10));
        const restless = { ...base([IKON.scar, IKON.sandals, IKON.blade], IKON.scar, 7), exemplarEpithets: { dominion: 'restless-as-the-tide' } };
        const birds = {
            ...base([IKON.blade, IKON.scar, IKON.sandals], IKON.scar, 10),
            feats: [{ featId: 'mated-birds-in-paired-flight', level: 10, source: 'class' as const }],
            activeToggles: ['rejoin-in-flight'],
        };
        const dagger = { id: 'dagger', instanceId: 'dagger', name: 'Dagger', traits: ['thrown-10'], range: 10 as number | null, damageDice: 1, damage: '1d4' };
        const html = (c: Character, w: Parameters<typeof getExemplarStrikeEffects>[1] = bow) => {
            stored = 'it';
            return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={getExemplarStrikeEffects(c, w).optional} /></LanguageProvider>).replace(/&#x27;/g, "'");
        };
        expect(html(gaze)).toContain('Un Momento Senza Fine');
        expect(html(gaze)).not.toMatch(/A Moment Unending|\bprecision\b|\bStrike\b/);
        expect(html(restless)).toContain('Inquieto come la Marea');
        expect(html(restless)).not.toMatch(/Restless|critical|splash|bludgeoning/);
        expect(html(birds, dagger)).toContain('Uccelli Accoppiati in Volo');
        expect(html(birds, dagger)).not.toContain('Mated Birds');
    });
    it('Fodero d\'Ombra, Margine del Tumulo e Arco Infallibile: nessun testo inglese nelle spunte condizionali', () => {
        for (const [ikon, nome, inglese] of [
            [IKON.sheath, "Fodero d'Ombra", 'Shadow Sheath'],
            [IKON.barrow, 'Margine del Tumulo', "Barrow's Edge"],
            [IKON.bow, 'Arco Infallibile', 'Unfailing Bow'],
        ]) {
            const html = render(exemplar(ikon), 'it').replace(/&#x27;/g, "'");
            expect(html).toContain(nome);
            expect(html).not.toContain(inglese);
        }
    });
});
