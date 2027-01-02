// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../../types';
import { getWeapons } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useSpentEffects } from '../../hooks/useSpentEffects';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setSituationToggle, isToggleOn } from '../../utils/situationalToggles';
import { addInvestigationTarget, getInvestigationTargets } from '../../utils/investigatorPursueALead';
import { applyTurnStartEffects, applyCombatResetEffects } from '../../utils/turnEffects';
import { buildWeaponStrikeView } from '../../utils/weaponStrikeView';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { resetArmedTickSync } from '../../utils/armedTickSync';
import { GlobalDiceDisplay } from '../common/GlobalDiceDisplay';
import { InvestigatorModal } from './InvestigatorModal';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { applyArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { init() { return Promise.reject(new Error('no 3D')); } clear() {} roll() {} },
}));

let root: Root, host: HTMLDivElement, pg: Character, api: ReturnType<typeof useDiceRoller>;
const lead = 'self:effect:pursue-a-lead';
const build = () => recalculateCharacter(setSituationToggle({
    ...createEmptyCharacter(), level: 9, classId: getClassIdByName('Investigator')!, classSpecializationId: 'method_interrogation',
}, lead, true));

function Sheet({ initial }: { initial: Character }) {
    const [c, update] = useState(initial);
    pg = c;
    api = useDiceRoller();
    useSpentEffects(c, update);
    return <><InvestigatorModal character={c} isOpen onClose={() => undefined} onCharacterUpdate={update} /><GlobalDiceDisplay /></>;
}
let revision = 0;
const open = async (initial: Character) => {
    await act(async () => root.render(<LanguageProvider><DiceRollerProvider><Sheet key={++revision} initial={initial} /></DiceRollerProvider></LanguageProvider>));
};
const button = (text: string) => Array.from(host.querySelectorAll('button')).find(b => b.textContent?.trim().startsWith(text))!;
const enter = async (label: string, value: string) => {
    const field = host.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    expect(field, label).toBeTruthy();
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
        field.dispatchEvent(new Event('input', { bubbles: true }));
    });
};

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    clearArmedModifiers();
    resetArmedTickSync();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it('I10 salva due domande, distingue la spunta, riapre e chiude le indagini', async () => {
    await open(build());
    expect.soft(host.textContent).not.toContain('Nessuna indagine attiva');
    expect.soft(host.textContent).toContain('Bonus attivo');
    await act(async () => button('Seguire').click());
    for (const q of ['Chi?', 'Dove?']) {
        await enter('Domanda', q);
        await act(async () => button('Apri indagine').click());
    }
    expect(getInvestigationTargets(pg)).toEqual(['Chi?', 'Dove?']);
    await open(migrateCharacter(JSON.parse(JSON.stringify(pg))));
    await act(async () => button('Seguire').click());
    expect(host.textContent).toContain('Dove?');
    expect(host.textContent).toContain('Chi?');
    await act(async () => button('Chiudi indagine').click());
    expect(isToggleOn(pg, lead)).toBe(true);
    await act(async () => button('Chiudi indagine').click());
    expect(isToggleOn(pg, lead)).toBe(false);
    expect(getInvestigationTargets(pg)).toEqual([]);
});

it('I10 rifiuta domande vuote, doppie e oltre il limite', () => {
    const c = build();
    expect.soft(addInvestigationTarget(c, '  ') === c).toBe(true);
    const one = addInvestigationTarget(c, 'Chi?');
    expect.soft(addInvestigationTarget(one, ' chi? ') === one).toBe(true);
    const two = addInvestigationTarget(one, 'Dove?');
    expect(addInvestigationTarget(two, 'Quando?') === two).toBe(true);
});

const prepared = (attackRoll: number): Character => ({
    ...build(), investigatorDeviseStratagem: { isActive: true, attackRoll, targetId: 'Orco', intModApplied: false },
});
it('I5 il d20 scade all’inizio del turno e alla fine dello scontro', () => {
    expect.soft(applyTurnStartEffects(prepared(14)).investigatorDeviseStratagem?.isActive).toBe(false);
    expect(applyCombatResetEffects(prepared(14)).investigatorDeviseStratagem?.isActive).toBe(false);
});

const rapier = (c: Character) => {
    const w = getWeapons().find(x => x.name === 'Rapier')!;
    const { view } = buildWeaponStrikeView(c, w, { id: w.id, instanceId: 'a' } as EquippedItem, false, () => '');
    return { ...view, weaponId: w.id, weaponName: w.name, attackBonus: 5, scopeKey: 'a',
        isTwoHanded: false, isAgile: false, damageType: 'piercing' };
};

it.each(['it', 'en'])('S1 condizioni visibili nelle tre spunte in %s', async language => {
    localStorage.setItem('pf2e-language', language);
    const c = recalculateCharacter({ ...build(), classSpecializationId: 'method_esoterica', feats: [
        { featId: 'known-weaknesses', source: 'class', level: 1 }, { featId: 'palatine-strike', source: 'class', level: 8 },
    ] });
    const mods = [...rapier(c).optionalModifiers!, ...listOptionalRollModifiers(c)]
        .filter(m => ['Known Weaknesses', 'Palatine Strike', 'Skill Stratagem'].includes(m.source));
    expect(mods.map(m => m.source)).toHaveLength(3);
    await act(async () => root.render(<LanguageProvider><OptionalModifierTicks mods={mods} /></LanguageProvider>));
    const text = host.textContent;
    for (const phrase of language === 'it' ? ['Occultismo o Religione', 'successo critico', 'prossima prova', 'Non puoi Colpirlo']
        : ['Occultism or Religion', 'critical success', 'next check', 'cannot Strike']) expect.soft(text).toContain(phrase);
});

it('R3 nella finestra aperta il secondo attacco scarta Colpo Palatino dopo il mancato', async () => {
    await open(recalculateCharacter({ ...build(), classSpecializationId: 'method_esoterica', level: 10,
        feats: [{ featId: 'palatine-strike', source: 'class', level: 8 }] }));
    const data = rapier(pg);
    await act(async () => api.openDiceBoxWithWeapon(data));
    const checkbox = () => Array.from(host.querySelectorAll('label.optional-tick'))
        .find(l => l.textContent?.includes('Colpo Palatino'))!.querySelector('input')!;
    await act(async () => checkbox().click());
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const attack = async (index: number) => act(async () => host.querySelectorAll<HTMLButtonElement>('button.attack-btn')[index].click());
    await attack(0);
    expect(checkbox().checked).toBe(true);
    await attack(1);
    expect(checkbox().checked).toBe(false);
    await act(async () => host.querySelector<HTMLButtonElement>('button.damage-btn:not(.crit-btn)')!.click());
    expect(api.rolls[api.rolls.length - 1].formula.replace(/\s/g, '')).toBe(data.damage.replace(/\s/g, ''));
});

it('R2 il d20 non rimane spendibile nella finestra aperta dopo il cambio di turno', async () => {
    const c = prepared(19);
    await open(c);
    await act(async () => api.openDiceBoxWithWeapon(rapier(pg)));
    await open(applyTurnStartEffects(c));
    expect(host.querySelectorAll('label.optional-tick').length).toBeGreaterThan(0);
    expect(host.textContent).not.toContain('d20 = 19');
});

it('R5 dopo la manovra il promemoria non offre un secondo d20 sul Colpo', async () => {
    const base = prepared(18);
    const c = recalculateCharacter({ ...base, abilityBoosts: { ...base.abilityBoosts, class: 'int' }, manualSkillTraining: ['Athletics'],
        feats: [{ featId: 'athletic-strategist', level: 2, source: 'class' }] });
    await open(c);
    const tick = listOptionalRollModifiers(c).find(m => m.source === 'Athletic Strategist')!;
    expect(tick).toBeDefined();
    await act(async () => {
        setArmedModifier(tick, true);
        applyArmedModifiers('skill-athletics', 10, c.buffs);
    });
    expect(rapier(pg).optionalModifiers!.some(m => m.id.includes('stratagem-d20'))).toBe(false);
});

it('I5 tirare il d20 compila solo il promemoria, senza lanciare anche un attacco', async () => {
    localStorage.setItem('pf2e-language', 'en');
    await open(build());
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    await act(async () => button('Roll d20').click());
    expect(host.querySelector<HTMLInputElement>('input[aria-label="d20"]')?.value).toBe('11');
    expect(random).toHaveBeenCalledTimes(1);
    expect(api.rolls).toHaveLength(0);
});

it('I5 il d20 è un promemoria consultabile e cancellabile anche dopo la riapertura', async () => {
    localStorage.setItem('pf2e-language', 'en');
    await open(build());
    await enter('Target', 'Orco');
    await enter('d20', '21');
    expect(button('Record d20').disabled).toBe(true);
    await enter('d20', '20');
    await act(async () => button('Record d20').click());
    await open(migrateCharacter(JSON.parse(JSON.stringify(pg))));
    expect(host.textContent).toContain('d20 = 20');
    expect(host.textContent).toContain('first eligible attack');
    expect(rapier(pg).optionalModifiers!.some(m => m.id.includes('stratagem-d20'))).toBe(false);
    await act(async () => button('Clear d20').click());
    expect(pg.investigatorDeviseStratagem?.isActive).toBe(false);
});
