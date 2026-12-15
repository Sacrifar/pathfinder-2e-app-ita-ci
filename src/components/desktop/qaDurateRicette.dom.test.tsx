// @vitest-environment happy-dom
/**
 * Le ricette «da ricontrollare nel browser» di docs/report/fix-durate-3.md premute sui componenti veri, con le fixture QA:
 * il rango di Acquazzone nel selettore, la forma a tempo che il riposo lungo chiude, la postura accesa dalla carta dell'impulso.
 */
import React, { act, useState } from 'react';
import { readFileSync } from 'node:fs';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { migrateCharacter, type ActiveEffect, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { removeLibraryEffect } from '../../utils/compositionDuration';
import { activateEffectFromItem } from '../../utils/itemEffectUse';
import { ActiveConditions } from './ActiveConditions';
import { BattleFormTab } from './BattleFormTab';
import { EffectLibraryPicker } from './EffectLibraryPicker';
import { ImpulsePanel } from './ImpulsePanel';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
let latest: Character;

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const fixture = (name: string): Character =>
    recalculateCharacter(migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${name}.json`, 'utf8'))));

/** Il componente sotto prova con il personaggio che si aggiorna come nella scheda */
const Harness: React.FC<{ initial: Character; view: (c: Character, update: (next: Character) => void) => React.ReactNode }> = ({ initial, view }) => {
    const [c, setC] = useState(initial);
    latest = c;
    return <>{view(c, next => { latest = next; setC(next); })}</>;
};
const open = async (initial: Character, view: (c: Character, update: (next: Character) => void) => React.ReactNode) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness key={Math.random()} initial={initial} view={view} /></DiceRollerProvider></LanguageProvider>); });
};
/** Il testo della carta dell'effetto nel riquadro delle condizioni della scheda */
const effectCard = async (c: Character): Promise<string> => {
    await open(c, ch => <ActiveConditions character={ch} onRemoveCondition={() => {}} onUpdateConditionValue={() => {}} onRemoveBuff={() => {}} onUpdateBuffDuration={() => {}} onRemoveEffect={() => {}} onSetEffectRounds={() => {}} />);
    return container.querySelector('.remove-effect-btn')?.parentElement?.parentElement?.textContent ?? '';
};
const click = async (el: Element | null | undefined) => {
    expect(el, 'elemento da premere').toBeTruthy();
    await act(async () => { (el as HTMLElement).click(); });
};
const button = (text: RegExp) => Array.from(container.querySelectorAll('button')).find(b => text.test(b.textContent ?? ''));

describe('Ricetta: Acquazzone nel selettore degli effetti (DUR1, chierico di 9°)', () => {
    it('parte dal 5° rango, resistenza 12, e la carta accesa ha 10 round', async () => {
        let picked: ActiveEffect | undefined;
        const character = fixture('DUR1-chierico-acquazzone-L9');
        await open(character, c => <EffectLibraryPicker character={c} onActivate={e => { picked = e; }} />);
        const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            setter.call(search, 'Acquazzone');
            search.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await click(Array.from(container.querySelectorAll('.effect-library-row')).find(r => r.querySelector('.preset-name')?.textContent === 'Acquazzone'));
        expect(container.querySelector<HTMLSelectElement>('.effect-library-controls select')!.value).toBe('5');
        expect(container.querySelector('.effect-library-preview')!.textContent).toContain('12');
        await click(button(/^Attiva$/));
        const after = activateEffectFromItem(character, picked!);
        expect(after.activeEffects).toEqual([expect.objectContaining({ roundsRemaining: 10 })]);
        const card = await effectCard(after);
        expect(card).toContain('Acquazzone');
        expect(card).toContain('rango 5');
        expect(card).toContain('Resistenza: Fuoco 12');
        expect(card).toContain('1 minuto rimasto');
    });
});

describe('Ricetta: i PF temporanei se ne vanno con la carta (DUR1, «Richiamo degli Eroi»)', () => {
    it('attivare, spenderne alcuni e togliere con la X: 0; con un valore più alto scritto dopo, resta', async () => {
        const character = fixture('DUR1-chierico-acquazzone-L9');
        let picked: ActiveEffect | undefined;
        await open(character, c => <EffectLibraryPicker character={c} onActivate={e => { picked = e; }} />);
        const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            setter.call(search, 'Richiamo degli Eroi');
            search.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await click(Array.from(container.querySelectorAll('.effect-library-row')).find(r => r.querySelector('.preset-name')?.textContent === 'Richiamo degli Eroi'));
        const preview = container.querySelector('.effect-library-preview')!;
        expect(preview.textContent).toContain('PF temporanei 18');
        expect(preview.textContent).toContain('Quando l\'effetto finisce o lo togli, se ne va anche quello che ne resta.');
        await click(button(/^Attiva$/));
        const on = recalculateCharacter(activateEffectFromItem(character, picked!));
        expect(on.hitPoints.temporary).toBe(18);

        const removeCard = async (c: Character): Promise<Character> => {
            let removed: string | undefined;
            await open(c, ch => <ActiveConditions character={ch} onRemoveCondition={() => {}} onUpdateConditionValue={() => {}} onRemoveBuff={() => {}} onUpdateBuffDuration={() => {}} onRemoveEffect={id => { removed = id; }} />);
            await click(container.querySelector('.remove-effect-btn'));
            return recalculateCharacter(removeLibraryEffect(c, removed!));
        };
        const spend = (c: Character, temporary: number) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, temporary } });
        expect((await removeCard(spend(on, 9))).hitPoints.temporary).toBe(0);
        expect((await removeCard(spend(on, 40))).hitPoints.temporary).toBe(40);
    });
});

describe('Ricetta: la forma a tempo finisce col riposo lungo (Q16, druido di 12°)', () => {
    it('si attiva dalla linguetta Forma e «Riposo lungo» la chiude', async () => {
        const character = fixture('Q16-druido-forme-ordini-L12');
        await open(character, (c, update) => <BattleFormTab character={c} onCharacterUpdate={update} />);
        const source = Array.from(container.querySelectorAll('.battle-form-picker label'))
            .find(l => l.querySelector('span')?.textContent === 'Presa da')!.querySelector('select')!;
        await act(async () => {
            source.value = Array.from(source.options).find(o => o.textContent === 'Forma Selvaggia')!.value;
            source.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await click(container.querySelector('.battle-form-picker .btn-primary'));
        expect(latest.battleForm).toMatchObject({ source: 'untamed-form', rank: 6, roundsRemaining: 10 });
        expect(container.querySelector('.battle-form-meta')!.textContent).toBe('Rango 6 · Durata: 10 round (1 min) · Forma Selvaggia');

        let rested: Character | undefined;
        await open(latest, c => <RestModal character={c} onClose={() => {}} onCharacterUpdate={next => { rested = next; }} initialTab="long" />);
        await click(button(/^Esegui Riposo Lungo/));
        expect(rested!.battleForm).toBeUndefined();
    });
});

describe('Ricetta: la postura Ascesa Ciclonica dalla carta dell\'impulso (Q08, cinetista di 14°)', () => {
    it('«Attiva effetto» mette la carta da 100 round, «Disattiva» la toglie', async () => {
        await open(fixture('Q08-cinetista-body-of-air-L14'), (c, update) => <ImpulsePanel character={c} onCharacterUpdate={update} />);
        const toggle = () => Array.from(container.querySelectorAll('.impulse-card button[aria-pressed]'))
            .find(b => /Ascesa Ciclonica|Cyclonic/.test(b.closest('.impulse-card')?.textContent ?? ''));
        expect(toggle()!.textContent).toBe('Attiva effetto');
        await click(toggle());
        expect(latest.activeEffects).toEqual([expect.objectContaining({ roundsRemaining: 100 })]);
        expect(toggle()!.textContent).toBe('Disattiva effetto');
        const on = latest;
        await click(toggle());
        expect(latest.activeEffects ?? []).toEqual([]);
        expect(await effectCard(on)).toContain('10 minuti rimasti');
    });
});
