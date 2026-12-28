/**
 * Lotto F2: la condizione Danno Persistente della scheda mostra la CD della prova semplice quando un talento / patrimonio / oggetto la abbassa
 * (ItemAlteration `pd-recovery-dc`, persistentRecovery.ts). Stessa ricetta di ActiveConditions.test.tsx.
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, CharacterFeat } from '../../types';

type Mod = {
    createEmptyCharacter: () => Character;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onUpdateBuffDuration: () => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    conditionId: (name: string) => string;
    feat: (name: string, asSlug?: boolean) => CharacterFeat;
    featNameIt: (name: string) => string;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const loader = await import('../../data/pf2e-loader');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'],
        LanguageProvider: lang.LanguageProvider,
        conditionId: (name: string) => data.getConditions().find(c => c.name === name)!.id,
        featNameIt: (name: string) => { const f = loader.getFeats().find(x => x.name === name)!; return f.nameIt || f.name; },
        feat: (name, asSlug = false) => {
            const f = loader.getFeats().find(x => x.name === name)!;
            return { featId: asSlug ? f.id : f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
        },
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const props = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };
const withPersistent = (feats: CharacterFeat[], level = 20) => ({ ...m.createEmptyCharacter(), level, feats, conditions: [{ id: m.conditionId('Persistent Damage') }] } as Character);

describe('ActiveConditions: CD di recupero dei danni persistenti', () => {
    it.each([['slug', true], ['_id', false]])('Fire Savvy (featId come %s): in inglese «fire DC 10 (DC 5 with help)» con la fonte', (_l, asSlug) => {
        const html = render(<m.ActiveConditions character={withPersistent([m.feat('Fire Savvy', asSlug)])} {...props} />);
        expect(html).toContain('Flat check to end persistent damage: fire DC 10 (DC 5 with help) [Fire Savvy]');
    });

    it('in italiano: prova semplice, CD e aiuto', () => {
        context.language = 'it';
        const html = render(<m.ActiveConditions character={withPersistent([m.feat('Fire Savvy')])} {...props} />);
        expect(html).toContain('Prova semplice per far finire i danni persistenti: fuoco CD 10 (CD 5 con aiuto)');
        // il nome della fonte e' quello italiano del talento, non l'inglese
        const itName = m.featNameIt('Fire Savvy');
        expect(itName).toBeTruthy();
        expect(html).toContain(`[${itName}]`);
        if (itName !== 'Fire Savvy') expect(html).not.toContain('[Fire Savvy]');
    });

    it('senza fonti, o senza la condizione, nessuna riga', () => {
        expect(render(<m.ActiveConditions character={withPersistent([])} {...props} />)).not.toContain('Flat check to end persistent damage');
        const noCondition = { ...withPersistent([m.feat('Fire Savvy')]), conditions: [] } as Character;
        expect(render(<m.ActiveConditions character={noCondition} {...props} />)).not.toContain('Flat check to end persistent damage');
    });
});
