import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as gmSessionModule from '../../services/gmSession';
import type { Character } from '../../types';
import type { AllyBuffEntry } from '../../utils/allyOffers';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';

// «Le mie offerte» (F7 L6b): pannello vero montato, sessione finta (stessa ricetta di SituationalEffectsPanel.ally.test.tsx).
const gm = vi.hoisted(() => ({
    active: null as null | { code: string; uid: string; gm: boolean },
    stop: vi.fn(),
    /** characterId del membro locale della sessione (N2: «Le mie offerte» solo sul personaggio della sessione) */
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
    classId: (name: string) => string;
    spellId: (name: string) => string;
    allyOfferRanks: (entry: AllyBuffEntry, level: number) => number[];
    getOfferableAllyBuffs: (c: Character) => { entry: AllyBuffEntry }[];
    getAllyBuffEntry: (key: string) => AllyBuffEntry | undefined;
};
let m: Mod;
let root: FakeRoot;
let spy: ReturnType<typeof vi.fn>;
const ANTHEM = 'composition:courageous-anthem';
const AURA = 'aura:champion:aura-of-life';

beforeAll(async () => {
    vi.spyOn(gmSessionModule, 'activeSession').mockImplementation((() => gm.active) as never);
    vi.spyOn(gmSessionModule, 'watchMembers').mockImplementation((() => gm.stop) as never);
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const panel = await import('./SituationalEffectsPanel');
    const mine = await import('./MyAllyOffersSection');
    const store = await import('../../services/allyOffersStore');
    const data = await import('../../data');
    const loader = await import('../../data/pf2e-loader');
    const catalog = await import('../../data/allyBuffCatalog');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        SituationalEffectsPanel: panel.SituationalEffectsPanel,
        LanguageProvider: lang.LanguageProvider,
        resetAllyOffersStore: store.resetAllyOffersStore,
        classId: name => data.classes.find(c => c.name === name)!.id,
        spellId: name => loader.getSpells().find(s => s.name === name)!.id,
        allyOfferRanks: mine.allyOfferRanks,
        getOfferableAllyBuffs: mine.getOfferableAllyBuffs,
        getAllyBuffEntry: catalog.getAllyBuffEntry,
    };
}, 90_000);
afterAll(() => { vi.restoreAllMocks(); });
beforeEach(() => {
    vi.stubGlobal('localStorage', sessionStorageStub());
    gm.active = { code: 'ABC', uid: 'io', gm: false };
    m.resetAllyOffersStore();
    spy = vi.fn();
    root = mountFake();
});
afterEach(() => {
    root.unmount();
    m.resetAllyOffersStore();
    vi.unstubAllGlobals();
});

// Il personaggio mostrato e' quello con cui si e' entrati in sessione (ogni test costruisce il proprio)
const show = (character: Character) => {
    gm.sessionCharacterId = character.id;
    root.render(
        <m.LanguageProvider><m.SituationalEffectsPanel character={character} onCharacterUpdate={spy as unknown as (c: Character) => void} /></m.LanguageProvider>,
    );
};
const button = (label: string): FakeNode | undefined => root.find('button').find(b => b.textContent === label);
const click = (node: FakeNode | undefined) => { expect(node).toBeDefined(); act(() => { (root.props(node!).onClick as () => void)(); }); };
const lastUpdate = () => spy.mock.calls[spy.mock.calls.length - 1][0] as Character;

const champion = (): Character => {
    const c = m.createEmptyCharacter();
    return { ...c, classId: m.classId('Champion'), level: 14, feats: [{ featId: 'aura-of-life', level: 14, source: 'class', intBonusSkills: {} }] } as unknown as Character;
};
const bard = (level: number, spells: string[]): Character => {
    const c = m.createEmptyCharacter();
    return {
        ...c, classId: m.classId('Bard'), level,
        spellcasting: { tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: spells.map(m.spellId) },
    } as unknown as Character;
};

describe('SituationalEffectsPanel: Le mie offerte', () => {
    it('Composizione Prolungata: la durata sotto il selettore segue la scelta fino alla conferma', () => {
        vi.stubGlobal('localStorage', { ...sessionStorageStub(), getItem: (key: string) => key === 'pf2e-language' ? 'it' : sessionStorageStub().getItem(key) });
        show({ ...bard(10, ['Courageous Anthem']), feats: [{ featId: 'lingering-composition', level: 1, source: 'class' }] } as Character);
        click(button('Offri agli alleati'));
        for (const rounds of [4, 1, 3, 4]) {
            const select = root.find('select').find(node => node.childNodes.some(o => o.textContent === 'Durata: 4 round'))!;
            act(() => { (root.props(select).onChange as (e: unknown) => void)({ target: { value: String(rounds) } }); });
            const hints = root.find('div').filter(node => root.props(node).className === 'situational-hint');
            expect(hints.flatMap(node => node.childNodes.map(n => n.nodeValue))).toContain(`Durata: ${rounds} round`);
        }
        click(button('Offri'));
        expect(lastUpdate().manualAllyOffers).toEqual([{ key: ANTHEM, rounds: 4 }]);
    });

    it('Campione con aura: interruttore «Suspend aura»; il clic sospende l\'aura (suspendedAuras con la chiave)', () => {
        show(champion());
        expect(root.text()).toContain('My offers');
        const box = root.find('input').find(n => n.attributes.type === 'checkbox');
        expect(box).toBeDefined();
        expect(root.text()).toContain('Suspend aura');
        act(() => { (root.props(box!).onChange as () => void)(); });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(lastUpdate().suspendedAuras).toEqual([AURA]);
        // Un'aura sospesa si vede ancora (spunta attiva) e il secondo clic la riattiva
        const suspended = lastUpdate();
        show(suspended);
        const again = root.find('input').find(n => n.attributes.type === 'checkbox')!;
        expect(root.props(again).checked).toBe(true);
        act(() => { (root.props(again).onChange as () => void)(); });
        expect(lastUpdate().suspendedAuras).toBeUndefined();
    });

    it('Bardo con Courageous Anthem: «Offer to allies» propone la composizione; conferma -> manualAllyOffers lungo 1', () => {
        show(bard(5, ['Courageous Anthem']));
        expect(root.text()).toContain('My offers');
        click(button('Offer to allies'));
        expect(root.text()).toContain('Courageous Anthem');
        expect(root.text()).toContain('Duration: 1 round');
        click(button('Offer'));
        expect(spy).toHaveBeenCalledTimes(1);
        expect(lastUpdate().manualAllyOffers).toEqual([{ key: ANTHEM, rounds: 1 }]);
    });

    it('incantesimo scalabile: grado entro i limiti e scelta della voce (Resist Energy al livello 8 -> rango 4, energia)', () => {
        show(bard(8, ['Resist Energy']));
        click(button('Offer to allies'));
        const selects = root.find('select');
        // voce, rango, energia
        expect(selects).toHaveLength(3);
        const rankOptions = root.find('option').map(o => o.textContent);
        expect(rankOptions).toContain('Rank 4');
        expect(rankOptions).not.toContain('Rank 5');
        click(button('Offer'));
        const stored = lastUpdate().manualAllyOffers!;
        expect(stored).toHaveLength(1);
        expect(stored[0]).toMatchObject({ key: 'spell:resist-energy', rank: 4, rounds: 100 });
        expect(Object.keys(stored[0].choices ?? {})).toHaveLength(1);
    });

    it('scelte fissate dal catalogo non si chiedono (Blessing of Defiance: solo il tiro salvezza)', () => {
        show(bard(8, ['Blessing of Defiance']));
        click(button('Offer to allies'));
        // voce + tiro salvezza (le azioni sono fissate a 3)
        expect(root.find('select')).toHaveLength(2);
    });

    it('personaggio senza nulla da offrire: ne sezione ne pulsante', () => {
        show(m.createEmptyCharacter());
        expect(root.text()).not.toContain('My offers');
        expect(button('Offer to allies')).toBeUndefined();
        expect(root.container.childNodes).toHaveLength(0);
    });

    it('fuori sessione o da GM: sezione assente anche con aura e incantesimi offribili', () => {
        gm.active = null;
        show(champion());
        expect(root.text()).not.toContain('My offers');
        show(bard(5, ['Courageous Anthem']));
        expect(root.text()).not.toContain('My offers');
        expect(button('Offer to allies')).toBeUndefined();
        gm.active = { code: 'ABC', uid: 'io', gm: true };
        show(champion());
        expect(root.text()).not.toContain('My offers');
    });

    it('offerta attiva: nome, round rimasti e Withdraw; il ritiro toglie l\'offerta', () => {
        const withOffer = { ...bard(5, []), manualAllyOffers: [{ key: ANTHEM, rounds: 1 }] } as Character;
        show(withOffer);
        expect(root.text()).toContain('Courageous Anthem');
        expect(root.text()).toContain('1 round left');
        // niente da offrire (nessun incantesimo posseduto) ma l'offerta attiva si puo' ritirare
        expect(button('Offer to allies')).toBeUndefined();
        click(button('Withdraw'));
        expect(lastUpdate().manualAllyOffers).toBeUndefined();
    });

    it('allyOfferRanks: stessi limiti di normalizeManualAllyOffer', () => {
        const entry = m.getAllyBuffEntry('spell:resist-energy')!;
        expect(m.allyOfferRanks(entry, 8)).toEqual([4]);
        expect(m.allyOfferRanks(entry, 14)).toEqual([4, 5, 6, 7]);
        // Sotto il grado minimo non si lancia: nessun grado offerto (prima restituiva comunque [4])
        expect(m.allyOfferRanks(entry, 2)).toEqual([]);
        expect(m.allyOfferRanks(m.getAllyBuffEntry(ANTHEM)!, 14)).toEqual([]);
        // Composizione scalabile: grado imposto, nessun selettore
        expect(m.allyOfferRanks(m.getAllyBuffEntry('composition:rallying-anthem')!, 14)).toEqual([]);
    });

    const offerableKeys = (c: Character) => m.getOfferableAllyBuffs(c).map(o => o.entry.key);
    const feat = (featId: string, level: number) => ({ featId, level, source: 'class', intBonusSkills: {} });

    it('voci rules: Bardo con Song of Strength la ha tra le offribili, senza no', () => {
        expect(offerableKeys(bard(5, ['Song of Strength']))).toEqual(['composition:song-of-strength']);
        expect(offerableKeys(bard(5, ['Courageous Anthem']))).not.toContain('composition:song-of-strength');
        expect(offerableKeys(bard(5, []))).toEqual([]);
    });

    it('fonti da focusSpells, innateSpells e preparedSlots', () => {
        const base = bard(7, []);
        const sc = (extra: Record<string, unknown>) => ({ ...base, spellcasting: { ...base.spellcasting!, ...extra } }) as Character;
        expect(offerableKeys(sc({ focusSpells: [m.spellId('Valiant Anthem')] }))).toEqual(['spell:valiant-anthem']);
        expect(offerableKeys(sc({ innateSpells: [{ spellId: m.spellId('Benediction'), uses: 1, maxUses: 1, source: 'x', sourceType: 'feat' }] }))).toEqual(['spell:benediction']);
        expect(offerableKeys(sc({ preparedSlots: { 1: [{ spellId: m.spellId('Bless') }, { spellId: null }] } }))).toEqual(['spell:bless']);
    });

    it('voci rules di talento: per slug e per _id, non sopra il livello attuale', () => {
        const withFeat = (featId: string, featLevel: number, level: number) => ({ ...m.createEmptyCharacter(), level, feats: [feat(featId, featLevel)] }) as unknown as Character;
        expect(offerableKeys(withFeat('shattershields', 12, 12))).toEqual(['ability:kineticist:shattershields']);
        expect(offerableKeys(withFeat('uBBQtYDIsVxnUJsZ', 18, 18))).toEqual(['ability:necromancer:ectoplasmic-aura']);
        expect(offerableKeys(withFeat('shattershields', 12, 10))).toEqual([]);
    });

    it('grado minimo non raggiunto: Protection (rango minimo 3) non compare a livello 3, compare a livello 5', () => {
        expect(offerableKeys(bard(3, ['Protection']))).toEqual([]);
        expect(offerableKeys(bard(5, ['Protection']))).toEqual(['spell:protection']);
        // Composizione scalabile (Rallying Anthem, rango minimo 2): serve il livello 3
        expect(offerableKeys(bard(2, ['Rallying Anthem']))).toEqual([]);
        expect(offerableKeys(bard(3, ['Rallying Anthem']))).toEqual(['composition:rallying-anthem']);
    });

    it('composizione: grado imposto come testo, nessun selettore di rango; conferma con il rango fisso', () => {
        show(bard(7, ['Rallying Anthem']));
        click(button('Offer to allies'));
        expect(root.text()).toContain('Cast at rank 4');
        expect(root.find('select')).toHaveLength(1);
        click(button('Offer'));
        expect(lastUpdate().manualAllyOffers).toEqual([{ key: 'composition:rallying-anthem', rank: 4, rounds: 1 }]);
    });

    it('un\'altra composizione attiva: il modulo dice «Replaces», la conferma la sostituisce', () => {
        const c = { ...bard(5, ['Courageous Anthem', 'Song of Strength']), manualAllyOffers: [{ key: ANTHEM, rounds: 1 }] } as Character;
        show(c);
        click(button('Offer to allies'));
        expect(root.text()).not.toContain('Replaces');
        act(() => { (root.props(root.find('select')[0]).onChange as (e: unknown) => void)({ target: { value: 'composition:song-of-strength' } }); });
        expect(root.text()).toContain('Replaces Courageous Anthem');
        click(button('Offer'));
        expect(lastUpdate().manualAllyOffers).toEqual([{ key: 'composition:song-of-strength', rounds: 1 }]);
    });

    it('la voce scelta sparisce con il modulo aperto (livello sceso): il modulo si richiude', () => {
        const spells = ['Courageous Anthem', 'Protection'];
        show(bard(5, spells));
        click(button('Offer to allies'));
        act(() => { (root.props(root.find('select')[0]).onChange as (e: unknown) => void)({ target: { value: 'spell:protection' } }); });
        expect(root.text()).toContain('What to offer');
        show(bard(3, spells));
        expect(root.text()).not.toContain('What to offer');
        expect(button('Offer to allies')).toBeDefined();
    });

    it('un «Withdraw» per offerta, con aria-label distinto', () => {
        const c = { ...bard(5, []), manualAllyOffers: [{ key: ANTHEM, rounds: 1 }, { key: 'spell:bless', rounds: 10 }] } as Character;
        show(c);
        const labels = root.find('button').filter(b => b.textContent === 'Withdraw').map(b => b.attributes['aria-label']);
        expect(labels).toHaveLength(2);
        expect(new Set(labels).size).toBe(2);
        expect(labels.every(l => l?.includes('Stop offering'))).toBe(true);
    });
});
