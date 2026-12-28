// @vitest-environment happy-dom
/**
 * Usi «alla settimana»: il riposo lungo non li ridà; tornano solo con la spunta «è passata una settimana» (l'app non ha un
 * calendario). Provato sul pulsante vero del riposo, per gli innati dei talenti e per gli incantesimi degli oggetti.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getGear, getSpellById } from '../../data/pf2e-loader';
import { SPELL_GRANTING_ITEMS } from '../../data/spellGrantingItems';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const weekBox = () => container.querySelector<HTMLInputElement>('.rest-week-passed input');
const longRest = async (c: Character, weekPassed = false) => {
    await act(async () => { root.render(<LanguageProvider><RestModal key={`${weekPassed}`} character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    if (weekPassed) await act(async () => { weekBox()!.click(); });
    const btn = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent?.includes('Esegui Riposo Lungo'))!;
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls.at(-1)![0];
};

/** Azaersi's Roads (due volte alla settimana) e Stone Form (una al giorno), tutto speso */
const innate = (): Character => {
    const sheet = recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-riposo-settimana', level: 17, classId: getClassIdByName('Fighter')!,
        feats: ['azaersi\'s-roads', 'stone-form'].map(featId => ({ featId, level: 17, source: 'ancestry', slotType: 'ancestry', choices: [] }) as CharacterFeat),
    } as Character);
    return { ...sheet, spellcasting: { ...sheet.spellcasting!, innateSpells: sheet.spellcasting!.innateSpells!.map(s => ({ ...s, uses: 0 })) } };
};
const innateUses = (c: Character) => c.spellcasting!.innateSpells!.map(s => [s.source, s.uses]);

describe('riposo lungo e usi settimanali', () => {
    it('innati: il giornaliero torna, il settimanale resta speso; la spunta dice quanti sono', async () => {
        const rested = await longRest(innate());
        expect(weekBox()!.closest('label')!.textContent).toContain('2 speso/i');
        expect(innateUses(rested)).toEqual([['Azaersi\'s Roads', 0], ['Stone Form', 1]]);
    });

    it('innati: con «è passata una settimana» tornano anche i settimanali', async () => {
        expect(innateUses(await longRest(innate(), true))).toEqual([['Azaersi\'s Roads', 2], ['Stone Form', 1]]);
    });

    it('oggetti: un incantesimo settimanale resta speso finché non è passata una settimana', async () => {
        // nessun oggetto ufficiale è settimanale oggi: l'Amuleto del Passaggio (due al giorno) lo diventa per la prova
        const found = getGear().find(i => i.name === 'Passage Charm')!;
        const def = SPELL_GRANTING_ITEMS[found.id];
        const saved = JSON.stringify(def);
        def.frequency = 'week';
        def.choices.forEach(c => Object.values(c.spellUses ?? {}).forEach(u => { if (u.frequency === 'daily') u.frequency = 'week'; }));
        try {
            const worn = recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [{ id: found.id, instanceId: 'i-item', name: found.name, bulk: 0, quantity: 1, invested: true } as EquippedItem] } as Character));
            const entry = (c: Character) => getItemGrantedSpellEntries(c).find(e => getSpellById(e.spellId)?.name === 'Darkness')!;
            const spent = spendItemGrantedSpell(worn, entry(worn).castItemKey!, entry(worn).spellId);
            expect([entry(spent).frequency, entry(spent).castsLeft, entry(spent).maxCasts]).toEqual(['week', 1, 2]);
            expect(entry(await longRest(spent)).castsLeft).toBe(1);
            expect(entry(await longRest(spent, true)).castsLeft).toBe(2);
        } finally {
            Object.assign(def, JSON.parse(saved));
        }
    });
});
