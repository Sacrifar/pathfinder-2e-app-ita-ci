import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ActiveEffect, Character } from '../../types';

// Same isolation recipe as SituationalOnlyIfText.test.tsx: own module graph, language from a stubbed localStorage.
type Mod = {
    createEmptyCharacter: () => Character; classes: Array<{ id: string; name: string }>;
    recalculateCharacter: (c: Character) => Character;
    EffectLibraryPicker: React.FC<{ character: Character; onActivate: (e: ActiveEffect) => void }>;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onRemoveEffect?: (id: string) => void; onUpdateBuffDuration: () => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    activateEffect: (c: Character, e: ActiveEffect) => Character;
    createActiveEffect: (def: unknown, id: string, o: { rank?: number; choices?: Record<string, string> }) => ActiveEffect;
    getEffectByName: (n: string) => unknown;
    spellId: (name: string) => string;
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
    const i18n = await import('../../data/i18n');
    const recalc = await import('../../utils/characterRecalculator');
    const lang = await import('../../hooks/useLanguage');
    const picker = await import('./EffectLibraryPicker');
    const conditions = await import('./ActiveConditions');
    const activation = await import('../../utils/effectActivation');
    const instances = await import('../../utils/effectInstances');
    const library = await import('../../data/effectLibrary');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character, classes: data.classes, recalculateCharacter: recalc.recalculateCharacter,
        EffectLibraryPicker: picker.EffectLibraryPicker, ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'], LanguageProvider: lang.LanguageProvider,
        activateEffect: activation.activateEffect, createActiveEffect: instances.createActiveEffect as Mod['createActiveEffect'], getEffectByName: library.getEffectByName,
        spellId: (name: string) => data.getSpells().find(sp => sp.name === name)!.id,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const character = () => m.recalculateCharacter({ ...m.createEmptyCharacter(), level: 10, classId: m.classes.find(c => c.name === 'Fighter')!.id } as Character);
const conditionsProps = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };

describe('effect library UI', () => {
    it('the picker lists the library with category chips and the search box, in both languages', () => {
        const en = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
        expect(en).toContain('Resist Energy');
        expect(en).toContain('effect-library-chip');
        context.language = 'it';
        const it = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
        expect(it).toContain('Cerca effetti');
        expect(it).not.toContain('effects.');
    });

    it('L-E5b-1: the picker has a "Received" chip and marks the effects the character suffers from others, in both languages', () => {
        const en = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
        expect(en).toContain('>Received</button>');
        expect(en).toContain('Stumbling Curse');
        expect(en).toContain('effect-library-row-received');
        context.language = 'it';
        const it = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
        expect(it).toContain('>Subiti</button>');
        expect(it).toContain('>Subito</span>');
        expect(it).not.toContain('effects.');
    });

    it('an active effect is listed with name, rank, numbers and only a remove button (no toggle)', () => {
        const resist = m.getEffectByName('Resist Energy');
        const on = m.recalculateCharacter(m.activateEffect(character(), m.createActiveEffect(resist, 'e1', { rank: 4, choices: { resistEnergyType: 'fire' } })));
        const html = render(<m.ActiveConditions character={on} {...conditionsProps} onRemoveEffect={() => undefined} />);
        expect(html).toContain('Resist Energy');
        expect(html).toContain('rank 4');
        expect(html).toContain('Fire 10');
        expect(html).toContain('aria-label="Remove effect: Resist Energy"');
        expect(html).not.toContain('type="checkbox"');
        // The resistance the effect produces is not listed a second time as a buff
        expect(html.match(/library-effect-card/g)).toHaveLength(1);
    });

    it('B534: the active card of Ascend shows its duration (5 rounds / 5 round), an effect without duration shows none', () => {
        const ascend = m.getEffectByName('Ascend');
        expect(ascend).toBeDefined();
        const on = m.recalculateCharacter(m.activateEffect(character(), m.createActiveEffect(ascend, 'a1', {})));
        expect(render(<m.ActiveConditions character={on} {...conditionsProps} onRemoveEffect={() => undefined} />)).toContain('Duration: 5 rounds');
        context.language = 'it';
        const it = render(<m.ActiveConditions character={on} {...conditionsProps} onRemoveEffect={() => undefined} />);
        expect(it).toContain('Durata: 5 round');
        expect(it).not.toContain('effects.');
    });

    it('Aura Junction (Water): the row shows the level range and the badge the applied level (clamped), not the raw rank', () => {
        const water = m.getEffectByName('Aura Junction (Water)');
        const picker = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
        expect(picker.replace(/<!-- -->/g, '')).toContain('Level 5-20');
        const on = m.recalculateCharacter(m.activateEffect(character(), m.createActiveEffect(water, 'w1', { rank: 99 })));
        const html = render(<m.ActiveConditions character={on} {...conditionsProps} onRemoveEffect={() => undefined} />);
        expect(html).toContain('level 20');
        expect(html).not.toContain('99');
    });

    it('the Italian list shows the Italian name', () => {
        context.language = 'it';
        const resist = m.getEffectByName('Resist Energy');
        const on = m.recalculateCharacter(m.activateEffect(character(), m.createActiveEffect(resist, 'e1', { rank: 4, choices: { resistEnergyType: 'fire' } })));
        const html = render(<m.ActiveConditions character={on} {...conditionsProps} onRemoveEffect={() => undefined} />);
        expect(html).toContain('rango 4');
        expect(html).not.toContain('Resist Energy');
    });

    describe('suggested effects', () => {
        const caster = (...spells: string[]) => ({ ...character(), spellcasting: { tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: spells.map(m.spellId) } } as unknown as Character);
        const suggestedPart = (html: string) => html.slice(html.indexOf('effect-library-suggested"'), html.indexOf('effect-library-count'));

        it('lists, above the full list, the effects of the spells the character knows, with the source', () => {
            const html = render(<m.EffectLibraryPicker character={caster('Resist Energy', 'Bless')} onActivate={() => undefined} />);
            expect(html).toContain('Suggested for this character');
            const part = suggestedPart(html);
            expect(part).toContain('Resist Energy');
            expect(part).toContain('From the spell Bless');
            expect(part).not.toContain('Heroism');
            // The full list is still complete and rows stay in their own rows
            expect(html.indexOf('Suggested for this character')).toBeLessThan(html.indexOf('effect-library-count'));
            expect(html.match(/effect-library-row /g)!.length).toBeGreaterThan(100);
        });

        it('shows no section without suggestions', () => {
            const html = render(<m.EffectLibraryPicker character={character()} onActivate={() => undefined} />);
            expect(html).not.toContain('Suggested for this character');
        });

        it('marks a suggested effect that is already on', () => {
            const resist = m.getEffectByName('Resist Energy');
            const on = m.activateEffect(caster('Resist Energy'), m.createActiveEffect(resist, 'e1', { rank: 4, choices: { resistEnergyType: 'fire' } }));
            expect(render(<m.EffectLibraryPicker character={on} onActivate={() => undefined} />)).toContain('Already on');
        });

        it('speaks Italian', () => {
            context.language = 'it';
            const html = render(<m.EffectLibraryPicker character={caster('Resist Energy')} onActivate={() => undefined} />);
            expect(html).toContain('Suggeriti per questo personaggio');
            expect(html).toContain('incantesimo');
            expect(html).not.toContain('effects.');
        });
    });
});
