import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

// SF2-QA1-B: B10 (velocità in metri nelle righe «Modificatore») e D15 (Torch Goblin: «+1 Fuoco – Danni dei Colpi»).
// Come SituationalOnlyIfText.test.tsx: grafo di moduli proprio (reset della cache) per non ereditare i mock di altri file.
type Mod = {
    createEmptyCharacter: () => Character; classes: Array<{ id: string; name: string }>; ancestries: Array<{ id: string; name: string }>;
    heritages: Array<{ id: string; name: string }>; feats: Array<{ id: string; rawId?: string; name: string; level?: number }>;
    recalculateCharacter: (c: Character) => Character;
    setSituationToggle: (c: Character, atom: string, on: boolean) => Character;
    SituationalEffectsPanel: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    signedModifierValue: (v: number, selectors: readonly string[], language: string) => string;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
beforeAll(async () => {
    vi.resetModules();
    const types = await import('../../types');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const loader = await import('../../data/pf2e-loader');
    const recalc = await import('../../utils/characterRecalculator');
    const toggles = await import('../../utils/situationalToggles');
    const speed = await import('../../utils/speedLabel');
    const panel = await import('./SituationalEffectsPanel');
    const lang = await import('../../hooks/useLanguage');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character, classes: data.classes, ancestries: data.ancestries,
        heritages: loader.getHeritages(), feats: loader.getFeats(),
        recalculateCharacter: recalc.recalculateCharacter, setSituationToggle: toggles.setSituationToggle,
        SituationalEffectsPanel: panel.SituationalEffectsPanel, LanguageProvider: lang.LanguageProvider, signedModifierValue: speed.signedModifierValue,
    } as Mod;
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

describe('B10: i numeri di velocità del pannello sono distanze', () => {
    it('signedModifierValue: metri in italiano, piedi in inglese, numero nudo per gli altri selettori', () => {
        expect(m.signedModifierValue(10, ['all-speeds'], 'it')).toBe('+3 m');
        expect(m.signedModifierValue(5, ['land-speed'], 'it')).toBe('+1,5 m');
        expect(m.signedModifierValue(15, ['speed'], 'it')).toBe('+4,5 m');
        expect(m.signedModifierValue(10, ['all-speeds'], 'en')).toBe('+10 ft');
        // B490: Aura cinetica (Air Gate) usa i selettori land-speed + fly-speed: «+3 m», non «+10»
        expect(m.signedModifierValue(10, ['land-speed', 'fly-speed'], 'it')).toBe('+3 m');
        expect(m.signedModifierValue(10, ['land-speed', 'fly-speed'], 'en')).toBe('+10 ft');
        expect(m.signedModifierValue(-10, ['speed'], 'it')).toBe('-3 m');
        expect(m.signedModifierValue(2, ['ac'], 'it')).toBe('+2');
        expect(m.signedModifierValue(10, ['speed', 'ac'], 'it')).toBe('+10');
    });
});

const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('B09: titolo del gruppo del Comandante', () => {
    it('«Commander\'s Banner» si legge «Stendardo del Comandante» nel titolo del gruppo', () => {
        const base = m.recalculateCharacter({ ...m.createEmptyCharacter(), level: 1, classId: m.classes.find(c => c.name === 'Commander')!.id } as Character);
        const ch = m.recalculateCharacter(m.setSituationToggle(base, 'commanders-banner', true));
        context.language = 'it';
        const it = text(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />));
        expect(it).toContain('Stendardo del Comandante');
        expect(it).not.toMatch(/Commanders Banner/);
    });
});

describe('B10: righe di velocità nel pannello', () => {
    it('Ghoul: «+3 m» in italiano, «+10 ft» in inglese', () => {
        const feat = (name: string, level: number) => { const f = m.feats.find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'class' }; };
        const ch = m.recalculateCharacter({
            ...m.createEmptyCharacter(), level: 10, classId: m.classes.find(c => c.name === 'Fighter')!.id, ancestryId: m.ancestries.find(a => a.name === 'Human')!.id,
            feats: [feat('Ghoul Dedication', 2), feat('Grave Strength', 6), feat('Glutton for Flesh', 10)],
        } as Character);
        context.language = 'it';
        const it = text(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />));
        expect(it).toMatch(/\+(1,5|3) m Status/);
        expect(it).not.toMatch(/\+(5|10) Status/);
        context.language = 'en';
        expect(text(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />))).toMatch(/\+(5|10) ft Status/);
    });
});

describe('B728: il +1 ai TS dell\'Aura di Vita non compare due volte', () => {
    const champion = () => {
        const f = m.feats.find(x => x.name === 'Aura of Life')!;
        return m.recalculateCharacter({
            ...m.createEmptyCharacter(), level: 14, classId: m.classes.find(c => c.name === 'Champion')!.id, ancestryId: m.ancestries.find(a => a.name === 'Human')!.id,
            feats: [{ featId: f.rawId || f.id, level: 14, source: 'class' }],
        } as Character);
    };
    const rowsOfLife = (ch: Character) => (text(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />)).match(/\+1 Status[^.]*?saves/gi) ?? []);

    it('con la spunta della aura accesa il +1 sta solo nella riga opzionale, con la spunta spenta resta sotto la spunta', () => {
        const base = m.recalculateCharacter(m.setSituationToggle(champion(), 'self:effect:champions-aura', false));
        const off = text(render(<m.SituationalEffectsPanel character={base} onCharacterUpdate={() => undefined} />));
        expect(off).toContain('Aura of Life');
        const on = m.recalculateCharacter(m.setSituationToggle(base, 'self:effect:champions-aura', true));
        const onText = text(render(<m.SituationalEffectsPanel character={on} onCharacterUpdate={() => undefined} />));
        // «Aura of Life» compare 2 volte: la resistenza sotto la spunta + il +1 TS nella riga opzionale (prima del fix 3: il +1 anche sotto la spunta)
        expect(onText.split('Aura of Life').length - 1).toBe(2);
        // spenta: la lista sotto la spunta dice cosa darebbe (resistenza e +1 TS) e non c'e' ancora nessuna riga opzionale
        expect(off.split('Aura of Life').length - 1).toBe(2);
        expect(rowsOfLife(on).length).toBeLessThanOrEqual(1);
    });
});

describe('B728: gruppo i cui effetti hanno tutti la riga opzionale', () => {
    it('con la spunta accesa non resta una lista vuota sotto il titolo del gruppo', () => {
        const f = m.feats.find(x => x.name === 'Aura of Determination')!;
        const base = m.recalculateCharacter({
            ...m.createEmptyCharacter(), level: 14, classId: m.classes.find(c => c.name === 'Champion')!.id, ancestryId: m.ancestries.find(a => a.name === 'Human')!.id,
            feats: [{ featId: f.rawId || f.id, level: 14, source: 'class' }],
        } as Character);
        const on = m.recalculateCharacter(m.setSituationToggle(base, 'self:effect:champions-aura', true));
        const markup = render(<m.SituationalEffectsPanel character={on} onCharacterUpdate={() => undefined} />);
        expect(text(markup)).toContain('Aura of Determination');
        expect(markup).not.toMatch(/<ul>\s*<\/ul>/);
        // spenta (sospesa: l'aura parte accesa, lotto 3D-fix) la lista dice cosa darebbe la spunta
        expect(render(<m.SituationalEffectsPanel character={m.recalculateCharacter(m.setSituationToggle(base, 'self:effect:champions-aura', false))} onCharacterUpdate={() => undefined} />)).toMatch(/<ul><li>/);
    });
});

describe('D15: Torch Goblin', () => {
    it('il bonus di fuoco ai danni dei Colpi si legge «Danni extra da fuoco – Danni dei Colpi», senza «Modificatore Senza tipo»', () => {
        const goblin = m.ancestries.find(a => a.name === 'Goblin')!;
        const torch = m.feats.find(f => f.name === 'Torch Goblin')!;
        const ch = m.recalculateCharacter({
            ...m.createEmptyCharacter(), level: 5, classId: m.classes.find(c => c.name === 'Fighter')!.id, ancestryId: goblin.id,
            feats: [{ featId: torch.rawId || torch.id, level: 5, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        context.language = 'it';
        const markup = render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />);
        expect(markup).toContain('Danni extra da fuoco – Danni dei Colpi');
        expect(markup).not.toContain('Senza tipo');
        context.language = 'en';
        expect(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />)).toContain('Extra fire damage – Strike damage');
    });
});
