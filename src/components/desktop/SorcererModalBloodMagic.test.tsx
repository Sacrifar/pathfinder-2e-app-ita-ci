import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../../data/classSpecializations';
import { SorcererModal } from './SorcererModal';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

const classId = getClassIdByName('Sorcerer')!;

const sheet = (featSlugs: string[], opt: { spec?: string; exemplar?: string; toggles?: string[] } = {}): Character => ({
    classId, level: 14, classSpecializationId: opt.spec ?? 'bloodline_aesir', skills: [],
    ...(opt.exemplar ? { sorcererExemplar: opt.exemplar } : {}),
    feats: featSlugs.map(featId => ({ featId, level: 2 })),
    ...(opt.toggles ? { activeToggles: opt.toggles } : {}),
} as unknown as Character);

const render = (character: Character, lang: 'it' | 'en') => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <SorcererModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
        </LanguageProvider>,
    );
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('SorcererModal: scelta dell\'effetto di Blood Magic', () => {
    it('senza talenti di Blood Magic: nessuna scelta (c\'e\' solo l\'effetto del lignaggio)', () => {
        expect(render(sheet([]), 'it')).not.toContain('blood-magic-choice');
    });
    it('con un talento: un gruppo di radio col lignaggio (scelto di default) e il talento, nelle due lingue', () => {
        const html = render(sheet(['propelling-sorcery']), 'it');
        expect(html).toContain(itDict['sorcerer.bloodMagicChoose']);
        expect(html).toContain('Stregoneria Propulsiva');
        expect(html).toContain(itDict['sorcerer.bloodMagicFeat.propelling-sorcery.text']);
        const radios = [...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map(m => m[0]);
        expect(radios.length).toBe(2);
        expect(radios.filter(r => r.includes('checked')).length).toBe(1);
        expect(html).toMatch(/blood-magic-option selected"><input[^>]*checked/);
        const enHtml = render(sheet(['reflect-harm']), 'en');
        expect(enHtml).toContain(en['sorcerer.bloodMagicFeat.reflect-harm.text']);
    });
    it('la scelta salvata sceglie il talento; una scelta non valida (talento sotto livello) torna al lignaggio', () => {
        const chosen = render(sheet(['propelling-sorcery'], { toggles: ['blood-magic:propelling-sorcery'] }), 'en');
        const first = [...chosen.matchAll(/<label class="blood-magic-option( selected| )">/g)].map(m => m[1] === ' selected');
        expect(first).toEqual([false, true]);
        const low = { ...sheet(['explosion-of-power'], { toggles: ['blood-magic:explosion-of-power'] }), level: 4, feats: [{ featId: 'explosion-of-power', level: 8 }] } as unknown as Character;
        expect(render(low, 'en')).not.toContain('blood-magic-choice');
    });
    it('tutte le stirpi: nessuna etichetta e\' una chiave grezza (anche quelle senza titolo ufficiale del Blood Magic), nelle due lingue', () => {
        const all = CLASS_SPECIALIZATIONS_BY_NAME['Sorcerer'][0].options;
        expect(all.length).toBeGreaterThanOrEqual(18);
        for (const b of all) for (const lang of ['it', 'en'] as const) {
            const html = render(sheet(['propelling-sorcery'], { spec: b.id }), lang);
            expect(html, `${b.id} ${lang}`).toContain('blood-magic-choice');
            expect(html, `${b.id} ${lang}: chiave grezza`).not.toMatch(/sorcerer\.bloodMagic[.\w]*/);
        }
        // senza titolo ufficiale: l'etichetta e' il nome della stirpe (Nymph, Ninfa)
        expect(render(sheet(['propelling-sorcery'], { spec: 'bloodline_nymph' }), 'en')).toContain('Bloodline effect: Nymph');
    });
    it('Mesosangue senza scelta salvata: la predefinita e\' la stirpe primaria (radio selezionata), la secondaria e\' un\'altra opzione', () => {
        const c = { ...sheet([], { spec: 'bloodline_imperial' }), feats: [{ featId: 'crossblooded-evolution', level: 8, choiceMap: { bloodline: 'aesir' } }] } as unknown as Character;
        const html = render(c, 'en');
        const states = [...html.matchAll(/<label class="blood-magic-option( selected| )">/g)].map(m => m[1] === ' selected');
        expect(states).toEqual([true, false]);
        expect(html).toContain('Bloodline effect: Imperious Defense');
        expect(html).toContain('Bloodline effect (Crossblooded): Call the Storm');
        const second = render({ ...c, activeToggles: ['blood-magic:bloodline_aesir'] } as Character, 'en');
        expect([...second.matchAll(/<label class="blood-magic-option( selected| )">/g)].map(m => m[1] === ' selected')).toEqual([false, true]);
    });
    it('Explosion of Power: il tipo di danno segue la tradizione della stirpe (un solo tipo, quello della tradizione)', () => {
        const html = render(sheet(['explosion-of-power'], { spec: 'bloodline_imperial' }), 'it');
        expect(html).toContain(itDict['sorcerer.bloodMagicFeat.explosion-of-power.text'].replace(/'/g, '&#x27;'));
        expect(html).toMatch(/Tipo di danno secondo la tradizione:\s*(forza|spirito|mentale|fuoco)\./);
    });
});
