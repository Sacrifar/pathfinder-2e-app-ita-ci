import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { OptionalModifierTicks } from './OptionalModifierTicks';
import { PersistentStrikeButtons } from './PersistentStrikeButtons';

// Lotto F1: the persistent damage of a Strike has its own buttons (no tick, no checkbox), labelled like the spells' «Danno persistente».
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

const persistent: OptionalRollModifier = {
    id: 'p1', name: 'Elemental Ammunition (Moderate, Fire)', source: 'Elemental Ammunition (Moderate, Fire)', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
    persistentRoll: { base: '2d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
};
const critOnly: OptionalRollModifier = {
    id: 'p2', name: 'Accursed Claws', source: 'Accursed Claws', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], critical: true,
    persistentRoll: { base: '1d4', multiplies: false, damageType: 'mental', criticalOnly: true, nonCriticalOnly: false },
};
const render = (language: 'en' | 'it', node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
};

describe('PersistentStrikeButtons', () => {
    it('italiano: «Danno persistente», critico (×2) e triplo (×3) con le formule, danno solo-critico con l\'etichetta dell\'esito', () => {
        const html = render('it', <PersistentStrikeButtons mods={[persistent, critOnly]} strikeName="Arco lungo" />);
        expect(html).toContain('Danno persistente 2d4');
        expect(html).toContain('Danno persistente critico (×2) (2d4) ×2');
        expect(html).toContain('Danno persistente triplo (×3) (2d4) ×3');
        expect(html).toContain('Danno persistente (solo su colpo critico) 1d4');
        expect((html.match(/data-testid="strike-persistent-button"/g) ?? []).length).toBe(4);
    });

    it('inglese: stesse voci', () => {
        const html = render('en', <PersistentStrikeButtons mods={[persistent]} strikeName="Longbow" />);
        expect(html).toContain('Persistent damage 2d4');
        expect(html).toContain('Critical persistent damage (×2) (2d4) ×2');
    });

    it('nessun pulsante senza persistente; il promemoria non e\' piu\' una spunta con casella', () => {
        expect(render('en', <PersistentStrikeButtons mods={[]} strikeName="x" />)).toBe('');
        expect(render('en', <OptionalModifierTicks mods={[persistent, critOnly]} />)).toBe('');
        const plain: OptionalRollModifier = { id: 'a', name: 'Rage', source: 'Rage', bonus: 2, bonusType: 'untyped', selectors: ['damage'], conditions: [] };
        expect(render('en', <OptionalModifierTicks mods={[persistent, plain]} />)).toContain('type="checkbox"');
    });
});
