// @vitest-environment happy-dom
/**
 * QA n264 (media): con la Chiave di Volta Runica e la runa Infuocata, sul costrutto il tiro del critico non nominava l'1d10 di danno persistente da fuoco. Sotto ogni
 * Colpo del costrutto c'è il tiro «Danni persistenti (solo su colpo critico)», lo stesso delle armi del personaggio (PersistentStrikeButtons).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getPrintCompanions } from '../../utils/printCompanions';
import { InventorModal } from './InventorModal';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => (itDict as Record<string, string>)[k] ?? k }),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rollDice.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const construct = (state: Record<string, unknown>): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 15,
    classSpecializationId: getClassFeatureByName('Construct Innovation')!.id, inventorModifications: [{ name: 'Runic Keystone', level: 15 }], inventorConstruct: state,
} as unknown as Character);

const open = async (c: Character) => {
    await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
};
const persistentButtons = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>('[data-testid="strike-persistent-button"]'));

describe('Inventore: runa Infuocata sul critico del costrutto', () => {
    it('ogni Colpo ha il tiro del persistente sul critico, e premendolo si tira 1d10 di fuoco', async () => {
        await open(construct({ runicRune: 'weapon:flaming', runicDamage: true }));
        const buttons = persistentButtons();
        expect(buttons.length).toBe(2);
        expect(buttons[0].textContent).toContain('Danno persistente');
        expect(buttons[0].textContent).toContain('solo su colpo critico');
        expect(buttons[0].textContent).toContain('1d10');
        expect(buttons[0].textContent).toContain('Infuocata');
        act(() => { buttons[0].click(); });
        expect(rollDice).toHaveBeenCalledWith('1d10 persistent fire', expect.stringContaining('Compagno costrutto - '), expect.objectContaining({ element: 'fire' }));
    });

    it('runa spenta: nessun tiro; in forma a muro il costrutto non colpisce e il tiro non c\'è', async () => {
        await open(construct({ runicRune: 'weapon:flaming' }));
        expect(persistentButtons()).toEqual([]);
        await open(recalculateCharacter({
            ...construct({ runicRune: 'weapon:flaming', runicDamage: true, wallMode: true }),
            inventorModifications: [{ name: 'Runic Keystone', level: 15 }, { name: 'Wall Configuration', level: 15 }],
        }));
        expect(persistentButtons()).toEqual([]);
    });

    it('Ferente: senza spunta del danno, ogni Colpo ha comunque i tiri del persistente (normale, ×2, ×3)', async () => {
        await open(construct({ runicRune: 'weapon:wounding' }));
        expect(document.body.querySelector('[data-construct-choice="rune-damage"]')).toBeNull();
        const buttons = persistentButtons();
        expect(buttons.length).toBe(6);
        expect(buttons[0].textContent).toContain('Ferente');
        act(() => { buttons[0].click(); });
        expect(rollDice).toHaveBeenCalledWith('1d6 persistent bleed', expect.stringContaining('Compagno costrutto - '), expect.objectContaining({ element: 'bleed' }));
    });

    // The Runic Keystone «grants whatever properties it would normally grant to a weapon»: the activation of an unholy rune and the conditions on the target too
    it('Empia: ogni Colpo ha il tiro del sanguinamento sul critico, un dado per dado del Colpo, con la spunta del danno spenta', async () => {
        const c = construct({ runicRune: 'weapon:unholy' });
        await open(c);
        const buttons = persistentButtons();
        expect(buttons.length).toBe(2);
        expect(buttons[0].textContent).toContain('solo su colpo critico');
        // a prototype construct: one damage die
        expect(buttons[0].textContent).toContain('1d8');
        expect(buttons[0].textContent).toContain('Empio');
        act(() => { buttons[0].click(); });
        expect(rollDice).toHaveBeenCalledWith('1d8 persistent bleed', expect.stringContaining('Compagno costrutto - '), expect.objectContaining({ element: 'bleed' }));
        const notes = getPrintCompanions(c, 'it').find(p => p.kind === 'construct')!.strikes[0].notes;
        expect(notes.join(' ')).toContain('(solo su colpo critico): 1d8 sanguinamento - Empio');

        // a paragon construct (Paragon Companion): three dice
        await open(recalculateCharacter({ ...c, feats: [{ featId: 'R5hdEbfKdIVAQs24', level: 14, slotType: 'class', source: 'class' }] } as unknown as Character));
        expect(persistentButtons()[0].textContent).toContain('3d8');
    });

    const attackNotes = async (rune: string) => {
        await open(construct({ runicRune: `weapon:${rune}` }));
        rollDice.mockClear();
        act(() => { document.body.querySelector<HTMLButtonElement>('button.pet-attack-roll')!.click(); });
        const degreeRoll = (rollDice.mock.calls[0][2] as { degreeRoll?: { dcLabel: string; notes?: Array<{ outcomes: string[]; textIt: string; sourceIt?: string }> } }).degreeRoll;
        return degreeRoll && { dcLabel: degreeRoll.dcLabel, notes: (degreeRoll.notes ?? []).map(n => `${n.outcomes.join('+')}: ${n.textIt} - ${n.sourceIt}`) };
    };

    it('Cenerina: il tiro per colpire del costrutto porta la nota del tiro salvezza, con la CA', async () => {
        expect(await attackNotes('ashen')).toEqual({ dcLabel: 'ac', notes: ['success+criticalSuccess: Il bersaglio supera un tiro salvezza su Volontà CD 25 o è Confuso per 1 round - Cenerina'] });
    });

    it('Vitalizzante: la nota del critico arriva al tiro del costrutto', async () => {
        expect((await attackNotes('vitalizing'))?.notes).toEqual(['criticalSuccess: Se è un non morto, è Infiacchito 1 fino alla fine del tuo prossimo turno - Vitalizzante']);
    });

    // «Fascinated with the weapon's wielder»: here the wielder is the construct, not «you»; it has no critical specialization to choose
    it('Misericordiosa: sul costrutto il bersaglio è Affascinato dal costrutto', async () => {
        expect((await attackNotes('merciful'))?.notes).toEqual(['criticalSuccess: Il bersaglio è Affascinato dal costrutto per 1 minuto (effetto mentale) - Misericordiosa']);
    });

    it('runa senza note (Infuocata): il tiro per colpire resta com\'era', async () => {
        expect(await attackNotes('flaming')).toBeUndefined();
    });

    it('riga delle difese del costrutto: spazio dopo ogni punto separatore (QA n264)', async () => {
        await open(construct({}));
        const line = Array.from(document.body.querySelectorAll('li')).map(li => li.textContent ?? '').find(text => text.includes('Percezione'));
        expect(line).toMatch(/CA \d+ · Percezione [+-]\d+/);
    });
});
