// @vitest-environment happy-dom
/**
 * Pulsanti dei danni d'area sulle carte dei compagni: fallimento, fallimento critico (×2) e successo (metà) per il tiro salvezza base, senza il
 * critico del tiro per colpire; il Soffio del Drago ha tipo e area a scelta, salvati sull'eidolon. Pragma valido solo per questo file.
 */
import { act, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { classes } from '../../data';
import { createAnimalCompanion, createEidolon } from '../../data/pets';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import type { DiceRoll } from '../../types/dice';
import { multipliedTotal } from '../../utils/diceFormula';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { COMPANION_FEAT_IDS } from '../../utils/animalCompanion';
import { PetsPanel } from './PetsPanel';
import { ClassCompanionPanel } from './ClassCompanionPanel';

// The minion cards list the allies' offers, which read the session: here there is none
vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn(), activeSession: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let api: ReturnType<typeof useDiceRoller>;
let container: HTMLDivElement;
let root: Root;
let saved: Character;
const Probe = () => { api = useDiceRoller(); return null; };
const Harness = ({ start }: { start: Character }) => {
    const [character, setCharacter] = useState(start);
    saved = character;
    return <PetsPanel character={character} onCharacterUpdate={setCharacter} />;
};
const mount = async (node: ReactNode) => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe />{node}</DiceRollerProvider></LanguageProvider>); });
};
afterEach(async () => {
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    localStorage.clear();
});

const rows = () => [...document.querySelectorAll<HTMLElement>('.pet-area-damage-row')];
const press = async (row: Element, text: string): Promise<DiceRoll> => {
    const button = [...row.querySelectorAll('button')].find(b => b.textContent?.startsWith(text))!;
    await act(async () => { button.click(); });
    return api.rolls.at(-1)!;
};
const rawTotal = (roll: DiceRoll) => roll.rolls.reduce((sum, die) => sum + die.total, 0) + roll.modifier;
const summoner = (type: string, level: number): Character => ({
    ...createEmptyCharacter(), level, classId: classes.find(c => c.name === 'Summoner')!.id,
    spellcasting: { tradition: 'primal', spellcastingType: 'spontaneous', proficiency: 'trained', keyAbility: 'cha', knownSpells: [], spellSlots: {} } as never,
    pets: [{ ...createEidolon('Vampa', type, level), id: 'eido' } as Pet],
});

describe('danni d\'area sulle carte dei compagni', () => {
    it('Soffio del Drago: nome, CD e tre pulsanti; il fallimento critico raddoppia, il successo dimezza', async () => {
        await mount(<Harness start={summoner('dragon', 7)} />);
        const [breath] = rows();
        expect(breath.textContent).toContain('Soffio del Drago');
        expect(breath.textContent).toContain('Tiro salvezza base su Riflessi');
        expect(breath.textContent).toMatch(/CD \d+/);
        expect([...breath.querySelectorAll('button')].map(b => b.textContent)).toEqual(['Fallimento (4d6)', 'Fallimento critico (×2)', 'Successo (½)']);
        const normal = await press(breath, 'Fallimento (');
        expect(normal.formula).toBe('4d6');
        expect(normal.damage).toBe(true);
        expect(normal.label).toBe('Vampa - Soffio del Drago: Fallimento (fuoco)');
        const critical = await press(breath, 'Fallimento critico');
        expect(critical.total).toBe(multipliedTotal(rawTotal(critical), 0, 2));
        const half = await press(breath, 'Successo');
        expect(half.total).toBe(Math.max(1, Math.floor(rawTotal(half) / 2)));
    });

    it('il tipo di danno e l\'area del soffio si scelgono sulla carta e si salvano sull\'eidolon', async () => {
        await mount(<Harness start={summoner('dragon', 7)} />);
        const [type, shape] = [...rows()[0].querySelectorAll('select')];
        await act(async () => { type.value = 'acid'; type.dispatchEvent(new Event('change', { bubbles: true })); });
        await act(async () => { shape.value = 'line'; shape.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(saved.pets![0].data).toMatchObject({ breathDamageType: 'acid', breathShape: 'line' });
        expect(rows()[0].textContent).toContain('linea di 18 m');
        expect((await press(rows()[0], 'Fallimento (')).label).toBe('Vampa - Soffio del Drago: Fallimento (acido)');
    });

    it('Soffio Potenziato: la spunta raddoppia i dadi', async () => {
        await mount(<Harness start={summoner('dragon', 17)} />);
        const box = rows()[0].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
        await act(async () => { box.click(); });
        expect((await press(rows()[0], 'Fallimento (')).formula).toBe('18d6');
    });

    it('Campo di Radici (tiro salvezza non base): il fallimento è la metà, il fallimento critico il totale, niente successo', async () => {
        await mount(<Harness start={summoner('plant', 17)} />);
        const [roots] = rows();
        expect(roots.textContent).toContain('Tiro salvezza su Riflessi');
        expect([...roots.querySelectorAll('button')].map(b => b.textContent!.replace(/ \(.*/, ''))).toEqual(['Fallimento', 'Fallimento critico']);
        const half = await press(roots, 'Fallimento (');
        expect(half.total).toBe(Math.max(1, Math.floor(rawTotal(half) / 2)));
        const full = await press(roots, 'Fallimento critico');
        expect(full.total).toBe(rawTotal(full));
    });

    it('Nobiltà Rinvigorente dell\'unicorno (agile): un pulsante di guarigione 2d8 + livello; non compare al giovane', async () => {
        const unicorn = createAnimalCompanion('Luce', 'unicorn', 8);
        const nimble = { ...unicorn, data: { ...(unicorn.data as object), stage: 'nimble' } } as Pet;
        const feats = [{ featId: 'incredible-companion-druid', level: 8, source: 'class', slotType: 'class' }] as unknown as Character['feats'];
        await mount(<PetsPanel character={{ ...createEmptyCharacter(), level: 8, feats, pets: [nimble] }} onCharacterUpdate={() => undefined} />);
        const row = document.querySelector('.pet-healing-row')!;
        expect(row.textContent).toContain('Nobiltà Rinvigorente');
        const roll = await press(row, 'Guarigione');
        expect(roll.formula).toBe('2d8+8');
        expect(roll.damage).toBeFalsy();
        expect(roll.label).toBe('Luce - Nobiltà Rinvigorente: Guarigione');
        await act(async () => { root.unmount(); });
        document.body.innerHTML = '';
        await mount(<PetsPanel character={{ ...createEmptyCharacter(), level: 8, pets: [unicorn] }} onCharacterUpdate={() => undefined} />);
        expect(document.querySelector('.pet-healing-row')).toBeNull();
    });

    it('un lupo non ha danni d\'area; il cavallo della scheda di classe ha la Carica Calpestante', async () => {
        await mount(<PetsPanel character={{ ...createEmptyCharacter(), level: 5, pets: [createAnimalCompanion('Lupo', 'wolf', 5)] }} onCharacterUpdate={() => undefined} />);
        expect(rows()).toHaveLength(0);
        await act(async () => { root.unmount(); });
        document.body.innerHTML = '';
        const horse = recalculateCharacter({
            ...createEmptyCharacter(), level: 10, classId: classes.find(c => c.name === 'Ranger')!.id,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class', slotType: 'class' },
                { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' }, { featId: 'trampling-charge', level: 10, source: 'class', slotType: 'class' }],
            rangerCompanion: { companionTypeId: 'horse', hitPoints: { current: 1, max: 1 } },
        } as unknown as Character);
        await mount(<ClassCompanionPanel character={horse} onCharacterUpdate={() => undefined} source="ranger" />);
        expect(rows()).toHaveLength(1);
        expect(rows()[0].textContent).toContain('Carica Calpestante (Zoccolo)');
    });
});
