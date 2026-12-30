// @vitest-environment happy-dom
/**
 * Beneficio di supporto del compagno animale sulle carte delle armi: spunta «Supporto: …» per ogni compagno che ne ha uno; accesa, la carta mostra
 * i tiri del beneficio (companionSupport.ts) e il suo testo. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, Pet } from '../../types';
import { classes, getWeapons } from '../../data';
import { createAnimalCompanion } from '../../data/pets';
import { COMPANION_FEAT_IDS } from '../../utils/animalCompanion';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetCustomPetsCache, sanitizeCustomAnimalCompanion, upsertCustomPet } from '../../utils/customPets';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let saved: Character;
beforeEach(() => {
    localStorage.clear();
    resetCustomPetsCache();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    document.body.innerHTML = '';
    localStorage.clear();
    resetCustomPetsCache();
});

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const swordsman = (pets: Pet[], className = 'Fighter'): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level: 5 } as Character),
    pets,
    equipment: [{ id: sword().id, instanceId: 'a', name: 'Longsword', bulk: 1, invested: false, worn: false, wielded: { hands: 1 } } as unknown as EquippedItem],
});

const Harness = ({ start }: { start: Character }) => {
    const [character, setCharacter] = useState(start);
    saved = character;
    return <WeaponsPanel character={character} onCharacterUpdate={setCharacter} />;
};
const mount = (character: Character) => act(() => { root.render(<LanguageProvider><DiceRollerProvider><Harness start={character} /></DiceRollerProvider></LanguageProvider>); });
const card = (lang: 'it' | 'en' = 'it') => Array.from(document.querySelectorAll<HTMLElement>('.weapon-card'))
    .find(n => (n.textContent ?? '').includes(lang === 'it' ? sword().nameIt! : sword().name))!;
const toggles = (lang: 'it' | 'en' = 'it') => Array.from(card(lang).querySelectorAll<HTMLElement>('[data-testid="companion-support-toggle"]'));
const pet = (type: string, name: string): Pet => ({ ...createAnimalCompanion(name, type, 5), id: `pet-${type}` });

describe('carta dell\'arma: il compagno ti Supporta', () => {
    it('senza compagni animali non c\'è nessuna spunta', () => {
        mount(swordsman([]));
        expect(toggles()).toHaveLength(0);
    });

    for (const [lang, name, expected] of [
        ['it', undefined, 'Supporto: Gufo Lunare'],
        ['en', undefined, 'Support: Moon Owl'],
        ['it', 'Moon Owl', 'Supporto: Moon Owl'],
        ['en', 'Ulula', 'Support: Ulula'],
    ] as const) {
        it(`Ranger con Moon Owl personalizzato (${lang}, ${name ?? 'senza nome'}): ${expected}`, () => {
            localStorage.setItem('pf2e-language', lang);
            const owl = sanitizeCustomAnimalCompanion({
                id: 'custom:gufo-lunare', name: 'Moon Owl', nameIt: 'Gufo Lunare',
                support: { name: 'Distract', nameIt: 'Distrai', description: 'Distract the target.', actionType: 'action' },
            })!;
            upsertCustomPet('animalCompanions', owl);
            mount({
                ...swordsman([], 'Ranger'),
                feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class', slotType: 'class' }],
                rangerCompanion: { companionTypeId: owl.id, name, hitPoints: { current: 0, max: 0 } },
            });
            expect(toggles(lang).map(label => label.textContent)).toEqual([expected]);
        });
    }

    it('cinghiale: la spunta accende il sanguinamento sulla carta e si salva sul personaggio', () => {
        mount(swordsman([pet('boar', 'Grufolo')]));
        const [toggle] = toggles();
        expect(toggle.textContent).toContain('Supporto: Zanne Squarcianti (Grufolo)');
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
        act(() => { toggle.querySelector('input')!.click(); });
        expect(saved.companionSupport).toEqual(['pet-boar']);
        const button = card().querySelector('[data-testid="strike-persistent-button"]')!;
        expect(button.textContent).toContain('1d6');
        expect(button.textContent).toContain('bersaglio nella portata del compagno');
        expect(card().querySelector('[data-testid="companion-support-text"]')!.textContent).toContain('sanguinament');
        act(() => { toggles()[0].querySelector('input')!.click(); });
        expect(saved.companionSupport).toEqual([]);
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
    });

    it('orso e lupo: due spunte; l\'orso aggiunge «Danni del compagno», senza «persistente»', () => {
        mount(swordsman([pet('bear', 'Bruno'), pet('wolf', 'Zanna')]));
        expect(toggles()).toHaveLength(2);
        act(() => { toggles()[0].querySelector('input')!.click(); });
        const button = card().querySelector('[data-testid="strike-support-button"]')!;
        expect(button.textContent).toContain('Danni del compagno 1d8');
        expect(button.textContent).not.toContain('persistent');
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
    });
});
