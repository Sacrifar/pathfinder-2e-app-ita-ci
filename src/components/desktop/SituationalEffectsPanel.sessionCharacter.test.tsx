import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as gmSessionModule from '../../services/gmSession';
import type { Character } from '../../types';
import { mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';

// N2: «Le mie offerte» e «Dagli alleati» compaiono solo sul personaggio con cui si e' entrati in sessione (pf2e-session-member.characterId).
const gm = vi.hoisted(() => ({
    active: null as null | { code: string; uid: string; gm: boolean },
    emit: null as null | ((members: unknown[]) => void),
    stop: vi.fn(),
    /** `undefined` = nessun membro locale salvato */
    memberCharacterId: undefined as string | undefined,
    /** Se impostato, e' il testo grezzo di `pf2e-session-member` (es. JSON rovinato) */
    memberRaw: undefined as string | undefined,
    /** Se impostato, e' il testo grezzo di `pf2e-active-session` (sessione salvata) */
    activeRaw: undefined as string | undefined,
}));
// Spie sugli export di gmSession invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il
// dataset nel worker (M5, memoria); le spie agiscono anche se il pannello e' gia' in cache e si tolgono in afterAll.
const storageStub = () => ({
    getItem: (key: string) => {
        if (key === 'pf2e-active-session') return gm.activeRaw ?? null;
        if (key !== 'pf2e-session-member') return 'en';
        if (gm.memberRaw !== undefined) return gm.memberRaw;
        return gm.memberCharacterId === undefined ? null : JSON.stringify({ uid: 'io', characterId: gm.memberCharacterId });
    },
    setItem: () => undefined,
});

type Mod = {
    createEmptyCharacter: () => Character;
    SituationalEffectsPanel: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    resetAllyOffersStore: () => void;
    classId: (name: string) => string;
};
let m: Mod;
let root: FakeRoot;
const ANTHEM = 'composition:courageous-anthem';
const member = () => ({ uid: 'u-mario', characterName: 'Mario', connected: true, lastSeen: Date.now(), offers: [{ key: ANTHEM, kind: 'composition' }] });

beforeAll(async () => {
    vi.spyOn(gmSessionModule, 'activeSession').mockImplementation((() => gm.active) as never);
    vi.spyOn(gmSessionModule, 'watchMembers').mockImplementation(((_code: string, next: (m: unknown[]) => void) => { gm.emit = next; return gm.stop; }) as never);
    vi.stubGlobal('localStorage', storageStub());
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const panel = await import('./SituationalEffectsPanel');
    const store = await import('../../services/allyOffersStore');
    const data = await import('../../data');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        SituationalEffectsPanel: panel.SituationalEffectsPanel,
        LanguageProvider: lang.LanguageProvider,
        resetAllyOffersStore: store.resetAllyOffersStore,
        classId: name => data.classes.find(c => c.name === name)!.id,
    };
}, 90_000);
afterAll(() => { vi.restoreAllMocks(); });
beforeEach(() => {
    vi.stubGlobal('localStorage', storageStub());
    gm.active = { code: 'ABC', uid: 'io', gm: false };
    gm.emit = null;
    gm.memberCharacterId = undefined;
    gm.memberRaw = undefined;
    gm.activeRaw = undefined;
    m.resetAllyOffersStore();
    root = mountFake();
});
afterEach(() => {
    root.unmount();
    m.resetAllyOffersStore();
    vi.unstubAllGlobals();
});

const show = (character: Character) => root.render(
    <m.LanguageProvider><m.SituationalEffectsPanel character={character} onCharacterUpdate={vi.fn()} /></m.LanguageProvider>,
);
// Campione con l'aura di Aura of Life: ha «Le mie offerte» sul proprio personaggio di sessione
const champion = (): Character => ({
    ...m.createEmptyCharacter(), classId: m.classId('Champion'), level: 14,
    feats: [{ featId: 'aura-of-life', level: 14, source: 'class', intBonusSkills: {} }],
}) as unknown as Character;
const offersBadge = () => root.find('span').filter(n => root.props(n).className === 'situational-offers-badge');

describe('SituationalEffectsPanel: solo il personaggio della sessione parla con gli alleati (N2)', () => {
    it('sessione su X, scheda X: «My offers», «From allies» e segnale con «1»', () => {
        const x = champion();
        gm.memberCharacterId = x.id;
        show(x);
        act(() => { gm.emit!([member()]); });
        expect(root.text()).toContain('My offers');
        expect(root.text()).toContain('From allies');
        expect(offersBadge()).toHaveLength(1);
    });

    it('sessione su X, scheda Y: niente «My offers», niente «From allies», niente segnale', () => {
        const x = champion();
        const y = champion();
        gm.memberCharacterId = x.id;
        show(y);
        act(() => { gm.emit!([member()]); });
        expect(root.text()).not.toContain('My offers');
        expect(root.text()).not.toContain('From allies');
        expect(offersBadge()).toHaveLength(0);
    });

    it('sessione da giocatore senza membro locale salvato: nessuna sezione sulle schede', () => {
        show(champion());
        act(() => { gm.emit!([member()]); });
        expect(root.text()).not.toContain('My offers');
        expect(root.text()).not.toContain('From allies');
    });

    it('membro locale rovinato con sessione attiva: nessuna sezione (non vale «ogni scheda»)', () => {
        gm.memberRaw = '{rotto';
        show(champion());
        act(() => { gm.emit!([member()]); });
        expect(root.text()).not.toContain('My offers');
        expect(root.text()).not.toContain('From allies');
        expect(offersBadge()).toHaveLength(0);
    });

    it('sessione salvata ma non ancora riconosciuta (auth assente): nessuna sezione', () => {
        gm.active = null;
        gm.activeRaw = JSON.stringify({ code: 'ABC', uid: 'io', gm: false });
        const x = champion();
        gm.memberCharacterId = x.id;
        show(x);
        expect(root.text()).not.toContain('My offers');
        expect(root.text()).not.toContain('From allies');
    });

    it('nessuna sessione: nessuna sezione di sessione (come prima)', () => {
        gm.active = null;
        show(champion());
        expect(root.text()).not.toContain('My offers');
        expect(root.text()).not.toContain('From allies');
    });
});
