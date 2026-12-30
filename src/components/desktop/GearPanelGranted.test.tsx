import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, CharacterFeat } from '../../types';

// Stessa ricetta di AllyTempHpRenewButton.test.tsx: grafo di moduli proprio, lingua da localStorage simulato.
type Mod = {
    build: (anc: string, featName: string, featLevel: number, level: number, extra?: Partial<Character>) => Character;
    GearPanel: React.FC<{ character: Character; onAddGear: () => void; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    recalc: (c: Character) => Character;
    ancestryId: (name: string) => string;
    toggle: (c: Character, key: string) => { status: string };
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
// Nessun vi.resetModules(): con isolate:false azzerare il registro ricarica un'altra copia di tutto il dataset nel worker (M2, memoria).
beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const loader = await import('../../data/pf2e-loader');
    const i18n = await import('../../data/i18n');
    const recalc = await import('../../utils/characterRecalculator');
    const lang = await import('../../hooks/useLanguage');
    const gear = await import('./GearPanel');
    const invest = await import('./InvestToggleLogic');
    await i18n.loadContentTranslations();
    const fighter = data.classes.find(c => c.name === 'Fighter')!;
    m = {
        build: (anc, featName, featLevel, level, extra = {}) => {
            const feats: CharacterFeat[] = featName ? [{ featId: loader.getFeats().find(f => f.name === featName)!.id, level: featLevel, source: 'ancestry', slotType: 'ancestry' }] : [];
            const full = recalc.recalculateCharacter({
                ...types.createEmptyCharacter(), classId: fighter.id, level: 5, ancestryId: data.ancestries.find(a => a.name === anc)!.id, feats, ...extra,
            } as Character);
            return level === full.level ? full : recalc.recalculateCharacter({ ...full, level });
        },
        GearPanel: gear.GearPanel as Mod['GearPanel'],
        LanguageProvider: lang.LanguageProvider,
        recalc: recalc.recalculateCharacter,
        toggle: invest.toggleItemInvestment,
        ancestryId: name => data.ancestries.find(a => a.name === name)!.id,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const panel = (c: Character) => <m.GearPanel character={c} onAddGear={() => undefined} onCharacterUpdate={() => undefined} />;

describe('inventario: voci concesse da talenti', () => {
    it('voce concessa attiva: etichetta «Granted by <fonte>», senza stato inattivo', () => {
        const c = m.build('Tengu', 'Tengu Feather Fan', 5, 5);
        const html = render(panel(c));
        expect(html).toContain('Granted by Tengu Feather Fan');
        expect(html).not.toContain('granted-inactive');
        expect(html).not.toContain('Inactive');
    });

    it('stessa voce in italiano: «Concesso da <fonte>»', () => {
        context.language = 'it';
        const html = render(panel(m.build('Tengu', 'Tengu Feather Fan', 5, 5)));
        expect(html).toContain('Concesso da');
        expect(html).not.toContain('Granted by');
    });

    it('voce inattiva (talento al livello 5, PG al 3): grigia, «Inactive (level 5)», senza investitura, + disabilitato', () => {
        const c = m.build('Tengu', 'Tengu Feather Fan', 5, 3);
        const fan = c.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        expect(fan.grantedInactive).toBe(true);
        const html = render(panel(c));
        expect(html).toContain('granted-inactive');
        expect(html).toContain('Inactive (level 5)');
        expect(html).toContain('draggable="false"');
        expect(html).toMatch(/quantity-btn plus"[^>]*disabled/);
        expect(html).not.toContain('invest-toggle');
    });

    it('voce inattiva in italiano: «Inattivo (livello 5)»', () => {
        context.language = 'it';
        const html = render(panel(m.build('Tengu', 'Tengu Feather Fan', 5, 3)));
        expect(html).toContain('Inattivo (livello 5)');
    });

    it('oggetto investibile (Orc Warmask): attivo ha il pulsante di investitura, inattivo (ascendenza cambiata) no e senza livello', () => {
        const orc = m.build('Orc', 'Orc Warmask', 1, 5);
        expect(orc.equipment.find(e => e.name === 'Orc Warmask')).toBeTruthy();
        expect(render(panel(orc))).toContain('invest-toggle-btn');
        const human = m.recalc({ ...orc, ancestryId: m.ancestryId('Human') });
        expect(human.equipment.find(e => e.name === 'Orc Warmask')!.grantedInactive).toBe(true);
        const html = render(panel(human));
        expect(html).toContain('granted-inactive');
        expect(html).toContain('>Inactive<');
        expect(html).not.toContain('invest-toggle-btn');
    });

    it('una voce aggiunta a mano non ha etichetta', () => {
        const base = m.build('Human', '', 1, 5);
        const c = m.recalc({ ...base, equipment: [{ id: 'x', instanceId: 'x1', name: 'Rope', bulk: 0.1, invested: false, worn: false }] });
        expect(render(panel(c))).not.toContain('granted-badge');
    });

    it('una voce concessa inattiva e investita non conta nel limite di investitura (contatore e pulsante)', () => {
        const base = m.build('Tengu', 'Tengu Feather Fan', 5, 5);
        const fan = base.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        const dummies = Array.from({ length: 10 }, (_, i) => ({ id: `d${i}`, instanceId: `d${i}`, name: `Dummy ${i}`, bulk: 0, invested: i < 9, worn: false }));
        const low = m.recalc({ ...base, level: 3, equipment: [{ ...fan, invested: true }, ...dummies] });
        expect(low.equipment.find(e => e.name === 'Tengu Feather Fan')).toMatchObject({ grantedInactive: true, invested: true });
        // 9 attivi investiti + il Fan inattivo investito: il decimo si può investire (con 10 contati sarebbe «limit»)
        expect(m.toggle(low, 'd9').status).toBe('toggled');
        // contatore del pannello: 9 / 10, non 10 / 10
        const html = render(panel(low));
        expect(html).toMatch(/invested-value">9 \/ 10</);
    });
});
