import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import type { LoadedWeapon } from '../../data/pf2e-loader';

// Enchanting Shot (Eldritch Archer): on a critical hit the target is also Stunned 1. The bow / crossbow tick shows a short reminder of it
// while it is ticked; the damage (2d6 once) does not change. Same module-graph isolation as SituationalOnlyIfText.test.tsx (isolate:false).
type Mod = {
    en: Record<string, string>; italian: Record<string, string>;
    createEmptyCharacter: () => Character;
    getWeapons: () => LoadedWeapon[];
    getWeaponOptionalModifiers: (c: Character, w: LoadedWeapon, runes?: unknown, custom?: unknown, key?: string) => OptionalRollModifier[];
    setArmedModifier: (m: OptionalRollModifier, on: boolean) => void;
    clearArmedModifiers: () => void;
    applyArmedToFormula: (selector: string, formula: string, existing: unknown[], key?: string) => { formula: string };
    OptionalModifierTicks: React.FC<{ mods: OptionalRollModifier[] }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
// Nessun vi.resetModules(): con isolate:false azzerare il registro ricarica un'altra copia di tutto il dataset nel worker (M5, memoria).
// La lingua si legge dal localStorage finto al render del LanguageProvider, non serve un grafo di moduli nuovo.
beforeAll(async () => {
    const types = await import('../../types');
    const enMod = await import('../../i18n/en');
    const itMod = await import('../../i18n/it');
    const loader = await import('../../data/pf2e-loader');
    const i18n = await import('../../data/i18n');
    const weaponMods = await import('../../utils/weaponOptionalModifiers');
    const store = await import('../../utils/optionalRollStore');
    const ticks = await import('./OptionalModifierTicks');
    const lang = await import('../../hooks/useLanguage');
    await i18n.loadContentTranslations();
    m = {
        en: enMod.en, italian: itMod.it, createEmptyCharacter: types.createEmptyCharacter as () => Character, getWeapons: loader.getWeapons,
        getWeaponOptionalModifiers: weaponMods.getWeaponOptionalModifiers as Mod['getWeaponOptionalModifiers'],
        setArmedModifier: store.setArmedModifier, clearArmedModifiers: store.clearArmedModifiers,
        applyArmedToFormula: store.applyArmedToFormula as Mod['applyArmedToFormula'],
        OptionalModifierTicks: ticks.OptionalModifierTicks, LanguageProvider: lang.LanguageProvider,
    } as Mod;
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); m?.clearArmedModifiers(); });

const feat = (featId: string, level: number) => ({ featId, level, name: featId }) as unknown as Character['feats'][number];
const archer = (): Character => ({
    ...m.createEmptyCharacter(), level: 8, feats: [feat('eldritch-archer-dedication', 6), feat('enchanting-shot', 8)],
} as Character);
const weapon = (name: string): LoadedWeapon => m.getWeapons().find(w => w.name === name)!;
const fist = (): LoadedWeapon => ({ ...weapon('Dagger'), name: 'Fist', group: 'brawling', damage: '1d4' });
const mods = (w: LoadedWeapon) => m.getWeaponOptionalModifiers(archer(), w, undefined, undefined, 'k');
const IT = 'Colpo critico: il bersaglio è anche Stordito 1.';
const EN = 'Critical hit: the target is also Stunned 1.';

describe('Enchanting Shot critical-hit reminder', () => {
    it('the dictionaries carry the reminder in both languages (Stordito 1 as in translations.ts)', () => {
        expect(m.en['situational.enchantingShotCrit']).toBe(EN);
        expect(m.italian['situational.enchantingShotCrit']).toBe(IT);
    });

    it('is shown on the Shortbow card once the tick is armed, in English and in Italian', () => {
        const bow = mods(weapon('Shortbow'));
        m.setArmedModifier(bow.find(x => x.source === 'Enchanting Shot')!, true);
        expect(render(<m.OptionalModifierTicks mods={bow} />)).toContain(EN);
        context.language = 'it';
        expect(render(<m.OptionalModifierTicks mods={bow} />)).toContain(IT);
    });

    it('is absent while the tick is not armed', () => {
        const markup = render(<m.OptionalModifierTicks mods={mods(weapon('Shortbow'))} />);
        expect(markup).toContain('Enchanting Shot');
        expect(markup).not.toContain('Stunned 1');
    });

    it('is absent on a weapon outside bow / crossbow (no tick, nothing to remind)', () => {
        for (const w of [fist(), weapon('Dagger')]) {
            const list = mods(w);
            for (const x of list) m.setArmedModifier(x, true);
            const markup = render(<m.OptionalModifierTicks mods={list} />);
            expect(markup).not.toContain('Stunned 1');
            expect(markup).not.toContain('Stordito 1');
            expect(list.some(x => x.source === 'Enchanting Shot')).toBe(false);
        }
    });

    it('does not change the damage: 2d6 appears once with the tick armed', () => {
        const bow = mods(weapon('Shortbow'));
        for (const x of bow) m.setArmedModifier(x, true);
        const rolled = m.applyArmedToFormula('damage', '1d6', [], 'k');
        expect(rolled.formula.match(/2d6/g) ?? []).toHaveLength(1);
        expect(rolled.formula).not.toMatch(/stun/i);
    });
});
