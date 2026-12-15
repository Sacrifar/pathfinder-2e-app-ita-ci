// @vitest-environment happy-dom
/**
 * Barra «Plasmaggio» generica e le evocazioni. Il Lancia accanto a «Summon…» spende lo slot (o l'uso innato) e consuma il plasmaggio armato; la CONFERMA
 * del modale di evocazione aggiunge soltanto la creatura (`addSummon`: un solo aggiornamento, nessuno slot speso) e non è un Lancia: non deve consumare
 * il plasmaggio (non armato lo lascia armato) né togliere il chip che il Lancia ha appena lasciato. Il modale è sostituito da una controfigura che
 * espone le sue props e conferma con «personaggio corrente + creatura», come fa il vero (`confirmSummonIfOpen` → `addSummon`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getAllInnateSpellsForCharacter } from '../../data/innateSpellSources';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { armBarSpellshape } from '../../utils/spellshapeBar';

let captured: { onCharacterUpdate: (c: Character) => void } | null = null;
vi.mock('./SummonPickerModal', () => ({
    SummonPickerModal: (props: { onCharacterUpdate: (c: Character) => void }) => { captured = props; return <div data-testid="summon-modal-stub" />; },
}));

import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };
const SHAPE = 'widen-spell';

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };

beforeEach(() => {
    captured = null;
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

/** Come `confirmSummonIfOpen`: «personaggio corrente + creatura evocata», nessuno slot toccato */
const confirmSummon = async () => {
    const pet = { id: 'summon-test', name: 'Evocato', isSummon: true } as unknown as NonNullable<Character['pets']>[number];
    await act(async () => { captured!.onCharacterUpdate({ ...latest, pets: [...(latest.pets ?? []), pet] } as Character); });
};

const sorcerer = (): Character => {
    const base = createEmptyCharacter();
    const summon = getSpells().find(s => s.name === 'Summon Animal')!;
    return recalculateCharacter({
        ...base, id: 'pg-evocazione-riga', level: 5, classId: getClassIdByName('Sorcerer')!, feats: [feat(SHAPE, 1)],
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', tradition: 'arcane',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } }, knownSpells: [summon.id],
        },
    } as Character);
};
const castButton = () => container.querySelector('.spell-row .spell-cast-btn:not(.spell-summon-btn)') as HTMLButtonElement;
const summonButton = () => container.querySelector('.spell-summon-btn') as HTMLButtonElement;

describe('evocazione dalla riga di un incantesimo (SpellRow)', () => {
    it('Lancia con il plasmaggio armato, poi conferma di «Summon…»: il chip del Lancia resta, la creatura c\'è, lo slot è stato speso una volta sola', async () => {
        await mount(armBarSpellshape(sorcerer(), SHAPE));
        expect(castButton() && summonButton(), 'il Lancia e «Summon…» sulla stessa riga').toBeTruthy();
        await click(castButton());
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe(SHAPE);
        expect(latest.spellcasting!.spellSlots[1].used).toBe(1);
        await click(summonButton());
        expect(captured, 'il modale riceve le props').toBeTruthy();
        await confirmSummon();
        expect(latest.pets).toHaveLength(1);
        expect(latest.castSpellshape, 'la conferma non toglie il chip del Lancia').toBe(SHAPE);
        expect(latest.spellcasting!.spellSlots[1].used, 'la conferma non spende slot').toBe(1);
    });
    it('la sola conferma di «Summon…» non è un Lancia: il plasmaggio armato resta armato e nessun chip nasce', async () => {
        await mount(armBarSpellshape(sorcerer(), SHAPE));
        await click(summonButton());
        await confirmSummon();
        expect(latest.pets).toHaveLength(1);
        expect(latest.armedSpellshape).toBe(SHAPE);
        expect(latest.castSpellshape).toBeUndefined();
        expect(latest.spellcasting!.spellSlots[1].used).toBe(0);
    });
});

describe('evocazione dalla riga di un innato', () => {
    const silfo = (): Character => {
        // Silfo di livello 13: la riga innata di Summon Elemental ha «Summon…» (stesso personaggio di SpellsPanel.innateSummon.test)
        const base = createEmptyCharacter();
        const probe = { ...base, level: 13, feats: [{ featId: '569SxRBvTCDiHlbW', level: 13, source: 'ancestry' }, feat(SHAPE, 1)] } as Character;
        return { ...probe, spellcasting: { ...base.spellcasting!, innateSpells: getAllInnateSpellsForCharacter(probe), spellSlots: { 1: { max: 1, used: 0 } } } } as Character;
    };
    it('Lancia innato con il plasmaggio armato, poi conferma di «Summon…»: il chip resta', async () => {
        await mount(armBarSpellshape(silfo(), SHAPE));
        await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => (b.textContent ?? '').includes('Innate'))!);
        const cast = container.querySelector('.spell-cast-btn.innate-spell:not(.spell-summon-btn)') as HTMLButtonElement;
        expect(cast, 'il Lancia della riga innata').toBeTruthy();
        const usesBefore = latest.spellcasting!.innateSpells![0].uses;
        await click(cast);
        expect(latest.castSpellshape).toBe(SHAPE);
        expect(latest.spellcasting!.innateSpells![0].uses).toBe(usesBefore - 1);
        await click(summonButton());
        await confirmSummon();
        expect(latest.pets).toHaveLength(1);
        expect(latest.castSpellshape).toBe(SHAPE);
        expect(latest.spellcasting!.innateSpells![0].uses).toBe(usesBefore - 1);
    });
});
