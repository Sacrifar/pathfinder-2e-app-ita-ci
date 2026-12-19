// @vitest-environment happy-dom
/**
 * Retaggi con ChoiceSet su un talento: solo Elfo Antico (nessun filtro item:level) ignora il prerequisito di livello.
 * Umano Versatile (talento generale di livello 1) e Kashrishi Nascente (talento di stirpe di livello 1) lo mantengono.
 * Il dettaglio del talento mostra il motivo di livello e «Seleziona» resta disattivato. Pragma valido solo per questo file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes, ancestries } from '../../data';
import { getHeritages, getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getHeritageFeatChoices } from '../../utils/heritageFeatChoices';
import { checkPrerequisites } from '../../utils/prereqValidator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { HeritageFeatModal } from './HeritageFeatModal';
import { FeatBrowser } from './FeatBrowser';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const heritage = (name: string) => getHeritages().find(h => h.name === name)!;
const fighter = (heritageName: string, ancestryName: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1,
    ancestryId: ancestries.find(a => a.name === ancestryName)!.id,
    heritageId: heritage(heritageName).id,
    abilityBoosts: { ancestry: ['dex', 'int'], background: ['wis', 'con'], class: 'str', free: ['cha', 'wis', 'int', 'con'], levelUp: {} },
}) as Character;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };
const selectButton = () => Array.from(container.querySelectorAll('button')).find(b => b.classList.contains('modal-btn-primary')) as HTMLButtonElement;
const row = (re: RegExp) => Array.from(container.querySelectorAll('.browser-item')).find(el => re.test(el.textContent ?? ''));

async function openHeritage(character: Character): Promise<void> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <HeritageFeatModal isOpen heritageId={character.heritageId!} character={character} onClose={() => undefined} onApply={() => undefined} />
            </LanguageProvider>,
        );
    });
}

describe('HeritageFeatModal: il prerequisito di livello vale solo dove il retaggio non lo esclude', () => {
    it('i ChoiceSet dei tre retaggi: solo Elfo Antico non ha il filtro di livello', () => {
        expect(getHeritageFeatChoices(heritage('Ancient Elf').id)[0].filter.level).toBeUndefined();
        expect(getHeritageFeatChoices(heritage('Versatile Human').id)[0].filter.level).toBe(1);
        expect(getHeritageFeatChoices(heritage('Nascent').id)[0].filter.level).toBe(1);
    });

    it('Umano Versatile a livello 1: si offrono solo talenti generali di livello 1 (nessuno di livello 3) e «Seleziona» si attiva su uno di livello 1', async () => {
        await openHeritage(fighter('Versatile Human', 'Human'));
        const level3General = getFeats().find(f => f.category === 'general' && f.level === 3 && f.traits.includes('general'))!;
        expect(level3General).toBeTruthy();
        expect(row(new RegExp(`^\\s*${level3General.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))).toBeUndefined();
        const level1 = getFeats().find(f => f.category === 'general' && f.level === 1 && f.traits.includes('general') && f.prerequisites.length === 0)!;
        const el = row(new RegExp(level1.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
        expect(el).toBeTruthy();
        await click(el!);
        expect(selectButton().disabled).toBe(false);
    });
});

describe('FeatBrowser: motivo di livello nel dettaglio', () => {
    it('un talento di livello superiore al personaggio mostra «Richiede Livello N» e «Seleziona» resta disattivato', async () => {
        const character = fighter('Versatile Human', 'Human');
        const feat = getFeats().find(f => f.category === 'general' && f.level === 3 && f.prerequisites.length === 0)!;
        // il validatore espone il livello richiesto a parte, senza metterlo tra i prerequisiti mancanti
        const result = checkPrerequisites(feat, character);
        expect(result.met).toBe(false);
        expect(result.levelRequired).toBe(3);
        expect(result.unmet).toBeUndefined();

        await act(async () => {
            root.render(
                <LanguageProvider>
                    <FeatBrowser
                        onClose={() => undefined}
                        onSelect={() => undefined}
                        characterLevel={20}
                        character={character}
                        allowedFeatIds={[feat.id]}
                        preSelectedFeatId={feat.id}
                        title="t"
                    />
                </LanguageProvider>,
            );
        });
        const detail = container.querySelector('.detail-prereqs-unmet');
        expect(detail).toBeTruthy();
        expect(detail!.textContent).toMatch(/Livello 3|Level 3/);
        expect(selectButton().disabled).toBe(true);
    });
});
