// @vitest-environment happy-dom
// Rubare la Morte dà la guarigione rapida anche al cavaliere: comando nel pannello Difesa, con lo stesso stato della cavalcatura
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectRank } from '../../utils/effectInstances';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { DefensePanel } from './DefensePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (): Character => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/AR5-ranger-rovina-immortale-L20.json'), 'utf8')));

let cleanups: (() => void)[] = [];
afterEach(() => { cleanups.forEach(fn => fn()); cleanups = []; localStorage.clear(); });

let current: Character;
function Host({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    current = character;
    // Come la pagina della scheda: ogni aggiornamento ricalcola
    const update = (next: Character) => setCharacter(recalculateCharacter(next));
    return <>
        <section data-view="defense"><DefensePanel character={character} ac={20} onCharacterUpdate={update} /></section>
        <section data-view="mount"><ClassCompanionPanel character={character} onCharacterUpdate={update} source="ranger" /></section>
    </>;
}

function mount(initial: Character, language: 'it' | 'en' = 'it') {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider><Host initial={initial} /></DiceRollerProvider></LanguageProvider>));
    cleanups.push(() => { act(() => root.unmount()); host.remove(); });
    const controls = (view: 'defense' | 'mount') => [...host.querySelectorAll<HTMLElement>(`[data-view="${view}"] [data-testid="steal-death"]`)];
    const labels = (view: 'defense' | 'mount') => [...controls(view)[0].querySelectorAll('button')].map(b => b.textContent);
    const press = (view: 'defense' | 'mount', label: string) => act(() => {
        [...controls(view)[0].querySelectorAll('button')].find(b => b.textContent!.includes(label))!.click();
    });
    // Le righe «Guarigione rapida» dell'elenco delle Difese: valore e fonte
    const fastHealing = () => [...host.querySelectorAll<HTMLElement>('[data-view="defense"] .resistance-item')]
        .filter(row => /Guarigione rapida|Fast healing/i.test(row.querySelector('.resistance-type')?.textContent ?? ''))
        .map(row => [row.querySelector('.resistance-value')!.textContent, row.querySelector('.defense-entry-source')?.textContent]);
    return { controls, labels, press, fastHealing, host, text: (view: 'defense' | 'mount') => controls(view)[0].querySelector('span')!.textContent };
}

describe('Rubare la Morte sulla scheda del personaggio', () => {
    it('un solo stato per cavaliere e cavalcatura: uso, cura di ognuno, fine', () => {
        const base = fixture();
        const max = base.hitPoints.max;
        const view = mount({ ...base, hitPoints: { ...base.hitPoints, current: max - 20 }, rangerCompanion: { ...base.rangerCompanion!, hitPoints: { current: 10, max: 208 } } });
        expect(view.controls('defense')).toHaveLength(1);
        expect(view.labels('defense')).toEqual(['Usa Rubare la Morte (guarigione rapida 5)']);
        view.press('defense', 'Usa');
        expect(view.labels('defense')).toEqual(['Inizio del turno: +5 PF a te', 'Usata di nuovo (+1)', 'Il minuto è finito']);
        expect(view.labels('mount')).toEqual(['Inizio del turno: +5 PF alla cavalcatura', 'Usata di nuovo (+1)', 'Il minuto è finito']);
        view.press('defense', 'a te');
        expect([current.hitPoints.current, current.rangerCompanion!.hitPoints.current]).toEqual([max - 15, 10]);
        view.press('mount', 'Usata di nuovo');
        view.press('defense', '+6 PF a te');
        expect(current.hitPoints.current).toBe(max - 9);
        view.press('mount', 'Il minuto è finito');
        expect(view.labels('defense')).toHaveLength(1);
    });

    it('in inglese', () => {
        const view = mount(fixture(), 'en');
        expect(view.labels('defense')).toEqual(['Use Steal Death (fast healing 5)']);
        view.press('defense', 'Use');
        expect(view.text('defense')).toBe('Steal Death: fast healing 5 for you and your mount for 1 minute, while you are within 10 ft of each other.');
        expect(view.labels('defense')).toEqual(['Start of turn: +5 HP to you', 'Used again (+1)', 'The minute is over']);
    });

    it('è nell\'elenco delle Difese; con una guarigione rapida più alta vale quella e il bottone lo dice', () => {
        const alone = mount(fixture());
        expect(alone.fastHealing()).toEqual([]);
        alone.press('defense', 'Usa');
        expect(alone.fastHealing()).toEqual([['5', 'Rubare la Morte']]);
        const def = getEffectByName('Soothing Tonic')!;
        const tonic = createActiveEffect(def, 'tonic', { rank: defaultEffectRank(def), choices: { 'soothing-tonic': 'soothing-tonic-major' } });
        const base = recalculateCharacter({ ...fixture(), activeEffects: [tonic] });
        const view = mount({ ...base, hitPoints: { ...base.hitPoints, current: base.hitPoints.max - 20 } });
        view.press('defense', 'Usa');
        expect(view.fastHealing().map(([value]) => value)).toEqual(['10']);
        expect(view.labels('defense')[0]).toBe('Inizio del turno: +10 PF a te');
        expect(view.controls('defense')[0].textContent).toContain('Hai una guarigione rapida più alta (');
        expect(view.labels('mount')[0]).toBe('Inizio del turno: +5 PF alla cavalcatura');
        view.press('defense', 'a te');
        expect(current.hitPoints.current).toBe(base.hitPoints.max - 10);
    });

    it('sotto il 16° non c\'è', () => {
        const view = mount({ ...fixture(), level: 15 });
        expect(view.controls('defense')).toHaveLength(0);
    });
});
