// @vitest-environment happy-dom
/**
 * Fix QA giro H (C), righe 8b e 8d: la frequenza che un talento cambia (Ancillary Motes: Crystalline Dust 2 volte al giorno; Unbelievable Luck: Accidental Shot una volta all'ora) si legge nel
 * DETTAGLIO del talento che si apre dalla scheda (scheda «Talenti», `detailFirst`): clic sulla riga → dettaglio con la riga «Frequenza: …». Dalla barra dei livelli lo stesso clic apre invece
 * il selettore dello slot (modifica): è per questo che il QA non trovava la riga.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { FeatsPanel } from './FeatsPanel';
import { KineticistImpulseBrowser } from './KineticistImpulseBrowser';
import { getClassFeatureByName } from '../../data/classFeatures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const entry = (slug: string, level: number, source: CharacterFeat['source'] = 'ancestry'): CharacterFeat => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source, slotType: source === 'ancestry' ? 'ancestry' : 'archetype' } as CharacterFeat;
};
const sheet = (level: number, feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats } as unknown as Character);

const openRow = async (c: Character, name: RegExp, onFeatClick = vi.fn()) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><FeatsPanel character={c} onFeatClick={onFeatClick} hideBrowse detailFirst /></DiceRollerProvider></LanguageProvider>); });
    const row = Array.from(container.querySelectorAll<HTMLElement>('.feat-item')).find(r => name.test(r.textContent ?? ''));
    expect(row, `riga ${name}`).toBeTruthy();
    await act(async () => { row!.click(); });
    return onFeatClick;
};

it('Sfoglia permette di aggiungere la Dedizione sospesa, ma non una copia attiva o nel posto gratuito spento', async () => {
    const feat = getFeats().find(f => f.id === 'druid-dedication')!;
    const add = vi.fn();
    const render = async (c: Character) => {
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><FeatsPanel character={c} onFeatClick={vi.fn()} onAddFeat={add} /></DiceRollerProvider></LanguageProvider>); });
    };
    const button = () => container.querySelector<HTMLButtonElement>('.add-feat-btn')!;
    for (const featId of [feat.id, feat.rawId!]) {
        const c = sheet(10, [{ featId, source: 'bonus', level: 1, slotType: 'archetype', grantedBy: 'second-class:eldritch-trickster' }]);
        await render(c);
        await act(async () => container.querySelector<HTMLButtonElement>('.header-btn')!.click());
        const input = container.querySelector<HTMLInputElement>('.search-input')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, feat.name);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await act(async () => container.querySelector<HTMLElement>('.feat-list-item')!.click());
        expect(container.querySelector('.feat-item-name')?.textContent).toBe(feat.name);
        await render({ ...c, variantRules: { ...c.variantRules, dualClass: true } });
        expect(button().disabled).toBe(true);
        await render({ ...c, feats: [...c.feats, { featId, level: 2, source: 'class', slotType: 'archetype' }] });
        expect(button().disabled).toBe(true);
        await render(c);
        expect.soft(button().disabled, featId).toBe(false);
        await act(async () => button().click());
        if (button()) await act(async () => container.querySelector<HTMLButtonElement>('.modal-close')!.click());
    }
    expect(add).toHaveBeenCalledTimes(2);
    expect(add).toHaveBeenCalledWith(feat, 'class');
});

it('il selettore degli impulsi ignora una concessione sospesa', async () => {
    const feat = getFeats().find(f => f.id === 'aerial-boomerang')!;
    for (const featId of [feat.id, feat.rawId!]) {
        const c = { ...sheet(1, [{ featId, level: 1, source: 'class', grantedBy: 'second-class:specialization:test' }]),
            classId: getClassIdByName('Kineticist')!, classSpecializationId: getClassFeatureByName('Air Gate')!.id };
        await act(async () => { root.render(<LanguageProvider><KineticistImpulseBrowser character={c} onClose={vi.fn()} onConfirm={vi.fn()} /></LanguageProvider>); });
        expect.soft([...container.querySelectorAll('.item-name')].map(e => e.textContent)).toContain(feat.name);
    }
});

describe('Frequenza nel dettaglio del talento aperto dalla scheda', () => {
    it('Ancillary Motes: il dettaglio di Extraplanar Haze (Crystalline Dust) dice 2 volte al giorno; il clic non apre il selettore dello slot', async () => {
        const onFeatClick = await openRow(sheet(9, [entry('extraplanar-haze', 5), entry('ancillary-motes', 9)]), /Extraplanar Haze/i);
        expect(onFeatClick).not.toHaveBeenCalled();
        const text = document.querySelector('.modal-overlay')?.textContent ?? '';
        expect(text).toMatch(/Frequency: 2 times per day/);
        // fix QA giro H (D), nota 2: una sola frequenza, quella effettiva con la sua fonte; la base del talento («Frequency once per day») non si ripete
        expect(text.match(/Frequency/g)).toHaveLength(1);
        expect(text).not.toMatch(/Frequency\s*once per day/i);
    });
    it('senza un talento che cambia la frequenza, la riga base del talento resta (Extraplanar Haze da solo: una volta al giorno)', async () => {
        await openRow(sheet(5, [entry('extraplanar-haze', 5)]), /Extraplanar Haze/i);
        expect(document.querySelector('.modal-overlay')?.textContent).toMatch(/Frequency\s*once per day/i);
    });
    it('Unbelievable Luck: il dettaglio dice che Accidental Shot si usa una volta all\'ora', async () => {
        const onFeatClick = await openRow(sheet(8, [entry('unbelievable-luck', 8, 'class')]), /Unbelievable Luck/i);
        expect(onFeatClick).not.toHaveBeenCalled();
        const text = document.querySelector('.modal-overlay')?.textContent ?? '';
        expect(text).toContain('Accidental Shot');
        expect(text).toContain('once per hour');
    });
});
