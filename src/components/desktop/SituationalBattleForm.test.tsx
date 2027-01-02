import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

// Same isolation recipe as SituationalOnlyIfText.test.tsx: own module graph, language read from a stubbed localStorage.
type Mod = {
    en: Record<string, string>; italian: Record<string, string>;
    createEmptyCharacter: () => Character;
    classes: Array<{ id: string; name: string }>;
    fullPlate: { id: string; bulk: number };
    leather: { id: string; bulk: number };
    SituationalEffectsPanel: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    setManualBattleForm: (c: Character, on: boolean) => Character;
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
    const enMod = await import('../../i18n/en');
    const itMod = await import('../../i18n/it');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const loader = await import('../../data/pf2e-loader');
    const armor = await import('../../utils/inventorArmor');
    const panel = await import('./SituationalEffectsPanel');
    const lang = await import('../../hooks/useLanguage');
    await i18n.loadContentTranslations();
    m = {
        en: enMod.en, italian: itMod.it, createEmptyCharacter: types.createEmptyCharacter as () => Character, classes: data.classes,
        fullPlate: loader.getArmor().find(a => a.name === 'Full Plate')!,
        leather: loader.getArmor().find(a => a.name === 'Leather Armor')!,
        SituationalEffectsPanel: panel.SituationalEffectsPanel, LanguageProvider: lang.LanguageProvider,
        setManualBattleForm: armor.setManualBattleForm,
    } as Mod;
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const wizardIn = (armor: { id: string; bulk: number }, str: number): Character => ({
    ...m.createEmptyCharacter(),
    classId: m.classes.find(k => k.name === 'Wizard')!.id,
    abilityScores: { ...m.createEmptyCharacter().abilityScores, str },
    equippedArmor: armor.id,
    equipment: [{ id: armor.id, name: 'Armor', bulk: armor.bulk, worn: true }],
    // Animal Form in the repertoire: the battle form source that makes the row useful
    spellcasting: { knownSpells: ['wp09USMB3GIW1qbp'] } as unknown as Character['spellcasting'],
});
const panelFor = (c: Character) => render(<m.SituationalEffectsPanel character={c} onCharacterUpdate={() => undefined} />);

describe('B373: "battle form active" row of the situational panel', () => {
    it('the dictionaries carry the label in both languages', () => {
        expect(m.en['situational.battleForm']).toBe('Battle form active');
        expect(m.italian['situational.battleForm']).toBe('Forma da battaglia attiva');
    });

    it('shows an unchecked switch for a Wizard in Full Plate, in the UI language', () => {
        const c = wizardIn(m.fullPlate, 8);
        const en = panelFor(c);
        expect(en).toContain('Battle form active');
        expect(en).not.toContain('checked=""');
        context.language = 'it';
        expect(panelFor(c)).toContain('Forma da battaglia attiva');
    });

    it('shows it checked and counts it as an active situation once switched on', () => {
        const html = panelFor(m.setManualBattleForm(wizardIn(m.fullPlate, 8), true));
        expect(html).toContain('checked=""');
        expect(html).toContain('situational-badge');
    });

    it('has no row (and no panel) when there is no armor penalty to ignore', () => {
        expect(panelFor(wizardIn(m.leather, 10))).not.toContain('Battle form active');
        expect(panelFor(m.createEmptyCharacter())).toBe('');
    });

    it('has no row without a battle form source, even in Full Plate with low Str (Fighter, no polymorph)', () => {
        const fighter = { ...wizardIn(m.fullPlate, 8), classId: m.classes.find(k => k.name === 'Fighter')!.id, spellcasting: undefined };
        // Skill buttons roll immediately. The panel is where the player arms the attack-trait exception.
        for (const language of ['en', 'it'] as const) {
            context.language = language;
            const html = panelFor(fighter as Character);
            const labels = language === 'it' ? m.italian : m.en;
            expect(html).not.toContain(labels['situational.battleForm']);
            expect(html).toContain(labels['armor.athleticsAttack']);
            expect(html).toContain(labels['armor.acrobaticsAttack']);
            // Full Plate also offers Bulwark on Reflex saves against damaging effects (Player Core p. 271).
            expect(html).toContain(language === 'it' ? 'Baluardo' : 'Bulwark');
            expect(html.match(/type="checkbox"/g)).toHaveLength(3);
        }
    });

    it('a switch left on without a source still shows (to switch it off) and counts in the badge', () => {
        const fighter = { ...wizardIn(m.fullPlate, 8), spellcasting: undefined };
        const html = panelFor(m.setManualBattleForm(fighter as Character, true));
        expect(html).toContain('Battle form active');
        expect(html).toContain('situational-badge');
    });
});
