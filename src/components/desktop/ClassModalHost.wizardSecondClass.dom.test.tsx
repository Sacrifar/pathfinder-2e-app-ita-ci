// @vitest-environment happy-dom
/**
 * Classe Doppia, A1 della revisione #633, con la finestra VERA del Mago: Chierico claustrale (Domain Initiate con un dominio scelto)
 * con il Mago come seconda classe. Spell Mastery scelto dalla finestra del Mago (handleMasteryPick ricalcola quello che cambia):
 * il ricalcolo della vista non deve togliere il Domain Initiate della prima classe, e il dominio scelto resta.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

let container: HTMLDivElement;
let root: Root;
type Mod = {
    ClassModalHost: typeof import('./ClassModalHost').ClassModalHost;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    recalculateCharacter: typeof import('../../utils/characterRecalculator').recalculateCharacter;
    clericMago: () => { character: Character; domain: string; spellId: string; spellRank: number };
    CLOISTERED_DOMAIN_GRANT: string;
    getSpellMasteryChoices: typeof import('../../utils/wizardSpellbook').getSpellMasteryChoices;
};
let m: Mod;

beforeAll(async () => {
    const host = await import('./ClassModalHost');
    const lang = await import('../../hooks/useLanguage');
    const types = await import('../../types');
    const meta = await import('../../data/classMetadata');
    const loader = await import('../../data/pf2e-loader');
    const { recalculateCharacter } = await import('../../utils/characterRecalculator');
    const { initializeSpellcastingForClass } = await import('../../utils/spellcastingInitializer');
    const domains = await import('../../utils/clericDomainSystem');
    const book = await import('../../utils/wizardSpellbook');
    const clericMago = () => {
        const empty = types.createEmptyCharacter();
        const base = recalculateCharacter(initializeSpellcastingForClass({
            ...empty, id: 'pg', level: 20, classId: meta.getClassIdByName('Cleric')!, secondaryClassId: meta.getClassIdByName('Wizard')!,
            classSpecializationId: 'doctrine_cloistered', variantRules: { ...empty.variantRules, dualClass: true },
        }));
        const domain = Object.keys(domains.DOMAINS)[0];
        const spell = loader.getSpells().find(s => s.name === 'Fireball')!;
        const withFeats: Character = {
            ...base,
            feats: [
                ...base.feats.map(f => f.grantedBy === domains.CLOISTERED_DOMAIN_GRANT ? { ...f, choices: [domain] } : f),
                { featId: book.SPELL_MASTERY_SLUG, level: 20, source: 'class', slotType: 'class' },
            ],
        };
        // l'incantesimo nel libro del Mago (il libro sta sul personaggio, la vista lo legge da li')
        return { character: recalculateCharacter(book.addSpellToSpellbook(withFeats, spell.id, spell.rank)), domain, spellId: spell.id, spellRank: spell.rank };
    };
    m = {
        ClassModalHost: host.ClassModalHost, LanguageProvider: lang.LanguageProvider, recalculateCharacter, clericMago,
        CLOISTERED_DOMAIN_GRANT: domains.CLOISTERED_DOMAIN_GRANT, getSpellMasteryChoices: book.getSpellMasteryChoices,
    };
}, 300_000);

beforeEach(() => {
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'it'); } catch { /* nessun localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
});

describe('Classe Doppia: finestra vera del Mago come seconda classe', () => {
    it('Chierico claustrale + Mago: Spell Mastery dalla finestra del Mago tiene il Domain Initiate con il suo dominio', async () => {
        const { character, domain, spellId, spellRank } = m.clericMago();
        const initiate = character.feats.find(f => f.grantedBy === m.CLOISTERED_DOMAIN_GRANT);
        expect(initiate?.choices).toEqual([domain]);
        const updates: Character[] = [];
        await act(async () => {
            root.render(<m.LanguageProvider><m.ClassModalHost character={character} isOpen onClose={() => undefined} onCharacterUpdate={u => updates.push(u)} /></m.LanguageProvider>);
        });
        const wizardButton = [...container.querySelectorAll('button')].find(b => b.textContent === 'Mago')!;
        expect(wizardButton, 'bottone Mago').toBeTruthy();
        await act(async () => { wizardButton.click(); });
        // la finestra vera arriva in lazy (lazyComponents): si aspetta che compaia
        const findTab = () => [...container.querySelectorAll('button.wizard-tab')].find(b => b.textContent?.includes('Libro degli incantesimi')) as HTMLElement | undefined;
        for (let i = 0; i < 100 && !findTab(); i++) await act(async () => { await new Promise(r => setTimeout(r, 50)); });
        const spellbookTab = findTab()!;
        expect(spellbookTab, `linguetta Libro degli incantesimi; bottoni: ${[...container.querySelectorAll('button')].map(b => b.textContent).join(' | ')}`).toBeTruthy();
        await act(async () => { spellbookTab.click(); });
        const select = [...container.querySelectorAll('select.mastery-select')]
            .find(s => [...(s as HTMLSelectElement).options].some(o => o.value === spellId)) as HTMLSelectElement;
        expect(select, `casella di Spell Mastery del grado ${spellRank}`).toBeTruthy();
        await act(async () => {
            select.value = spellId;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(updates.length).toBeGreaterThan(0);
        // l'host: riscrittura (ClassModalHost) e ricalcolo vero, come fa la pagina
        const after = m.recalculateCharacter(updates.at(-1)!);
        expect(m.getSpellMasteryChoices(after)).toEqual([spellId]);
        expect(after.classId).toBe(character.classId);
        expect(after.secondaryClassId).toBe(character.secondaryClassId);
        expect(after.feats.filter(f => f.grantedBy === m.CLOISTERED_DOMAIN_GRANT)).toEqual([initiate]);
    });
});
