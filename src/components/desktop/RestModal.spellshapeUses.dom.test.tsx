// @vitest-environment happy-dom
/**
 * Riposo lungo e frequenza dei plasmaggi (lotto 3b di sf2-spellshape): «Take Long Rest» azzera `spellshapeUses` (giornalieri, a ore e a 10 minuti: un riposo di 8 ore supera
 * sia un'ora sia 10 minuti; a differenza delle attivazioni orarie degli oggetti, che restano da ripristinare a mano). Il Riposo breve e il Rinfocillarsi (10 minuti) non lo toccano:
 * l'app non misura il tempo, le ore e i 10 minuti si ripristinano a mano dalla barra.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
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

const spent = (): Character => ({
    ...createEmptyCharacter(), id: 'pg-riposo-plasmaggi', level: 16,
    spellshapeUses: { 'quickened-casting': 1, 'seneschal-spell': 1, 'grasping-spirits-spell': 2 },
    castSpellshape: 'seneschal-spell',
    castSpellshapeSpell: 'fireball',
}) as Character;

const mountRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
};

/** Rinfocillarsi e Curare le ferite durano 10 minuti / un'ora: il modale non li collega agli usi dei plasmaggi (D3: a mano, l'app non misura il tempo) */
describe('RestModal: Rinfocillarsi e Curare le ferite NON toccano gli usi dei plasmaggi', () => {
    const USES = { 'quickened-casting': 1, 'seneschal-spell': 1, 'grasping-spirits-spell': 2 };
    const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
    const buttonLike = (re: RegExp) => Array.from(container.querySelectorAll('button')).find(b => re.test(b.textContent ?? '')) as HTMLButtonElement;
    const typeNumber = async (input: HTMLInputElement, value: string) => {
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    };

    it('Curare le ferite (tiro inserito, «Apply Treat Wounds»): il personaggio cambia (PF, tempo di attesa) e gli usi restano quelli', async () => {
        const base = spent();
        // Treat Wounds needs a trained Medicine
        const before = {
            ...base, spellshapeUses: USES,
            skills: [...base.skills.filter(s => s.name.toLowerCase() !== 'medicine'), { name: 'Medicine', proficiency: 'trained' } as never],
        } as Character;
        await act(async () => { root.render(<LanguageProvider><RestModal character={before} onClose={() => {}} onCharacterUpdate={onUpdate} /></LanguageProvider>); });
        await typeNumber(container.querySelector('#treat-wounds-roll') as HTMLInputElement, '9');
        const apply = buttonLike(/Apply Treat Wounds/i);
        expect(apply.disabled, 'il tiro valido abilita il pulsante').toBe(false);
        await click(apply);
        expect(onUpdate).toHaveBeenCalledTimes(1);
        const after = onUpdate.mock.calls[0][0];
        expect(after.restCooldowns?.lastTreatWoundsTime, 'ha davvero curato').toBeTruthy();
        expect(after.spellshapeUses).toEqual(USES);
    });
    it('Rinfocillarsi: i punti focus salgono e gli usi restano quelli', async () => {
        const base = createEmptyCharacter() as Character;
        const before = {
            ...spent(), classId: getClassIdByName('Bard')!, level: 5, spellshapeUses: USES,
            spellcasting: { ...base.spellcasting!, focusPool: { current: 0, max: 1 } },
        } as Character;
        await act(async () => { root.render(<LanguageProvider><RestModal character={before} onClose={() => {}} onCharacterUpdate={onUpdate} /></LanguageProvider>); });
        const refocus = Array.from(container.querySelectorAll('button.rest-action-btn')).find(b => (b.textContent ?? '').trim() === 'Refocus') as HTMLButtonElement;
        expect(refocus, 'il pulsante Rinfocillarsi c\'è').toBeTruthy();
        expect(refocus.disabled).toBe(false);
        await click(refocus);
        expect(onUpdate).toHaveBeenCalledTimes(1);
        const after = onUpdate.mock.calls[0][0];
        expect(after.spellcasting?.focusPool?.current, 'ha davvero rinfocillato').toBe(1);
        expect(after.spellshapeUses).toEqual(USES);
    });
});

describe('RestModal: riposo lungo', () => {
    it('«Take Long Rest» azzera tutti gli usi dei plasmaggi (giorno, ora, 10 minuti)', async () => {
        await mountRest(spent());
        const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
        expect(btn).toBeTruthy();
        await act(async () => { btn.click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        const after = onUpdate.mock.calls[0][0];
        expect(after.spellshapeUses).toBeUndefined();
        expect('spellshapeUses' in after).toBe(false);
        // lot 4: the long rest also takes away the chip of the last cast and its bond with the spell
        expect(after.castSpellshape).toBeUndefined();
        expect(after.castSpellshapeSpell).toBeUndefined();
    });
    it('un personaggio senza usi esce dal riposo senza il campo (nessun oggetto vuoto)', async () => {
        await mountRest({ ...spent(), spellshapeUses: undefined });
        const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
        await act(async () => { btn.click(); });
        expect(onUpdate.mock.calls[0][0].spellshapeUses).toBeUndefined();
    });
});
