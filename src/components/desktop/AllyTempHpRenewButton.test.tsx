import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

// Stessa ricetta di EffectLibraryUi.test.tsx: grafo di moduli proprio, lingua da localStorage simulato.
type Mod = {
    base: () => Character;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onRemoveEffect?: (id: string) => void; onUpdateBuffDuration: () => void; onRenewAllyTempHp?: (id: string) => void; onToughToKillChange?: (used: boolean) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    receive: (c: Character, key: string, kind: string, rank: number) => Character;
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
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const recalc = await import('../../utils/characterRecalculator');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const effects = await import('../../utils/allyEffects');
    await i18n.loadContentTranslations();
    const fighter = data.classes.find(c => c.name === 'Fighter')!;
    m = {
        base: () => recalc.recalculateCharacter({ ...types.createEmptyCharacter(), classId: fighter.id, level: 8 } as Character),
        ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'],
        LanguageProvider: lang.LanguageProvider,
        receive: (c, key, kind, rank) => recalc.recalculateCharacter(effects.acceptAllyOffer(c, { key, kind, rank, fromUid: 'u-kin', fromName: 'Kin' } as never)),
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const props = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };

describe('pulsante «Rinnova PF temporanei» sulla carta dell\'effetto ricevuto', () => {
    const spent = (c: Character): Character => ({ ...c, hitPoints: { ...c.hitPoints, temporary: 0 } });

    it('c\'e\' sull\'aura del Legno ricevuta (en e it) e il testo non e\' piu\' quello di L7c', () => {
        const wood = spent(m.receive(m.base(), 'aura:kineticist:wood-aura-junction', 'aura', 2));
        const en = render(<m.ActiveConditions character={wood} {...props} onRenewAllyTempHp={() => undefined} />);
        expect(en).toContain('Renew temporary HP');
        expect(en).toContain('effect-ally-renew-btn');
        expect(en).toContain('Renewed at the start of each of your turns');
        expect(en).not.toContain('remove the effect and accept it again');
        context.language = 'it';
        const it = render(<m.ActiveConditions character={wood} {...props} onRenewAllyTempHp={() => undefined} />);
        expect(it).toContain('Rinnova PF temporanei');
        expect(it).toContain('Si rinnovano a ogni tuo turno');
        expect(it).not.toContain('effects.');
    });

    it('non c\'e\' su un effetto ricevuto senza il flag (Chiamata alle Armi)', () => {
        const call = m.receive(m.base(), 'spell:call-to-arms', 'spell', 2);
        const html = render(<m.ActiveConditions character={call} {...props} onRenewAllyTempHp={() => undefined} />);
        expect(html).not.toContain('effect-ally-renew-btn');
        expect(html).not.toContain('Renew temporary HP');
    });

    const renewButton = (html: string) => html.match(/<button[^>]*effect-ally-renew-btn[^>]*>/)![0];

    it('senza callback il pulsante e\' disabilitato', () => {
        const wood = spent(m.receive(m.base(), 'aura:kineticist:wood-aura-junction', 'aura', 2));
        expect(renewButton(render(<m.ActiveConditions character={wood} {...props} />))).toContain('disabled');
    });

    it('e\' attivo con PF temporanei sotto il valore e disattivato (con la spiegazione nel title) quando sono gia\' pari o piu\' alti', () => {
        const received = m.receive(m.base(), 'aura:kineticist:wood-aura-junction', 'aura', 2);
        const at = (temporary: number) => ({ ...received, hitPoints: { ...received.hitPoints, temporary } });
        const low = renewButton(render(<m.ActiveConditions character={at(1)} {...props} onRenewAllyTempHp={() => undefined} />));
        expect(low).not.toContain('disabled');
        expect(low).toContain('Raises your temporary HP');
        const equal = renewButton(render(<m.ActiveConditions character={at(2)} {...props} onRenewAllyTempHp={() => undefined} />));
        expect(equal).toContain('disabled');
        expect(equal).toContain('already at least');
        context.language = 'it';
        const high = renewButton(render(<m.ActiveConditions character={at(5)} {...props} onRenewAllyTempHp={() => undefined} />));
        expect(high).toContain('disabled');
        expect(high).toContain('già almeno pari');
    });

    it('aria-label con il nome dell\'effetto e quello del concedente; la callback riceve solo l\'id (il personaggio completo lo tiene il genitore)', () => {
        const wood = spent(m.receive(m.base(), 'aura:kineticist:wood-aura-junction', 'aura', 2));
        const html = render(<m.ActiveConditions character={{ ...wood, buffs: [] }} {...props} onRenewAllyTempHp={() => undefined} />);
        expect(renewButton(html)).toContain('aria-label="Renew temporary HP: Aura Junction (Wood) (from Kin)"');
    });
});
