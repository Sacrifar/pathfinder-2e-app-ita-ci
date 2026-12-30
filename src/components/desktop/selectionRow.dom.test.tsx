// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getTactics } from '../../data/tactics';
import { createFamiliar } from '../../data/pets';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { getArmor, getShields } from '../../data';
import { SkillOverlapBonusModal } from './SkillOverlapBonusModal';
import { BuffBrowser } from './BuffBrowser';
import { PetAddModal } from './pets/PetAddModal';
import { FamiliarAbilitiesModal } from './pets/FamiliarAbilitiesModal';
import { CommanderModal } from './CommanderModal';
import { TacticsPanel } from './TacticsPanel';
import { VariantRulesPanel } from './VariantRulesPanel';
import { DefensePanel } from './DefensePanel';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
});
const show = (el: React.ReactNode) => act(async () => root.render(<LanguageProvider>{el}</LanguageProvider>));

async function activate(row: Element | null, key = 'Enter') {
    expect(row).toBeTruthy();
    const button = row as HTMLElement;
    expect(button.getAttribute('role')).toBe('button');
    expect(button.tabIndex).toBe(0);
    expect(button.querySelector('button, input, select, a, [role="button"]')).toBeNull();
    button.focus();
    const clicks = vi.fn();
    button.addEventListener('click', clicks);
    await act(async () => {
        for (const repeat of [false, true]) button.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, bubbles: true }));
        if (key === ' ') expect(clicks).not.toHaveBeenCalled();
        button.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
    });
    expect(clicks).toHaveBeenCalledTimes(1);
}

it('Abilità sovrapposta: Invio seleziona la riga', async () => {
    await show(<SkillOverlapBonusModal currentSkills={[]} overlappingSkill="Arcana" onSelect={vi.fn()} onClose={vi.fn()} />);
    await activate(host.querySelector('.skill-option'));
    expect(host.querySelector('.skill-option.selected')).toBeTruthy();
});

it('Spazio aggiunge il bonus preimpostato una volta', async () => {
    const add = vi.fn();
    await show(<BuffBrowser onAddBuff={add} onClose={vi.fn()} />);
    await activate(host.querySelector('.buff-preset-card'), ' ');
    expect(add).toHaveBeenCalledTimes(1);
});

it.each(['familiar', 'animal-companion', 'eidolon', 'edit'] as const)('Compagni: %s', async mode => {
    const select = vi.fn();
    const props = { character: createEmptyCharacter(), familiarLimit: 3, selectedAbilities: ['fam-skilled'],
        onSelectedAbilitiesChange: select, abilityChoices: {}, onAbilityChoicesChange: vi.fn(), onClose: vi.fn() };
    await show(mode === 'edit' ? <FamiliarAbilitiesModal {...props} pet={createFamiliar('Pip')} onSave={vi.fn()} />
        : <PetAddModal {...props} selectedPetType={mode} newPetName="Pip" onNameChange={vi.fn()} onSelectPetType={vi.fn()}
            selectedTemplateId="" onTemplateChange={select} onConfirm={vi.fn()} newKeyAttribute="str" onKeyAttributeChange={vi.fn()}
            onToggleAbility={select} customFamiliarId="" onCustomFamiliarChange={vi.fn()} />);
    const familiar = mode === 'edit' || mode === 'familiar';
    if (mode === 'animal-companion') {
        expect(host.querySelector('[data-testid="companion-wolf"]')?.textContent).toContain('PF: 14');
    }
    if (familiar) {
        expect(host.querySelector('.familiar-choices input')).toBeTruthy();
        expect(host.querySelector('.familiar-choices input')!.closest('[role="button"]')).toBeNull();
    }
    await activate(host.querySelector(familiar ? '[role="button"][aria-pressed="true"]' : '[role="button"][aria-pressed="false"]'));
    expect(select).toHaveBeenCalledTimes(1);
});

const commander = () => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Commander')!, level: 5,
    tactics: { known: [getTactics().find(t => t.name === 'Coordinating Maneuvers')!.id], prepared: [] },
});

it('Comandante: preparazione nel folio', async () => {
    await show(<CommanderModal isOpen initialTab="tactics" character={commander()} onClose={vi.fn()} onCharacterUpdate={vi.fn()} />);
    await activate(host.querySelector('.tactic-item'));
    expect(host.querySelector('.tactic-item.selected')).toBeTruthy();
});

it('Tattiche: il dettaglio resta separato da Prepara', async () => {
    const prepare = vi.fn();
    await show(<TacticsPanel character={commander()} onTogglePreparedTactic={prepare} />);
    await activate(host.querySelector('.tactic-card [role="button"]'), ' ');
    expect(host.querySelector('.tactic-detail')).toBeTruthy();
    expect(prepare).not.toHaveBeenCalled();
});

it.each(['h4', 'h5'])('Regole varianti: interruttore %s', async tag => {
    const ch = createEmptyCharacter();
    const update = vi.fn();
    await show(<VariantRulesPanel character={{ ...ch, variantRules: { ...ch.variantRules, freeArchetype: true } }}
        onCharacterUpdate={update} onClose={vi.fn()} />);
    await activate(host.querySelector(tag)?.closest('[role="button"]') ?? null);
    expect(update).toHaveBeenCalledTimes(1);
});

it.each([0, 1])('Difesa: apre lo slot occupato %i', async slot => {
    const ch = { ...createEmptyCharacter(), equippedArmor: getArmor()[0].id, equippedShield: getShields()[0].id };
    await show(<DiceRollerProvider><DefensePanel ac={10} character={ch} onCharacterUpdate={vi.fn()} /></DiceRollerProvider>);
    await activate(host.querySelectorAll('.equipped-item-wrapper > .equipped-item')[slot], slot ? 'Enter' : ' ');
    expect(host.querySelector('.equipment-list-item')).toBeTruthy();
});
