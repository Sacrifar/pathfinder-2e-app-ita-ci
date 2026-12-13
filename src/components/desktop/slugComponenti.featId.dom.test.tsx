// @vitest-environment happy-dom
/**
 * Casi veri del primo giro di featSlugOnly sulle cartelle UI (sf2-audit-componenti): DruidModal e InventorModal confrontavano `f.featId === '<slug>'`,
 * cioe' riconoscevano il talento salvato solo per slug e non per _id Foundry. Ora usano i rilevatori di `utils` (hasFireLung, hasBoostModulation,
 * hasFullAutomation) e featIdMatches (Manifold Modifications): slug e _id LETTI DAI DATI, entrambi riconosciuti; i talenti sopra il livello e quelli in uno
 * slot di archetipo con Archetipo Gratuito spento non contano (come prima: i componenti usavano gia' getEffectiveFeats).
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getFeatById } from '../../data/pf2e-loader';
import { DruidModal } from './DruidModal';
import { InventorModal } from './InventorModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const rawIdOf = (slug: string): string => {
    const raw = getFeatById(slug)?.rawId;
    if (!raw) throw new Error(`talento «${slug}» assente dai dati`);
    return raw;
};
const entry = (featId: string, level: number, slotType: 'class' | 'archetype' = 'class') => ({ featId, level, source: 'class', slotType }) as Character['feats'][number];
const withRules = (c: Character, freeArchetype: boolean): Character => ({ ...c, variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype } });

const druid = (feats: Character['feats'], level = 5, freeArchetype = false): Character =>
    withRules({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level, feats } as Character, freeArchetype);
const inventor = (feats: Character['feats'], level = 20, freeArchetype = false): Character =>
    withRules({ ...createEmptyCharacter(), classId: getClassIdByName('Inventor')!, level, classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id, feats } as Character, freeArchetype);

let container: HTMLDivElement;
let root: Root;

/** Testo e markup di tutte le schede del modale (si cliccano uno dopo l'altro), con il selettore dei tab. */
async function renderAllTabs(node: React.ReactElement, tabSelector: string): Promise<string> {
    await act(async () => { root.render(<LanguageProvider>{node}</LanguageProvider>); });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>(tabSelector));
    expect(tabs.length).toBeGreaterThanOrEqual(4);
    let html = '';
    for (const tab of tabs) {
        await act(async () => { tab.click(); });
        html += ` ${document.body.innerHTML}`;
    }
    act(() => root.render(<></>));
    return html;
}
const renderDruid = (c: Character) => renderAllTabs(<DruidModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />, '.druid-tab');
const renderInventor = (c: Character) => renderAllTabs(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />, '.inventor-tab');

describe('componenti: talenti riconosciuti per slug E per _id (dai dati)', () => {
    beforeEach(() => {
        vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    describe('DruidModal: Fire Lung (promemoria data-testid druid-fire-lung)', () => {
        it.each(['fire-lung', rawIdOf('fire-lung')])('con il talento salvato come %s il promemoria compare', async featId => {
            expect(await renderDruid(druid([entry(featId, 1)]))).toContain('data-testid="druid-fire-lung"');
        });
        it('senza il talento, sopra il livello o con Archetipo Gratuito spento in uno slot di archetipo: niente', async () => {
            expect(await renderDruid(druid([]))).not.toContain('druid-fire-lung');
            expect(await renderDruid(druid([entry('fire-lung', 20)], 5))).not.toContain('druid-fire-lung');
            expect(await renderDruid(druid([entry('fire-lung', 1, 'archetype')], 5, false))).not.toContain('druid-fire-lung');
            expect(await renderDruid(druid([entry('fire-lung', 1, 'archetype')], 5, true))).toContain('druid-fire-lung');
        });
    });

    describe('InventorModal: Manifold Modifications, Full Automation, Boost Modulation', () => {
        it.each(['manifold-modifications', rawIdOf('manifold-modifications')])('Manifold Modifications (%s): compare la modifica iniziale aggiuntiva', async featId => {
            expect(await renderInventor(inventor([entry(featId, 8)]))).toContain('Extra initial modification (Manifold Modifications)');
        });
        it.each(['full-automation', rawIdOf('full-automation')])('Full Automation (%s): compare la nota «permanently Quickened»', async featId => {
            expect(await renderInventor(inventor([entry(featId, 20)]))).toContain('you are permanently Quickened');
        });
        it.each(['boost-modulation', rawIdOf('boost-modulation')])('Boost Modulation (%s): compaiono i due selettori', async featId => {
            expect(await renderInventor(inventor([entry(featId, 12)]))).toContain('Boost Modulation 1');
        });
        it('senza i talenti, sopra il livello o con Archetipo Gratuito spento in uno slot di archetipo: niente', async () => {
            // «sopra il livello»: scheda di livello 12 (da qui il modale mostra Boost Modulation) con i talenti salvati a livello 20, cioe' non ancora effettivi
            for (const c of [inventor([]), inventor([entry('manifold-modifications', 20), entry('full-automation', 20), entry('boost-modulation', 20)], 12)]) {
                const html = await renderInventor(c);
                expect(html).not.toContain('Extra initial modification (Manifold Modifications)');
                expect(html).not.toContain('you are permanently Quickened');
                expect(html).not.toContain('Boost Modulation 1');
            }
            const off = await renderInventor(inventor([entry('manifold-modifications', 8, 'archetype'), entry('full-automation', 20, 'archetype'), entry('boost-modulation', 12, 'archetype')], 20, false));
            expect(off).not.toContain('Extra initial modification (Manifold Modifications)');
            expect(off).not.toContain('you are permanently Quickened');
            expect(off).not.toContain('Boost Modulation 1');
        });
        it('controprova: gli stessi talenti in uno slot di archetipo con Archetipo Gratuito ACCESO contano (compaiono tutti e tre gli effetti)', async () => {
            const on = await renderInventor(inventor([entry('manifold-modifications', 8, 'archetype'), entry('full-automation', 20, 'archetype'), entry('boost-modulation', 12, 'archetype')], 20, true));
            expect(on).toContain('Extra initial modification (Manifold Modifications)');
            expect(on).toContain('you are permanently Quickened');
            expect(on).toContain('Boost Modulation 1');
        });
        it('e a livello 12 il talento di livello 12 compare, a livello 11 il modale non mostra Boost Modulation nemmeno con il talento', async () => {
            expect(await renderInventor(inventor([entry('boost-modulation', 12)], 12))).toContain('Boost Modulation 1');
            expect(await renderInventor(inventor([entry('boost-modulation', 12)], 11))).not.toContain('Boost Modulation 1');
        });
    });
});
