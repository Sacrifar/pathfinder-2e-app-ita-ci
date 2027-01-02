import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as gmSessionModule from '../../services/gmSession';
import type { Character } from '../../types';
import { mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';

// Pannello vero montato con lo store vero seminato da una sessione finta (stessa ricetta di useAllyEffectsReconcile.hook.test.tsx).
// Grafo di moduli proprio (isolate:false): la lingua viene dal LanguageProvider reale con localStorage finto.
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
// Spie sugli export di gmSession invece di vi.mock + vi.resetModules() (che inoltre lasciava nel worker il registro con il gmSession finto
// per i file successivi): con isolate:false il reset ricarica un'altra copia di tutto il dataset (M5, memoria). Le spie si tolgono in afterAll.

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
const checkboxes = () => root.find('input').filter(n => n.attributes.type === 'checkbox');

describe('SituationalEffectsPanel con lo store seminato', () => {
    it('B2009: offerta di un alleato senza nome', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member({ characterName: '' })]); });
        expect(root.text()).toContain('from Player');
    });

    it('nessuna offerta: il pannello non mostra la sezione «From allies»', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member({ offers: [] })]); });
        expect(root.text()).not.toContain('From allies');
    });

    it('offerta valida di un alleato fresco: riga con nome e alleato; la spunta accetta (1 chiamata, 1 effetto, non ricalcolato qui)', () => {
        const character = m.createEmptyCharacter();
        show(character);
        act(() => { gm.emit!([member()]); });
        expect(root.text()).toContain('From allies');
        expect(root.text()).toContain('Courageous Anthem');
        expect(root.text()).toContain('from Mario');
        const boxes = checkboxes();
        expect(boxes).toHaveLength(1);
        act(() => { (root.props(boxes[0]).onChange as () => void)(); });
        expect(spy).toHaveBeenCalledTimes(1);
        const updated = spy.mock.calls[0][0] as Character;
        expect(updated.activeEffects).toHaveLength(1);
        expect(updated.activeEffects![0].fromAlly).toMatchObject({ uid: 'u-mario', key: ANTHEM, name: 'Mario' });
        // Il pannello non tocca piu' la scheda da solo: nessuna riconciliazione qui
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('offerta gia accettata: riga assente', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member()]); });
        act(() => { (root.props(checkboxes()[0]).onChange as () => void)(); });
        show(spy.mock.calls[0][0] as Character);
        expect(root.text()).not.toContain('From allies');
        expect(root.text()).not.toContain('from Mario');
    });

    it('alleato non fresco: nessuna riga da accettare', () => {
        show(m.createEmptyCharacter());
        act(() => { gm.emit!([member({ connected: false })]); });
        expect(root.text()).not.toContain('From allies');
        expect(spy).not.toHaveBeenCalled();
    });
});
