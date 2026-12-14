// @vitest-environment happy-dom
/** Sulla carta di una tattica preparata si tira: Balista (attacco e danni), Rivitalizzazione, Per Talmandor; e le note di Conoscenza (Guerra) nelle abilità */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { getTactics } from '../../data/tactics';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getLoreInPlace } from '../../utils/tacticRolls';
import { createEmptyCharacter, type Character } from '../../types/character';
import { TacticsPanel } from './TacticsPanel';
import { SkillActionsModal } from './SkillActionsModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(async () => { await loadContentTranslations(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const id = (name: string) => getTactics().find(x => x.name === name)!.id;
const commander = (...names: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'rolls', level: 17, classId: getClassIdByName('Commander')!,
    tactics: { known: names.map(id), prepared: names.map(id) },
});
const mount = async (node: ReactNode, language: 'en' | 'it' = 'en') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>); });
};
const panel = (character: Character) => mount(<TacticsPanel character={character} onCharacterUpdate={() => { }} />);
const rollButton = (text: string) => Array.from(container.querySelectorAll<HTMLButtonElement>('.tactic-use-rolls button')).find(b => b.textContent!.includes(text))!;

describe('tiri sulla carta della tattica', () => {
    it('Balista: due tasti e il menu di chi aiuta, che cambia l’attacco', async () => {
        await panel(commander('Insta-Ballista'));
        const attack = () => Number(rollButton('Insta-Ballista: attack').textContent!.split('+').pop());
        const before = attack();
        const select = container.querySelector<HTMLSelectElement>('.tactic-use-assisting select')!;
        await act(async () => {
            select.value = '4';
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(attack()).toBe(before + 3);
        expect(rollButton('piercing damage').textContent).toContain('10d12');
    });

    it('Rivitalizzazione e Per Talmandor hanno il loro tasto', async () => {
        await panel(commander('Sanguine Revitalization', 'For Talmandor! For Freedom!'));
        expect(rollButton('healing').textContent).toContain('10d6');
        expect(rollButton('Counteract (Warfare Lore)').textContent).toContain('+');
    });

    it('in italiano: tasti di tiro e nota nelle abilità', async () => {
        await mount(<TacticsPanel character={commander('Insta-Ballista')} onCharacterUpdate={() => { }} />, 'it');
        expect(rollButton('Balista Istantanea: attacco')).toBeTruthy();
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await mount(<SkillActionsModal isOpen onClose={() => { }} skillName="Athletics" characterProficiency="trained" character={commander('Mountaineering Training')} />, 'it');
        const climb = Array.from(document.querySelectorAll<HTMLElement>('*')).find(el => el.children.length === 0 && el.textContent === 'Scalare')!;
        await act(async () => { climb.click(); });
        expect(document.body.textContent).toContain('al posto di Atletica per questa prova (Addestramento Alpinistico preparata)');
    });

    it('lo speciale di Conoscenza (Guerra) vale solo per le tattiche preparate e per la loro azione', () => {
        const c = commander('Mountaineering Training', 'Shadows in the Moonlight');
        expect(getLoreInPlace(c, 'Climb')?.tactic.name).toBe('Mountaineering Training');
        expect(getLoreInPlace(c, 'Hide')?.tactic.name).toBe('Shadows in the Moonlight');
        expect(getLoreInPlace(c, 'Sneak')).toBeDefined();
        expect(getLoreInPlace(c, 'Swim')).toBeUndefined();
        expect(getLoreInPlace(c, 'Grapple')).toBeUndefined();
    });

    it('Atletica: la nota compare in Scalare', async () => {
        await mount(<SkillActionsModal isOpen onClose={() => { }} skillName="Athletics" characterProficiency="trained" character={commander('Mountaineering Training')} />);
        const climb = Array.from(document.querySelectorAll<HTMLElement>('*')).find(el => el.children.length === 0 && el.textContent === 'Climb')!;
        await act(async () => { climb.click(); });
        expect(document.body.textContent).toContain('instead of Athletics for this check (Mountaineering Training prepared)');
    });
});
