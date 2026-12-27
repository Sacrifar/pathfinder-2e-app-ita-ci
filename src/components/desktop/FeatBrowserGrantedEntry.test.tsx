// @vitest-environment happy-dom
/**
 * QA 49c708b65, FL-A2: il selettore aperto su un talento concesso non offre «Rimuovi», tiene spento «Seleziona» e dice perche'.
 * Con una copia presa dal giocatore «Rimuovi» torna. Qui anche i casi limite di quali voci contano come concesse.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { hasOnlyGrantedCopies, isGrantedFeatEntry } from '../../utils/backgroundItemFeats';
import { isLockedFeatEntry } from '../../utils/featSelection';
import { FeatBrowser } from './FeatBrowser';

afterEach(() => { vi.unstubAllGlobals(); });

const entry = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level: 4, source: 'bonus', slotType: 'archetype', ...extra });
const sheet = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6, feats });
const qiGrant = entry('qi-spells', { grantedBy: 'basic-kata' });
const kata = entry('basic-kata', { source: 'class' });

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Il selettore montato davvero (la preselezione apre il dettaglio in un effetto) */
const footer = async (language: 'en' | 'it', character: Character, lockedNote?: string) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider>
            <FeatBrowser onClose={() => undefined} onSelect={() => undefined} onRemove={() => undefined} character={character}
                characterLevel={4} preSelectedFeatId="qi-spells" lockedNote={lockedNote} />
        </LanguageProvider>);
    });
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('.modal-footer button')].map(b => ({ label: b.textContent, disabled: b.disabled }));
    const text = container.textContent ?? '';
    await act(async () => { root.unmount(); });
    container.remove();
    return { text, buttons };
};

describe.each([['en', en], ['it', italian]] as const)('FeatBrowser su un talento concesso (%s)', (language, strings) => {
    it('niente «Rimuovi», «Seleziona» spento e la nota', async () => {
        const { text, buttons } = await footer(language, sheet([kata, qiGrant]), strings['feats.lockedEntry']);
        expect(buttons.map(b => b.label)).not.toContain(strings['actions.remove']);
        expect(buttons.find(b => b.label === strings['actions.select'])?.disabled).toBe(true);
        expect(text).toContain(strings['feats.lockedEntry']);
    });

    it('con una copia del giocatore «Rimuovi» c’è', async () => {
        const { buttons } = await footer(language, sheet([kata, qiGrant, entry('qi-spells', { source: 'class', slotType: 'class' })]));
        expect(buttons.map(b => b.label)).toContain(strings['actions.remove']);
    });
});

/** «Svuota» del selettore: acceso o spento, e il testo della conferma (che si rifiuta) */
const clearButton = async (language: 'en' | 'it', label: string, character: Character, clearSlotType?: CharacterFeat['slotType']) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const asked: string[] = [];
    vi.stubGlobal('confirm', (message: string) => { asked.push(message); return false; });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider>
            <FeatBrowser onClose={() => undefined} onSelect={() => undefined} onClearSlot={() => undefined} character={character}
                characterLevel={4} filterCategory="class" clearSlotType={clearSlotType} />
        </LanguageProvider>);
    });
    const button = [...container.querySelectorAll<HTMLButtonElement>('.modal-footer button')].find(b => b.textContent === label)!;
    const disabled = button.disabled;
    await act(async () => { button.click(); });
    await act(async () => { root.unmount(); });
    container.remove();
    return { disabled, asked };
};

describe.each([['en', en], ['it', italian]] as const)('FeatBrowser, «Svuota» (%s)', (language, strings) => {
    const name = (slug: string) => { const f = getFeatById(slug)!; return language === 'it' ? f.nameIt || f.name : f.name; };
    const imposed = entry('battle-harbinger-dedication', { source: 'class', slotType: 'class', level: 2, grantedBy: 'class-archetype:battle-creed:dedication' });

    it('spento se nel posto ci sono solo voci che non si cambiano da qui', async () => {
        const { disabled, asked } = await clearButton(language, strings['feats.clear'], sheet([imposed]));
        expect(disabled).toBe(true);
        expect(asked).toEqual([]);
    });

    it('acceso con un talento preso a mano', async () => {
        const { disabled, asked } = await clearButton(language, strings['feats.clear'], sheet([imposed, entry('reach-spell', { source: 'class', slotType: 'class' })]));
        expect(disabled).toBe(false);
        expect(asked).toHaveLength(1);
        expect(asked[0]).not.toContain(name('battle-harbinger-dedication'));
    });

    it('dal posto della seconda classe la conferma nomina i talenti della seconda classe, non quelli della prima', async () => {
        const both = sheet([entry('reach-spell', { source: 'class', slotType: 'class' }), entry('sudden-charge', { source: 'class', slotType: 'secondClass', level: 2 })]);
        const { disabled, asked } = await clearButton(language, strings['feats.clear'], both, 'secondClass');
        expect(disabled).toBe(false);
        expect(asked[0]).toContain(name('sudden-charge'));
        expect(asked[0]).not.toContain(name('reach-spell'));
    });
});

describe('quali voci sono concesse', () => {
    const granted = (feats: CharacterFeat[], of: CharacterFeat) => isGrantedFeatEntry(sheet(feats), of);

    it('talento, privilegio, specializzazione e dedizione imposta: concesse', () => {
        for (const grantedBy of ['class-feature-feat:shield-block', 'specialization:muse_polymath', 'eldritch-trickster', 'combat-flexibility', 'kineticist-junction-9']) {
            const given = entry('toughness', { grantedBy });
            expect(granted([given], given), grantedBy).toBe(true);
        }
        expect(granted([kata, qiGrant], qiGrant)).toBe(true);
    });

    it('il concedente salvato per _id conta lo stesso', () => {
        const byRawId = { ...qiGrant, grantedBy: getFeatById('basic-kata')!.rawId! };
        expect(granted([kata, byRawId], byRawId)).toBe(true);
    });

    it('il talento scelto con l’eredità resta del giocatore (si toglie), ma non si cambia da qui', () => {
        const pick = entry('toughness', { source: 'heritage', slotType: 'ancestry', grantedBy: 'versatile-heritage' });
        expect(granted([pick], pick)).toBe(false);
        expect(isLockedFeatEntry(sheet([pick]), pick)).toBe(true);
    });

    it('senza più il talento che la dava la voce si può togliere e cambiare', () => {
        expect(granted([qiGrant], qiGrant)).toBe(false);
        expect(isLockedFeatEntry(sheet([qiGrant]), qiGrant)).toBe(false);
        expect(hasOnlyGrantedCopies(sheet([qiGrant]), getFeatById('qi-spells')!)).toBe(false);
    });

    it('un impulso si cambia dal suo selettore, non da qui', () => {
        const impulse = entry('toughness', { source: 'class', slotType: 'impulse' as CharacterFeat['slotType'] });
        expect(isLockedFeatEntry(sheet([impulse]), impulse)).toBe(true);
        expect(granted([impulse], impulse)).toBe(false);
    });
});
