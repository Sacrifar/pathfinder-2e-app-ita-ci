// @vitest-environment happy-dom
/**
 * Scheda mostro del GM (bestiario): il tipo di danno degli attacchi è un'icona con title e aria-label = parola italiana; il testo dell'attacco
 * (title della riga) resta con la parola.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { createGMMonster } from '../../data/gmMonsters';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { it as itDict } from '../../i18n/it';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (itDict as Record<string, string>)[key] ?? key, language: 'it' }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
const fakeRoll = (formula: string, label?: string) => ({ formula, label: label ?? '', total: 5, rolls: [], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 1 });
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [], rollDiceWithResults: fakeRoll, addRoll: () => undefined }) }));
// il mock di rollSessionMonster lancia davvero con il `dice` che riceve (quello avvolto dal componente) e registra tiro, etichetta e parti
const rolled = vi.hoisted(() => ({ list: [] as Array<{ roll: Record<string, unknown>; label: string; parts: unknown }> }));
vi.mock('../../services/gmSession', () => ({
    rollSessionMonster: (dice: { rollDiceWithResults: (f: string, l?: string) => Record<string, unknown> }, _m: unknown, _n: string, formula: string, label: string, _s: boolean, _i: unknown, parts: unknown) => {
        const roll = dice.rollDiceWithResults(formula, label);
        rolled.list.push({ roll, label, parts });
        return roll;
    },
}));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rolled.list.length = 0;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

const notes = [
    ['bleed on crit', 'sanguinamento sul critico'],
    ['plus bleed', 'più sanguinamento'],
    ['and bleed', 'e sanguinamento'],
    ['causes bleed', 'causa sanguinamento'],
    ['magical, bleed', 'magico, sanguinamento'],
    ['bleed; magical', 'sanguinamento; magico'],
    ['crit: bleed', 'crit: sanguinamento'],
    ['target takes persistent damage', 'il bersaglio subisce danni persistenti'],
    ['vs targets with persistent damage', 'vs bersagli con danno persistente'],
    ['not persistent', 'non persistente'],
    ['no splash damage', 'senza danni a spargimento'],
];

for (const [en, itNote] of notes) {
    for (const damage of [`2d6+3 slashing (${en})`, `2d6+3 tagliente (${itNote})`]) {
        it('la nota non disattiva il Colpo e il critico, ' + damage, async () => {
            const monster = { ...createGMMonster(), name: 'Orco', attacks: [{ name: 'Ascia', traits: '', bonus: 2, damage }] };
            await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
            const buttons = container.querySelectorAll<HTMLButtonElement>('.gm-damage-button, .gm-crit-button');
            expect(buttons).toHaveLength(3);
            for (const button of buttons) await act(async () => button.click());
            expect(rolled.list.map(d => d.roll.formula)).toEqual(['2d6+3', '2d6+3', '2d6+3']);
            for (const d of rolled.list) expect(d.parts).toContainEqual({ en: 'slashing', it: 'tagliente' });
        });
    }
}

for (const damage of [
    '2d6+3 tagliente e 1d6 sanguinamento, 1d4 fuoco a spargimento',
    '1d6 persistent bleed plus 2d6+3 slashing plus 1d4 splash fire',
    '1d4 splash fire and 2d6+3 slashing, 1d6 bleed',
    '2d6+3 tagliente più 1d6 fuoco (persistente) più 1d4 acido (a spargimento)',
    '2d6+3 slashing plus 1d6 (bleed) plus 1d4 acid (splash)',
    '(2d6+3) tagliente più 1d6 (persistent fire) più 1d4 (splash acid)',
    '(2d6+3 tagliente) con 1d6 fuoco (persistente, TS CD 15) più 1d4 (danni da acido a spargimento)',
    '2d6+3 slashing and an additional 1d6 (bleed damage) plus 1d4 acid (splash damage)',
    '2d6+3 tagliente più (1d6 fuoco persistente) più 1d4 acido a spargimento',
]) {
    it('il Colpo tira e mostra il tipo del danno iniziale, anche sul critico e sul triplo, ' + damage, async () => {
        const monster = { ...createGMMonster(), name: 'Orco', attacks: [{ name: 'Ascia', traits: '', bonus: 2, damage }] };
        await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
        for (const button of container.querySelectorAll<HTMLButtonElement>('.gm-damage-button, .gm-crit-button')) {
            await act(async () => button.click());
        }
        expect(rolled.list.map(d => d.roll.formula)).toEqual(['2d6+3', '2d6+3', '2d6+3', '1d6', '1d6', '1d6', '1d4']);
        for (const d of rolled.list.slice(0, 3)) {
            expect(d.label).toContain('(tagliente)');
            expect(d.parts).toContainEqual({ en: 'slashing', it: 'tagliente' });
        }
    });
}

describe('Scheda mostro GM: i tiri di danno sono marcati `damage: true` e portano il tipo tra parentesi', () => {
    it('Tira danno: tiro marcato, etichetta e parti col tipo; un tiro non di danno (prova di Percezione) NON è marcato', async () => {
        rolled.list.length = 0;
        const monster = foundryCreatureToGMMonster((await loadCreature('lesser-shadow-scamp'))!, { id: 'db:lesser-shadow-scamp' });
        await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
        const dmgBtn = container.querySelector('.gm-damage-button') as HTMLButtonElement;
        expect(dmgBtn, 'pulsante Tira danno').toBeTruthy();
        await act(async () => { dmgBtn.click(); });
        expect(rolled.list).toHaveLength(1);
        const d = rolled.list[0];
        expect(d.roll.damage).toBe(true);
        expect(d.label).toMatch(/\([a-zà-ú ]+\)/); // il tipo (in italiano) tra parentesi, generato dal programma
        expect(JSON.stringify(d.parts)).toContain('"en"');
        // una prova (Percezione) e un tiro libero non sono di danno
        const perception = container.querySelector('.gm-perception-btn');
        expect(perception, 'pulsante della prova di Percezione').toBeTruthy();
        await act(async () => { (perception as HTMLButtonElement).click(); });
        expect(rolled.list).toHaveLength(2);
        expect(rolled.list[1].roll.damage).toBeUndefined();
    });
});

describe('Scheda mostro GM: il tipo di danno degli attacchi è un\'icona', () => {
    it('un attacco con danno tipizzato mostra l\'icona (title/aria-label in italiano) e il title della riga ha la parola', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature('lesser-shadow-scamp'))!, { id: 'db:lesser-shadow-scamp' });
        await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
        const lines = Array.from(container.querySelectorAll('.gm-attack-damage'));
        expect(lines.length).toBeGreaterThan(0);
        const withIcon = lines.find(l => l.querySelector('.damage-type-icon'));
        expect(withIcon, 'almeno un attacco con tipo di danno come icona').toBeTruthy();
        const icon = withIcon!.querySelector('.damage-type-icon')!;
        const word = icon.getAttribute('title')!;
        expect(word).toMatch(/^[a-zà-ú ]+$/);
        expect(icon.querySelector('svg')?.getAttribute('aria-label')).toBe(word);
        // la riga conserva la parola nel title (testo copiato / lettore di schermo)
        expect(withIcon!.querySelector('span[title]')?.getAttribute('title')).toContain(word);
    });
});
