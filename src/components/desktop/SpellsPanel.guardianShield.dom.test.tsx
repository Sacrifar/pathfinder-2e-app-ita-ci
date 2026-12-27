// @vitest-environment happy-dom
/**
 * Scudo Guardiano: l'attivazione evoca un guardiano «with the effects of the Spiritual Guardian spell, but it carries a shield instead of weapons and can't attack».
 * La riga c'è (5° rango, una volta al giorno), ma non mostra danni, «Lancia» spende l'uso e non apre la finestra dei dadi, e i numeri di chi lancia non servono.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getShields, getSpellById } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getItemGrantedSpellEntries } from '../../utils/itemGrantedSpellList';
import { getItemSpellList } from '../../utils/spellListData';
import { showsItemCasterStats } from '../../utils/spellPanelStats';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };

const fighter = (): Character => {
    const shield = getShields().find(s => s.name === 'Guardian Shield')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-scudo-guardiano', level: 12, classId: getClassIdByName('Fighter')!,
        equipment: [{ id: shield.id, name: shield.name, instanceId: 'scudo', bulk: 1, quantity: 1 }], equippedShield: shield.id,
    } as Character);
};

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}

beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

describe('Scudo Guardiano', () => {
    it('una riga di Spiritual Guardian al 5° rango, una volta al giorno, senza danni e senza numeri di chi lancia', () => {
        const c = fighter();
        const rows = getItemSpellList(c, getSpellById, []);
        expect(rows.map(r => [r.spell.name, r.rank, r.frequency, r.spell.damage])).toEqual([['Spiritual Guardian', 5, 'daily', undefined]]);
        expect(showsItemCasterStats(c, rows, false)).toBe(false);
    });

    it('«Lancia» spende l\'uso e non apre la finestra dei dadi', async () => {
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Harness initial={fighter()} /></DiceRollerProvider></LanguageProvider>); });
        const innate = Array.from(container.querySelectorAll<HTMLElement>('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''));
        if (innate) await act(async () => { innate.click(); });
        const button = container.querySelector<HTMLButtonElement>('.item-granted-spells [data-testid="item-spell-cast"]')!;
        expect(button, 'il pulsante Lancia della riga').toBeTruthy();
        expect(container.querySelector('.item-granted-spells .spell-row-damage')?.textContent).not.toMatch(/\dd\d/);
        await act(async () => { button.click(); });
        expect(getItemGrantedSpellEntries(latest)[0].castsLeft).toBe(0);
        expect(api.pendingSpellData ?? null).toBeNull();
    });
});
