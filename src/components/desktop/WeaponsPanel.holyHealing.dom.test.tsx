// @vitest-environment happy-dom
/**
 * Holy Healing (holy rune, GM Core): reaction, once per day, on a critical success against an unholy creature, the wielder regains double THAT creature's level in HP.
 * On the card of a holy weapon: the player types the creature's level and presses; the HP go up, the use is spent until the daily preparations.
 */
import { readFileSync } from 'node:fs';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { HANDWRAPS_ID } from '../../utils/fistStrike';
import { ancestries } from '../../data';
import { getWeapons } from '../../data/pf2e-loader';
import { getDeities } from '../../data/deities';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetItemGrantedSpellsOnRest } from '../../utils/itemGrantedSpellList';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;

const character = (runes: string[], equipment?: unknown[], extra: Record<string, unknown> = {}): Character => {
    const w = getWeapons().find(x => x.name === 'Longsword')!;
    const c = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        equipment: equipment ?? [{ id: w.id, instanceId: 'arma', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 }, runes: { potencyRune: 2, propertyRunes: runes } }],
        ...extra,
    } as unknown as Character);
    return { ...c, hitPoints: { ...c.hitPoints, current: 20 } };
};

const Sheet = ({ start }: { start: Character }) => {
    const [c, setCharacter] = useState(start);
    sheet = c;
    return <WeaponsPanel character={c} onCharacterUpdate={setCharacter} />;
};

const open = async (runes: string[], equipment?: unknown[], extra?: Record<string, unknown>) => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Sheet start={character(runes, equipment, extra)} /></DiceRollerProvider></LanguageProvider>); });
};

afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

const box = () => container.querySelector<HTMLElement>('[data-testid="holy-healing"]');
const button = () => box()!.querySelector<HTMLButtonElement>('button')!;
const typeLevel = async (value: string) => {
    const input = box()!.querySelector('input')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};
const press = async () => { await act(async () => { button().click(); }); };

describe('Guarigione Sacra sulla carta dell\'arma sacra', () => {
    it('senza il livello il tasto è spento; con il livello 7 cura 14 PF, una volta sola al giorno', async () => {
        await open(['holy']);
        expect(box()!.textContent).toContain('Guarigione Sacra');
        expect(box()!.textContent).toContain('successo critico con un Colpo contro una creatura sacrilega');
        expect(button().disabled).toBe(true);
        await typeLevel('7');
        expect(button().textContent).toBe('Recupera 14 PF');
        await press();
        expect(sheet.hitPoints.current).toBe(34);
        expect(box()!.textContent).toContain('Già usata oggi');
        expect(box()!.querySelector('input')).toBeNull();

        // the use is saved with the sheet and comes back with the daily preparations
        const saved = migrateCharacter(JSON.parse(JSON.stringify(sheet)));
        expect(saved.equipment[0].grantedSpellCasts).toEqual({ 'holy-healing': 1 });
        expect(resetItemGrantedSpellsOnRest(saved).equipment[0].grantedSpellCasts).toBeUndefined();
    });

    it('non supera i PF massimi; «Ripristina l\'uso» ridà il tasto senza togliere i PF', async () => {
        await open(['holy']);
        await typeLevel('200');
        await press();
        expect(sheet.hitPoints.current).toBe(sheet.hitPoints.max);
        await press();
        expect(sheet.equipment[0].grantedSpellCasts).toBeUndefined();
        expect(sheet.hitPoints.current).toBe(sheet.hitPoints.max);
        expect(box()!.querySelector('input')).not.toBeNull();
    });

    it('pugni con le Fasce dei Colpi Possenti sacre: il tasto c\'è sul Pugno e l\'uso sta sulle fasce', async () => {
        const wraps = { id: HANDWRAPS_ID, instanceId: 'fasce', name: 'Handwraps of Mighty Blows', bulk: 0, quantity: 1, worn: true, invested: true, runes: { potencyRune: 2, propertyRunes: ['holy'] } };
        await open([], [wraps]);
        await typeLevel('5');
        await press();
        expect(sheet.hitPoints.current).toBe(30);
        expect(sheet.equipment.find(e => e.instanceId === 'fasce')!.grantedSpellCasts).toEqual({ 'holy-healing': 1 });
    });

    it('runa sacra data dall\'Armamento Benedetto (non incisa): il tasto c\'è', async () => {
        const deity = getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === 'holy')!;
        await open([], undefined, {
            classId: getClassIdByName('Champion'), deityId: deity.id,
            feats: [{ featId: 'radiant-armament', level: 10, slotType: 'class', source: 'class' }],
            championData: { blessingSelections: ['blessed-armament'], blessedArmament: { itemId: 'arma', rune: 'holy' } },
        });
        expect(box()).not.toBeNull();
    });

    // Review of #756, B2: on a phone the buttons and the field of the card are touch targets (below 16px iOS zooms the page on the field)
    it('al telefono tasti e campo sono alti 44 px e il campo scrive a 16 px', async () => {
        await open(['holy']);
        expect(box()!.classList.contains('holy-healing')).toBe(true);
        const css = readFileSync('src/styles/situational-effects.css', 'utf8').replace(/\r\n/g, '\n');
        const phone = css.slice(css.indexOf('@media (max-width: 767.98px) {\n    .situational-toggle'));
        expect(phone).toContain('.holy-healing .weapon-action-btn, .holy-healing input { min-height: 44px; }');
        expect(phone).toContain('.holy-healing input { font-size: 16px; }');
    });

    it('senza la runa sacra non c\'è', async () => {
        await open(['unholy']);
        expect(box()).toBeNull();
    });
});
