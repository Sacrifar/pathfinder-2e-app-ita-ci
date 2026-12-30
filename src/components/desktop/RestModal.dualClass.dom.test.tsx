// @vitest-environment happy-dom
/**
 * Classe Doppia, dal pulsante «Rifocalizzare» del Riposo: i recuperi di Mago, Druido e Psichico valgono anche quando la classe è la seconda
 * e, con più fonti, vale il più grande (non si sommano). Con la variante spenta resta il recupero di 1 punto.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { GRIM_FASCINATIONS } from '../../data/necromancerData';
import { getFeats } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getWizardArcaneSchools } from '../../utils/wizardArcaneSchool';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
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

const specializationOf = (className: string): string | undefined => {
    if (className === 'Druid') return 'order_storm';
    if (className === 'Wizard') return Object.values(getWizardArcaneSchools()).find(s => s.schoolSpells.initial)!.id;
    return undefined;
};
const feat = (slug: string, level: number, slotType: 'class' | 'secondClass'): CharacterFeat => {
    const found = getFeats().find(f => f.id === slug)!;
    return { featId: found.rawId || found.id, level, source: 'class', slotType };
};

/** A recalculated Dual Class sheet with the focus pool emptied (three points of room). */
function emptied(first: string, second: string, level: number, feats: CharacterFeat[] = [], on = true): Character {
    const c = createEmptyCharacter();
    const built = recalculateCharacter({
        ...c, id: `${first}-${second}`, level,
        classId: getClassIdByName(first)!, classSpecializationId: specializationOf(first),
        secondaryClassId: getClassIdByName(second)!, secondaryClassSpecializationId: specializationOf(second),
        variantRules: { ...c.variantRules, dualClass: on },
        feats,
    });
    return { ...built, spellcasting: { ...built.spellcasting!, focusPool: { ...built.spellcasting!.focusPool!, current: 0 } } };
}

async function render(c: Character): Promise<void> {
    await act(async () => { root.render(<LanguageProvider><RestModal key={c.id} character={c} onClose={() => {}} onCharacterUpdate={onUpdate} /></LanguageProvider>); });
}

/** Clicks «Refocus» and returns the focus points the sheet is left with. */
async function clickRefocus(): Promise<number> {
    onUpdate.mockClear();
    const button = Array.from(container.querySelectorAll('button.rest-action-btn')).find(b => (b.textContent ?? '').trim() === 'Refocus') as HTMLButtonElement;
    expect(button, 'il pulsante Rifocalizzare c\'è').toBeTruthy();
    await act(async () => { button.click(); });
    return onUpdate.mock.calls[0][0].spellcasting!.focusPool!.current;
}

async function refocused(c: Character): Promise<number> {
    await render(c);
    return clickRefocus();
}

// Wizard + Druid / Psychic: the pool of the two classes is at the cap, so every recovery is visible
describe('Rifocalizzare con la Classe Doppia', () => {
    it('Primal Focus del Druido seconda classe riempie la riserva', async () => {
        const c = emptied('Wizard', 'Druid', 12, [feat('primal-focus', 12, 'secondClass')]);
        expect(await refocused(c)).toBe(c.spellcasting!.focusPool!.max);
        expect(c.spellcasting!.focusPool!.max).toBe(2);
    });

    it('Bonded Focus del Mago seconda classe riempie la riserva', async () => {
        const c = emptied('Psychic', 'Wizard', 14, [feat('bonded-focus', 14, 'secondClass')]);
        expect(c.spellcasting!.focusPool!.max).toBe(3);
        expect(await refocused(c)).toBe(3);
    });

    it('lo Psichico seconda classe ha la spunta «solo amp»: tolta, il recupero è 1', async () => {
        const c = emptied('Wizard', 'Psychic', 5);
        await render(c);
        const box = container.querySelector('.rest-psychic-refocus input') as HTMLInputElement;
        expect(box, 'la spunta dello Psichico').toBeTruthy();
        await act(async () => { box.click(); });
        expect(await clickRefocus()).toBe(1);
        await render({ ...emptied('Wizard', 'Psychic', 5, [], false), id: 'off' });
        expect(container.querySelector('.rest-psychic-refocus')).toBeNull();
    });

    it('lo Psichico seconda classe recupera 2 punti (non 1 + 2); con la variante spenta 1', async () => {
        const c = emptied('Wizard', 'Psychic', 5);
        expect(c.spellcasting!.focusPool!.max).toBe(3);
        expect(await refocused(c)).toBe(2);
        const off = emptied('Wizard', 'Psychic', 5, [], false);
        expect(await refocused({ ...off, id: 'off' })).toBe(1);
    });
});

// The line under «Refocus» says what the button will really give back (same rule as the click)
describe('Rifocalizzare: il testo dice quanto si recupera', () => {
    const refocusText = (title = 'Refocus') => Array.from(container.querySelectorAll('.rest-section'))
        .find(section => section.querySelector('h3')?.textContent === title)!.querySelector('p')!.textContent;
    const regain = (amount: string) => `Regain ${amount} by meditating or performing a ritual. Takes 10 minutes.`;

    it('con un talento che riempie la riserva: tutti; senza: 1', async () => {
        await render(emptied('Wizard', 'Druid', 12, [feat('primal-focus', 12, 'secondClass')]));
        expect(refocusText()).toBe(regain('all your Focus Points'));
        await render({ ...emptied('Wizard', 'Druid', 12), id: 'plain' });
        expect(refocusText()).toBe(regain('1 Focus Point'));
    });

    it('segue le spunte: Psichico 2 (1 senza), Conflux Wellspring tutti (2 senza)', async () => {
        await render(emptied('Wizard', 'Psychic', 5));
        expect(refocusText()).toBe(regain('2 Focus Points'));
        await act(async () => { (container.querySelector('.rest-psychic-refocus input') as HTMLInputElement).click(); });
        expect(refocusText()).toBe(regain('1 Focus Point'));
        await render(emptied('Psychic', 'Magus', 18, [feat('conflux-wellspring', 18, 'secondClass')]));
        // another sheet id, so the ticks start fresh
        expect(refocusText()).toBe(regain('all your Focus Points'));
        await act(async () => { (container.querySelector('.rest-spent-refocus input') as HTMLInputElement).click(); });
        expect(refocusText()).toBe(regain('2 Focus Points'));
    });

    it('in italiano', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await render(emptied('Wizard', 'Druid', 12, [feat('primal-focus', 12, 'secondClass')]));
        expect(refocusText('Rifocalizzare')).toBe('Recupera tutti i Punti Focalizzazione meditando o eseguendo un rituale. Richiede 10 minuti.');
    });
});

// Player Core 2, Oracular Curse: «You remain cursebound until you Refocus, which reduces your cursebound condition by 1»
describe('Rifocalizzare abbassa la maledizione dell\'Oracolo', () => {
    function cursed(first: string, second: string, on = true, full = false): Character {
        const c = createEmptyCharacter();
        const built = recalculateCharacter({
            ...c, id: `cursed-${first}-${second}-${on}-${full}`, level: 5,
            classId: getClassIdByName(first)!, classSpecializationId: oracleMystery(first),
            secondaryClassId: getClassIdByName(second)!, secondaryClassSpecializationId: oracleMystery(second),
            variantRules: { ...c.variantRules, dualClass: on },
            oracleCurse: { curseboundValue: 2, maxCurseboundValue: 2 },
        });
        const pool = built.spellcasting!.focusPool!;
        expect(pool.max).toBeGreaterThan(0);
        return { ...built, spellcasting: { ...built.spellcasting!, focusPool: { ...pool, current: full ? pool.max : 0 } } };
    }
    const oracleMystery = (className: string) => className === 'Oracle' ? 'mystery_flames' : specializationOf(className);
    const curseAfter = async (c: Character): Promise<number> => {
        await refocused(c);
        return onUpdate.mock.calls[0][0].oracleCurse!.curseboundValue;
    };

    it.each([['Wizard', 'Oracle'], ['Oracle', 'Wizard']])('%s + %s: da 2 a 1', async (first, second) => {
        expect(await curseAfter(cursed(first, second))).toBe(1);
    });

    it('con la variante spenta l\'Oracolo seconda classe non c\'è: la maledizione resta', async () => {
        expect(await curseAfter(cursed('Wizard', 'Oracle', false))).toBe(2);
    });

    it('a riserva piena si può Rifocalizzare comunque, e la maledizione scende', async () => {
        expect(await curseAfter(cursed('Fighter', 'Oracle', true, true))).toBe(1);
    });
});

// Talenti «quando Rifocalizzi riempi tutta la riserva» che il Riposo non leggeva (nemmeno con una classe sola)
describe('Rifocalizzare coi talenti che riempiono la riserva', () => {
    // Wizard + Druid give the pool its room (2); the feat is read from the sheet, whichever class it belongs to
    it.each(['domain-focus', 'meditative-focus', 'warden\'s-focus', 'conflux-focus', 'grave-focus'])(
        '%s in uno slot della seconda classe riempie la riserva; con la variante spenta recupera 1', async (slug) => {
            const c = emptied('Wizard', 'Druid', 12, [feat(slug, 12, 'secondClass')]);
            expect(c.spellcasting!.focusPool!.max).toBe(2);
            expect(await refocused({ ...c, id: slug })).toBe(2);
            // below the feat's level it stays on the sheet and gives nothing
            const below = emptied('Wizard', 'Druid', 11, [feat(slug, 12, 'secondClass')]);
            expect(await refocused({ ...below, id: `below-${slug}` })).toBe(1);
            // variant off the second-class slot does not count: a Psychic (room in a pool of its own, box unticked) regains 1
            const off = emptied('Psychic', 'Druid', 12, [feat(slug, 12, 'secondClass')], false);
            expect(off.spellcasting!.focusPool!.max).toBeGreaterThan(1);
            await render({ ...off, id: `off-${slug}` });
            await act(async () => { (container.querySelector('.rest-psychic-refocus input') as HTMLInputElement).click(); });
            expect(await clickRefocus()).toBe(1);
        });

    it('anche con una classe sola: Grave Focus del Negromante', async () => {
        const c = createEmptyCharacter();
        const base = recalculateCharacter({
            ...c, id: 'solo-necromancer', level: 12, classId: getClassIdByName('Necromancer')!,
            classSpecializationId: GRIM_FASCINATIONS[0].id, feats: [feat('grave-focus', 12, 'class')],
        });
        const max = base.spellcasting!.focusPool!.max;
        expect(max).toBeGreaterThan(1);
        expect(await refocused({ ...base, spellcasting: { ...base.spellcasting!, focusPool: { current: 0, max } } })).toBe(max);
    });

    const spentBoxes = () => Array.from(container.querySelectorAll<HTMLInputElement>('.rest-spent-refocus input'));

    it('Conflux Wellspring: 3 punti se se ne sono spesi almeno 3, con la spunta', async () => {
        const c = emptied('Psychic', 'Magus', 18, [feat('conflux-wellspring', 18, 'secondClass')]);
        expect(c.spellcasting!.focusPool!.max).toBe(3);
        await render(c);
        expect(spentBoxes()).toHaveLength(1);
        expect(await clickRefocus()).toBe(3);
        await render({ ...c, id: 'unchecked' });
        await act(async () => { spentBoxes()[0].click(); });
        expect(await clickRefocus()).toBe(2); // only the Psychic recovery is left
    });

    it('Conflux Wellspring con Conflux Focus: la riserva si riempie sempre, nessuna spunta «ho speso almeno 3»', async () => {
        const c = emptied('Psychic', 'Magus', 18, [feat('conflux-focus', 12, 'secondClass'), feat('conflux-wellspring', 18, 'secondClass')]);
        expect(c.spellcasting!.focusPool!.max).toBe(3);
        await render(c);
        expect(spentBoxes()).toHaveLength(0);
        expect(await clickRefocus()).toBe(3);
    });

    it('Crimson Oath Devotion: 2 punti se se ne sono spesi almeno 2; senza la spunta 1', async () => {
        const c = emptied('Wizard', 'Druid', 14, [feat('knight-reclaimant-dedication', 6, 'class'), feat('crimson-oath-devotion', 14, 'class')]);
        await render(c);
        expect(await clickRefocus()).toBe(2);
        await render({ ...c, id: 'unchecked' });
        await act(async () => { spentBoxes()[0].click(); });
        expect(await clickRefocus()).toBe(1);
        // one point missing: less than 2 spent, nothing to ask
        await render({ ...c, id: 'one', spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 1 } } });
        expect(spentBoxes()).toHaveLength(0);
    });
});
