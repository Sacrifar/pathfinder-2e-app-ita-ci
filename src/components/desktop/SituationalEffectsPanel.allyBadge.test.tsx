import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as gmSessionModule from '../../services/gmSession';
import type { Character } from '../../types';
import { mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';

// Segnale blu nell'intestazione del pannello: numero di offerte degli alleati non ancora accettate, visibile anche a pannello chiuso.
// Stessa ricetta di SituationalEffectsPanel.ally.test.tsx (store vero seminato da una sessione finta).
const gm = vi.hoisted(() => ({
    active: null as null | { code: string; uid: string; gm: boolean },
    emit: null as null | ((members: unknown[]) => void),
    stop: vi.fn(),
    /** characterId del membro locale (N2): il pannello mostrato e' il personaggio di sessione */
    sessionCharacterId: '',
}));
const sessionStorageStub = () => ({
    getItem: (key: string) => (key === 'pf2e-session-member' ? JSON.stringify({ uid: 'io', characterId: gm.sessionCharacterId }) : 'en'),
    setItem: () => undefined,
});
// Spie sugli export di gmSession invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il
// dataset nel worker (M5, memoria); le spie agiscono anche se il pannello e' gia' in cache e si tolgono in afterAll.

type Mod = {
    createEmptyCharacter: () => Character;
    SituationalEffectsPanel: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    resetAllyOffersStore: () => void;
};
let m: Mod;
let root: FakeRoot;
let spy: ReturnType<typeof vi.fn>;
const ANTHEM = 'composition:courageous-anthem';
const member = (over: Record<string, unknown> = {}) => ({ uid: 'u-mario', characterName: 'Mario', connected: true, lastSeen: Date.now(), offers: [{ key: ANTHEM, kind: 'composition' }], ...over });

beforeAll(async () => {
    vi.spyOn(gmSessionModule, 'activeSession').mockImplementation((() => gm.active) as never);
    vi.spyOn(gmSessionModule, 'watchMembers').mockImplementation(((_code: string, next: (m: unknown[]) => void) => { gm.emit = next; return gm.stop; }) as never);
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const panel = await import('./SituationalEffectsPanel');
    const store = await import('../../services/allyOffersStore');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        SituationalEffectsPanel: panel.SituationalEffectsPanel,
        LanguageProvider: lang.LanguageProvider,
        resetAllyOffersStore: store.resetAllyOffersStore,
    };
}, 90_000);
afterAll(() => { vi.restoreAllMocks(); });
beforeEach(() => {
    vi.stubGlobal('localStorage', sessionStorageStub());
    gm.active = { code: 'ABC', uid: 'io', gm: false };
    gm.emit = null;
    m.resetAllyOffersStore();
    spy = vi.fn();
    root = mountFake();
});
afterEach(() => {
    root.unmount();
    m.resetAllyOffersStore();
    vi.unstubAllGlobals();
});

const show = (character: Character) => {
    gm.sessionCharacterId = character.id;
    root.render(
        <m.LanguageProvider><m.SituationalEffectsPanel character={character} onCharacterUpdate={spy as unknown as (c: Character) => void} /></m.LanguageProvider>,
    );
};
const offersBadge = () => root.find('span').filter(n => root.props(n).className === 'situational-offers-badge');
const closePanel = () => {
    const header = root.find('button').find(b => root.props(b).className === 'situational-header')!;
    act(() => { (root.props(header).onClick as () => void)(); });
};

describe('SituationalEffectsPanel: segnale delle offerte degli alleati nell\'intestazione', () => {
    it('offerta non accettata, pannello chiuso: il segnale c\'e\' con «1» e l\'etichetta al singolare', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member()]); });
        closePanel();
        expect(root.text()).not.toContain('From allies');
        const badge = offersBadge();
        expect(badge).toHaveLength(1);
        expect(root.text()).toContain('1');
        expect(root.props(badge[0]).title).toBe('1 offer from an ally');
        expect(root.props(badge[0])['aria-label']).toBe('1 offer from an ally');
    });

    it('due offerte: «2» e plurale', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member(), member({ uid: 'u-luigi', characterName: 'Luigi' })]); });
        closePanel();
        const badge = offersBadge();
        expect(badge).toHaveLength(1);
        expect(badge[0].textContent).toBe('2');
        expect(root.props(badge[0]).title).toBe('2 offers from allies');
    });

    it('offerta accettata (effetto fromAlly presente): il segnale sparisce', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member()]); });
        const box = root.find('input').filter(n => n.attributes.type === 'checkbox')[0];
        act(() => { (root.props(box).onChange as () => void)(); });
        const accepted = spy.mock.calls[0][0] as Character;
        expect(accepted.activeEffects![0].fromAlly).toBeTruthy();
        show(accepted);
        closePanel();
        expect(offersBadge()).toHaveLength(0);
    });

    it('senza offerte: nessun segnale', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member({ offers: [] })]); });
        expect(offersBadge()).toHaveLength(0);
    });
});
