// @vitest-environment happy-dom
// Lotto 3F-a: la carta del compagno di classe nella scheda Compagni scrive nel campo di classe; la finestra della classe sceglie la specializzazione
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { COMPANION_FEAT_IDS, chooseIncredibleAdvancement } from '../../utils/animalCompanion';
import { getFeats } from '../../data/pf2e-loader';
import { PetsPanel } from './PetsPanel';
import { ClassCompanionPanel } from './ClassCompanionPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ranger = (): Character => {
    const base = migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/Q18-ranger-gittata-L8.json'), 'utf8')));
    const feats = [...base.feats, ...[COMPANION_FEAT_IDS.ranger.incredible, COMPANION_FEAT_IDS.ranger.specialized]
        .map(id => ({ featId: id, level: getFeats().find(f => f.rawId === id)!.level, source: 'bonus' as const }))];
    const c = { ...base, level: 16, feats };
    return { ...c, ...chooseIncredibleAdvancement(c, 'ranger', 'savage') };
};

let cleanup: (() => void) | undefined;
afterEach(() => { cleanup?.(); cleanup = undefined; });

function mount(element: React.ReactElement): HTMLDivElement {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>));
    cleanup = () => { act(() => root.unmount()); host.remove(); };
    return host;
}
const click = (host: HTMLElement, text: RegExp) => {
    const button = [...host.querySelectorAll('button')].find(b => text.test(b.textContent ?? ''));
    if (!button) throw new Error(`bottone assente: ${text}`);
    act(() => button.click());
};
const SPECIALIZATION = /^(Wrecker|Distruttore)$/;

describe('compagno di classe nelle due schermate', () => {
    it('scheda Compagni: una carta senza Elimina; PF e specializzazione finiscono nel campo di classe', () => {
        const character = ranger();
        const updates: Character[] = [];
        const host = mount(<PetsPanel character={character} onCharacterUpdate={c => updates.push(c)} />);
        expect(host.querySelectorAll('.pet-card')).toHaveLength(1);
        expect(host.querySelector('.pet-class-name')).not.toBeNull();
        expect(host.querySelector('.pet-card [aria-label="Delete"], .pet-card [aria-label="Elimina"]')).toBeNull();
        expect(host.querySelector('.pet-card input[type="checkbox"]')).toBeNull();
        click(host, SPECIALIZATION);
        expect(updates.at(-1)!.rangerCompanion!.specializations).toEqual(['wrecker']);
        expect(updates.at(-1)!.pets ?? []).toEqual([]);
        click(host, /^−1 /);
        const max = updates.at(-1)!.rangerCompanion!.hitPoints.max;
        expect(updates.at(-1)!.rangerCompanion!.hitPoints.current).toBe(max - 1);
    });

    it('finestra della classe: la specializzazione si sceglie lì', () => {
        const updates: Character[] = [];
        const host = mount(<ClassCompanionPanel character={ranger()} onCharacterUpdate={c => updates.push(c)} source="ranger" />);
        click(host, SPECIALIZATION);
        expect(updates.at(-1)!.rangerCompanion!.specializations).toEqual(['wrecker']);
    });
});
