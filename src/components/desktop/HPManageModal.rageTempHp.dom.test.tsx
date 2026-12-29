// @vitest-environment happy-dom
/**
 * Campo «PF temporanei» scritto a mano durante la Furia (revisione #702, B1): il campo salva solo il valore finale (invio o uscita dal campo),
 * così i valori intermedi («1» prima di «17») non passano per un'altra fonte di PF temporanei.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { startRaging, stopRaging } from '../../utils/barbarianRage';
import { applyHpChange } from '../../utils/sheetCharacterActions';
import { getBattleFormsByFamily } from '../../data/battleForms';
import { activateBattleForm } from '../../utils/battleFormState';
import { endBattleFormAndWildShape } from '../../utils/druidWildShapeBattleForm';
import { MobileDraftNumberField } from '../mobile/MobileDraftNumberField';
import { HPManageModal } from './HPManageModal';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;
let saves: number[] = [];

/** La scheda: salva e ricalcola a ogni cambio, come `handleCharacterUpdate` */
function Sheet({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    sheet = character;
    return (
        <HPManageModal
            hp={character.hitPoints}
            temporaryHP={character.hitPoints.temporary ?? 0}
            onHPChange={(hp, event) => {
                saves.push(hp.temporary ?? 0);
                setCharacter(previous => recalculateCharacter(applyHpChange(previous, hp, event)));
            }}
            onClose={() => {}}
        />
    );
}

const raging = () => recalculateCharacter(startRaging(recalculateCharacter({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_fury',
})));

const field = () => container.querySelector<HTMLInputElement>(`input[aria-label="${en['hp.tempHP']}"]`)!;
const valueSetter = () => Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
/** Un tasto alla volta: dopo ogni tasto il campo contiene tutto quello scritto fin lì */
async function type(text: string): Promise<void> {
    await act(async () => { field().focus(); });
    for (let i = 1; i <= text.length; i++) {
        await act(async () => {
            valueSetter().call(field(), text.slice(0, i));
            field().dispatchEvent(new Event('input', { bubbles: true }));
        });
    }
}
const leave = () => act(async () => { field().blur(); });
const enter = () => act(async () => { field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
const open = () => act(async () => { root.render(<Sheet start={raging()} />); });
const afterRage = () => recalculateCharacter(stopRaging(sheet)).hitPoints.temporary;

describe('HPManageModal: «PF temporanei» scritti a mano durante la Furia', () => {
    beforeEach(() => {
        saves = [];
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('«17» un tasto alla volta, poi fuori dal campo: un solo salvataggio, e a fine Furia 0', async () => {
        await open();
        expect(sheet.hitPoints.temporary).toBeGreaterThan(17);
        await type('17');
        expect(saves).toEqual([]);
        await leave();
        expect(saves).toEqual([17]);
        expect(field().value).toBe('17');
        expect(afterRage()).toBe(0);
    });

    it('Invio salva il valore, e l\'uscita dal campo non lo salva due volte', async () => {
        await open();
        await type('17');
        await enter();
        await leave();
        expect(saves).toEqual([17]);
        expect(afterRage()).toBe(0);
    });

    it('un valore più alto della Furia resta, come ogni altra fonte', async () => {
        await open();
        await type('60');
        await leave();
        expect(afterRage()).toBe(60);
    });

    // Revisione #702: con Dragon Transformation (20 della Furia + 10 della forma) scrivere meno non deve staccare i PF della forma
    it('con Dragon Transformation: scritto un valore più basso, la forma toglie i suoi e a fine Furia 0', async () => {
        const inForm = recalculateCharacter(activateBattleForm(
            recalculateCharacter({ ...raging(), feats: [{ featId: 'dragon-transformation', level: 16, source: 'class' }] }),
            { formId: getBattleFormsByFamily('Dragon Form')[0].id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' } },
        ));
        expect(inForm.hitPoints.temporary).toBe(30);
        await act(async () => { root.render(<Sheet start={inForm} />); });
        await type('27');
        await leave();
        expect(recalculateCharacter(endBattleFormAndWildShape(sheet)).hitPoints.temporary).toBe(17);
        expect(afterRage()).toBe(0);
    });

    // Telefono: il campo dei PF massimi nella stessa finestra. Con 4 PF su 50, il «4» di «45» non deve far risultare la scheda a PF pieni (e poi curata a 45)
    it('PF massimi sul telefono: «45» un tasto alla volta non cura', async () => {
        const hurt = recalculateCharacter({ ...raging(), hitPoints: { current: 4, max: 50, temporary: 0, maxOverride: 50 } });
        function Max() {
            const [character, setCharacter] = useState(hurt);
            sheet = character;
            return <MobileDraftNumberField label="max" value={character.hitPoints.maxOverride!} min={1} decreaseLabel="-" increaseLabel="+"
                onChange={value => setCharacter(previous => recalculateCharacter({ ...previous, hitPoints: { ...previous.hitPoints, maxOverride: value } }))} />;
        }
        await act(async () => { root.render(<Max />); });
        const input = container.querySelector<HTMLInputElement>('input')!;
        await act(async () => { input.focus(); });
        for (const text of ['4', '45']) {
            await act(async () => {
                valueSetter().call(input, text);
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        }
        await act(async () => { input.blur(); });
        expect(sheet.hitPoints.max).toBe(45);
        expect(sheet.hitPoints.current).toBe(4);
        // Anche salvando a ogni tasto, prima «4» e poi «45»: i PF restano quelli dell'ultimo gesto, il massimo che scende e risale non cura
        const eachKey = [4, 45].reduce<Character>((c, maxOverride) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, maxOverride } }), hurt);
        expect(eachKey.hitPoints.max).toBe(45);
        expect(eachKey.hitPoints.current).toBe(4);
    });

    it('finestra chiusa col campo ancora aperto (Esc, tasto indietro): il valore scritto non si perde', async () => {
        await open();
        await type('17');
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        expect(saves).toEqual([17]);
    });

    it('campo svuotato: vale 0; campo non toccato: nessun salvataggio', async () => {
        await open();
        await act(async () => { field().focus(); });
        await leave();
        expect(saves).toEqual([]);
        await type('2');
        await act(async () => {
            valueSetter().call(field(), '');
            field().dispatchEvent(new Event('input', { bubbles: true }));
        });
        await leave();
        expect(saves).toEqual([0]);
    });
});
