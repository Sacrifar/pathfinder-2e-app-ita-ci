// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as languages from '../../hooks/useLanguage';
import { it as italian } from '../../i18n/it';
import { en } from '../../i18n/en';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { attackDamageRolls } from '../../utils/monsterDisplay';
import { GMMonsterEditor } from './GMMonsterEditor';

let root: Root;
let host: HTMLDivElement;
let saved: GMMonster;
let sync: (m: GMMonster) => void;
let dict: Record<string, string>;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function open(damages: string[], language: 'it' | 'en' = 'it', original?: GMMonster) {
    dict = language === 'it' ? italian : en;
    vi.spyOn(languages, 'useLanguage').mockReturnValue({ language, t: k => dict[k] ?? k, setLanguage: vi.fn(), toggleLanguage: vi.fn() });
    saved = original ?? { ...createGMMonster(),
        attacks: damages.map(damage => ({ name: 'Artiglio', damage, bonus: 0, traits: '' })),
        actions: ['A', 'B'].map(name => ({ name, cost: 'one', text: '' })),
    };
    function Editor() {
        const [monster, set] = useState(saved);
        sync = set;
        return <GMMonsterEditor monster={monster} onChange={m => { saved = m; set(m); }} />;
    }
    act(() => root.render(<Editor />));
}

const card = (i = 0) => host.querySelectorAll('.gm-attack-card')[i];
const click = (key: string, area: Element = card()) => act(() => {
    const button = [...area.querySelectorAll('button')].find(b => b.textContent?.trim() === dict['gm.' + key]);
    expect(button, key).toBeDefined();
    button!.click();
});
const field = (key: string, area: Element = host) => [...area.querySelectorAll('label')]
    .find(l => l.textContent?.trim().startsWith(dict['gm.' + key]))!.querySelector('input')!;
function input(el: HTMLInputElement, value: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
function type(el: HTMLInputElement, text: string) {
    for (const char of text) input(el, el.value + char);
}

it('seleziona lo zero, accetta il meno dopo lo zero e conserva le frecce', () => {
    open(['1d8 tagliente']);
    for (const el of [field('damageMod'), field('bonus', card()), field('int')]) {
        act(() => el.focus());
        expect.soft([el.selectionStart, el.selectionEnd]).toEqual([0, el.value.length]);
        expect.soft(el.inputMode).not.toBe('numeric');
        input(el, '0-');
        type(el, '3');
        expect.soft(el.value).toBe('-3');
        for (const [key, expected] of [['ArrowUp', '-2'], ['ArrowDown', '-3']]) {
            act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
            expect.soft(el.value).toBe(expected);
        }
    }
    expect(saved).toMatchObject({ int: -3, attacks: [{ bonus: -3, damage: '1d8-3 tagliente' }] });
});

it('ritrova i tipi fuori elenco dopo aver scelto fuoco', () => {
    const text = '1d8 cristallo plus 2d6 persistent bleed';
    open([text]);
    const types = [...card().querySelectorAll('select')].filter(s => s.value === 'custom');
    expect(types).toHaveLength(2);
    for (const select of types.reverse()) {
        for (const value of ['fuoco', 'custom']) act(() => {
            select.value = value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect.soft(saved.attacks[0].damage).toBe(text);
    }
});

it('guida con spazi attorno al segno, anche tornando dal testo libero', () => {
    const texts = ['2d8 + 13 slashing', '1d6 - 2 fuoco'];
    open(texts);
    texts.forEach((text, i) => {
        expect(card(i).textContent).toContain(dict['gm.damageFreeText']);
        click('damageFreeText', card(i));
        click('damageGuided', card(i));
        const el = field('damageMod', card(i));
        const mod = el.value;
        input(el, '9');
        input(el, mod);
        expect(saved.attacks[i].damage).toBe(text);
    });
});

it('le righe sincronizzate hanno chiavi anche con editor aperto', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    open(['1d8 tagliente']);
    act(() => sync({ ...saved, attacks: Array(4).fill(saved.attacks[0]), actions: Array(5).fill(saved.actions[0]) }));
    expect(card(3)).toBeDefined();
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/unique.*key|same key/);
});

it('rifiuta la guida su due formule alternative e conserva il testo a mano', () => {
    const damage = '2d6+5 tagliente (3d6+5 in carica)';
    open([damage]);
    click('damageGuided');
    expect(card().querySelector('[role=alert]')?.textContent).toBeTruthy();
    expect(card().querySelector<HTMLInputElement>('input[placeholder^="es. 1d8"]')?.value).toBe(damage);
    expect(saved.attacks[0].damage).toBe(damage);
});

for (const [language, damage] of [
    ['it', '2d6+5 slashing plus 1d6 persistent bleed'],
    ['en', '2d6+5 slashing plus 1d6 persistent bleed'],
    ['it', '2d6+5 tagliente più 1d6 sanguinamento persistente'],
    ['en', '2d6+5 tagliente più 1d6 danni persistenti da sanguinamento'],
] as const) {
    it(language + ' conserva lingua, tipo e tiro separato di ' + damage, () => {
        open([damage], language);
        input(field('damageMod'), '7');
        expect(saved.attacks[0].damage).toBe(damage.replace('+5', '+7'));
        expect(attackDamageRolls(saved.attacks[0].damage)).toEqual({ initial: '2d6+7', persistent: '1d6', splash: '' });
    });
}

it('il tipo personalizzato resta quando cambia il modificatore', () => {
    open(['2d6+5 cristallo più 1d4 ombra']);
    input(field('damageMod'), '-2');
    expect(saved.attacks[0].damage).toBe('2d6-2 cristallo più 1d4 ombra');
});

it('non tratta un’alternativa con dadi come un tipo sostituibile nell’extra', () => {
    const damage = '1d8 tagliente più 1d6 fuoco (2d6 in carica)';
    open([damage]);
    if (card().textContent?.includes(dict['gm.damageFreeText'])) click('damageFreeText');
    click('damageGuided');
    expect(card().querySelector('[role=alert]')?.textContent).toBeTruthy();
    expect(saved.attacks[0].damage).toBe(damage);
});

it('scrive gli spazi un tasto alla volta', () => {
    open(['1d8 tagliente più 1d6 fuoco']);
    type(field('riderEffect'), 'Afferrare e Trascinare');
    expect(saved.attacks[0].damage).toBe('1d8 tagliente più 1d6 fuoco e Afferrare e Trascinare');
});

it('crea un effetto senza dadi e permette di svuotarlo e riscriverlo', () => {
    open(['1d8 tagliente']);
    click('addSecondaryDamage');
    act(() => field('secondaryDice').click());
    expect(saved.attacks[0].damage).toBe('1d8 tagliente');
    type(field('riderEffect'), 'Spingere');
    input(field('riderEffect'), '');
    type(field('riderEffect'), 'Afferrare e Trascinare');
    click('damageFreeText');
    expect(card().querySelector<HTMLInputElement>('input[placeholder^="es. 1d8"]')?.value).toBe('1d8 tagliente più Afferrare e Trascinare');
});

it('accetta il meno iniziale, il vuoto temporaneo e lo zero all’uscita', () => {
    open(['1d8 tagliente']);
    for (const el of [field('int'), field('bonus', card())]) {
        act(() => el.focus());
        input(el, '');
        expect(el.value).toBe('');
        type(el, '-3');
        expect(el.value).toBe('-3');
        expect(el === field('int') ? saved.int : saved.attacks[0].bonus).toBe(-3);
        input(el, '');
        act(() => el.blur());
        expect(el.value).toBe('0');
        expect(el === field('int') ? saved.int : saved.attacks[0].bonus).toBe(0);
    }
});

it('rimuovere il primo attacco non sposta il modo manuale sul secondo', () => {
    open(['1d8 tagliente', '2d6 fuoco']);
    click('damageFreeText');
    const second = card(1);
    click('remove');
    expect(card().textContent).toContain(dict['gm.damageFreeText']);
    expect(card() === second).toBe(true);
});

it('mantiene le righe di danni extra e azioni dopo una rimozione', () => {
    open(['1d8 tagliente più 1d6 fuoco più 1d4 acido']);
    const second = card().querySelectorAll('input[type=checkbox]')[1];
    const action = host.querySelectorAll('.gm-entry')[1];
    click('removeSecondary');
    click('remove', host.querySelector('.gm-entry')!);
    expect(card().querySelector('input[type=checkbox]') === second).toBe(true);
    expect(host.querySelector('.gm-entry') === action).toBe(true);
});

for (const slug of ['augnagar', 'aapoph-granitescale', 'diabolic-dragon-adult', 'yeti', 'orc-hunter']) {
    it('andata e ritorno dei Colpi reali di ' + slug, async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature(slug))!);
        open([], 'it', monster);
        expect(monster.attacks.length).toBeGreaterThan(0);
        monster.attacks.forEach(({ damage }, i) => {
            const row = card(i);
            if (row.textContent?.includes(dict['gm.damageFreeText'])) click('damageFreeText', row);
            click('damageGuided', row);
            if (!row.querySelector('[role=alert]')) {
                const mod = field('damageMod', row);
                const before = mod.value;
                input(mod, '37');
                input(mod, before);
            }
            expect(saved.attacks[i].damage).toBe(damage);
        });
    });
}
